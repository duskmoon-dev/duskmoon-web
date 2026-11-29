defmodule Storybook.DataEntry.DatetimeRangePicker do
  use PhoenixStorybook.Story, :component

  def function, do: &DuskmoonPhoenix.Component.DataEntry.DatetimePicker.dm_datetime_range_picker/1

  def description,
    do:
      "Edit both times independently, then Apply the entire range. Quick ranges use local calendar days."

  def layout, do: :one_column

  def template do
    """
    <form class="w-full max-w-2xl">
      <.psb-variation />
      <button class="btn btn-sm btn-outline mt-3" type="reset">Reset</button>
    </form>
    """
  end

  def variations do
    [
      %Variation{
        id: :cross_day,
        attributes: %{
          id: "maintenance-datetime-range",
          label: "Maintenance window",
          start_name: "window[start]",
          end_name: "window[end]",
          start_value: "2026-11-29T21:30:00",
          end_value: "2026-11-30T02:00:00"
        }
      },
      %Variation{
        id: :quick_ranges,
        attributes: %{
          id: "activity-datetime-range",
          label: "Activity range",
          start_name: "activity[start]",
          end_name: "activity[end]",
          presets:
            Enum.map([100, 30, 15, 7, 3], &%{label: "#{&1} days", value: %{days: &1}}) ++
              [
                %{label: "Yesterday", value: %{days: 1, days_ago: 1}},
                %{label: "Today", value: %{days: 1}}
              ]
        }
      }
    ]
  end
end
