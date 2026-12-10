---
name: duskmoon-dev-core
description: Set up Duskmoon Core CSS in Tailwind v4 or plain HTML, including themes, grouped settings, static Data Grid, native overlays, and date/time pickers.
---

# Duskmoon Core CSS

Use `@duskmoon-dev/core@2.6.0` for the shared CSS classes and semantic theme tokens. The application or browser owns interaction state. Match the Web version across Duskmoon packages. For a Tailwind build, use Tailwind CSS v4.

## Load CSS

The complete Core bundle can be imported after Tailwind CSS v4.

```css
@import "tailwindcss";
@import "@duskmoon-dev/core";
```

In a selective build, register Tailwind tokens with the plugin and import the required styles and themes.

```css
@import "tailwindcss";
@import "@duskmoon-dev/core/base.css";
@import "@duskmoon-dev/core/themes/sunshine";
@import "@duskmoon-dev/core/components/button.css";
@plugin "@duskmoon-dev/core/plugin";
```

`@duskmoon-dev/core/components` loads the component barrel. `@duskmoon-dev/core/standalone.css` provides prebuilt CSS for a page without a Tailwind build. Optional effects use `@duskmoon-dev/core/effects.css` or a leaf such as `@duskmoon-dev/core/effects/aura.css`.

An extensionless component module such as `@duskmoon-dev/core/components/button` supplies `css` text and `styles`, a constructable stylesheet when available. Use the `.css` entry in CSS imports. Read the [component catalog](references/components.md) for class names and component composition.

## Apply themes and behavior

Set `data-theme` on the document root. The built-in Core themes are `sunshine`, `moonlight`, `ocean`, and `forest`. Import only the themes needed by the app and use role pairs such as `bg-surface-container text-on-surface`.

```html
<section class="bg-surface-container text-on-surface">
  <button type="button" class="btn btn-primary">Save</button>
</section>
```

Use matching native controls for form and overlay styles. For a popover, pair `popovertarget` with a unique `id` on the popover. Actual open, checked, selected, and disabled states should agree with the ARIA and visible state. For controlled composites, use the component's documented markup and implement keyboard navigation and focus with the state owner.

## Compose settings, grids, and date/time pickers

Use `@duskmoon-dev/core/components/settings.css` for grouped preferences. Use a native link for navigation and label any inline form control. [Settings markup](references/components.md#grouped-settings)

Use `@duskmoon-dev/core/components/data-grid.css` for a static grid with search and paging controls. The browser handles the native overlays. Your application applies the query, updates rows and pagination, and handles selection, row actions, and display settings. Keep the paging controls and the scrollable table in separate elements so row updates can leave the controls in place. [Static Data Grid markup](references/data-grid.md)

Use `@duskmoon-dev/core/components/date-time-picker.css` with the optional `mountDateTimePicker` JavaScript export for date, time, and local date/time fields, including ranges. [Picker setup and form example](references/components.md#date-and-time-pickers)

See the [Core package at v2.6.0](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.6.0/packages/css/core) for exports and the [Core docs](https://duskmoon-dev.github.io/duskmoon-web/core/) for live examples.
