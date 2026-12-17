# Original icons: implementation and PR review

Adapter review on 2026-12-15, SVG migration on 2026-12-16. Web baseline `9b37c580cb974a53b0ad73627edba1c4927d4101`.

The Web and Flutter workspaces independently generate their icon packages from the same original artwork. The [design UI artwork license](https://github.com/duskmoon-dev/design/blob/main/icons/ui/LICENSE.md) covers the UI icons under CC BY-NC-ND 4.0. It excludes software and [brand drafts](https://github.com/duskmoon-dev/design/blob/main/icons/POLICY-DRAFT.md#product-identities).

Each sync reads `uiArtworkLicense` from the design catalog and records it in `icons.lock.json`. The generator writes an `ICON-LICENSE.md` with the credit, source and reuse terms into the JavaScript, Phoenix, Yew and Core CSS packages. Ship the notice with the artwork even if an optimizer removes SVG comments. The Core notice also documents the select arrow's CSS background color.

## Source and reproducibility

Edit SVG geometry and YAML metadata under [design/icons](https://github.com/duskmoon-dev/design/tree/main/icons). Inspect the artwork in the [design atlas](https://duskmoon-dev.github.io/design/icons/). The Web generator calls the design checkout’s platform-neutral `readCatalog` reader. Local emitters in `scripts/icons/emit.mjs` own the TypeScript package data, Yew Rust modules, Phoenix Elixir module and native select styles. Generation requires no upstream builds or published packages.

Use a trusted local design checkout. With the two repositories side by side, run these commands from the Web repository to reproduce the pinned package.

```sh
sha=$(node -p "require('./icons.lock.json').sourceCommit")
git -C ../design checkout --detach "$sha"
(cd ../design && bun install --frozen-lockfile)
bun run generate:icons --source ../design --commit "$sha" --check
```

For a new revision, prepare a clean design checkout at the intended commit and install its locked dependencies. Use `bun run generate:icons --source ../design --commit "$(git -C ../design rev-parse HEAD)"` to regenerate the package and update the lock. For local edits use `--development` in place of `--commit <sha>`. The lock then records `sourceCommit: null` and the release check rejects the preview.

`icons.lock.json` records the exact Git revision, normalized source and content hashes, the definition count and a SHA-256 hash for each managed output file. Each update stages every file, removes obsolete managed outputs and restores the previous files if replacement fails. The CI icon job regenerates against the pinned source checkout in check mode. `node scripts/icons/verify.mjs` separately checks local files offline and `--release` enforces the commit pin. Neither operation publishes the package.

Ordinary builds and consumers use the checked-in package sources. They require no design checkout, YAML parsing or artwork downloads.

## Package and adapter boundaries

| Surface | Implementation and behavior |
| --- | --- |
| Shared JS | `packages/engines/icons`, package `@duskmoon-dev/icons`. The root exports renderer functions and types, without geometry. `ui/<name>` and `brand/<name>` export one definition. `registry` is a separate opt-in full string registry. |
| React | `@duskmoon-dev/components/icon` exports `DmIcon`. It builds normal SVG nodes, uses `useId` for SSR/hydration title IDs, forwards SVG props/ref, and preserves existing `ReactNode` slots. `icon/registry` separately exports `DmIconByName`. |
| Elements | Existing string render methods call `iconSvg(definition, options)`. Tags and SVG attributes are a finite vocabulary; text attributes are escaped. There is no SVG parser or arbitrary XML input. |
| Phoenix | The [`duskmoon_icons` Hex package](../phoenix/apps/duskmoon_icons) provides `Duskmoon.Icons.dm_icon/1`, `resolve/2`, `icon_names/0` and `svg_string/2`. The existing `DuskmoonPhoenix.Component.Icon.Original` adapter delegates to the package and retains `dm_icon_compat/1`, `state_variant/3` and the legacy providers. |
| Yew | The [`duskmoon-icons` crate](../yew/packages/icons) exports `duskmoon_icons::{render_icon, icon, icon_by_name}` and the generated catalog. It constructs native `VTag` nodes. `yew_duskmoon::icons` re-exports the same API. |
| CSS | Native select arrows are derived from the original `ui:chevron-down` SVG during sync. Date/time calendar, clock, dismissal, and navigation controls use the shared renderer. |

Both native icon packages work independently of the Duskmoon component libraries. They follow the coordinated Web version. The Web generator writes each catalog once, directly into its icon package.

Variants retain their complete generated root fill/stroke attributes. An absent explicit variant is rejected rather than silently becoming outline. Canonical IDs, unprefixed canonical UI names, explicit legacy family aliases, bare semantic roles, and `role:<name>` use the same precedence as the generated resolver. Generic action words such as `remove` are not invented global aliases.

Decorative icons default to hidden accessibility semantics. Localized labels and titles come from callers. Adapters support explicit RTL policy and preserve rectangular brand viewBoxes; this first pass does not infer the document's locale or automatically reverse every existing pagination layout.

The native select background deliberately retains the previous neutral affordance color (`#6b7280`). A data-URL SVG cannot inherit page `currentColor`; all normal SVG renderers retain generated `currentColor` behavior. Brand definitions retain their intended palette/monochrome variants.

## Migrated library defaults

The existing 27 React runtime component files changed in this pass cover calendar/date picker, pagination, select, dropdown, menu collapse, modal/drawer/tour/tag dismissal, notifications/results, form row deletion, rate, DataGrid controls, and chat/composer/queue defaults. The adapter itself is new. Existing handlers, focusable triggers, label ownership, data structures, and `ReactNode` APIs remain in their original components.

Fourteen Elements packages use original defaults: accordion, cascader, chat, chip, code-block, code-engine, datepicker, drawer, file-upload, pagination, pro-data-grid, select, stepper, and table. Code-engine's vendored engine was not modified; only its UI adapter toolbar changed.

The distinctions found in the usage audit remain explicit:

| Local meaning | Original definition |
| --- | --- |
| Composer attachment dismissal / chip dismissal | `ui:close` |
| Authoritative queue removal | `ui:trash` |
| Authoritative queue edit confirmation | `ui:check` |
| Draft persistence | `ui:save` |
| Retry/reconnect | `ui:refresh` |
| Queue steering | `ui:steer` |
| Page-size choice | `ui:table` |
| Jump to page | `ui:page-jump` |
| Pagination total | `ui:list` |
| DataGrid open-row action | `ui:arrow-right` |

Rating uses actual outline/solid star variants. React's half value clips a full-width solid original over an outline original, while preserving custom character nodes. The browser gate verifies the half overlay width and glyph width in addition to a keyboard state transition. Phoenix's two rating paths choose explicit outline/solid state rather than relying on a filled third-party path.

Phoenix library runtime calls for the 25 previously observed fixed provider/name pairs now use canonical originals. Eleven dynamic component call sites use `dm_icon_compat`; BottomNavigation's JSON icon slot uses `Original.svg_string`, covering the twelfth dynamic entrance. Yew's primary DataGrid controls, row actions, search, toolbar, and pagination helpers use original static definitions.

## Explicit legacy boundary and remaining scope

The public legacy `dm_mdi`, `dm_bsi`, `get_mdi_svg`, and `get_bsi_svg` contracts and their provider bundles remain available. Known names at the **new compatibility boundary** resolve to original artwork. Names outside the migrated alias set can still render from the old provider, with `data-icon-provider="legacy-mdi"` or `legacy-bsi` and the actual 24/16 viewBox. This is an intentionally bounded transition; it does not claim the provider assets have been removed or the package size reduced.

Raw lookup functions return provider inner markup and are not silently redirected: an outline original also needs its root style, which that old contract cannot express. New complete SVG slots use `svg_string`. Unknown canonical names/variants return the visible original help-circle placeholder and diagnostics. Phoenix warns once by default (configurable) and emits `[:duskmoon, :icon, :missing]` telemetry; React bounds its warn-once cache; Yew warns once per process.

Remaining scope includes legacy documentation/demo calls, third-party identity marks, business consumers outside their own migration pilot, some text-glyph affordances such as DataGrid filter-chip `×`, and existing large empty/error illustrations. Chart geometry, sparklines, progress graphics, QR, Mermaid output, Art packages, and illustration content were not reclassified as 24-unit UI icons. No pre-existing third-party path was copied into the new icon source or adapter definitions.

## Validation of the SVG source migration

The Web generator recreated 543 managed files from the original SVGs and YAML metadata. All geometry remained byte-identical. The provenance headers and Elixir source hash changed. In an isolated clean checkout containing only the reader and artwork, a single control-point edit to `chevron-down.outline.svg` changed exactly five outputs. These were its TypeScript and Rust definitions, the Elixir module, and both select background files. The development snapshot failed the release check as expected.

The generator passed three contract tests. The Web package passed its strict TypeScript build, six renderer tests and five workspace tests. Native Node ESM enumerated 265 icons, rendered all 354 variants and resolved 47 roles and 184 aliases. The release inventory check verified 105 distributions.

## Earlier adapter validation

The following results cover the initial adapter migration. The browser and native application suites were not repeated for the SVG source change.

| Check | Result |
| --- | --- |
| Target package graph build | Passed: React, all 14 modified Elements packages, and their Core/engine dependencies. React's final build also passed after the adapter changes. |
| Engine renderer/semantic/bundle tests | 6 passed, including explicit variants, escaping, offset rectangular RTL, unknown names, role prefixes, and static single-icon bundling. |
| React affected suite | 383 passed across 39 files. The old DatePicker assertion was changed from an internal legacy group selector to canonical icon identity, viewBox, and mode visibility. |
| Elements affected suite | 202 passed across 8 files: chat, table, pagination, select, cascader, and pro-data-grid. |
| Workspace impact tests | 5 passed. The icon package now also marks Yew as affected. |
| Native Node ESM | Passed for the compiled full registry and `role:action.close`; prototype-property strings remain unknown. |
| Chromium gate | Passed: SSR hydration without console errors, unique titles, accessible labeling, focus, outline/solid, RTL semantic vs physical arrows, half-rating geometry, and Space-key selection. |
| Snapshot / release inventory | Snapshot hashes and the real design commit pin verify; package inventory check passes. The initial development snapshot's rejection was tested before pinning. |
| Dependency reproducibility | `bun install --frozen-lockfile --ignore-scripts` passed. |
| Yew / Rust | **Passed**: workspace formatting, focused host all-target/all-feature compilation, 176 native library tests (including the new adapter test), `wasm32-unknown-unknown` all-feature compilation, and focused clippy with `-D warnings`. |
| Phoenix runtime | **Partial**: isolated OTP 28.5.0.10 / Elixir 1.18.4 parse and generated-module compilation passed, the native-policy suite passed 5 tests, and changed handwritten Elixir files passed formatting. Full umbrella compilation and the new adapter ExUnit suite remain unverified because the existing Vize NIF requires GLIBC_2.43 on a GLIBC_2.41 host. |

The local runtime was Bun 1.4.5 and Node 24.24.0; repository CI still specifies Bun 1.4.0. Initial bootstrap failures due to missing `bun`/`bunx` in PATH were corrected in local tooling. No package versions were downgraded. Installing also refreshed stale lockfile workspace references from 2.5.2 to the **already existing** 2.6.3 manifests; the only third-party lock structure change relocates the same `@keyv/bigmap` version/integrity under its existing consumer. There was no third-party version upgrade.

The browser gate is `CHROMIUM_PATH=<browser> bun validation/original-icons.ts`. Its optional `ICON_SCREENSHOT=<path>` creates a review image. The local run used an available Chromium 158 binary; no browser was downloaded by the test script.

## Rust follow-up verification

A minimal official stable Rust toolchain was installed outside the repository after the first report. The actual tools were Rust/Cargo 1.100.1 and rustfmt 1.11.0-stable; repository CI remains pinned to Rust 1.97.0. No Cargo manifest, lockfile, or dependency version changed.

The following commands ran from `yew/` and exited successfully:

- `cargo fmt --all -- --check`
- `cargo check --locked -p yew-duskmoon --all-targets --all-features`
- `cargo test --locked -p yew-duskmoon --all-features --lib` — 176 passed, 0 failed; includes `icons::tests::selected_state_has_a_real_variant_and_svg_nodes`.
- `cargo check --locked -p yew-duskmoon --all-features --target wasm32-unknown-unknown`
- `cargo clippy --locked -p yew-duskmoon --all-targets --all-features -- -D warnings`

Rustfmt adjusted line wrapping in the new handwritten `icons/mod.rs`. Generated Rust remained byte-for-byte unchanged during the initial review. All 543 snapshot file hashes verified at that time.

Cargo 1.100.1 reported the existing `wasm-logger` manifest dependency as unused; that unrelated dependency was left untouched. This follow-up verifies native and Wasm compilation and the native library suite. Clippy exited successfully with `-D warnings`; the separate Cargo manifest warning did not become a source warning. This does not claim a Yew browser runtime test, and the existing CI configuration remains intact.


## Phoenix follow-up verification

Official OTP 28.5.0.10 and Elixir 1.18.4 archives were downloaded into an isolated local tooling directory and checked against their official SHA-256 entries. The runtime, Hex, and Mix installation did not replace system tools. The existing lockfile and dependency versions were preserved; `mix.lock` still has SHA-256 `1d8ea530ebc8ac29c7c14edccf6e4e4fb76991dfdda8a1e572845a7290c31dbb`.

The following bounded checks passed:

- `mix deps.get --check-locked` downloaded the existing locked dependencies.
- `elixir scripts/check-toolchain.exs` confirmed all nine toolchain packages remain locked to Hex 10.1.16 under the strict precompiled policy.
- `elixir scripts/native-policy-test.exs` ran 5 tests with 0 failures.
- The standard Elixir parser accepted the 27 changed `.ex`/`.exs` files, including the generated module and formatter configuration. `Duskmoon.Icons.Generated` compiled successfully; its 265 definitions, semantic-role mirror policy, and real `ui:star` solid variant were checked at runtime.
- The Phoenix app's formatter accepted all 26 changed handwritten `.ex`/`.exs` files. The exact managed `lib/duskmoon_phoenix/generated/icons.ex` snapshot is excluded from this formatter because reformatting would change the locally generated bytes. The snapshot check verifies that file. All other handwritten files remain included in the formatter inputs.

The real parser exposed a missing closing HEEx heredoc delimiter in `dm_icon_compat`'s legacy fallback. That syntax defect was corrected before the checks above. No generated geometry or generated bytes were changed.

The existing full gate, `scripts/with-precompiled-toolchain.sh mix compile --warnings-as-errors`, was given a 240-second bound. During cold dependency compilation it reported that the existing `duskmoon_vize` 10.1.16 `Vize.Native` precompiled NIF cannot load because it requires `GLIBC_2.43`; this host provides GLIBC 2.41. The command subsequently reached the time bound and exited 124 before umbrella compilation completed. There was no system-library upgrade, dependency downgrade, or source-build fallback. The new `OriginalTest` adapter ExUnit suite and full Phoenix compile are therefore **not reported as passing**. They remain an integration gate on the repository's supported native-toolchain host; the parser/generated-module checks are narrower evidence.
