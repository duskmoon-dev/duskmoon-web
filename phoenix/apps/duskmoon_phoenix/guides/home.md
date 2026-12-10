# Duskmoon Phoenix

Duskmoon UI component library for Phoenix LiveView applications.

Duskmoon Phoenix provides native HEEx components styled by `@duskmoon-dev/core`
and optional integrations with Duskmoon React and Elements.

## Architecture

The Hex package supplies native HEEx components and inline icons. The npm
package provides Core-based CSS, native hooks, and optional integration entry
points. React Form, Chat, Data Grid, and charts manage their client UI through
explicit LiveView bridges. Elements integrations register their leaf packages
by route.

## Quick install

Add `{:duskmoon_phoenix, "2.6.1"}` to Mix dependencies. When using npm assets,
run `bun add --exact duskmoon_phoenix@2.6.1`. Use `DuskmoonPhoenix.Component`
and import `duskmoon_phoenix/css`. For applications that generate Tailwind
utilities, follow the [Tailwind setup](getting-started.md#combine-compiled-styles-with-tailwind-utilities).

## Component Categories

| Category | Examples |
|----------|----------|
| [Action](`DuskmoonPhoenix.Component.Action.Button`) | Button, Dropdown, Link, Menu, Toggle |
| [Data Display](`DuskmoonPhoenix.Component.DataDisplay.Card`) | Card, Table, Markdown Body, Pagination, Settings, Timeline |
| [Data Entry](`DuskmoonPhoenix.Component.DataEntry.Input`) | Input, Select, Switch, Date and time pickers, Autocomplete |
| [Feedback](`DuskmoonPhoenix.Component.Feedback.Dialog`) | Dialog, Loading, Snackbar, Toast |
| [Navigation](`DuskmoonPhoenix.Component.Navigation.Appbar`) | Appbar, Breadcrumb, Tab, Stepper, PageHeader |
| [Layout](`DuskmoonPhoenix.Component.Layout.Divider`) | Divider, Drawer, BottomSheet, ThemeSwitcher |
| [Icon](`DuskmoonPhoenix.Component.Icon.Icons`) | Material Design Icons, Bootstrap Icons |
| [CSS Art](`DuskmoonPhoenix.ArtComponent.Snow`) | Snow, Eclipse, PlasmaBall |

## Guides

- [Migration to Duskmoon Web](migrating-to-duskmoon-web.md)

- [Getting Started](getting-started.md) — Installation, view helpers, CSS and JS setup
- [Migrating to v9](migrating-to-v9.md) — Upgrade guide from v6/v7/v8 (DaisyUI to @duskmoon-dev/core)
- [Theming](theming.md) — Sunshine/moonlight themes, CSS custom properties, custom colors
- [Hooks](hooks.md) — JavaScript hooks reference for LiveView integration
- [Data Grid](data-grid.md) — Native query controls and the interactive React grid

## Links

- [Hex Package](https://hex.pm/packages/duskmoon_phoenix/2.6.0)
- [npm Package](https://www.npmjs.com/package/duskmoon_phoenix/v/2.6.0)
- [GitHub](https://github.com/duskmoon-dev/duskmoon-web)
- [Storybook build and source for 2.6.0](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.6.0/phoenix/README.md)
