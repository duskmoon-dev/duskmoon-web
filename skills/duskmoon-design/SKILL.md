---
name: duskmoon-design
description: Design or review Duskmoon Web screens from a brief, wireframe or screenshot. Choose components, layout, color roles, responsive behavior and interaction states for dashboards, lists, forms, settings and content pages.
---

# Design with Duskmoon Web

Start with the user's task and the app's existing shell. For a design request, show the proposed hierarchy, component choices and key states. For an implementation request, carry those decisions through to working controls. Preserve the requested visual direction, framework, language and level of detail.

## Choose components by behavior

Identify the main object, the decision the user needs to make, and the next action. Use representative text, units, record counts and long values to establish the layout. Reuse the host's navigation and theme controls.

| What the user needs | Duskmoon composition | Decision that changes the design |
| --- | --- | --- |
| Compare records | Table with a caption or accessible name | Use Data Grid for column preferences, interactive queries or virtual rows. Keep a short read-only list simple. |
| Change preferences | Settings list → section → tile | Use a switch for a binary value, a link for navigation and a stacked row for a wide control. |
| Enter a record | Form with labeled inputs, contextual help and a submit action | Use date or time controls for single values and a range picker for a coordinated interval. |
| Inspect a record | Detail page, drawer or dialog | Prefer a route for shareable details, a drawer to retain list context and a dialog for a short blocking decision. |
| Confirm or recover | Inline status, alert or confirmation dialog | Announce a routine save in place. Put a retry beside a failure. For an irreversible choice, name the object and consequence and focus the safer option first. |
| Understand a trend | Chart with a title, units and a text summary | Keep exact values accessible in a table or details. Add filtering only when it answers a real question. |
| Read or edit content | Markdown body, Markdown Input or Code Engine | Choose by whether the user reads, writes formatted prose or edits source. |

For concrete compositions and their narrow-screen and failure states, read [screen patterns](references/screens.md).

## Match the host

Check the installed manifest and a nearby screen before choosing imports. The names below refer to Web 2.7.1. Use the public contract for the chosen renderer. Similar names can have different props, events and form behavior.

| Host | Primary action | Interactive grid |
| --- | --- | --- |
| Core HTML | `<button type="submit" class="btn btn-primary">Save</button>` | `.data-grid` styles a table. The app supplies behavior. |
| React / Next.js | `<Button type="submit" color="primary" appearance="filled">Save</Button>` | `DataGrid` from `@duskmoon-dev/components/data-grid` |
| Custom elements | `<el-dm-button type="submit" variant="primary">Save</el-dm-button>` | `el-dm-pro-data-grid` with `gridConfig` and `data` properties |
| Phoenix LiveView | `<.dm_btn type="submit" variant="primary">Save</.dm_btn>` | Native table and search controls, or `dm_data_grid` with its React hook |
| Yew | `Button` with `native_type={NativeButtonType::Submit}`, `ButtonAppearance::Filled` and `Color::Primary` | `DataGrid` with typed columns and rows |

Use one owner for each value, selection, request and overlay. Keep routing, permissions and saving with the application. Handle submission once on the form. Check the actual submitter and submitted values.

When available, use the matching implementation skill for imports and examples. Choose `duskmoon-dev-core` for HTML, `duskmoon-components` for React, `duskmoon-elements` for custom elements, `duskmoon-phoenix` for HEEx or `duskmoon-yew` for Rust. Use `duskmoon-icons` for glyphs and `duskmoon-visualization` for charts.

## Establish the visual hierarchy

- Set a clear page title and group the principal action with its object. Keep filters next to the results, row actions inside the row and bulk actions near the selection count. A continuous table or settings group usually needs one enclosing surface.
- Use the host type scale. Give a page title more weight than section headings, keep labels legible and align quantities by their numeric edge. Use tabular numerals for changing metrics. Preserve space for long translated labels and validation messages.
- Use a tighter gap within related controls than between sections. With the complete Core stylesheet, `--spacing-2`, `--spacing-4` and `--spacing-6` give an 8 / 16 / 24 px starting rhythm. Use `--radius-field` for custom fields and `--radius-box` for panels when extending the theme. Let library components keep their own shapes.
- In Sunshine, keep the warm surface visible. Use amber for emphasis, lavender for supporting actions and sky blue for complementary information. Let the paired dark theme supply its own colors. A neutral Cancel and a clearly labeled destructive action convey more than three equally strong buttons.

## Use the shipped roles

Apply `data-theme` to the document root so overlays inherit it. Core pairs `sunshine` with `moonlight` and `forest` with `ocean`. Keep the user's theme family when switching modes. For scoped themes, check where portaled content mounts.

Use the following names after `--color-` in CSS, for example `color: var(--color-on-surface)`. These variables already contain complete CSS colors.

| Purpose | Background | Foreground |
| --- | --- | --- |
| Page and grouped content | `surface` or `surface-container-low` | `on-surface`, with `on-surface-variant` for supporting text |
| Principal action | `primary` | `primary-content` |
| Selected item | `primary-container` | `on-primary-container` plus a check or current marker |
| Destructive action | `error` | `error-content` |
| Inline failure | `error-container` | `on-error-container` plus a reason and recovery action |

Use the same fill/content and container/on-container pairing for secondary, tertiary, info, success and warning. Use `outline` for necessary boundaries and `outline-variant` for decorative dividers. On light surfaces prefer `on-primary-container` over a bright primary fill for small linked text. Check actual contrast in each mode. Keep keyboard focus distinguishable from selection.

## Check the result

Exercise the main task with a keyboard and a narrow viewport. Check focus after dismissal, long values, empty results, slow requests and a failed save. Scroll wide data inside its own viewport. Preserve the draft and selection when the theme or layout changes. Name icon-only controls, hide decorative glyphs and keep status text visible without color. For a design review, distinguish observed problems from untested states.

[Core themes and components](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/packages/css/core) · [Live examples](https://duskmoon-dev.github.io/duskmoon-web/)
