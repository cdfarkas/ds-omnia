# design-sync notes (Omnia)

## Build

- `corepack pnpm i --frozen-lockfile`, then `corepack pnpm run build` (vite lib build into `dist/`; entry `./dist/index.js`, CSS `dist/styles.css`).
- Reference storybook: `npx --no-install storybook build -c .storybook -o "<root>/.design-sync/sb-reference"` (rebuild whenever stories or components change; `buildCmd` in config only rebuilds the package).
- Converter run: `node .ds-sync/resync.mjs --config .design-sync/config.json --node-modules ./node_modules --entry ./dist/index.js --out ./ds-bundle` (add `--remote .design-sync/.cache/remote-sync.json` once an anchor exists).
- Bundle global is `window.Omnia`; React 19.3.1 is vendored (`_vendor/react.js`), the repo needs React 19 (`<Context value>`).

## Fixes

- `[GENERAL]` `.storybook/preview` decorators fail to bundle (`.woff2` has no loader in the decorator bundle): `cfg.provider` is set to `OmniaThemeProvider` with `defaultTheme`/`defaultSkin`/`defaultLocale` (uncontrolled so switchers work in previews).
- `[GENERAL]` Fonts come from `@fontsource*` packages imported by `dist/fonts.css`, which `styles.css` does not pull in: `cfg.extraFonts` lists the four `index.css` files so the faces ship (inlined as data URIs in `bundle.css`).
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
- `guidelinesGlob` lists three docs by name; a new guideline doc upstream is not picked up until added there.

## Owner decisions

- Guidelines: only `docs/ARCHITECTURE.md`, `docs/components.md` and `docs/overrides.md` are published (`guidelinesGlob` by name, a glob cannot exclude), because the other docs describe contributing to Omnia (gates, ADR process), not building with it.
- Previews are light/default only: the 66 theme/skin story skips stay, because tokens are document-level and one preview page cannot show several themes.
- Skin tokens (pixel, brutalist) on the Tokens page (`[THEME_SKIPPED]`): deferred to a later change outside this sync, since it needs a `src/styles/tokens.css` edit.

## Known defects in the published artifact (fix at a re-sync)

- Component usage notes (`components/<Name>/README.md`) are raw MDX from the `.mdx` docs: orphan `en={…}` / `fr={…}` fragments and `<Localized>` tags, mixed French and English, empty story blocks. Six are cut mid-tag (Checkbox, FormField, Input, Stack, Switch, Textarea, "truncated — see X.mdx"). Fix: find the config knob that sources usage notes from clean text (or own `.prompt.md` per component), then re-sync.
- Dead links inside the artifact: `docs/overrides.md` (published as `guidelines/docs/overrides.md`), `AGENTS.md`, `src/…` paths, `docs/adr/`, Storybook `?path=` links, `./components.json`.
- The Tokens page (`tokens.css`/`tokens.json`) lists no `--omnia-radius-*` or `--omnia-shadow-*`; they are in `components/bundle.css`, so components and `conventions.md` are unaffected.
