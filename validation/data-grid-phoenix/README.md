# Packed Phoenix DataGrid verification

Use the locked workspace dependencies and Bun 1.4.0. Build Core, the data-grid engine, React Components and the Phoenix npm assets before packing.

```sh
bun run build:packages @duskmoon-dev/components
validation/data-grid-phoenix/pack.sh
validation/data-grid-phoenix/pack.sh --scale
```

Set `CHROME_BIN` to use an installed Chromium executable. Playwright uses its installed Chromium and Firefox otherwise. `BROWSER=chromium` or `BROWSER=firefox` limits the scale command to one browser. `DATA_GRID_PHOENIX_SCALE_PORT` overrides the loopback server port.

The scale command installs the npm tarballs in an isolated consumer, compiles the extracted Hex package, and starts a real LiveView with the production browser hook and CSS from the npm exports. The route supplies the complete seeded dataset from `specs/data-grid/v1/scale.mjs` to the packed HEEx component. Its page size equals the input count. Browser assertions cover the 12 data columns, initial row, midpoint, last row, stable-ID positioning from LiveView, and ascending numeric sort followed by a search with one match. The browser records outgoing LiveView frames and compares them with server-side counters to confirm that scrolling emits no grid events.

Mount time runs from navigation to the first visible row and subsequent animation frame. Sort and search timings start at their browser events and end at the visible result and subsequent frame. Search includes its default debounce. Scroll samples span two frames each. The timings include the host's load, browser scheduling, and assertion polling.

## Local production browser bundle results

The isolated build used the staged 2.3.0 tarballs, Elixir 1.20.4 with OTP 28, Phoenix 1.8.17, LiveView 1.2.15, and Bandit 1.15.0. Browsers ran sequentially on macOS 27.2.1 with an Apple M1 Max and a 440px grid viewport.

| Browser | Input rows | Mount ms | Sort ms | Search ms | Slowest scroll frame pair ms | Initial / middle / peak mounted |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium 158.0.8127.89 | 10,000 | 2,290 | 62 | 295 | 33 | 13 / 19 / 20 |
| Chromium 158.0.8127.89 | 100,000 | 9,262 | 479 | 354 | 33 | 13 / 19 / 20 |
| Firefox 157.0 | 10,000 | 921 | 112 | 384 | 18 | 13 / 19 / 20 |
| Firefox 157.0 | 100,000 | 10,432 | 993 | 433 | 24 | 13 / 19 / 20 |

All four cases reached the exact midpoint and final row. A LiveView command then located an unmounted row by stable ID. Its full height fit between the sticky header and the bottom of the viewport. Scrolling produced zero outbound grid events and the component emitted one query notification each for sort and search. The initial document's response Content-Length was approximately 403 KB for 10,000 rows and 4.0 MB for 100,000 rows. Supplying the full dataset in HEEx makes document transfer and LiveView startup part of the mount cost. The separate server-mode example loads page windows for remote data.

## Server-mode lifecycle

With Storybook assets built and the endpoint running, run the browser test with the origin configured on the Phoenix endpoint.

```sh
CHROME_BIN="/path/to/chrome" node validation/data-grid-phoenix/storybook.mjs http://localhost:4600
```

The test operates the top-level LiveView with a real WebSocket. On page two it locates a loaded row by ID and checks that an off-page ID preserves the scroll offset. It holds the LiveView replies to overlapping search and sort requests and verifies that page two and its confirmed sort stay visible until the replies arrive. It also exercises failure and retry. On the embedded server example the header checkbox reports all 20 stable IDs of page two, including unmounted rows. Reducing 125 orders to 12 issues one request for page one. Restoring 125 orders and returning to page two restores the checked state. It then drops the connection, waits for the grid to become inert, reconnects and checks the restored query. Finally it navigates away from the nested Storybook example and back to verify a fresh instance. Chromium 158 and Firefox 157 passed locally.

The same browser script visits `/storybook/data_display/grid_column_settings`. It checks the visible fields of a plain order summary after each edit in the standalone panel, including a keyboard move, a width change, pinning and reset. Chromium and Firefox both observed the LiveView acknowledgments and zero data queries.
