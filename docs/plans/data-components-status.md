# Data components implementation and acceptance

The implementation started from Web 2.3.0 at `9cd0c48c4dae256fbd5c08d0060d59127df8794d` on main. The five layers have local implementations. Phoenix's production feature-chunk check is blocked by duskmoon-bundler. Results below describe local builds on macOS arm64. The changes have not been published. [Approved plan](data-components.md) · [Consumer guide](../data-grid.md)

## Five-layer capability matrix

| Layer and public entry | Data and interactions | Layout, rendering and compatibility | Evidence |
| --- | --- | --- | --- |
| Core / Tailwind, `@duskmoon-dev/core/components/table.css` and `/components/table` | Public `--dm-table-*` tokens for cells, headers, controls, focus, selection and toolbars | Three spacing presets combine with 12, 13 and 14px equivalents. One CSS source generates the old TypeScript style object. Legacy `table-sm` and `table-lg` map to spacing. The fixed-height grid clips cell content and inset focus rings fit its scroll viewport. | 1,882 Core tests. Four Chromium computed-style checks exercise all nine combinations in CSS, ESM, TypeScript and the compiled standalone Tailwind plugin, including a utility override. [CSS test](../../packages/css/core/tests/data-display/table-density.spec.ts) |
| Elements, `el-dm-pro-data-grid` with `gridConfig` | Search, applied filter chips, typed filters, multi-sort, column search/visibility/order/width/pin/reset, stable-ID selection, saved view and client/server modes. Independent search/filter/column elements have public registration entries. | Shared headless table and virtualizer, native Shadow DOM consuming Core variables. Existing properties, event payloads, column children and public engines remain available. The legacy SortEngine now uses TanStack with its legacy comparators. Tree/grouping, editing, clipboard, export and existing advanced modules stay on the legacy path. | 657 tests. Packed ESM and CommonJS consumers load the leaf and the aggregate grid subpath. Registration preserves constructor and base-class identity in each format. Both browsers exercised the legacy and v1 data paths, controlled updates, server race/retry and scale. [Evidence and reproduction](../../validation/data-grid-elements/README.md) |
| React, `@duskmoon-dev/components/data-grid` | Native `DataGrid`, `Search`, `FilterBar`, `FilterChips`, `ColumnSettings`. One React Table instance processes the client query or accepts prepared server pages. Supports callbacks, column settings, query/view/selection control, saved views, row actions and stable IDs. | Native React Table/Virtual adapters, custom renderers and summary. Legacy Table, DmTable and DmProTable retain their props, renderers, expanded rows, summary, one-based pages and size mapping. DmProTable Columns opens working settings and DmTable has one pagination owner. | 794 tests. Shared 17-step fixture, 167-page production docs, ten Chromium/Firefox browser cases. Installed npm tarballs passed Node SSR, strict NodeNext/Bundler types and a keyboard row action with a fully visible focus ring on the first Tab frame. [Evidence and reproduction](../../validation/data-grid-react/README.md) |
| Phoenix, `dm_data_grid`, `dm_grid_search`, `dm_grid_filters`, `dm_grid_filter_chips`, `dm_grid_column_settings` and `duskmoon_phoenix/react-data-grid` | Independent HEEx search and filter forms, filter chips, standalone column settings and a React grid with LiveView query/view/selection/row events, formatter IDs and server page updates. The server example validates allowlisted columns and operators and uses a stable ID tie-breaker. | A LiveView hook owns the React mount under `phx-update="ignore"`. Patches go to the host. Existing slot/stream Table and native FilterGroup remain available. The native app bundle loads the React feature loader on demand. Its internal React feature splitting still fails. | HEEx and hook tests, installed npm/Hex consumers, live Storybook and browser results below. [LiveView guide](../../phoenix/apps/duskmoon_phoenix/guides/data-grid.md) · [Screenshot](data-components/phoenix-data-grid.png) |
| Yew, `yew_duskmoon::DataGrid` and native search/filter/column controls | Typed query, view, selection, results and callbacks. Server pages and revisions, display preferences, native Rust cell rendering and column controls. | Rust owns records, cell renderer values and DOM. Local rows send stable IDs and fields used by search, sort or filters to JavaScript in one batch. Server pages send stable IDs with empty field maps. Scroll returns visible IDs, positions and column geometry. The crate ships an ESM bundle and dependency licenses. Existing TableDensity, native Table and FilterGroup remain available. | 180 native workspace tests, native and wasm Clippy, the repository release demo built at `/yew/`, and a standalone Trunk production consumer built from an actual Cargo package. Both browsers exercised all 17 fixture operations, checked page metadata and clicked a Rust cell renderer. The packed consumer also verified controlled query, view and selection, schema alignment on first mount, and the wire projection after a column change. [Evidence and reproduction](../../validation/data-grid-yew/README.md) |

