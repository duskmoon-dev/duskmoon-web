---
name: duskmoon-phoenix
description: Build or migrate Phoenix LiveView applications using duskmoon_phoenix, including native HEEx forms, pickers, tables and hooks, and optional React Data Grid, Form, Chat, charts, and Elements integrations.
---

# Duskmoon Phoenix

Use `duskmoon_phoenix` for both Hex and npm, `:duskmoon_phoenix` for OTP configuration, and `DuskmoonPhoenix.*` for Elixir modules. Pin the same published Web version on both registries and for any Duskmoon packages the app imports. The migration guide maps the previous package, namespace, hook, asset, and configuration names. [Migration guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.5.1/phoenix/apps/duskmoon_phoenix/guides/migrating-to-duskmoon-web.md)

## Native setup

Use Elixir 1.18 or later, Phoenix 1.8 and LiveView 1.2 with the Web 2.5.1 release. Pin both the Hex dependency in `mix.exs` and its npm counterpart.

```elixir
{:duskmoon_phoenix, "2.5.1"}
```

```sh
bun add duskmoon_phoenix@2.5.1
```

Add `@import "duskmoon_phoenix/css";` to the app's stylesheet. Add `use DuskmoonPhoenix.Component` to the application view helpers. Register native hooks from `duskmoon_phoenix/hooks` in the existing LiveSocket. Include the relevant hook when using native menus, tabs, pickers, the theme switcher, or the split pane. Keep stable DOM IDs for hook mounts.

```heex
<.dm_form for={@form} phx-change="validate" phx-submit="save">
  <.dm_input field={@form[:title]} label="Title" required />
  <.dm_btn type="submit" name="action" value="save" variant="primary">Save</.dm_btn>
</.dm_form>
```

Native HEEx and Core CSS are the default. Use native form ownership and submitter attributes, browser popover/dialog state, and one LiveView binding per action. Keep labels, error associations, and keyboard focus connected to the real interactive control.

## Choose feature assets

- Use native HEEx for forms, pickers, tables, search controls, and pagination. [Components and native hooks](references/components.md)
- Load a feature's entry point, CSS, and peer packages where it is used. [React, Elements, and CSS Art integrations](references/integrations.md)
- For a Tailwind v4 source build, use the same-version Core plugin and themes. Include application HEEx and the dependency's sources in the Tailwind scan. [Package setup and Bundler profiles](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.5.1/phoenix/apps/duskmoon_phoenix/guides/getting-started.md)
