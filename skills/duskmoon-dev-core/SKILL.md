---
name: duskmoon-dev-core
description: Design and style native HTML with @duskmoon-dev/core. Choose a page shell, Tailwind v4 or standalone CSS, semantic theme tokens, settings, tables, overlays and pickers.
---

# Duskmoon Core CSS

Use `@duskmoon-dev/core@2.7.1` for the shared CSS classes and semantic theme tokens. The application or browser owns interaction state. Match the Web version across Duskmoon packages. For a Tailwind build, use Tailwind CSS v4.

## Pick a page structure

- Keep the host's existing navigation. For a new console, `.console-page` groups an app bar, sidebar and main content. Use `.sidebar-layout` for a simpler two-region layout, `.sign-page` for account access and `.home-page` for a public introduction. [Page and layout classes](references/components.md#layout-and-pages)
- Start with a native form or `.table` when HTML already supplies the behavior. Use `.settings-list` for preferences and `.data-grid` when the application owns a query, toolbar and pager.
- Put primary actions next to the task. Use `.btn.btn-primary` for Save, `.btn.btn-ghost` for Cancel and `.btn.btn-error` for Delete.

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

Set `data-theme` on the document root. Core pairs `sunshine` (light) with `moonlight` (dark), and `forest` (light) with `ocean` (dark). In a selective build import both members before offering a mode switch. Keep the theme above overlays and inherited Shadow DOM styles.

Pair a surface with `--color-on-surface`, a primary fill with `--color-primary-content`, and a tinted primary container with `--color-on-primary-container`. Core supplies complete color values. Use `var(--color-primary)` directly. Avoid hard-coded white labels, especially on Sunshine. Prefer `--color-outline` for a necessary control boundary and `--color-outline-variant` for a divider.

```html
<form class="bg-surface-container text-on-surface" method="get">
  <label for="records-query">Search records</label>
  <input id="records-query" class="input" name="q" type="search">
  <button type="submit" class="btn btn-primary">Search</button>
</form>
```

Use the full stylesheet for this form, or add `input.css` to the selective imports. Give icon-only buttons accessible names. Use a decorative SVG from the matching `@duskmoon-dev/icons` package next to visible text.

For a popover, pair `popovertarget` with a unique `id` on the popover. Use a [native confirmation dialog](references/components.md#confirmation-dialog) for a blocking choice. Actual open, checked, selected and disabled states should agree with the ARIA and visible state. For controlled composites, use the component's documented markup and implement keyboard navigation and focus with the state owner.

## Compose settings, grids, and date/time pickers

Use `@duskmoon-dev/core/components/settings.css` for grouped preferences. Use a native link for navigation and label any inline form control. [Settings markup](references/components.md#grouped-settings)

Use `@duskmoon-dev/core/components/data-grid.css` for a static grid with search and paging controls. The browser handles the native overlays. Your application applies the query, updates rows and pagination, and handles selection, row actions, and display settings. Keep the paging controls and the scrollable table in separate elements so row updates can leave the controls in place. [Static Data Grid markup](references/data-grid.md)

Use `@duskmoon-dev/core/components/date-time-picker.css` with the optional `mountDateTimePicker` JavaScript export for date, time, and local date/time fields, including ranges. [Picker setup and form example](references/components.md#date-and-time-pickers)

See the [Core package at v2.7.1](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/packages/css/core) for exports and the [Core docs](https://duskmoon-dev.github.io/duskmoon-web/core/) for live examples.
