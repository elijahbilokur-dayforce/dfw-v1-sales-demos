# Building with Everest (Dayforce design system)

## Non-negotiables

1. **Everest only.** Every control comes from this library — never `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>`, `<img>`, `<a>`, or `<dialog>` when a component exists (`Button`, `TextField`, `Dropdown`, `TextArea`, `TableKit`/`Table`, `Image`, `Link`, `Modal`). Full need→component matrix: `guidelines/everest-rules.md`.
2. **Tokens only.** Custom CSS is layout glue speaking `var(--evr-*)` and `evr*` typography classes — no hex/rgb literals, no raw px for spacing/radius/font sizes, no `!important`, no hand-rolled fonts. Full vocabulary + all 299 icon names: `guidelines/everest-tokens-and-icons.md`.
3. **Never restyle component internals.** Variants come from props, never from CSS overrides of a component's (hashed, unstable) classes.
4. **Never guess names.** Props come from `.d.ts`, usage from `.prompt.md`, icon/illustration names from the registries (`ICON_NAMES`, `ACCENT_ICON_NAMES`, `SPOT_ILLUSTRATION_NAMES`, …).
5. **Dayforce anatomy.** Screens follow the standard frame — nav / omnibar / content / panels: `guidelines/dayforce-screen-anatomy.md`.

## Setup: wrap every app root in EverestProvider

```tsx
import { EverestProvider, Button } from '@ceridianhcm/components';

export default function App() {
  return (
    <EverestProvider id="app">
      {/* your UI */}
    </EverestProvider>
  );
}
```

`EverestProvider` (required `id` prop) supplies breakpoint/window-size context, the theme token provider, and icon configuration. Without it, components that read breakpoints or icon context render wrong or not at all. Dark mode: pass `darkMode` to the provider (token overrides apply automatically). Icons (`Icon`, `AccentIcon`, `SocialMediaIcon`, and every component embedding them) fetch SVGs at runtime from the public Dayforce CDN (`static.dayforcehcm.com`) — network access is expected; no key needed.

## Styling idiom: component props + `--evr-*` tokens. No utility classes.

Components carry their design language in **props** (`variant`, `size`, `status`, …) — never restyle a component with CSS overrides. Two conventions apply across the library: **most components require an `id: string` prop** (91 of 114 do — always pass a unique one), and icons are referenced **by name string** (e.g. `startIcon="calendar"` on Button) from the built-in icon set. For your own layout glue (containers, gaps, custom text), use the Everest CSS custom properties:

| Family | Examples (real names) |
|---|---|
| Surfaces | `--evr-surfaces-root-primary` (page bg), `--evr-surfaces-primary-default` (card bg), `--evr-surfaces-primary-hovered`, `--evr-surfaces-secondary-default`, status: `--evr-surfaces-status-error-lowemp` |
| Text/content | `--evr-content-primary-highemp` (headings), `--evr-content-primary-default` (body), `--evr-content-primary-lowemp` (captions), `--evr-content-primary-inverse` |
| Interactive | `--evr-interactive-primary-default` / `-hovered` / `-pressed` / `-focus`, status variants `--evr-interactive-status-error-default` … |
| Borders | `--evr-borders-primary-default`, `--evr-borders-decorative-lowemp`, `--evr-borders-status-error` |
| Spacing | `--evr-spacing-4xs` → `--evr-spacing-4xl` (use for padding/gap/margins) |
| Radius | `--evr-radius-*` (8 steps) |
| Type | `--evr-font-family-heading`, `--evr-font-family-body`, `--evr-font-size-md/lg/…`, `--evr-line-height-*` |

Typography for free text uses the theme's **global classes** (they set family, size, weight, color together): `evrDisplay1Text`, `evrDisplay2Text`, `evrHeading1`–`evrHeading4`, `evrBodyText1`, `evrBodyText2`, `evrCaptionText`, `evrUtilityText1`, `evrUtilityText2`, plus modifiers `evrBold`, `evrDemiBold`, `evrInverse`, and `evrHyperlink` for links. Prefer these over hand-rolled font CSS.

