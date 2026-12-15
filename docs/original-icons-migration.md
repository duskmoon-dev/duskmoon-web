# Original icons: implementation and PR review

Date: 2026-12-15. Web baseline: `9b37c580cb974a53b0ad73627edba1c4927d4101`.

This change implements the adapters and the first library migration for PR review. The design snapshot is pinned to a real source commit; generated assets remain draft artwork and have not been assigned a new release license by this migration. Package publication and deployment remain separate release actions.

## Source and reproducibility

`icons.lock.json` records 265 definitions (241 UI and 24 owned-product brand definitions), 543 copied or derived adapter files, the exact generated manifest hash, and all downstream file hashes. The PR snapshot records:

- `sourceCommit: ccac4a2788219b4714b67b32a28917aad2b11fef`
- `upstreamBaseCommit: ccac4a2788219b4714b67b32a28917aad2b11fef`
- `uncommitted: false`
- `contentHash: 36080f99ec8abf385876892f6a2c874b495cfeeb290c4941df937d949b02629a`
- `sourceHash: 261c09a09a1133526eb23d4681ca0a131d2bdda1e3495361870b55efbc5f4a50`

The pin identifies the exact clean design commit containing the original YAML and generated outputs. Recreate the PR snapshot with `node scripts/icons/sync.mjs --source ../design --commit ccac4a2788219b4714b67b32a28917aad2b11fef`. The sync requires a matching clean checkout, matching Git blob contents, and all manifest SHA-256 checks. It stages every file first, replaces managed files, removes obsolete managed files, and restores previous bytes on a failed replacement. It does not run a publisher.

The initial local milestone used `--development` with `sourceCommit: null` and `uncommitted: true`, based on design checkout `e327b7ec70087438a5881d5a4cc2d3ea799d5ac3`. Its release-gate rejection was verified before the PR source was committed. That development mode remains available for explicitly unpinned previews; it does not describe the current PR snapshot.

`node scripts/icons/verify.mjs` verifies downstream snapshot bytes without fetching design or invoking its generator. The JS CI job runs it and the sync contract tests. `node scripts/icons/verify.mjs --release` additionally requires a commit pin and `uncommitted: false`; the current snapshot satisfies this provenance gate. The existing release staging command invokes that gate before packaging. Passing this check does not publish a package or approve the draft artwork for release.

Consumer applications do not depend on Bun, YAML parsing, source directories, or network fetches at runtime. Bun remains a repository build/test tool. The compiled icon package was also imported successfully by native Node 24 ESM.

## Package and adapter boundaries

| Surface | Implementation and behavior |
| --- | --- |
| Shared JS | `packages/engines/icons`, package `@duskmoon-dev/icons`. The root exports renderer functions and types, without geometry. `ui/<name>` and `brand/<name>` export one definition. `registry` is a separate opt-in full string registry. |
| React | `@duskmoon-dev/components/icon` exports `DmIcon`. It builds normal SVG nodes, uses `useId` for SSR/hydration title IDs, forwards SVG props/ref, and preserves existing `ReactNode` slots. `icon/registry` separately exports `DmIconByName`. |
| Elements | Existing string render methods call `iconSvg(definition, options)`. Tags and SVG attributes are a finite vocabulary; text attributes are escaped. There is no SVG parser or arbitrary XML input. |
| Phoenix | `DuskmoonPhoenix.Component.Icon.Original`: `dm_icon`, `dm_icon_compat`, `resolve`, `state_variant`, and whole-SVG `svg_string`. It consumes `Duskmoon.Icons.Generated`, serializes validated nodes, and preserves global/phx attributes. |
| Yew | `icons::render_icon`, static `icons::icon`, and opt-in `icons::icon_by_name` construct native `VTag` nodes. Generated Rust structs are copied into a dedicated module. No `Html::from_html_unchecked` or XML parsing was added. |
| CSS | Native select arrows are derived from the original `ui:chevron-down` SVG during sync. Date/time calendar, clock, dismissal, and navigation controls use the shared renderer. |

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

