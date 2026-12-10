# Duskmoon Phoenix

Duskmoon Phoenix provides HEEx components styled with Duskmoon Core. The Hex
package supplies the components and the npm package supplies styles, LiveView
hooks, and SVG assets. Both distributions share the Duskmoon Web version.

Add the Hex dependency to your application:

```elixir
{:duskmoon_phoenix, "2.6.1"}
```

Use `DuskmoonPhoenix.Component` in your view helpers:

```elixir
defp html_helpers do
  quote do
    use DuskmoonPhoenix.Component
  end
end
```

Install the npm distribution at the same version and import its CSS:

```sh
bun add --exact duskmoon_phoenix@2.6.1
```

```css
@import "duskmoon_phoenix/css";
```

For an application that generates Tailwind CSS v4 utilities, import the compiled
Phoenix stylesheet before `@import "tailwindcss"` and include the Hex dependency
in the Tailwind scan. [Tailwind setup](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.6.1/phoenix/apps/duskmoon_phoenix/guides/getting-started.md#combine-compiled-styles-with-tailwind-utilities)

Import the native hooks where you configure your app's LiveSocket:

```js
import * as DuskmoonHooks from "duskmoon_phoenix/hooks";

// Merge DuskmoonHooks into the hooks option of your LiveSocket.
```

A basic Phoenix app uses Core and browser controls. Native settings pages use
`dm_settings_list`, `dm_settings_section`, and their tiles. For the assets used
by the optional React and Elements integrations, see the
[setup guide](guides/getting-started.md).

## Date-time pickers

Use the native hooks above to enable the calendar and time columns. Single
pickers bind one form field, and range pickers bind independent start and end
fields inside one control. A LiveView form receives its normal `phx-change`
after Apply or Clear.

| Single component | Range component | Form value format |
| --- | --- | --- |
| `dm_date_picker` | `dm_date_range_picker` | `2026-11-29` |
| `dm_time_picker` | `dm_time_range_picker` | `09:30:00` |
| `dm_datetime_picker` | `dm_datetime_range_picker` | `2026-11-29T09:30:00` |

```heex
<.dm_datetime_picker field={@form[:starts_at]} label="Starts at" />
<.dm_date_picker field={@form[:departure]} label="Departure" />
<.dm_time_picker field={@form[:opens_at]} label="Opening time" use_12_hours />

<.dm_datetime_range_picker
  id="activity-range"
  start_field={@form[:from]}
  end_field={@form[:to]}
  label="Activity range"
  presets={[
    %{label: "7 days", value: %{days: 7}},
    %{label: "Yesterday", value: %{days: 1, days_ago: 1}},
    %{label: "Today", value: %{days: 1}}
  ]}
/>
```

Date and date-time range shortcuts include today by default and use the browser's
local calendar. Use `value: [start, end]` to configure a fixed range. Set
`use_12_hours` and `format` on a time picker to customize its display.

### JSON Schema Form

Pass these field definitions in the `properties` of a schema used with
`dm_react_form`. Apply emits a local date-time string or a complete two-value
array. Use the widget annotations for local times. JSON Schema's standard
`format: "date-time"` validates RFC 3339 timestamps with a time-zone offset.

```elixir
%{
  "date" => %{"type" => "string", "x-widget" => "date-picker"},
  "time" => %{"type" => "string", "x-widget" => "time-picker"},
  "starts_at" => %{"type" => "string", "x-widget" => "date-time-picker"},
  "activity" => %{
    "type" => "array",
    "items" => %{"type" => "string"},
    "minItems" => 2,
    "maxItems" => 2,
    "x-widget" => "date-time-range-picker",
    "x-widget-options" => %{
      "presets" => [%{"label" => "7 days", "value" => %{"days" => 7}}]
    }
  }
}
```