## Where the truth lives

- `styles.css` → imports `tokens/theme-tokens-light.css` (all 420 tokens), `tokens/theme-tokens-dark.css` (`.dark-theme` scope), `tokens/theme-globals.css` (the typography classes above), `fonts/fonts.css` (Clarika Geometric/Clarika Grotesque/Inter — already bundled), and `_ds_bundle.css` (compiled component styles). Read the token files before inventing a value.
- Per-component API: each component's `.d.ts` (props contract) and `.prompt.md` (usage guide with examples).
- `guidelines/` — the build rules (`everest-rules.md`), Dayforce screen anatomy (`dayforce-screen-anatomy.md`), and the full token/typography/icon vocabulary (`everest-tokens-and-icons.md`). Read them before your first design in this system.

Working loop for every screen: lay it out from the anatomy guide → pick each element from the rules matrix → read that component's `.prompt.md` and `.d.ts` before writing JSX → style the glue only with the token vocabulary → run the self-check at the end of `everest-rules.md` before delivering.

## Idiomatic example

```tsx
import { EverestProvider, Button, NotificationBanner } from '@ceridianhcm/components';

export default function Screen() {
  return (
    <EverestProvider id="screen">
      <main style={{ background: 'var(--evr-surfaces-root-primary)', padding: 'var(--evr-spacing-lg)' }}>
        <h1 className="evrHeading2">Team settings</h1>
        <NotificationBanner id="pw-banner" status="info">
          Must be at least 5 characters long and include a special character.
        </NotificationBanner>
        <div style={{ display: 'flex', gap: 'var(--evr-spacing-sm)', marginBlockStart: 'var(--evr-spacing-md)' }}>
          <Button id="save" label="Save" variant="primary" />
          <Button id="cancel" label="Cancel" variant="secondary" />
        </div>
      </main>
    </EverestProvider>
  );
}
```

Component-specific props vary — always check the component's `.d.ts`/`.prompt.md` rather than guessing prop names.

# CeridianhcmComponents (@ceridianhcm/components@1.53.54)

This design system is the published @ceridianhcm/components React library, bundled as a single
browser global. All 114 components are the real upstream code.

## Where things are

- `_ds_bundle.js` — the whole-DS bundle at the project root; loads every component to `window.CeridianhcmComponents`. First line is a `/* @ds-bundle: … */` metadata header.
- `styles.css` — the single stylesheet entry: it `@import`s the tokens, fonts, and component styles (`_ds_bundle.css`). Link this one file.
- `components/<group>/<Name>/<Name>.prompt.md` (example JSX + variants), `<Name>.d.ts` (types), `<Name>.html` (variant grid).
- `tokens/*.css` — CSS custom properties, names verbatim from upstream.
- `fonts/` — `@font-face` files + `fonts.css` (when the package ships fonts).
- `guidelines/` — the design system's own usage guidance (3 doc(s), see `guidelines/index.md`). Read these before composing larger layouts.

For a specific component, `read_file("components/<group>/<Name>/<Name>.prompt.md")`.

## Loading

Add these two lines to your page once (React must be on the page first):

```html
<link rel="stylesheet" href="styles.css">
<script src="_ds_bundle.js"></script>
```

Components are then available at `window.CeridianhcmComponents.*`. Mount into a dedicated child node (e.g. `<div id="ds-root">`), not the host page's own React root, so the two trees don't collide:

```jsx
const { AccentIcon } = window.CeridianhcmComponents;
ReactDOM.createRoot(document.getElementById('ds-root')).render(<AccentIcon />);
```

Wrap the tree in the provider — most components read theme/i18n from context:

```jsx
<EverestProvider id={"everest-provider"}>{children}</EverestProvider>
```

## Tokens

420 CSS custom properties from @ceridianhcm/theme. Names are
preserved verbatim from upstream. See `tokens/` for the full list.

