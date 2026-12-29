# Web releases

Every formal Web release publishes the entire public inventory at the version in root [VERSION](../VERSION). This includes the npm TypeScript engine and Elements adapter, the Phoenix npm distribution, the `duskmoon_icons` and `duskmoon_phoenix` Hex packages, and the `code-engine`, `duskmoon-icons` and `yew-duskmoon` crates. For an unchanged package, describe the release as version alignment only. An incompatible stable API change bumps the group major. Compatible additions bump the minor and compatible fixes bump the patch.

The unified Web release series starts at `2.0.0` with `2.0.0-rc.0` as its first release candidate. Candidates use `X.Y.Z-rc.N`, the npm `rc` dist-tag, and GitHub's prerelease flag. Test with an exact published version. The inventory covers 107 distributions across 102 npm packages, two Hex packages, and three crates. Historical registry observations appear in [the source inventory](package-inventory.json). Design, Duskmoon Bundler, and Bundler's Hologram fork have independent release versions.

## Update a release

1. Edit `VERSION` and run `node scripts/release.mjs sync` with Cargo available. Commit the updated public manifests, both Hex `VERSION` files, and Cargo locks.
2. Run `bun install` to update the root lock and `node scripts/release.mjs check`. The checker rejects an omitted public workspace or any same-group dependency that resolves to another version.
3. Record breaking changes, fixes and additions by package. The rest of the packages are version-alignment-only releases.

## 2.10.0

