defmodule DuskmoonStorybookWeb.Components.OrderGridExamples do
  @moduledoc false
  use DuskmoonStorybookWeb, :live_component

  import DuskmoonPhoenix.Component.DataDisplay.DataGrid
  alias DuskmoonStorybookWeb.Components.DataGridLive

  @columns [
    %{
      id: "order",
      field: "id",
      label: "Order",
      valueType: "number",
      pin: "left",
      width: 88,
      renderer: "order-reference"
    },
    %{
      id: "customer",
      field: "customer",
      label: "Customer",
      valueType: "text",
      searchable: true,
      minWidth: 216,
      filter: %{operators: ["contains", "eq"]}
    },
    %{
      id: "amount",
      field: "amount",
      label: "Amount",
      valueType: "number",
      align: "right",
      width: 120,
      renderer: "order-amount",
      sort: %{compare: "number"},
      filter: %{operators: ["range", "gte", "lte"]}
    },
    %{
      id: "payment",
      field: "paid",
      label: "Payment",
      valueType: "boolean",
      width: 112,
      renderer: "order-payment",
      filter: %{options: [%{value: true, label: "Paid"}, %{value: false, label: "Unpaid"}]}
    }
  ]
  @actions [
    %{name: "open", label: "Open", description: "View the order details.", icon: "open"},
    %{name: "edit", label: "Edit", description: "Change the order.", icon: "edit"},
    %{
      name: "delete",
      label: "Delete",
      description: "Remove the order.",
      icon: "delete",
      danger: true
    }
  ]
  @toolbar [
    %{
      name: "edit",
      label: "Edit selected orders",
      description: "Update the selected orders.",
      icon: "edit",
      requiresSelection: true
    },
    %{
      name: "delete",
      label: "Delete selected orders",
      description: "Remove the selected orders.",
      icon: "delete",
      requiresSelection: true,
      danger: true
    },
    %{
      name: "add",
      label: "Add order",
      description: "Create a new order.",
      icon: "add",
      primary: true
    }
  ]
  @customers [
    "Ava Martin",
    "Liam Wilson",
    "Sofia Rossi",
    "Noah Williams",
    "Maya Singh",
    "Leo García",
    "Mei Wong",
    "Amir Hassan",
    "Nora Hansen",
    "Luca Costa"
  ]
  @page_two [
    {1048, "Kim Park", 160, true},
    {1041, "Maya Singh", 150, false},
    {1042, "Noah Williams", 130, true},
    {1050, "Sam Patel", 112, true},
    {1043, "Olivia Brown", 100, true},
    {1047, "Béla Nagy", 94, false},
    {1044, "Leo García", 80, true},
    {1046, "Ana Reyes", 72, true},
    {1045, "Mei Wong", 50, true},
    {1049, "Lin Chen", 37, false}
  ]
  @orders Enum.map(
            for(i <- 0..9, do: {1001 + i, Enum.at(@customers, i), 300 - i * 10, rem(i, 3) != 0}) ++
              @page_two ++
              for(
                i <- 0..29,
                do: {1011 + i, Enum.at(@customers, rem(i, 10)), 35 - i * 0.75, rem(i, 3) != 0}
              ),
            fn {id, customer, amount, paid} ->
              %{"id" => id, "customer" => customer, "amount" => amount, "paid" => paid}
            end
          )
  @destinations [
    {"Seattle, WA", "Tacoma"},
    {"Austin, TX", "Dallas"},
    {"Portland, OR", "Salem"},
    {"Boston, MA", "Worcester"},
    {"San Diego, CA", "Ontario"},
    {"Denver, CO", "Aurora"}
  ]
  @ledger_customers [
    "Kim Park",
    "Sam Patel",
    "Béla Nagy",
    "Ana Reyes",
    "Lin Chen",
    "Maya Singh",
    "Noah Williams",
    "Mei Wong"
  ]
  @ledger (for i <- 0..149 do
             {destination, warehouse} = Enum.at(@destinations, rem(i, 6))
             items = 1 + rem(i, 8)

             %{
               "id" => 2001 + i,
               "customer" => Enum.at(@ledger_customers, rem(i, 8)),
               "placed" => Date.to_iso8601(Date.add(~D[2026-01-01], div(i, 3))),
               "channel" => Enum.at(["Online store", "Wholesale", "Retail"], rem(i, 3)),
               "destination" => destination,
               "warehouse" => warehouse,
               "shipping" => Enum.at(["Standard", "Express", "Pickup"], rem(div(i, 3), 3)),
               "items" => items,
               "reference" => "PO-0#{50041 + i}",
               "amount" => items * (12.5 + rem(i, 29)),
               "paid" => rem(i, 4) != 1
             }
           end)

  defp columns(:ledger) do
    [order, customer, amount, payment] = @columns

    middle =
      for {id, label, type, width} <- [
            {"placed", "Placed", "date", 128},
            {"channel", "Channel", "text", 128},
            {"destination", "Ship to", "text", 160},
            {"warehouse", "Warehouse", "text", 144},
            {"shipping", "Shipping", "text", 128},
            {"items", "Items", "number", 80},
            {"reference", "Reference", "text", 160}
          ],
          do: %{
            id: id,
            field: id,
            label: label,
            valueType: type,
            width: width,
            align: if(id == "items", do: "right", else: "left"),
            searchable: id in ["destination", "reference"]
          }

    ([Map.put(order, :width, 76), Map.merge(customer, %{width: 144, minWidth: 96, pin: "left"})] ++
       middle ++ [Map.put(amount, :width, 128), Map.merge(payment, %{width: 84, pin: "right"})])
    |> Enum.map(&Map.put(&1, :sort, %{}))
  end

  defp columns(:orders), do: @columns

  defp columns(_),
    do:
      @columns
      |> Enum.take(3)
      |> Enum.map(
        &(Map.drop(&1, [:width, :pin])
          |> Map.merge(%{minWidth: 64, sort: %{directions: []}}))
      )

  @impl true
  def update(%{finish: token}, socket) do
    if socket.assigns.token == token do
      {:ok, snapshot(assign(socket, busy: false), %{loading: false, rows: socket.assigns.rows})}
    else
      {:ok, socket}
    end
  end

  def update(%{kind: kind, id: id}, socket) do
    if Map.has_key?(socket.assigns, :kind) do
      {:ok, socket}
    else
      records =
        case kind do
          :ledger -> @ledger
          kind when kind in [:orders, :refreshing] -> @orders
          _ -> []
        end

      {:ok,
       assign(socket,
         id: id,
         kind: kind,
         rows: records,
         token: nil,
         revision: 0,
         selection_token: nil,
         dialog_version: 0,
         selection: %{rowIds: if(kind in [:orders, :refreshing], do: ["1047"], else: [])},
         columns: columns(kind),
         toolbar: @toolbar,
         actions: @actions,
         busy: false,
         dialog: nil,
         targets: [],
         form_error: nil,
         next_id: Enum.max(Enum.map(records, & &1["id"]), fn -> 0 end) + 1
       )}
    end
  end

  @impl true
  def render(assigns) do
    assigns = assign(assigns, :primary, assigns.kind in [:orders, :ledger])

    ~H"""
    <div id={"#{@id}-example"}>
      <.dm_data_grid
        id={@id}
        target={@myself}
        label={if @kind == :ledger, do: "Order ledger", else: "Orders"}
        scrollable={@kind == :ledger}
        columns={@columns}
        rows={@rows}
        font_size={13}
        density={if @primary, do: "compact", else: "default"}
        default_query={
          %{
            pageIndex: if(@kind in [:orders, :refreshing], do: 1, else: 0),
            pageSize: if(@kind == :ledger, do: 50, else: 10),
            sorting: if(@kind == :orders, do: [%{columnId: "amount", direction: "desc"}], else: [])
          }
        }
        selection={@selection}
        show_total="range"
        page_sizes={[10, 20, 50]}
        pagination={@kind not in [:empty, :error]}
        row_actions={
          cond do
            @kind == :ledger -> []
            @primary -> @actions
            @kind == :empty -> [List.last(@actions)]
            true -> [Enum.at(@actions, 1)]
          end
        }
        toolbar_title={unless @primary, do: "Orders"}
        toolbar_actions={if @primary, do: @toolbar}
        search={if @primary, do: %{label: "Search orders", placeholder: "Search"}, else: false}
        refreshable={@primary or @kind == :refreshing}
        loading={@busy or @kind in [:initial, :refreshing]}
        empty_message={if @kind == :empty, do: "No orders yet.", else: "No orders match this search."}
        empty_content={if @kind == :empty, do: "add-order"}
        error={if @kind == :error, do: "Orders couldn’t be loaded."}
        error_content={if @kind == :error, do: "order-error"}
        retry={false}
      />
      <.dm_modal
        :if={@dialog}
        id={"#{@id}-dialog-#{@dialog_version}"}
        size="sm"
        hide_close
        phx-mounted={JS.dispatch("click", to: "##{@id}-open-dialog")}
      >
        <:trigger :let={id}>
          <button hidden id={"#{@id}-open-dialog"} command="show-modal" commandfor={id}></button>
        </:trigger>
        <:title>{title(@dialog, @targets)}</:title>
        <:body>
          <dl :if={@dialog == "open"} class="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2">
            <dt>Customer</dt><dd>{hd(@targets)["customer"]}</dd>
            <dt>Amount</dt><dd>
              ${:erlang.float_to_binary(hd(@targets)["amount"] / 1, decimals: 2)}
            </dd>
            <dt>Payment</dt><dd>{if hd(@targets)["paid"], do: "Paid", else: "Unpaid"}</dd>
          </dl>
          <p :if={@dialog == "delete"}>
            Remove {length(@targets)} selected {if length(@targets) == 1, do: "order", else: "orders"}?
          </p>
          <form
            :if={@dialog in ["add", "edit"]}
            id={"#{@id}-form"}
            phx-target={@myself}
            phx-submit="save"
            class="grid gap-3"
          >
            <p :if={length(@targets) > 1}>Leave a field blank to keep its current value.</p>
            <label>Customer<input
              class="input input-outlined"
              name="customer"
              value={field(@targets, "customer")}
              required={length(@targets) <= 1}
              maxlength="80"
            /></label>
            <label>Amount<input
              class="input input-outlined"
              name="amount"
              type="number"
              step="0.01"
              min="0"
              value={field(@targets, "amount")}
              required={length(@targets) <= 1}
            /></label>
            <label>Payment<select class="select select-outlined" name="paid">
              <option :if={length(@targets) > 1} value="">Unchanged</option>
              <option value="false" selected={field(@targets, "paid") == false}>Unpaid</option>
              <option value="true" selected={field(@targets, "paid") == true}>Paid</option>
            </select></label>
            <p :if={@form_error} role="alert">{@form_error}</p>
          </form>
        </:body>
        <:footer>
          <button class="btn btn-sm btn-outlined" phx-target={@myself} phx-click="close">{if @dialog ==
                                                                                               "open",
                                                                                             do:
                                                                                               "Close",
                                                                                             else:
                                                                                               "Cancel"}</button>
          <button
            :if={@dialog in ["add", "edit"]}
            type="submit"
            form={"#{@id}-form"}
            class="btn btn-sm btn-primary"
          >{if @dialog == "add", do: "Add Order", else: "Save"}</button>
          <button
            :if={@dialog == "delete"}
            phx-target={@myself}
            phx-click="delete"
            class="btn btn-sm btn-error"
          >Delete</button>
        </:footer>
      </.dm_modal>
    </div>
    """
  end

  defp field([row], key), do: row[key]
  defp field(_, _), do: nil
  defp title("add", _), do: "Add Order"
  defp title("open", [row]), do: "Order ##{row["id"]}"
  defp title(action, [row]), do: "#{String.capitalize(action)} order ##{row["id"]}"
  defp title(action, rows), do: "#{String.capitalize(action)} #{length(rows)} selected orders"

  @impl true
  def handle_event(
        "data_grid.event",
        %{"id" => id, "type" => type, "instanceId" => instance, "requestId" => request} = event,
        %{assigns: %{id: id}} = socket
      )
      when is_binary(instance) and is_integer(request) and request > 0 do
    token = Map.take(event, ["id", "instanceId", "requestId"])
    %{kind: kind, token: previous, rows: rows, selection: selection} = socket.assigns
    current_instance = previous && previous["instanceId"]

    result =
      case {type, event["value"]} do
        {"sync", _} ->
          socket
          |> assign(token: token, revision: 0, busy: false, selection_token: nil)
          |> snapshot(%{
            rows: rows,
            selection: selection,
            loading: kind in [:initial, :refreshing]
          })

        {type, _} when type in ["query", "refresh"] and current_instance == instance ->
          refresh = type == "refresh" and kind in [:orders, :ledger]

          if refresh,
            do: Phoenix.LiveView.send_update_after(__MODULE__, [id: id, finish: token], 500)

          socket
          |> assign(token: token, revision: 0, busy: refresh)
          |> snapshot(%{rows: rows, loading: refresh or kind in [:initial, :refreshing]})

        {"selection", %{"rowIds" => ids}}
        when is_list(ids) and current_instance == instance and
               kind not in [:initial, :refreshing, :error] ->
          known = MapSet.new(rows, &to_string(&1["id"]))
          selection = %{rowIds: ids |> Enum.filter(&MapSet.member?(known, &1)) |> Enum.uniq()}

          socket
          |> assign(selection: selection, selection_token: token)
          |> push_snapshot(token, 0, %{selection: selection})

        {"toolbar", %{"action" => "add"}}
        when token == previous and kind in [:orders, :ledger, :empty] ->
          open_dialog(socket, "add", [])

        {"toolbar", %{"action" => action}}
        when token == previous and action in ["edit", "delete"] and kind in [:orders, :ledger] ->
          open(socket, action, Enum.filter(rows, &(to_string(&1["id"]) in selection.rowIds)))

        {"row", %{"action" => action, "rowId" => row_id}}
        when token == previous and action in ["open", "edit", "delete"] and
               kind in [:orders, :empty] ->
          open(socket, action, Enum.filter(rows, &(to_string(&1["id"]) == row_id)))

        _ ->
          socket
      end

    {:noreply, result}
  end

  def handle_event("close", _, socket), do: {:noreply, assign(socket, dialog: nil)}

  def handle_event(
        "save",
        params,
        %{assigns: %{dialog: action, rows: rows, targets: targets, next_id: id}} = socket
      )
      when action in ["add", "edit"] do
    case DataGridLive.parse_order(params, length(targets) > 1) do
      {:ok, fields} ->
        rows =
          if action == "add",
            do: [Map.put(fields, "id", id) | rows],
            else:
              Enum.map(rows, fn row ->
                if row in targets, do: Map.merge(row, fields), else: row
              end)

        {:noreply,
         socket
         |> assign(rows: rows, dialog: nil, next_id: if(action == "add", do: id + 1, else: id))
         |> snapshot(%{rows: rows})}

      {:error, message} ->
        {:noreply, assign(socket, form_error: message)}
    end
  end

  def handle_event(
        "delete",
        _,
        %{assigns: %{dialog: "delete", rows: records, targets: targets, selection: selected}} =
          socket
      ) do
    rows = records -- targets
    selection = %{rowIds: selected.rowIds -- Enum.map(targets, &to_string(&1["id"]))}

    socket =
      if socket.assigns.selection_token,
        do:
          push_snapshot(socket, socket.assigns.selection_token, socket.assigns.revision + 1, %{
            selection: selection
          }),
        else: socket

    {:noreply,
     socket
     |> assign(rows: rows, dialog: nil, selection: selection)
     |> snapshot(%{rows: rows, selection: selection})}
  end

  def handle_event(_, _, socket), do: {:noreply, socket}

  defp open(socket, _, []), do: socket
  defp open(socket, action, rows), do: open_dialog(socket, action, rows)

  defp open_dialog(socket, action, rows),
    do:
      assign(socket,
        dialog: action,
        targets: rows,
        form_error: nil,
        dialog_version: socket.assigns.dialog_version + 1
      )

  defp snapshot(socket, props) do
    revision = socket.assigns.revision + 1
    socket |> assign(:revision, revision) |> push_snapshot(socket.assigns.token, revision, props)
  end
end
