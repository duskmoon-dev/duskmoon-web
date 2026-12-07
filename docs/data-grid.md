# Data grid

The v1 grid separates query, view and selection state. The row model runs filtering, ordered sorting and pagination before windowing. In server mode the application supplies the current page and a total count or a has-next-page flag. The grid renders the supplied rows directly.

| Consumer | Entry point | Example and usage |
| --- | --- | --- |
| Core and Tailwind | `@duskmoon-dev/core/components/data-grid.css`, CSS text or a constructable stylesheet from `@duskmoon-dev/core/components/data-grid` | [Static HTML style reference](../apps/css-docs/src/content/docs/en/components/data-grid.mdx) |
| Headless JavaScript | `@duskmoon-dev/data-grid-core`, `/browser`, `/bridge` | [Protocol and fixtures](../specs/data-grid/v1/README.md) · [Engine API](../packages/engines/data-grid-core/README.md) |
| Native React | `@duskmoon-dev/components/data-grid` | [Orders and loading states](../apps/react-docs/src/pages/components/data-grid.astro) · [Component package](../packages/react/components/README.md) |
| Custom elements | `@duskmoon-dev/el-pro-data-grid/register` | [Orders playground](../apps/elements-playground/data-grid.html) · [Interactive example](../apps/elements-docs/src/content/docs/components/data-grid.mdx) · [Properties and events](../apps/elements-docs/src/content/docs/components/pro-data-grid.mdx) |
| Phoenix LiveView | `dm_data_grid`, `dm_grid_search`, `dm_grid_filters`, `dm_grid_filter_chips`, `dm_grid_column_settings`, `duskmoon_phoenix/react-data-grid` | [HEEx and snapshot guide](../phoenix/apps/duskmoon_phoenix/guides/data-grid.md) · [Server example](../phoenix/apps/duskmoon_storybook/lib/duskmoon_storybook_web/live/components/data_grid_live.ex) |
| Yew and Trunk | `yew_duskmoon::DataGrid` and native query controls | [Orders and records examples](../yew/example/src/routes/components/detail/pages/data_grid.rs) · [Crate guide](../yew/packages/duskmoon/README.md) · [Standalone consumer](../validation/data-grid-yew/README.md) |

Before the first page arrives, show one skeleton per requested row and only the first page and page size in the footer. During a refresh, keep the cached rows, range and pager available. Disable selection and row actions, place the progress line below the toolbar, and animate the footer refresh icon. Empty and error states support a message and an action below the centered icon.

## Table spacing and type

```html
<div class="table-responsive">
  <table class="table table-compact table-font-13">
    <thead><tr><th scope="col">Name</th><th scope="col">Amount</th></tr></thead>
    <tbody><tr><td>Lin</td><td>37</td></tr></tbody>
  </table>
</div>
```

Use `table-compact`, the default spacing or `table-comfortable` independently of `table-font-12`, `table-font-13` and `table-font-14`. Font presets correspond to 0.75rem, 0.8125rem and 0.875rem. Legacy `table-sm` and `table-lg` are spacing aliases. A plain Table can wrap its cells. The fixed-height virtual grid constrains cell content to its measured row box.

| Override on the table or its containing grid | Controls |
| --- | --- |
| `--dm-table-font-size`, `--dm-table-line-height` | Body typography |
| `--dm-table-header-font-size`, `--dm-table-header-weight`, `--dm-table-header-line-height` | Header typography |
| `--dm-table-cell-padding-block`, `--dm-table-cell-padding-inline` | Cell spacing |
| `--dm-table-row-min-size`, `--dm-table-header-min-size` | Body and header minimum height |
| `--dm-table-control-size`, `--dm-table-gap` | Control size and toolbar spacing |
| `--dm-table-border`, `--dm-table-hover`, `--dm-table-selected`, `--dm-table-focus` | Theme colors and focus ring |

For example, place `style="--dm-table-header-weight: 700"` on a table, or apply a Tailwind font-size utility to the table. The typography flows into the cells. Shadow DOM consumers use the same custom properties.

## Migrating an existing grid

Rows require a stable ID and columns use durable IDs independent of their titles or visible positions. Map existing data accessors to the underlying typed field. Keep formatted cell content in the local renderer. Zero-based pageIndex belongs to v1. Keep one-based pagination at a legacy API or backend boundary.

Configure searchable fields explicitly. Hiding a column preserves its search eligibility and active sort and filter rules. Pass page-level IDs for selection changes. Persist the versioned view envelope by grid ID, and supply it when the user restores a saved view. Query revisions, raw records and scroll offsets remain instance data.

A server data source should allowlist column IDs and operators, normalize text consistently with the client, resolve date ranges by type, and append a stable tie breaker. Keep request tokens through retries and validate them when applying a response. LiveView can use its event transport directly. The Rust crate includes the browser bridge alongside its license notices.

## Scroll to a loaded row

Pass the stable record ID after the grid has applied the relevant query or server page. The virtualizer finds the row's position in the filtered, sorted result. If a record lives on another server page, the application must load that page before requesting the scroll.

| Adapter | Public entry |
| --- | --- |
| React | Call `ref.current?.scrollToRow(rowId)` on a `DataGridHandle`. The return value reports whether the virtual row was found. |
| Elements | Call `grid.scrollToRowId(rowId)` on the configured `el-dm-pro-data-grid`. |
| Phoenix | Call `scroll_to_row(socket, request, row_id)` with the current query, sync or retry token. When delivering rows and positioning together, push the snapshot first. |
| Yew | Set the native grid's `locate_row` prop to the desired stable ID. |

The [implementation and verification record](plans/data-components-status.md) describes legacy support, the current package checks, and the upstream Phoenix split-bundle dependency.