## Validation evidence

| Check | Result |
| --- | --- |
| Target package graph build | Passed: React, all 14 modified Elements packages, and their Core/engine dependencies. React's final build also passed after the adapter changes. |
| Engine renderer/semantic/bundle tests | 6 passed, including explicit variants, escaping, offset rectangular RTL, unknown names, role prefixes, and static single-icon bundling. |
| React affected suite | 383 passed across 39 files. The old DatePicker assertion was changed from an internal legacy group selector to canonical icon identity, viewBox, and mode visibility. |
| Elements affected suite | 202 passed across 8 files: chat, table, pagination, select, cascader, and pro-data-grid. |
| Node sync contract tests | 3 passed: exact clean commit, manifest drift rejection/no overwrite, and honest development provenance. |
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

Rustfmt adjusted line wrapping in the new handwritten `icons/mod.rs`; no semantic Rust fix was needed. Generated Rust remains byte-for-byte unchanged, and all 543 snapshot file hashes still verify against content hash `36080f99ec8abf385876892f6a2c874b495cfeeb290c4941df937d949b02629a`.

Cargo 1.100.1 reported the existing `wasm-logger` manifest dependency as unused; that unrelated dependency was left untouched. This follow-up verifies native and Wasm compilation and the native library suite. Clippy exited successfully with `-D warnings`; the separate Cargo manifest warning did not become a source warning. This does not claim a Yew browser runtime test, and the existing CI configuration remains intact.


## Phoenix follow-up verification

Official OTP 28.5.0.10 and Elixir 1.18.4 archives were downloaded into an isolated local tooling directory and checked against their official SHA-256 entries. The runtime, Hex, and Mix installation did not replace system tools. The existing lockfile and dependency versions were preserved; `mix.lock` still has SHA-256 `1d8ea530ebc8ac29c7c14edccf6e4e4fb76991dfdda8a1e572845a7290c31dbb`.

The following bounded checks passed:

- `mix deps.get --check-locked` downloaded the existing locked dependencies.
- `elixir scripts/check-toolchain.exs` confirmed all nine toolchain packages remain locked to Hex 10.1.16 under the strict precompiled policy.
- `elixir scripts/native-policy-test.exs` ran 5 tests with 0 failures.
- The standard Elixir parser accepted the 27 changed `.ex`/`.exs` files, including the generated module and formatter configuration. `Duskmoon.Icons.Generated` compiled successfully; its 265 definitions, semantic-role mirror policy, and real `ui:star` solid variant were checked at runtime.
- The Phoenix app's formatter accepted all 26 changed handwritten `.ex`/`.exs` files. The exact managed `lib/duskmoon_phoenix/generated/icons.ex` snapshot is excluded from this formatter because reformatting would invalidate the upstream manifest bytes; the snapshot sync/hash check owns that file. All other handwritten files remain included in the formatter inputs.

The real parser exposed a missing closing HEEx heredoc delimiter in `dm_icon_compat`'s legacy fallback. That syntax defect was corrected before the checks above. No generated geometry or generated bytes were changed.

The existing full gate, `scripts/with-precompiled-toolchain.sh mix compile --warnings-as-errors`, was given a 240-second bound. During cold dependency compilation it reported that the existing `duskmoon_vize` 10.1.16 `Vize.Native` precompiled NIF cannot load because it requires `GLIBC_2.43`; this host provides GLIBC 2.41. The command subsequently reached the time bound and exited 124 before umbrella compilation completed. There was no system-library upgrade, dependency downgrade, or source-build fallback. The new `OriginalTest` adapter ExUnit suite and full Phoenix compile are therefore **not reported as passing**. They remain an integration gate on the repository's supported native-toolchain host; the parser/generated-module checks are narrower evidence.
