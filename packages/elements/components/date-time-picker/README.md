# @duskmoon-dev/el-date-time-picker

Select a date, a time, or a local date and time. Each mode supports a single
value or a range with independently editable endpoints.
Import the Duskmoon Core stylesheet and register the element.

```css
@import '@duskmoon-dev/core';
```

```js
import '@duskmoon-dev/el-date-time-picker/register';

const picker = document.querySelector('#activity-range');
picker.presets = [
  { label: '7 days', value: { days: 7 } },
  { label: 'Yesterday', value: { days: 1, daysAgo: 1 } },
  { label: 'Today', value: { days: 1 } },
];
```

```html
<el-dm-date-time-picker
  label="Starts at"
  name="starts_at"
  value="2026-11-29T09:30:00"
></el-dm-date-time-picker>

<el-dm-date-time-picker
  id="activity-range"
  range
  label="Activity range"
  start-name="activity[start]"
  end-name="activity[end]"
></el-dm-date-time-picker>
```

Provide an initial range with `start` and `end`. The `value` property and the
bubbling `change` event's `detail.value` hold the committed string, pair of
strings, or `null`. Apply commits a selection. Cancel and Escape discard
draft edits. Form reset restores the values from the initial attributes.

| Mode          | Committed and submitted format |
| ------------- | ------------------------------ |
| `mode="date"` | `YYYY-MM-DD`                   |
| `mode="time"` | `HH:mm:ss`                     |
| Omitted       | `YYYY-MM-DDTHH:mm:ss`          |

Use `range` with any mode. Time pickers support `use-12-hours` and
`time-format` to format the editable display. Both keep the submitted value
in 24-hour format.

Range presets accept a pair of fixed strings or a function returning a pair.
Date and date-time ranges also accept a local calendar-day rule.
Calendar-day rules include today unless `daysAgo`
selects an earlier day.

Use `min` and `max` for inclusive bounds. `precision` accepts `minute` and
`second`. `size` accepts `sm`, `md`, and `lg`. `status` accepts `success` and
`error`. The element supports the native `required`, `disabled`, and `form`
attributes.
