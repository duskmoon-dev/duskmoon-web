---
name: duskmoon-data-grid-core
description: Build a custom table renderer with the Duskmoon headless Data Grid engine. Use it for column schemas, typed filters, sorting, page and selection state, request revisions, or row virtualization.
---

# Duskmoon Data Grid core

Use this engine when the app draws its own rows and controls. For a complete interactive grid, start with React `DataGrid`, `el-dm-pro-data-grid`, Phoenix `dm_data_grid` or Yew `DataGrid`. For a small read-only comparison, a native table with Core CSS may be sufficient.

Install the ESM package in the app that owns the grid state. The root entry works in Node.js and the browser.

```sh
npm install --save-exact @duskmoon-dev/data-grid-core@2.7.1
```

## Build a client-side row model

Give each record a stable string ID. Mark the columns that participate in keyword search and declare the operators available to an advanced search form.

```ts
import {
  createGridDefaults, createGridModel, reduceGridState, type ColumnSpec,
} from "@duskmoon-dev/data-grid-core";

const columns: ColumnSpec[] = [
  { id: "customer", field: "customer", label: "Customer", valueType: "text", searchable: true },
  { id: "total", field: "total", label: "Total", valueType: "number",
    filter: { operators: ["range", "gt"] }, sort: {} },
];
const rows = [
  { id: "A1", customer: "Ana", total: 37 },
  { id: "B2", customer: "Béla", total: 74 },
  { id: "C3", customer: "Chris", total: 50 },
];
const getRowId = (row: (typeof rows)[number]) => row.id;
const initial = createGridDefaults(columns, { query: { pageSize: 20 } });
const model = createGridModel({ columns, rows, getRowId, state: initial });

const state = reduceGridState(initial, {
  type: "search", keyword: "",
  filters: [{ columnId: "total", operator: "gt", value: 50 }],
}, columns);
model.update({ columns, rows, getRowId, state });
const visibleOrders = model.snapshot().rows.map(row => row.original); // B2
```

For quick search, dispatch `{ type: "keyword", keyword }` as the text changes. For advanced search, keep a draft and dispatch one `search` action when the user applies it. Render pagination from the snapshot's `pageCount`, `hasPreviousPage` and `hasNextPage`. Page indices start at zero. Keep unchanged inputs stable and pass new arrays or state objects when their contents change.

Number and timestamp columns can opt in to `gt`, `gte`, `lt`, and `lte` through `filter.operators`. Each comparison takes one bound. Use finite numbers for numeric bounds and ISO timestamps with `Z` or an explicit offset for timestamp bounds. Timestamps compare by instant. Rows with missing or invalid values fail these comparisons. For an inclusive range, use a pair such as `[50, null]`, with `null` leaving that endpoint open.

## Server pages and saved views

- Set `mode: "server"` and supply the rows for the requested page. Provide the filtered `rowCount` when known, or `hasNextPage` when the total is unknown. Keep the last known total while loading another page of the same result set.
- Create one `createRequestGate(instanceId)` per mounted grid. Start each request with `gate.begin(query)`, carry its token through the request, and apply a response only when `gate.accept({ request, revision })` succeeds. Destroy the gate on unmount.
- Use `selection.rowIds` for actions across pages. Pass the current page's IDs to a page-level `select` action. Use `createViewSnapshot(gridId, schemaVersion, state.view)` and `readViewSnapshot(saved, gridId, columns)` for column order, pinning, width, density and font size.

For a custom browser renderer, import `createVirtualWindow` from `@duskmoon-dev/data-grid-core/browser` after mounting the scroll element. Read its initial `snapshot()` and call `destroy()` on teardown. The `/bridge` entry exports `createGridBridge` for hosts that project records into IDs and scalar field values. [Engine API](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/packages/engines/data-grid-core) · [Grid protocol and fixtures](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/specs/data-grid/v1)
