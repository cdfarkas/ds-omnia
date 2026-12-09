# ADR 0037 — Server rendering with OmniaThemeProvider

## Status

Proposed

## Context

<!-- amends ADR 0025 -->

ADR 0025 made `OmniaThemeProvider` stateful and kept the locale mirrored into the i18n module for
non-React callers of `t()`. Two server-rendering defects followed, each reproduced by a failing test
in `src/lib/OmniaThemeProvider.test.tsx`:

- **Stored choice at hydration.** The uncontrolled provider read `localStorage` during its first
  render, so the client's first render differed from the server HTML. A stored locale raised React
  hydration error #418; a stored theme left `ThemeSwitcher` on the server's `aria-pressed`, with no
  console error.
- **Process-wide locale.** Seven components (Button, Link, Spinner, FormField, NavBar, PageTemplate,
  PageTemplate.Navbar) called `t()` without a locale and read the module locale, which a concurrent
  server render can change: a component that suspended came out in the other request's language.

`useSyncExternalStore` with a server snapshot was considered for the first defect. Rejected: it
would stop persisting the defaults on mount, which `getThemeInitScript()` users may rely on.

## Decision

- The uncontrolled provider's first render uses the defaults, like the server. A layout effect then
  applies the stored choice right after hydration, before paint, and persists it as before. Each
  axis persists only after that read, so a StrictMode double effect cannot overwrite the stored
  choice with the defaults.
- Every Omnia component passes the locale from `useTheme()` to `t()`. Outside a provider,
  `useTheme().locale` returns `getLocale()`, so `setLocale` still drives components rendered without
  one.

## Consequences

- An uncontrolled server-rendered app hydrates without error and shows the stored choice once the
  script runs; until then the page shows the default language and `ThemeSwitcher` the default
  theme. Passing the `theme`/`skin`/`locale` props from the server stays the way to match on first
  paint (the SSR section of `src/GettingStarted.mdx`).
- One server can render several locales at once. The provider's mirror into the i18n module stays
  process-wide, so a consumer's own server-rendered component passes `useTheme().locale` to `t()`.
- The provider carries a `react-hooks/set-state-in-effect` suppression for the storage read.
- No public API changes.
