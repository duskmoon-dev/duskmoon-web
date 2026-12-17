defmodule DuskmoonPhoenix.Component.Icon.Original do
  @moduledoc """
  Original Duskmoon icons generated from the pinned design SVGs and YAML metadata.

  `dm_icon/1` accepts canonical IDs, public roles, and explicit family aliases.
  `dm_icon_compat/1` is the temporary boundary for existing MDI/BSI-valued
  component settings. Known aliases use original artwork; names outside the
  migrated set remain with the existing provider until that consumer migrates.
  """
  use Phoenix.Component

  alias Duskmoon.Icons
  alias DuskmoonPhoenix.Component.Icon.Icons, as: Legacy

  defdelegate icon_names(), to: Icons
  defdelegate resolve(name, variant \\ nil), to: Icons

  @doc "Chooses a real solid variant where present; custom legacy icons retain their own state styling."
  def state_variant(name, selected, family \\ "mdi") do
    reference = legacy_reference(name, family)

    cond do
      selected && match?({:ok, _}, resolve(reference, "solid")) -> "solid"
      match?({:ok, _}, resolve(reference, "outline")) -> "outline"
      true -> nil
    end
  end

  attr(:name, :string, required: true)
  attr(:variant, :string, default: nil)
  attr(:id, :any, default: nil)
  attr(:class, :any, default: nil)
  attr(:width, :any, default: "1em")
  attr(:height, :any, default: "1em")
  attr(:color, :string, default: "currentColor")
  attr(:label, :string, default: nil, doc: "Localized accessible name; omitted means decorative")
  attr(:title, :string, default: nil)
  attr(:direction, :string, default: "ltr", values: ["ltr", "rtl"])
  attr(:rest, :global)

  def dm_icon(assigns), do: Icons.dm_icon(assigns)

  attr(:name, :string, required: true)
  attr(:family, :string, default: "mdi", values: ["mdi", "bsi"])
  attr(:variant, :string, default: nil)
  attr(:id, :any, default: nil)
  attr(:class, :any, default: nil)
  attr(:width, :any, default: "1em")
  attr(:height, :any, default: "1em")
  attr(:color, :string, default: "currentColor")
  attr(:label, :string, default: nil)
  attr(:title, :string, default: nil)
  attr(:direction, :string, default: "ltr", values: ["ltr", "rtl"])
  attr(:rest, :global)

  def dm_icon_compat(assigns) do
    reference = legacy_reference(assigns.name, assigns.family)

    case resolve(reference, assigns.variant) do
      {:ok, _} ->
        dm_icon(assign(assigns, :name, reference))

      {:error, {:unknown_icon, _}} ->
        case legacy_inner(assigns.name, assigns.family) do
          nil ->
            dm_icon(assign(assigns, :name, reference))

          inner ->
            label =
              assigns.label || assigns.title || assigns.rest[:"aria-label"] ||
                assigns.rest["aria-label"]

            labelledby = assigns.rest[:"aria-labelledby"] || assigns.rest["aria-labelledby"]

            assigns =
              assigns
              |> assign(:legacy_inner, inner)
              |> assign(:legacy_box, legacy_view_box(assigns.family))
              |> assign(:effective_label, label)
              |> assign(:named, label || labelledby)

            ~H"""
            <svg {@rest} xmlns="http://www.w3.org/2000/svg" id={@id} class={@class}
              width={@width} height={@height} fill={@color} viewBox={@legacy_box}
              aria-hidden={if(@named, do: nil, else: "true")}
              aria-label={@effective_label} role={if(@named, do: "img")}
              focusable="false" data-icon-provider={"legacy-" <> @family}>
              <title :if={@title}>{@title}</title>
              {Phoenix.HTML.raw(@legacy_inner)}
            </svg>
            """
        end

      {:error, _} ->
        dm_icon(assign(assigns, :name, reference))
    end
  end

  @doc "Serializes trusted catalog nodes for existing JSON/HTML icon slots."
  def svg_string(name, options \\ []) do
    family = Keyword.get(options, :legacy_family)
    reference = if family, do: legacy_reference(name, family), else: name

    legacy =
      with true <- family in ["mdi", "bsi"],
           {:error, {:unknown_icon, _}} <- resolve(reference, Keyword.get(options, :variant)) do
        legacy_inner(name, family)
      else
        _ -> nil
      end

    if legacy do
      attrs = %{
        "xmlns" => "http://www.w3.org/2000/svg",
        "viewBox" => legacy_view_box(family),
        "fill" => "currentColor",
        "width" => "1em",
        "height" => "1em",
        "aria-hidden" => "true",
        "focusable" => "false",
        "data-icon-provider" => "legacy-" <> family
      }

      IO.iodata_to_binary(["<svg", escaped_attributes(attrs), ">", legacy, "</svg>"])
    else
      Icons.svg_string(reference, options)
    end
  end

  defp legacy_reference(name, family) when is_binary(name) do
    if String.contains?(name, ":") || Map.has_key?(Icons.Generated.roles(), name),
      do: name,
      else: family <> ":" <> name
  end

  defp legacy_reference(name, _family), do: name

  defp legacy_inner(name, "mdi") when is_binary(name),
    do: Legacy.get_mdi_svg(String.replace_prefix(name, "mdi:", ""))

  defp legacy_inner(name, "bsi") when is_binary(name) do
    name
    |> String.replace_prefix("bsi:", "")
    |> String.replace_prefix("bootstrap:", "")
    |> Legacy.get_bsi_svg()
  end

  defp legacy_inner(_, _), do: nil
  defp legacy_view_box("bsi"), do: "0 0 16 16"
  defp legacy_view_box(_), do: "0 0 24 24"

  defp escaped_attributes(attributes) do
    attributes |> Enum.sort_by(&elem(&1, 0)) |> Phoenix.HTML.attributes_escape() |> elem(1)
  end
end
