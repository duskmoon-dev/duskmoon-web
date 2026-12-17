# Duskmoon Icons for Phoenix

`duskmoon_icons` provides inline SVG components, catalog lookup and decorative SVG
strings. It depends on LiveView, Phoenix HTML and Telemetry. It works without
the Duskmoon UI component library, Node, a design checkout or a runtime asset
server.

Add `duskmoon_icons` to your Mix dependencies. For local development, point the
dependency at `phoenix/apps/duskmoon_icons` in a checkout of `duskmoon-web`.
Import `Duskmoon.Icons`, limited to `dm_icon: 1`, in your Phoenix component.
Use `<.dm_icon name="action.enable" label="Enable" />` for an accessible icon
and omit the label for a decorative icon next to text.

- `icon_names/0` lists canonical IDs. `resolve/2` accepts IDs such as `ui:enable`,
  UI names, roles such as `action.disable`, and explicit aliases. Check its
  return value to reject unknown names or variants.
- `dm_icon/1` renders HEEx with global attributes. Pass a localized `label` or
  `title` and choose an explicit `variant` such as `solid` when available.
- `svg_string/2` serializes decorative SVG for HTML slots.
- A missing icon or variant renders a visible placeholder and emits
  `[:duskmoon, :icon, :missing]` telemetry. Configure `:icon_diagnostics` on
  `:duskmoon_icons` to log `:once` (default), `:always` or `:never`.

Applications using `duskmoon_phoenix` can continue using its existing icon
component and legacy provider fallback. Import only one `dm_icon/1` per scope.

## Source

Edit the [original SVG and YAML](https://github.com/duskmoon-dev/design/tree/main/icons)
and regenerate from the Web workspace. The [icon atlas](https://duskmoon-dev.github.io/design/icons/)
previews the catalog.

## License

`duskmoon_icons`, including its UI and brand artwork, is licensed under
[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/).
See [LICENSE](./LICENSE) for the full terms.

You may share the original icons for noncommercial purposes with attribution
to [Duskmoon](https://github.com/duskmoon-dev/design/tree/main/icons) and a link
to the license. The license does not permit sharing adaptations or grant
trademark rights.

Elixir implementation © 2022 Jonathan Gao.
