## Omnia conventions

Omnia is a React 19 design system. Style with design tokens (CSS custom properties) and the components' own props: there are no utility classes and no CSS-in-JS.

### Wrap and set up

Wrap the whole app in `OmniaThemeProvider` once, at the root. It sets `data-theme` (`light` | `dark`), `data-skin` (`default` | `pixel` | `brutalist`) and `lang` (`en` | `fr`) on `<html>`, and every token is keyed on those attributes. Without the provider the tokens fall back to light/default and the theme and language switchers do nothing.

```jsx
const { OmniaThemeProvider, Card, Heading, Text, Button } = window.Omnia;

<OmniaThemeProvider defaultTheme="light" defaultSkin="default" defaultLocale="en">
  <Card>
    <Card.Header><Heading level={3} variantSize="md">Release notes</Heading></Card.Header>
    <Card.Body><Text>Version 2.4 ships faster search.</Text></Card.Body>
    <Card.Footer>
      <Button intent="neutral">Later</Button>
      <Button>Read more</Button>
    </Card.Footer>
  </Card>
</OmniaThemeProvider>
```

- Pass `theme`, `skin` or `locale` (controlled) or `defaultTheme`, `defaultSkin`, `defaultLocale` (uncontrolled, remembered in localStorage).
- One theme and one skin per page: the tokens live on `:root`, so two themes cannot sit side by side.
- Load `components/bundle.css` once (it carries the tokens, the fonts and every component style). The page body already gets the surface background, text colour and font from it.

### Styling idiom: tokens and props

- Components take semantic props, not class names: `intent` (`primary` | `neutral` | `success` | `warning` | `info` | `danger`), `variantSize` (`sm` | `md` | `lg`; Heading also has `xs`, `xl`, `2xl`), `invalid`, `disabled`. A prop that is native on HTML keeps its native meaning (`type`, `disabled`).
- Compound components use dot parts: `Card.Header`, `Card.Body`, `Card.Footer`, `AppHeader.Brand`, `PageHeader.Title`, `DescriptionList.Item`.
- For your own layout glue use the layout atoms (`Stack` with `direction`, `gap`, `justify`; `Grid` with `columns`; `Container` with `variantSize`) rather than ad hoc CSS.
- When you must write CSS, use only semantic tokens, never a raw hex: colours `--omnia-color-text-primary`, `--omnia-color-text-muted`, `--omnia-color-bg-surface`, `--omnia-color-bg-subtle`, `--omnia-color-border-default`, `--omnia-color-border-strong`, `--omnia-color-accent`, `--omnia-color-danger`; shape `--omnia-radius-sm|md|lg`, `--omnia-shadow-raised`; type `--omnia-font-sans`, `--omnia-font-display`; spacing `--omnia-palette-space-1` to `--omnia-palette-space-6`. Skins and dark mode reassign the semantic tokens, so anything built on them reskins for free.
- Prefer `Heading` for titles (`level` is required and picks the real h1-h6) and `Text` for body copy.

### Where the truth lives

Read these before styling or composing:

- `components/bundle.css` and `tokens.css` (or `tokens.json`): the full token list and component styles.
- `components/<Name>/README.md`: usage and examples per component.
- `components/index.d.ts`: the props contract for every component.
- `guidelines/`: the system's own docs (architecture and token contract, component and override rules).
- Labels are bilingual: the components translate their own strings from `locale`; supply your own text for your own content.
