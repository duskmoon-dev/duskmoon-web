# React DataGrid verification

Start the workspace Pages preview on port 8000 with the locked dependencies installed and Bun 1.4.0 on PATH.

```sh
bun dev
```

Open [the React DataGrid examples](http://localhost:8000/duskmoon-web/react/components/data-grid/) and run the browser checks in a second shell. Playwright uses its installed Chromium and Firefox by default. Set `CHROME_BIN` to use an installed Chromium executable. To check a separate React docs build, set `DATA_GRID_REACT_URL` to its base URL including the trailing slash.

```sh
bun x playwright test -c validation/data-grid-react/playwright.config.mjs
node validation/data-grid-react/consumer.mjs
```

The first command checks the runnable React docs examples. The scale cases load the seeded 12-column fixture from `specs/data-grid/v1/scale.mjs` with pagination disabled. The assertions check the full row model count, bounded mounted rows, row geometry, scroll anchoring, narrow width, drag and keyboard column reordering, and independent density and font size. The test logs timings from the click event to the visible assertion and next frame. Driver polling and the host's current load affect these measurements. Each scroll sample covers two animation frames.

The consumer command packs Core, the DataGrid engine, and React Components into an isolated directory. It installs the generated tarballs, checks both TypeScript resolution modes, renders both table entry points in Node without a DOM, and runs a Chromium sort, selection, and keyboard row action against the installed packages. It checks that the fixed compact row fits the focused button and that the install resolves a single React runtime. After sorting, the consumer uses the public ref to bring an unmounted row into view, then checks that an unknown ID returns false and preserves the scroll offset.

## Local production run

macOS 27.2.1, Apple M1 Max, Bun 1.4.0, Playwright 1.64.0, Chrome 158.0.8127.89 and Firefox Nightly 157.0. Each browser loaded the 440px virtual viewport with five overscan rows and exercised the entire unpaginated result.

| Browser | Input rows | Mount ms | Midpoint jump ms | Sort ms | Search ms | Slowest scroll frame pair ms | Initial / middle / peak mounted |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium | 10,000 | 96 | 130 | 62 | 28 | 34 | 13 / 19 / 20 |
| Chromium | 100,000 | 329 | 113 | 363 | 96 | 34 | 13 / 19 / 20 |
| Firefox | 10,000 | 96 | 45 | 67 | 86 | 18 | 13 / 19 / 20 |
| Firefox | 100,000 | 734 | 154 | 805 | 96 | 18 | 13 / 19 / 20 |

The 10,000-row case also exercises column changes and a narrow-to-wide resize before sorting. The two scenarios differ in presentation state and these single-run timings include browser and driver overhead.

## Late font, zoom and resize

Run the focused case against the built docs served as above.

```sh
bun x playwright test -c validation/data-grid-react/playwright.config.mjs --grep 'late font'
```

The test holds the response for a local KaTeX WOFF2 file until the 10,000-row grid is scrolled to row 5,000 with a 7px inset. The fixture sets a font-relative row minimum so that loading the face forces a real measurement change. It then applies 125% CSS zoom and resizes the viewport to 700 × 740 CSS pixels.

Both Chromium 158 and Firefox 157 kept row 5,000 at the top of the visible body. Row height went from 53px to 84px after the font loaded and to 105px at zoom. The first row's visual offset stayed at −7px through the font change and scaled to −9px at zoom. Adjacent rows had no gaps throughout, and the mounted count stayed below 20.
