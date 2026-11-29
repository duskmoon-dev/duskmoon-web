defmodule DuskmoonPhoenix.Component.DataEntry.DatetimePickerTest do
  use ExUnit.Case, async: true

  import DuskmoonPhoenix.Component.DataEntry.DatetimePicker
  import Phoenix.LiveViewTest

  test "single date-time uses the field name, label and stable input ID before hydration" do
    field =
      Phoenix.Component.to_form(%{"starts_at" => "2026-11-29T09:30:00"}, as: "event")[:starts_at]

    html =
      render_component(&dm_datetime_picker/1, %{
        field: field,
        label: "Departure",
        precision: "minute",
        form: "schedule",
        required: true,
        min: ~N[2026-11-29 08:00:00],
        max: ~N[2026-11-29 18:00:00]
      })
      |> LazyHTML.from_fragment()

    picker = LazyHTML.query(html, "#event_starts_at-picker")
    assert LazyHTML.attribute(picker, "phx-hook") == ["DuskmoonDateTimePicker"]
    assert LazyHTML.attribute(picker, "phx-update") == []

    renderer = LazyHTML.query(picker, "[data-dm-datetime-renderer]")
    assert LazyHTML.attribute(renderer, "phx-update") == ["ignore"]
    input = LazyHTML.query(renderer, "input#event_starts_at[required]")
    assert LazyHTML.attribute(input, "type") == ["datetime-local"]
    assert LazyHTML.attribute(input, "name") == ["event[starts_at]"]
    assert LazyHTML.attribute(input, "form") == ["schedule"]
    assert LazyHTML.attribute(input, "step") == ["60"]
    assert LazyHTML.attribute(input, "value") == ["2026-11-29T09:30:00"]
    assert LazyHTML.attribute(input, "min") == ["2026-11-29T08:00:00"]
    assert LazyHTML.attribute(input, "max") == ["2026-11-29T18:00:00"]
    assert LazyHTML.attribute(input, "aria-label") == ["Departure"]

    assert %{
             "value" => "2026-11-29T09:30:00",
             "precision" => "minute",
             "input" => %{
               "id" => "event_starts_at",
               "name" => "event[starts_at]",
               "required" => true,
               "form" => "schedule"
             }
           } = read_options(picker)
  end

  test "range renders independent fields and serializes calendar-relative and fixed presets" do
    html =
      render_component(&dm_datetime_range_picker/1, %{
        id: "report-range",
        start_name: "report[start]",
        end_name: "report[end]",
        start_value: ~N[2026-11-29 21:30:00.120],
        end_value: "2026-11-30T02:00:00",
        start_label: "From",
        end_label: "To",
        disabled: true,
        presets: [
          %{label: "7 days", value: %{days: 7}},
          %{label: "Yesterday", value: %{days: 1, days_ago: 1}},
          %{label: "Maintenance", value: [~N[2026-11-29 21:30:00], ~N[2026-11-30 02:00:00]]}
        ]
      })
      |> LazyHTML.from_fragment()

    inputs = LazyHTML.query(html, "input[disabled]")
    assert LazyHTML.attribute(inputs, "name") == ["report[start]", "report[end]"]
    assert LazyHTML.attribute(inputs, "aria-label") == ["From", "To"]
    assert LazyHTML.attribute(inputs, "value") == ["2026-11-29T21:30:00", "2026-11-30T02:00:00"]

    assert %{
             "range" => true,
             "disabled" => true,
             "value" => ["2026-11-29T21:30:00", "2026-11-30T02:00:00"],
             "presets" => [
               %{"label" => "7 days", "value" => %{"days" => 7, "daysAgo" => 0}},
               %{"label" => "Yesterday", "value" => %{"days" => 1, "daysAgo" => 1}},
               %{
                 "label" => "Maintenance",
                 "value" => ["2026-11-29T21:30:00", "2026-11-30T02:00:00"]
               }
             ]
           } = read_options(LazyHTML.query(html, "#report-range"))
  end

  test "date picker uses date constraints, dates and fixed presets" do
    html =
      render_component(&dm_date_picker/1, %{
        id: "departure",
        name: "trip[departure]",
        value: ~D[2026-11-29],
        min: ~D[2026-11-01],
        max: "2026-12-31",
        presets: [%{label: "Departure", value: ~D[2026-11-30]}]
      })
      |> LazyHTML.from_fragment()

    input = LazyHTML.query(html, "input[type=date][name='trip[departure]']")
    assert LazyHTML.attribute(input, "value") == ["2026-11-29"]
    assert LazyHTML.attribute(input, "min") == ["2026-11-01"]
    assert LazyHTML.attribute(input, "max") == ["2026-12-31"]
    assert LazyHTML.attribute(input, "step") == []

    assert %{
             "mode" => "date",
             "value" => "2026-11-29",
             "presets" => [%{"label" => "Departure", "value" => "2026-11-30"}]
           } = read_options(LazyHTML.query(html, "#departure"))
  end

  test "date range keeps both form-field names and configures local calendar shortcuts" do
    form = Phoenix.Component.to_form(%{"from" => "2026-11-23", "to" => "2026-11-29"}, as: :trip)

    html =
      render_component(&dm_date_range_picker/1, %{
        start_field: form[:from],
        end_field: form[:to],
        presets: [%{label: "Yesterday", value: %{days: 1, days_ago: 1}}]
      })
      |> LazyHTML.from_fragment()

    inputs = LazyHTML.query(html, "input[type=date]")
    assert LazyHTML.attribute(inputs, "id") == ["trip_from", "trip_to"]
    assert LazyHTML.attribute(inputs, "name") == ["trip[from]", "trip[to]"]
    assert LazyHTML.attribute(inputs, "value") == ["2026-11-23", "2026-11-29"]

    assert %{
             "mode" => "date",
             "range" => true,
             "value" => ["2026-11-23", "2026-11-29"],
             "presets" => [%{"label" => "Yesterday", "value" => %{"days" => 1, "daysAgo" => 1}}]
           } = read_options(LazyHTML.query(html, "#trip_from-picker"))
  end

  test "time picker configures the display separately from the native field value" do
    html =
      render_component(&dm_time_picker/1, %{
        id: "opening-time",
        name: "office[opens_at]",
        value: ~T[13:30:00.452],
        min: ~T[09:00:00],
        precision: "minute",
        use_12_hours: true,
        format: "h:mm A"
      })
      |> LazyHTML.from_fragment()

    input = LazyHTML.query(html, "input[type=time][name='office[opens_at]']")
    assert LazyHTML.attribute(input, "value") == ["13:30:00"]
    assert LazyHTML.attribute(input, "min") == ["09:00:00"]
    assert LazyHTML.attribute(input, "step") == ["60"]

    assert %{
             "mode" => "time",
             "value" => "13:30:00",
             "precision" => "minute",
             "use12Hours" => true,
             "timeFormat" => "h:mm A"
           } = read_options(LazyHTML.query(html, "#opening-time"))
  end

  test "time range uses two independently named native time fields" do
    html =
      render_component(&dm_time_range_picker/1, %{
        id: "office-hours",
        start_name: "office[opens_at]",
        end_name: "office[closes_at]",
        start_value: ~T[09:30:00],
        end_value: ~T[18:00:00],
        form: "office",
        required: true
      })
      |> LazyHTML.from_fragment()

    inputs = LazyHTML.query(html, "input[type=time][required][form=office]")
    assert LazyHTML.attribute(inputs, "name") == ["office[opens_at]", "office[closes_at]"]
    assert LazyHTML.attribute(inputs, "value") == ["09:30:00", "18:00:00"]
    assert LazyHTML.attribute(inputs, "step") == ["1", "1"]

    assert %{"mode" => "time", "range" => true, "value" => ["09:30:00", "18:00:00"]} =
             read_options(LazyHTML.query(html, "#office-hours"))
  end

  test "an incomplete time range keeps its filled endpoint when enhanced" do
    html =
      render_component(&dm_time_range_picker/1, %{
        id: "office-hours",
        start_value: ~T[09:30:00]
      })
      |> LazyHTML.from_fragment()

    assert %{"value" => ["09:30:00", ""]} = read_options(LazyHTML.query(html, "#office-hours"))
  end

  defp read_options(picker) do
    [options] = LazyHTML.attribute(picker, "data-dm-datetime-options")
    Jason.decode!(options)
  end
end
