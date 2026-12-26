import { describe, expect, test } from 'vitest';
import { mdxToMarkdown, sanitizeGuideline } from './design-sync-docs.mjs';

describe('design-sync docs', () => {
  test('rewrites what only a Storybook reader can see', () => {
    const mdx = [
      '# X',
      '',
      '<Localized',
      '  en={',
      '    <p>',
      '      The <code>Overridden</code> story below re-points <code>--omnia-x-bg</code>.',
      '    </p>',
      '  }',
      '  fr={<p>Texte.</p>}',
      '/>',
      '',
      '## <Localized en="Live demo" fr="Démo interactive" />',
      '',
      '<Localized en={<p>The buttons flip the theme.</p>} fr={<p>Texte.</p>} />',
      '',
      '### Details',
      '',
      'Demo details.',
      '',
      '## After',
      '',
      'Kept.',
    ].join('\n');
    expect(mdxToMarkdown(mdx)).toBe(
      [
        '# X',
        '',
        'The `Overridden` Storybook story re-points `--omnia-x-bg`.',
        '',
        '## After',
        '',
        'Kept.',
        '',
      ].join('\n'),
    );
  });

  test('keeps the English branch of an MDX page and drops story blocks', () => {
    const mdx = [
      "import { Meta, Canvas } from '@storybook/addon-docs/blocks';",
      "import * as Stories from './X.stories';",
      '',
      '<Meta of={Stories} />',
      '',
      '# X',
      '',
      '<Localized',
      '  en={',
      '    <>',
      '      <p>',
      "        Use <strong>X</strong> with <code>&lt;label&gt;</code>, see{' '}",
      '        <code>docs/overrides.md</code> and the <a href="?path=/docs/x">guide</a>.',
      '      </p>',
      '      <ul>',
      '        <li>One <em>item</em>.</li>',
      '      </ul>',
      '    </>',
      '  }',
      '  fr={<p>Utilisez X.</p>}',
      '/>',
      '',
      '<Canvas of={Stories.Playground} />',
      '',
      '```tsx',
      '<X />',
      '```',
      '',
      '### <Localized en="Sizes" fr="Tailles" />',
      '',
      '<Canvas of={Stories.Sizes} />',
    ].join('\n');
    expect(mdxToMarkdown(mdx)).toBe(
      [
        '# X',
        '',
        'Use **X** with `<label>`, see `guidelines/ds-docs/overrides.md` and the [guide](https://cdfarkas.github.io/ds-omnia/?path=/docs/x).',
        '',
        '- One _item_.',
        '',
        '```tsx',
        '<X />',
        '```',
        '',
      ].join('\n'),
    );
  });

  test('keeps script and style snippets once the converter strips raw blocks', () => {
    const mdx = [
      'Add an inline `<script>` in the head.',
      '',
      '```html',
      '<script>',
      '  run();',
      '</script>',
      '<style>',
      '  a {}',
      '</style>',
      '```',
      '',
      'After.',
    ].join('\n');
    // The regex of ingestDoc in the design-sync converter.
    const published = mdxToMarkdown(mdx).replace(
      /<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi,
      '',
    );
    expect(published).toBe(
      mdx.replace('</script>', '</script >').replace('</style>', '</style >') + '\n',
    );
  });

  test('drops the French section and unpublished links from a guideline', () => {
    const md = [
      '<!-- generated -->',
      '# Doc',
      '',
      '## English',
      '',
      'Index: [`components.json`](./components.json), [web](https://example.com).',
      '',
      '## Français',
      '',
      'Texte.',
      '',
      '## Rules',
      '',
      'See `docs/overrides.md`.',
    ].join('\n');
    expect(sanitizeGuideline(md, 'docs/components.md')).toBe(
      [
        '# Doc',
        '',
        'Index: `components.json`, [web](https://example.com).',
        '',
        '## Rules',
        '',
        'See `guidelines/ds-docs/overrides.md`.',
        '',
      ].join('\n'),
    );
  });
});
