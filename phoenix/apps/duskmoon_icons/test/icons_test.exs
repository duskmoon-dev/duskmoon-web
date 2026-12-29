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

  test "organization and software marks retain their variants and SVG cutouts" do
    ids = ~w(brand:gsmlg-dev brand:yellow-dog brand:duskmoon-icons brand:gaosense brand:samgita)

    for id <- ids do
      assert {:ok, %{id: ^id, variant: "mark"}} = Icons.resolve(id)

      for variant <- ~w(mark small mono reversed) do
        assert {:ok, %{id: ^id, variant: ^variant}} = Icons.resolve(id, variant)
      end
    end

    html = render_component(&Icons.dm_icon/1, %{name: "brand:gsmlg-dev", variant: "mono"})
    assert html =~ ~s[data-icon="brand:gsmlg-dev"]
    assert html =~ ~s[data-icon-variant="mono"]
    assert html =~ ~s[viewBox="0 0 64 64"]
    assert html =~ ~s[fill-rule="evenodd"]
    assert html =~ ~s[fill="currentColor"]
  end

  test "concepts and lettering keep separate brand IDs and variant sets" do
    assert {:ok, %{variant: "alternative"}} = Icons.resolve("brand:agent-note", "alternative")

    assert {:error, {:unknown_variant, "brand:agent-note-wordmark", "small"}} =
             Icons.resolve("brand:agent-note-wordmark", "small")

    html = Icons.svg_string("brand:agent-note-lockup", variant: "reversed", direction: "rtl")
    assert html =~ ~s[viewBox="0 0 349 64"]
    assert html =~ ~s[fill="#ffffff"]
    refute html =~ "scale(-1 1)"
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

  test "global attributes and generated SVG attributes share one name per key" do
    for key <- [:"aria-hidden", :aria_hidden, "aria-hidden"] do
      html = render_component(&Icons.dm_icon/1, %{:name => "ui:home", key => "true"})
      assert [_] = Regex.scan(~r/ aria-hidden=/, html)
      assert html =~ ~s[aria-hidden="true"]
    end

    for key <- [:"aria-label", "aria-label", :"aria-labelledby", "aria-labelledby"] do
      html =
        render_component(&Icons.dm_icon/1, %{
          :name => "ui:star",
          :role => "img",
          key => "Stars",
          :"data-icon" => "ui:star",
          :phx_value_id => "42"
        })

      assert [_] = Regex.scan(~r/ #{key}="Stars"/, html)
      assert [_] = Regex.scan(~r/ role="img"/, html)
      assert [_] = Regex.scan(~r/ data-icon="ui:star"/, html)
      assert html =~ ~s[phx-value-id="42"]
      refute html =~ "aria-hidden"
    end

    html =
      render_component(&Icons.dm_icon/1, %{
        :name => "ui:star",
        :label => "Stars",
        :"aria-label" => "Fallback",
        "aria-label" => "Fallback",
        "aria-hidden" => "false",
        "role" => "graphics-symbol"
      })

    assert [~s[ aria-label="Stars"]] = Regex.scan(~r/ aria-label="[^"]*"/, html) |> List.flatten()
    assert html =~ ~s[aria-hidden="false"]
    assert html =~ ~s[role="graphics-symbol"]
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
