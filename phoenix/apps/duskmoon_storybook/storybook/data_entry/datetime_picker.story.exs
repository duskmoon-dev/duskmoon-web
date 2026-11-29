defmodule Storybook.DataEntry.DatetimePicker do
  use PhoenixStorybook.Story, :component

  def function, do: &DuskmoonPhoenix.Component.DataEntry.DatetimePicker.dm_datetime_picker/1
  def description, do: "Pick a local date and time with the calendar, time columns, or keyboard."
  def layout, do: :one_column

  def variations do
    [
      %Variation{
        id: :single,
        attributes: %{
          id: "appointment-datetime",
          class: "w-full max-w-2xl",
          label: "Starts at",
          name: "event[starts_at]",
          value: "2026-11-29T09:30:00"
        }
      }
    ]
  end
end
