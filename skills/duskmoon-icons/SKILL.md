---
name: duskmoon-icons
description: Choose and render original Duskmoon icons with @duskmoon-dev/icons, React DmIcon, Phoenix dm_icon or Yew. Use for static SVG imports, runtime roles, variants, RTL, accessible names and artwork attribution.
---

# Duskmoon icons

Use the [icon atlas](https://duskmoon-dev.github.io/design/icons/) to choose a glyph and the installed package to confirm its ID and variants. The examples target [Web 2.7.1](https://github.com/duskmoon-dev/duskmoon-web/releases/tag/v2.7.1). Keep Web dependencies on the same release.

## Choose the meaning

- For a fixed glyph, import its definition. Load the full registry only for names or roles that must resolve at runtime.
- A control describes the next action. Offer `action.enable` for a disabled record and `action.disable` for an enabled one. Keep labels localized. Use the actual button's `disabled` state when a user cannot perform an action.
- Use a role such as `navigation.back` for reading-direction navigation. Supply the direction and honor the resolver's mirror flag. A physical left arrow should still point left in RTL.
- Hide an icon accompanying visible text. Name an icon-only button on the button itself. Give a meaningful standalone image a localized `label`. Pair a selected variant with an actual checked, selected or pressed state.

## TypeScript and HTML

Install `@duskmoon-dev/icons@2.7.1`. The root supplies renderers and types. A leaf exports the original definition. `iconSvg` returns an SVG string and throws for an unsupported explicit variant.

```ts
import { iconSvg } from "@duskmoon-dev/icons";
import search from "@duskmoon-dev/icons/ui/search";

const searchGlyph = iconSvg(search, { size: 18 });
```

Place the decorative glyph next to the **Search** label. Use only trusted definitions. For a dynamic lookup, handle a missing result before rendering. Keep an accessible text fallback when the glyph is unavailable.

```ts
import { iconSvg } from "@duskmoon-dev/icons";
import { resolveIcon } from "@duskmoon-dev/icons/registry";

export function navigationGlyph(name: string, direction: "ltr" | "rtl") {
  const match = resolveIcon(name);
  if (!match) return "";
  return iconSvg(match.icon, { variant: match.variant, mirror: match.mirror, direction });
}
```

## React

Install `@duskmoon-dev/components@2.7.1` with React and React DOM 19, matching Core and the icons package. Load `@duskmoon-dev/components/styles.css` once. `DmIcon` builds native SVG nodes. Pass a definition to `icon` and a React node to a button's `leftIcon`.

```tsx
import { Button } from "@duskmoon-dev/components/button";
import { DmIcon } from "@duskmoon-dev/components/icon";
import search from "@duskmoon-dev/icons/ui/search";

export function SearchButton() {
  return (
    <Button type="submit" color="primary" leftIcon={<DmIcon icon={search} decorative />}>
      Search
    </Button>
  );
}
```

For runtime roles import `DmIconByName` from `@duskmoon-dev/components/icon/registry`. For example, `<DmIconByName name="navigation.back" direction="rtl" decorative />` mirrors in an RTL Back button. Unknown names or variants display a help-circle fallback.

## Phoenix and LiveView

For icons alone add `{:duskmoon_icons, "2.7.1"}` to Mix dependencies and `import Duskmoon.Icons, only: [dm_icon: 1]` in the component module. An application using `use DuskmoonPhoenix.Component` already imports its own `dm_icon/1`. Keep one import per scope.

```heex
<button type="button" phx-click="enable">
  <.dm_icon name="action.enable" variant="solid" /> Enable
</button>
```

Use `Duskmoon.Icons.resolve/2` for validation. Missing definitions or variants render a placeholder through `dm_icon/1`. For a standalone graphic, pass `label` on `dm_icon`. Use `direction="rtl"` for RTL navigation.

## Rust and Yew

Add `duskmoon-icons = "=2.7.1"` to Cargo dependencies for the standalone crate. In an app using `yew-duskmoon` the same API is available under `yew_duskmoon::icons`. Pick one import path.

```rust
use duskmoon_icons::{generated::ui, icon, icon_by_name, IconOptions};
use yew::prelude::*;

fn search_button() -> Html {
    html! { <button type="submit">{icon(&ui::search::ICON, 18)}{"Search"}</button> }
}

fn back_glyph(rtl: bool) -> Html {
    icon_by_name("navigation.back", IconOptions { rtl, ..Default::default() })
}
```

`icon` is decorative. Use `render_icon` with `IconOptions.label` for an accessible image and handle its error for unsupported variants. `icon_by_name` pulls in the registry and uses a placeholder on a miss.

## Preserve the shipped notices

The implementations of [@duskmoon-dev/icons](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/packages/engines/icons), [duskmoon_icons](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/phoenix/apps/duskmoon_icons) and [duskmoon-icons](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/yew/packages/icons) carry **CC BY-NC-ND 4.0**. The other component packages retain their own licenses.

The [original UI artwork](https://github.com/duskmoon-dev/design/tree/main/icons/ui) has a separate grant under [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/). Retain the credit **Duskmoon design / OpenAI**, notices, source and license link when sharing the original artwork for noncommercial use. The grant excludes sharing adapted artwork. Neither grant covers brand drafts, product marks or trademarks. Check separate permission for uses outside those grants.
