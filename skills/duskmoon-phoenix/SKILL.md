---
name: duskmoon-phoenix
description: Build or migrate Phoenix LiveView applications using duskmoon_phoenix, including native HEEx forms, pickers, tables, settings and hooks, and optional React Data Grid, Form, Chat, charts, and Elements integrations.
---

# Duskmoon Phoenix

Use `duskmoon_phoenix` for both Hex and npm, `:duskmoon_phoenix` for OTP configuration, and `DuskmoonPhoenix.*` for Elixir modules. Pin the same published Web version on both registries and for any Duskmoon packages the app imports. The migration guide maps the previous package, namespace, hook, asset, and configuration names. [Migration guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/phoenix/apps/duskmoon_phoenix/guides/migrating-to-duskmoon-web.md)

## Native setup

Use Elixir 1.18 or later, Phoenix 1.8 and LiveView 1.2 with the Web 2.7.1 release. Pin the Hex dependency in `mix.exs`. When the asset toolchain resolves npm packages, install the matching npm counterpart. Duskmoon Bundler can resolve the asset entry points from Hex. [Hex release](https://hex.pm/packages/duskmoon_phoenix/2.7.1) · [npm release](https://www.npmjs.com/package/duskmoon_phoenix/v/2.7.1)

```elixir
{:duskmoon_phoenix, "2.7.1"}
```

```sh
bun add --exact duskmoon_phoenix@2.7.1
```

Import `duskmoon_phoenix/css` in the app's stylesheet. If the app generates Tailwind CSS v4 utilities, import `duskmoon_phoenix/css` before `tailwindcss` and scan the Hex dependency's `lib` and `assets/js` directories alongside the app templates. [Tailwind setup](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/phoenix/apps/duskmoon_phoenix/guides/getting-started.md#combine-compiled-styles-with-tailwind-utilities)

Add `use DuskmoonPhoenix.Component` to the application view helpers. Register native hooks from `duskmoon_phoenix/hooks` in the existing LiveSocket. Include the relevant hook when using native menus, tabs, pickers, the theme switcher, or the split pane. Keep stable DOM IDs for hook mounts.

```heex
<.dm_form for={@form} phx-change="validate" phx-submit="save">
  <.dm_input field={@form[:title]} label="Title" required />
  <.dm_btn type="submit" name="action" value="save" variant="primary">Save</.dm_btn>
</.dm_form>
```

## Compose a LiveView

Use a native HEEx form for editable records. Choose a settings section with link and switch tiles for preferences and a native `dm_table` for a list whose rows come from the server. Keep a single binding per action. Preserve field names, errors and keyboard focus through patches. Let the browser manage popover and dialog visibility.

For original icons, `use DuskmoonPhoenix.Component` includes `dm_icon/1`. Render `<.dm_icon name="action.search" />` next to a visible label. Keep `dm_mdi` and `dm_bsi` for existing provider names. For an icons-only app, use `{:duskmoon_icons, "2.7.1"}` and import `Duskmoon.Icons` instead of the full component library. [Original icons](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/phoenix/apps/duskmoon_icons)

## Choose feature assets

- Use native HEEx for forms, pickers, settings, tables, search controls, and pagination. [Components and native hooks](references/components.md)
- Load a feature's entry point, CSS, and peer packages where it is used. [React, Elements, and CSS Art integrations](references/integrations.md)
- For a Tailwind v4 source build, use the same-version Core plugin and themes. Include application HEEx and the dependency's sources in the Tailwind scan. [Package setup and Bundler profiles](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/phoenix/apps/duskmoon_phoenix/guides/getting-started.md#build-styles-from-core-source)
