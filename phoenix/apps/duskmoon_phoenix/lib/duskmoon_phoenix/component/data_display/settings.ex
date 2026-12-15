defmodule DuskmoonPhoenix.Component.DataDisplay.Settings do
  @moduledoc """
  Grouped settings UI components using CSS classes from `@duskmoon-dev/core`.

  Provides `dm_settings_list/1`, `dm_settings_section/1`, `dm_settings_tile/1`,
  `dm_settings_link_tile/1`, and `dm_settings_switch_tile/1` to group application
  preferences, navigation rows, switch toggles, and custom controls on one surface.

  ## Examples

      <.dm_settings_list>
        <.dm_settings_section
          title="General"
          description="Device preferences can apply to more than one workspace."
        >
          <.dm_settings_link_tile title="Language" value="English" href="#language" icon="web" />
          <.dm_settings_switch_tile
            title="Email updates"
            description="Receive a weekly summary."
            name="email_updates"
            checked={@email_updates}
            phx-click="toggle_email"
          />
          <.dm_settings_tile title="Release channel">
            <:trailing><.dm_badge variant="primary">Stable</.dm_badge></:trailing>
          </.dm_settings_tile>
        </.dm_settings_section>
      </.dm_settings_list>
  """
  use Phoenix.Component

  alias DuskmoonPhoenix.Component.DataEntry.Form
  import DuskmoonPhoenix.Component.Helpers, only: [css_color: 1]
  import DuskmoonPhoenix.Component.Icon.Original, only: [dm_icon_compat: 1]

  @doc """
  Renders a vertical stack of settings sections.
  """
  @doc type: :component
  attr(:id, :any, default: nil, doc: "HTML id attribute")
  attr(:class, :any, default: nil, doc: "additional CSS classes")
  attr(:rest, :global)

  slot(:inner_block, required: true, doc: "Settings sections (`dm_settings_section`)")

  def dm_settings_list(assigns) do
    ~H"""
    <div id={@id} class={["settings-list", @class]} {@rest}>
      {render_slot(@inner_block)}
    </div>
    """
  end

  @doc """
  Renders a grouped settings section with an accessible heading, list surface, and optional description.
  """
  @doc type: :component
  attr(:id, :any, default: nil, doc: "HTML id attribute for the section landmark")
  attr(:title, :string, required: true, doc: "visible heading for the settings group")
  attr(:description, :string, default: nil, doc: "supporting text displayed under the group")

  attr(:heading_level, :integer,
    default: 2,
    values: [2, 3, 4, 5, 6],
    doc: "semantic heading level (2-6)"
  )

  attr(:class, :any, default: nil, doc: "additional CSS classes")
  attr(:rest, :global)

  slot(:inner_block, required: true, doc: "Settings tiles")
  slot(:description_content, doc: "optional rich description displayed under the group")

  def dm_settings_section(assigns) do
    has_description = assigns.description_content != [] || not is_nil(assigns.description)

    assigns =
      assigns
      |> assign(:heading_id, assigns.id && "#{assigns.id}-title")
      |> assign(:description_id, assigns.id && "#{assigns.id}-description")
      |> assign(:has_description, has_description)

    ~H"""
    <section
      id={@id}
      class={["settings-section", @class]}
      aria-labelledby={@heading_id}
      aria-label={is_nil(@heading_id) && @title}
      aria-describedby={@has_description && @description_id}
      {@rest}
    >
      <.dynamic_tag tag_name={"h#{@heading_level}"} id={@heading_id} class="settings-section-title">
        {@title}
      </.dynamic_tag>
      <ul class="settings-section-items" role="list">
        {render_slot(@inner_block)}
      </ul>
      <div :if={@has_description} id={@description_id} class="settings-section-description">
        {if @description_content != [], do: render_slot(@description_content), else: @description}
      </div>
    </section>
    """
  end

  @doc """
  Renders a static or custom-control settings row inside `dm_settings_section/1`.
  """
  @doc type: :component
  attr(:id, :any, default: nil, doc: "HTML id attribute for the list item")
  attr(:title, :string, required: true, doc: "visible name of the setting")
  attr(:description, :string, default: nil, doc: "optional supporting description")
  attr(:icon, :string, default: nil, doc: "optional Material Design icon name")

  attr(:stacked, :boolean,
    default: false,
    doc: "place a wider trailing control on its own line"
  )

  attr(:class, :any, default: nil, doc: "additional CSS classes for the list item")
  attr(:row_class, :any, default: nil, doc: "additional CSS classes for the inner row")
  attr(:rest, :global)

  slot(:leading, doc: "custom decorative leading icon")
  slot(:trailing, doc: "trailing value or control")
  slot(:inner_block, doc: "fallback trailing content when `:trailing` is omitted")

  def dm_settings_tile(assigns) do
    has_trailing = assigns.trailing != [] || assigns.inner_block != []
    assigns = assign(assigns, :has_trailing, has_trailing)

    ~H"""
    <li id={@id} class={@class} {@rest}>
      <div class={["settings-row", @stacked && "settings-row-stacked", @row_class]}>
        <.tile_leading icon={@icon} leading={@leading} />
        <span class="settings-row-content">
          <span class="settings-row-title">{@title}</span>
          <span :if={@description} class="settings-row-description">{@description}</span>
        </span>
        <div :if={@has_trailing} class="settings-row-trailing">
          {if @trailing != [], do: render_slot(@trailing), else: render_slot(@inner_block)}
        </div>
      </div>
    </li>
    """
  end

  @doc """
  Renders a navigation settings row with a native link, optional current value, and decorative chevron.
  """
  @doc type: :component
  attr(:id, :any, default: nil, doc: "HTML id attribute for the anchor")
  attr(:title, :string, required: true, doc: "visible name of the setting")
  attr(:description, :string, default: nil, doc: "optional supporting description")
  attr(:icon, :string, default: nil, doc: "optional Material Design icon name")
  attr(:value, :string, default: nil, doc: "optional current value displayed inside the link")
  attr(:href, :string, default: nil, doc: "standard link destination URL")
  attr(:navigate, :string, default: nil, doc: "LiveView navigate destination")
  attr(:patch, :string, default: nil, doc: "LiveView patch destination")
  attr(:method, :string, default: "get", doc: "HTTP method for links")
  attr(:class, :any, default: nil, doc: "additional CSS classes for the link row")

  attr(:rest, :global,
    include: ~w(download hreflang referrerpolicy rel target type),
    doc: "additional attributes forwarded to the link element"
  )

  slot(:leading, doc: "custom decorative leading icon")
  slot(:value_content, doc: "optional custom value displayed before the chevron")

  def dm_settings_link_tile(assigns) do
    ~H"""
    <li>
      <.link
        id={@id}
        href={@href}
        navigate={@navigate}
        patch={@patch}
        method={@method}
        class={["settings-row", @class]}
        {@rest}
      >
        <.tile_leading icon={@icon} leading={@leading} />
        <span class="settings-row-content">
          <span class="settings-row-title">{@title}</span>
          <span :if={@description} class="settings-row-description">{@description}</span>
        </span>
        <span class="settings-row-trailing">
          {if @value_content != [], do: render_slot(@value_content), else: @value}
          <span class="settings-row-chevron" aria-hidden="true"></span>
        </span>
      </.link>
    </li>
    """
  end

  @doc """
  Renders a binary preference row with a native switch labeled by the row title and description.
  """
  @doc type: :component
  attr(:id, :any, default: nil, doc: "HTML id attribute for the switch input and ARIA prefix")
  attr(:title, :string, required: true, doc: "visible name of the setting")
  attr(:description, :string, default: nil, doc: "optional supporting description")
  attr(:icon, :string, default: nil, doc: "optional Material Design icon name")
  attr(:field, Phoenix.HTML.FormField, default: nil, doc: "Phoenix form field struct")
  attr(:name, :any, default: nil, doc: "HTML name attribute for form submission")
  attr(:value, :any, default: "true", doc: "submitted value when the switch is checked")

  attr(:unchecked_value, :any,
    default: "false",
    doc: "submitted fallback value for the hidden input when the switch is unchecked"
  )

  attr(:form, :string,
    default: nil,
    doc: "HTML form owner id forwarded to both switch and fallback inputs"
  )

  attr(:checked, :boolean,
    doc: "whether the switch is toggled on; defaults to the field value or false"
  )

  attr(:disabled, :boolean, default: false, doc: "whether the switch is disabled")

  attr(:size, :string,
    default: nil,
    values: [nil, "xs", "sm", "md", "lg", "xl"],
    doc: "optional switch size modifier"
  )

  attr(:color, :string,
    default: nil,
    values: [
      nil,
      "primary",
      "secondary",
      "tertiary",
      "accent",
      "info",
      "success",
      "warning",
      "error"
    ],
    doc: "optional switch color modifier"
  )

  attr(:class, :any, default: nil, doc: "additional CSS classes for the list item")
  attr(:switch_class, :any, default: nil, doc: "additional CSS classes for the switch input")

  attr(:rest, :global,
    doc: "additional attributes forwarded to the switch input (including phx-* events)"
  )

  slot(:leading, doc: "custom decorative leading icon")

  def dm_settings_switch_tile(%{field: %Phoenix.HTML.FormField{} = field} = assigns) do
    assigns
    |> assign(
      field: nil,
      id: assigns.id || field.id,
      name: assigns.name || field.name
    )
    |> assign_new(:checked, fn ->
      checked_field_value?(field.value, assigns.value, assigns.unchecked_value)
    end)
    |> dm_settings_switch_tile()
  end

  def dm_settings_switch_tile(assigns) do
    if not is_nil(assigns.name) and
         scalar_string(assigns.value) == scalar_string(assigns.unchecked_value) do
      raise ArgumentError,
            "dm_settings_switch_tile :value (#{inspect(assigns.value)}) must differ from :unchecked_value (#{inspect(assigns.unchecked_value)})"
    end

    color = if assigns.color, do: css_color(assigns.color), else: nil

    assigns =
      assigns
      |> assign_new(:checked, fn -> false end)
      |> assign(:title_id, assigns.id && "#{assigns.id}-title")
      |> assign(:description_id, assigns.id && "#{assigns.id}-description")
      |> assign(:resolved_color, color)

    ~H"""
    <li class={@class}>
      <div class="settings-row">
        <.tile_leading icon={@icon} leading={@leading} />
        <span class="settings-row-content">
          <span id={@title_id} class="settings-row-title">{@title}</span>
          <span :if={@description} id={@description_id} class="settings-row-description">
            {@description}
          </span>
        </span>
        <div class="settings-row-trailing">
          <input
            :if={@name}
            type="hidden"
            name={@name}
            value={@unchecked_value}
            disabled={@disabled}
            form={@form}
          />
          <input
            id={@id}
            type="checkbox"
            role="switch"
            class={[
              "switch",
              @size && "switch-#{@size}",
              @resolved_color && "switch-#{@resolved_color}",
              @switch_class
            ]}
            name={@name}
            form={@form}
            value={@value}
            checked={@checked}
            disabled={@disabled}
            aria-disabled={@disabled && "true"}
            aria-labelledby={@title_id}
            aria-label={is_nil(@title_id) && @title}
            aria-describedby={@description && @description_id}
            aria-description={is_nil(@description_id) && @description}
            {@rest}
          />
        </div>
      </div>
    </li>
    """
  end

  defp checked_field_value?(field_value, _checked_value, _unchecked_value)
       when is_boolean(field_value),
       do: field_value

  defp checked_field_value?(nil, _checked_value, _unchecked_value), do: false

  defp checked_field_value?(field_value, "true", "false"),
    do: Form.normalize_checkbox_value(field_value)

  defp checked_field_value?(field_value, checked_value, unchecked_value) do
    case {scalar_string(field_value), scalar_string(checked_value),
          scalar_string(unchecked_value)} do
      {{:ok, val}, {:ok, unchecked}, {:ok, unchecked}} when val == unchecked ->
        false

      {{:ok, val}, {:ok, checked}, {:ok, unchecked}}
      when val == unchecked and checked != unchecked ->
        false

      {{:ok, val}, {:ok, checked}, _} ->
        val == checked

      _ ->
        false
    end
  end

  defp scalar_string(value)
       when is_binary(value) or is_atom(value) or is_integer(value) or is_float(value) do
    {:ok, to_string(value)}
  end

  defp scalar_string(_value), do: :error

  defp tile_leading(assigns) do
    ~H"""
    <span :if={@leading != [] || @icon} class="settings-row-leading" aria-hidden="true">
      {if @leading != [], do: render_slot(@leading)}
      <.dm_icon_compat :if={@leading == [] && @icon} name={@icon} class="w-5 h-5" />
    </span>
    """
  end
end
