# Optional Phoenix integrations

## React Form and Chat

Install `@duskmoon-dev/components@2.7.1` with React and React DOM 19. Add `duskmoon_phoenix/react.css` to the route's styles and register the selected hook. Use the app's existing Tailwind source setup to generate utilities from `deps/duskmoon_phoenix/lib` and `deps/duskmoon_phoenix/assets/js/react_form` or `deps/duskmoon_phoenix/assets/js/react_chat` as appropriate. With Duskmoon Bundler, use the same directories in the build profile's `tailwind.sources`.

```js
import { DuskmoonReactForm } from "duskmoon_phoenix/react-form";
import { DuskmoonReactChat } from "duskmoon_phoenix/react-chat";

const hooks = { DuskmoonReactForm, DuskmoonReactChat };
```

- `dm_react_form` supports nested HEEx with `dm_react_field` or a JSON Schema form. React owns its fields and sends typed JSON. LiveView owns validation, persistence, and application access checks. [Form guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/phoenix/apps/duskmoon_phoenix/guides/react-forms.md)
- `dm_react_chat` uses an ignored React mount. Send transcript updates through the bridge events. LiveView owns the authoritative conversation and request admission. The optional rich composer from `@duskmoon-dev/components/chat/rich` requires `lexical`, `@lexical/history`, and `@lexical/plain-text` at 0.53.0. For optional scroll resume, register a custom hook built with `createDuskmoonReactChat({ resumeFollowOnScroll: true })` and pass its name in `hook`. [Chat guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/phoenix/apps/duskmoon_phoenix/guides/react-chat.md)

## Interactive Data Grid

Use `dm_data_grid` for virtual rows, quick and advanced search, column settings, and selection. Install `@duskmoon-dev/components@2.7.1`, `@duskmoon-dev/data-grid-core@2.7.1`, `react@19`, and `react-dom@19` alongside `duskmoon_phoenix@2.7.1`. Load `duskmoon_phoenix/css` and `duskmoon_phoenix/react.css`. Merge the hook into the existing LiveSocket hooks.

```js
import { DuskmoonDataGrid } from "duskmoon_phoenix/react-data-grid";

const hooks = { DuskmoonDataGrid };
```

```heex
<.dm_data_grid
  id="orders"
  columns={@columns}
  rows={@rows}
  mode="server"
  query={@query}
  row_count={@count}
  refreshable
  show_total="range"
  virtual={%{height: 360, overscan: 5}}
/>
```

Each column has a stable `id`, a row `field`, a `label`, and a `valueType`. Enable quick search and typed conditions per column with `searchable` and `filter`. The gear opens the settings panel for pinning, visibility, order, width, density, font size, and multi-column sorting. The pager groups page navigation, page size, and jump controls.

- In Advanced search, set a timestamp column's `filter.presentation` to `"date-time-picker"` to edit values in UTC and submit zoned ISO 8601 strings. For boolean or enum equality, set `filter.presentation` to `"radio"`, allow `"eq"` in `filter.operators`, and provide `filter.options` for enums.
- In server mode, handle `sync`, `query`, `retry`, and `refresh` from `data_grid.event`. Validate fields and operators on the server, add a stable final sort by row ID, and fetch the requested zero-based page. Call `push_snapshot(socket, token, 0, %{query: query, rows: rows, rowCount: count, loading: false})` on `DuskmoonPhoenix.Component.DataDisplay.DataGrid`. Return `hasNextPage` when the total is unknown. Increase the revision when sending more than one update for a request.
- Set `loading` to show skeletons for an empty page or a progress indicator with cached rows. Use `toolbar_actions` for named LiveView actions in the query toolbar. Set `toolbar_title` to replace the query controls with a title. Use `empty_content` and `error_content` to select a renderer from the hook's `stateRenderers` registry.
- Use stable row IDs for selection and actions across pages. Override `row_actions` with maps containing `name`, `label`, and `description`, or pass `false` to hide the Actions column. Resolve and authorize the row by `value.rowId` and `value.action` when handling a `row` event. To use custom icons or cell renderers, register a hook built with `createDuskmoonDataGrid({ actionIcons, renderers })` as `DuskmoonDataGrid`.
- Use `dm_grid_column_settings` with the same hook for an application-owned result view. Acknowledge `sync` and controlled `view` changes through `push_snapshot/4`. Native search and filter forms can run independently. [Native controls](components.md#search-and-page-a-native-table)

The Phoenix grid guide includes the full request contract and Storybook routes. [LiveView grid guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/phoenix/apps/duskmoon_phoenix/guides/data-grid.md)

## React charts

Install `@duskmoon-dev/visualization@2.7.1`, React 19, and React DOM 19. Load `duskmoon_phoenix/css` for Core theme tokens. Register `DuskmoonReactVisualization` from `duskmoon_phoenix/react-visualization` in LiveSocket. Import `DuskmoonPhoenix.Component.DataDisplay.ReactVisualization` in the HEEx module and pass a chart map to `dm_react_visualization`. Increase the revision for each new snapshot and validate the chart ID and revision when handling selection or brush events. [LiveView chart guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/docs/visualization-phoenix.md)

## Retained Elements and CSS Art

Select the entry for the element you render. For example, `dm_markdown_input` uses `@duskmoon-dev/el-markdown-input/register`, and `dm_code_engine` uses `@duskmoon-dev/el-code-engine/register`. Add the optional Elements theme stylesheet after the native stylesheet. [Renderer reference](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/phoenix/docs/component-audit.md#explicit-elements-integrations)

```js
import "@duskmoon-dev/el-markdown-input/register";
import { FormElementHook, WebComponentHook } from "duskmoon_phoenix/elements";
```

For `dm_markdown_input` use `theme="auto"` to follow the inherited color scheme in Write and Preview. Keep the editor ID stable through patches and switch themes without replacing the field.

Register the bridges the markup actually uses and load `duskmoon_phoenix/elements.css` for shared theme inheritance. For decorative `dm_art_*` wrappers, use `DuskmoonPhoenix.ArtComponent` and register the matching art leaf. When importing `duskmoon_phoenix/art.css` for CSS Art classes, install `@duskmoon-dev/css-art@2.7.1` for the styles it imports.