- `@duskmoon-dev/icons`, Phoenix `duskmoon_icons` and Yew `duskmoon-icons`
  add [`brand:samgita`](https://github.com/duskmoon-dev/design/issues/19)
  from [Design 21bdd4a](https://github.com/duskmoon-dev/design/commit/21bdd4a6e2cf67e9ecd2e9d7d3c42932e120f38b).
  Use the default `mark` beside the app title and `small` for 16 px navigation.
  The `mono` and `reversed` variants retain the same orientation in RTL.
  The catalog now contains 320 UI definitions and 146 brand definitions
  with 909 SVG variants. Existing names, roles and artwork are unchanged.
- The remaining public packages align at 2.10.0.

## 2.9.0

- `@duskmoon-dev/icons`, Phoenix `duskmoon_icons` and Yew `duskmoon-icons`
  sync the [public brand artwork](https://github.com/duskmoon-dev/design/commit/8c4504acdd5dad9253b16e47ac16112e4639e4ba).
  The catalog now contains 320 UI definitions and 145 brand definitions
  (109 marks, 18 wordmarks and 18 lockups), with 905 variants in total.
  Existing UI names, roles and variants are unchanged.
- The remaining public packages align at 2.9.0.

## 2.8.0

- `@duskmoon-dev/icons`, `duskmoon_icons`, and `duskmoon-icons` add 77 UI
  icons from [Design 1.1.0](https://github.com/duskmoon-dev/design/releases/tag/v1.1.0),
  including network, database, mail, Git, security, and smart-home controls.
  The catalog now includes 344 icons and 437 variants. `ui:home` and `ui:bug`
  support `solid` and still default to `outline`.
  [#18](https://github.com/duskmoon-dev/duskmoon-web/issues/18)
- `duskmoon_icons` and the `duskmoon_phoenix` compatibility renderer merge
  caller and generated SVG attributes so menus and reconnect indicators
  emit a single `aria-hidden` attribute.
  [#19](https://github.com/duskmoon-dev/duskmoon-web/issues/19)
- `duskmoon_phoenix/react-chat` uses `ui:arrow-down` for **Jump to latest**
  and `ui:pin` for **Stick to bottom**.
  [#17](https://github.com/duskmoon-dev/duskmoon-web/issues/17)
- The Phoenix `ThemeSwitcher` hook saves choices locally on controller pages
  and sends `theme_changed` only to a connected parent LiveView.
  [#20](https://github.com/duskmoon-dev/duskmoon-web/issues/20)
- The remaining public packages align at 2.8.0.

## 2.7.3

- `duskmoon_phoenix` requires Phoenix 1.8.18 or later in the 1.x series
  and Plug `~> 1.21` when Plug is present. Plug 1.21 protects uploaded files
  with a private temporary directory. Both `duskmoon_phoenix` and
  `duskmoon_icons` require LiveView 1.2.17 or later in the 1.x series.
- Phoenix Storybook uses Bundler 10.1.18 with Plug 1.21 and matches its
  browser clients to the locked Phoenix and LiveView versions.
  [Bundler #59](https://github.com/duskmoon-dev/duskmoon-bundler/issues/59)
- The React docs header displays the published `@duskmoon-dev/components`
  version. The remaining public packages align at 2.7.3.

## 2.7.2

- `duskmoon_phoenix` now derives `dm_switch` state from the bound form field
  when `checked` is omitted. Saving edits to other fields preserves enabled
  switches. Explicit `checked` values still take precedence.
  [#16](https://github.com/duskmoon-dev/duskmoon-web/issues/16)
- The remaining public packages align at 2.7.2.

## 2.7.1

- All 107 public packages align at 2.7.1. APIs, icon artwork and license
  terms are unchanged from 2.7.0.

## 2.7.0

- The new `duskmoon_icons` Hex package and `duskmoon-icons` crate let Phoenix
  and Yew applications render icons without installing the full component
  libraries. Both packages include all 267 icons and support lookup by name
  or semantic role. [#14](https://github.com/duskmoon-dev/duskmoon-web/pull/14)
- `duskmoon_phoenix` uses `duskmoon_icons` and retains its existing icon
  component and legacy providers. `yew-duskmoon` re-exports the standalone
  crate through `yew_duskmoon::icons`.
- The implementations of `@duskmoon-dev/icons`, `duskmoon_icons` and
  `duskmoon-icons` use [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/).
  The [UI artwork](https://github.com/duskmoon-dev/design/blob/main/icons/ui/LICENSE.md)
  carries a separate grant under the same terms. Neither grant covers brand
  drafts, product marks or trademarks. The component libraries retain their
  existing licenses.
- The remaining public packages align at 2.7.0.

## 2.6.4

- `@duskmoon-dev/el-markdown-input` follows the inherited color scheme in Write
  and Preview, including the Phoenix wrapper's `theme="auto"` setting. Links
  stay readable without shaded rectangles, and switching themes preserves
  the draft, caret and selection. Explicit `dark` still takes precedence.
  [#13](https://github.com/duskmoon-dev/duskmoon-web/issues/13)
- `@duskmoon-dev/icons` provides individual SVG icon imports and an optional
  name registry. Core, React, Elements, Phoenix and Yew use the original
  artwork for common controls. Existing Phoenix icon providers remain available.
  [#12](https://github.com/duskmoon-dev/duskmoon-web/pull/12)
- The remaining public packages align at 2.6.4.

## 2.6.3

- `@duskmoon-dev/components` lets bundlers remove unused components from
  root imports while preserving shared context, theme globals, message
  defaults and the stylesheet import.
- Elements docs load the components used by each page and load Mermaid
  with Markdown demos. The docs also remove duplicate inline registrations
  that caused syntax errors in the browser.
- Web CI and release verification check the JavaScript sizes of React
  consumers and the Elements Button page. The remaining public packages
  align at 2.6.3.

## 2.6.2

- `@duskmoon-dev/components` shares React context across root and subpath
  imports. Mixed imports now preserve the active theme and configuration.
- `@duskmoon-dev/el-time-input` synchronizes native edits with the host value,
  emits `dm-input` and `dm-change`, and keeps focus and the edited time when
  presentation changes.
- Web CI runs the Autocomplete and Datepicker suites, rejects missing test
  scripts for packages with tests, and tracks shared fixtures and demo inputs.
  The remaining public packages align at 2.6.2.

## 2.6.1

- The `duskmoon_phoenix` guide documents how to import its compiled CSS before
  Tailwind and scan the application and Hex templates. This keeps responsive
  utilities working in both the host sidebar and Phoenix components.
  [#11](https://github.com/duskmoon-dev/duskmoon-web/issues/11)
- The Core docs improve the layout of Pagefind search results. The remaining
  public packages align at 2.6.1.

## 2.6.0

- `@duskmoon-dev/core`, `@duskmoon-dev/components`, `@duskmoon-dev/el-pro-data-grid`,
  `duskmoon_phoenix`, and `yew-duskmoon` ship the redesigned Data Grid with
  updated toolbar and settings controls, pinned columns, and loading states.
  The React and Phoenix grids add refresh and custom empty and error states.
  [#10](https://github.com/duskmoon-dev/duskmoon-web/issues/10)
- `@duskmoon-dev/components` keeps the plain Chat Composer within its row
  limits during typing and preserves the caret scroll position in long drafts.
  [#8](https://github.com/duskmoon-dev/duskmoon-web/issues/8)
- `@duskmoon-dev/components` preserves the track, border, and size of native
  switches when Core and React styles are both loaded.
  [#9](https://github.com/duskmoon-dev/duskmoon-web/issues/9)
- The remaining public packages align at 2.6.0.

## 2.5.3

- `@duskmoon-dev/el-settings` adds five custom elements for grouped settings,
  including navigation links and form-associated switches. The
  `@duskmoon-dev/elements` bundle also exports and registers them.
- `duskmoon_phoenix` and `yew-duskmoon` add native grouped settings components
  with examples in Phoenix Storybook and the Yew demo.
- The remaining public packages align at 2.5.3.

## 2.5.2

- `@duskmoon-dev/data-grid-core` adds opt-in strict and inclusive comparisons for
  number and timestamp filters. [#3](https://github.com/duskmoon-dev/duskmoon-web/issues/3)
- `@duskmoon-dev/components` and the Phoenix DataGrid hook support UTC date and
  time pickers and radio equality filters in Advanced search. [#4](https://github.com/duskmoon-dev/duskmoon-web/issues/4) · [#6](https://github.com/duskmoon-dev/duskmoon-web/issues/6)
- React and Phoenix grids can show the current result range and filtered total.
  The full and thin Phoenix pagers accept stable page size choices. [#5](https://github.com/duskmoon-dev/duskmoon-web/issues/5)
- The remaining public packages align at 2.5.2.

## 2.5.1

- Phoenix Storybook uses Bundler 10.1.16 to load its five React features on demand.
  Opening the Data Grid loads its feature module and the shared React chunk.
- Storybook updates its Gaoxy HTTP adapter to 0.16.7 for compatibility with
  the toolchain's Plug requirement. The other public packages align at 2.5.1.

## 2.5.0

- `@duskmoon-dev/data-grid-core` adds a shared query and view model for
  client and server pagination, sorting, filtering, selection and virtual rows.
- Core adds Data Grid styles and a copyable HTML showcase. React, Elements,
  Phoenix and Yew expose quick and advanced search, column settings and pinning,
  and grouped page navigation that stays visible while loading.
- The interactive demos use icon actions and support editing or deleting
  selected records across pages. Yew also displays rich action hints in
  browsers without native interest invokers.
- Storybook downloads the React features together when a page first uses one.
  Native and Elements pages keep their separate entry. [Bundler #48](https://github.com/duskmoon-dev/duskmoon-bundler/issues/48)
- The remaining public packages align at 2.5.0.

## 2.4.1

- The Web release workflow publishes `@duskmoon-dev/el-date-time-picker` through
  npm's trusted publisher. All 102 distributions align at 2.4.1 with the same
  public APIs as 2.4.0.

## 2.4.0

- **Breaking React change.** `@duskmoon-dev/components` removes `DmDatePicker`, its
  package subpath, locale helpers, and the `dm-date-picker` JSON Schema widget.
  Migrate calendar dates to `DatePicker` and use `date-picker` in schemas.
- Core adds date, time, and local date-time pickers for single values and ranges.
  They support keyboard navigation, presets, Apply and Cancel, and native forms
  that submit the confirmed value. The new `@duskmoon-dev/el-date-time-picker`
  package exposes these controls as a custom element.
- React adds `DateTimePicker`, `DateTimeRangePicker`, and their JSON Schema
  widgets. `DatePicker` and `TimePicker` use the shared controls and submit
  named fields before hydration.
- `duskmoon_phoenix` adds HEEx pickers and a LiveView hook. `yew-duskmoon` adds
  typed date, time, and date-time pickers. Other packages align at 2.4.0.

## 2.3.0

- `@duskmoon-dev/core` and `@duskmoon-dev/components` align pagination arrows,
  the page-size selector, and the page jumper across component sizes. Page-size
  options display numbers with an accessible control label.
- `@duskmoon-dev/el-pagination` adds opt-in page-size and jump controls. It can
  derive page counts from an item total, and keeps pagination on a single row.
- `duskmoon_phoenix` adds optional page-size and jump controls to the full and
  thin pagers and preserves their event-driven and URL-based navigation.
- The repository's `bun dev` command builds and serves the GitHub Pages sites.
  The remaining public packages align at the coordinated Web version.

## 2.2.0

- `@duskmoon-dev/visualization-core` and `@duskmoon-dev/visualization` add the
  shared visualization contract and optional React line, bar, scatter, heatmap,
  network, and offline map charts.
- `duskmoon_phoenix/react-visualization` adds an opt-in chart hook for LiveView
  with revisioned updates and selection and brush events.
- The remaining public packages align at the coordinated Web version.

## 2.1.0

- `@duskmoon-dev/core` adds styles for grouped Settings UI, including inset separators, navigation, control rows, and descriptions.
- `@duskmoon-dev/components` adds `SettingsList`, `SettingsSection`, and `SettingsTile` for links, switches, read-only values, and custom controls.
- The Core CSS and React docs include interactive Settings examples with keyboard support and responsive layouts.
- The remaining public packages align at the coordinated Web version.

## 2.0.0-rc.4

- `duskmoon_phoenix` keeps the theme switcher wrapper transparent in Sunshine and Moonlight and supports explicit theme selection. [#1](https://github.com/duskmoon-dev/duskmoon-web/issues/1)
- `@duskmoon-dev/el-code-engine` preserves keyboard focus on toolbar buttons when editor configuration changes.
- The remaining public packages align at the coordinated Web version.

## 2.0.0-rc.3

- The Web source snapshot includes separate [consumer skills](../skills/README.md) and [repository development skills](../.agents/skills/README.md). The Phoenix consumer skill is `duskmoon-phoenix`.
- The public packages align at the coordinated Web version.

## 2.0.0-rc.2

- `@duskmoon-dev/el-tabs` preserves horizontal scrolling and keyboard focus as selection changes.
- `duskmoon_phoenix` adds opt-in automatic chat following when readers scroll back to the bottom.
- GitHub Pages now hosts a project directory with the Web docs, demos, and examples.

## Verify a release candidate

For a maintenance release after `main` has moved to a newer version, dispatch
the same workflow on the exact `vX.Y.Z` tag. The tagged source must already be
in the history of `main`. Verify the Pages deployment selected the maintenance
tag if it is the newest published release.

Dispatch **Web release** on `main` with the full SHA at that ref and the exact version. Leave `publish` disabled to stage and verify. The workflow uses the locked precompiled Bundler toolchain for Phoenix and Cargo's temporary workspace registry to package all three crates before their release versions exist on crates.io. Isolated npm consumers exercise the TypeScript engine on its own and with its Elements adapter in desktop Chrome. The Yew consumer checks the unpacked crates for native Markdown/Mermaid, Wasm compilation, Core CSS, and syntax resource export. The dry-run simulates interrupted publication and recovery for each registry.

Run the equivalent artifact checks locally after building with `bun run build:packages` and `(cd phoenix && MIX_ENV=prod scripts/with-precompiled-toolchain.sh mix prepublish)`:

```sh
sha=$(git rev-parse HEAD)
stage=$(mktemp -d)
for app in duskmoon_icons duskmoon_phoenix; do
  (cd "phoenix/apps/$app" && MIX_ENV=prod mix hex.build --output "$stage/$app.tar")
done
cargo package --manifest-path yew/Cargo.toml --locked --workspace
node scripts/release.mjs stage "$stage/web" "$sha" "$stage" yew/target/package
CHROME_BIN=/path/to/chrome node scripts/verify-consumers.mjs "$stage/web"
node scripts/release.mjs dry-run "$stage/web" "$sha"
```

Use `--engine-only` for the two isolated engine consumers or `--yew-only` for the Rust and Core CSS check. Use `--serve-engine` or `--serve-native` to keep the corresponding production fixture running for Chrome DevTools. Use `--no-browser` to run the archive and HTTP checks without launching the browser suites. The stage command requires a clean checkout. The release manifest records the full commit, the Bun, Mix and Cargo lockfile hashes, every archive's byte size and SHA-256, and the publication order. The four standalone Core/Tailwind downloads are staged and hashed with the registry archives. Keep the workflow run ID with the archived output.

## Data grid package and Rust asset

The inventory places `@duskmoon-dev/data-grid-core` before its React and Elements consumers. The Phoenix npm feature uses the optional React Components peer. After changing the coordinated version or engine, build the data-grid-core package and run `bun scripts/js/yew-data-grid.mjs` to regenerate the Cargo browser asset and its TanStack license notices. CI and staging check the generated bytes with `--check`.

## Publication and recovery

The GitHub `release` environment controls publication. Configure an npm trusted
publisher on each npm package, including `@duskmoon-dev/code-engine` and
`duskmoon_phoenix`. Use `duskmoon-dev/duskmoon-web`, workflow `release.yml`, and
environment `release`, with permission for `npm publish`. The workflow uses
OIDC for npm. Set `HEX_API_KEY` and a `CARGO_REGISTRY_TOKEN` authorized to
publish all three crates in the release environment.

The npm, Hex, and crates.io jobs publish in parallel from the same verified
Actions artifact. Each job continues if another registry fails. The npm job
publishes in dependency order, including `@duskmoon-dev/code-engine` before
`@duskmoon-dev/el-code-engine`. The Hex job verifies `duskmoon_icons` before publishing
`duskmoon_phoenix`. The crates.io job verifies the `code-engine` and
`duskmoon-icons` index entries and archives before publishing `yew-duskmoon`. Cargo repackages
from the pinned commit and checks the staged hash before each `cargo publish`.
After all three jobs verify their published archives, a separate job publishes
the GitHub release with a versioned link for every package in the manifest.
Individual registry entries can appear earlier.

If publication stops, rerun the failed job using the same validated artifact. If a registry reports a staged version, review and approve it in the registry before retrying. A new dispatch on `main` can use the original `source_sha`, `version`, and `recovery_run_id` to download the original staging output. A different registry hash is a conflict that stops publication. Keep the original archives available for the recovery window. A same-version archive rebuilt later might differ and is unsuitable for resolving a registry hash conflict.
