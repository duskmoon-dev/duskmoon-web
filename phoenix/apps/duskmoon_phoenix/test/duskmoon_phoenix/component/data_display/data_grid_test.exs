defmodule DuskmoonPhoenix.Component.DataDisplay.DataGridTest do
  use ExUnit.Case, async: true
  import Phoenix.LiveViewTest
  import DuskmoonPhoenix.Component.DataDisplay.DataGrid
  import DuskmoonPhoenix.Component.DataEntry.GridFilters

  test "the hook receives JSON metadata and owns only its dedicated child" do
    html =
      render_component(&dm_data_grid/1,
        id: "orders",
        columns: [],
        rows: [%{id: 1}],
        show_total: true,
        density: "compact",
        font_size: 13
      )

    root = LazyHTML.from_document(html) |> LazyHTML.query("#orders")
    assert [snapshot] = LazyHTML.attribute(root, "data-initial")

    assert %{
             "rows" => [%{"id" => 1}],
             "rowActions" => true,
             "showTotal" => true,
             "defaultView" => %{"density" => "compact", "fontSize" => 13}
           } = JSON.decode!(snapshot)

    assert [] = LazyHTML.attribute(root, "phx-update")

    assert ["ignore"] =
             root |> LazyHTML.query("#orders-mount") |> LazyHTML.attribute("phx-update")
  end

  test "serializes disabled actions and named icon references for the hook" do
    action = %{name: "receipt", label: "Receipt", description: "View receipt.", icon: "receipt"}

    for {row_actions, expected} <- [
          {false, false},
          {[], []},
          {[action],
           [
             %{
               "name" => "receipt",
               "label" => "Receipt",
               "description" => "View receipt.",
               "icon" => "receipt"
             }
           ]}
        ] do
      html =
        render_component(&dm_data_grid/1, id: "orders", columns: [], row_actions: row_actions)

      assert [snapshot] =
               html
               |> LazyHTML.from_document()
               |> LazyHTML.query("#orders")
               |> LazyHTML.attribute("data-initial")

      assert %{"rowActions" => ^expected} = JSON.decode!(snapshot)
    end
  end

  test "scroll_to_row sends the active query token and a canonical row ID" do
    socket = %Phoenix.LiveView.Socket{private: %{live_temp: %{}}}
    token = %{"id" => "orders", "instanceId" => "browser", "requestId" => 12}

    assert [
             [
               "data_grid.scroll_to_row",
               %{id: "orders", instanceId: "browser", requestId: 12, rowId: "39"}
             ]
           ] =
             socket |> scroll_to_row(token, 39) |> Phoenix.LiveView.Utils.get_push_events()
  end

  test "column settings expose only controlled view configuration to the opt-in hook" do
    html =
      render_component(&dm_grid_column_settings/1,
        id: "orders-columns",
        columns: [%{id: "amount", field: "amount", label: "Amount", valueType: "number"}],
        default_view: %{density: "compact", fontSize: 13},
        event: "columns.event",
        target: "#list"
      )

    root = LazyHTML.from_document(html) |> LazyHTML.query("#orders-columns")
    assert ["DuskmoonDataGrid"] = LazyHTML.attribute(root, "phx-hook")
    assert ["columns.event"] = LazyHTML.attribute(root, "data-event")
    assert ["#list"] = LazyHTML.attribute(root, "data-target")
    assert [snapshot] = LazyHTML.attribute(root, "data-initial")

    assert JSON.decode!(snapshot) == %{
             "columnSettingsOnly" => true,
             "columns" => [
               %{
                 "id" => "amount",
                 "field" => "amount",
                 "label" => "Amount",
                 "valueType" => "number"
               }
             ],
             "defaultView" => %{"density" => "compact", "fontSize" => 13},
             "view" => %{},
             "schemaVersion" => 1
           }

    assert ["ignore"] =
             root |> LazyHTML.query("#orders-columns-mount") |> LazyHTML.attribute("phx-update")
  end

  test "standalone filter submissions preserve false and 0 and reset the page" do
    q = %{"pageIndex" => 2, "filters" => [], "keyword" => "Ａ"}

    cols = [
      %{"id" => "on", "filter" => %{}, "valueType" => "boolean"},
      %{"id" => "n", "filter" => %{}, "valueType" => "number"}
    ]

    assert {:ok, %{"pageIndex" => 0, "filters" => [%{"value" => false}]} = next} =
             apply_input(
               q,
               %{
                 "action" => "filter",
                 "columnId" => "on",
                 "operator" => "eq",
                 "value" => "false"
               },
               cols
             )

    assert {:ok, %{"filters" => [_, %{"value" => [lo, nil]}]}} =
             apply_input(
               next,
               %{
                 "action" => "filter",
                 "columnId" => "n",
                 "operator" => "range",
                 "from" => "0",
                 "through" => ""
               },
               cols
             )

    assert lo == 0

    assert {:error, :invalid_filter} =
             apply_input(
               q,
               %{
                 "action" => "filter",
                 "columnId" => "unknown",
                 "operator" => "eq",
                 "value" => "1"
               },
               cols
             )

    assert {:error, :invalid_filter} =
             apply_input(
               q,
               %{
                 "action" => "filter",
                 "columnId" => "n",
                 "operator" => "range",
                 "from" => "3",
                 "through" => "1"
               },
               cols
             )

    assert {:ok, %{"keyword" => "", "filters" => [], "pageIndex" => 0}} =
             apply_input(next, %{"action" => "clear"}, cols)
  end

  test "standalone filters only accept configured comparisons and retain timestamp offsets" do
    query = %{"pageIndex" => 2, "filters" => []}

    columns = [
      %{"id" => "amount", "valueType" => "number", "filter" => %{"operators" => ["gt"]}},
      %{"id" => "updated", "valueType" => "timestamp", "filter" => %{"operators" => ["lte"]}}
    ]

    amount = %{"action" => "filter", "columnId" => "amount", "operator" => "gt", "value" => "2.5"}

    assert {:ok, %{"pageIndex" => 0, "filters" => [%{"operator" => "gt", "value" => 2.5}]}} =
             apply_input(query, amount, columns)

    assert {:error, :invalid_filter} =
             apply_input(query, %{amount | "operator" => "gte"}, columns)

    timestamp = "2026-11-29T12:00:00.500+05:30"
    updated = %{"action" => "filter", "columnId" => "updated", "operator" => "lte", "value" => timestamp}

    assert {:ok, %{"filters" => [%{"operator" => "lte", "value" => ^timestamp}]}} =
             apply_input(query, updated, columns)

    assert {:error, :invalid_filter} =
             apply_input(query, %{updated | "value" => "2026-11-29T12:00:00"}, columns)
  end

  test "filter chips can render separately or inside the filters by default" do
    rule = %{"columnId" => "active", "operator" => "eq", "value" => false}
    query = %{"keyword" => "中文", "filters" => [rule], "pageIndex" => 2}
    attributes = [query: query, event: "apply-query", target: "#owner"]

    embedded_attributes = [id: "filters", columns: []] ++ attributes

    default_filters =
      render_component(&dm_grid_filters/1, embedded_attributes) |> LazyHTML.from_document()

    assert default_filters
           |> LazyHTML.query("#filters #filters-chips button")
           |> LazyHTML.text() =~ "Remove search 中文"

    detached_filters =
      render_component(&dm_grid_filters/1, [show_chips: false] ++ embedded_attributes)
      |> LazyHTML.from_document()

    assert detached_filters |> LazyHTML.query("#filters .data-grid-chips") |> Enum.empty?()

    standalone =
      render_component(&dm_grid_filter_chips/1, [id: "applied"] ++ attributes)
      |> LazyHTML.from_document()

    assert ["keyword", "remove", "clear", "reset"] =
             standalone
             |> LazyHTML.query(
               "#applied form[phx-submit=apply-query][phx-target='#owner'] input[name=action]"
             )
             |> LazyHTML.attribute("value")

    assert [""] =
             standalone
             |> LazyHTML.query("#applied input[name=keyword]")
             |> LazyHTML.attribute("value")

    assert {:ok, %{"keyword" => "", "filters" => [^rule], "pageIndex" => 0}} =
             apply_input(query, %{"action" => "keyword", "keyword" => ""}, [])
  end

  test "native keyword and filter actions preserve the page on unchanged normalized state" do
    first = %{"columnId" => "name", "operator" => "eq", "value" => "Anna"}
    second = %{"columnId" => "en", "operator" => "eq", "value" => false}
    query = %{"keyword" => "中文", "filters" => [first, second], "pageIndex" => 2}

    columns = [
      %{"id" => "name", "filter" => %{}, "valueType" => "text"},
      %{"id" => "en", "filter" => %{}, "valueType" => "boolean"}
    ]

    assert {:ok, ^query} =
             apply_input(query, %{"action" => "keyword", "keyword" => "  中文 "}, columns)

    assert {:ok, %{"keyword" => "Ａ", "pageIndex" => 0}} =
             apply_input(query, %{"action" => "keyword", "keyword" => "  Ａ  "}, columns)

    input = Map.put(first, "action", "filter")
    assert {:ok, ^query} = apply_input(query, input, columns)

    assert {:ok, %{"filters" => [%{"value" => "Béla"}, ^second], "pageIndex" => 0}} =
             apply_input(query, Map.put(input, "value", "Béla"), columns)

    empty = %{"keyword" => "", "filters" => [], "pageIndex" => 2}
    assert {:ok, ^empty} = apply_input(empty, %{"action" => "clear"}, columns)
  end

  test "native timestamp filters enforce the v1 calendar, zone and millisecond grammar" do
    query = %{"keyword" => "", "filters" => [], "pageIndex" => 3}
    columns = [%{"id" => "time", "filter" => %{}, "valueType" => "timestamp"}]
    input = %{"action" => "filter", "columnId" => "time", "operator" => "eq"}
    valid = "2026-11-01T08:00:00.123+08:00"

    assert {:ok, %{"filters" => [%{"value" => ^valid}], "pageIndex" => 0}} =
             apply_input(query, Map.put(input, "value", valid), columns)

    for invalid <- [
          "2026-11-01T08:00:00.1234+08:00",
          "2026-11-01T08:00:00",
          "2026-02-29T08:00:00Z"
        ] do
      assert {:error, :invalid_filter} =
               apply_input(query, Map.put(input, "value", invalid), columns)
    end
  end
end
