defmodule Storybook.DataEntry.DateRangePicker do
  use PhoenixStorybook.Story, :component

  def function, do: &DuskmoonPhoenix.Component.DataEntry.DatetimePicker.dm_date_range_picker/1
  def description, do: "Select two dates in the calendar or choose a relative shortcut."

  def variations do
    [
      %Variation{
        id: :activity,
        attributes: %{
          id: "activity-dates",
          label: "Activity dates",
          start_name: "activity[from]",
          end_name: "activity[to]",
          presets: [
            %{label: "7 days", value: %{days: 7}},
            %{label: "Yesterday", value: %{days: 1, days_ago: 1}},
            %{label: "Today", value: %{days: 1}}
          ]
        }
      }
    ]
  end
end
