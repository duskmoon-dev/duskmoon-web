defmodule DuskmoonPhoenix.Component.DataDisplay.DataGrid do
  @moduledoc """
  A data grid with a native LiveView event interface and an isolated React mount.
  Register the hook from `duskmoon_phoenix/react-data-grid`. Read the data grid
  guide for request matching, controlled state and custom cell renderers.
  """
  use Phoenix.Component

  attr(:id, :string, required: true)
  attr(:columns, :list, required: true)
  attr(:rows, :list, default: [])
  attr(:row_id, :string, default: "id")
  attr(:mode, :string, default: "client", values: ["client", "server"])
  attr(:query, :map, default: nil)
  attr(:view, :map, default: nil)
  attr(:selection, :map, default: nil)
  attr(:saved_view, :map, default: nil)
  attr(:default_query, :map, default: nil)
  attr(:default_view, :map, default: nil)
  attr(:density, :string, default: "default", values: ["compact", "default", "comfortable"])
  attr(:font_size, :integer, default: 14, values: [12, 13, 14])
  attr(:row_count, :integer, default: nil)
  attr(:has_next_page, :boolean, default: nil)
  attr(:show_total, :any, default: false, doc: "Show the total, or use `range` for 11–20 of 50")
  attr(:page_sizes, :list, default: nil)
  attr(:pagination, :boolean, default: true)
  attr(:scrollable, :boolean, default: false)
  attr(:label, :string, default: nil)
  attr(:search, :any, default: nil, doc: "Search options or false to omit search")
  attr(:toolbar_title, :string, default: nil)
  attr(:toolbar_actions, :list, default: nil)
  attr(:refreshable, :boolean, default: false)
  attr(:loading, :boolean, default: false)
  attr(:error, :string, default: nil)
  attr(:retry, :boolean, default: true)
  attr(:empty_message, :string, default: nil)
  attr(:empty_content, :string, default: nil, doc: "Key in the hook's stateRenderers registry")
  attr(:error_content, :string, default: nil, doc: "Key in the hook's stateRenderers registry")
  attr(:schema_version, :integer, default: 1)
  attr(:virtual, :any, default: false)
  attr(:selectable, :boolean, default: true)

  attr(:row_actions, :any,
    default: true,
    doc: "true for the default Open action, false to hide actions, or a list of action maps"
  )

  attr(:event, :string, default: "data_grid.event")
  attr(:target, :any, default: nil)
  attr(:rest, :global)

  def dm_data_grid(assigns) do
    default_view =
      Map.merge(
        %{density: assigns.density, fontSize: assigns.font_size},
        assigns.default_view || %{}
      )

    snapshot =
      %{
        columns: assigns.columns,
        rows: assigns.rows,
        rowId: assigns.row_id,
        mode: assigns.mode,
        query: assigns.query,
        view: assigns.view,
        selection: assigns.selection,
        defaultQuery: assigns.default_query,
        defaultView: default_view,
        savedView: assigns.saved_view,
        rowCount: assigns.row_count,
        hasNextPage: assigns.has_next_page,
        showTotal: assigns.show_total,
        pageSizes: assigns.page_sizes,
        pagination: assigns.pagination,
        scrollable: assigns.scrollable,
        label: assigns.label,
        search: assigns.search,
        toolbarTitle: assigns.toolbar_title,
        toolbarActions: assigns.toolbar_actions,
        refreshable: assigns.refreshable,
        loading: assigns.loading,
        error: assigns.error,
        retry: assigns.retry,
        emptyMessage: assigns.empty_message,
        emptyContent: assigns.empty_content,
        errorContent: assigns.error_content,
        selectable: assigns.selectable,
        rowActions: assigns.row_actions,
        virtual: assigns.virtual,
        schemaVersion: assigns.schema_version
      }
      |> Map.reject(fn {_, value} -> is_nil(value) end)
      |> JSON.encode!()

    grid_mount(assign(assigns, :snapshot, snapshot))
  end

  @doc "Render controlled column settings for a view without mounting a data grid."
  attr(:id, :string, required: true)
  attr(:columns, :list, required: true)
  attr(:view, :map, default: %{})
  attr(:default_view, :map, default: %{})
  attr(:schema_version, :integer, default: 1)
  attr(:event, :string, default: "data_grid.event")
  attr(:target, :any, default: nil)
  attr(:rest, :global)

  def dm_grid_column_settings(assigns) do
    snapshot =
      JSON.encode!(%{
        columnSettingsOnly: true,
        columns: assigns.columns,
        view: assigns.view || %{},
        defaultView: assigns.default_view || %{},
        schemaVersion: assigns.schema_version
      })

    grid_mount(assign(assigns, :snapshot, snapshot))
  end

  defp grid_mount(assigns) do
    ~H"""
    <div id={@id} phx-hook="DuskmoonDataGrid" data-initial={@snapshot} data-event={@event} data-target={@target} {@rest}>
      <div id={@id <> "-mount"} data-dm-grid-mount phx-update="ignore"></div>
    </div>
    """
  end

  @doc "Deliver a data window or controlled state in response to a grid event."
  def push_snapshot(
        socket,
        %{"id" => id, "instanceId" => instance, "requestId" => request},
        revision,
        props
      )
      when is_integer(revision) and revision >= 0 and is_map(props) do
    Phoenix.LiveView.push_event(socket, "data_grid.update", %{
      id: id,
      instanceId: instance,
      requestId: request,
      revision: revision,
      props: props
    })
  end

  @doc """
  Scroll the virtual grid to a stable row ID in its current result window.

  Pass the token from the query, sync, or retry event for the displayed result.
  Push the corresponding snapshot first when sending both in one reply.
  A stale token or a row outside the loaded virtual page leaves the viewport
  unchanged. Positioning a row does not request data or change query state.
  """
  def scroll_to_row(
        socket,
        %{"id" => id, "instanceId" => instance, "requestId" => request},
        row_id
      )
      when is_binary(id) and byte_size(id) > 0 and is_binary(instance) and
             byte_size(instance) > 0 and is_integer(request) and request > 0 and
             (is_integer(row_id) or (is_binary(row_id) and byte_size(row_id) > 0)) do
    Phoenix.LiveView.push_event(socket, "data_grid.scroll_to_row", %{
      id: id,
      instanceId: instance,
      requestId: request,
      rowId: to_string(row_id)
    })
  end
end
