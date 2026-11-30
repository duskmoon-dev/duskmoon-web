defmodule DuskmoonPhoenix.Component.DataDisplay.Pagination do
  @moduledoc """
  Server-rendered pagination components for event-driven and URL-based navigation.

  ## Examples

      <.dm_pagination page_num={5} page_size={15} total={100} update_event="update-page"/>

      <.dm_pagination_thin page_num={1} page_size={10} total={50} loading={false} />

  """
  use Phoenix.Component

  import DuskmoonPhoenix.Component.Icon.Icons
  import DuskmoonPhoenix.Component.Helpers, only: [format_label: 2]

  @doc """
  Generates a pagination control.

  ## Examples

      <.dm_pagination page_num={5} page_size={15} total={100} update_event="update-page"/>

  """
  @doc type: :component
  attr(:id, :any, default: nil, doc: "HTML id attribute")
  attr(:class, :any, default: nil, doc: "Additional CSS classes")

  attr(:page_size, :integer, default: 10, doc: "Items per page")
  attr(:page_num, :integer, default: 1, doc: "Current page number")
  attr(:total, :integer, default: 0, doc: "Total number of items")
  attr(:show_total, :boolean, default: false, doc: "Show total count")
  attr(:show_page_jumper, :boolean, default: false, doc: "Show the page number input")
  attr(:show_size_changer, :boolean, default: false, doc: "Show the items-per-page selector")

  attr(:page_size_options, :list,
    default: [10, 20, 50, 100],
    doc: "Selectable page sizes as positive integers; the current size is always included"
  )

  attr(:page_size_event, :string,
    default: "update_page_size",
    doc: "LiveView event receiving the selected page_size"
  )

  attr(:page_size_label, :string,
    default: "Page size",
    doc: "Accessible label for the size selector"
  )

  attr(:jump_to_page_label, :string,
    default: "Jump to page",
    doc: "Accessible label for the page jumper input"
  )

  attr(:update_event, :string,
    default: "update_current_page",
    doc: "LiveView event name for page changes"
  )

  attr(:page_url, :any, default: nil, doc: "URL pattern for page links")
  attr(:page_url_marker, :string, default: "{page}", doc: "Marker to replace with page number")

  attr(:page_link_type, :string,
    default: "patch",
    values: ~w(patch navigate href),
    doc: "Phoenix link type"
  )

  attr(:prev_label, :string,
    default: "Previous",
    doc: "Screen reader label for the previous button"
  )

  attr(:next_label, :string, default: "Next", doc: "Screen reader label for the next button")

  attr(:pagination_label, :string,
    default: "Pagination",
    doc: "Accessible label for the pagination nav element"
  )

  attr(:prev_page_label, :string,
    default: "Previous page",
    doc: "Accessible label for the previous page button"
  )

  attr(:next_page_label, :string,
    default: "Next page",
    doc: "Accessible label for the next page button"
  )

  attr(:ellipsis_label, :string,
    default: "More pages",
    doc: "Accessible label for ellipsis indicators"
  )

  attr(:page_button_label, :string,
    default: "Page {page}",
    doc: "Label template for page number buttons ({page} replaced with number)"
  )

  attr(:el_size, :string,
    default: nil,
    values: [nil, "xs", "sm", "md", "lg"],
    doc: "Pagination control size"
  )

  attr(:el_color, :string,
    default: nil,
    values: [nil, "primary", "secondary", "neutral"],
    doc: "Pagination color variant"
  )

  attr(:rest, :global)

  slot(:inner_block, required: false, doc: "optional extra content after the pagination controls")

  # Native controls preserve Phoenix patch/navigate links and LiveView event attributes.
  def dm_pagination(assigns) do
    {max_page, pages} = generate_pages(assigns.total, assigns.page_size, assigns.page_num)

    assigns =
      assigns
      |> assign(:max_page, max_page)
      |> assign(:pages, pages)
      |> assign(:pagination_class, pagination_class(assigns.el_size))
      |> assign(
        :active_class,
        assigns.el_color == "secondary" && "pagination-item-active-secondary"
      )
      |> assign(:control_size_style, pagination_control_size_style(assigns.el_size))
      |> assign(:color_style, pagination_color_style(assigns.el_color))

    ~H"""
    <nav
      id={@id}
      class={[
        "relative flex items-center gap-2",
        (@show_page_jumper || @show_size_changer) && "max-w-full overflow-x-auto p-1",
        @class
      ]}
      aria-label={@pagination_label}
      {@rest}
    >
      <div :if={@show_total} class="flex items-center gap-1 text-sm text-on-surface-variant">
        <.dm_mdi name="view-dashboard" class="w-5 h-5" />
        <code>{@total}</code>
      </div>
      <ul
        class={@pagination_class}
        data-size={@el_size}
        data-color={@el_color}
        style={@color_style}
      >
        <li class="flex items-center">
          <button
            :if={is_nil(@page_url) || @page_num == 1}
            type="button"
            aria-label={@prev_page_label}
            phx-click={if(@page_num == 1, do: nil, else: @update_event)}
            phx-value-current={if(@page_num == 1, do: nil, else: @page_num - 1)}
            disabled={@page_num == 1}
            aria-disabled={@page_num == 1 && "true"}
            class="pagination-prev"
            style={@control_size_style}
          >
            <span class="sr-only">{@prev_label}</span>
            <.dm_mdi name="page-previous" class="w-5 h-5" />
          </button>
          <.link
            :if={!is_nil(@page_url) && @page_num > 1}
            href={
              if(@page_link_type == "href",
                do: page_url(@page_url, @page_url_marker, @page_num - 1)
              )
            }
            patch={
              if(@page_link_type == "patch",
                do: page_url(@page_url, @page_url_marker, @page_num - 1)
              )
            }
            navigate={
              if(@page_link_type == "navigate",
                do: page_url(@page_url, @page_url_marker, @page_num - 1)
              )
            }
            aria-label={@prev_page_label}
            class="pagination-prev"
            style={@control_size_style}
          >
            <span class="sr-only">{@prev_label}</span>
            <.dm_mdi name="page-previous" class="w-5 h-5" />
          </.link>
        </li>

        <%= for p <- @pages do %>
          <li :if={is_binary(p)} class="flex items-center">
            <span class="pagination-ellipsis" style={@control_size_style}>
              <span class="sr-only">{@ellipsis_label}</span>
            </span>
          </li>
          <li :if={!is_binary(p)} class="flex items-center">
            <button
              :if={is_nil(@page_url)}
              type="button"
              phx-click={@update_event}
              phx-value-current={p}
              aria-label={format_label(@page_button_label, %{"page" => p})}
              aria-current={p == @page_num && "page"}
              data-active={p == @page_num}
              class={["pagination-item", p == @page_num && @active_class]}
              style={@control_size_style}
            >
              {p}
            </button>
            <.link
              :if={!is_nil(@page_url)}
              href={
                if(@page_link_type == "href", do: page_url(@page_url, @page_url_marker, p))
              }
              patch={
                if(@page_link_type == "patch", do: page_url(@page_url, @page_url_marker, p))
              }
              navigate={
                if(@page_link_type == "navigate", do: page_url(@page_url, @page_url_marker, p))
              }
              aria-label={format_label(@page_button_label, %{"page" => p})}
              aria-current={p == @page_num && "page"}
              data-active={p == @page_num}
              class={["pagination-item", p == @page_num && @active_class]}
              style={@control_size_style}
            >
              {p}
            </.link>
          </li>
        <% end %>

        <li class="flex items-center">
          <button
            :if={is_nil(@page_url) || @page_num == @max_page}
            type="button"
            aria-label={@next_page_label}
            phx-click={if(@page_num == @max_page, do: nil, else: @update_event)}
            phx-value-current={if(@page_num == @max_page, do: nil, else: @page_num + 1)}
            disabled={@page_num == @max_page}
            aria-disabled={@page_num == @max_page && "true"}
            class="pagination-next"
            style={@control_size_style}
          >
            <span class="sr-only">{@next_label}</span>
            <.dm_mdi name="page-next" class="w-5 h-5" />
          </button>
          <.link
            :if={!is_nil(@page_url) && @page_num < @max_page}
            href={
              if(@page_link_type == "href",
                do: page_url(@page_url, @page_url_marker, @page_num + 1)
              )
            }
            patch={
              if(@page_link_type == "patch",
                do: page_url(@page_url, @page_url_marker, @page_num + 1)
              )
            }
            navigate={
              if(@page_link_type == "navigate",
                do: page_url(@page_url, @page_url_marker, @page_num + 1)
              )
            }
            aria-label={@next_page_label}
            class="pagination-next"
            style={@control_size_style}
          >
            <span class="sr-only">{@next_label}</span>
            <.dm_mdi name="page-next" class="w-5 h-5" />
          </.link>
        </li>
        <li :if={@show_size_changer} class="flex items-center">
          <.pagination_size_changer
            id={@id && "#{@id}-size"}
            page_size={@page_size}
            page_size_options={@page_size_options}
            event={@page_size_event}
            target={@rest[:"phx-target"]}
            label={@page_size_label}
            disabled={false}
          />
        </li>
        <li :if={@show_page_jumper} class="flex items-center">
          <.pagination_jumper
            id={@id && "#{@id}-jumper"}
            page_num={@page_num}
            max_page={@max_page}
            event={@update_event}
            change_event={nil}
            target={@rest[:"phx-target"]}
            label={@jump_to_page_label}
            disabled={false}
          />
        </li>
      </ul>
      {render_slot(@inner_block)}
    </nav>
    """
  end

  @doc """
  Generates a compact/thin pagination control.

  Shows only current page with prev/next buttons, suitable for mobile or limited space.

  ## Examples

      <.dm_pagination_thin page_num={5} page_size={15} total={100} update_event="update-page" loading={false} />

  """
  @doc type: :component
  attr(:id, :any, default: nil, doc: "HTML id attribute")
  attr(:class, :any, default: nil, doc: "additional CSS classes")
  attr(:loading, :boolean, default: false, doc: "show loading state")
  attr(:show_page_jumper, :boolean, default: false, doc: "show page number input")
  attr(:show_size_changer, :boolean, default: false, doc: "Show the items-per-page selector")

  attr(:page_size_options, :list,
    default: [10, 20, 50, 100],
    doc: "Selectable page sizes as positive integers; the current size is always included"
  )

  attr(:page_size_event, :string,
    default: "update_page_size",
    doc: "LiveView event receiving the selected page_size"
  )

  attr(:page_size_label, :string,
    default: "Page size",
    doc: "Accessible label for the size selector"
  )

  attr(:page_size, :integer, default: 10, doc: "items per page")
  attr(:page_num, :integer, default: 1, doc: "current page number")
  attr(:total, :integer, default: 0, doc: "total number of items")
  attr(:show_total, :boolean, default: false, doc: "show total count")

  attr(:update_event, :string,
    default: "update_current_page",
    doc: "LiveView event name for page changes"
  )

  attr(:prev_label, :string,
    default: "Previous",
    doc: "Screen reader label for the previous button"
  )

  attr(:next_label, :string, default: "Next", doc: "Screen reader label for the next button")

  attr(:pagination_label, :string,
    default: "Pagination",
    doc: "Accessible label for the pagination nav element"
  )

  attr(:prev_page_label, :string,
    default: "Previous page",
    doc: "Accessible label for the previous page button"
  )

  attr(:next_page_label, :string,
    default: "Next page",
    doc: "Accessible label for the next page button"
  )

  attr(:jump_to_page_label, :string,
    default: "Jump to page",
    doc: "Accessible label for the page jumper input"
  )

  attr(:page_button_label, :string,
    default: "Page {page}",
    doc: "Label template for page number buttons ({page} replaced with number)"
  )

  attr(:rest, :global)

  def dm_pagination_thin(assigns) do
    {max_page, _pages} = generate_pages(assigns.total, assigns.page_size, assigns.page_num)

    assigns = assigns |> assign(:max_page, max_page)

    ~H"""
    <nav
      id={@id}
      class={[
        "relative pagination",
        (@show_page_jumper || @show_size_changer) && "max-w-full overflow-x-auto p-1",
        @class
      ]}
      aria-label={@pagination_label}
      aria-busy={@loading && "true"}
      {@rest}
    >
      <div :if={@show_total} class="pagination-info">
        <.dm_mdi name="view-dashboard" class="w-5 h-5" />
        <code>{@total}</code>
      </div>
      <button
        type="button"
        aria-label={@prev_page_label}
        phx-click={if(@page_num == 1 || @loading, do: nil, else: @update_event)}
        phx-value-current={if(@page_num == 1, do: nil, else: @page_num - 1)}
        disabled={@page_num == 1}
        aria-disabled={@page_num == 1 && "true"}
        class={["pagination-prev", @loading && "opacity-50"]}
      >
        <span class="sr-only">{@prev_label}</span>
        <.dm_mdi name="chevron-left" class="w-5 h-5" />
      </button>

      <button
        type="button"
        phx-click={!@loading && @update_event}
        phx-value-current={@page_num}
        aria-label={format_label(@page_button_label, %{"page" => @page_num})}
        aria-current="page"
        class="pagination-item pagination-item-active"
      >
        {@page_num}
      </button>

      <button
        type="button"
        aria-label={@next_page_label}
        phx-click={if(@page_num == @max_page || @loading, do: nil, else: @update_event)}
        phx-value-current={if(@page_num == @max_page, do: nil, else: @page_num + 1)}
        disabled={@page_num == @max_page}
        aria-disabled={@page_num == @max_page && "true"}
        class={["pagination-next", @loading && "opacity-50"]}
      >
        <span class="sr-only">{@next_label}</span>
        <.dm_mdi name="chevron-right" class="w-5 h-5" />
      </button>

      <.pagination_size_changer
        :if={@show_size_changer}
        id={@id && "#{@id}-size"}
        page_size={@page_size}
        page_size_options={@page_size_options}
        event={@page_size_event}
        target={@rest[:"phx-target"]}
        label={@page_size_label}
        disabled={@loading}
      />
      <.pagination_jumper
        :if={@show_page_jumper}
        id={@id && "#{@id}-jumper"}
        page_num={@page_num}
        max_page={@max_page}
        event={@update_event}
        change_event={@update_event}
        target={@rest[:"phx-target"]}
        label={@jump_to_page_label}
        disabled={@loading}
      />
    </nav>
    """
  end

  defp pagination_size_changer(assigns) do
    options =
      [max(assigns.page_size, 1) | assigns.page_size_options]
      |> Enum.filter(&(is_integer(&1) and &1 > 0))
      |> Enum.uniq()
      |> Enum.sort()

    assigns = assign(assigns, :options, options)

    ~H"""
    <form id={@id} class="pagination-size-changer" phx-change={!@disabled && @event} phx-target={@target}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />
      </svg>
      <select name="page_size" aria-label={@label} disabled={@disabled}>
        <option :for={size <- @options} value={size} selected={size == max(@page_size, 1)}>{size}</option>
      </select>
      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </form>
    """
  end

  defp pagination_jumper(assigns) do
    ~H"""
    <form
      id={@id}
      class="pagination-input pagination-jumper"
      phx-change={!@disabled && @change_event}
      phx-submit={!@disabled && @event}
      phx-target={@target}
    >
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 12h12m-5-5 5 5-5 5m9-12v14" />
      </svg>
      <input
        type="number"
        name="current"
        aria-label={@label}
        min={1}
        max={@max_page}
        phx-debounce={@change_event && 300}
        oninput={@change_event && "this.value = Math.round(this.value);if(this.value<1){this.value=1}if(this.value>#{@max_page}){this.value=#{@max_page}}"}
        value={@page_num}
        required
        disabled={@disabled}
      />
    </form>
    """
  end

  defp page_url(url, marker, page), do: String.replace(url, marker, "#{page}")

  defp pagination_class("sm"), do: "pagination pagination-sm"
  defp pagination_class("xs"), do: "pagination pagination-xs"
  defp pagination_class("lg"), do: "pagination pagination-lg"
  defp pagination_class(_size), do: "pagination"

  defp pagination_control_size_style("xs") do
    "min-width: 1.5rem; height: 1.5rem; padding: 0 0.25rem; font-size: 0.75rem;"
  end

  defp pagination_control_size_style(_size), do: false

  defp pagination_color_style("neutral") do
    "--color-primary: var(--color-neutral); --color-primary-content: var(--color-neutral-content);"
  end

  defp pagination_color_style(_color), do: false

  defp generate_pages(total, page_size, page_num) do
    safe_page_size = max(page_size, 1)

    max_page =
      if total > 0 do
        (total / safe_page_size) |> ceil()
      else
        1
      end

    pages =
      cond do
        max_page == 1 ->
          [1]

        max_page <= 7 ->
          1..max_page |> Enum.to_list()

        page_num < 3 ->
          [1, 2, 3, "...", max_page - 2, max_page - 1, max_page]

        page_num == 3 ->
          [1, 2, 3, 4, "...", max_page - 2, max_page - 1, max_page]

        page_num > 3 && page_num < max_page - 2 ->
          [1, "...", page_num - 1, page_num, page_num + 1, "...", max_page]

        page_num == max_page - 2 ->
          [1, 2, 3, "...", max_page - 3, max_page - 2, max_page - 1, max_page]

        page_num > max_page - 2 ->
          [1, 2, 3, "...", max_page - 2, max_page - 1, max_page]

        true ->
          [1]
      end

    {max_page, pages}
  end
end
