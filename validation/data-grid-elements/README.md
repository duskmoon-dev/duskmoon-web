# Elements DataGrid browser verification

From the repository root, build the CSS and the Elements packages with their dependencies.

```sh
bun run build:packages @duskmoon-dev/core @duskmoon-dev/elements
node validation/data-grid-elements/verify.mjs
```

Set `CHROME_BIN` or `FIREFOX_BIN` to override the Playwright browser binary.
The script extracts actual npm tarballs to a temporary consumer, compiles the
public declarations with strict NodeNext resolution, and builds a minified
browser fixture from the installed entries. The leaf and aggregate grid subpaths
and their `/register` entries share all seven grid constructors in the ESM and
CommonJS consumers. The CommonJS check runs in Node with a DOM shim and also
asserts that the grid extends the installed `BaseElement`. The browser fixture
exercises registration, shared protocol steps, native table rendering, IME
composition and controlled draft/state. It opens Advanced search from the
quick input's icon, checks the anchored popover geometry, and submits
keyword, a zero-valued range, an additional operator on the same column,
and a false-valued filter in one query. It also verifies that unchanged
criteria, invalid ranges, Cancel, Escape and clicking outside leave the
query unchanged. The query details popover leaves the viewport in place
and the settings dialog manages focus,
column drag and keyboard reordering, visibility, width, pinning, density,
font size, and multi-column sorting. The standalone settings element also
retains its disclosure and emits `grid-control`.

The fixture verifies sticky selection and Actions cells at narrow widths,
an adjacent right-pinned data column, cloned action icons, hover help,
keyboard activation, and selection across two pages. It checks that
undeclared-width columns fill available space up to their caps and that
fixed and pinned column widths stay stable on resize. The server fixture
holds a second-page response and verifies the numbered page controls,
selected size, and viewport height stay in place. It also covers unknown
totals, stale results, count shrink, retry, and remount.

It switches a single instance from legacy to v1 and back, checks that legacy
sorting and filtering stay dormant while v1 owns the element, and verifies
that re-entry uses the latest client rows and retained legacy settings.
Run the playground build for the interactive local, virtual and simulated-server
examples.

```sh
bun run --filter @duskmoon-dev/playground build
bun run --filter @duskmoon-dev/playground preview
```

The performance fixture uses deterministic 10,000- and 100,000-record inputs
with twelve mixed-type columns. It disables pagination and verifies that the
table's row count equals the result model size. The measurements include
synchronous initial model and first-window DOM construction, full-result sort
and search, eight animation frames of scrolling, and the first pending-status
frame before a user-triggered sort starts. Frame timing is sensitive to browser
refresh rate, foreground contention, and hardware.

The test asserts that mounted rows stay under 30 during both sizes and that a
user-triggered sort yields a frame while its pending status is visible. Sort,
filter, and initial row-model work still run on the browser main thread. The
frame yield lets the controls show feedback before full-result derivation.

## Late font, resize, and zoom

The packed fixture holds a real WOFF2 response while it scrolls seven CSS
pixels into record 5000. It then releases the font and waits for the browser's
font set to finish loading. The test requires the measured row height to change
and compares the first visible ID and its offset from the sticky header. It
also checks row heights against the probe and rejects gaps, overlap, and an
uncovered bottom edge.

The fixture repeats the anchor check after resizing from 760 to 410 CSS
pixels, applying 125% CSS zoom, and restoring the original geometry.
Chromium additionally runs 125% native visual viewport zoom using CDP and
asserts that `visualViewport.scale` changes. Firefox runs 125% native full-page
zoom via Marionette in an ephemeral browser profile and asserts that the
layout viewport narrows. [Chrome DevTools Protocol](https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setPageScaleFactor), [Firefox Marionette protocol](https://firefox-source-docs.mozilla.org/remote/marionette/Protocol.html)

## Recorded run

The packed fixture passed on macOS arm64 with Apple M1 Max, Bun 1.4.0,
Node 22.23.1, Chromium 158.0.8127.89, and Firefox 157.0. Timings are in
milliseconds. The sort column was already accessed by the pending-status
test. Both sizes mounted 10 rows initially and peaked at 15 during scrolling.

| Browser | Records | Initial model and DOM | Warm sort | Search | Eight scroll frames | First feedback frame |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium | 10,000 | 31 | 24 | 13 | 126 | 14 |
| Chromium | 100,000 | 280 | 195 | 80 | 111 | 6 |
| Firefox | 10,000 | 64 | 30 | 11 | 60 | 1 |
| Firefox | 100,000 | 447 | 1,137 | 130 | 58 | 6 |

Initial model creation and sorting are long tasks at 100,000 rows in both
browsers. The timing rows quantify the remaining main-thread cost. The
feedback assertion confirms that the pending status is visible in a frame
before sort state changes.


The delayed font increased the row height from 28 to 48 CSS pixels in Chromium
and from 26 to 48 in Firefox. Both retained row 5000 at a −7px offset and passed
the resize, CSS zoom, native zoom, and restoration checks. Chromium's visual
viewport scale changed from 1 to 1.25. Firefox's layout viewport narrowed from
760px to 608px.