## Stages

| Stage | Outcome |
| --- | --- |
| P0, baseline | Reviewed five existing APIs and release/build entry points. Baseline React table tests passed 10/10 and Elements passed 655/655. Locked Bun and Mix dependencies installed. The baseline native-browser ExUnit run required an explicit Chrome executable. |
| P1, protocol and styles | Five state categories, versioned views, request and revision rules, column schema, value semantics, fixture operations, shared scale generator and Core tokens are implemented. [v1 contract](../../specs/data-grid/v1/README.md) |
| P2, shared engine | Strongly typed reducers, row models, browser-only virtual window and narrow bridge are packaged independently of the frameworks. Twelve engine tests cover the shared fixture, invalid data, alignment of old preferences, server result gates, selection, stable ordering and window behavior. [Engine API](../../packages/engines/data-grid-core/README.md) |
| P3, React and Elements | Both native renderers passed packed consumer and production browser checks. React also passed the repository's dependency boundary check across 212 installed manifests and 1,193 source/build/output files. |
| P4, Phoenix and Yew | Both adapters build and expose their public entry points. The Phoenix production feature loader falls back to one bundle, leaving its optional-feature splitting gate open. |
| P5, joint acceptance | Shared v1 fixture and production scale checks exercise multiple hosts. The detailed results and boundaries below determine what has been verified. Phoenix asset acceptance remains open. |
| P6, engineering and migration | Examples, guides, package exports, build impact routing, generated Yew bridge drift check, release inventory and isolated consumer harnesses are in the checkout. The version consistency check reports 102 planned distributions at 2.3.0. Release status is separate from the local package checks. |

## Shared behavior and compatibility

- The protocol specifies searchable fields, NFKC and case handling, numeric sorting, inclusive dates and zoned timestamps, null/missing/empty semantics, two-ended and open ranges, ordered multi-sort and zero-based pagination. A 17-step fixture fixes expected query, row IDs and page metadata. Each server must explicitly implement its supported collation and operator set. [Fixture](../../specs/data-grid/v1/fixture.json)
- Query, view and explicit selected IDs have separate ownership. Global search is independent of column visibility. A saved view includes grid ID, schema version and presentation state. Restore reconciles changed columns, locks and width bounds. The server adapter correlates results with the mounted instance, request and data revision. [Engine](../../packages/engines/data-grid-core/README.md)
- The engine uses stable TanStack Table and React Table 8.21.3, Virtual Core 3.19.13 and React Virtual 3.14.28. Server mode uses manual filtering, sorting and pagination. React reuses its hook's own table. [Table v8 filtering](https://tanstack.com/table/v8/docs/guide/column-filtering) · [Table v8 pagination](https://tanstack.com/table/v8/docs/guide/pagination) · [TanStack Virtual](https://tanstack.com/virtual/latest/docs/introduction)
- For migration, set a durable row ID, map stable column IDs to the source fields, and register renderers locally. Adapt legacy one-based pagination at the boundary. A server that already returns a page must select server mode. Use the Elements v1 property to migrate one instance while preserving advanced legacy APIs elsewhere. [Migration guide](../data-grid.md)
- The common virtual row contract is fixed-height and single-line. Existing plain tables can still wrap and expand. Dynamic-height and column virtualization, cursors, nested boolean filter editors and cross-framework editing/clipboard remain future extensions.

## Browser scale and interactions

All four production adapters used the same seeded 10,000 and 100,000 rows with twelve mixed-type columns. Pagination was disabled or the page size matched the entire input. The individual harnesses assert the full result count and scroll beyond the first screen. Peak mounted rows are the observed maximum across the sampled windows. Timings are measurements of these builds on an Apple M1 Max and include different host startup and transport costs.

