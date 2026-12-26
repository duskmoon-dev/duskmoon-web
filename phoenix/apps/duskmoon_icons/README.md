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

## Brand marks

Use the full `brand:` ID, for example
`<.dm_icon name="brand:gsmlg-dev" variant="small" label="GSMLG.DEV" />`.
Marks default to `mark`. Choose `small` for the optical drawing at compact
sizes, `mono` for inherited color or `reversed` for white on dark backgrounds.
Where available, lettering and combinations have separate IDs such as
`brand:agent-note-wordmark` and `brand:agent-note-lockup`. Set both `width`
and `height` to fit a wide lockup. Check available designs in the
[brand gallery](https://duskmoon-dev.github.io/design/brands/).

## Source

Edit the [original SVG and YAML](https://github.com/duskmoon-dev/design/tree/main/icons)
and regenerate from the Web workspace. The [icon atlas](https://duskmoon-dev.github.io/design/icons/)
previews the catalog.

## License

The `duskmoon_icons` implementation is licensed under
[CC BY-NC-ND 4.0](./LICENSE).

[Duskmoon UI icons](https://github.com/duskmoon-dev/design/tree/main/icons/ui)
by Duskmoon design / OpenAI are separately licensed under
[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/).
When sharing the original UI artwork for noncommercial purposes, retain
the credit, notices and license link. The license does not permit sharing
adapted artwork.

Neither grant covers [brand drafts](https://github.com/duskmoon-dev/design/blob/main/icons/POLICY-DRAFT.md#product-identities),
product marks or trademarks.

Elixir implementation © 2022 Jonathan Gao.
