defmodule Storybook.DataDisplay.DataGrid do
  use PhoenixStorybook.Story, :example

  alias DuskmoonStorybookWeb.Components.DataGridLive

  def doc do
    """
    Select and edit orders, scroll the pinned ledger, and try the loading, empty, and error states. Search, filter and sort the server-paged order book below the examples. Fail the next request to try Retry.
    Open [the standalone LiveView](/components/data-display/data-grid) to keep the active grid mounted during a reconnection.
    """
  end

  @impl true
  defdelegate mount(params, session, socket), to: DataGridLive

  @impl true
  defdelegate render(assigns), to: DataGridLive

  @impl true
  defdelegate handle_event(event, data, socket), to: DataGridLive

  @impl true
  defdelegate handle_info(message, socket), to: DataGridLive
end
