# Original Duskmoon icon data

Generated geometry comes from `duskmoon-dev/design`; `icons.lock.json` records its manifest and content hashes. The snapshot is pinned to design commit `ccac4a2788219b4714b67b32a28917aad2b11fef`. The artwork remains draft and the package has not been published by this migration. Edit the YAML source there and use `node scripts/icons/sync.mjs --source <design-checkout> --commit <commit>` here; do not hand-edit `src/generated`.

The root export is a framework-independent renderer and types only. Import individual data from `@duskmoon-dev/icons/ui/search`; the complete string-name registry is an explicit `@duskmoon-dev/icons/registry` import. Browser applications do not run the source generator, Bun, or network requests.

`iconSvg(definition, options)` supports existing Elements string renderers. React and Yew construct normal SVG nodes from the same data. Variant choice is explicit; absent variants return an error instead of pretending a selected state is present. Caller-provided labels are escaped; decorative icons are hidden from accessibility APIs.

The generated design assets remain draft until their provenance and visual review are accepted. This workspace is not published by the icon sync command.

The upstream `icons/POLICY-DRAFT.md` leaves publication terms for the new artwork
and product marks pending owner selection. This candidate does not assert a new
blanket asset license or trademark permission. Existing repository code-license
files are unchanged.
