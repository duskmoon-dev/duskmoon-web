defmodule Duskmoon.IconsTest do
  use ExUnit.Case, async: true
  import Phoenix.LiveViewTest
  alias Duskmoon.Icons

  test "the standalone package owns the catalog and renderer" do
    assert Application.get_application(Icons) == :duskmoon_icons
    assert Application.get_application(Icons.Generated) == :duskmoon_icons
    refute :duskmoon_phoenix in Application.spec(:duskmoon_icons, :applications)
    assert "ui:enable" in Icons.icon_names()
    assert "brand:duskmoon" in Icons.icon_names()
  end

  test "canonical IDs, shorthand, roles and aliases resolve to original icons" do
    assert {:ok, %{id: "ui:enable", variant: "outline"} = icon} = Icons.resolve("ui:enable")
    assert {:ok, ^icon} = Icons.resolve("enable")

    assert {:ok, %{id: "ui:enable", variant: "outline", mirror: false}} =
             Icons.resolve("role:action.enable")

    assert {:ok, %{id: "ui:disable", variant: "solid"}} = Icons.resolve("action.disable", "solid")
    assert {:ok, %{id: "ui:close"}} = Icons.resolve("mdi:close")
    assert {:error, {:unknown_variant, "ui:close", "solid"}} = Icons.resolve("ui:close", "solid")
    assert {:error, {:unknown_icon, "bsi:0-circle"}} = Icons.resolve("bsi:0-circle")
  end

  test "the HEEx component preserves global attributes and escapes labels and titles" do
    html =
      render_component(&Icons.dm_icon/1, %{
        :name => "action.enable",
        :title => "<Enable>",
        :label => "Enable & save",
        :"phx-click" => "activate",
        :"data-source" => "settings"
      })

    assert html =~ ~s[data-icon="ui:enable"]
    assert html =~ ~s[phx-click="activate"]
    assert html =~ ~s[data-source="settings"]
    assert html =~ ~s[role="img"]
    assert html =~ ~s[aria-label="Enable &amp; save"]
    assert html =~ "<title>&lt;Enable&gt;</title>"
    refute html =~ "aria-hidden"
  end

  test "decorative strings preserve geometry and escape caller input" do
    html = Icons.svg_string("brand:duskmoon-wordmark", color: ~s[" onclick="bad])

    assert html =~ ~s[aria-hidden="true"]
    assert html =~ ~s[viewBox="0 0 944 176"]
    assert html =~ ~s[color="&quot; onclick=&quot;bad"]
    refute html =~ ~s[onclick="bad]
    refute Icons.svg_string("action.disable", direction: "rtl") =~ "scale(-1 1)"
  end

  test "missing icons remain visible without the legacy providers" do
    html = render_component(&Icons.dm_icon/1, %{name: "unavailable"})
    assert html =~ ~s[data-icon="ui:help-circle"]
    assert html =~ ~s[data-icon-missing="unavailable"]
    assert Icons.svg_string("ui:close", variant: "solid") =~ ~s[data-icon="ui:help-circle"]
  end
end
