defmodule DuskmoonPhoenix.Component.Icon.OriginalTest do
  use ExUnit.Case, async: true
  require Phoenix.LiveViewTest
  import Phoenix.LiveViewTest
  alias DuskmoonPhoenix.Component.Icon.Original

  test "network, monitoring and database icons resolve through the Phoenix adapter" do
    for id <- ~w(ui:ethernet ui:cloud-sync ui:monitor-eye ui:process-tree ui:radar
                 ui:folder-network ui:server-off ui:database-off ui:database-clock
                 ui:database-export ui:calendar-sync ui:account-token) do
      assert {:ok, %{id: ^id, variant: "outline"}} = Original.resolve(id)
      assert Original.svg_string(id) =~ ~s[data-icon="#{id}"]
    end

    for id <- ~w(ui:home ui:bug) do
      assert Original.state_variant(id, false) == "outline"
      assert Original.state_variant(id, true) == "solid"
    end
  end

  test "the Phoenix adapter uses the standalone package and preserves global attributes" do
    attrs = %{
      :name => "action.disable",
      :variant => "solid",
      :"aria-label" => "Disable",
      :"phx-click" => "turn-off"
    }

    html = render_component(&Original.dm_icon/1, attrs)
    assert html == render_component(&Duskmoon.Icons.dm_icon/1, attrs)
    assert html =~ ~s[phx-click="turn-off"]
    assert Original.icon_names() == Duskmoon.Icons.icon_names()
    assert Original.svg_string("action.enable") == Duskmoon.Icons.svg_string("action.enable")
  end

  test "outline and selected states render explicit native SVG attributes" do
    outline = render_component(&Original.dm_icon/1, %{name: "ui:star"})
    solid = render_component(&Original.dm_icon/1, %{name: "ui:star", variant: "solid"})
    assert outline =~ ~s[viewBox="0 0 24 24"]
    assert outline =~ ~s[fill="none"]
    assert outline =~ ~s[stroke="currentColor"]
    assert solid =~ ~s[fill="currentColor"]
    assert solid =~ ~s[data-icon-variant="solid"]
    refute outline == solid
  end

  test "local accessible labels are escaped and decorative defaults are hidden" do
    assert {:ok, %{id: "ui:close"}} = Original.resolve("role:action.close")
    assert render_component(&Original.dm_icon/1, %{name: "ui:close"}) =~ ~s[aria-hidden="true"]
    named = render_component(&Original.dm_icon/1, %{name: "action.close", label: "关闭 & 返回"})
    assert named =~ ~s[aria-label="关闭 &amp; 返回"]
    refute named =~ ~s[aria-hidden="true"]
  end

  test "menus and flash emit one aria-hidden attribute per decorative SVG before HTML parsing" do
    alias DuskmoonPhoenix.Component.{Action.Menu, DataDisplay.Flash, Navigation.LeftMenu}

    sidebar =
      render_component(&LeftMenu.dm_left_menu/1, %{
        id: "sidebar",
        collapsible: true,
        groups: [
          %{
            id: "pages",
            label: "Pages",
            items: [%{id: "home", label: "Home", icon: "ui:home", to: "/"}]
          }
        ]
      })

    item =
      render_component(&Menu.dm_menu_item/1, %{
        icon: "ui:edit",
        inner_block: [%{__slot__: :inner_block, inner_block: fn _, _ -> "Rename" end}]
      })

    flash = render_component(&Flash.dm_flash_group/1, %{flash: %{}})
    assert sidebar =~ ~s[data-icon="ui:home"]
    assert sidebar =~ ~s[data-icon="ui:chevrons-left"]
    assert item =~ ~s[data-icon="ui:edit"]
    assert flash =~ ~s[data-icon="ui:refresh"]

    for [svg] <- Regex.scan(~r/<svg\b[^>]*>/, sidebar <> item <> flash) do
      assert [_] = Regex.scan(~r/ aria-hidden="true"/, svg)
    end
  end

  test "unknown dynamic names and variants are diagnosed with a visible placeholder" do
    assert {:error, {:unknown_icon, _}} = Original.resolve("unavailable-test-icon")
    assert {:error, {:unknown_variant, _, _}} = Original.resolve("ui:close", "solid")
    missing = render_component(&Original.dm_icon/1, %{name: "unavailable-test-icon"})
    assert missing =~ ~s[data-icon="ui:help-circle"]
    assert missing =~ ~s[data-icon-missing="unavailable-test-icon"]
  end

  test "compatibility uses originals for known names and preserves the provider box otherwise" do
    original = render_component(&Original.dm_icon_compat/1, %{name: "close"})
    assert original =~ ~s[data-icon="ui:close"]

    legacy =
      render_component(&Original.dm_icon_compat/1, %{
        family: "bsi",
        name: "0-circle",
        "aria-hidden": "true"
      })

    assert [_] = Regex.scan(~r/ aria-hidden="true"/, legacy)
    assert legacy =~ ~s[data-icon-provider="legacy-bsi"]
    assert legacy =~ ~s[viewBox="0 0 16 16"]
    refute legacy =~ ~s[viewBox="0 0 24 24"]
  end

  test "rating and bottom navigation resolve through the same variant-aware boundary" do
    assert Original.state_variant("ui:star", true) == "solid"
    assert Original.state_variant("ui:star", false) == "outline"
    assert Original.svg_string("ui:home", legacy_family: "mdi") =~ ~s[data-icon="ui:home"]
    assert Original.svg_string("ui:home", legacy_family: "mdi") =~ ~s[stroke="currentColor"]

    assert Original.svg_string("home", legacy_family: "mdi") =~
             ~s[data-icon-provider="legacy-mdi"]
  end
end
