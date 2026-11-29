# Duskmoon DataGrid core

`@duskmoon-dev/data-grid-core` adapts the Duskmoon DataGrid protocol to TanStack Table. The root module can be imported on the server. Use immutable inputs and keep unchanged row, column, and state slice references stable.

- `createGridDefaults`, `reduceGridState` and `gridEvents` define user actions and state changes.
- `createGridTableOptions` supplies options for the React adapter's single table instance. `createGridModel` is the imperative equivalent.
- `createViewSnapshot` and `readViewSnapshot` handle scoped appearance and column preferences.
- `createRequestGate` tracks the latest request and accepts increasing revisions before replacing an application's server page.
- The `/browser` entry provides a mounted `createVirtualWindow` implementation based on TanStack Virtual. Call `snapshot()` for the initial layout and `destroy()` when releasing the scroll element. Provide geometry in CSS pixels. It keeps a layout anchor during changes to row height, scroll margin, or effective CSS zoom. Pass `resetScroll: true` when applying a new query. For a sticky header pass the content offset as `scrollMargin` and the sticky obstruction as `scrollPaddingStart`. A focused row, if supplied, adds a single sparse item to the visible window.
- The `/bridge` entry projects portable row IDs and field values to the same model. The caller consumes `snapshot()` once after initialization, then subscribes through the constructor callback. Updates with increasing revisions carry data and controlled state in batches. Scroll notifications contain only current renderable rows and column layout. The host retains the original records and mounts its own DOM.

The engine uses TanStack Table v8.21.3 with the matching React adapter and TanStack Virtual Core v3.19.13. The React Virtual 3.14.28 package resolves to that Virtual Core version. Virtual measurement and scroll observation start after a browser adapter mounts a scroll element.

See [the repository specification](https://github.com/duskmoon-dev/duskmoon-web/tree/main/specs/data-grid/v1) for the v1 rules and shared fixture.
