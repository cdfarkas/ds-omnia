# design-sync notes (Omnia)

## Build

- `corepack pnpm i --frozen-lockfile`, then `buildCmd`: `corepack pnpm run build` (vite lib build into `dist/`; entry `./dist/index.js`, CSS `dist/styles.css`) and `node scripts/design-sync-docs.mjs`, which writes the gitignored `ds-docs/` the converter reads its docs from (see Fixes).
- Reference storybook: `npx --no-install storybook build -c .storybook -o "<root>/.design-sync/sb-reference"` (rebuild whenever stories or components change; `buildCmd` in config only rebuilds the package).
- Converter run: `node .ds-sync/resync.mjs --config .design-sync/config.json --node-modules ./node_modules --entry ./dist/index.js --out ./ds-bundle` (add `--remote .design-sync/.cache/remote-sync.json` once an anchor exists).
- Bundle global is `window.Omnia`; React 19.3.1 is vendored (`_vendor/react.js`), the repo needs React 19 (`<Context value>`).

## Fixes

- `[GENERAL]` `.storybook/preview` decorators fail to bundle (`.woff2` has no loader in the decorator bundle): `cfg.provider` is set to `OmniaThemeProvider` with `defaultTheme`/`defaultSkin`/`defaultLocale` (uncontrolled so switchers work in previews).
- `[GENERAL]` Fonts come from `@fontsource*` packages imported by `dist/fonts.css`, which `styles.css` does not pull in: `cfg.extraFonts` lists the four `index.css` files so the faces ship (inlined as data URIs in `bundle.css`).
- `[GENERAL]` Usage notes and guidelines come from `ds-docs/`, written by `scripts/design-sync-docs.mjs`: the converter copies `.mdx` pages nearly raw (only block-level JSX is dropped), so `<Localized en fr>` props leaked French, JSX fragments and empty story headings, and capped long pages mid-tag. The script keeps the `en` branch of each `<Localized>` as markdown, drops story blocks and the headings they leave empty, and rewrites `docs/overrides.md` to its published path. It also writes `</script >` and `</style >`, because the converter deletes everything from a `<script>` to the next `</script>`, even in code. `cfg.docsMap` points each component at `ds-docs/components/<Name>.md` (a sibling `.mdx` wins over `docsDir`, so only `docsMap` can override it).
- `[GENERAL]` Guidelines are published from `ds-docs/*.md` (`guidelines/ds-docs/` in the artifact): sanitized copies of the three docs with the French summary dropped, links to unpublished files turned into plain text, and doc paths rewritten to their published path. A published path cannot hold a dot folder, so the copies live outside `.design-sync/`.
- Story titles `Themeprovider`, `Languageswitcher`, `Themeswitcher` are mapped with `cfg.titleMap` to `OmniaThemeProvider`, `LanguageSwitcher`, `ThemeSwitcher`.
- `Icon` stories import `glyphMap` (uses `import.meta.glob`, not evaluable by esbuild): `cfg.storyImports.shim: ["glyphMap"]` points it at the shipped bundle (`ICON_GLYPHS` is exported).
- `PageTemplate` gets `cardMode: "column"` (stories wider than a grid cell).

## Skipped stories (cfg.overrides.<Name>.skip)

- 66 `Dark Neutral` / `Pixel Light` / `Pixel Dark` stories across 22 components: they set story `globals` (theme/skin), but the tokens are keyed on `:root[data-theme]`/`[data-skin]` of the whole document, so one preview card cannot show several themes. Theme and skin are covered by the conventions header instead.
- 26 `Overridden` stories: they depend on a story-local `*.overrides.css` that previews compile as empty, so they would render as the default component under a wrong label.
- `Divider` `Playground`: renders no root content in storybook either (`sb-error`).

## Accepted `close` grades

- `Input`/`Textarea` Playground, `FormField` Playground and With Textarea: the storybook render is the result of a `play()` (typed value, validation error); previews never run `play`.
- `AppHeader` and `PageHeader` In Page Template, `PageTemplate` Playground/Minimal Shell/With Aside: the off-screen skip link peeks into the top of the preview frame; framing only.
- Compare sheets shrink the wider preview image, so sizes look smaller in the preview column; judge size from `raw/` PNGs.

## Known warnings

- `[FONT_MISSING]` for `"Space Grotesk"` and `"Archivo"`: they are secondary names in a font stack whose first face (`Space Grotesk Variable`, `Archivo Black`) ships. Nothing to fix.
- `[THEME_SKIPPED]` for `:root[data-skin='pixel'|'brutalist']` (and their dark variants): skins are a `data-skin` attribute axis, not a `data-theme` id, so the artifact's token page lists only light and dark. Fixing it needs the tokens re-declared under a `[data-theme]` selector in `src/styles/tokens.css`.
- Seven `.woff` fallbacks are not published (an artifact has no place for them); the `.woff2` faces are inlined.

## Re-sync risks

- Story counts: compare captures at most 6 stories per component (`[STORY_CAP]`); tail stories are verified by upload only.
- Mode stories and `Overridden` stories are skipped: a new one added upstream needs a skip entry too, or an owned preview.
- The skip lists are story ids written into config; a renamed story id silently stops being skipped.
- `provider` is a literal chain (`OmniaThemeProvider`); if the provider's props change, update it.
- The published guideline list is `GUIDELINES` in `scripts/design-sync-docs.mjs`; a new guideline doc upstream is not picked up until added there.
- `docsMap` lists all 30 components: a new component needs an entry, or it falls back to its raw `.mdx` (`grep -l 'en={' ds-bundle/components/*/*/*.prompt.md` shows it).
- `scripts/design-sync-docs.mjs` converts the JSX the MDX pages use today (`p`, `ul`/`ol`/`li`, `h1`-`h6`, `strong`, `em`, `code`, `a`); any other tag keeps only its text.

## Owner decisions

- Guidelines: only `docs/ARCHITECTURE.md`, `docs/components.md` and `docs/overrides.md` are published (as sanitized copies, see Fixes), because the other docs describe contributing to Omnia (gates, ADR process), not building with it.
- Previews are light/default only: the 66 theme/skin story skips stay, because tokens are document-level and one preview page cannot show several themes.
- Skin tokens (pixel, brutalist) on the Tokens page (`[THEME_SKIPPED]`): deferred to a later change outside this sync, since it needs a `src/styles/tokens.css` edit.

## Known defects in the published artifact

- The Tokens page (`tokens.css`/`tokens.json`) lists no semantic `--omnia-radius-*` and no `--omnia-shadow-*`, only the palette radii `--omnia-palette-radius-*`. The converter's token reader (`lib/layout-tokens.mjs`) files a radius only when its value is a literal length and a shadow only when its value holds no `var()`; every semantic radius aliases a palette radius and every shadow takes its colour from `var(--omnia-color-border-strong)`. No config key reaches that reader. Fixing it needs the converter to resolve aliases, or literal values in `src/styles/tokens.css`, which would break the two-tier contract and the skin reassignment. The tokens are in `components/bundle.css`, so components and `conventions.md` are unaffected.
- Plain-text repo paths stay in the published guidelines: `AGENTS.md`, `docs/adr/` and `src/…` in `ARCHITECTURE.md`, the `Source: src/…` lines in `components.md`. They are code text, not links; no link in the artifact is dead.
- Usage notes keep two Storybook-only sentences from the MDX: "the `Overridden` story below" (that story is skipped) and the provider's live-demo note about the toolbar.