| Adapter | Peak mounted rows | What the run exercised |
| --- | ---: | --- |
| Elements | 15 | 10 rows initially, eight scroll frames, search and sort with a visible pending frame, computed Shadow DOM tokens and server page/error handling. [Measurements](../../validation/data-grid-elements/README.md) |
| React | 20 | 13 rows initially, exact midpoint, native table geometry, density/font changes, pinning, narrow widths, keyboard controls and stable rows. [Measurements](../../validation/data-grid-react/README.md) |
| Phoenix | 20 | Packed Hex HEEx and npm JavaScript mounted 13 rows initially and 19 at midpoint. Both browsers reached the last record with zero grid events on scroll. Each sort/search emitted a single event. [Measurements](../../validation/data-grid-phoenix/README.md) |
| Yew | 22 | The independent Trunk app compiled the extracted crate. Both browsers measured 22 rows at each size, verified the 125% CSS zoom anchor and clicked a Rust cell renderer. The final 100k run sampled 21 ms to scroll in Chromium and 41 ms in Firefox. [Measurements](../../validation/data-grid-yew/README.md) |

For 100,000 local rows, the final packed Phoenix run took 9.3 seconds to display in Chromium and 10.4 seconds in Firefox. An earlier run on the same machine took 17.4 and 18.0 seconds respectively. Its complete HEEx input produced a roughly 4 MB initial response. One earlier Firefox run took 2.44 seconds to sort that result. Applications that already hold a remote dataset can supply a server page directly. Client filtering and sorting are main-thread work even when DOM growth is bounded.

Browser checks cover keyboard controls, IME composition, row and column identity, protected columns, aligned pinned cells, focus handling and fixed-row geometry. The React production check loads a font after scrolling and tests 125% CSS zoom with a viewport resize. In both browsers row 5,000 remained anchored through the change from 53px to 84px to 105px, with zero gaps. Elements loaded a delayed WOFF2 after scrolling. Its rows grew from 28px to 48px in Chromium and 26px to 48px in Firefox. Both kept record 5,000 at a −7px offset through resize, 125% CSS zoom, native browser zoom and reset. The native checks used Chromium visual viewport scaling and Firefox full-page zoom. Yew separately passed font loading, resize and CSS zoom. Native assistive-technology announcements were not independently audited.

## Reproduction

Use Bun 1.4.0 from the repository root. These focused build/test commands include the affected public package closures.

```sh
bun install --frozen-lockfile
bun run build:packages @duskmoon-dev/core @duskmoon-dev/data-grid-core @duskmoon-dev/components @duskmoon-dev/el-pro-data-grid @duskmoon-dev/elements
bun run test:packages @duskmoon-dev/el-base @duskmoon-dev/core @duskmoon-dev/data-grid-core @duskmoon-dev/components @duskmoon-dev/el-pro-data-grid @duskmoon-dev/elements
bun run verify:react-boundary
bun scripts/js/yew-data-grid.mjs --check
node scripts/release.mjs check
```

The affected package suites passed 3,492 tests, including 147 in the Elements base package. The new npm package returned HTTP 404 during the registry check on 2026-11-29. Local tarballs, the Hex archive, and the Cargo archive supplied the packages for this verification. The commit-based impact command saw no committed difference against origin/main, so the explicit package list above supplied working-tree coverage. The Core docs, 92-page Elements docs, Elements playground, and 167-page React docs built successfully. The engine bridge generation and npm/Cargo packages use matching source and dependency licenses. Regenerating the Bun lock also aligned stale dependency entries in 20 Elements workspaces with their existing 2.3.0 manifests.

### Positioning by stable row ID

The public React ref and Elements element method can move the virtual window to a loaded row. The packed React test sorts the result first, locates an initially unmounted record and checks its vertical bounds. An unknown ID returns false and leaves the offset unchanged. Elements' packed tests locate the middle of both large inputs by ID. [React consumer](../../validation/data-grid-react/consumer.mjs) · [Elements consumer](../../validation/data-grid-elements/verify.mjs)

Phoenix exposes `scroll_to_row/3` for the active grid instance and query. In the packed LiveView consumer, both browsers moved to an unmounted record in the middle of the 10,000- and 100,000-row inputs. Each row fit below the sticky header and positioning sent zero outbound grid events. [Hex and npm consumer](../../validation/data-grid-phoenix/README.md)

The Yew `locate_row` prop acts once on the current virtual page. The isolated Cargo consumer tested a sorted and filtered local result and a remote second page in Chromium and Firefox. An ID missing from that page leaves the viewport and query counts unchanged. A later page change does not replay a previous miss. [Rust consumer checks](../../validation/data-grid-yew/README.md)

### Phoenix verification

