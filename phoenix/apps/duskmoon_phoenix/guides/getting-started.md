# Getting Started

Duskmoon Phoenix 2.6.1 uses Elixir 1.18 or later, Phoenix 1.8, and
Phoenix LiveView 1.2. Add the Hex dependency to your application.

```elixir
{:duskmoon_phoenix, "2.6.1"}
```

Install the npm counterpart with the same Web version when your asset
toolchain resolves packages from npm. Duskmoon Bundler can resolve these
entry points from the Hex dependency.

```sh
bun add --exact duskmoon_phoenix@2.6.1
```

For a standalone stylesheet, import the compiled Phoenix CSS. Import the
native hook exports when needed.

```css
@import "duskmoon_phoenix/css";
```

```js
import * as DuskmoonHooks from "duskmoon_phoenix/hooks";

const liveSocket = new LiveSocket("/live", Socket, {
  params: { _csrf_token: csrfToken },
  hooks: DuskmoonHooks,
});
```

Use the component module from your application view helpers.

```elixir
defp html_helpers do
  quote do
    use DuskmoonPhoenix.Component
  end
end
```

## Combine compiled styles with Tailwind utilities

If the application generates its own Tailwind CSS v4 utilities, import the
compiled Phoenix stylesheet first. Both stylesheets use the `utilities` layer.
With Phoenix first, the application's generated `lg:block` can override the
compiled `hidden` utility when the breakpoint matches. Scan the application's
templates and the Hex dependency's sources in the same Tailwind build so it
also generates the responsive utilities used by Phoenix components.

For `assets/css/app.css` in a Phoenix application with the default `deps/`
directory, include the application's templates and the dependency sources.
Keep any additional source paths your application already uses.

```css
@import "duskmoon_phoenix/css";
@import "tailwindcss";
@source "../../lib";
@source "../../deps/duskmoon_phoenix/lib";
@source "../../deps/duskmoon_phoenix/assets/js";
```

## Build styles from Core source

To build from Core source, use Tailwind CSS v4 and `@duskmoon-dev/core@2.6.1`.
Import the Core plugin and themes, and scan the application's
`lib/**/*.{ex,heex}` and the Hex dependency's component sources.

For a Duskmoon Bundler profile that builds Tailwind from source, include the
package templates and any optional bridge's JavaScript classes in `sources`.
For example, a React Chat route can use:

```elixir
tailwind: [
  css: "assets/css/app.css",
  sources: [
    %{base: "lib", pattern: "**/*.{ex,heex}"},
    %{base: "deps/duskmoon_phoenix/lib", pattern: "**/*.{ex,heex}"},
    %{base: "deps/duskmoon_phoenix/assets/js/react_chat", pattern: "**/*.js"}
  ]
]
```

```heex
<.dm_form for={@form} phx-change="validate" phx-submit="save">
  <.dm_input field={@form[:title]} label="Title" required />
  <.dm_btn type="submit" name="action" value="save" variant="primary">Save</.dm_btn>
</.dm_form>
```

## Optional feature assets

- For [React Form](react-forms.md) and [React Chat](react-chat.md), install React
  and React DOM 19 and `@duskmoon-dev/components@2.6.1`. Load
  `duskmoon_phoenix/react.css` and register the hook from
  `duskmoon_phoenix/react-form` or `duskmoon_phoenix/react-chat`. When compiling
  the bridge utilities, include the corresponding `react_form` or `react_chat`
  directory under `deps/duskmoon_phoenix/assets/js` in your Tailwind sources.
- For the [interactive Data Grid](data-grid.md), use the same React dependencies
  and stylesheet. Install `@duskmoon-dev/data-grid-core@2.6.1` and register
  `DuskmoonDataGrid` from `duskmoon_phoenix/react-data-grid`.
- For [React charts](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.6.1/docs/visualization-phoenix.md),
  keep the Core stylesheet and install `@duskmoon-dev/visualization@2.6.1` with
  React and React DOM 19. Register `DuskmoonReactVisualization` from
  `duskmoon_phoenix/react-visualization`.
- For a custom element, register its same-version leaf package and load
  `duskmoon_phoenix/elements.css` for shared theme inheritance. Register any
  required LiveView hook from `duskmoon_phoenix/elements`. The
  [migration guide](migrating-to-duskmoon-web.md) lists the leaf registrations
  and the hooks for retained integrations.
