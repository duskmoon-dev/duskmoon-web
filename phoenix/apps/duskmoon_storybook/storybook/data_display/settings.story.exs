defmodule Storybook.DataDisplay.Settings do
  use PhoenixStorybook.Story, :component

  def function, do: &DuskmoonPhoenix.Component.DataDisplay.Settings.dm_settings_section/1
  def description, do: "Grouped settings section with navigation, switch, and custom control rows."

  def imports do
    [
      {DuskmoonPhoenix.Component.DataDisplay.Settings,
       [
         dm_settings_tile: 1,
         dm_settings_link_tile: 1,
         dm_settings_switch_tile: 1
       ]},
      {DuskmoonPhoenix.Component.DataDisplay.Badge, [dm_badge: 1]}
    ]
  end

  def variations do
    [
      %Variation{
        id: :default,
        description: "General settings group with link, static value, and switch rows",
        attributes: %{
          id: "story-settings-general",
          title: "General",
          heading_level: 3,
          description: "Device preferences can apply to more than one workspace."
        },
        slots: [
          """
          <.dm_settings_link_tile title="Language" value="English" href="#story-settings-display-language" icon="web" />
          <.dm_settings_tile id="story-settings-display-language" title="Display language" description="Inherited from your device." icon="monitor">
            <:trailing>English</:trailing>
          </.dm_settings_tile>
          <.dm_settings_switch_tile
            id="story-settings-email"
            title="Email updates"
            description="Receive a weekly summary."
            icon="email-outline"
            checked={true}
          />
          """
        ]
      },
      %Variation{
        id: :stacked,
        description: "Stacked row layout for wider controls and badges",
        attributes: %{
          id: "story-settings-editor",
          title: "Editor",
          heading_level: 3
        },
        slots: [
          """
          <.dm_settings_tile title="Release channel">
            <:trailing><.dm_badge variant="primary">Stable</.dm_badge></:trailing>
          </.dm_settings_tile>
          <.dm_settings_tile title="Profile notes" description="Shown in diagnostic exports." stacked={true}>
            <:trailing><textarea class="textarea w-full" rows="2" aria-label="Profile notes"></textarea></:trailing>
          </.dm_settings_tile>
          """
        ]
      }
    ]
  end
end
