defmodule Duskmoon.Icons do
  @moduledoc """
  SVG icons generated from the pinned Duskmoon design catalog.

  Import `dm_icon/1` in a Phoenix component or use `svg_string/2` for decorative
  HTML slots. `resolve/2` accepts canonical IDs, UI names, roles and explicit
  aliases and returns errors for unsupported icons and variants.
  """
  use Phoenix.Component
  require Logger

  alias Duskmoon.Icons.Generated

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

  @doc "Renders an inline SVG. Supply a localized label or title for meaningful icons."
  def dm_icon(assigns) do
    {resolved, missing} = resolve_or_missing(assigns.name, assigns.variant)

    attrs =
      root_attributes(resolved, %{
        "color" => assigns.color,
        "data-icon-missing" => if(missing, do: to_string(assigns.name))
      })

    assigns =
      assigns
      |> assign(:svg_attrs, component_attributes(assigns, attrs))
      |> assign(:inner, node_content(resolved, assigns.direction))

    ~H"""
    <svg {@svg_attrs}>
      <title :if={@title}>{@title}</title>
      {Phoenix.HTML.raw(@inner)}
    </svg>
    """
  end

  # Shared with the Phoenix compatibility renderer. Phoenix.HTML dasherizes
  # atom keys, so merge by their emitted names before rendering the SVG.
  @doc false
  def component_attributes(assigns, attrs) do
    rest =
      Map.new(assigns.rest, fn
        {key, value} when is_atom(key) -> {String.replace(Atom.to_string(key), "_", "-"), value}
        pair -> pair
      end)

    label = assigns.label || assigns.title || rest["aria-label"]
    named = label || rest["aria-labelledby"]

    %{
      "id" => assigns.id,
      "class" => assigns.class,
      "width" => assigns.width,
      "height" => assigns.height,
      "aria-hidden" => if(named, do: nil, else: "true"),
      "role" => if(named, do: "img")
    }
    |> Map.merge(rest)
    |> Map.put("aria-label", label)
    |> Map.merge(attrs)
  end

  @doc "Serializes a decorative SVG with escaped attributes for JSON and HTML slots."
  def svg_string(name, options \\ []) do
    {resolved, _} = resolve_or_missing(name, Keyword.get(options, :variant))
    serialize(resolved, options)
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
    # Preserve the setting for applications migrating from duskmoon_phoenix.
    fallback = Application.get_env(:duskmoon_phoenix, :icon_diagnostics, :once)
    mode = Application.get_env(:duskmoon_icons, :icon_diagnostics, fallback)
    key = {__MODULE__, :missing_reported}

    if mode == :always || (mode == :once && !:persistent_term.get(key, false)) do
      :persistent_term.put(key, true)

      Logger.warning(
        "Original Duskmoon icon could not be resolved: #{inspect(reason, limit: 5, printable_limit: 160)}"
      )
    end

    :telemetry.execute([:duskmoon, :icon, :missing], %{count: 1}, %{reason: reason})
  end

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
