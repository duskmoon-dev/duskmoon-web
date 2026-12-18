# Core components and optional effects

Import a component's CSS as `@duskmoon-dev/core/components/{name}.css`. The corresponding extensionless exports supply stylesheet modules where listed in the package metadata. Use `@duskmoon-dev/core/components` to load the aggregate component stylesheet.

### Actions

- `button` — `.btn`, semantic `.btn-primary` through `.btn-error`, `.btn-outlined`, `.btn-ghost`, `.btn-text`, `.btn-tonal`, size and loading modifiers.
- `circle-menu` — `.circle-menu`, `.circle-menu-toggler`, `.circle-menu-list`, `.circle-menu-item`, semantic and size modifiers.
- `dropdown` — `.dropdown` with native Popover `.dropdown-content`, placement uses `.dropdown-block-start`, `.dropdown-block-end`, `.dropdown-inline-start`, or `.dropdown-inline-end`.
- `fab` — `.fab`, `.fab-trigger`, `.fab-speed-dial`, `.fab-actions`, `.fab-action`, `.fab-label`, use native Popover or `.fab-controlled` plus `.fab-open`.
- `swap` — `.swap`, `.swap-input`, `.swap-on`, `.swap-off`, optional `.swap-rotate` and `.swap-active`.
- `theme-controller` — `.theme-controller`, `.theme-controller-item`, `.theme-controller-label`, dropdown form uses `.theme-controller-dropdown`, `.theme-controller-trigger`, `.theme-controller-menu`.
- `toggle` — `.toggle-btn`, `.toggle-btn-active`, `.toggle-group`, `.toggle-segmented`, `.toggle-chip`, `.toggle-filled`, `.toggle-outlined`.

### Data Entry

