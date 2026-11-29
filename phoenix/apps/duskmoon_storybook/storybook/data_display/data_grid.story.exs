defmodule Storybook.DataDisplay.DataGrid do
  use PhoenixStorybook.Story, :example

  alias DuskmoonStorybookWeb.Components.DataGridLive

  def doc do
    """
    Search, filter and sort the order book with delayed server pages. Fail the next request to try Retry.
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
