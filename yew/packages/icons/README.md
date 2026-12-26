# duskmoon-icons

Render Duskmoon UI and brand icons as native Yew SVG nodes. The crate depends on
Yew and `log`. You can use it independently of the Duskmoon component library.
Applications already using `yew-duskmoon` can keep importing `yew_duskmoon::icons`,
which re-exports this crate.

For a fixed icon, import its definition directly. The `icon` helper takes a size
in pixels and renders a decorative SVG. Give the enclosing button an accessible
name. For a standalone image, use `render_icon` with a localized label.

```rust
use duskmoon_icons::{generated::ui, icon, render_icon, IconOptions};

let decorative = icon(&ui::enable::ICON, 16);
let labelled = render_icon(
    &ui::disable::ICON,
    IconOptions {
        variant: Some("solid"),
        label: Some("Disable"),
        ..Default::default()
    },
)
.expect("the disable icon has a solid variant");
```

`render_icon` returns an error for an unsupported variant. For runtime names,
`icon_by_name` accepts canonical IDs like `ui:enable`, semantic roles like
`action.disable`, and explicit aliases. Unknown names and unsupported variants
use the help-circle placeholder. Calling this helper includes the full registry.

## Brand marks

For a static import use `generated::brand::gsmlg_dev::ICON`. The equivalent
runtime name is `brand:gsmlg-dev`. Marks default to `mark`. Use
`IconOptions.variant` to select `small` for compact layouts, `mono` for
inherited color or `reversed` for white on dark backgrounds. Lettering and
combinations, when available, have separate definitions such as
`generated::brand::agent_note_wordmark::ICON` and
`generated::brand::agent_note_lockup::ICON`. Set `width` and `height` for
wide lockups. Browse the [brand gallery](https://duskmoon-dev.github.io/design/brands/)
to compare the designs.

## Source

The [original SVGs and metadata](https://github.com/duskmoon-dev/design/tree/main/icons)
are pinned by the Web repository's `icons.lock.json`. Run `bun run generate:icons`
from the Web repository as described in the
[generator guide](https://github.com/duskmoon-dev/duskmoon-web/blob/main/docs/original-icons-migration.md).
The checked-in Rust catalog is sufficient to build this crate.

## License

The `duskmoon-icons` implementation is licensed under
[CC BY-NC-ND 4.0](./LICENSE).

[Duskmoon UI icons](https://github.com/duskmoon-dev/design/tree/main/icons/ui)
by Duskmoon design / OpenAI are separately licensed under
[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/).
When sharing the original UI artwork for noncommercial purposes, retain
the credit, notices and license link. The license does not permit sharing
adapted artwork.

Neither grant covers [brand drafts](https://github.com/duskmoon-dev/design/blob/main/icons/POLICY-DRAFT.md#product-identities),
product marks or trademarks.
