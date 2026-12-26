# Original Duskmoon icon data

The original SVG artwork and YAML metadata live in [duskmoon-dev/design](https://github.com/duskmoon-dev/design/tree/main/icons). Preview them in the [icon atlas](https://duskmoon-dev.github.io/design/icons/). Web generates this package directly from those files, alongside its Rust, Elixir and native select assets. The artwork remains draft.

From the Web repository root, install the locked dependencies in a trusted design checkout and run `bun run generate:icons --source ../design --commit <full-sha>`. Pass `--check` to compare without writing. The source revision, content hashes and local file hashes live in `icons.lock.json`. Change the original SVGs in design and regenerate here. Leave `src/generated` to the generator.

The root export is a framework-independent renderer and types only. Import individual data from `@duskmoon-dev/icons/ui/search`; the complete string-name registry is an explicit `@duskmoon-dev/icons/registry` import. Browser applications do not run the source generator, Bun, or network requests.

For a disabled item, offer **Enable** with `@duskmoon-dev/icons/ui/enable` or the registry role `action.enable`. For an enabled item, offer **Disable** with `@duskmoon-dev/icons/ui/disable` or `action.disable`. Both actions support `outline` (default) and `solid`, and keep their orientation in RTL. Give the button a localized action label.

`iconSvg(definition, options)` supports existing Elements string renderers. React and Yew construct normal SVG nodes from the same data. Variant choice is explicit; absent variants return an error instead of pretending a selected state is present. Caller-provided labels are escaped; decorative icons are hidden from accessibility APIs.

The generated design assets remain draft until their provenance and visual review are accepted. This workspace is not published by the icon sync command.

## Brand marks

Browse [Brands](https://duskmoon-dev.github.io/design/brands/) for the original
organization, product and component designs. For a single mark, use the default
export from `@duskmoon-dev/icons/brand/gsmlg-dev`. Pass it to `iconSvg` or React
`DmIcon`. For runtime lookup, use `resolveIcon("brand:gsmlg-dev")` from the
optional registry. Unqualified names still resolve in the UI namespace.

The default variant is `mark`. Select `small` at small sizes, `mono` for
currentColor or `reversed` on dark backgrounds. Available wordmarks and
lockups are separate definitions such as `brand:gsmlg-dev-lockup`. Set both
dimensions to match the original viewBox for wide artwork. The
[GSMLG.DEV banner](https://duskmoon-dev.github.io/design/artwork/#artwork:gsmlg-dev-banner)
is a separate composition outside the icon package.

## License

The `@duskmoon-dev/icons` implementation is licensed under
[CC BY-NC-ND 4.0](./LICENSE).

[Duskmoon UI icons](https://github.com/duskmoon-dev/design/tree/main/icons/ui)
by Duskmoon design / OpenAI are separately licensed under
[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/).
When sharing the original UI artwork for noncommercial purposes, retain
the credit, notices and license link. The license does not permit sharing
adapted artwork.

Neither grant covers [brand drafts](https://github.com/duskmoon-dev/design/blob/main/icons/POLICY-DRAFT.md#product-identities),
product marks or trademarks.