- **color** (81): `--evr-focus-ring-color`, `--evr-focus-ring-color-inverse`, `--evr-surfaces-root-primary`, …
- **typography** (34): `--evr-font-family-heading`, `--evr-font-family-body`, `--evr-font-size-xs`, …
- **radius** (9): `--evr-radius-4xs`, `--evr-radius-3xs`, `--evr-radius-2xs`, …
- **other** (296): `--evr-brand-gradient`, `--evr-brand-default`, `--evr-brand-darken-12`, …

## Components

### icons
- `AccentIcon`
- `HighlightedIcon`
- `Icon`
- `SocialMediaIcon`

### components
- `Accordion`
- `Avatar`
- `AvatarGroup`
- `Badge`
- `Breadcrumb`
- `Card` (compound: `Card.Body`, `Card.Content`, `Card.Footer`, `Card.FooterActionButtons`, `Card.FooterActionIconButtons`, `Card.Header`, …)
- `Chat`
- `Checkbox`
- `CheckboxTile`
- `CheckboxTileGroup`
- `Combobox`
- `DatePicker`
- `Divider`
- `Dropdown`
- `EmptyState`
- `FileStatus`
- `FloatingWindow`
- `FormStepper`
- `HelpText`
- `Image`
- `MediaObject`
- `Modal`
- `MultiSelect`
- `NavSidePanel`
- `NotificationBanner`
- `NumberBadge`
- `Popover`
- `PopoverMenu`
- `Progress`
- `SideMenu`
- `SidePanel`
- `SimpleFilterDateRange`
- `Spinner`
- `StackPanel`
- `Switch`
- `TableKit`
- `Toggletip`
- `Toolbar`
- `Tooltip`
- `TreeView`
- `Uploader`

### toolbox
- `AnchoredOverlay`
- `Calendar`
- `CheckboxBase`
- `CheckboxInput`
- `ContainerBase`
- `FocusRing`
- `FocusTrap`
- `FormFieldContainer`
- `FormStep`
- `KeyboardNavigationZone`
- `ListBox`
- `ListItem`
- `ListItemGroup`
- `MenuList`
- `Overlay`
- `SelectContainer` — SelectContainer is an internal component for Selection components (dropdown, multiSelect, comboBox)
- `StatusMessage`
- `TextFieldBase`
- `TriggerAreaStyledOverlay` — TriggerAreaStyledOverlay is an internal component

### buttons
- `Button`
- `IconButton`

### page
- `ContentContainer`
- `FeatureNav`
- `Omnibar`
- `PageContent`
- `PageShell`
- `SectionHeader`
- `SectionPanel`

### text-fields
- `DateField`
- `DateRangeField`
- `FormattedTextField`
- `NumberField`
- `SearchField`
- `TextArea`
- `TextField`

### file-dropzone
- `FileDropzone`
- `FileUploadTemplate`

### uploader
- `FileStatusWindow`

### illustrations
- `HeroIllustration`
- `SpotIllustration`

### misc
- `Layout` (compound: `Layout.ContextPanel`, `Layout.BodyContent`)

### links
- `Link`
- `SocialMediaLink`

### menulistitem
- `MenuListItem`

### patterns
- `Pagination`
- `ShowcaseBanner`
- `Table`
- `Widget`

### radio-buttons
- `RadioButton`
- `RadioButtonGroup`

### radio-tiles
- `RadioTile`
- `RadioTileGroup`

### segmented-button
- `SegmentedButton`
- `SegmentedButtonGroup`

### select-tiles
- `SelectTile`
- `SelectTileGroup`

### simplefilter
- `SimpleFilterControlGroup`
- `SimpleFilterTagGroup`

### templates
- `SimpleFilterCustomControl`
- `SimpleFilterMultiSelect`
- `SimpleFilterToggle`
- `TileTemplate`

### tabs
- `Tab`
- `TabGroup`

### tags
- `Tag`
- `TagGroup`

### toasts
- `Toast`
- `ToastProvider`

### typography
- `ValidationText`
