/**
 * Writes the English, link-safe docs the design-sync converter publishes to the
 * claude.ai design system: one usage note per component MDX (`ds-docs/components/<Name>.md`,
 * mapped by `docsMap` in `.design-sync/config.json`) and the guideline copies (`ds-docs/*.md`).
 */
import ts from 'typescript';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const OUT_DIR = 'ds-docs';
const STORYBOOK_URL = 'https://cdfarkas.github.io/ds-omnia/';
const COMPONENT_DOC_DIRS = ['src/components', 'src/lib'];
const GUIDELINES = ['docs/ARCHITECTURE.md', 'docs/components.md', 'docs/overrides.md'];
// The converter publishes ds-docs/X.md as guidelines/ds-docs/X.md.
const PUBLISHED = new Map(
  GUIDELINES.map((p) => [p, `guidelines/${OUT_DIR}/${basename(p)}`]),
);

const toPosix = (p) => p.split(sep).join('/');
const ENTITIES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(\w+);/g, (m, name) => ENTITIES[name] ?? m);
const codeSpan = (text) => '`' + (PUBLISHED.get(text) ?? text) + '`';

function parseJsx(text) {
  const sf = ts.createSourceFile(
    'x.tsx',
    `(${text})`,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  if (sf.parseDiagnostics.length) return null;
  const stmt = sf.statements[0];
  if (!stmt || !ts.isExpressionStatement(stmt)) return null;
  return ts.isParenthesizedExpression(stmt.expression)
    ? stmt.expression.expression
    : null;
}

const tagOf = (node) =>
  ts.isJsxElement(node)
    ? node.openingElement.tagName.getText()
    : ts.isJsxSelfClosingElement(node)
      ? node.tagName.getText()
      : null;
const attrsOf = (node) =>
  (ts.isJsxElement(node) ? node.openingElement : node).attributes.properties;
const childrenOf = (node) =>
  ts.isJsxElement(node) || ts.isJsxFragment(node) ? [...node.children] : [];

// React's JSX text rule (Babel's cleanJSXElementLiteralChild): line breaks and the indent around them collapse.
function jsxText(raw) {
  const lines = raw.replace(/\t/g, ' ').split(/\r?\n/);
  const last = lines.findLastIndex((l) => /[^ ]/.test(l));
  let out = '';
  lines.forEach((line, i) => {
    let t = i > 0 ? line.replace(/^ +/, '') : line;
    if (i < lines.length - 1) t = t.replace(/ +$/, '');
    if (t) out += i === last ? t : t + ' ';
  });
  return out;
}

function inline(nodes) {
  let out = '';
  for (const n of nodes) {
    if (ts.isJsxText(n)) out += decode(jsxText(n.text));
    else if (ts.isJsxExpression(n)) {
      const e = n.expression;
      if (e && (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)))
        out += e.text;
    } else {
      const tag = tagOf(n);
      const inner = inline(childrenOf(n)).trim();
      if (tag === 'strong' || tag === 'b') out += `**${inner}**`;
      else if (tag === 'em' || tag === 'i') out += `_${inner}_`;
      else if (tag === 'code') out += codeSpan(inner);
      else if (tag === 'a') {
        const href =
          attrsOf(n).find((a) => a.name?.getText() === 'href')?.initializer?.text ?? '';
        const url = href.startsWith('?path=') ? STORYBOOK_URL + href : href;
        out += /^https?:/.test(url) ? `[${inner}](${url})` : inner;
      } else out += inner;
    }
  }
  return out.replace(/ {2,}/g, ' ');
}

function block(node) {
  if (ts.isJsxFragment(node))
    return childrenOf(node).map(block).filter(Boolean).join('\n\n');
  if (ts.isJsxText(node)) return jsxText(node.text).trim();
  const tag = tagOf(node);
  if (!tag) return '';
  if (/^h[1-6]$/.test(tag))
    return '#'.repeat(Number(tag[1])) + ' ' + inline(childrenOf(node)).trim();
  if (tag === 'ul' || tag === 'ol') {
    return childrenOf(node)
      .filter((c) => tagOf(c) === 'li')
      .map(
        (li, i) => `${tag === 'ol' ? `${i + 1}.` : '-'} ${inline(childrenOf(li)).trim()}`,
      )
      .join('\n');
  }
  return inline(childrenOf(node)).trim();
}

// The English branch of a <Localized en fr/>, as markdown; any other component renders nothing.
function localized(node) {
  if (tagOf(node) !== 'Localized') return '';
  const en = attrsOf(node).find((a) => a.name?.getText() === 'en')?.initializer;
  if (!en) return '';
  if (ts.isStringLiteral(en)) return en.text;
  if (!en.expression) return '';
  return block(en.expression).replace(/(`\w+`) story below\b/g, '$1 Storybook story');
}

