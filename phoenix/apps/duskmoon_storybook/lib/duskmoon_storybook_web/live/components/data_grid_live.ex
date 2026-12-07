defmodule DuskmoonStorybookWeb.Components.DataGridLive do
  @moduledoc "Server-paged order book for the standalone host and the embedded Storybook example."
  use DuskmoonStorybookWeb, :live_view
  import DuskmoonPhoenix.Component.DataDisplay.DataGrid

  @grid "order-book"
  @max_js_integer 9_007_199_254_740_991
  @server_sort_fields %{"customer" => "customer_name", "amount" => "order_total"}
  @amount_comparisons ~w(gt gte lt lte)
  @query %{"keyword" => "", "filters" => [], "sorting" => [], "pageIndex" => 0, "pageSize" => 20}
  @row_actions [
    %{name: "open", label: "Open", description: "View details for this row."},
    %{name: "edit", label: "Edit", description: "Change this order.", icon: "edit"},
    %{name: "delete", label: "Delete", description: "Remove this order.", icon: "delete"}
  ]
  @row_dialogs %{"open" => :open, "edit" => :edit, "delete" => :delete}
  @columns [
    %{
      id: "order",
      field: "id",
      label: "Order",
      valueType: "number",
      width: 88,
      maxWidth: 220,
      pin: "left",
      renderer: "order-reference"
    },
    %{
      id: "customer",
      field: "customer",
      label: "Customer",
      valueType: "text",
      searchable: true,
      sort: %{serverField: "customer_name"},
      filter: %{operators: ["contains", "eq"]}
    },
    %{
      id: "amount",
      field: "amount",
      label: "Amount",
      valueType: "number",
      width: 128,
      align: "right",
      renderer: "order-amount",
      sort: %{serverField: "order_total"},
      filter: %{operators: ["range" | @amount_comparisons]}
    },
    %{
      id: "paid",
      field: "paid",
      label: "Payment",
      valueType: "boolean",
      minWidth: 128,
      maxWidth: 240,
      renderer: "order-payment",
      filter: %{
        control: "enum",
        operators: ["eq"],
        presentation: "radio",
        options: [%{value: true, label: "Paid"}, %{value: false, label: "Unpaid"}]
      }
    }
  ]
  @records (for n <- 1..125 do
              %{
                "id" => n,
                "customer" => Enum.at(["Lin", "Lin 上海", "Ana", "Béla", "Kim"], rem(n, 5)),
                "amount" => rem(n * 37, 113),
                "paid" => rem(n, 3) == 0
              }
            end)

  @impl true
  def mount(_, _, socket) do
    {:ok,
     assign(socket,
       active_menu: "data-display-data-grid",
       page_title: "Data Grid",
       id: @grid,
       columns: @columns,
       row_actions: @row_actions,
       records: @records,
       next_order_id: length(@records) + 1,
       rows: Enum.take(@records, 20),
       record_limit: nil,
       row_count: length(@records),
       query: @query,
       selection: %{rowIds: []},
       selection_request: nil,
       selection_revision: 0,
       fail_next: false,
       last_event: nil,
       order_notice: nil,
       order_targets: [],
       order_dialog: nil,
       order_form: nil,
       order_error: nil,
       detail_version: 0,
       request: nil,
       revision: 0
     )}
  end

  @impl true
  def render(assigns) do
    assigns =
      assign(assigns,
        order_detail: List.first(assigns.order_targets),
        bulk: match?([_, _ | _], assigns.order_targets)
      )

    ~H"""
    <section
      class="data-grid-demo w-full min-w-0 px-3 py-5 sm:px-6 lg:px-8"
      aria-labelledby="data-grid-heading"
    >
      <h1 id="data-grid-heading" class="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">
        Data Grid
      </h1>
      <div class="order-grid-examples mb-8 grid min-w-0 gap-8">
        <section
          :for={
            {kind, heading} <- [
              {:orders, "Orders"},
              {:ledger, "Scrolling and pinned columns"},
              {:initial, "Initial loading"},
              {:refreshing, "Refreshing"},
              {:empty, "Empty data"},
              {:error, "Load error"}
            ]
          }
          class="min-w-0"
          aria-label={heading}
        >
          <h2 class="mb-3 text-xl font-semibold">{heading}</h2>
          <.live_component
            module={DuskmoonStorybookWeb.Components.OrderGridExamples}
            id={"orders-#{kind}"}
            kind={kind}
          />
        </section>
      </div>
      <header class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id="orders-heading" class="text-xl font-semibold">
            Server-paged Orders
          </h2>
          <p id="order-book-count" class="text-sm font-medium text-on-surface-variant tabular-nums">
            {@row_count} {if @row_count == 1, do: "order", else: "orders"}
          </p>
          <p id="order-notice" role="status" class="text-sm text-on-surface-variant">
            {@order_notice}
          </p>
        </div>
        <div
          role="group"
          aria-label="Order actions"
          class="ms-auto inline-flex max-w-full flex-wrap items-center justify-end gap-1"
        >
          <.order_action_button
            event="add_order"
            label="Add"
            icon="plus"
            description="Add an order."
            variant="primary"
          />
          <.order_action_button
            event="edit_selected_orders"
            label="Edit"
            icon="pencil"
            description="Edit the selected orders."
            disabled={@selection.rowIds == []}
          />
          <.order_action_button
            event="delete_selected_orders"
            label="Delete"
            icon="delete-outline"
            description="Delete the selected orders."
            disabled={@selection.rowIds == []}
          />
        </div>
      </header>

      <div id="order-book-panel" class="w-full min-w-0">
        <.dm_data_grid
          id={@id}
          columns={@columns}
          rows={@rows}
          mode="server"
          query={@query}
          selection={@selection}
          row_count={@row_count}
          show_total
          row_actions={@row_actions}
          virtual={%{height: "clamp(21rem, 62dvh, 48rem)", overscan: 3}}
          font_size={13}
        />
      </div>

      <.dm_modal
        :if={@order_dialog}
        id={"order-details-#{@detail_version}"}
        size="sm"
        hide_close
        phx-mounted={JS.dispatch("click", to: "#open-order-details-#{@detail_version}")}
      >
        <:trigger :let={id}>
          <button
            id={"open-order-details-#{@detail_version}"}
            type="button"
            command="show-modal"
            commandfor={id}
            hidden
          ></button>
        </:trigger>
        <:title>{order_dialog_title(@order_dialog, @order_targets)}</:title>
        <:body>
          <dl :if={@order_dialog == :open} class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
            <dt class="text-on-surface-variant">Customer</dt>
            <dd>{@order_detail["customer"]}</dd>
            <dt class="text-on-surface-variant">Amount</dt>
            <dd class="tabular-nums">{order_amount(@order_detail["amount"])}</dd>
            <dt class="text-on-surface-variant">Payment</dt>
            <dd>
              <.dm_badge
                variant={if @order_detail["paid"], do: "success", else: "neutral"}
                size="sm"
                soft
              >
                {if @order_detail["paid"], do: "Paid", else: "Unpaid"}
              </.dm_badge>
            </dd>
          </dl>

          <.form
            :if={@order_dialog in [:add, :edit]}
            id="order-form"
            for={@order_form}
            phx-submit="save_order"
            class="space-y-4"
          >
            <input type="hidden" name="version" value={@detail_version} />
            <p :if={@bulk} class="text-sm text-on-surface-variant">
              Leave fields blank or set to Unchanged to keep their current values.
            </p>
            <.dm_input
              field={@order_form[:customer]}
              label="Customer"
              required={!@bulk}
              maxlength="80"
            />
            <.dm_input
              field={@order_form[:amount]}
              label="Amount (USD)"
              type="number"
              min="0"
              max="9999999.99"
              step="0.01"
              required={!@bulk}
            />
            <.dm_input :if={!@bulk} field={@order_form[:paid]} label="Paid" type="checkbox" />
            <.dm_input
              :if={@bulk}
              field={@order_form[:paid]}
              label="Payment"
              type="select"
              options={[{"Unchanged", ""}, {"Paid", "true"}, {"Unpaid", "false"}]}
            />
            <p :if={@order_error} role="alert" class="text-sm text-error">{@order_error}</p>
          </.form>

          <.form
            :if={@order_dialog == :delete}
            id="delete-order-form"
            for={%{}}
            phx-submit="delete_order"
          >
            <input type="hidden" name="version" value={@detail_version} />
            <p :if={!@bulk} class="text-sm">Remove this order for {@order_detail["customer"]}?</p>
            <p :if={@bulk} class="text-sm">Remove these orders?</p>
            <ul :if={@bulk} class="mt-2 max-h-48 list-disc overflow-y-auto ps-5 text-sm">
              <li :for={order <- @order_targets}>{order_reference(order)} · {order["customer"]}</li>
            </ul>
          </.form>
        </:body>
        <:footer>
          <.dm_btn
            :if={@order_dialog == :open}
            variant="outline"
            command="close"
            commandfor={"order-details-#{@detail_version}"}
          >
            Close
          </.dm_btn>
          <.dm_btn
            :if={@order_dialog != :open}
            variant="outline"
            command="close"
            commandfor={"order-details-#{@detail_version}"}
            phx-click="cancel_order"
            phx-value-version={@detail_version}
          >
            Cancel
          </.dm_btn>
          <.dm_btn
            :if={@order_dialog in [:add, :edit]}
            variant="primary"
            native_submit
            form="order-form"
          >
            {if @bulk, do: "Save changes", else: "Save order"}
          </.dm_btn>
          <.dm_btn
            :if={@order_dialog == :delete}
            variant="error"
            native_submit
            form="delete-order-form"
          >
            {if @bulk, do: "Delete orders", else: "Delete order"}
          </.dm_btn>
        </:footer>
      </.dm_modal>

      <details
        id="order-grid-demo-controls"
        class="mt-3 max-w-2xl"
        phx-mounted={JS.ignore_attributes("open")}
      >
        <summary class="w-fit cursor-pointer rounded-md px-2 py-2 text-sm font-medium text-on-surface-variant hover:bg-surface-container">
          Demo controls
        </summary>
        <div class="mt-1 space-y-3 rounded-lg border border-outline-variant bg-surface-container-low p-3">
          <form class="flex flex-wrap items-end gap-2" phx-submit="locate_row">
            <.dm_input
              id="order-grid-row-id"
              name="row_id"
              label="Loaded row ID"
              type="number"
              min="1"
              required
              size="sm"
              class="w-32"
            />
            <.dm_btn size="sm" variant="primary" native_submit>Go to row</.dm_btn>
          </form>
          <div class="flex flex-wrap gap-2">
            <.dm_btn size="sm" variant="outline" phx-click="fail_next">Fail next request</.dm_btn>
            <.dm_btn
              size="sm"
              variant="outline"
              phx-click="toggle_record_limit"
              disabled={is_nil(@request)}
            >
              {if @record_limit == 12,
                do: "Use all #{length(@records)} orders",
                else: "Use first 12 orders"}
            </.dm_btn>
          </div>
          <p
            id="order-grid-demo-status"
            role="status"
            class="break-words text-sm text-on-surface-variant"
          >
            {@last_event}
          </p>
        </div>
      </details>
    </section>
    """
  end

  attr(:event, :string, required: true)
  attr(:label, :string, required: true)
  attr(:icon, :string, required: true)
  attr(:description, :string, required: true)
  attr(:variant, :string, default: "ghost")
  attr(:disabled, :boolean, default: false)

  defp order_action_button(assigns) do
    assigns =
      assign(assigns,
        tooltip_id: "order-header-#{assigns.event}-tooltip",
        anchor: "--order-header-#{assigns.event}"
      )

    ~H"""
    <span
      class="inline-flex"
      title={if @disabled, do: "Select one or more orders to #{String.downcase(@label)}."}
    >
      <.dm_btn
        size="sm"
        shape="square"
        variant={@variant}
        disabled={@disabled}
        phx-click={@event}
        aria-label={@label}
        aria-describedby={@tooltip_id}
        interestfor={@tooltip_id}
        style={"anchor-name: #{@anchor}"}
        title={@description}
      >
        <.dm_mdi name={@icon} class="size-4" aria-hidden="true" />
      </.dm_btn>
      <span
        id={@tooltip_id}
        role="tooltip"
        phx-hook="DuskmoonPopover"
        popover="hint"
        class="tooltip tooltip-bottom tooltip-rich"
        style={"position-anchor: #{@anchor}"}
      >
        <strong class="block tooltip-rich-title">{@label}</strong>
        <span class="block tooltip-rich-description">{@description}</span>
      </span>
    </span>
    """
  end

  @impl true
  def handle_event("fail_next", _, socket),
    do: {:noreply, assign(socket, fail_next: true, last_event: "Next request will fail")}

  def handle_event("add_order", _, socket), do: {:noreply, open_order_dialog(socket, :add)}

  def handle_event(action, _, socket)
      when action in ["edit_selected_orders", "delete_selected_orders"] do
    ids = MapSet.new(socket.assigns.selection.rowIds)
    orders = Enum.filter(socket.assigns.records, &MapSet.member?(ids, to_string(&1["id"])))
    mode = if action == "edit_selected_orders", do: :edit, else: :delete

    if orders == [],
      do: {:noreply, socket},
      else: {:noreply, open_order_dialog(socket, mode, orders)}
  end

  def handle_event("cancel_order", %{"version" => version}, socket) do
    if version == to_string(socket.assigns.detail_version),
      do: {:noreply, close_order_dialog(socket)},
      else: {:noreply, socket}
  end

  def handle_event("save_order", %{"version" => version, "order" => params}, socket)
      when is_map(params) do
    if socket.assigns.order_dialog in [:add, :edit] &&
         version == to_string(socket.assigns.detail_version) do
      case parse_order(params, match?([_, _ | _], socket.assigns.order_targets)) do
        {:ok, fields} ->
          {:noreply, save_order(socket, fields)}

        {:error, message} ->
          {:noreply,
           assign(socket, order_form: to_form(params, as: :order), order_error: message)}
      end
    else
      {:noreply, socket}
    end
  end

  def handle_event("delete_order", %{"version" => version}, socket) do
    if socket.assigns.order_dialog == :delete &&
         version == to_string(socket.assigns.detail_version) do
      ids = order_ids(socket.assigns.order_targets)

      {deleted, records} =
        Enum.split_with(socket.assigns.records, &MapSet.member?(ids, to_string(&1["id"])))

      if deleted == [] do
        {:noreply, close_order_dialog(socket)}
      else
        socket = clear_deleted_selection(socket, order_ids(deleted))
        {:noreply, update_orders(socket, records, order_notice(deleted, "deleted"))}
      end
    else
      {:noreply, socket}
    end
  end

  def handle_event(action, _, socket)
      when action in ["cancel_order", "save_order", "delete_order"],
      do: {:noreply, socket}

  def handle_event("toggle_record_limit", _, %{assigns: %{request: %{} = request}} = socket) do
    limit = if socket.assigns.record_limit == 12, do: nil, else: 12
    revision = socket.assigns.revision + 1
    query = socket.assigns.query
    result = Map.put(page(query, socket.assigns.records, limit), :query, query)
    socket = assign(socket, record_limit: limit, revision: revision)
    {:noreply, deliver_result(socket, request, revision, result)}
  end

  def handle_event("toggle_record_limit", _, socket), do: {:noreply, socket}

  def handle_event(
        "locate_row",
        %{"row_id" => row_id},
        %{assigns: %{request: %{} = request}} = socket
      )
      when is_binary(row_id) and byte_size(row_id) > 0 do
    {:noreply, scroll_to_row(socket, request, row_id)}
  end

  def handle_event("locate_row", _, socket), do: {:noreply, socket}

  def handle_event(
        "data_grid.event",
        %{"id" => @grid, "type" => type, "instanceId" => instance, "requestId" => request_id} =
          request,
        socket
      )
      when type in ["sync", "query", "retry"] and is_binary(instance) and byte_size(instance) > 0 and
             is_integer(request_id) and request_id in 1..@max_js_integer do
    socket =
      if socket.assigns.request && socket.assigns.request["instanceId"] != instance,
        do: assign(socket, selection_request: nil, selection_revision: 0),
        else: socket

    query =
      case {type, request["value"]} do
        {type, nil} when type in ["sync", "retry"] -> socket.assigns.query
        {_, value} -> value
      end

    {query, result, fail_next} =
      case validate_query(query) do
        {:ok, accepted} ->
          result =
            if socket.assigns.fail_next,
              do: %{error: "Temporary service error", loading: false},
              else: page(accepted, socket.assigns.records, socket.assigns.record_limit)

          {accepted, result, false}

        {:error, error} ->
          {socket.assigns.query, %{error: error, loading: false}, socket.assigns.fail_next}
      end

    result = Map.put(result, :query, query)

    result =
      if type == "sync", do: Map.put(result, :selection, socket.assigns.selection), else: result

    delay = if rem(request_id, 2) == 1, do: 300, else: 30
    revision = socket.assigns.revision + 1
    token = Map.take(request, ["id", "instanceId", "requestId"])
    Process.send_after(self(), {:order_grid_result, token, revision, result}, delay)

    {:noreply,
     assign(socket,
       query: query,
       request: token,
       revision: revision,
       fail_next: fail_next
     )}
  end

  def handle_event(
        "data_grid.event",
        %{
          "id" => @grid,
          "type" => "selection",
          "instanceId" => instance,
          "requestId" => id,
          "value" => %{"rowIds" => ids}
        } = event,
        %{assigns: %{request: %{"instanceId" => instance, "requestId" => query_id}}} = socket
      )
      when is_list(ids) and is_integer(id) and id > query_id and id <= @max_js_integer do
    previous = socket.assigns.selection_request

    if previous && id <= previous["requestId"] do
      {:noreply, socket}
    else
      known_ids = order_ids(socket.assigns.records)
      selection = %{rowIds: ids |> Enum.filter(&MapSet.member?(known_ids, &1)) |> Enum.uniq()}
      token = Map.take(event, ["id", "instanceId", "requestId"])

      socket =
        assign(socket,
          selection: selection,
          selection_request: token,
          selection_revision: 0,
          last_event: "selection #{inspect(selection, limit: 3)}"
        )

      {:noreply, push_snapshot(socket, token, 0, %{selection: selection})}
    end
  end

  def handle_event("data_grid.event", %{"id" => @grid, "type" => type} = event, socket)
      when type in ["view", "reset", "restore"] do
    {:noreply, assign(socket, last_event: "#{type} #{inspect(event["value"], limit: 3)}")}
  end

  def handle_event("data_grid.event", %{"id" => @grid, "type" => "row"} = event, socket) do
    socket = assign(socket, :last_event, "row #{inspect(event["value"], limit: 3)}")

    case {event, socket.assigns.request} do
      {%{
         "instanceId" => instance,
         "requestId" => request,
         "value" => %{"action" => action, "rowId" => row_id}
       }, %{"instanceId" => instance, "requestId" => request}}
      when is_binary(row_id) and is_map_key(@row_dialogs, action) ->
        case Enum.find(socket.assigns.rows, &(Integer.to_string(&1["id"]) == row_id)) do
          nil ->
            {:noreply, socket}

          order ->
            {:noreply, open_order_dialog(socket, @row_dialogs[action], [order])}
        end

      _ ->
        {:noreply, socket}
    end
  end

  def handle_event("data_grid.event", _, socket), do: {:noreply, socket}

  defp order_reference(%{"id" => id}),
    do: "#" <> String.pad_leading(Integer.to_string(id), 4, "0")

  defp order_ids(records), do: MapSet.new(records, &to_string(&1["id"]))

  defp order_notice([order], action), do: "Order #{order_reference(order)} #{action}."
  defp order_notice(orders, action), do: "#{length(orders)} orders #{action}."

  defp order_amount(amount), do: "$" <> :erlang.float_to_binary(amount / 1, decimals: 2)

  defp order_dialog_title(:add, _), do: "Add order"
  defp order_dialog_title(:open, [order]), do: "Order #{order_reference(order)}"
  defp order_dialog_title(:edit, [order]), do: "Edit order #{order_reference(order)}"
  defp order_dialog_title(:edit, orders), do: "Edit #{length(orders)} orders"
  defp order_dialog_title(:delete, [order]), do: "Delete order #{order_reference(order)}"
  defp order_dialog_title(:delete, orders), do: "Delete #{length(orders)} orders"

  defp open_order_dialog(socket, mode, orders \\ []) do
    fields =
      case orders do
        [order] -> Map.take(order, ~w(customer amount paid))
        _ -> %{}
      end

    assign(socket,
      order_dialog: mode,
      order_targets: orders,
      order_form: to_form(fields, as: :order),
      order_error: nil,
      order_notice: nil,
      detail_version: socket.assigns.detail_version + 1
    )
  end

  defp close_order_dialog(socket) do
    assign(socket, order_dialog: nil, order_targets: [], order_form: nil, order_error: nil)
  end

  @doc false
  def parse_order(params, bulk) do
    parse_order_fields(
      params["customer"] || "",
      params["amount"] || "",
      params["paid"] || "",
      bulk
    )
  end

  defp parse_order_fields(customer, amount, paid, bulk)
       when is_binary(customer) and is_binary(amount) and paid in ["", "true", "false"] do
    name = String.trim(customer)

    cond do
      (!bulk and name == "") or String.length(name) > 80 ->
        {:error, "Enter a customer name of up to 80 characters."}

      not (bulk and amount == "") and
          not Regex.match?(~r/\A[0-9]{1,7}(?:\.[0-9]{1,2})?\z/, amount) ->
        {:error, "Enter a nonnegative amount with up to two decimal places."}

      not bulk and paid == "" ->
        {:error, "Choose the payment status."}

      name == "" and amount == "" and paid == "" ->
        {:error, "Enter at least one change."}

      true ->
        fields = %{
          "customer" => if(name != "", do: name),
          "amount" => if(amount != "", do: elem(Float.parse(amount), 0)),
          "paid" => if(paid != "", do: paid == "true")
        }

        {:ok, Map.reject(fields, fn {_field, value} -> is_nil(value) end)}
    end
  end

  defp parse_order_fields(_, _, _, _), do: {:error, "Enter valid order details."}

  defp save_order(
         %{assigns: %{order_dialog: :add, next_order_id: id, records: records}} = socket,
         fields
       ) do
    order = Map.put(fields, "id", id)

    socket
    |> assign(:next_order_id, id + 1)
    |> update_orders(records ++ [order], "Order #{order_reference(order)} added.")
  end

  defp save_order(%{assigns: %{order_targets: orders, records: records}} = socket, fields) do
    ids = order_ids(orders)

    updated =
      Enum.map(
        records,
        &if(MapSet.member?(ids, to_string(&1["id"])), do: Map.merge(&1, fields), else: &1)
      )

    if updated == records,
      do: close_order_dialog(socket),
      else: update_orders(socket, updated, order_notice(orders, "updated"))
  end

  defp clear_deleted_selection(socket, deleted) do
    %{selection: current, selection_request: request, selection_revision: revision} =
      socket.assigns

    selection = %{rowIds: Enum.reject(current.rowIds, &MapSet.member?(deleted, &1))}

    if selection == current do
      socket
    else
      socket = assign(socket, selection: selection, selection_revision: revision + 1)

      if request,
        do: push_snapshot(socket, request, revision + 1, %{selection: selection}),
        else: socket
    end
  end

  defp update_orders(socket, records, notice) do
    %{query: query, record_limit: limit, request: request, revision: revision} = socket.assigns

    result =
      Map.merge(page(query, records, limit), %{query: query, selection: socket.assigns.selection})

    socket =
      socket
      |> close_order_dialog()
      |> assign(records: records, order_notice: notice, revision: revision + 1)

    if request,
      do: deliver_result(socket, request, revision + 1, result),
      else: assign(socket, rows: result.rows, row_count: result.rowCount)
  end

  @impl true
  def handle_info({:order_grid_result, request, revision, result}, socket) do
    {:noreply, deliver_result(socket, request, revision, result)}
  end

  defp deliver_result(socket, request, revision, result) do
    # A delayed result may predate a new dataset revision even on the same request.
    socket =
      if revision == socket.assigns.revision && Map.has_key?(result, :rows),
        do: assign(socket, rows: result.rows, row_count: result.rowCount),
        else: socket

    push_snapshot(socket, request, revision, result)
  end

  defp validate_query(
         %{
           "keyword" => word,
           "filters" => filters,
           "sorting" => sorting,
           "pageIndex" => index,
           "pageSize" => size
         } = query
       )
       when is_binary(word) and is_list(filters) and is_list(sorting) and is_integer(index) and
              index in 0..@max_js_integer and is_integer(size) and size in 1..1000 do
    with true <- Enum.all?(filters, &valid_filter?/1),
         true <- Enum.all?(sorting, &valid_sort?/1),
         ids = Enum.map(sorting, & &1["columnId"]),
         true <- length(ids) == length(Enum.uniq(ids)) do
      {:ok, Map.put(query, "keyword", String.trim(word))}
    else
      _ -> {:error, "Unsupported query"}
    end
  end

  defp validate_query(_), do: {:error, "Invalid page"}

  defp valid_sort?(%{"columnId" => id, "direction" => direction}),
    do: Map.has_key?(@server_sort_fields, id) and direction in ["asc", "desc"]

  defp valid_sort?(_), do: false

  defp valid_filter?(%{"columnId" => "customer", "operator" => "contains", "value" => value}),
    do: is_binary(value)

  defp valid_filter?(%{"columnId" => "customer", "operator" => "eq", "value" => value}),
    do: is_binary(value) or is_nil(value)

  defp valid_filter?(%{"columnId" => "paid", "operator" => "eq", "value" => value}),
    do: is_boolean(value) or is_nil(value)

  defp valid_filter?(%{"columnId" => "amount", "operator" => "range", "value" => [lo, hi]}) do
    (is_number(lo) or is_nil(lo)) and (is_number(hi) or is_nil(hi)) and
      not (is_nil(lo) and is_nil(hi)) and (is_nil(lo) or is_nil(hi) or lo <= hi)
  end

  defp valid_filter?(%{"columnId" => "amount", "operator" => op, "value" => value})
       when op in @amount_comparisons,
       do: is_number(value)

  defp valid_filter?(_), do: false

  defp page(
         %{
           "keyword" => word,
           "filters" => filters,
           "sorting" => sorting,
           "pageIndex" => index,
           "pageSize" => size
         },
         records,
         limit
       ) do
    matches =
      if(limit, do: Enum.take(records, limit), else: records)
      |> Enum.filter(&String.contains?(fold(&1["customer"]), fold(word)))
      |> then(fn rows ->
        Enum.reduce(filters, rows, fn rule, rows -> Enum.filter(rows, &match_rule?(&1, rule)) end)
      end)

    # A stable ID is the final tie breaker. Only advertised UI fields map to dataset fields.
    ordered =
      Enum.reduce(Enum.reverse(sorting), Enum.sort_by(matches, & &1["id"]), fn
        %{"columnId" => id, "direction" => dir}, rows ->
          key = Map.fetch!(@server_sort_fields, id)
          Enum.sort_by(rows, &sort_value(&1, key), if(dir == "asc", do: :asc, else: :desc))
      end)

    %{
      rows: Enum.slice(ordered, index * size, size),
      rowCount: length(ordered),
      loading: false,
      error: nil
    }
  end

  defp sort_value(row, "customer_name"), do: fold(row["customer"])
  defp sort_value(row, "order_total"), do: row["amount"]
  defp fold(s), do: s |> String.normalize(:nfkc) |> String.downcase() |> String.normalize(:nfkc)

  defp match_rule?(row, %{"columnId" => id, "operator" => "eq", "value" => nil}),
    do: is_nil(row[id])

  defp match_rule?(row, %{"columnId" => "customer", "operator" => "contains", "value" => v})
       when is_binary(v),
       do: String.contains?(fold(row["customer"]), fold(v))

  defp match_rule?(row, %{"columnId" => "customer", "operator" => "eq", "value" => v})
       when is_binary(v),
       do: fold(row["customer"]) == fold(v)

  defp match_rule?(row, %{"columnId" => "paid", "operator" => "eq", "value" => v})
       when is_boolean(v),
       do: row["paid"] == v

  defp match_rule?(row, %{"columnId" => "amount", "operator" => "range", "value" => [a, b]})
       when (is_number(a) or is_nil(a)) and (is_number(b) or is_nil(b)) and
              not (is_nil(a) and is_nil(b)),
       do: (is_nil(a) or row["amount"] >= a) and (is_nil(b) or row["amount"] <= b)

  defp match_rule?(%{"amount" => amount}, %{
         "columnId" => "amount",
         "operator" => op,
         "value" => value
       })
       when op in @amount_comparisons do
    case op do
      "gt" -> amount > value
      "gte" -> amount >= value
      "lt" -> amount < value
      "lte" -> amount <= value
    end
  end
end
