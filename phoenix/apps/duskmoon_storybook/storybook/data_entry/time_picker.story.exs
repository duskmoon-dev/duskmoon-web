defmodule Storybook.DataEntry.TimePicker do
  use PhoenixStorybook.Story, :component

  def function, do: &DuskmoonPhoenix.Component.DataEntry.DatetimePicker.dm_time_picker/1
  def description, do: "Display a 12-hour clock and submit a 24-hour time value."

  def variations do
    [
      %Variation{
        id: :opening_time,
        attributes: %{
          id: "opening-time",
          label: "Opening time",
          name: "office[opens_at]",
          value: ~T[13:30:00],
          precision: "minute",
          use_12_hours: true
        }
      }
    ]
  end
end
