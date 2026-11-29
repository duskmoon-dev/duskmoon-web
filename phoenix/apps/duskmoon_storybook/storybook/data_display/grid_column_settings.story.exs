defmodule Storybook.DataDisplay.GridColumnSettings do
  use PhoenixStorybook.Story, :example
  import DuskmoonPhoenix.Component.DataDisplay.DataGrid

  def doc, do: "Use standalone column preferences to configure the fields of an order summary."

  @fields [
    %{id: "customer", field: "customer", label: "Customer", valueType: "text"},
    %{id: "amount", field: "amount", label: "Amount", valueType: "number"},
    %{id: "paid", field: "paid", label: "Paid", valueType: "boolean"}
  ]
  @columns Enum.map(@fields, &Map.merge(&1, %{minWidth: 40, maxWidth: 1600}))
  @ids Enum.sort(Enum.map(@columns, & &1.id))
  @labels Map.new(@fields, &{&1.id, &1.label})
  @defaults %{
    "density" => "default",
    "fontSize" => 14,
    "columns" =>
      Enum.map(@columns, &%{"id" => &1.id, "hidden" => false, "width" => 160, "pin" => nil})
  }

  @impl true
  def mount(_, _, socket) do
    {:ok,
     assign(socket,
       columns: @columns,
       view: @defaults,
       labels: @labels,
       values: %{"customer" => "Lin", "amount" => "48.00", "paid" => "Yes"}
     )}
  end

  @impl true
  def render(assigns) do
    ~H"""
    <section>
      <.dm_grid_column_settings
        id="summary-columns"
        columns={@columns}
        view={@view}
        event="summary.columns"
      />
      <dl id="summary-fields" class="flex flex-wrap gap-2" aria-label="Order summary">
        <div
          :for={column <- Enum.sort_by(@view["columns"], &pin_order/1)}
          :if={!column["hidden"]}
          data-column-id={column["id"]}
          data-width={column["width"]}
          data-pin={column["pin"] || "none"}
          style={"width: #{column["width"]}px"}
        >
          <dt>{@labels[column["id"]]}</dt>
          <dd>{@values[column["id"]]}</dd>
        </div>
      </dl>
    </section>
    """
  end

  @impl true
  def handle_event(
        "summary.columns",
        %{"id" => "summary-columns", "type" => "sync"} = token,
        socket
      ) do
    {:noreply, push_snapshot(socket, token, 0, %{view: socket.assigns.view})}
  end

  def handle_event(
        "summary.columns",
        %{"id" => "summary-columns", "type" => "view", "value" => %{"columns" => settings}} =
          token,
        socket
      )
      when is_list(settings) do
    ids = for %{"id" => id} <- settings, do: id

    accepted =
      if Enum.sort(ids) == @ids and Enum.all?(settings, &valid_setting?/1),
        do: Map.put(socket.assigns.view, "columns", settings),
        else: socket.assigns.view

    {:noreply, push_snapshot(assign(socket, :view, accepted), token, 0, %{view: accepted})}
  end

  def handle_event("summary.columns", _, socket), do: {:noreply, socket}

  defp valid_setting?(%{"hidden" => hidden, "width" => width, "pin" => pin}),
    do:
      is_boolean(hidden) and is_number(width) and width >= 40 and width <= 1600 and
        pin in [nil, "left", "right"]

  defp valid_setting?(_), do: false
  defp pin_order(%{"pin" => "left"}), do: -1
  defp pin_order(%{"pin" => "right"}), do: 1
  defp pin_order(_), do: 0
end
