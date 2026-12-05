defmodule DuskmoonPhoenix.Component.DataDisplay.SettingsTest do
  use ExUnit.Case, async: true
  import Phoenix.Component
  import Phoenix.LiveViewTest

  import DuskmoonPhoenix.Component.DataDisplay.Settings

  describe "dm_settings_list and dm_settings_section" do
    test "groups settings under a heading with semantic list and description" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <.dm_settings_list id="app-settings" class="custom-list">
          <.dm_settings_section
            id="general"
            title="General"
            heading_level={3}
            description="Applies to all profiles."
          >
            <.dm_settings_link_tile title="Language" value="English" href="/language" />
            <.dm_settings_tile title="Text size" stacked>
              <:trailing>
                <input aria-label="Text size" type="range" class="range range-sm" />
              </:trailing>
            </.dm_settings_tile>
          </.dm_settings_section>
        </.dm_settings_list>
        """)

      doc = LazyHTML.from_fragment(html)

      assert Enum.count(LazyHTML.query(doc, "div#app-settings.settings-list.custom-list")) == 1

      section = LazyHTML.query(doc, "section#general.settings-section")
      assert Enum.count(section) == 1
      assert LazyHTML.attribute(section, "aria-labelledby") == ["general-title"]
      assert LazyHTML.attribute(section, "aria-describedby") == ["general-description"]

      heading = LazyHTML.query(doc, "h3#general-title.settings-section-title")
      assert LazyHTML.text(heading) |> String.trim() == "General"

      description = LazyHTML.query(doc, "#general-description.settings-section-description")
      assert LazyHTML.text(description) |> String.trim() == "Applies to all profiles."

      assert Enum.count(LazyHTML.query(doc, "ul.settings-section-items[role='list']")) == 1
      assert Enum.count(LazyHTML.query(doc, "ul.settings-section-items > li")) == 2

      link = LazyHTML.query(doc, "a.settings-row[href='/language']")
      assert Enum.count(link) == 1
      assert LazyHTML.text(link) =~ "Language"
      assert LazyHTML.text(link) =~ "English"
      assert Enum.count(LazyHTML.query(link, ".settings-row-chevron[aria-hidden='true']")) == 1

      assert Enum.count(LazyHTML.query(doc, ".settings-row.settings-row-stacked")) == 1
    end

    test "omits aria-describedby when section description is not provided" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <.dm_settings_section id="editor" title="Editor">
          <.dm_settings_tile title="Tab width">2 spaces</.dm_settings_tile>
        </.dm_settings_section>
        """)

      doc = LazyHTML.from_fragment(html)
      section = LazyHTML.query(doc, "section#editor.settings-section")
      assert LazyHTML.attribute(section, "aria-describedby") == []
      assert Enum.count(LazyHTML.query(doc, "h2#editor-title.settings-section-title")) == 1
      assert Enum.count(LazyHTML.query(doc, ".settings-section-description")) == 0
    end
  end

  describe "dm_settings_tile" do
    test "renders icon and custom leading slot" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <.dm_settings_section title="Appearance">
          <.dm_settings_tile title="Theme" description="System default" icon="palette">
            <:trailing>Auto</:trailing>
          </.dm_settings_tile>
          <.dm_settings_tile title="Custom icon">
            <:leading><span data-custom-icon>★</span></:leading>
          </.dm_settings_tile>
        </.dm_settings_section>
        """)

      doc = LazyHTML.from_fragment(html)
      assert Enum.count(LazyHTML.query(doc, ".settings-row-leading[aria-hidden='true']")) == 2
      assert Enum.count(LazyHTML.query(doc, ".settings-row-leading svg")) == 1
      assert Enum.count(LazyHTML.query(doc, "[data-custom-icon]")) == 1
    end
  end

  describe "dm_settings_switch_tile" do
    test "labels native switch from row title and description and supports form fields" do
      form = Phoenix.Component.to_form(%{"email_updates" => "true"}, as: "settings")
      assigns = %{field: form[:email_updates]}

      html =
        rendered_to_string(~H"""
        <.dm_settings_section title="Notifications">
          <.dm_settings_switch_tile
            title="Email updates"
            description="Receive a weekly summary."
            field={@field}
            color="primary"
          />
          <.dm_settings_switch_tile
            id="beta"
            title="Beta features"
            checked={false}
            disabled={true}
          />
        </.dm_settings_section>
        """)

      doc = LazyHTML.from_fragment(html)

      email_switch = LazyHTML.query(doc, "input#settings_email_updates[role='switch']")
      assert Enum.count(email_switch) == 1
      assert Enum.count(LazyHTML.query(doc, "li#settings_email_updates")) == 0
      assert LazyHTML.attribute(email_switch, "name") == ["settings[email_updates]"]
      assert LazyHTML.attribute(email_switch, "checked") == [""]
      assert LazyHTML.attribute(email_switch, "aria-checked") == []

      assert LazyHTML.attribute(email_switch, "aria-labelledby") == [
               "settings_email_updates-title"
             ]

      assert LazyHTML.attribute(email_switch, "aria-describedby") == [
               "settings_email_updates-description"
             ]

      assert LazyHTML.attribute(email_switch, "class") |> List.first() =~ "switch-primary"

      beta_switch = LazyHTML.query(doc, "input#beta[role='switch']")
      assert LazyHTML.attribute(beta_switch, "disabled") == [""]
      assert LazyHTML.attribute(beta_switch, "aria-disabled") == ["true"]
      assert LazyHTML.attribute(beta_switch, "checked") == []
      assert LazyHTML.attribute(beta_switch, "aria-checked") == []
      assert LazyHTML.attribute(beta_switch, "aria-describedby") == []
    end

    test "renders a single custom value attribute when value is overridden" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <.dm_settings_switch_tile
          id="custom-val"
          title="Telemetry"
          name="telemetry"
          value="yes"
          checked={true}
        />
        """)

      doc = LazyHTML.from_fragment(html)
      checkbox = LazyHTML.query(doc, "input#custom-val[role='switch']")
      assert LazyHTML.attribute(checkbox, "value") == ["yes"]
      refute html =~ ~s(value="true")
    end

    test "round-trips custom checked values and booleans with Phoenix form fields" do
      submitted_yes = Phoenix.Component.to_form(%{"notify" => "yes"}, as: "prefs")
      submitted_false = Phoenix.Component.to_form(%{"notify" => "false"}, as: "prefs")
      bool_true = Phoenix.Component.to_form(%{"notify" => true}, as: "prefs")
      bool_false = Phoenix.Component.to_form(%{"notify" => false}, as: "prefs")

      render_field = fn form ->
        assigns = %{field: form[:notify]}

        rendered_to_string(~H"""
        <.dm_settings_switch_tile title="Notify" field={@field} value="yes" />
        """)
        |> LazyHTML.from_fragment()
        |> LazyHTML.query("input#prefs_notify[role='switch']")
      end

      yes_input = render_field.(submitted_yes)
      assert LazyHTML.attribute(yes_input, "checked") == [""]
      assert LazyHTML.attribute(yes_input, "aria-checked") == []
      assert LazyHTML.attribute(yes_input, "value") == ["yes"]

      false_input = render_field.(submitted_false)
      assert LazyHTML.attribute(false_input, "checked") == []
      assert LazyHTML.attribute(false_input, "aria-checked") == []

      bool_true_input = render_field.(bool_true)
      assert LazyHTML.attribute(bool_true_input, "checked") == [""]
      assert LazyHTML.attribute(bool_true_input, "aria-checked") == []

      bool_false_input = render_field.(bool_false)
      assert LazyHTML.attribute(bool_false_input, "checked") == []
      assert LazyHTML.attribute(bool_false_input, "aria-checked") == []
    end

    test "honors explicit checked override even when field is supplied" do
      form_true = Phoenix.Component.to_form(%{"notify" => "true"}, as: "prefs")
      form_false = Phoenix.Component.to_form(%{"notify" => "false"}, as: "prefs")

      assigns = %{field: form_true[:notify]}

      html_off =
        rendered_to_string(~H"""
        <.dm_settings_switch_tile title="Notify" field={@field} checked={false} />
        """)

      checkbox_off =
        html_off
        |> LazyHTML.from_fragment()
        |> LazyHTML.query("input#prefs_notify[role='switch']")

      assert LazyHTML.attribute(checkbox_off, "checked") == []

      assigns = %{field: form_false[:notify]}

      html_on =
        rendered_to_string(~H"""
        <.dm_settings_switch_tile title="Notify" field={@field} checked={true} />
        """)

      checkbox_on =
        html_on
        |> LazyHTML.from_fragment()
        |> LazyHTML.query("input#prefs_notify[role='switch']")

      assert LazyHTML.attribute(checkbox_on, "checked") == [""]
    end

    test "handles non-scalar field values safely without crashing" do
      for invalid_value <- [%{"nested" => "bad"}, ["yes"], {:tuple, :val}] do
        form = Phoenix.Component.to_form(%{"notify" => invalid_value}, as: "prefs")
        assigns = %{field: form[:notify]}

        html =
          rendered_to_string(~H"""
          <.dm_settings_switch_tile title="Notify" field={@field} value="yes" />
          """)

        checkbox =
          html
          |> LazyHTML.from_fragment()
          |> LazyHTML.query("input#prefs_notify[role='switch']")

        assert LazyHTML.attribute(checkbox, "checked") == []
      end
    end

    test "distinguishes unchecked fallback from custom checked value and rejects collisions" do
      assert_raise ArgumentError, ~r/must differ from :unchecked_value/, fn ->
        assigns = %{}

        rendered_to_string(~H"""
        <.dm_settings_switch_tile title="Inverted" name="inverted" value="false" />
        """)
      end

      form_checked = Phoenix.Component.to_form(%{"inverted" => "false"}, as: "prefs")
      form_unchecked = Phoenix.Component.to_form(%{"inverted" => "true"}, as: "prefs")

      assigns = %{field: form_checked[:inverted]}

      doc_checked =
        rendered_to_string(~H"""
        <.dm_settings_switch_tile
          title="Inverted"
          field={@field}
          value="false"
          unchecked_value="true"
        />
        """)
        |> LazyHTML.from_fragment()

      assert LazyHTML.attribute(
               LazyHTML.query(doc_checked, "input[type='hidden'][name='prefs[inverted]']"),
               "value"
             ) == ["true"]

      assert LazyHTML.attribute(
               LazyHTML.query(doc_checked, "input#prefs_inverted[role='switch']"),
               "checked"
             ) == [""]

      assigns = %{field: form_unchecked[:inverted]}

      doc_unchecked =
        rendered_to_string(~H"""
        <.dm_settings_switch_tile
          title="Inverted"
          field={@field}
          value="false"
          unchecked_value="true"
        />
        """)
        |> LazyHTML.from_fragment()

      assert LazyHTML.attribute(
               LazyHTML.query(doc_unchecked, "input#prefs_inverted[role='switch']"),
               "checked"
             ) == []
    end

    test "forwards form owner attribute to both hidden fallback and checkbox switch" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <.dm_settings_switch_tile
          title="Weekly digest"
          name="digest"
          form="prefs"
          checked={false}
        />
        """)

      doc = LazyHTML.from_fragment(html)
      hidden = LazyHTML.query(doc, "input[type='hidden'][name='digest']")
      checkbox = LazyHTML.query(doc, "input[type='checkbox'][role='switch'][name='digest']")

      assert Enum.count(hidden) == 1
      assert LazyHTML.attribute(hidden, "value") == ["false"]
      assert LazyHTML.attribute(hidden, "form") == ["prefs"]
      assert LazyHTML.attribute(checkbox, "form") == ["prefs"]
    end

    test "avoids colliding IDs and keeps switch identity stable when id and field are omitted" do
      render_repeated = fn checked ->
        assigns = %{checked: checked}

        rendered_to_string(~H"""
        <.dm_settings_list>
          <.dm_settings_section title="Notifications">
            <.dm_settings_switch_tile
              title="Email updates"
              description="Receive a weekly summary."
              checked={@checked}
              phx-click="toggle_email"
            />
          </.dm_settings_section>
          <.dm_settings_section title="Notifications">
            <.dm_settings_switch_tile
              title="Email updates"
              description="Receive a weekly summary."
              checked={@checked}
              phx-click="toggle_email_2"
            />
          </.dm_settings_section>
        </.dm_settings_list>
        """)
      end

      doc_off = render_repeated.(false) |> LazyHTML.from_fragment()
      doc_on = render_repeated.(true) |> LazyHTML.from_fragment()

      assert Enum.count(LazyHTML.query(doc_off, "[id]")) == 0
      assert Enum.count(LazyHTML.query(doc_on, "[id]")) == 0

      sections = LazyHTML.query(doc_off, "section.settings-section")
      assert LazyHTML.attribute(sections, "aria-label") == ["Notifications", "Notifications"]

      switches_off = LazyHTML.query(doc_off, "input[role='switch']")
      switches_on = LazyHTML.query(doc_on, "input[role='switch']")

      assert LazyHTML.attribute(switches_off, "aria-label") == ["Email updates", "Email updates"]

      assert LazyHTML.attribute(switches_off, "aria-description") == [
               "Receive a weekly summary.",
               "Receive a weekly summary."
             ]

      assert LazyHTML.attribute(switches_off, "id") == []
      assert LazyHTML.attribute(switches_on, "id") == []
      assert LazyHTML.attribute(switches_off, "checked") == []
      assert LazyHTML.attribute(switches_on, "checked") == ["", ""]
      assert LazyHTML.attribute(switches_off, "aria-checked") == []
      assert LazyHTML.attribute(switches_on, "aria-checked") == []
    end
  end
end
