defmodule Storybook.DataEntry.DateTimeSchemaForm do
  use PhoenixStorybook.Story, :example

  alias DuskmoonStorybookWeb.Components.DateTimeSchemaFormLive

  def doc,
    do: "A JSON Schema form with a date, time, local date-time, and quick date-time ranges."

  @impl true
  def mount(_, _, socket), do: {:ok, assign(socket, submitted: nil)}

  @impl true
  def render(assigns) do
    ~H"""
    <DateTimeSchemaFormLive.schedule_demo submitted={@submitted} />
    """
  end

  @impl true
  defdelegate handle_event(event, params, socket), to: DateTimeSchemaFormLive
end