- `autocomplete` — `.autocomplete`, `.autocomplete-input`, `.autocomplete-toggle`, `.autocomplete-dropdown`, `.autocomplete-option`, the controller owns filtering and selection.
- `cascader` — `.cascader`, `.cascader-trigger`, `.cascader-dropdown`, `.cascader-panels`, `.cascader-panel`, `.cascader-option`, use a native Popover surface.
- `checkbox` — `.checkbox`, sizes, semantic variants, and native `:indeterminate` styling.
- `datepicker` — `.datepicker`, `.datepicker-input`, `.datepicker-trigger`, `.datepicker-dropdown`, `.datepicker-calendar`, `.datepicker-day`, native inputs are preferred when sufficient.
- `date-picker` and `time-picker` — convenience CSS bundles for the corresponding `.dm-datetime-picker` mode. Set the controller's `mode` explicitly.
- `date-time-picker` — `.dm-datetime-picker` and its controls, calendar, and popover. Use the optional Core controller to mount date, time, and local date/time pickers. [Picker setup](#date-and-time-pickers)
- `file-input` — `.file-input`, size, semantic, and `.file-input-ghost` variants.
- `file-upload` — `.file-upload`, `.file-upload-dropzone`, `.file-upload-input`, `.file-upload-list`, `.file-upload-item`, the application owns drag/drop and uploads.
- `filter-group` — `.filter-group` composed with `.chip`, semantic modifiers such as `.filter-group-primary`.
- `form` — compatibility aggregate for input, checkbox, radio, toggle switch, select, textarea, range, and form-group styles, it adds no classes.
- `form-group` — `.form-group`, `.form-label`, `.form-control`, `.helper-text`, `.fieldset`, `.fieldset-legend`.
- `input` — `.input`, semantic, size, `.input-outlined`, `.input-filled`, and `.input-ghost` modifiers.
- `multi-select` — `.multi-select`, `.multi-select-trigger`, `.multi-select-tags`, `.multi-select-tag`, `.multi-select-dropdown`, `.multi-select-option`.
- `otp-input` — `.otp-input` label with 1–8 empty `aria-hidden="true"` spans followed by one `.otp-code` input, match native length/pattern constraints. `.otp-input-joined`, XS–XL sizes, seven semantic colors, ghost/filled/underline variants. Use `type="password"` for masked PIN entry, one native value owns editing, paste, selection and reset.
- `radio` — `.radio`, sizes and semantic variants, use native radio grouping.
- `range` — `.range`, size and semantic variants for a native range input.
- `rating` — `.rating`, `.rating-input`, `.rating-icon`, `.rating-half`, size, semantic, and read-only modifiers.
- `segment-control` — `.segment-control`, `.segment-item`, `.segment-item-active`, sizes and semantic variants.
- `select` — `.select`, `.select-filled`, `.select-outlined`, sizes, semantic variants, and `.select-ghost`.
- `slider` — composite `.slider`, `.slider-track`, `.slider-track-filled`, `.slider-thumb`, `.slider-mark`, the application owns its value model.
- `switch` — `.switch`, sizes, semantic variants, `.switch-ghost`, `.switch-label`, and `.switch-group` around a native checkbox.
- `textarea` — `.textarea`, container/label/helper classes, semantic variants, fill and resize modifiers.
- `time-input` — `.time-input`, `.time-input-segments`, `.time-input-segment`, `.time-input-period`, use native time inputs when sufficient.
- `toggle-switch` — `.toggle`, compact native-checkbox switch with sizes, semantic variants, and `.toggle-ghost`.
- `tree-select` — `.tree-select`, `.tree-select-trigger`, `.tree-select-dropdown`, `.tree-select-options`, `.tree-select-node`, `.tree-select-node-toggle`, use a native Popover surface.
- `validator` — state styles shared by `.form-group`, native validity selectors, and data-input classes, use `.info`, `.warning`, `.success`, or `.error` deliberately.

### Data Display

- `avatar` — `.avatar`, `.avatar-placeholder`, sizes, shapes, semantic variants, groups, and status indicators.
- `badge` — `.badge`, semantic, outline, tonal, dot, indicator, and size variants.
- `card` — `.card`, `.card-body`, `.card-header`, `.card-footer`, `.card-title`, `.card-actions`, surface and interaction variants.
- `carousel` — `.carousel`, `.carousel-item`, horizontal/vertical scroll snap and start/center/end alignment.
- `chat` — `.chat`, `.chat-start`, `.chat-end`, `.chat-bubble`, `.chat-reasoning`, `.chat-tool`, `.chat-typing`, plus optional scroll indicators.
- `chip` — `.chip`, semantic, outlined, tonal, ghost, clickable, selected, disabled, and size variants.
- `code-block` — `.code-block`, `.code-header`, `.code-title`, `.code-language`, `.copy-button`, `.code-content`.
- `countdown` — `.countdown`, `.countdown-value`, size, animation, and semantic modifiers. The application updates time.
- `diff` — `.diff`, `.diff-before`, `.diff-after`, `.diff-label`, set `--diff-position` or use the range controller.
- `indicator` — `.indicator`, `.indicator-item`, block and inline placement modifiers.
- `kbd` — `.kbd`, sizes, semantic variants, and `.kbd-ghost`.
- `list` — `.list`, `.list-item`, `.list-item-content`, `.list-item-leading`, `.list-item-trailing`, density and interaction variants.
- `loading` — `.loading`, `.loading-spinner`, `.loading-dots`, `.loading-bars`, sizes and semantic variants.
- `mask` — `.mask`, `.mask-circle`, `.mask-squircle`, `.mask-square`, `.mask-diamond`, `.mask-hexagon`, `.mask-triangle`.
- `progress` — `.progress`, `.progress-bar`, semantic, size, striped, and indeterminate variants.
- `radial-progress` — `.radial-progress`, set `--radial-progress-value`, with size and semantic modifiers.
- `skeleton` — `.skeleton`, text, circle, rect, rounded, avatar, button, image, card, group, size, and static variants.
- `settings` — `.settings-list`, `.settings-section` and `.settings-row` for grouped preferences. [Settings markup](#grouped-settings)
- `stat` — `.stats`, `.stat`, `.stat-title`, `.stat-value`, `.stat-desc`, `.stat-figure`, `.stat-actions`, responsive and semantic variants.
- `table` — `.table`, surface, zebra/striped, hover, border, density, sticky-header, sortable, selectable, pinned-column, and responsive variants.
- `data-grid` — `.data-grid`, `.data-grid-viewport`, `.data-grid-pagination`, and grid states, with the styles for the table and its controls. [Static Data Grid markup](data-grid.md)
- `timeline` — `.timeline`, `.timeline-item`, `.timeline-marker`, `.timeline-content`, semantic and layout variants.

### Feedback and Overlays

- `alert` — `.alert`, `.alert-icon`, `.alert-content`, `.alert-title`, `.alert-actions`, semantic, layout, outline, filled, and ghost variants.
- `bottomsheet` — `.bottomsheet`, `.bottomsheet-backdrop`, `.bottomsheet-header`, `.bottomsheet-content`, `.bottomsheet-footer`, supports native and controlled open states.
- `collapse` — `.collapse`, `.collapse-trigger`, `.collapse-content`, native `details[open]` or controlled `.collapse-open` / `.collapse-closed`.
- `dialog` — style a native `<dialog class="dialog">`, `.dialog-box`, `.dialog-header`, `.dialog-body`, `.dialog-footer`, sizes and placement modifiers.
- `drawer` — `.drawer`, `.drawer-header`, `.drawer-body`, `.drawer-footer`, native Popover or Dialog variants and controlled directional aliases.
- `modal` — use `<dialog class="modal">` with `.modal-box` and `.modal-action` or `.modal-footer`. The browser provides `::backdrop`. [Confirmation dialog](#confirmation-dialog)
- `popover` — `.popover`, `.popover-body`, `.popover-header`, `.popover-footer`, placement, size, color, modal, and arrow modifiers.
- `snackbar` — `.snackbar-container`, `.snackbar`, `.snackbar-message`, `.snackbar-action`, `.snackbar-close`, positions, open aliases, and semantic variants.
- `toast` — `.toast-container`, `.toast`, `.toast-content`, `.toast-actions`, native Popover or controlled aliases, positions, and semantic variants.
- `tooltip` — `.tooltip` on `popover="hint"`, placement, color, size, multiline, and no-arrow modifiers.

### Navigation

- `bottom-navigation` — `.bottom-nav`, `.bottom-nav-item`, `.bottom-nav-icon`, `.bottom-nav-label`, active, surface, semantic, and size modifiers.
- `breadcrumbs` — `.breadcrumbs`, `.breadcrumb-item`, `.breadcrumb-link`, `.breadcrumb-separator`, separator, semantic, size, contained, and nowrap variants.
- `link` — `.link`, hover, semantic, neutral, and inherit variants.
- `megamenu` — `.megamenu`, `.megamenu-bar`, `.megamenu-trigger`, `.megamenu-panel`, `.megamenu-grid`, native Popover desktop and disclosure mobile compositions.
- `menu` — `.menu`, `.menu-item`, `.menu-title`, native Popover positioning, horizontal/vertical, and compact variants.
- `navbar` — `.navbar`, `.navbar-start`, `.navbar-center`, `.navbar-end`, `.navbar-brand`, `.navbar-item`, semantic, responsive, sticky, bordered, and size variants.
- `navigation` — compatibility aggregate for dropdown, navbar, menu, breadcrumbs, tabs, pagination, link, and megamenu, it adds no classes.
- `nested-menu` — `.nested-menu`, `.nested-menu-title`, native nested `details`, sizes, bordered, and compact variants.
- `pagination` — `.pagination`, `.pagination-item`, `.pagination-prev`, `.pagination-next`, `.pagination-ellipsis`, `.pagination-info`, and style and semantic variants. Use `.pagination-size-changer > select` and `.pagination-jumper > input` inside the same pager for compact controls.
- `stepper` — `.stepper`, `.stepper-step`, `.stepper-step-button`, `.stepper-step-icon`, `.stepper-step-content`, active, completed, error, disabled, vertical, and semantic states.
- `tabs` — `.tabs`, `.tab`, `.tab-active`, pill, tonal, boxed, lifted, vertical, scrolling, alignment, size, and semantic variants.

### Layout and Pages

- `accordion` — `.accordion`, `.accordion-item`, `.accordion-header`, `.accordion-content`, native `details` or controlled open aliases and style modifiers.
- `appbar` — `.appbar`, `.appbar-nav`, `.appbar-title-group`, `.appbar-actions`, fixed/sticky, top/bottom, surface, semantic, and size variants.
- `console-page` — `.console-page`, `.console-page-frame`, `.console-page-appbar`, `.console-page-sidebar`, `.console-page-main`, compact and mobile menu composition.
- `divider` — `.divider`, vertical, thickness, line-style, semantic, inset, content, and spacing variants.
- `footer` — `.footer`, horizontal/vertical, title, and centered layouts.
- `hero` — `.hero`, `.hero-content`, `.hero-overlay`, start/center/end alignment.
- `home-page` — `.home-page`, `.home-page-frame`, `.home-page-header`, `.home-page-nav`, `.home-page-main`, `.home-page-hero`, `.home-page-footer`.
- `join` — `.join`, `.join-item`, horizontal or vertical grouping.
- `markdown-body` — apply `.markdown-body` to rendered Markdown content.
- `sidebar-layout` — `.sidebar-layout`, `.sidebar-layout-sidebar`, `.sidebar-layout-content`, start/end, compact, and hidden variants.
- `sign-page` — `.sign-page`, `.sign-page-frame`, `.sign-page-aside`, `.sign-page-main`, `.sign-page-content`.
- `stack` — `.stack`, top/bottom/start/end offsets.

## Grouped settings

Import `@duskmoon-dev/core/components/settings.css` in a selective build. The section heading labels the group, and `.settings-section-items` supplies the shared surface and inset separators. Load `@duskmoon-dev/core/components/switch.css` for the native checkbox styled as a switch.

```html
<form class="settings-list">
  <section class="settings-section" aria-labelledby="notifications-title">
    <h2 class="settings-section-title" id="notifications-title">Notifications</h2>
    <ul class="settings-section-items" role="list">
      <li>
        <div class="settings-row">
          <span class="settings-row-content">
            <label class="settings-row-title" for="email-updates">Email updates</label>
            <span class="settings-row-description" id="email-help">Receive a weekly summary.</span>
          </span>
          <span class="settings-row-trailing">
            <input class="switch" type="checkbox" role="switch" id="email-updates"
                   name="email_updates" aria-describedby="email-help">
          </span>
        </div>
      </li>
    </ul>
  </section>
</form>
```

For a navigation row, put `.settings-row` on its native link and use `.settings-row-trailing` for the current value. Apply `.settings-row-stacked` to a row with a wider inline control. [Versioned Settings showcase](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/apps/css-docs/src/content/docs/en/components/settings.mdx)

## Date and time pickers

With the full Core stylesheet, mount the controller inside a form. In a selective build, import `button.css`, `datepicker.css`, and `date-time-picker.css` from the Core component exports along with the base and theme.

```html
<form method="get">
  <div id="appointment-picker"></div>
  <button class="btn btn-primary" type="submit">Find appointments</button>
</form>
```

```ts
import { mountDateTimePicker } from "@duskmoon-dev/core/date-time-picker";

const host = document.querySelector<HTMLElement>("#appointment-picker");
if (host) {
  mountDateTimePicker(host, {
    label: "Appointment",
    precision: "minute",
    defaultValue: "2026-12-03T09:30:00",
    input: { name: "appointment_at", required: true },
  });
}
```

Use `mode: "date"` or `mode: "time"` to show one set of controls. Set `range: true` and provide `startInput` and `endInput` for named range endpoints. The picker submits confirmed values as `YYYY-MM-DD`, `HH:mm:ss`, or local `YYYY-MM-DDTHH:mm:ss` according to the mode. Apply commits a draft and Cancel restores the confirmed value. Use the returned controller's `destroy()` when the host is removed.

## Confirmation dialog

Interrupt the task only when the user needs to make a decision. State what will be lost, let the safer option receive initial focus and keep the current draft on Escape. Place this dialog outside any existing form.

```html
<button type="button" class="btn btn-ghost" commandfor="discard-draft" command="show-modal">
  Discard draft
</button>
<dialog class="modal modal-sm" id="discard-draft"
        aria-labelledby="discard-title" aria-describedby="discard-reason">
  <div class="modal-box">
    <h2 id="discard-title" class="modal-title">Discard this draft?</h2>
    <p id="discard-reason">Your unsaved edits will be lost.</p>
    <form method="dialog" class="modal-footer">
      <button type="submit" class="btn btn-ghost" value="cancel" autofocus>Keep editing</button>
      <button type="submit" class="btn btn-error" value="discard">Discard changes</button>
    </form>
  </div>
</dialog>
```

Handle the dialog form's `submit` once. Discard only when `event.submitter?.value === "discard"`. The browser closes the dialog on submission and returns focus to the trigger. If the target browser lacks `commandfor`, open the dialog with `showModal()` from the trigger's click handler. Test both cancellation paths.

## Utilities

With Tailwind v4 and the Core plugin, the positive integer suffix sets the minimum column width in units of `0.25rem`. Scan the templates containing these classes. For example, `48` sets a 12rem minimum capped at the container width. Use `auto-fill` to retain empty tracks or `auto-fit` to stretch the occupied tracks.

```html
<div class="grid grid-cols-auto-fill-48 gap-4">...</div>
<div class="grid grid-cols-auto-fit-72 gap-4">...</div>
```

Use `.sr-only` for visually hidden accessible text and `focus:not-sr-only` for a focus-revealed skip link.

## Optional Effects

For a single effect, import just the leaf. Use `@duskmoon-dev/core/effects.css` instead when the page needs the bundle.

```css
@import "@duskmoon-dev/core/effects/aura.css";
```

The available effects are `aura`, `hover-3d`, `hover-gallery`, and `text-rotate`. Stylesheet modules use `@duskmoon-dev/core/effects` and `@duskmoon-dev/core/effects/{name}`. In SSR, the module returns `null` constructable stylesheets.

Hover Gallery and Text Rotate animate from their documented child markup without JavaScript. An optional Text Rotate pause button needs a small application controller to toggle `.text-rotate-paused` and synchronize `aria-pressed`.
