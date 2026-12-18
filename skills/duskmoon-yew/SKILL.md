---
name: duskmoon-yew
description: Use the released yew-duskmoon crate in Yew and Trunk apps, including matching Core CSS, virtual Data Grid and query controls, grouped settings, date and time pickers, and editor Worker assets.
---

# Duskmoon Yew

Use `yew-duskmoon` with Yew 0.23. Match the Core CSS package to the version of the crate. [Crate release](https://crates.io/crates/yew-duskmoon/2.7.1)

```toml
[dependencies]
yew = { version = "0.23", features = ["csr"] }
yew-duskmoon = "=2.7.1"
```

Install `@duskmoon-dev/core@2.7.1` for the app's CSS build. With Tailwind v4, import Tailwind and Core and include Rust markup in the Tailwind scan. Set `data-theme` on the HTML root. Use Sunshine with Moonlight or Forest with Ocean. The following example assumes a stylesheet next to the app's `src/` directory.

```css
@import "tailwindcss" source(none);
@import "@duskmoon-dev/core";
@source "./src";
```

```rust
use yew::prelude::*;
use yew_duskmoon::{Button, ButtonAppearance, Card, Color, NativeButtonType};

#[function_component(App)]
fn app() -> Html {
    html! {
        <Card title={html! { "Find an order" }}>
            <form method="get" action="/orders">
                <label for="order-query">{"Order number"}</label>
                <input class="input" id="order-query" name="q" type="search" />
                <Button native_type={NativeButtonType::Submit}
                    appearance={Some(ButtonAppearance::Filled)} color={Some(Color::Primary)}>
                    { "Search" }
                </Button>
            </form>
        </Card>
    }
}
```

`native_type` selects the HTML submit behavior. `ButtonType` controls presentation. Check Cargo features if the app disables the default component set. Keep dialog focus and popover state with their native elements.

## Original icons

`yew_duskmoon::icons` re-exports `duskmoon-icons`. Import `yew_duskmoon::icons::{generated::ui, icon}` and place `{icon(&ui::search::ICON, 18)}` before the visible Search text for a decorative glyph. Use `render_icon` and `IconOptions.label` for a meaningful standalone image. For an app that needs only icons, depend directly on `duskmoon-icons = "=2.7.1"` and use the `duskmoon_icons` import path. [Icon API and artwork notices](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/yew/packages/icons)

## Data Grid

Use `Table` when your application renders its own rows. Use `DataGrid` for local or server-driven results with typed filtering, column settings, and pagination. The crate includes its browser module, which Trunk serves with the wasm-bindgen snippets. Load the matching Core CSS and keep the generated snippets in the deployed output.

Add `serde_json = "1"` to use the example's row values.

```rust
use std::rc::Rc;
use serde_json::json;
use yew::prelude::*;
use yew_duskmoon::{
    DataGrid, GridColumn, GridFilterSpec, GridOperator, GridRow, GridSearchMode, GridValueType,
};

#[function_component(Orders)]
fn orders() -> Html {
    let mut customer = GridColumn::new("customer", "Customer", GridValueType::Text);
    customer.searchable = true;
    customer.filter = Some(GridFilterSpec {
        operators: vec![GridOperator::Contains],
        ..GridFilterSpec::default()
    });
    let columns = Rc::new(vec![customer]);
    let rows = Rc::new(vec![GridRow {
        id: "order-12".into(),
        values: [("customer".into(), json!("Ada"))].into(),
    }]);

    html! {
        <DataGrid grid_id="orders" {columns} {rows}
            search_mode={GridSearchMode::Debounced(250)}
            virtual_height={Some(320)} />
    }
}
```

- Quick search supports submit, immediate, and debounced modes. Advanced search applies keywords and typed conditions together. Grid settings groups column pinning, visibility, order and sizing with density, font size, and multi-column sorting. The pager groups page numbers, page size, and jump controls.
- For remote rows, set `server={true}`, handle `on_request` with `(GridQuery, GridRequest)`, and provide a `GridPage` in `result` with the same request token, a revision, and either `row_count` or `has_next_page`. Validate allowed fields and operators and add a stable final sort by row ID before paging. `page_index` starts at zero.
- Set `loading` for skeleton rows on an empty page or a progress indicator over cached results. Use `empty_content` and `error_content` for state-specific controls. The server-mode footer can reissue the last request. Supply `on_refresh` to override the footer action or add it to a local grid.
- Use `toolbar_actions` with `GridToolbarAction` callbacks for actions in the query toolbar. Use `disabled` on each action when its preconditions are unmet. Set `toolbar_title` to replace that toolbar with a title.
- Give each `GridRowAction` a name, label, description, and `GridRowActionIcon`. Pass the actions in `row_actions` and handle `(row_id, action_name)` through `on_row_action`. Use `on_selection` for application-owned edit and delete actions across pages. Those operations should address stable IDs.
- Persist `GridViewSnapshot` from `on_view` and restore it with `saved_view`. Use `locate_row` to position an already loaded row in the virtual viewport. Use `pagination={false}` to virtualize all local results. [Crate Data Grid guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/yew/packages/duskmoon/README.md#datagrid)

## Grouped settings

Place `SettingsSection` in a `SettingsList` and use `SettingsLinkTile` for navigation or `SettingsSwitchTile` for a binary preference. Bind the switch with `checked` and `onchange` for application-owned settings, or provide `name` and `value` for native form submission. Use `SettingsTile` with `trailing` for a custom control, and `stacked` when the control needs its own line. [Settings props](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/yew/packages/duskmoon/src/components/settings.rs)

## Date and time pickers

Use `DateOnlyPicker`, `TimePicker`, or `DateTimePicker` for a single value. Use `DateRangePicker`, `TimeRangePicker`, or `DateTimeRangePicker` for a pair. Load the matching Core stylesheet and register its browser controller before Yew starts.

```js
import { mountDateTimePicker } from "@duskmoon-dev/core/date-time-picker";

globalThis.DuskmoonDateTimePicker = { mountDateTimePicker };
```

If using Trunk without a JavaScript bundler, add a `data-trunk rel="copy-file"` link for `node_modules/@duskmoon-dev/core/dist/date-time-picker.js` relative to the HTML entry. Import `./date-time-picker.js` in a module script before the Trunk Rust entry.

Use `DateTimePickerInput.name` to submit the committed value with the form. Give range endpoints separate names. Presets fill a draft and Apply commits both values. Date-time values are local wall-clock strings. Choose a zone in the application when converting them to instants. [Crate picker guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/yew/packages/duskmoon/README.md#date-and-time-pickers)

## Rust editor assets

The Rust `code-engine` crate uses a Tree-sitter Worker. Export its bundled syntax assets before Trunk copies the static directory. Serve JavaScript and Wasm with their normal MIME types. The default Worker asset URL is `tree-sitter/` relative to `document.baseURI`, so retain that layout on deployment subpaths or configure `SyntaxService`. Use `duskmoon-code-engine` for the npm editor and web component.

The versioned Yew and Code Engine docs include consumer examples and supported features. [Yew documentation](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/yew) · [Rust syntax asset guide](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/yew/packages/code-engine)
