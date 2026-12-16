defmodule DuskmoonPhoenix.Component.Icon.Original do
  @moduledoc """
  Original Duskmoon icons generated from the pinned design SVGs and YAML metadata.

  `dm_icon/1` accepts canonical IDs, public roles, and explicit family aliases.
  `dm_icon_compat/1` is the temporary boundary for existing MDI/BSI-valued
  component settings. Known aliases use original artwork; names outside the
  migrated set remain with the existing provider until that consumer migrates.
  """
  use Phoenix.Component
  require Logger

  alias Duskmoon.Icons.Generated
  alias DuskmoonPhoenix.Component.Icon.Icons, as: Legacy

  @node_tags ~w(path line rect circle ellipse polyline polygon)
  @node_attrs ~w(d points x y x1 x2 y1 y2 width height rx ry cx cy r fill fill-rule fill-opacity stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-dasharray stroke-dashoffset opacity)

  @doc "Returns the canonical IDs in the pinned original catalog."
  def icon_names, do: Generated.icons() |> Map.keys() |> Enum.sort()

  @doc "Resolves string IDs without creating atoms or reading files at runtime."
  def resolve(name, variant \\ nil)

  def resolve(name, variant) when is_binary(name) do
    direct =
      Generated.get(name) || if(!String.contains?(name, ":"), do: Generated.get("ui:" <> name))

    role = String.replace_prefix(name, "role:", "")
    reference = if direct, do: nil, else: Generated.roles()[role] || Generated.aliases()[name]
    icon = direct || if(reference, do: Generated.get(reference["target"]))

    if icon do
      selected = variant || (reference && reference["variant"]) || icon["defaultVariant"]

      case icon["variants"][selected] do
        nil ->
          {:error, {:unknown_variant, name, selected}}

        shape ->
          {:ok,
           %{
             id: icon["id"],
             view_box: icon["viewBox"],
             variant: selected,
             shape: shape,
             mirror: icon["rtl"] == "mirror" || (reference && reference["direction"] == "mirror")
           }}
      end
    else
      {:error, {:unknown_icon, name}}
    end
  end

  def resolve(name, _variant), do: {:error, {:unknown_icon, name}}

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

  def dm_icon(assigns) do
    {resolved, missing} = resolve_or_missing(assigns.name, assigns.variant)

    label =
      assigns.label || assigns.title || assigns.rest[:"aria-label"] || assigns.rest["aria-label"]

    labelledby = assigns.rest[:"aria-labelledby"] || assigns.rest["aria-labelledby"]
    named = label || labelledby

    assigns =
      assigns
      |> assign(
        :svg_attrs,
        root_attributes(resolved, %{
          "id" => assigns.id,
          "class" => assigns.class,
          "width" => assigns.width,
          "height" => assigns.height,
          "color" => assigns.color,
          "aria-label" => label,
          "aria-labelledby" => labelledby,
          "aria-hidden" => if(named, do: nil, else: "true"),
          "role" => if(named, do: "img"),
          "data-icon-missing" => if(missing, do: to_string(assigns.name))
        })
      )
      |> assign(:inner, node_content(resolved, assigns.direction))

    ~H"""
    <svg {@rest} {@svg_attrs}>
      <title :if={@title}>{@title}</title>
      {Phoenix.HTML.raw(@inner)}
    </svg>
    """
  end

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

    case resolve(reference, Keyword.get(options, :variant)) do
      {:ok, resolved} ->
        serialize(resolved, options)

      {:error, {:unknown_icon, _}} when family in ["mdi", "bsi"] ->
        case legacy_inner(name, family) do
          nil ->
            {resolved, _} = resolve_or_missing(reference, Keyword.get(options, :variant))
            serialize(resolved, options)

          inner ->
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

            IO.iodata_to_binary(["<svg", escaped_attributes(attrs), ">", inner, "</svg>"])
        end

      {:error, _} ->
        {resolved, _} = resolve_or_missing(reference, Keyword.get(options, :variant))
        serialize(resolved, options)
    end
  end

  defp serialize(resolved, options) do
    attrs =
      root_attributes(resolved, %{
        "width" => Keyword.get(options, :width, "1em"),
        "height" => Keyword.get(options, :height, "1em"),
        "aria-hidden" => "true",
        "color" => Keyword.get(options, :color, "currentColor")
      })

    IO.iodata_to_binary([
      "<svg",
      escaped_attributes(attrs),
      ">",
      node_content(resolved, Keyword.get(options, :direction, "ltr")),
      "</svg>"
    ])
  end

  defp resolve_or_missing(name, variant) do
    case resolve(name, variant) do
      {:ok, resolved} ->
        {resolved, false}

      {:error, reason} ->
        diagnostic(reason)
        {:ok, placeholder} = resolve("ui:help-circle")
        {placeholder, true}
    end
  end

  defp diagnostic(reason) do
    mode = Application.get_env(:duskmoon_phoenix, :icon_diagnostics, :once)
    key = {__MODULE__, :missing_reported}

    if mode == :always || (mode == :once && !:persistent_term.get(key, false)) do
      :persistent_term.put(key, true)

      Logger.warning(
        "Original Duskmoon icon could not be resolved: #{inspect(reason, limit: 5, printable_limit: 160)}"
      )
    end

    :telemetry.execute([:duskmoon, :icon, :missing], %{count: 1}, %{reason: reason})
  end

  defp legacy_reference(name, family) when is_binary(name) do
    if String.contains?(name, ":") || Map.has_key?(Generated.roles(), name),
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

  defp root_attributes(resolved, overrides) do
    resolved.shape["style"]
    |> Map.merge(%{
      "xmlns" => "http://www.w3.org/2000/svg",
      "viewBox" => Enum.join(resolved.view_box, " "),
      "data-icon" => resolved.id,
      "data-icon-variant" => resolved.variant,
      "focusable" => "false"
    })
    |> Map.merge(overrides)
  end

  defp node_content(resolved, direction) do
    nodes =
      Enum.map(resolved.shape["nodes"], fn %{"tag" => tag, "attrs" => attrs} ->
        unless tag in @node_tags && Enum.all?(Map.keys(attrs), &(&1 in @node_attrs)),
          do: raise(ArgumentError, "Unsupported generated icon node")

        ["<", tag, escaped_attributes(attrs), "></", tag, ">"]
      end)

    if direction == "rtl" && resolved.mirror do
      [x, _y, width, _height] = resolved.view_box
      ["<g transform=\"translate(", to_string(2 * x + width), " 0) scale(-1 1)\">", nodes, "</g>"]
    else
      nodes
    end
  end

  defp escaped_attributes(attributes) do
    attributes |> Enum.sort_by(&elem(&1, 0)) |> Phoenix.HTML.attributes_escape() |> elem(1)
  end
end
