# @cfarkas/omnia

## 0.4.3

### Patch Changes

- 21d4992: `getThemeInitScript()` now escapes `<` in the `theme` and `skin` you pass, so a value read from a cookie or a URL can no longer close the inline `<script>`. Its output for valid values is unchanged. The Icon docs now name `ICON_GLYPHS` as the list of glyphs.

## 0.4.2

### Patch Changes

- ebde41b: Fix `<Grid gap="none">`, which collapsed to a single column, and give `Input` its disabled look when a parent `<fieldset disabled>` disables it.
- ba778fc: Fix server rendering with `OmniaThemeProvider`: a theme or locale stored in the browser no longer causes a hydration error or a wrong `ThemeSwitcher` state, and components read the locale from their provider, so concurrent server renders keep their own language.
- 805e741: Docs: the README names `FormField.Label` instead of a `Dialog` that does not ship, and the Input page points at `FormField` for the field's label.

## 0.4.1

### Patch Changes

- e285a37: Render the theme and form-field contexts with `.Provider`, so the components also work when a host page supplies React 18, such as a claude.ai Design canvas.

## 0.4.0

### Minor Changes

- 95bdd3c: Add the `Textarea` atom: the bare native `<textarea>` with `variantSize` (`sm`, `md`, `lg`) and
  `invalid`. Its height is the native `rows`; the resize handle works on both axes, within its parent.
  Every other prop and `ref` land on the element.

### Patch Changes

- 4edd983: Document server-side rendering (Next.js, React Router, Astro). `getThemeInitScript()` cannot be called
  from a Server Component: the previous Next.js recipe failed at build.

## 0.3.0

### Minor Changes

- 27db342: Add the `AppHeader` organism: the global app header (`AppHeader.Brand`, `AppHeader.Nav`,
  `AppHeader.Actions`) that goes inside `PageTemplate.Header`. Every part renders a `<div>`, so the
  page keeps one banner landmark; the parts wrap instead of overflowing at 320 CSS px.
- a89385c: Add the opt-in `@cfarkas/omnia/fonts.css` entry that loads the four skin fonts, with per-skin
  `fonts/neutral.css`, `fonts/pixel.css` and `fonts/brutalist.css`, and a `--omnia-palette-font-pixel`
  override token.
- 1f3e2bc: Add the `PageHeader` organism: the title block at the top of a page's content (breadcrumb slot, an
  `h1` title by default, description and actions), built on `SectionHeading` and rendering no landmark.

### Patch Changes

- 22fa00d: AppHeader: stretch the mobile panel links to the full panel width.
- 15e2215: Declare `color-scheme` per theme (`light` on `:root`, `dark` on `:root[data-theme='dark']`) so
  scrollbars, native form controls and autofill follow the active Omnia theme instead of the OS.
- 21196da: `OmniaThemeProvider` sets `lang` on the document root from the active locale, so screen readers
  read French text with French pronunciation (WCAG 3.1.1 Language of Page).
- 71f7470: Fix the 320 CSS px layout: `Stat` figures drop from 3rem to 2rem in a list narrower than 24rem;
  `Checkbox` and `Switch` inputs get a transparent hit area of at least 24×24 CSS px (WCAG 2.5.8)
  around an unchanged visible control; `NavBar` links are at least 24px tall and wrapped rows use a
  12px row gap (`--omnia-navbar-gap-y` default, was 8px).

## 0.2.0

### Minor Changes

- 1744218: Package Omnia as an ESM library: `dist/index.js` with TypeScript declarations, a single
  `@cdfarkas/omnia/styles.css` stylesheet (layer order, reset, tokens, skins and component styles), and
  `react` / `react-dom` ^19 as peer dependencies.