// Drops headings whose section is empty (a story or arg-table block that has no markdown form).
function dropEmptyHeadings(md) {
  const lines = md.split('\n');
  const level = (l) => /^(#{1,6}) /.exec(l)?.[1].length ?? 0;
  let fenced = false;
  const headingAt = lines.map((l) => {
    if (/^```/.test(l)) fenced = !fenced;
    return fenced ? 0 : level(l);
  });
  const keep = lines.map(() => true);
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!headingAt[i]) continue;
    let j = i + 1;
    while (j < lines.length && (!keep[j] || lines[j].trim() === '')) j++;
    if (j === lines.length || (headingAt[j] && headingAt[j] <= headingAt[i]))
      keep[i] = false;
  }
  return lines.filter((_, i) => keep[i]).join('\n');
}

const tidy = (md) =>
  dropEmptyHeadings(md)
    .replace(/\n{3,}/g, '\n\n')
    .trim() + '\n';

/** Converts a component's Storybook MDX page into English markdown. */
export function mdxToMarkdown(mdx) {
  const lines = mdx.split(/\r?\n/);
  const out = [];
  let fenced = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*```/.test(line)) fenced = !fenced;
    if (fenced || /^\s*```/.test(line)) {
      out.push(line);
      continue;
    }
    if (/^import\s/.test(line)) continue;
    if (/^## <Localized en="Live demo"/.test(line)) {
      while (i + 1 < lines.length && !/^##? /.test(lines[i + 1])) i++;
      continue;
    }
    if (/^<[A-Z]/.test(line)) {
      let j = i;
      let node = null;
      while (j < lines.length && !(node = parseJsx(lines.slice(i, j + 1).join('\n'))))
        j++;
      if (!node) throw new Error(`unclosed JSX block at line ${i + 1}`);
      out.push(localized(node));
      i = j;
      continue;
    }
    out.push(line.replace(/<Localized\b[^>]*\/>/g, (m) => localized(parseJsx(m))));
  }
  // The converter deletes raw <script>/<style> blocks, even in code; it misses an end tag with a space.
  return tidy(out.join('\n')).replace(/<\/(script|style)>/gi, '</$1 >');
}

/** Makes a repo markdown doc safe to publish: English only, every link and doc path resolvable. */
export function sanitizeGuideline(md, from) {
  const lines = md.replace(/<!--[\s\S]*?-->\s*/g, '').split(/\r?\n/);
  const out = [];
  let fenced = false;
  let skipBelow = 0;
  for (const line of lines) {
    if (/^```/.test(line)) fenced = !fenced;
    const level = !fenced && /^(#{1,6}) /.exec(line)?.[1].length;
    if (level && skipBelow && level <= skipBelow) skipBelow = 0;
    if (skipBelow) continue;
    if (level && /^#+ (Français|French)\s*$/.test(line)) {
      skipBelow = level;
      continue;
    }
    if (level && /^#+ English\s*$/.test(line)) continue;
    if (fenced || /^```/.test(line)) {
      out.push(line);
      continue;
    }
    out.push(
      line
        .replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, (m, text, target) => {
          if (/^(https?:|mailto:|#)/.test(target)) return m;
          const published = PUBLISHED.get(toPosix(join(dirname(from), target)));
          return published ? `[${text}](./${basename(published)})` : text;
        })
        .replace(/`([^`]+)`/g, (m, text) => codeSpan(text)),
    );
  }
  return tidy(out.join('\n'));
}

function mdxFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? mdxFiles(join(dir, e.name))
      : e.name.endsWith('.mdx')
        ? [join(dir, e.name)]
        : [],
  );
}

export function writeDocs(root = ROOT) {
  const out = join(root, OUT_DIR);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'components'), { recursive: true });
  const notes = COMPONENT_DOC_DIRS.flatMap((d) => mdxFiles(join(root, d)));
  for (const p of notes) {
    writeFileSync(
      join(out, 'components', basename(p, '.mdx') + '.md'),
      mdxToMarkdown(readFileSync(p, 'utf8')),
    );
  }
  for (const g of GUIDELINES) {
    writeFileSync(
      join(out, basename(g)),
      sanitizeGuideline(readFileSync(join(root, g), 'utf8'), g),
    );
  }
  return {
    notes: notes.length,
    guidelines: GUIDELINES.length,
    out: toPosix(relative(root, out)),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const r = writeDocs();
  console.log(`Wrote ${r.notes} usage notes and ${r.guidelines} guidelines to ${r.out}/`);
}
