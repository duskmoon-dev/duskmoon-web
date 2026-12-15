# JavaScript workspace

Run Bun commands from the repository root. The JavaScript workspace includes the
public packages and private apps. Phoenix keeps its Mix project under
[`phoenix/`](../phoenix).

```sh
bun install --frozen-lockfile
bun run build:packages
bun run test:packages
bun run verify:react-boundary
bun run check:impacted origin/main
```

For a focused build, pass a package name. The command builds its prerequisites
first. `bun run build:apps` builds the private JavaScript demos and docs. It also
accepts workspace names for a smaller build.

| Workspace | Path | Development command |
| --- | --- | --- |
| Core docs | [apps/css-docs](../apps/css-docs) | `bun run --filter @duskmoon-dev/css-docs dev` |
| Elements docs | [apps/elements-docs](../apps/elements-docs) | `bun run --filter @duskmoon-dev/elements-docs dev` |
| Elements playground | [apps/elements-playground](../apps/elements-playground) | `bun run --filter @duskmoon-dev/playground dev` |
| Code Engine playground | [apps/code-engine-playground](../apps/code-engine-playground) | `bun run --filter @duskmoon-dev/code-engine-playground dev` |
| React docs | [apps/react-docs](../apps/react-docs) | `bun run --filter @duskmoon-dev/react-docs dev` |
| Tailwind, Astro and Next.js examples | [apps](../apps) | See the individual app manifests |

The Core standalone build reads CSS Art source and records both package
versions in its output. Individual Elements libraries depend on Base and may
consume Core, CSS Art or another leaf. Their aggregate workspaces build after
their constituents. Native React Components and Art Components use Core and
CSS Art respectively. The React build verifies its input graph and emitted
imports. The boundary check also walks the installed dependency closure and
scans source and built code for Duskmoon Elements imports, tags and registration.

The [Data Grid engine](../packages/engines/data-grid-core) supplies the row model
for the React and Elements grids. The Yew crate ships its browser bridge.
The [React chart package](../packages/react/visualization) uses the separate
[visualization engine](../packages/engines/visualization-core) for chart layout.

The npm Code Engine builds under `packages/engines/code-engine`. The adapter
externalizes it, the Elements aggregate uses the adapter, and Phoenix Storybook
loads the adapter on editor routes. Code Engine changes reach these dependents
and both playgrounds through workspace metadata. A change confined to the npm
Code Engine selects the Phoenix checks and skips the Rust job.

Build the private editor demo with
`bun run build:apps @duskmoon-dev/code-engine-playground`. Development resolves
engine imports against source. Production uses the same built ESM and language
chunks shipped in the npm tarball. The default deployment path is
`/duskmoon-web/code-engine/`. Set `DOCS_SITE` and `DOCS_BASE` to match the
deployment origin and path when hosting it elsewhere.

## Consumer bundle checks

After building the public packages, run `bun run verify:react-bundles`.
It measures minified esbuild browser bundles with React and React DOM external.
The gzip limits are 6 KB each for Button and Input and 35 KB for Chat from the
root import, plus 85 KB for DataGrid from `@duskmoon-dev/components/data-grid`.
The check also exercises the root globals, message defaults and stylesheet
import. Web CI checks affected React builds and staging checks the npm archives
in a clean consumer. Keep `./src/**` in the Components `sideEffects` list
so Bun retains shared imports while building the library. The published files
under `dist/` allow bundlers to drop unused component chunks.

Build the Elements docs with `bun run --filter @duskmoon-dev/elements-docs build`,
then run `bun run verify:elements-docs`. Set `CHROME_BIN` to the Chrome executable
if needed. A fresh headless browser must render the Button demo within a 100 KB
gzip JavaScript budget. This counts inline scripts and the assets Chrome
requests, including dynamic imports and module preloads. Web CI runs the check
when the docs are affected, and the release workflow runs it before staging.

## GitHub Pages

The **Deploy Duskmoon Web Pages** workflow builds after **Web release** publishes
successfully. It selects the highest published Web version, including release
candidates, and checks out the tag that matches the attached release manifest.
It builds the Core, Elements, and React docs, the Code
Engine and Elements playgrounds, the Tailwind and Yew demos, both starter
projects, and the React/Next.js example. The sites share a
[navigation page](https://duskmoon-dev.github.io/duskmoon-web/). Phoenix runs
separately in its Mix workspace.

Build and serve the same static tree locally with Node 24, Bun 1.4.0, Python 3,
Trunk 0.21.14, and a Rust toolchain with the `wasm32-unknown-unknown` target.

```sh
bun install --frozen-lockfile
bun dev
```

Open `http://localhost:8000/duskmoon-web/` after the build finishes. The server
listens on all interfaces. From another device, use the host's IP address or
hostname at port 8000. Set `PAGES_ORIGIN` to the URL origin used by those devices
to generate matching canonical and sitemap URLs. Restart `bun dev` to pick up
source changes. The workflow gets its origin and base path from the GitHub Pages
configuration. Both builds use Next.js static exports and Yew hash routing.

## Change impact

`bun run plan:impacted <git-base>` prints the affected JS workspaces and the
Phoenix and Yew check flags. Common configuration and the root Bun lockfile
invalidate all consumers. Changes to Core CSS, the Data Grid engine, or
`specs/data-grid/` select the Yew checks. Changes confined to Phoenix skip the
Rust job. Phoenix uses the published precompiled Bundler toolchain for verification.

Shared order samples select the React and Elements docs, Elements playground and
Yew demo. Visualization fixtures select the engine and its consumers. Changes to
validation fixtures select the associated package or framework checks. Run
`bun test scripts/js/workspace.test.ts` to verify these mappings. A public JS
package with source tests must define a `test` script.

The imported development guides include package-specific conventions.
[Core and CSS Art](reference/css/development.md), [Elements](reference/elements/development.md),
[React](reference/react/README.md).
