# Data grid

Import `DuskmoonPhoenix.Component.DataDisplay.DataGrid` and register DuskmoonDataGrid from `duskmoon_phoenix/react-data-grid` in the LiveSocket hooks for pages that use the grid. The browser entry requires `@duskmoon-dev/components`, `@duskmoon-dev/data-grid-core`, React and React DOM. Load `@duskmoon-dev/components/styles.css` for the grid and its filter controls. Native Table, the standalone HEEx search/filter forms and Pagination can run independently.

```heex
<.dm_data_grid id="orders" columns={@columns} rows={@rows} mode="server"
  row_id="order_id" query={@query} row_count={@count} show_total
  virtual={%{height: 360, overscan: 5}} density="compact" font_size={13} />
```

Set column field, label and stable ID independently. Configure searchable, filter and sort metadata using the v1 protocol. To render a badge or button in a cell, pass a renderer ID on the column and provide a client function under the same key in `createDuskmoonDataGrid({renderers})`.

`row_actions={true}` shows the default **Open** action. Pass `false` or an empty list to hide the Actions column. To customize the actions, pass a list of maps with a stable `name`, accessible `label`, and tooltip `description`. An optional `icon` string identifies a React node in the local hook registry.

```heex
<.dm_data_grid id="orders" columns={@columns} rows={@rows}
  row_actions={[%{name: "receipt", label: "Receipt",
    description: "View the receipt for this order.", icon: "receipt"}]} />
```

```js
import { createElement } from "react";
import { createDuskmoonDataGrid } from "duskmoon_phoenix/react-data-grid";
import { ReceiptIcon } from "./icons.js";

const hooks = {
  DuskmoonDataGrid: createDuskmoonDataGrid({
    actionIcons: { receipt: createElement(ReceiptIcon) },
  }),
};
```

The grid uses its default icon when the key is omitted or unregistered.

Set `toolbar_title="Orders"` for a title-only toolbar, or pass `toolbar_actions` to the query toolbar. Each action accepts the same name, label, description and icon as a row action. Set `requiresSelection: true`, `danger: true` or `primary: true` on individual actions. Clicking a toolbar action sends a `toolbar` event with `%{"action" => name}` as its value.

Set `loading` with an empty page to show skeleton rows. With cached rows, the grid keeps pagination available, disables selection and row actions, and displays a progress line under the toolbar. Set `refreshable` to display the footer refresh button. Handle its `refresh` event like a query request and finish with a matching snapshot containing `loading: false`. Use `show_total="range"` for a footer such as `11–20 of 50`.

Use `empty_message` and `error` for state text. Set `empty_content` or `error_content` to a key in the hook’s `stateRenderers` registry to add links, buttons, or error details. State renderers receive a callback that sends the same named toolbar event. Set `retry={false}` to omit the built-in retry button when supplying your own error control.

```js
createDuskmoonDataGrid({
  stateRenderers: {
    "add-order": (sendAction) => createElement("button", {
      type: "button", className: "btn btn-sm btn-primary", onClick: () => sendAction("add"),
    }, "Add Order"),
  },
});
```

The quick search updates as you type. In **Advanced search**, edit the keywords and listed column conditions, then choose **Search** to apply them together in one query. **Cancel** discards the draft.

For a timestamp column, set `filter: %{operators: ~w(gte lt range isNull), presentation: "date-time-picker"}`. The picker displays UTC and submits zoned ISO 8601 strings. **Is empty** submits an `isNull` rule without a value. For numeric comparisons, list the allowed operators from `gt`, `gte`, `lt` and `lte`. The LiveView query event carries each operator with its numeric or timestamp value.

For boolean or enum equality, set `filter: %{operators: ["eq"], presentation: "radio"}`. Populate `options` for enums. Clearing a selection removes that criterion from the next submitted query.

Set `show_total={true}` for a compact range such as `1–20/398`, or `show_total="range"` for `1–20 of 398`. Both use the filtered `row_count`, with `?` for an unknown total. For standalone `dm_pagination` and `dm_pagination_thin`, use `show_size_changer` with `page_size_options={[10, 25, 50]}` to keep those sizes available after a page-size change.

Open **Grid settings** using the gear in the toolbar to change density, font size, and multi-column sorting. In the same dialog you can show, hide, reorder, resize, or pin columns. Changes apply as you make them. Choose **Done** to return to the table.

The hook emits `data_grid.event` to the LiveView or supplied target. Both client and server mounts send a `sync` event, which gives the LiveView a token for its first update. Query events carry the proposed query in `value`. Retry sends the last requested query. Initial sync sends the configured query, or `nil` when none was supplied.

Validate the proposed query before fetching records. On rejection, send the last valid query with an error and `loading: false`. This restores the controlled query and shows the error. For a valid server query, apply the supported filters and allowed sort fields to the full result set, add a stable ID tie breaker, and fetch the requested zero-based page. Echo the browser instance and request IDs using the helper. Further gestures compose against the latest proposal while the grid renders the last confirmed query, view, and selection.

