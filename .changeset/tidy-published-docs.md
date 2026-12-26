---
'@cfarkas/omnia': patch
---

`getThemeInitScript()` now escapes `<` in the `theme` and `skin` you pass, so a value read from a cookie or a URL can no longer close the inline `<script>`. Its output for valid values is unchanged. The Icon docs now name `ICON_GLYPHS` as the list of glyphs.
