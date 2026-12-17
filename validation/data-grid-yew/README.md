# Packed Yew DataGrid verification

From the repository root, first install the workspace and build the matching
Core CSS and engine.

```sh
bun install --frozen-lockfile
bun run build:packages @duskmoon-dev/core @duskmoon-dev/data-grid-core
bun scripts/js/yew-data-grid.mjs --check
cargo package --allow-dirty --locked --manifest-path yew/Cargo.toml --workspace
bun validation/data-grid-yew/verify.mjs
```

The verifier builds an independent Trunk app from the unpacked Cargo archive.
It uses matching `duskmoon-icons` and `code-engine` archives from the same
directory when present, so a local build can run before publication.
It expects Trunk, the wasm32 Rust target, and Chromium and Firefox available
through Playwright. Set `TRUNK_BIN`, `CHROME_BIN`, and `FIREFOX_BIN` to use
explicit executables. Pass a Cargo archive as the first argument to exercise
another artifact. Set `GRID_BROWSER=chromium` or `GRID_BROWSER=firefox` to run
one browser, and `GRID_CHECK_SCALE=0` for the functional checks alone. The app
serves its own Core stylesheet and loads no npm JavaScript at runtime. Its shared datasets contain 10,000 and 100,000 rows
across 12 fields. The browser check reports the end-to-end time to fetch, parse,
project and display each dataset, and verifies the mounted row bound.
The packed build uses `yew/target/verify-packed-data-grid` unless
`CARGO_TARGET_DIR` is set. This keeps the unpacked crate's dependency artifacts
separate from the source demo build.

The release demo build uses the repository Trunk version with its normal CSS,
syntax-assets and preload hooks.

```sh
cd yew/example
env -u NO_COLOR "${TRUNK_BIN:-trunk}" build --release --locked --public-url /yew/
```

Trunk 0.21.14 expects a Boolean value in `NO_COLOR`. The packed verifier removes
the variable for the Trunk child process. A run with explicit browser and Trunk
paths uses the following command from the repository root.

```sh
TRUNK_BIN=/path/to/trunk CHROME_BIN=/path/to/chromium FIREFOX_BIN=/path/to/firefox \
  bun validation/data-grid-yew/verify.mjs
```

The small browser fixture exercises all 17 v1 interaction steps with row IDs,
query state and page metadata, then checks IME composition, keyboard dismissal,
column settings and an interactive Rust cell renderer. The server example
covers a delayed response, retry, a complete second page, a shrinking result
set, and view restore.

The toolbar regression checks the icon-only Grid settings trigger, stable
toolbar geometry, keyboard and focus behavior, column edits, and multi-column
sorting without a modifier key. It checks one atomic Advanced search action,
untouched criteria, explicit empty strings, Escape cancellation, and quick
search composition. The pager checks bounded jumps for an unknown total,
retained current page and geometry during loading and error, and recovery
after a shrinking total. Row checks cover pinned action geometry, a named and
described custom action, and the partial select-all state. The packed app also
exercises standalone `yew_duskmoon::components::data_grid::GridColumns`.

With these controls, the packed archive passed the full verification in
Chromium 158.0.8127.89 and Firefox 157.0. Both mounted 22 rows at each scale.
Initial display took 170 ms and 1,609 ms in Chromium and 192 ms and 1,717 ms
in Firefox for 10,000 and 100,000 rows respectively.

## Local verification

The local release builds used Trunk 0.21.14, Rust 1.99.1 and Bun 1.4.0 on an
Apple M1 Max with 32 GB RAM and macOS 27.2.1.

```sh
cargo fmt --manifest-path yew/Cargo.toml --all --check
cargo fmt --manifest-path yew/example/Cargo.toml --check
cargo test --locked --manifest-path yew/Cargo.toml --workspace --all-features
cargo clippy --locked --manifest-path yew/Cargo.toml --workspace --all-features --all-targets -- -D warnings
cargo clippy --locked --manifest-path yew/Cargo.toml --workspace --all-features --target wasm32-unknown-unknown -- -D warnings

(cd yew/example && env -u NO_COLOR /tmp/duskmoon-grid-tools/trunk build --release --locked --public-url /yew/)

TRUNK_BIN=/tmp/duskmoon-grid-tools/trunk \
CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
FIREFOX_BIN="$HOME/Library/Caches/ms-playwright/firefox-1555/firefox/Nightly.app/Contents/MacOS/firefox" \
  bun validation/data-grid-yew/verify.mjs
```

The native Cargo suite passed 180 tests. The crate passed packaging
verification and its 107-file archive supplied the standalone Trunk app and
bundled JavaScript. The measured times include the browser-driver interaction
and end-to-end rendering. The first display also includes the fixture fetch
and batch transfer into the engine.

| Browser | Rows | Mounted | First display | Scroll | Search | Sort |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium 158.0.8127.89 | 10,000 | 22 | 211 ms | 42 ms | 55 ms | 34 ms |
| Chromium 158.0.8127.89 | 100,000 | 22 | 2,254 ms | 21 ms | 213 ms | 138 ms |
| Firefox 157.0 | 10,000 | 22 | 482 ms | 190 ms | 217 ms | 100 ms |
| Firefox 157.0 | 100,000 | 22 | 2,656 ms | 41 ms | 298 ms | 279 ms |

Both browsers passed the DOM bound and anchor assertions at both input sizes.
The hosted Trunk release build ran concurrently with part of this browser run.

The 10,000-row browser check resizes the viewport to 510px, loads and applies a
local font, changes the root font size, and applies 125% CSS zoom. It compares
row geometry and the visible anchor after each change. Browser-level zoom is
outside this recorded check.

## Stable row ID positioning

With `GRID_CHECK_SCALE=0`, the packed consumer exercises `locate_row` in Chromium
158.0.8127.89 and Firefox 157.0. It locates a row after filtering and numeric
sorting, verifies that repeating the same property value leaves a manual scroll
intact, and clears and reissues an ID. On a loaded second server page, it
positions a loaded ID and verifies that missing and off-page IDs leave scroll
position and request and query callback counts unchanged. Navigating later to
the page containing the off-page ID does not replay the earlier command.

## Controlled state and projected rows

The packed fixture keeps query, view and selection controlled in Rust. Each
interaction proposes one change. Applying the proposals updates the grid
without another callback, and a direct external query also produces no echo.
The fixture mounts a saved view from an older column schema, checks that an
explicit controlled view takes precedence and respects current column locks,
and exercises rejection of an invalid schema version.
The invalid snapshot has a visible diagnostic. The DataGrid alert wraps it
within the existing 700px and 510px document width gates in both browsers.

The browser inspects the packed bridge's JSON inputs for the controlled
fixture. Initially the engine receives only the name and rank values with
the row IDs. Native cells still show display-only notes, and a Rust renderer
can read another private field from the original row. Enabling note search
changes only the column metadata. The same Rust rows are reprojected with the
note field and the current keyword query then finds the expected row.
