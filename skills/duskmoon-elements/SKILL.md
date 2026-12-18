---
name: duskmoon-elements
description: Use Duskmoon Elements in a browser app, including leaf and aggregate registration, grouped settings, grid controls, date and time forms, properties, events, slots, and CSS parts.
---

# Duskmoon Elements

Install a leaf such as `@duskmoon-dev/el-button@2.7.1` for a route or `@duskmoon-dev/elements@2.7.1` for shared registrations. Run registrations in the browser. Match all Duskmoon packages to the same published Web version. The examples below use [Web 2.7.1](https://github.com/duskmoon-dev/duskmoon-web/releases/tag/v2.7.1).

```js
import "@duskmoon-dev/el-button/register";
```

The equivalent explicit registration uses `register()` from the leaf's root. To register the common aggregate in an app, use `registerAll()` from `@duskmoon-dev/elements` or import `@duskmoon-dev/elements/register`. From an app already using the aggregate, a leaf entry can be selected as `@duskmoon-dev/elements/el-button/register`. `registerAll()` starts Code Engine registration asynchronously. For a route that needs just the editor, import `@duskmoon-dev/el-code-engine/register` directly.

```html
<el-dm-button type="submit" variant="primary" size="md">Save</el-dm-button>
```

## Integrate with the browser app

- Look up the [registered tags and classes](references/element-catalog.md) and the leaf's documented events, slots, and `part` names. The `variant`, `size`, and event contracts belong to each element.
- Use attributes for supported scalar and boolean values. Set JavaScript properties for data with `attribute: false`, such as table rows and columns. Await `customElements.whenDefined(tag)` before interacting with lazily registered elements.
- Listen for the containing form's `submit` once. `el-dm-button` defaults to `type="button"` and forwards submitter attributes when its type is `submit`.
- Bind events directly when crossing a framework boundary. Use the dispatched name and `event.detail` from the element's contract. For example, tabs emit `change` with `value` and `oldValue`, and input uses `dm-input` and `dm-change`.
- Use `slot` on light-DOM children and `::part()` with documented parts for styling. Keep interactive controls and accessible labels in their expected slots.

With `<el-dm-table></el-dm-table>` in the page, assign the data after registration.

```js
import "@duskmoon-dev/el-table/register";

const table = document.querySelector("el-dm-table");
table.columns = [{ key: "name", label: "Name", sortable: true }];
table.data = [{ name: "Alice" }, { name: "Bob" }];
table.addEventListener("sort", (event) => console.log(event.detail));
```

## Design the page and theme

Use `el-dm-sidebar-layout` for a persistent navigation rail, `el-dm-table` for simple rows and `el-dm-pro-data-grid` for managed filtering or selection. Keep controls close to the content they change and let the table viewport own horizontal scrolling.

For a shared page, import the matching Core stylesheet and set `document.documentElement.dataset.theme = "moonlight"`. Pair Sunshine with Moonlight and Forest with Ocean. `applyTheme` from `@duskmoon-dev/el-base` writes a different preset as inline properties. Reserve it for an isolated host, since those overrides can mask later Core theme switches.

For prose editing, import `@duskmoon-dev/el-markdown-input/register`. `<el-dm-markdown-input name="body" theme="auto"></el-dm-markdown-input>` follows the inherited color scheme in Write and Preview. Its `change` event carries `detail.value` on edits. Change the parent theme without recreating the editor so the draft and caret survive.

Read the [Base API](references/core-api.md) for reactive properties, helpers, and theme presets. Use `duskmoon-art-elements` for `el-dm-art-*`.

## Grouped settings

Register `@duskmoon-dev/el-settings/register` and load the Core theme for the containing page. Use a switch tile for a binary preference, a link tile for navigation, and a plain tile with the `trailing` slot for a value or a separately labeled control.

```html
<form>
  <el-dm-settings-list>
    <el-dm-settings-section title="Notifications">
      <el-dm-settings-switch-tile
        title="Email updates"
        description="Receive a weekly summary."
        name="email_updates"
        checked
      ></el-dm-settings-switch-tile>
    </el-dm-settings-section>
  </el-dm-settings-list>
</form>
```

The switch tile submits its `value` when checked, with `on` as the default. An unchecked tile contributes no field to `FormData`. Listen for `change` to read `detail.checked` and `detail.name`. [Versioned Settings package](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/packages/elements/components/settings)

## Searchable Data Grid

Register the Pro Data Grid leaf and set `gridConfig` to opt in to the v1 grid. Assign rows via `data`. Use stable row IDs and durable column IDs. Match the host theme to Duskmoon Core for the grid's CSS variables.

```html
<el-dm-pro-data-grid id="orders"></el-dm-pro-data-grid>

<script type="module">
  import "@duskmoon-dev/el-pro-data-grid/register";

  const grid = document.querySelector("#orders");
  grid.addEventListener("grid-change", ({ detail }) => {
    if (detail.type === "row") console.log(detail.action, detail.rowId);
  });
  grid.gridConfig = {
    id: "orders",
    label: "Orders",
    selectable: true,
    pageSizes: [10, 20, 50],
    visibleRows: 10,
    columns: [
      { id: "order", field: "id", label: "Order", valueType: "text", pin: "left" },
      {
        id: "customer", field: "customer", label: "Customer", valueType: "text",
        searchable: true, filter: {}, sort: {},
      },
    ],
    rowActions: [{ name: "open", label: "Open", description: "View the order details." }],
  };
  grid.data = [{ id: "1001", customer: "Ana Reyes" }];
</script>
```

- Type in quick search or open **Advanced search** to combine filters. Use **Grid settings** to set density, font size, column visibility, order, and pinning. The footer groups paging, page size, and jump controls.
- Set `visibleRows` for a bounded viewport with sticky headers. Columns with `pin: "left"` or `pin: "right"` stay visible during horizontal scrolling.
- Row actions appear as icon buttons with a label and description. Supply a DOM node in `icon` to customize the glyph. Set `gridConfig.toolbarActions` and listen for `grid-toolbar-action` with `detail.action`. Mark the main action `primary`. Set `disabled` on selection-dependent actions from `detail.selection.rowIds` when `grid-change` reports `detail.type === "selection"`. Update records through a new `data` array and remove deleted IDs from controlled selection.
- Set `grid.loading` during a request. With no rows, the grid shows skeletons. During refresh it keeps cached rows and paging visible and disables row selection and actions. Set `refreshable: true` and listen for `grid-refresh` to reload `detail.query`. Use `empty-text` and `error-text` for messages and the `empty-actions` and `error-actions` slots for their controls.
- For server pages, set `mode: "server"` on `gridConfig`. Listen for `grid-request` and use `detail.query.pageIndex` as zero-based. Apply the returned rows with `grid.applyGridResult({ request, revision: 0, rows, rowCount })` using the event's `detail.request`. Supply `hasNextPage` when the total is unknown.
- Save and restore column preferences with `getViewSnapshot()` and `restoreViewSnapshot()`. Use `scrollToRowId(id)` to scroll to a loaded row.
- Use the registered `el-dm-grid-search`, `el-dm-grid-filter`, `el-dm-grid-filter-chips`, and `el-dm-grid-column-settings` for standalone controls. Keep the earlier column APIs for legacy consumers that need editable cells, row grouping, or exports. [Grid controls and legacy APIs](https://duskmoon-dev.github.io/duskmoon-web/elements/docs/components/pro-data-grid/)

For a standalone pager, register `@duskmoon-dev/el-pagination/register`. Set `total-items` to the item count and use the one-based `current` attribute. Add `show-size-changer` and `show-quick-jumper` to display both controls. [Pagination examples and events](https://duskmoon-dev.github.io/duskmoon-web/elements/docs/components/pagination/)

## Date and time forms

Import `@duskmoon-dev/el-date-time-picker/register` and load the Duskmoon Core stylesheet. Within a form, use a single `name` or provide both `start-name` and `end-name` for a range.

```html
<el-dm-date-time-picker
  range
  label="Maintenance window"
  start-name="starts_at"
  end-name="ends_at"
  start="2026-11-29T09:00:00"
  end="2026-11-29T10:00:00"
></el-dm-date-time-picker>
```

Use `mode="date"` for calendar dates and `mode="time"` for clock times. The default mode uses local date-time strings. Read the committed value from `value` or the bubbling `change` event's `detail.value`. Apply commits a selection, and Cancel or Escape discards the draft. [Versioned picker contract](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/packages/elements/components/date-time-picker/README.md)
