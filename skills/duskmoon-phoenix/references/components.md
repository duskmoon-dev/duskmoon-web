# Native components and hooks

Use `DuskmoonPhoenix.Component` for the `dm_*` functions in HEEx. Check the component documentation for the supported attributes, slots, renderer, and assets. [Renderer reference](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/phoenix/docs/component-audit.md)

| Need | Entry point | Contract |
| --- | --- | --- |
| Form and fields | `dm_form`, `dm_input`, `dm_checkbox`, `dm_select` | Bind `Phoenix.HTML.FormField` and keep names, labels, error text, and native validation. |
| Form actions | `dm_btn` | Use `type="submit"` for submission and keep `name`, `value`, and external `form` on the native button. Use `phx-value-*` for application-specific LiveView click data. |
| Date and time | `dm_date_picker`, `dm_time_picker`, `dm_datetime_picker` and their range variants | Register `DuskmoonDateTimePicker`. Bind the form field or pass explicit names for form submission. |
| Tables and paging | `dm_table`, `dm_pagination`, `dm_pagination_thin` | Render rows with HEEx. Page numbers start at 1. Use URL or LiveView events to page, with optional page-size and jump controls. |
| Grid query forms | `dm_grid_search`, `dm_grid_filters`, `dm_grid_filter_chips` | Pass string-keyed columns and a grid query. Submit and apply proposals in LiveView. |
| Settings | `dm_settings_list`, `dm_settings_section`, `dm_settings_tile`, `dm_settings_link_tile`, `dm_settings_switch_tile` | Group preferences under semantic headings. Use native links or switches and the trailing slot for custom values or controls. |
| Menu and dropdown | `dm_menu`, `dm_dropdown` | Use stable IDs and the native Popover API. Register `DuskmoonMenu` or `DuskmoonPopover` for the matching hook. Keep one business event per selection. |
| Tabs | `dm_tab` | Register `DuskmoonTabs`. Local tabs switch their panels immediately. When a tab uses `phx_click`, LiveView owns the active panel and Enter or Space activates the focused tab. |
| Dialog | `dm_modal` | Preserve browser-owned visibility, focus restoration and dismissal. Use the library's slots for content and actions. |
| Resizable layout | `dm_split_pane` | Register `DuskmoonSplitPane`. Keep IDs stable across LiveView patches. |
| Theme preference | `dm_theme_switcher` | Register `ThemeSwitcher`. Style the document through `data-theme` and Core tokens. |
| Icons | `dm_icon`, `dm_mdi`, `dm_bsi` | Use `dm_icon` with an original ID or role, `label` for a standalone accessible image and `direction="rtl"` for RTL navigation. npm also exposes legacy `duskmoon_phoenix/svg/mdi/*.svg` and `duskmoon_phoenix/svg/bsi/*.svg`. |
| Server-rendered Markdown | `dm_markdown_body` | Use the native server renderer for static Markdown. Use the explicit Elements route for the client Markdown wrapper when its features are required. |

```js
import { DuskmoonDateTimePicker, DuskmoonMenu, DuskmoonTabs } from "duskmoon_phoenix/hooks";

const hooks = { DuskmoonDateTimePicker, DuskmoonMenu, DuskmoonTabs };
```

Merge these hooks into the app's existing LiveSocket options. In a static document use `initMenu(element)` or `initTabs(element)` from the same entry and call `destroy()` on the returned controller when removing it. Use the root `duskmoon_phoenix` runtime if the app only needs delegated confirmation dialogs in server-rendered markup.

## Native pickers

The date, time, and local date-time range components are `dm_date_range_picker`, `dm_time_range_picker`, and `dm_datetime_range_picker`. Bind `start_field` and `end_field`, or supply `start_name` and `end_name` with a stable component ID. Apply commits the two endpoints together. Submit the values as calendar dates, clock times, or local date-times and validate them on the server. [Picker component reference](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/phoenix/apps/duskmoon_phoenix/lib/duskmoon_phoenix/component/data_entry/datetime_picker.ex)

## Grouped settings

Place tiles in `dm_settings_section` within `dm_settings_list`. A link tile accepts `href`, `navigate`, or `patch`. Bind a switch tile to a Phoenix form field or give it a name for native form submission. The switch submits its unchecked fallback value when cleared. A custom control can go in the static tile's `:trailing` slot, and `stacked` moves it below the title. The settings components use the native stylesheet. [Settings component reference](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/phoenix/apps/duskmoon_phoenix/lib/duskmoon_phoenix/component/data_display/settings.ex)

This immediate preference uses one switch event. Handle `toggle_email` in the LiveView and update the assigned value when the change succeeds. For deferred saving, bind the switch to a form field instead.

```heex
<.dm_settings_list>
  <.dm_settings_section title="Notifications">
    <.dm_settings_switch_tile
      title="Weekly summary"
      description="Email a report every Monday."
      checked={@email_updates}
      phx-click="toggle_email"
    />
    <.dm_settings_link_tile title="Recipients" href="/settings/recipients" />
  </.dm_settings_section>
</.dm_settings_list>
```

## Search and page a native table

Use these controls with a table or another application-owned result list. The example assumes `@query` is a string-keyed map with `keyword`, `filters`, `sorting`, `pageIndex`, and `pageSize`, and `@columns` contains queryable column metadata.

```heex
<.dm_grid_search id="order-search" query={@query} event="orders.query" />
<.dm_grid_filters id="order-filters" query={@query} columns={@columns} event="orders.query" />
<.dm_pagination
  id="order-pages"
  page_num={@query["pageIndex"] + 1}
  page_size={@query["pageSize"]}
  total={@count}
  show_size_changer
  page_size_options={[10, 25, 50]}
  show_page_jumper
  update_event="orders.page"
  page_size_event="orders.page_size"
/>
```

On `orders.query`, call `DuskmoonPhoenix.Component.DataEntry.GridFilters.apply_input(query, params, columns)` with the current query and columns from the socket assigns. Handle its `{:ok, query}` and `{:error, reason}` results. The filters include active chips by default. To render the chips separately, use `show_chips={false}` and `dm_grid_filter_chips` with the same query and event. The pager sends `"current"` on `orders.page` and `"page_size"` on `orders.page_size`. Convert the one-based page number to the grid query's zero-based `pageIndex`. [Phoenix grid guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/phoenix/apps/duskmoon_phoenix/guides/data-grid.md#native-search-and-filters)
