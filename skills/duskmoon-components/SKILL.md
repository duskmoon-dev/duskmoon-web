---
name: duskmoon-components
description: Integrate native Duskmoon React components in React or Next.js apps, including package styles, grouped settings, Data Grid, date and time pickers, and Dm workflow components.
---

# Duskmoon React Components

Use `@duskmoon-dev/components@2.6.0` with React 19 or later, compatible `react-dom`, and `@duskmoon-dev/core@2.6.0`. Import `@duskmoon-dev/components/styles.css` once in the app entry or Next.js App Router layout. Follow the app's server/client boundary for components that use state or browser APIs. [Web 2.6.0 release](https://github.com/duskmoon-dev/duskmoon-web/releases/tag/v2.6.0)

```tsx
import { Button } from "@duskmoon-dev/components/button";

export function SaveButton() {
  return <Button color="primary" appearance="filled" size="md">Save</Button>;
}
```

Prefer public subpath imports for feature code. The root export can mix multiple components and infrastructure helpers. Read the actual TypeScript props, including the package's compatibility helpers initially inspired by other libraries.

- Use `Button`, `Input`, `Table`, `Select`, and `Tabs` for native React building blocks.
- Use `DmLayout`, `DmSearch`, `DmTable`, and `DmProTable` for composed application workflows. For example, `@duskmoon-dev/components/dm-table` exports `DmTable` and `DmTableColumnsType`.
- Use `@duskmoon-dev/components/json-schema-form` for the schema-driven form and `@duskmoon-dev/components/chat` for composed chat. Configure optional rich-composer peers only for the rich entry the app uses.
- Use `Pagination` from `@duskmoon-dev/components/pagination` for a standalone one-based pager. Pass `showSizeChanger` and `showQuickJumper` to enable both controls.
- Use `@duskmoon-dev/components/theme`, `/classes`, and `/utils` for exported infrastructure helpers.

```tsx
import { Input } from "@duskmoon-dev/components/input";

export function SearchField() {
  return <Input.Search allowClear placeholder="Search records" onSearch={console.log} />;
}
```

## Grouped settings

Group related preferences with `SettingsList` and `SettingsSection`. Use `SettingsTile.Link` for navigation and `SettingsTile` with a `trailing` value or custom control. Bind `checked` and `onCheckedChange` on `SettingsTile.Switch`.

```tsx
"use client";

import { useState } from "react";
import { SettingsList, SettingsSection, SettingsTile } from "@duskmoon-dev/components/settings";

export function Notifications() {
  const [emailUpdates, setEmailUpdates] = useState(false);
  return (
    <SettingsList>
      <SettingsSection title="Notifications">
        <SettingsTile.Switch
          title="Email updates"
          description="Receive a weekly summary."
          name="email_updates"
          checked={emailUpdates}
          onCheckedChange={setEmailUpdates}
        />
      </SettingsSection>
    </SettingsList>
  );
}
```

## Searchable Data Grid

Use stable string row IDs and durable column IDs. Set `searchable`, `filter`, and `sort` on the columns that support those operations. **Advanced search** applies draft conditions together. **Grid settings** controls display density, font size, and column visibility, order, and pinning. The footer groups page navigation, page size, and the page jumper.

```tsx
"use client";

import { DataGrid, type DataGridColumn } from "@duskmoon-dev/components/data-grid";

type Order = { id: string; customer: string; amount: number };
const rows: Order[] = [{ id: "1001", customer: "Ana Reyes", amount: 4.99 }];
const columns: DataGridColumn<Order>[] = [
  { id: "order", field: "id", label: "Order", valueType: "text", pin: "left" },
  {
    id: "customer", field: "customer", label: "Customer", valueType: "text",
    searchable: true, filter: {}, sort: {},
  },
  { id: "amount", field: "amount", label: "Amount", valueType: "number", align: "right" },
];

export function Orders() {
  return (
    <DataGrid
      gridId="orders"
      role="region"
      aria-label="Orders"
      columns={columns}
      rows={rows}
      getRowId={(row) => row.id}
      selectable
      showTotal
      pageSizes={[10, 20, 50]}
      rowActions={[{ name: "open", label: "Open", description: "View the order details." }]}
      onRowAction={(_row, id, action) => console.log(action, id)}
    />
  );
}
```

- For Advanced search, set `filter.presentation` to `"radio"` on a boolean or enum column with the `eq` operator. On a timestamp column, `"date-time-picker"` displays bounds in UTC. Apply commits the picker value to the draft, and Search applies the filters to the rows. [Versioned Data Grid column guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.6.0/packages/react/components/README.md#datagrid)
- Row action buttons show their label and description on hover or focus. Supply `icon` for a custom glyph. Pass `toolbarActions` with `name`, `label`, `description`, `icon`, and `onClick`. Mark the main action `primary`. Use `onSelectionChange` and its `selection.rowIds` to enable Edit and Delete for selected records.
- Use `loading` to show skeletons on the first load and keep cached rows and paging visible during refresh. The grid disables row selection and actions in flight. Pass `onRefresh` to reload the current query, and `showTotal` to display the current result range. Use `emptyMessage` and `emptyContent` for an empty result, or `error`, `errorContent`, and `onRetry` for a failed load.
- Use `query` and `onQueryChange` with `mode="server"` to request a zero-based page. Pass the current page and `rowCount` or `hasNextPage`. For request-scoped results, pass the expected `request` and give `result` the matching token and revision.
- Use a `DataGridHandle` ref to read or restore a saved view and to scroll to a loaded row by ID. The same grid subpath exports `Search`, `FilterBar`, `FilterChips`, and `ColumnSettings` for separate use. [Data Grid examples](https://duskmoon-dev.github.io/duskmoon-web/react/components/data-grid/)

## Date and time forms

Import `DatePicker` from `@duskmoon-dev/components/date-picker` for dates and `TimePicker` from `@duskmoon-dev/components/time-picker` for times. Both have a `.RangePicker`. Migrate `DmDatePicker` imports to `DatePicker` and replace the `dm-date-picker` JSON Schema `x-widget` value with `date-picker`. Use `date-time-picker` and `date-time-range-picker` for local date-time schema fields.

```tsx
"use client";

import { DateTimeRangePicker } from "@duskmoon-dev/components/date-time-picker";

export function MaintenanceWindow() {
  return (
    <DateTimeRangePicker
      label="Maintenance window"
      defaultValue={["2026-11-29T09:00:00", "2026-11-29T10:00:00"]}
      startInputProps={{ name: "starts_at", "aria-label": "Starts at" }}
      endInputProps={{ name: "ends_at", "aria-label": "Ends at" }}
    />
  );
}
```

Use `DateTimePicker` from the same subpath for a single value with `inputProps.name`. Place named inputs inside a form to submit confirmed strings. The date-time values are local ISO strings without an offset. Apply commits a draft and Cancel discards it. [Versioned picker contracts](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.6.0/packages/react/components/README.md)

Check the installed package's `exports` and TypeScript declarations for the version your app uses. See the [Web docs](https://duskmoon-dev.github.io/duskmoon-web/) for examples.
