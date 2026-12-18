---
name: duskmoon-components
description: Build React or Next.js interfaces using @duskmoon-dev/components. Choose native React controls and workflows, apply themes, compose settings, or wire Data Grid, forms and pickers.
---

# Duskmoon React Components

Use `@duskmoon-dev/components@2.7.1` with React and React DOM 19 or later and `@duskmoon-dev/core@2.7.1`. Import `@duskmoon-dev/components/styles.css` once in the app entry or Next.js layout. This stylesheet includes Core. Native React components need no Elements registration. Keep hooks and event handlers in client components. [Web 2.7.1 release](https://github.com/duskmoon-dev/duskmoon-web/releases/tag/v2.7.1)

If TypeScript reports `TS2882` on the CSS import, check the app's CSS types. With no framework declaration, put `declare module "@duskmoon-dev/components/styles.css";` in a global `.d.ts` file included by `tsconfig.json`. The declaration covers type checking. Keep the actual stylesheet import.

```tsx
import { Button } from "@duskmoon-dev/components/button";

export function SaveButton() {
  return <Button type="submit" color="primary" appearance="filled" size="md">Save</Button>;
}
```

Use the button inside a form with a submit handler. For secondary actions set `type="button"`. Use `appearance="ghost"` for a quiet dismissal, `color="error"` for a destructive action and `isLoading` for a pending action. For icons, `leftIcon` and `rightIcon` take React nodes. `DmIcon` from `@duskmoon-dev/components/icon` takes a definition from a matching `@duskmoon-dev/icons/ui/*` import.

## Choose the composition

The root and feature subpaths share context. Choose imports for clarity and check the installed declarations before using a prop.

- Use `Button`, `Input`, `Table`, `Select`, and `Tabs` for native React building blocks.
- Use `DmLayout`, `DmSearch`, `DmTable`, and `DmProTable` for composed application workflows. Keep an existing `Table` for straightforward rows. Choose `DataGrid` when users need its built-in query, column or selection controls. For example, `@duskmoon-dev/components/dm-table` exports `DmTable` and `DmTableColumnsType`.
- Use `@duskmoon-dev/components/json-schema-form` for the schema-driven form and `@duskmoon-dev/components/chat` for composed chat. Configure optional rich-composer peers only for the rich entry the app uses.
- Use `Pagination` from `@duskmoon-dev/components/pagination` for a standalone one-based pager. Pass `showSizeChanger` and `showQuickJumper` to enable both controls.
- Use `@duskmoon-dev/components/theme`, `/classes`, and `/utils` for exported infrastructure helpers.

```tsx
"use client";

import { Input } from "@duskmoon-dev/components/input";

export function SearchField({ search }: { search: (query: string) => void }) {
  return <Input.Search aria-label="Search records" allowClear onSearch={search} />;
}
```

## Theme and layout

Keep one theme owner. If the app already sets `data-theme` on `<html>`, use that preference. Otherwise the `/theme` entry provides `ThemeProvider` and `useTheme`. The optional `ThemeInitScript` in the document head uses the default `duskmoon-theme` storage key and Sunshine fallback. For a Forest default, initialize `data-theme="forest"` in the host and use `<ThemeProvider defaultTheme="forest">`. Ensure the host's initialization also respects a saved theme before first paint.

```tsx
"use client";

import { Button } from "@duskmoon-dev/components/button";
import { useTheme, type DmTheme } from "@duskmoon-dev/components/theme";

const paired: Record<DmTheme, DmTheme> = {
  sunshine: "moonlight", moonlight: "sunshine",
  forest: "ocean", ocean: "forest",
};

export function ChangeMode() {
  const { theme, setTheme } = useTheme();
  if (!theme) return null;
  const next = paired[theme];
  return (
    <Button type="button" appearance="ghost" onClick={() => setTheme(next)}>
      Switch to {next}
    </Button>
  );
}
```

Render `ChangeMode` inside the provider. Keep that provider mounted as the page changes. For custom surfaces pair `--color-surface` with `--color-on-surface` and a primary fill with `--color-primary-content`. Test keyboard focus and the selected row across theme changes.

## Grouped settings

Group related preferences with `SettingsList` and `SettingsSection`. Use `SettingsTile.Link` for navigation and `SettingsTile` with a `trailing` value or custom control. Bind `checked` and `onCheckedChange` on `SettingsTile.Switch`.

For an immediate preference, supply the last confirmed value and a save function that rejects on failure. Guard duplicate changes in the handler so the switch keeps keyboard focus while saving. Announce the outcome next to the switch.

```tsx
"use client";

import { useState } from "react";
import { SettingsList, SettingsSection, SettingsTile } from "@duskmoon-dev/components/settings";

type Props = { initialChecked: boolean; save: (checked: boolean) => Promise<void> };

export function Notifications({ initialChecked, save }: Props) {
  const [checked, setChecked] = useState(initialChecked);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "failed">("idle");

  async function change(next: boolean) {
    if (status === "saving") return;
    const previous = checked;
    setChecked(next);
    setStatus("saving");
    try {
      await save(next);
      setStatus("saved");
    } catch {
      setChecked(previous);
      setStatus("failed");
    }
  }

  return (
    <SettingsList>
      <SettingsSection title="Notifications">
        <SettingsTile.Switch
          title="Email updates"
          description={
            <span role="status">
              {status === "idle" && "Receive a weekly summary."}
              {status === "saving" && "Saving…"}
              {status === "saved" && "Saved."}
              {status === "failed" && "Save failed. Previous setting restored. Toggle to retry."}
            </span>
          }
          checked={checked}
          onCheckedChange={change}
        />
      </SettingsSection>
    </SettingsList>
  );
}
```

For a form with a Save button, keep the draft in the form owner instead. Pass a `name` for native form submission. An unchecked switch contributes no entry to `FormData`, so handle the false case explicitly.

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

- For Advanced search, set `filter.presentation` to `"radio"` on a boolean or enum column with the `eq` operator. On a timestamp column, `"date-time-picker"` displays bounds in UTC. Apply commits the picker value to the draft, and Search applies the filters to the rows. [Versioned Data Grid column guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/packages/react/components/README.md#datagrid)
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

Use `DateTimePicker` from the same subpath for a single value with `inputProps.name`. Place named inputs inside a form to submit confirmed strings. The date-time values are local ISO strings without an offset. Apply commits a draft and Cancel discards it. [Versioned picker contracts](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/packages/react/components/README.md)

Check the installed package's `exports` and TypeScript declarations for the version your app uses. See the [Web docs](https://duskmoon-dev.github.io/duskmoon-web/) for examples.
