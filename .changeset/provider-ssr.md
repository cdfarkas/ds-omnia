---
'@cfarkas/omnia': patch
---

Fix server rendering with `OmniaThemeProvider`: a theme or locale stored in the browser no longer causes a hydration error or a wrong `ThemeSwitcher` state, and components read the locale from their provider, so concurrent server renders keep their own language.
