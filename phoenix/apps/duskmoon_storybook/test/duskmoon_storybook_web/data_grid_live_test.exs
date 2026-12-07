defmodule DuskmoonStorybookWeb.DataGridLiveTest do
  use DuskmoonStorybookWeb.ConnCase, async: true
  import Phoenix.LiveViewTest

  @page %{"keyword" => "", "filters" => [], "sorting" => [], "pageIndex" => 1, "pageSize" => 20}
  defp request(id, query) do
    %{
      "id" => "order-book",
      "instanceId" => "browser",
      "requestId" => id,
      "type" => "query",
      "value" => query
    }
  end

  test "presents the order grid before the optional demo controls", %{conn: conn} do
    {:ok, view, html} = live(conn, "/components/data-display/data-grid")

    assert has_element?(
             view,
             ~s|#demo-mobile-menu[aria-controls="components-sidebar"][aria-expanded=false]|
           )

    assert has_element?(view, "#orders-heading", "Orders")
    assert has_element?(view, "#order-book-count", "125 orders")

    assert has_element?(
             view,
             ~s|[aria-label="Order actions"] button[aria-label=Add]:not([disabled])|
           )

    assert has_element?(view, ~s|[aria-label="Order actions"] button[aria-label=Edit][disabled]|)

    assert has_element?(
             view,
             ~s|[aria-label="Order actions"] button[aria-label=Delete][disabled]|
           )

    assert has_element?(view, "#order-grid-demo-controls:not([open]) > summary", "Demo controls")
    assert has_element?(view, "#order-book-panel + #order-grid-demo-controls")

    [snapshot] =
      html
      |> LazyHTML.from_document()
      |> LazyHTML.query("#order-book")
      |> LazyHTML.attribute("data-initial")

    assert %{
             "selection" => %{"rowIds" => []},
             "rowActions" => [
               %{"name" => "open"},
               %{"name" => "edit", "icon" => "edit"},
               %{"name" => "delete", "icon" => "delete"}
             ],
             "virtual" => %{"height" => "clamp(21rem, 62dvh, 48rem)"},
             "columns" => [
               %{"field" => "id", "pin" => "left", "renderer" => "order-reference"},
               %{"field" => "customer"},
               %{"field" => "amount", "align" => "right", "renderer" => "order-amount"},
               %{"field" => "paid", "renderer" => "order-payment"}
             ]
           } = JSON.decode!(snapshot)
  end

  test "renders independent Orders, ledger, loading and result examples", %{conn: conn} do
    {:ok, _, html} = live(conn, "/components/data-display/data-grid")
    document = LazyHTML.from_document(html)

    config = fn id ->
      [json] = document |> LazyHTML.query("#orders-#{id}") |> LazyHTML.attribute("data-initial")
      JSON.decode!(json)
    end

    primary = config.("orders")
    assert length(primary["rows"]) == 50
    assert %{"density" => "compact", "fontSize" => 13} = primary["defaultView"]
    assert %{"pageIndex" => 1, "pageSize" => 10} = primary["defaultQuery"]
    assert Enum.map(primary["toolbarActions"], & &1["name"]) == ~w(edit delete add)
    ledger = config.("ledger")
    assert length(ledger["rows"]) == 150
    assert ledger["scrollable"]

    assert Enum.map(Enum.filter(ledger["columns"], & &1["pin"]), &{&1["id"], &1["pin"]}) == [
             {"order", "left"},
             {"customer", "left"},
             {"payment", "right"}
           ]

    assert %{"rows" => [], "loading" => true, "defaultQuery" => %{"pageIndex" => 0}} =
             config.("initial")

    assert %{"loading" => true, "pagination" => true, "refreshable" => true, "rows" => [_ | _]} =
             config.("refreshing")

    assert config.("empty")["emptyContent"] == "add-order"
    assert config.("error")["errorContent"] == "order-error"
  end

  test "add an order through the empty grid and refresh the primary grid", %{conn: conn} do
    {:ok, view, _} = live(conn, "/components/data-display/data-grid")

    send_event = fn id, request, type, value ->
      view
      |> with_target("##{id}-example")
      |> render_hook("data_grid.event", %{
        "id" => id,
        "instanceId" => "browser",
        "requestId" => request,
        "type" => type,
        "value" => value
      })
    end

    send_event.("orders-empty", 1, "sync", nil)

    assert_push_event(view, "data_grid.update", %{
      id: "orders-empty",
      requestId: 1,
      props: %{rows: []}
    })

    send_event.("orders-empty", 1, "toolbar", %{"action" => "add"})

    view
    |> element("#orders-empty-form")
    |> render_submit(%{"customer" => "New customer", "amount" => "12.50", "paid" => "true"})

    assert_push_event(view, "data_grid.update", %{
      id: "orders-empty",
      requestId: 1,
      props: %{rows: [%{"customer" => "New customer", "amount" => 12.5}]}
    })

    send_event.("orders-orders", 1, "sync", nil)
    send_event.("orders-orders", 2, "refresh", nil)

    assert_push_event(view, "data_grid.update", %{
      requestId: 2,
      props: %{loading: true, rows: [_ | _]}
    })

    assert_push_event(
      view,
      "data_grid.update",
      %{requestId: 2, props: %{loading: false, rows: [_ | _]}},
      1500
    )
  end

  test "add, edit and confirmed delete refresh the active query using the local records", %{
    conn: conn
  } do
    {:ok, view, _} = live(conn, "/components/data-display/data-grid")
    render_hook(view, "data_grid.event", request(2, @page))
    assert_push_event(view, "data_grid.update", %{requestId: 2}, 1000)

    view |> element("button[phx-click=add_order][aria-label=Add]") |> render_click()
    assert has_element?(view, "#order-details-1 h2", "Add order")

    order = %{"customer" => "Harvest Market", "amount" => "12.45", "paid" => "true"}

    save = fn version, params ->
      view
      |> element("#order-form")
      |> render_submit(%{"version" => version, "order" => params})
    end

    save.("1", %{order | "amount" => "9.123"})
    assert has_element?(view, "#order-form [role=alert]", "up to two decimal places")

    # The scheduled page was calculated before the mutation. The save uses the
    # current request and a newer revision so the old count cannot win.
    render_hook(view, "data_grid.event", request(3, @page))
    save.("1", order)

    assert_push_event(view, "data_grid.update", %{
      requestId: 3,
      revision: refreshed,
      props: %{rowCount: 126, query: @page}
    })

    assert_push_event(
      view,
      "data_grid.update",
      %{
        requestId: 3,
        revision: delayed,
        props: %{rowCount: 125}
      },
      1000
    )

    assert delayed < refreshed
    assert has_element?(view, "#order-book-count", "126 orders")

    search = %{@page | "pageIndex" => 0, "keyword" => "Harvest Market"}
    render_hook(view, "data_grid.event", request(4, search))

    assert_push_event(
      view,
      "data_grid.update",
      %{
        requestId: 4,
        props: %{rows: [%{"id" => 126, "amount" => 12.45, "paid" => true}], rowCount: 1}
      },
      1000
    )

    row_action = fn action ->
      render_hook(view, "data_grid.event", %{
        "id" => "order-book",
        "instanceId" => "browser",
        "requestId" => 4,
        "type" => "row",
        "value" => %{"rowId" => "126", "action" => action}
      })
    end

    row_action.("edit")
    assert has_element?(view, "#order-details-2 h2", "Edit order #0126")
    save.("2", %{order | "amount" => "17.75", "paid" => "false"})

    assert_push_event(view, "data_grid.update", %{
      requestId: 4,
      props: %{rows: [%{"id" => 126, "amount" => 17.75, "paid" => false}], rowCount: 1}
    })

    row_action.("delete")
    view |> element("#order-details-3 button[phx-click=cancel_order]", "Cancel") |> render_click()
    refute has_element?(view, "#order-details-3")
    assert has_element?(view, "#order-book-count", "1 order")

    row_action.("delete")
    assert has_element?(view, "#order-details-4 h2", "Delete order #0126")
    view |> element("#delete-order-form") |> render_submit(%{"version" => "4"})
    assert_push_event(view, "data_grid.update", %{requestId: 4, props: %{rows: [], rowCount: 0}})
    assert has_element?(view, "#order-notice", "Order #0126 deleted.")

    render_hook(view, "data_grid.event", request(5, @page))
    assert_push_event(view, "data_grid.update", %{requestId: 5, props: %{rowCount: 125}}, 1000)
  end

  test "bulk actions span pages, leave omitted values intact, and clear only deleted selections",
       %{
         conn: conn
       } do
    {:ok, view, _} = live(conn, "/components/data-display/data-grid")
    first_page = %{@page | "pageIndex" => 0}
    render_hook(view, "data_grid.event", request(2, first_page))
    assert_push_event(view, "data_grid.update", %{requestId: 2}, 1000)

    select = fn id, row_ids ->
      render_hook(view, "data_grid.event", %{
        "id" => "order-book",
        "instanceId" => "browser",
        "requestId" => id,
        "type" => "selection",
        "value" => %{"rowIds" => row_ids}
      })
    end

    select.(3, ["1"])

    assert_push_event(view, "data_grid.update", %{
      requestId: 3,
      props: %{selection: %{rowIds: ["1"]}}
    })

    assert has_element?(view, "button[phx-click=edit_selected_orders]:not([disabled])")
    assert has_element?(view, "button[phx-click=delete_selected_orders]:not([disabled])")

    render_hook(view, "data_grid.event", request(4, @page))
    assert_push_event(view, "data_grid.update", %{requestId: 4}, 1000)
    select.(5, ["1", "24", "unknown", "24"])

    assert_push_event(view, "data_grid.update", %{
      requestId: 5,
      props: %{selection: %{rowIds: ["1", "24"]}}
    })

    view |> element("button[phx-click=edit_selected_orders]") |> render_click()
    assert has_element?(view, "#order-details-1 h2", "Edit 2 orders")
    assert has_element?(view, ~s(#order_paid option[value=""]), "Unchanged")

    save = fn version, fields ->
      view |> element("#order-form") |> render_submit(%{"version" => version, "order" => fields})
    end

    save.("stale", %{"amount" => "42"})
    assert has_element?(view, "#order-details-1")
    save.("1", %{"customer" => "", "amount" => "", "paid" => ""})
    assert has_element?(view, "#order-form [role=alert]", "Enter at least one change.")
    refute_push_event(view, "data_grid.update", %{requestId: 4})

    save.("1", %{"customer" => "", "amount" => "0", "paid" => ""})

    assert_push_event(view, "data_grid.update", %{
      requestId: 4,
      props: %{rows: second_rows, selection: %{rowIds: ["1", "24"]}}
    })

    assert Enum.find(second_rows, &(&1["id"] == 24)) == %{
             "id" => 24,
             "customer" => "Kim",
             "amount" => 0.0,
             "paid" => true
           }

    render_hook(view, "data_grid.event", request(6, first_page))

    assert_push_event(
      view,
      "data_grid.update",
      %{requestId: 6, props: %{rows: [first_order | _]}},
      1000
    )

    assert first_order == %{"id" => 1, "customer" => "Lin 上海", "amount" => 0.0, "paid" => false}

    view |> element("button[phx-click=delete_selected_orders]") |> render_click()
    assert has_element?(view, "#order-details-2 h2", "Delete 2 orders")
    assert has_element?(view, "#order-details-2 li", "#0001 · Lin 上海")
    assert has_element?(view, "#order-details-2 li", "#0024 · Kim")
    view |> element("#order-details-2 button[phx-click=cancel_order]") |> render_click()
    assert has_element?(view, "#order-book-count", "125 orders")

    view |> element("button[phx-click=delete_selected_orders]") |> render_click()
    select.(7, ["1", "24", "25"])

    assert_push_event(view, "data_grid.update", %{
      requestId: 7,
      revision: 0,
      props: %{selection: %{rowIds: ["1", "24", "25"]}}
    })

    view |> element("#delete-order-form") |> render_submit(%{"version" => "3"})

    assert_push_event(view, "data_grid.update", %{
      requestId: 7,
      revision: 1,
      props: %{selection: %{rowIds: ["25"]}}
    })

    assert_push_event(view, "data_grid.update", %{
      requestId: 6,
      props: %{rowCount: 123, selection: %{rowIds: ["25"]}}
    })

    assert has_element?(view, "#order-notice", "2 orders deleted.")
    assert has_element?(view, "button[phx-click=delete_selected_orders]:not([disabled])")

    select.(8, ["1", "24"])

    assert_push_event(view, "data_grid.update", %{
      requestId: 8,
      props: %{selection: %{rowIds: []}}
    })

    assert has_element?(view, "button[phx-click=edit_selected_orders][disabled]")
    assert has_element?(view, "button[phx-click=delete_selected_orders][disabled]")
  end

  test "opening an order uses the loaded rows and current query token", %{conn: conn} do
    {:ok, view, _} = live(conn, "/components/data-display/data-grid")
    render_hook(view, "data_grid.event", request(2, @page))
    assert_push_event(view, "data_grid.update", %{requestId: 2}, 1000)

    row_event = fn request, row_id ->
      render_hook(view, "data_grid.event", %{
        "id" => "order-book",
        "instanceId" => "browser",
        "requestId" => request,
        "type" => "row",
        "value" => %{"rowId" => row_id, "action" => "open"}
      })
    end

    row_event.(1, "21")
    row_event.(2, "1")
    refute has_element?(view, "dialog[id^=order-details-]")

    row_event.(2, "21")
    assert has_element?(view, "#order-details-1 h2", "Order #0021")
    assert has_element?(view, "#order-details-1 dd", "Lin 上海")
    assert has_element?(view, "#order-details-1 dd", "$99.00")
    assert has_element?(view, "#order-details-1 .badge", "Paid")
    assert has_element?(view, "#order-details-1 button[command=close]", "Close")
    assert has_element?(view, "#order-grid-demo-status", "row")

    row_event.(2, "21")
    refute has_element?(view, "#order-details-1")
    assert has_element?(view, "#order-details-2 h2", "Order #0021")
  end

  test "echoes request IDs and preserves the latest page when replies arrive out of order", %{
    conn: conn
  } do
    {:ok, view, _} = live(conn, "/components/data-display/data-grid")
    render_hook(view, "data_grid.event", request(1, %{@page | "keyword" => "Ana"}))
    render_hook(view, "data_grid.event", request(2, @page))

    assert_push_event(
      view,
      "data_grid.update",
      %{requestId: 2, props: %{rowCount: 125, rows: rows}},
      1000
    )

    assert Enum.map(rows, & &1["id"]) == Enum.to_list(21..40)
    assert_push_event(view, "data_grid.update", %{requestId: 1, props: %{rowCount: 25}}, 1000)
    html = render(view)
    assert html =~ "&quot;pageIndex&quot;:1"
  end

  test "pushes a locate command with the current page token", %{conn: conn} do
    {:ok, view, _} = live(conn, "/components/data-display/data-grid")
    render_hook(view, "data_grid.event", request(2, @page))
    assert_push_event(view, "data_grid.update", %{requestId: 2}, 1000)
    render_submit(element(view, "form[phx-submit=locate_row]"), %{"row_id" => "40"})

    assert_push_event(
      view,
      "data_grid.scroll_to_row",
      %{id: "order-book", instanceId: "browser", requestId: 2, rowId: "40"}
    )
  end

  test "a smaller dataset supersedes a delayed result for the same page", %{conn: conn} do
    {:ok, view, _} = live(conn, "/components/data-display/data-grid")
    render_hook(view, "data_grid.event", request(1, @page))
    view |> element("button[phx-click=toggle_record_limit]") |> render_click()

    assert_push_event(view, "data_grid.update", %{
      requestId: 1,
      revision: later,
      props: %{query: @page, rows: [], rowCount: 12}
    })

    assert_push_event(
      view,
      "data_grid.update",
      %{requestId: 1, revision: earlier, props: %{rowCount: 125}},
      1000
    )

    assert earlier < later
    assert render(view) =~ "&quot;rowCount&quot;:12,"
    assert has_element?(view, "#order-book-count", "12 orders")
    first = %{@page | "pageIndex" => 0}
    render_hook(view, "data_grid.event", request(2, first))
    assert_push_event(view, "data_grid.update", %{requestId: 2, props: %{rows: rows}}, 1000)
    assert Enum.map(rows, & &1["id"]) == Enum.to_list(1..12)
  end

  test "rejects an unsupported rule even after a filter empties the result", %{conn: conn} do
    {:ok, view, _} = live(conn, "/components/data-display/data-grid")
    render_hook(view, "data_grid.event", request(2, @page))
    assert_push_event(view, "data_grid.update", %{props: %{query: @page}}, 1000)

    filters = [
      %{"columnId" => "customer", "operator" => "eq", "value" => "nonexistent"},
      %{"columnId" => "unknown", "operator" => "eq", "value" => "any"}
    ]

    render_hook(view, "data_grid.event", request(3, %{@page | "filters" => filters}))

    assert_push_event(
      view,
      "data_grid.update",
      %{requestId: 3, props: %{error: "Unsupported query", query: @page}},
      1000
    )

    render_hook(view, "data_grid.event", request("malformed", @page))
    assert has_element?(view, "#order-book")
  end
end