Seven native component tests, four server LiveView tests and nine JS hook tests (196 assertions) passed. A controlled grid renders the last confirmed query, view and selection while composing pending changes for the owner. React and the Phoenix hook both have regression coverage for an owner that delays or declines an update. The hook tests exercise the shared fixture and controlled callbacks, including rapid query changes, an overlapping selection acknowledgment, invalid saved views and stale instance tokens. Both production browsers held WebSocket acknowledgments for rapid search and sort actions, verified the confirmed page and sort indicator, and then rendered the accepted result. Selecting page two emitted its 20 stable IDs. Reducing 125 orders to 12 emitted one corrective query for page one. The selection persisted when page two became available again. A real WebSocket interruption on the top-level LiveView disabled the grid during the outage and restored page 2 of the filtered, sorted result after reconnect. The embedded Storybook example also destroyed and recreated its hook on navigation in Chromium and Firefox. Both browsers configured a plain order summary through the standalone column settings panel, including search, visibility, keyboard reordering, width, pinning and reset. No query or retry events were sent by that panel. [Browser and package verification](../../validation/data-grid-phoenix/README.md)

```sh
cd phoenix
mix deps.get --check-locked
MIX_ENV=test scripts/with-precompiled-toolchain.sh mix compile --warnings-as-errors
MIX_ENV=test scripts/with-precompiled-toolchain.sh mix test apps/duskmoon_phoenix/test/duskmoon_phoenix/component/data_display/data_grid_test.exs apps/duskmoon_storybook/test/duskmoon_storybook_web/data_grid_live_test.exs
bun test apps/duskmoon_phoenix/test/js/data_grid_hook.test.js
MIX_ENV=test scripts/with-precompiled-toolchain.sh mix storybook.assets
elixir scripts/check-storybook-assets.exs
```

The asset build emits the fallback described below and the final command fails. Storybook browser checks exercise grid behavior through that emitted bundle. The isolated consumer builds the browser hook from the installed npm exports and type-checks its formatter signature under strict NodeNext resolution. From the extracted Hex archive it also renders standalone filter chips and clears one keyword while preserving a false-valued field filter.

### Other Phoenix suites

| Command from `phoenix/` | Observed result |
| --- | --- |
| `MIX_ENV=test scripts/with-precompiled-toolchain.sh mix test --exclude integration` | 3,130 library and 58 Storybook tests passed. The tag excluded 40 browser integration tests. |
| `CHROME_BIN=/path/to/chrome MIX_ENV=test scripts/with-precompiled-toolchain.sh mix test` | In the earlier full run with Chrome for Testing 151, 3,148/3,159 library and 62/64 Storybook tests passed. Eleven library checks timed out in existing button, popover, core primitive, navigation and pagination suites. Storybook dropdown live patch and production preload timed out. A separate run with Chrome 158 also encountered CDP navigation timeouts. |
| `CHROME_BIN=/path/to/chrome bun test --cwd apps/duskmoon_phoenix` | In the earlier full run, 161/162 tests passed with Chrome 158. The chat scroll browser test exceeded its 60-second timeout. The focused DataGrid hook suite subsequently passed all nine tests. |

These failures are outside the new DataGrid test files. The standalone grid browser checks exercise production UI and LiveView operations independently. No existing tests were relaxed.

## Outstanding upstream gate

Running `elixir scripts/check-storybook-assets.exs` in `phoenix/` after building Storybook assets fails with `React in feature loader startup`. The locked duskmoon_bundler 10.1.3 emits an ambiguous namespace export for React, abandons code splitting, and produces a 1,690.6 KB feature loader (506.0 KB gzip). Native HEEx pages retain their independent initial JS entry. The combined React feature loader affects the first consumer of an optional React feature.

The same four JavaScript modules reproduced the fallback in a fresh Mix consumer using the latest stable Hex release, 10.1.15. The archive matched its registry SHA-256. The builder returned one 603-byte JavaScript entry, no chunks and an empty dynamicImports list. This reproduction used Elixir 1.20.4 and OTP 28 and required no React dependency. [Hex release metadata](https://hex.pm/api/packages/duskmoon_bundler/releases/10.1.15)

The upstream issue includes that reproduction, emitted manifest, expected chunks, affected version and owner. Resume the asset gate after an upstream fix is available and the dependency has been updated. [duskmoon-bundler issue 48](https://github.com/duskmoon-dev/duskmoon-bundler/issues/48)
