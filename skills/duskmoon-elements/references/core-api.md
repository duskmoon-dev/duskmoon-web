# Elements Base API

`@duskmoon-dev/el-base` — provides the base class and shared utilities for the Elements family.

## Exports

| Category | Exports |
|----------|---------|
| **Base class** | `BaseElement`, `PropertyDefinition`, `PropertyDefinitions` |
| **Styles** | `css`, `combineStyles`, `cssVars`, `defaultTheme`, `resetStyles`, `lightThemeColors` |
| **Animations** | `animationStyles`, `animation`, `transition`, `durations`, `easings` |
| **Themes** | `sunshineTheme`, `moonlightTheme`, `oceanTheme`, `forestTheme`, `roseTheme`, `themes`, `applyTheme` |
| **Mixins** | `FocusableMixin`, `FormMixin`, `EventListenerMixin`, `SlotObserverMixin` |
| **Validation** | `validate`, `validateAsync`, `validators` |
| **Performance** | `debounce`, `throttle`, `scheduleIdle` |
| **Types** | `Size`, `Variant`, `ValidationState`, `BaseElementProps`, `SizableProps`, `VariantProps`, `FormElementProps`, `ValidatableProps`, `ValueChangeEventDetail`, `AttributeConverter`, `CSSValue`, `AnimationDuration`, `AnimationEasing`, `ThemeName`, `ValidationResult`, `Validator` |

## BaseElement API

| Method | Description |
|--------|-------------|
| `attachStyles(sheet)` | Add `CSSStyleSheet`(s) to shadow DOM via `adoptedStyleSheets` |
| `render(): string` | Override to return HTML string for shadow DOM content |
| `update()` | Called on property changes — the default replaces the shadow content when `render()` returns markup |
| `emit<T>(name, detail?)` | Dispatch composed, bubbling `CustomEvent` |
| `query<T>(selector)` | `shadowRoot.querySelector()` shorthand |
| `queryAll<T>(selector)` | `shadowRoot.querySelectorAll()` shorthand |
| `connectedCallback()` | Element added to DOM — always call `super.connectedCallback()` |
| `disconnectedCallback()` | Element removed from DOM — cleanup listeners |

## Mixins

| Mixin | Adds |
|-------|------|
| `FocusableMixin` | `focused` property, tabindex management, focus/blur tracking |
| `FormMixin` | `name`, `value`, `disabled`, `required` properties, `form` getter |
| `EventListenerMixin` | `addListener()` with auto-cleanup on disconnect |
| `SlotObserverMixin` | `observeSlot()` for tracking slot content changes |

## Style Utilities

```typescript
import { css, combineStyles, cssVars, defaultTheme, resetStyles } from '@duskmoon-dev/el-base';

const styles = css`:host { display: block; }`;
const combined = combineStyles(resetStyles, defaultTheme, styles);
const vars = cssVars({ 'my-color': 'red' }); // --my-color: red
```

## Theme Presets

Elements Base offers five standalone presets, `sunshine`, `moonlight`, `ocean`, `forest` and `rose`. Only the first four names also exist in Core. The two sets have different values. For a page using Core, change `data-theme` at its root. The example below scopes an Elements preset to a single host.

```typescript
import { applyTheme } from '@duskmoon-dev/el-base';
const element = document.querySelector<HTMLElement>('el-dm-button');
if (element) applyTheme(element, 'moonlight');
```

## CSS Custom Properties

The Elements Base variables below include legacy names. In page CSS using Core, pair `--color-primary` with `--color-primary-content`. For tinted backgrounds use `--color-primary-container` with `--color-on-primary-container`.

### Colors
- `--color-primary`, `--color-on-primary`
- `--color-secondary`, `--color-on-secondary`
- `--color-tertiary`, `--color-on-tertiary`
- `--color-success`, `--color-on-success`
- `--color-warning`, `--color-on-warning`
- `--color-error`, `--color-on-error`
- `--color-info`, `--color-on-info`

### Surfaces
- `--color-surface`, `--color-on-surface`
- `--color-surface-container`, `--color-surface-container-low`, `--color-surface-container-high`
- `--color-surface-variant`, `--color-on-surface-variant`
- `--color-inverse-surface`, `--color-inverse-on-surface`
- `--color-outline`, `--color-outline-variant`

### Layout
- `--spacing-xs` through `--spacing-xl`
- `--radius-sm` through `--radius-full`
- `--shadow-sm`, `--shadow-md`, `--shadow-lg`

### Typography
- `--font-family`, `--font-size-*`, `--font-weight-*`

## Validation

```typescript
import { validate, validators } from '@duskmoon-dev/el-base';

const result = validate('hello@example.com', [
  validators.required('Email is required'),
  validators.email('Must be a valid email'),
]);
// → { state: 'valid', message: undefined }
```

Built-in validators include `required`, `minLength`, `maxLength`, `pattern`, `email`, `range`, `custom`.

## Performance Utilities

```typescript
import { debounce, throttle, scheduleIdle } from '@duskmoon-dev/el-base';

const searchLater = debounce((q: string) => { /* ... */ }, 300);
const onScroll = throttle(() => { /* ... */ }, 100);
const cancel = scheduleIdle(() => { /* cleanup */ }, { timeout: 1000 });
```
