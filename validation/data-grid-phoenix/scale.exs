defmodule GridScaleConsumer.Page do
  use Phoenix.LiveView

  import DuskmoonPhoenix.Component.DataDisplay.DataGrid

  def mount(%{"count" => count}, _session, socket) when count in ["10000", "100000"] do
    %{"columns" => columns, "rows" => rows} = :persistent_term.get({__MODULE__, count})

    {:ok,
     assign(socket,
       columns: columns,
       rows: rows,
       count: String.to_integer(count),
       sync_count: 0,
       query_count: 0,
       event_count: 0,
       request: nil,
       instance: nil
     )}
  end

  def render(assigns) do
    ~H"""
    <main>
      <h1>Packaged Phoenix DataGrid</h1>
      <button phx-click="locate_middle" disabled={is_nil(@request)}>Locate middle record</button>
      <.dm_data_grid
        id="packed-scale"
        columns={@columns}
        rows={@rows}
        mode="client"
        default_query={%{pageSize: @count}}
        virtual={%{height: 440, overscan: 5}}
      />
      <output id="events" data-sync={@sync_count} data-query={@query_count} data-total={@event_count} />
    </main>
    """
  end

  def handle_event(
        "data_grid.event",
        %{"id" => "packed-scale", "type" => "sync", "instanceId" => instance} = request,
        socket
      )
      when is_binary(instance) do
    {:noreply,
     socket
     |> assign(:instance, instance)
     |> assign(:request, request)
     |> update(:sync_count, &(&1 + 1))
     |> update(:event_count, &(&1 + 1))}
  end

  def handle_event(
        "data_grid.event",
        %{"id" => "packed-scale", "type" => type, "instanceId" => instance} = request,
        %{assigns: %{instance: instance}} = socket
      ) do
    socket = update(socket, :event_count, &(&1 + 1))
    if type == "query" do
      {:noreply, socket |> assign(:request, request) |> update(:query_count, &(&1 + 1))}
    else
      {:noreply, socket}
    end
  end

  def handle_event("locate_middle", _, socket) do
    row_id = "row-#{div(socket.assigns.count, 2)}"
    {:noreply, scroll_to_row(socket, socket.assigns.request, row_id)}
  end
end

defmodule GridScaleConsumer.Layout do
  use Phoenix.Component

  def root(assigns) do
    ~H"""
    <!DOCTYPE html>
    <html lang="en" data-theme="sunshine">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="csrf-token" content={Plug.CSRFProtection.get_csrf_token()} />
        <link rel="icon" href="data:," />
        <link rel="stylesheet" href="/assets/phoenix.css" />
        <link rel="stylesheet" href="/assets/react.css" />
        <script type="module" src="/assets/app.js"></script>
        <title>Packaged Phoenix DataGrid scale fixture</title>
      </head>
      <body>{@inner_content}</body>
    </html>
    """
  end
end

defmodule GridScaleConsumer.Router do
  use Phoenix.Router
  import Phoenix.LiveView.Router

  pipeline :browser do
    plug(:accepts, ["html"])
    plug(:fetch_session)
    plug(:put_root_layout, html: {GridScaleConsumer.Layout, :root})
    plug(:protect_from_forgery)
  end

  scope "/" do
    pipe_through(:browser)
    live("/:count", GridScaleConsumer.Page)
  end
end

defmodule GridScaleConsumer.Endpoint do
  use Phoenix.Endpoint, otp_app: :native_consumer

  @session [store: :cookie, key: "_duskmoon_grid_scale", signing_salt: "grid-scale-session"]
  socket("/live", Phoenix.LiveView.Socket, websocket: [connect_info: [session: @session]])

  plug(:respond_ready)
  plug(Plug.Static, at: "/assets", from: Path.expand("public"))
  plug(Plug.Session, @session)
  plug(GridScaleConsumer.Router)

  defp respond_ready(%Plug.Conn{request_path: "/ready"} = conn, _opts),
    do: conn |> Plug.Conn.send_resp(200, "ready") |> Plug.Conn.halt()

  defp respond_ready(conn, _opts), do: conn
end

for count <- ["10000", "100000"] do
  data = File.read!("scale-#{count}.json") |> JSON.decode!()
  :persistent_term.put({GridScaleConsumer.Page, count}, data)
end

port = System.fetch_env!("PORT") |> String.to_integer()

Application.put_env(:native_consumer, GridScaleConsumer.Endpoint,
  server: true,
  url: [host: "127.0.0.1", port: port],
  http: [ip: {127, 0, 0, 1}, port: port],
  adapter: Bandit.PhoenixAdapter,
  pubsub_server: GridScaleConsumer.PubSub,
  live_view: [signing_salt: "grid-scale-live"],
  secret_key_base: String.duplicate("duskmoon-scale-consumer", 5)
)

{:ok, _} =
  Supervisor.start_link(
    [{Phoenix.PubSub, name: GridScaleConsumer.PubSub}, GridScaleConsumer.Endpoint],
    strategy: :one_for_one
  )

Process.sleep(:infinity)
