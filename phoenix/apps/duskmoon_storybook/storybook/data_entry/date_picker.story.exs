defmodule Storybook.DataEntry.DatePicker do
  use PhoenixStorybook.Story, :component

  def function, do: &DuskmoonPhoenix.Component.DataEntry.DatetimePicker.dm_date_picker/1
  def description, do: "Select a calendar date and apply it to a named form field."

  def variations do
    [
      %Variation{
        id: :departure,
        attributes: %{
          id: "departure-date",
          label: "Departure date",
          name: "trip[departure]",
          value: ~D[2026-11-29]
        }
      }
    ]
  end
end