```elixir
def handle_event("data_grid.event", %{"type" => type} = token, socket)
    when type in ["query", "sync", "retry", "refresh"] do
  proposed = token["value"] || socket.assigns.query

  case Orders.validate_query(proposed) do
    {:ok, query} ->
      {rows, count} = Orders.page(query)
      props = %{query: query, rows: rows, rowCount: count, loading: false, error: nil}
      {:noreply, push_snapshot(assign(socket, :query, query), token, 0, props)}

    {:error, message} ->
      props = %{query: socket.assigns.query, loading: false, error: message}
      {:noreply, push_snapshot(socket, token, 0, props)}
  end
end
```

One response with revision 0 is sufficient for each request. Use increasing revisions for subsequent updates to that request. For unknown totals send `hasNextPage`. When replacing a known total with an unknown total in a later revision of the same request, send `rowCount: nil`. Retry reissues the last request. Reconnect discards pending drafts and synchronizes the last confirmed controlled query. The hook checks the instance, request, and revision before applying data.

View and selection have their own request sequences. To control either slice, supply its HEEx attribute and use its event token with `push_snapshot` to acknowledge the accepted value. For example, acknowledge a `view` event with `%{view: accepted_view}`. The response applies while a query request is pending, and a query started before the view change cannot overwrite it. A `sync` response may provide initial state for both slices.

For local preferences, omit the controlled view and store the versioned envelope in the view event’s `snapshot` field. Restore it with the `saved_view` HEEx attribute on mount or send `%{savedView: snapshot}` over the query or view snapshot channel. The grid reconciles existing columns by ID and respects their locks. Restoration applies to controlled and local views without echoing a view event. A rejected envelope leaves the current view in place and emits a bubbling `data-grid-invalid-view` event with a message.

For a `row` event, `value.rowId` is the stable record ID and `value.action` is the configured action name. Use the ID and current grid request token to resolve the loaded record on the server.

In the Orders demo, **Add** creates an order. Select one or more orders to enable **Edit** and **Delete** in the header. The selection can span pages. When editing several orders, enter only the fields to change. Deleting requires confirmation. Each row also has its own open, edit, and delete actions. Changes are stored in memory for that LiveView. Reloading starts with the demo records.

Scroll and layout measurements stay in the browser. LiveView owns the hook element. React owns its ignored mount child.

The Storybook example at `/storybook/data_display/data_grid` filters, sorts and pages a complete order book. To exercise a changing total, select all rows on the second page, open **Demo controls**, and choose **Use first 12 orders**. The grid requests page one once. Choose **Use all 125 orders** and return to page two to see the retained selection. The button uses the current record count if you added or deleted orders. Alternating request delays and the failure button exercise stale replies and retries. Open `/components/data-display/data-grid` to try disconnecting and reconnecting a top-level LiveView with its active grid mounted. The embedded Storybook example has a child LiveView lifecycle and starts a new grid when its parent replaces it.

## Position a loaded row

Use `scroll_to_row/3` with the current grid's query, sync, or retry token and
a stable record ID. The hook positions that row in the virtual viewport. When
a LiveView sends the result and the command together, push the snapshot first.

```elixir
socket
|> push_snapshot(token, revision, %{query: query, rows: rows, loading: false})
|> scroll_to_row(token, "order-40")
```

The command uses the currently loaded page after filtering and sorting. A row
outside that page, a stale instance or request, or a command during loading
leaves the viewport unchanged. The virtual grid stays on its current query and
page. In the order book example, select page 2, open **Demo controls**, and use **Go to row** with ID 40.

## Native search and filters

Import `DuskmoonPhoenix.Component.DataEntry.GridFilters`. The controls also work with a plain list. Pass string-keyed v1 column metadata and a complete query.

```heex
<.dm_grid_search id="search-orders" query={@query} event="apply_query" />
<.dm_grid_filters id="filter-orders" query={@query} columns={@columns} event="apply_query" />
```

By default the filter form includes its active chips. To put those controls elsewhere in the layout, pass `show_chips={false}` to `dm_grid_filters` and render them separately.

```heex
<.dm_grid_filter_chips id="order-conditions" query={@query} event="apply_query" />
```

In the handler, call `apply_input(socket.assigns.query, params, socket.assigns.columns)`. Apply the returned query once. Invalid rules return an error tuple. The helper trims submitted keywords and resets the page when a query changes. An unchanged submission keeps the current page. Timestamp input uses ISO 8601 with a zone and up to three fractional digits.


## Standalone column settings

Use the same registered hook to configure a list, card or plain table. The settings panel takes column metadata and a view. The host renders its content and owns the confirmed view.

```heex
<.dm_grid_column_settings id="summary-columns" columns={@columns}
  view={@view} default_view={@defaults} event="summary.columns" />
```

On mount and reconnect, acknowledge the `sync` token with `push_snapshot(socket, token, 0, %{view: socket.assigns.view})`. Each edit sends a `view` event. Validate the proposal in `token["value"]`, assign the accepted value and acknowledge that event with the same helper. To decline an edit, return the current view. The panel supports column search, visible columns, keyboard reordering, width, pinning and reset. The `/storybook/data_display/grid_column_settings` example applies those preferences to an order summary.
