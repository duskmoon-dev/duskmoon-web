defmodule DuskmoonPhoenix.Component.DataEntry.DatetimePicker do
  @moduledoc """
  Date and time inputs with a shared calendar and optional range shortcuts.

  Register the native hooks from `duskmoon_phoenix/hooks` to enable the
  calendar, time columns and Apply/Cancel controls. The controls submit
  dates as `YYYY-MM-DD`, times as `HH:mm:ss`, and local date-times as
  `YYYY-MM-DDTHH:mm:ss`. Applications validate values on the server.
  """

  use Phoenix.Component

  @doc """
  Renders a single date-time picker. Accepts an explicit `name` and `value`
  or a Phoenix form field. A stable `id` is required when no field is given.
  """
  @doc type: :component
  attr(:id, :string, default: nil)
  attr(:field, Phoenix.HTML.FormField, default: nil)
  attr(:name, :string, default: nil)
  attr(:value, :any, default: nil)
  attr(:label, :string, default: "Date and time")
  attr(:placeholder, :string, default: nil)
  attr(:precision, :string, default: "second", values: ~w(minute second))
  attr(:min, :any, default: nil)
  attr(:max, :any, default: nil)
  attr(:default_time, :string, default: nil)
  attr(:disabled, :boolean, default: false)
  attr(:required, :boolean, default: false)
  attr(:allow_clear, :boolean, default: true)
  attr(:show_now, :boolean, default: true)
  attr(:form, :string, default: nil)
  attr(:size, :string, default: "md", values: ~w(sm md lg))
  attr(:status, :string, default: nil, values: [nil, "success", "error"])
  attr(:class, :any, default: nil)
  attr(:rest, :global)

  def dm_datetime_picker(assigns), do: single_picker(assigns, "datetime-local")

  @doc """
  Renders start and end date-time fields in a single picker. The field names
  and times are independent, and Apply submits them together.

  Shortcuts accept `%{label: label, value: [start, end]}` for fixed ranges and
  `%{label: label, value: %{days: count, days_ago: offset}}` for whole days in
  the browser's calendar. The offset defaults to zero so the range includes
  today. Named inputs participate in regular forms and LiveView `phx-change`.
  """
  @doc type: :component
  attr(:id, :string, default: nil)
  attr(:start_field, Phoenix.HTML.FormField, default: nil)
  attr(:end_field, Phoenix.HTML.FormField, default: nil)
  attr(:start_name, :string, default: nil)
  attr(:end_name, :string, default: nil)
  attr(:start_value, :any, default: nil)
  attr(:end_value, :any, default: nil)
  attr(:label, :string, default: "Date and time range")
  attr(:start_label, :string, default: "Start date and time")
  attr(:end_label, :string, default: "End date and time")
  attr(:start_placeholder, :string, default: nil)
  attr(:end_placeholder, :string, default: nil)
  attr(:presets, :list, default: [])
  attr(:precision, :string, default: "second", values: ~w(minute second))
  attr(:min, :any, default: nil)
  attr(:max, :any, default: nil)
  attr(:default_time, :any, default: nil)
  attr(:disabled, :boolean, default: false)
  attr(:required, :boolean, default: false)
  attr(:allow_clear, :boolean, default: true)
  attr(:form, :string, default: nil)
  attr(:size, :string, default: "md", values: ~w(sm md lg))
  attr(:status, :string, default: nil, values: [nil, "success", "error"])
  attr(:class, :any, default: nil)
  attr(:rest, :global)

  def dm_datetime_range_picker(assigns), do: range_picker(assigns, "datetime-local")

  @doc "Renders a calendar-only picker for an ISO date string or `Date` struct."
  @doc type: :component
  attr(:id, :string, default: nil)
  attr(:field, Phoenix.HTML.FormField, default: nil)
  attr(:name, :string, default: nil)
  attr(:value, :any, default: nil)
  attr(:label, :string, default: "Date")
  attr(:placeholder, :string, default: nil)
  attr(:min, :any, default: nil)
  attr(:max, :any, default: nil)
  attr(:presets, :list, default: [], doc: "Fixed dates as `%{label: label, value: date}`.")
  attr(:disabled, :boolean, default: false)
  attr(:required, :boolean, default: false)
  attr(:allow_clear, :boolean, default: true)
  attr(:show_now, :boolean, default: true)
  attr(:form, :string, default: nil)
  attr(:size, :string, default: "md", values: ~w(sm md lg))
  attr(:status, :string, default: nil, values: [nil, "success", "error"])
  attr(:class, :any, default: nil)
  attr(:rest, :global)

  def dm_date_picker(assigns), do: single_picker(assigns, "date")

  @doc "Renders two named dates with fixed or calendar-relative shortcuts."
  @doc type: :component
  attr(:id, :string, default: nil)
  attr(:start_field, Phoenix.HTML.FormField, default: nil)
  attr(:end_field, Phoenix.HTML.FormField, default: nil)
  attr(:start_name, :string, default: nil)
  attr(:end_name, :string, default: nil)
  attr(:start_value, :any, default: nil)
  attr(:end_value, :any, default: nil)
  attr(:label, :string, default: "Date range")
  attr(:start_label, :string, default: "Start date")
  attr(:end_label, :string, default: "End date")
  attr(:start_placeholder, :string, default: nil)
  attr(:end_placeholder, :string, default: nil)
  attr(:presets, :list, default: [])
  attr(:min, :any, default: nil)
  attr(:max, :any, default: nil)
  attr(:disabled, :boolean, default: false)
  attr(:required, :boolean, default: false)
  attr(:allow_clear, :boolean, default: true)
  attr(:form, :string, default: nil)
  attr(:size, :string, default: "md", values: ~w(sm md lg))
  attr(:status, :string, default: nil, values: [nil, "success", "error"])
  attr(:class, :any, default: nil)
  attr(:rest, :global)

  def dm_date_range_picker(assigns), do: range_picker(assigns, "date")

  @doc "Renders a clock-only picker for a local time string or `Time` struct."
  @doc type: :component
  attr(:id, :string, default: nil)
  attr(:field, Phoenix.HTML.FormField, default: nil)
  attr(:name, :string, default: nil)
  attr(:value, :any, default: nil)
  attr(:label, :string, default: "Time")
  attr(:placeholder, :string, default: nil)
  attr(:precision, :string, default: "second", values: ~w(minute second))
  attr(:min, :any, default: nil)
  attr(:max, :any, default: nil)
  attr(:default_time, :string, default: nil)
  attr(:format, :string, default: nil, doc: "Time display format, such as `h:mm A`.")
  attr(:use_12_hours, :boolean, default: false)
  attr(:disabled, :boolean, default: false)
  attr(:required, :boolean, default: false)
  attr(:allow_clear, :boolean, default: true)
  attr(:show_now, :boolean, default: true)
  attr(:form, :string, default: nil)
  attr(:size, :string, default: "md", values: ~w(sm md lg))
  attr(:status, :string, default: nil, values: [nil, "success", "error"])
  attr(:class, :any, default: nil)
  attr(:rest, :global)

  def dm_time_picker(assigns), do: single_picker(assigns, "time")

  @doc "Renders two independently named clock times inside a single control."
  @doc type: :component
  attr(:id, :string, default: nil)
  attr(:start_field, Phoenix.HTML.FormField, default: nil)
  attr(:end_field, Phoenix.HTML.FormField, default: nil)
  attr(:start_name, :string, default: nil)
  attr(:end_name, :string, default: nil)
  attr(:start_value, :any, default: nil)
  attr(:end_value, :any, default: nil)
  attr(:label, :string, default: "Time range")
  attr(:start_label, :string, default: "Start time")
  attr(:end_label, :string, default: "End time")
  attr(:start_placeholder, :string, default: nil)
  attr(:end_placeholder, :string, default: nil)
  attr(:precision, :string, default: "second", values: ~w(minute second))
  attr(:min, :any, default: nil)
  attr(:max, :any, default: nil)
  attr(:default_time, :any, default: nil)
  attr(:format, :string, default: nil, doc: "Time display format, such as `h:mm A`.")
  attr(:use_12_hours, :boolean, default: false)
  attr(:disabled, :boolean, default: false)
  attr(:required, :boolean, default: false)
  attr(:allow_clear, :boolean, default: true)
  attr(:show_now, :boolean, default: true)
  attr(:form, :string, default: nil)
  attr(:size, :string, default: "md", values: ~w(sm md lg))
  attr(:status, :string, default: nil, values: [nil, "success", "error"])
  attr(:class, :any, default: nil)
  attr(:rest, :global)

  def dm_time_range_picker(assigns), do: range_picker(assigns, "time")

  defp single_picker(assigns, type) do
    id = picker_id(assigns.id, assigns.field)

    input =
      input_options(
        assigns,
        assigns.field,
        assigns.name,
        field_id(assigns.field, id, "input"),
        assigns.label,
        assigns.placeholder
      )

    value = field_value(assigns.field, assigns.value)

    assigns
    |> assign(
      id: id,
      type: type,
      options: Map.merge(common_options(assigns, type), %{input: input, value: value}),
      fields: [{input, value}]
    )
    |> picker()
  end

  defp range_picker(assigns, type) do
    id = picker_id(assigns.id, assigns.start_field || assigns.end_field)

    start_input =
      input_options(
        assigns,
        assigns.start_field,
        assigns.start_name,
        field_id(assigns.start_field, id, "start"),
        assigns.start_label,
        assigns.start_placeholder
      )

    end_input =
      input_options(
        assigns,
        assigns.end_field,
        assigns.end_name,
        field_id(assigns.end_field, id, "end"),
        assigns.end_label,
        assigns.end_placeholder
      )

    start = field_value(assigns.start_field, assigns.start_value)
    finish = field_value(assigns.end_field, assigns.end_value)

    assigns
    |> assign(
      id: id,
      type: type,
      options:
        assigns
        |> common_options(type)
        |> Map.merge(%{
          range: true,
          startInput: start_input,
          endInput: end_input,
          value: range_value(type, start, finish)
        }),
      fields: [{start_input, start}, {end_input, finish}]
    )
    |> picker()
  end

  defp picker(assigns) do
    ~H"""
    <div
      id={@id}
      class={@class}
      phx-hook="DuskmoonDateTimePicker"
      data-dm-datetime-options={Jason.encode!(@options)}
      {@rest}
    >
      <div id={"#{@id}-renderer"} data-dm-datetime-renderer phx-update="ignore">
        <fieldset class="fieldset">
          <legend class="fieldset-legend">{@label}</legend>
          <div class="flex flex-wrap gap-2">
            <input
              :for={{field, value} <- @fields}
              id={field.id}
              type={@type}
              class="input"
              aria-label={field.label}
              name={field.name}
              form={field.form}
              value={value}
              min={@options.min}
              max={@options.max}
              step={input_step(@type, Map.get(@options, :precision))}
              required={@required}
              disabled={@disabled}
            />
          </div>
        </fieldset>
      </div>
    </div>
    """
  end

  defp common_options(assigns, type) do
    %{
      label: assigns.label,
      min: local_value(assigns.min),
      max: local_value(assigns.max),
      disabled: assigns.disabled,
      allowClear: assigns.allow_clear,
      size: assigns.size,
      status: assigns.status,
      showNow: Map.get(assigns, :show_now, false),
      presets: Enum.map(Map.get(assigns, :presets, []), &picker_preset/1)
    }
    |> Map.merge(mode_options(assigns, type))
  end

  defp mode_options(_, "date"), do: %{mode: "date"}

  defp mode_options(assigns, "time") do
    %{
      mode: "time",
      precision: assigns.precision,
      defaultTime: assigns.default_time,
      timeFormat: assigns.format,
      use12Hours: assigns.use_12_hours
    }
  end

  defp mode_options(assigns, "datetime-local") do
    %{precision: assigns.precision, defaultTime: assigns.default_time}
  end

  defp input_step("date", _), do: nil
  defp input_step(_, "minute"), do: 60
  defp input_step(_, _), do: 1

  defp picker_id(id, _field) when is_binary(id) and id != "", do: id
  defp picker_id(_, %Phoenix.HTML.FormField{id: id}), do: "#{id}-picker"
  defp picker_id(_, _), do: raise(ArgumentError, "a date-time picker requires a stable id")

  defp field_id(%Phoenix.HTML.FormField{id: id}, picker_id, _suffix) when id != picker_id, do: id
  defp field_id(_, id, suffix), do: "#{id}-#{suffix}"

  defp input_options(assigns, field, name, id, label, placeholder) do
    %{
      id: id,
      label: label,
      name: name || (field && field.name),
      placeholder: placeholder,
      required: assigns.required,
      form: assigns.form
    }
  end

  defp field_value(field, value), do: local_value(value || (field && field.value))

  defp range_value(_, nil, nil), do: nil

  defp range_value("datetime-local", start, finish) when is_nil(start) or is_nil(finish),
    do: nil

  defp range_value(_, start, finish), do: [start || "", finish || ""]

  defp local_value(%NaiveDateTime{} = value) do
    value |> NaiveDateTime.truncate(:second) |> NaiveDateTime.to_iso8601()
  end

  defp local_value(%Date{} = value), do: Date.to_iso8601(value)
  defp local_value(%Time{} = value), do: value |> Time.truncate(:second) |> Time.to_iso8601()

  defp local_value(value) when is_binary(value) and value != "", do: value
  defp local_value(_), do: nil

  defp picker_preset(%{label: label, value: [start, finish]}) do
    %{label: label, value: [local_value(start), local_value(finish)]}
  end

  defp picker_preset(%{label: label, value: %{days: days} = range}) do
    %{label: label, value: %{days: days, daysAgo: Map.get(range, :days_ago, 0)}}
  end

  defp picker_preset(%{label: label, value: value}) do
    %{label: label, value: local_value(value)}
  end
end
