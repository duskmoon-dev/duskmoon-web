defmodule DuskmoonStorybookWeb.Components.DateTimeSchemaFormLive do
  @moduledoc "Interactive JSON Schema form with date and time pickers."

  use DuskmoonStorybookWeb, :live_view

  @impl true
  def mount(_params, _session, socket) do
    {:ok,
     assign(socket,
       active_menu: "data-entry-date-time-schema-form",
       page_title: "Date-time Schema Form",
       submitted: nil
     )}
  end

  @impl true
  def render(assigns) do
    ~H"""
    <div class="w-full max-w-7xl p-4 md:p-8">
      <.dm_breadcrumb class="mb-6">
        <:crumb to={~p"/components"}>Components</:crumb>
        <:crumb>Data Entry</:crumb>
        <:crumb>Date-time Schema Form</:crumb>
      </.dm_breadcrumb>

      <h1 class="mb-8 text-4xl font-bold tracking-tight">Date-time Schema Form</h1>
      <.schedule_demo submitted={@submitted} />
    </div>
    """
  end

  attr :submitted, :map, default: nil

  @doc "Renders the schedule example shared by Components and Storybook."
  def schedule_demo(assigns) do
    assigns = assign(assigns, :schema, schedule_schema())

    ~H"""
    <section class="max-w-2xl p-6 bg-surface text-on-surface">
      <h2 class="text-xl font-bold">Schedule</h2>
      <p class="mt-2 text-sm">
        Apply a date, time, date-time, or quick range, then submit the form to see the local values.
        The server rejects midnight on November 29, 2026 as a reserved start time.
      </p>
      <.dm_react_form
        id="date-time-schema-form"
        schema={@schema}
        phx-submit="save-schedule"
        class="mt-4"
      />
      <h3 class="mt-4 text-sm font-semibold">Last submitted JSON</h3>
      <pre
        id="date-time-schema-result"
        aria-live="polite"
        class="overflow-auto rounded bg-surface-container p-4"
      >{if @submitted, do: Jason.encode!(@submitted, pretty: true), else: "No submission yet"}</pre>
    </section>
    """
  end

  @impl true
  def handle_event(
        "save-schedule",
        %{"values" => %{"starts_at" => "2026-11-29T00:00:00"}},
        socket
      ) do
    {:reply, %{status: "error", errors: %{"/starts_at" => "This start time is reserved."}},
     socket}
  end

  def handle_event("save-schedule", %{"values" => values}, socket) do
    {:reply, %{status: "ok", message: "Schedule saved"}, assign(socket, :submitted, values)}
  end

  defp schedule_schema do
    %{
      "type" => "object",
      "required" => ["starts_at", "activity"],
      "properties" => %{
        "date" => %{
          "type" => "string",
          "title" => "Date",
          "default" => "2026-11-29",
          "x-widget" => "date-picker"
        },
        "time" => %{
          "type" => "string",
          "title" => "Time",
          "default" => "09:30:00",
          "x-widget" => "time-picker"
        },
        "starts_at" => %{
          "type" => "string",
          "title" => "Starts at",
          "default" => "2026-11-29T09:30:00",
          "x-widget" => "date-time-picker"
        },
        "activity" => %{
          "type" => "array",
          "title" => "Activity range",
          "items" => %{"type" => "string"},
          "minItems" => 2,
          "maxItems" => 2,
          "x-widget" => "date-time-range-picker",
          "x-widget-options" => %{
            "presets" =>
              Enum.map([100, 30, 15, 7, 3], &%{label: "#{&1} days", value: %{days: &1}}) ++
                [
                  %{label: "Yesterday", value: %{days: 1, daysAgo: 1}},
                  %{label: "Today", value: %{days: 1}}
                ]
          }
        }
      }
    }
  end
end
