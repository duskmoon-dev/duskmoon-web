# Original Duskmoon icon data

The original SVG artwork and YAML metadata live in [duskmoon-dev/design](https://github.com/duskmoon-dev/design/tree/main/icons). Preview them in the [icon atlas](https://duskmoon-dev.github.io/design/icons/). Web generates this package directly from those files, alongside its Rust, Elixir and native select assets. The artwork remains draft.

From the Web repository root, install the locked dependencies in a trusted design checkout and run `bun run generate:icons --source ../design --commit <full-sha>`. Pass `--check` to compare without writing. The source revision, content hashes and local file hashes live in `icons.lock.json`. Change the original SVGs in design and regenerate here. Leave `src/generated` to the generator.

The root export is a framework-independent renderer and types only. Import individual data from `@duskmoon-dev/icons/ui/search`; the complete string-name registry is an explicit `@duskmoon-dev/icons/registry` import. Browser applications do not run the source generator, Bun, or network requests.

For a disabled item, offer **Enable** with `@duskmoon-dev/icons/ui/enable` or the registry role `action.enable`. For an enabled item, offer **Disable** with `@duskmoon-dev/icons/ui/disable` or `action.disable`. Both actions support `outline` (default) and `solid`, and keep their orientation in RTL. Give the button a localized action label.

`iconSvg(definition, options)` supports existing Elements string renderers. React and Yew construct normal SVG nodes from the same data. Variant choice is explicit; absent variants return an error instead of pretending a selected state is present. Caller-provided labels are escaped; decorative icons are hidden from accessibility APIs.

The generated design assets remain draft until their provenance and visual review are accepted. This workspace is not published by the icon sync command.

## License

`@duskmoon-dev/icons`, including its UI and brand artwork, is licensed under
[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/).
See [LICENSE](./LICENSE) for the full terms.

You may share the original icons for noncommercial purposes with attribution
to [Duskmoon](https://github.com/duskmoon-dev/design/tree/main/icons) and a link
to the license. The license does not permit sharing adaptations or grant
trademark rights.
