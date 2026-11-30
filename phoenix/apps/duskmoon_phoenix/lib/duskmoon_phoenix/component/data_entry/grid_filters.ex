defmodule DuskmoonPhoenix.Component.DataEntry.GridFilters do
  @moduledoc """
  Standalone HEEx forms for the v1 data-grid query. Forms submit a draft on Enter or
  Apply. Pass the LiveView params to `apply_input/3` and assign the returned query.
  Column metadata and queries use JSON string keys here.
  """
  use Phoenix.Component

  @operators %{
    "text" => ["contains", "eq"],
    "enum" => ["in", "eq"],
    "boolean" => ["eq"],
    "number" => ["eq", "range"],
    "date" => ["eq", "range"],
    "timestamp" => ["eq", "range"]
  }
  @comparisons ~w(gt gte lt lte)
  @calendar_date ~r/\A[0-9]{4}-[0-9]{2}-[0-9]{2}\z/
  @zoned_timestamp ~r/\A[0-9]{4}-[0-9]{2}-[0-9]{2}T(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](?:\.[0-9]{1,3})?(?:Z|[+-](?:[01][0-9]|2[0-3]):[0-5][0-9])\z/

  attr(:id, :string, required: true)
  attr(:query, :map, required: true)
  attr(:event, :string, required: true)
  attr(:target, :any, default: nil)

  def dm_grid_search(assigns) do
    ~H"""
    <form id={@id} class="data-grid-search" role="search" phx-submit={@event} phx-target={@target}>
      <input type="hidden" name="action" value="keyword" />
      <label>Search <input type="search" name="keyword" value={@query["keyword"]} /></label>
      <button type="submit">Search</button>
    </form>
    """
  end

  attr(:id, :string, required: true)
  attr(:columns, :list, required: true)
  attr(:query, :map, required: true)
  attr(:event, :string, required: true)
  attr(:target, :any, default: nil)
  attr(:show_chips, :boolean, default: true)

  def dm_grid_filters(assigns) do
    ~H"""
    <div id={@id} class="data-grid-filter">
      <details :for={col <- @columns} :if={col["filter"]}>
        <summary>{col["label"]}</summary>
        <form :for={op <- operators(col)} phx-submit={@event} phx-target={@target}>
          <input type="hidden" name="action" value="filter" />
          <input type="hidden" name="columnId" value={col["id"]} />
          <input type="hidden" name="operator" value={op} />
          <fieldset>
            <legend>{col["label"]} · {op}</legend>
            <%= cond do %>
              <% op in ["isNull", "isNotNull"] -> %>
              <% op == "in" or (op == "eq" and col["valueType"] == "enum") -> %>
                <select aria-label={col["label"]} name={if op == "in", do: "values[]", else: "value"} multiple={op == "in"}>
                  <option :for={option <- col["filter"]["options"] || []} value={JSON.encode!(option["value"])}>{option["label"]}</option>
                </select>
              <% op == "range" -> %>
                <label>From <input type={input_type(col)} step="any" name="from" /></label>
                <label>Through <input type={input_type(col)} step="any" name="through" /></label>
              <% col["valueType"] == "boolean" -> %>
                <select aria-label={col["label"]} name="value"><option value="true">True</option><option value="false">False</option></select>
              <% true -> %>
                <input aria-label={col["label"]} type={input_type(col)} step="any" name="value" />
            <% end %>
            <button type="submit">Apply</button>
          </fieldset>
        </form>
      </details>
      <.dm_grid_filter_chips
        :if={@show_chips}
        id={"#{@id}-chips"}
        query={@query}
        event={@event}
        target={@target}
      />
    </div>
    """
  end

  @doc "Render the applied search and filters with native removal and reset forms."
  attr(:id, :string, required: true)
  attr(:query, :map, required: true)
  attr(:event, :string, required: true)
  attr(:target, :any, default: nil)

  def dm_grid_filter_chips(assigns) do
    ~H"""
    <div id={@id} class="data-grid-chips">
      <form :if={@query["keyword"] not in [nil, ""]} phx-submit={@event} phx-target={@target}>
        <input type="hidden" name="action" value="keyword" />
        <input type="hidden" name="keyword" value="" />
        <button type="submit">Remove search {@query["keyword"]}</button>
      </form>
      <form :for={rule <- @query["filters"]} phx-submit={@event} phx-target={@target}>
        <input type="hidden" name="action" value="remove" />
        <input type="hidden" name="columnId" value={rule["columnId"]} />
        <input type="hidden" name="operator" value={rule["operator"]} />
        <button type="submit">Remove {rule["columnId"]} {rule["operator"]} {JSON.encode!(rule["value"])}</button>
      </form>
      <form phx-submit={@event} phx-target={@target}>
        <input type="hidden" name="action" value="clear" />
        <button type="submit">Clear search and filters</button>
      </form>
      <form phx-submit={@event} phx-target={@target}>
        <input type="hidden" name="action" value="reset" />
        <button type="submit">Reset query</button>
      </form>
    </div>
    """
  end

  @doc "Apply a form action and reset pageIndex in a single state change."
  def apply_input(
        query,
        input,
        columns,
        defaults \\ %{
          "keyword" => "",
          "filters" => [],
          "sorting" => [],
          "pageIndex" => 0,
          "pageSize" => 20
        }
      )

  def apply_input(_, %{"action" => "reset"}, _, defaults), do: {:ok, defaults}
  def apply_input(query, input, columns, _defaults), do: apply_form(query, input, columns)

  defp apply_form(query, %{"action" => "keyword", "keyword" => text}, _) when is_binary(text),
    do: change_query(query, %{"keyword" => String.trim(text)})

  defp apply_form(query, %{"action" => "clear"}, _),
    do: change_query(query, %{"keyword" => "", "filters" => []})

  defp apply_form(
         query,
         %{"action" => action, "columnId" => id, "operator" => op} = input,
         columns
       )
       when action in ["remove", "filter"] do
    with %{} = col <- Enum.find(columns, &(&1["id"] == id)),
         true <- op in operators(col),
         {:ok, replacement} <- replacement(action, op, col, input) do
      filters = query["filters"]
      matches? = &(&1["columnId"] == id and &1["operator"] == op)

      next =
        case replacement do
          [] ->
            Enum.reject(filters, matches?)

          [rule] ->
            case Enum.find_index(filters, matches?) do
              nil -> filters ++ [rule]
              index -> List.replace_at(filters, index, rule)
            end
        end

      change_query(query, %{"filters" => next})
    else
      _ -> {:error, :invalid_filter}
    end
  end

  defp apply_form(_, _, _), do: {:error, :unknown_action}

  defp change_query(query, updates) do
    next = Map.merge(query, updates)
    if next == query, do: {:ok, query}, else: {:ok, Map.put(next, "pageIndex", 0)}
  end

  defp operators(%{"filter" => %{} = filter, "valueType" => type}) do
    with {:ok, typed} <- Map.fetch(@operators, type),
         defaults = typed ++ ["isNull", "isNotNull"],
         configured when is_list(configured) <- Map.get(filter, "operators", defaults) do
      allowed = if type in ["number", "timestamp"], do: defaults ++ @comparisons, else: defaults
      Enum.filter(configured, &(&1 in allowed))
    else
      _ -> []
    end
  end

  defp operators(_), do: []

  defp input_type(%{"valueType" => type}) when type in ["number", "date"], do: type
  defp input_type(_), do: "text"

  defp replacement("remove", _, _, _), do: {:ok, []}

  defp replacement("filter", op, col, input) do
    base = %{"columnId" => col["id"], "operator" => op}

    case filter_value(op, col, input) do
      :none -> {:ok, [base]}
      {:ok, value} -> {:ok, [Map.put(base, "value", value)]}
      _ -> :error
    end
  end

  defp filter_value(op, _, _) when op in ["isNull", "isNotNull"], do: :none

  defp filter_value("in", col, %{"values" => values}) when is_list(values) and values != [] do
    parsed = Enum.map(values, &parse(col, &1))

    if Enum.all?(parsed, &match?({:ok, _}, &1)),
      do: {:ok, Enum.map(parsed, &elem(&1, 1))},
      else: :error
  end

  defp filter_value("range", col, %{"from" => a, "through" => b}) when a != "" or b != "" do
    with {:ok, lo} <- endpoint(col, a),
         {:ok, hi} <- endpoint(col, b),
         true <- ordered?(col, lo, hi),
         do: {:ok, [lo, hi]}
  end

  defp filter_value(op, col, %{"value" => v}) when op in ["contains", "eq"] or op in @comparisons,
    do: parse(col, v)

  defp filter_value(_, _, _), do: :error
  defp endpoint(_, ""), do: {:ok, nil}
  defp endpoint(col, v), do: parse(col, v)
  defp ordered?(_, nil, _), do: true
  defp ordered?(_, _, nil), do: true

  defp ordered?(%{"valueType" => "timestamp"}, a, b) do
    {:ok, x, _} = DateTime.from_iso8601(a)
    {:ok, y, _} = DateTime.from_iso8601(b)
    DateTime.compare(x, y) != :gt
  end

  defp ordered?(_, a, b), do: a <= b

  defp parse(%{"valueType" => "number"}, v) when is_binary(v) do
    case Float.parse(v) do
      {n, ""} -> {:ok, n}
      _ -> :error
    end
  end

  defp parse(%{"valueType" => "boolean"}, v) when v in ["false", "true"], do: {:ok, v == "true"}

  defp parse(%{"valueType" => "date"}, v) when is_binary(v) do
    with true <- Regex.match?(@calendar_date, v),
         {:ok, _} <- Date.from_iso8601(v),
         do: {:ok, v}
  end

  defp parse(%{"valueType" => "timestamp"}, v) when is_binary(v) do
    with true <- Regex.match?(@zoned_timestamp, v),
         {:ok, _, _} <- DateTime.from_iso8601(v),
         do: {:ok, v}
  end

  defp parse(%{"valueType" => "enum", "filter" => filter}, v) when is_binary(v) do
    with {:ok, item} <- JSON.decode(v),
         true <- Enum.any?(filter["options"] || [], &(&1["value"] === item)),
         do: {:ok, item}
  end

  defp parse(%{"valueType" => "text"}, v) when is_binary(v), do: {:ok, v}
  defp parse(_, _), do: :error
end
