defmodule Storybook.DataEntry.TimeRangePicker do
  use PhoenixStorybook.Story, :component

  def function, do: &DuskmoonPhoenix.Component.DataEntry.DatetimePicker.dm_time_range_picker/1
  def description, do: "Set and apply both ends of a time range in one picker."

  def variations do
    [
      %Variation{
        id: :office_hours,
        attributes: %{
          id: "office-hours",
          label: "Office hours",
          start_name: "office[opens_at]",
          end_name: "office[closes_at]",
          start_value: ~T[09:30:00],
          end_value: ~T[18:00:00]
        }
      }
    ]
  end
end
