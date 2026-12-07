import React, { createRef, useState } from "react";
import { expect, test } from "bun:test";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import {
  createGridDefaults,
  createRequestGate,
  type DataResult,
  type GridEvent,
  type QueryState,
  type RequestToken,
} from "@duskmoon-dev/data-grid-core";
import {
  ColumnSettings,
  DataGrid,
  Search,
  type ColumnSettingsAction,
  type DataGridColumn,
  type DataGridHandle,
} from "./index";
import fixture from "../../../../../../specs/data-grid/v1/fixture.json";

const { rows } = fixture;
type Record = (typeof rows)[number];
const columns = (fixture.columns as DataGridColumn<Record>[]).map((column) => ({
  ...column,
  filter:
    column.id === "kind"
      ? {
          options: [
            { value: "alpha", label: "Alpha" },
            { value: "beta", label: "Beta" },
            { value: "gamma", label: "Gamma" },
          ],
        }
      : column.filter,
}));
const getRowId = (record: Record) => record.id;
const base = { gridId: "fixture", columns, rows, getRowId };
const rowIds = () =>
  Array.from(document.querySelectorAll("tbody tr[data-row-id]"), (row) =>
    row.getAttribute("data-row-id"),
  );
const queryTrigger = () =>
  screen.getByRole("button", { name: "Query details" });
const queryPanel = () => screen.getByRole("dialog", { name: "Query details" });
const settingsTrigger = () =>
  screen.getByRole("button", { name: "Grid settings" });
const settings = () =>
  within(screen.getByRole("dialog", { name: "Grid settings" }));

function useQueryAction(name: string) {
  fireEvent.click(queryTrigger());
  const panel = queryPanel();
  fireEvent.click(within(panel).getByRole("button", { name }));
  fireEvent.keyDown(panel, { key: "Escape" });
}

test("showTotal follows client filters, keywords, page size, and page", () => {
  render(
    <DataGrid
      {...base}
      defaultQuery={{ pageSize: 3 }}
      pageSizes={[1, 3]}
      showTotal={(total, [start, end]) => `${start} to ${end} of ${total}`}
      search={{ mode: "submit" }}
    />,
  );
  const nextPage = () =>
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByText("1 to 3 of 6")).toBeTruthy();
  nextPage();
  expect(screen.getByText("4 to 6 of 6")).toBeTruthy();
  fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), {
    target: { value: "alpha" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search", exact: true }));
  expect(screen.getByText("1 to 2 of 2")).toBeTruthy();
  fireEvent.change(screen.getByRole("combobox", { name: "Page size" }), {
    target: { value: "1" },
  });
  nextPage();
  expect(screen.getByText("2 to 2 of 2")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Advanced search" }));
  const advanced = within(
    screen.getByRole("dialog", { name: "Advanced search" }),
  );
  fireEvent.change(advanced.getByRole("spinbutton", { name: "Amount to" }), {
    target: { value: "0" },
  });
  fireEvent.click(
    advanced.getByRole("button", { name: "Search", exact: true }),
  );
  expect(screen.getByText("0 to 0 of 0")).toBeTruthy();
});

test("showTotal distinguishes an unknown server total and retains the confirmed range while loading", () => {
  const { query } = createGridDefaults(columns, {
    query: { pageIndex: 1, pageSize: 3 },
  });
  const props = {
    ...base,
    mode: "server" as const,
    hasNextPage: true,
    query,
    showTotal: true,
  };
  const { rerender } = render(<DataGrid {...props} rows={rows.slice(3, 5)} />);
  expect(screen.getByText("4–5/?")).toBeTruthy();
  rerender(<DataGrid {...props} loading rows={[]} />);
  expect(screen.getByText("4–5/?")).toBeTruthy();
  rerender(
    <DataGrid
      {...props}
      rows={rows.slice(3, 5)}
      hasNextPage={false}
      rowCount={5}
    />,
  );
  expect(screen.getByText("4–5/5")).toBeTruthy();
});

test("initial loading uses one skeleton per page slot and exposes only the first page and its size", () => {
  const { container } = render(
    <DataGrid
      {...base}
      rows={[]}
      loading
      selectable
      showTotal
      defaultQuery={{ pageSize: 3 }}
    />,
  );
  expect(
    container.querySelectorAll('tbody tr[aria-hidden="true"]:has(.skeleton)'),
  ).toHaveLength(3);
  expect(container.querySelector(".data-grid-pagination-summary")).toBeNull();
  expect(screen.getByRole("table").getAttribute("aria-rowcount")).toBe("-1");
  const nav = within(
    screen.getByRole("navigation", { name: "Data grid pagination" }),
  );
  expect(nav.getAllByRole("button")).toHaveLength(1);
  expect(
    nav.getByRole("button", { name: "Page 1" }).getAttribute("aria-current"),
  ).toBe("page");
  expect(
    nav.getByRole<HTMLSelectElement>("combobox", { name: "Page size" }).value,
  ).toBe("3");
  expect(nav.queryByRole("spinbutton")).toBeNull();
});

test("refresh keeps cached rows and selection while paging, resizing, and receiving new rows", () => {
  let refreshes = 0;
  const props = {
    ...base,
    defaultQuery: { pageSize: 2 },
    defaultSelection: { rowIds: ["s2"] },
    pageSizes: [2, 3],
    selectable: true,
    showTotal: true,
    onRowAction: () => {},
    onRefresh: () => refreshes++,
  };
  const { container, rerender } = render(<DataGrid {...props} />);
  const refresh = screen.getByRole("button", { name: "Refresh rows" });
  fireEvent.click(refresh);
  expect(refreshes).toBe(1);
  rerender(<DataGrid {...props} rows={[]} loading />);
  expect(rowIds()).toEqual(["s1", "s2"]);
  expect(
    container.querySelector('[data-grid-id="fixture"][data-refreshing]'),
  ).toBeTruthy();
  expect(screen.getByRole("progressbar").nextElementSibling?.className).toBe(
    "data-grid-viewport",
  );
  fireEvent.click(refresh);
  expect(refreshes).toBe(1);
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(rowIds()).toEqual(["s3", "s4"]);
  expect(
    container.querySelector(
      "table input:enabled, .data-grid-row-actions button:enabled",
    ),
  ).toBeNull();
  expect(screen.getByText("1 selected")).toBeTruthy();
  fireEvent.change(screen.getByRole("combobox", { name: "Page size" }), {
    target: { value: "3" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  rerender(<DataGrid {...props} />);
  expect(rowIds()).toEqual(["s4", "s5", "s6"]);
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(
    screen.getByRole<HTMLInputElement>("checkbox", { name: "Select row s4" })
      .disabled,
  ).toBe(false);
});

test("empty and error content stays centered outside the scrolling columns and supports actions", () => {
  const props = { ...base, rows: [], toolbarTitle: "Orders" };
  let actions = 0;
  const { container, rerender } = render(
    <DataGrid
      {...props}
      emptyMessage="No orders yet."
      emptyContent={<button onClick={() => actions++}>Add Order</button>}
    />,
  );
  expect(
    container.querySelector(".data-grid-viewport + .data-grid-state > svg"),
  ).toBeTruthy();
  expect(screen.getByText("No orders yet.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Add Order" }));
  rerender(
    <DataGrid
      {...props}
      error="Orders could not be loaded."
      errorContent={
        <button onClick={() => actions++}>Show error details</button>
      }
    />,
  );
  expect(container.querySelector(".data-grid-state-error > svg")).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toBe(
    "Orders could not be loaded.",
  );
  fireEvent.click(screen.getByRole("button", { name: "Show error details" }));
  expect(actions).toBe(2);
});

test("Advanced search emits numeric comparison operators and values in server queries", () => {
  const gridColumns = columns.map((column) =>
    column.id === "amount"
      ? {
          ...column,
          filter: { operators: ["gt", "gte", "lt", "lte"] as const },
        }
      : column,
  );
  const proposals: QueryState[] = [];
  render(
    <DataGrid
      {...base}
      columns={gridColumns}
      mode="server"
      rowCount={6}
      defaultQuery={{ pageIndex: 1, pageSize: 3 }}
      onQueryChange={(query) => proposals.push(query)}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Advanced search" }));
  const advanced = within(
    screen.getByRole("dialog", { name: "Advanced search" }),
  );
  fireEvent.change(
    advanced.getByRole("combobox", { name: "Amount condition" }),
    { target: { value: "gt" } },
  );
  fireEvent.change(advanced.getByRole("spinbutton", { name: "Amount value" }), {
    target: { value: "2.5" },
  });
  fireEvent.click(
    advanced.getByRole("button", { name: "Search", exact: true }),
  );
  expect(proposals).toEqual([
    {
      keyword: "",
      sorting: [],
      pageIndex: 0,
      pageSize: 3,
      filters: [{ columnId: "amount", operator: "gt", value: 2.5 }],
    },
  ]);
});

test("fixture queries sort numbers and typed filters, and reset pagination atomically", () => {
  const changes: QueryState[] = [];
  const first = createGridDefaults(columns, fixture.initial).query;

  function Controlled() {
    const [query, setQuery] = useState(first);
    return (
      <DataGrid
        {...base}
        query={query}
        defaultQuery={first}
        onQueryChange={(next) => {
          changes.push(next);
          setQuery(next);
        }}
        search={{ mode: "submit" }}
      />
    );
  }
  render(<Controlled />);
  expect(rowIds()).toEqual(fixture.steps[0].rows);
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(rowIds()).toEqual(fixture.steps[1].rows);
  fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), {
    target: { value: " ALPHA " },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(rowIds()).toEqual(fixture.steps[2].rows);
  expect(changes.map(({ keyword, pageIndex }) => [keyword, pageIndex])).toEqual(
    [
      ["", 1],
      ["ALPHA", 0],
    ],
  );
  fireEvent.click(settingsTrigger());
  fireEvent.click(settings().getByRole("checkbox", { name: "Name" }));
  expect(rowIds()).toEqual(fixture.steps[3].rows);
  expect(changes).toHaveLength(2);
  fireEvent.click(settings().getByRole("button", { name: "Done" }));
  useQueryAction("Clear filters");
  fireEvent.click(screen.getByRole("button", { name: "Sort Amount" }));
  expect(rowIds()).toEqual(fixture.steps[5].rows);
  fireEvent.click(screen.getByRole("button", { name: "Sort Updated" }), {
    shiftKey: true,
  });
  expect(rowIds()).toEqual(fixture.steps[6].rows);
  expect(
    screen
      .getByRole("columnheader", { name: "Amount" })
      .getAttribute("aria-sort"),
  ).toBe("ascending");
  expect(
    screen
      .getByRole("columnheader", { name: "Updated" })
      .hasAttribute("aria-sort"),
  ).toBe(false);
  const advanced = () =>
    screen.getByRole("button", { name: "Advanced search" });
  const openSearch = () => fireEvent.click(advanced());
  const dialog = () =>
    within(screen.getByRole("dialog", { name: "Advanced search" }));
  const applyFilter = () =>
    fireEvent.click(dialog().getByRole("button", { name: "Search" }));
  const chooseOperator = (field: string, value: string) =>
    fireEvent.change(
      dialog().getByRole("combobox", { name: field + " condition" }),
      {
        target: { value },
      },
    );
  const reset = () => useQueryAction("Reset query");

  openSearch();
  fireEvent.change(dialog().getByRole("combobox", { name: "Enabled value" }), {
    target: { value: "false" },
  });
  applyFilter();
  expect(rowIds()).toEqual(fixture.steps[7].rows);
  expect(screen.queryByRole("dialog", { name: "Advanced search" })).toBeNull();
  expect(document.activeElement).toBe(advanced());
  openSearch();
  chooseOperator("Amount", "range");
  fireEvent.change(dialog().getByRole("spinbutton", { name: "Amount from" }), {
    target: { value: "0" },
  });
  fireEvent.change(dialog().getByRole("spinbutton", { name: "Amount to" }), {
    target: { value: "2" },
  });
  applyFilter();
  expect(rowIds()).toEqual(fixture.steps[8].rows);

  openSearch();
  chooseOperator("Kind", "in");
  const kinds = screen.getByRole("listbox", {
    name: "Kind value",
  }) as HTMLSelectElement;
  for (const option of kinds.options)
    option.selected = /beta|gamma/.test(option.value);
  fireEvent.change(kinds);
  applyFilter();
  expect(rowIds()).toEqual(fixture.steps[9].rows);

  openSearch();
  chooseOperator("Date", "range");
  for (const name of ["Date from", "Date to"]) {
    fireEvent.change(screen.getByLabelText(name), {
      target: { value: "2026-11-02" },
    });
  }
  applyFilter();
  expect(rowIds()).toEqual(fixture.steps[10].rows);
  reset();
  expect(rowIds()).toEqual(fixture.steps[11].rows);

  openSearch();
  chooseOperator("Notes", "isNull");
  applyFilter();
  expect(rowIds()).toEqual(fixture.steps[12].rows);
  reset();
  expect(rowIds()).toEqual(fixture.steps[13].rows);
  openSearch();
  chooseOperator("Notes", "eq");
  applyFilter();
  expect(rowIds()).toEqual(fixture.steps[14].rows);
  reset();
  expect(rowIds()).toEqual(fixture.steps[15].rows);

  fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), {
    target: { value: "CAFÉ" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(rowIds()).toEqual(fixture.steps[16].rows);
});

test("query details exposes typed filters, keyword, ordered sorting and actions without inline rows", () => {
  const query = createGridDefaults(columns, {
    query: {
      keyword: "CAFÉ",
      filters: [{ columnId: "kind", operator: "in", value: ["beta", "gamma"] }],
      sorting: [
        { columnId: "amount", direction: "asc" },
        { columnId: "updated", direction: "desc" },
      ],
    },
  }).query;
  const changes: QueryState[] = [];
  const { rerender } = render(<DataGrid {...base} />);
  const trigger = queryTrigger();
  expect(
    trigger.parentElement?.parentElement?.classList.contains(
      "data-grid-toolbar-query",
    ),
  ).toBe(true);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(trigger);
  expect(
    within(queryPanel()).getByText("No search, filters or sorting applied."),
  ).toBeTruthy();
  fireEvent.keyDown(queryPanel(), { key: "Escape" });

  rerender(
    <DataGrid
      {...base}
      query={query}
      onQueryChange={(next) => changes.push(next)}
    />,
  );
  expect(queryTrigger()).toBe(trigger);
  expect(screen.queryByText("Amount ascending")).toBeNull();
  expect(screen.queryByRole("button", { name: "Reset query" })).toBeNull();
  fireEvent.click(trigger);
  const panel = queryPanel();
  const details = within(panel);
  const sorting = details.getByRole("region", { name: "Sort" });
  expect(sorting.querySelector("ol")).toBeTruthy();
  expect(
    within(sorting)
      .getAllByRole("listitem")
      .map((item) => item.textContent?.trim()),
  ).toEqual(["Amount ascending ×", "Updated descending ×"]);
  fireEvent.click(details.getByRole("button", { name: "Clear search “CAFÉ”" }));
  fireEvent.click(
    details.getByRole("button", {
      name: "Remove filter Kind Is one of Beta, Gamma",
    }),
  );
  fireEvent.click(details.getByRole("button", { name: "Remove sort Amount" }));
  fireEvent.click(details.getByRole("button", { name: "Clear filters" }));
  fireEvent.click(details.getByRole("button", { name: "Reset query" }));
  expect(changes).toEqual([
    { ...query, keyword: "" },
    { ...query, filters: [] },
    { ...query, sorting: query.sorting.slice(1) },
    { ...query, filters: [], keyword: "" },
    createGridDefaults(columns).query,
  ]);
  expect(document.activeElement).toBe(panel);
  fireEvent.keyDown(panel, { key: "Escape" });
  expect(document.activeElement).toBe(trigger);
});

test("query details previews across the pointer gap, pins with a click, and dismisses with focus", async () => {
  render(<DataGrid {...base} />);
  const trigger = queryTrigger();
  const search = screen.getByRole("searchbox", { name: "Search" });
  search.focus();
  fireEvent.pointerOver(trigger, { pointerType: "touch" });
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(trigger);
  expect(document.activeElement).toBe(queryPanel());
  fireEvent.keyDown(queryPanel(), { key: "Escape" });
  expect(document.activeElement).toBe(trigger);

  search.focus();
  const mouse = { pointerType: "mouse" };
  fireEvent.pointerOver(trigger, mouse);
  expect(document.activeElement).toBe(search);
  const preview = queryPanel();
  fireEvent.pointerOut(trigger, { ...mouse, relatedTarget: document.body });
  fireEvent.pointerOver(preview, { ...mouse, relatedTarget: document.body });
  const waitForPointerExit = () =>
    act(() => new Promise<void>((resolve) => setTimeout(resolve, 180)));
  await waitForPointerExit();
  expect(queryPanel()).toBe(preview);

  fireEvent.pointerOut(preview, { ...mouse, relatedTarget: document.body });
  await waitForPointerExit();
  expect(trigger.getAttribute("aria-expanded")).toBe("false");

  fireEvent.pointerOver(trigger, mouse);
  fireEvent.click(trigger);
  expect(document.activeElement).toBe(queryPanel());
  fireEvent.pointerOut(trigger, { ...mouse, relatedTarget: document.body });
  await waitForPointerExit();
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);

  fireEvent.click(trigger);
  act(() => search.focus());
  expect(document.activeElement).toBe(search);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
});

test("pending remote proposals compose without replacing the owner's rendered state", () => {
  const accepted = createGridDefaults(columns);
  const pending = {
    query: { ...accepted.query, keyword: "ALPHA" },
    view: { ...accepted.view, density: "compact" as const },
    selection: { rowIds: ["s1"] },
  };
  const events: GridEvent[] = [];
  const props = {
    ...base,
    selectable: true,
    onGridEvent: (event: GridEvent) => events.push(event),
  };
  const { rerender } = render(
    <DataGrid {...props} {...accepted} pendingState={pending} />,
  );
  expect(rowIds()).toEqual(rows.map(getRowId));
  expect(
    (screen.getByLabelText("Select row s1") as HTMLInputElement).checked,
  ).toBe(false);

  fireEvent.click(screen.getByRole("button", { name: "Sort Amount" }));
  fireEvent.click(settingsTrigger());
  expect(
    (settings().getByLabelText("Density") as HTMLSelectElement).value,
  ).toBe("default");
  fireEvent.change(settings().getByLabelText("Font size"), {
    target: { value: "12" },
  });
  fireEvent.click(settings().getByRole("button", { name: "Done" }));
  fireEvent.click(screen.getByLabelText("Select row s2"));
  expect(events).toEqual([
    {
      type: "query",
      query: {
        ...pending.query,
        sorting: [{ columnId: "amount", direction: "asc" }],
      },
    },
    { type: "view", view: { ...pending.view, fontSize: 12 } },
    { type: "selection", selection: { rowIds: ["s1", "s2"] } },
  ]);
  expect(rowIds()).toEqual(rows.map(getRowId));
  rerender(<DataGrid {...props} {...pending} />);
  expect(rowIds()).toEqual(fixture.steps[2].rows);
  fireEvent.click(settingsTrigger());
  expect(
    (settings().getByLabelText("Density") as HTMLSelectElement).value,
  ).toBe("compact");
  expect(
    (screen.getByLabelText("Select row s1") as HTMLInputElement).checked,
  ).toBe(true);
  expect(events).toHaveLength(3);
});

test("grid groups numbered navigation, page size and page jumping for known totals", () => {
  const changes: QueryState[] = [];
  const first = createGridDefaults(columns, { query: { pageSize: 2 } }).query;
  const last = { ...first, pageIndex: 2 };
  const grid = (query: QueryState) => (
    <DataGrid
      {...base}
      mode="server"
      query={query}
      defaultQuery={first}
      rowCount={6}
      pageSizes={[3, 4]}
      onQueryChange={(next) => changes.push(next)}
    />
  );
  const pagination = () =>
    within(screen.getByRole("navigation", { name: "Data grid pagination" }));
  const { rerender } = render(grid(first));
  const pageOne = pagination().getByRole("button", { name: "Page 1" });
  expect(pageOne.getAttribute("aria-current")).toBe("page");
  expect(screen.queryByRole("button", { name: "Reset query" })).toBeNull();
  fireEvent.click(pagination().getByRole("button", { name: "Page 3" }));
  expect(changes).toEqual([last]);
  expect(pageOne.getAttribute("aria-current")).toBe("page");

  rerender(grid(last));
  expect(
    pagination()
      .getByRole("button", { name: "Page 3" })
      .getAttribute("aria-current"),
  ).toBe("page");
  expect(pagination().queryByText("Page 3 of 3")).toBeNull();
  const jumper = pagination().getByRole("spinbutton", { name: "Jump to page" });
  expect(jumper.getAttribute("max")).toBe("3");
  fireEvent.change(jumper, { target: { value: "2" } });
  fireEvent.keyDown(jumper, { key: "Enter" });
  useQueryAction("Reset query");
  const size = pagination().getByRole("combobox", { name: "Page size" });
  expect(
    within(size)
      .getAllByRole("option")
      .map((item) => item.textContent),
  ).toEqual(["2", "3", "4"]);
  fireEvent.change(size, { target: { value: "4" } });
  expect(changes).toEqual([
    last,
    { ...first, pageIndex: 1 },
    first,
    { ...first, pageSize: 4 },
  ]);
});

test("unknown totals allow jumps only to available pages", () => {
  const changes: QueryState[] = [];
  const first = createGridDefaults(columns, { query: { pageSize: 2 } }).query;
  const current = { ...first, pageIndex: 2 };
  const grid = (hasNextPage: boolean, loading = false) => (
    <DataGrid
      {...base}
      mode="server"
      query={current}
      hasNextPage={hasNextPage}
      loading={loading}
      onQueryChange={(next) => changes.push(next)}
    />
  );
  const { rerender } = render(grid(false));
  const nav = screen.getByRole("navigation", { name: "Data grid pagination" });
  const pager = within(nav);
  const next = pager.getByRole<HTMLButtonElement>("button", {
    name: "Next page",
  });
  const previous = pager.getByRole<HTMLButtonElement>("button", {
    name: "Previous page",
  });
  const jumper = pager.getByRole<HTMLInputElement>("spinbutton", {
    name: "Jump to page",
  });
  const size = pager.getByRole<HTMLSelectElement>("combobox", {
    name: "Page size",
  });
  expect(nav.querySelector('[aria-current="page"]')?.textContent).toBe(
    "Page 3",
  );
  expect(pager.queryByRole("button", { name: "Page 1" })).toBeNull();
  expect([previous.textContent, next.textContent]).toEqual(["", ""]);
  expect(next.disabled).toBe(true);
  expect(jumper.max).toBe("3");

  const jumpTo = (value: string) => {
    fireEvent.change(jumper, { target: { value } });
    fireEvent.keyDown(jumper, { key: "Enter" });
  };
  jumpTo("4");
  expect(changes).toEqual([]);
  jumpTo("1");
  expect(changes).toEqual([first]);

  rerender(grid(true));
  expect(next.disabled).toBe(false);
  expect(jumper.max).toBe("4");
  jumpTo("6");
  expect(changes).toEqual([first]);
  jumpTo("4");
  expect(changes).toEqual([first, { ...current, pageIndex: 3 }]);

  rerender(grid(true, true));
  expect([previous.disabled, next.disabled, jumper.disabled]).toEqual([
    false,
    false,
    false,
  ]);
  fireEvent.click(previous);
  expect(changes.at(-1)).toEqual({ ...current, pageIndex: 1 });
  expect(size.disabled).toBe(false);
  fireEvent.change(size, { target: { value: "10" } });
  expect(changes.at(-1)).toEqual({ ...first, pageSize: 10 });
});

test("a loading snapshot cannot clear pagination or request a corrective page", () => {
  const first = createGridDefaults(columns, { query: { pageSize: 2 } }).query;
  const second = { ...first, pageIndex: 1 };
  const changes: QueryState[] = [];
  const grid = (query: QueryState, rowCount: number, loading: boolean) => (
    <DataGrid
      {...base}
      mode="server"
      query={query}
      rowCount={rowCount}
      rows={loading || rowCount === 0 ? [] : rows.slice(0, 2)}
      loading={loading}
      onQueryChange={(next) => changes.push(next)}
    />
  );
  const { rerender } = render(grid(first, 6, false));
  const pager = within(
    screen.getByRole("navigation", { name: "Data grid pagination" }),
  );
  const last = pager.getByRole("button", { name: "Page 3" });
  rerender(grid(second, 0, true));
  expect(pager.getByRole("button", { name: "Page 3" })).toBe(last);
  expect(
    pager.getByRole("button", { name: "Page 1" }).getAttribute("aria-current"),
  ).toBe("page");
  expect(changes).toEqual([]);
  rerender(grid(second, 0, false));
  expect(pager.queryByRole("button", { name: "Page 3" })).toBeNull();
  expect(changes).toEqual([first]);
});

test("server page renders intact, discards stale envelopes and keeps page selection", () => {
  const query = {
    ...createGridDefaults(columns).query,
    pageIndex: 1,
    pageSize: 3,
  };
  const gate = createRequestGate("instance-one");
  const oldRequest = gate.begin({ ...query, pageIndex: 0 });
  const request = gate.begin(query);
  const first: DataResult<Record> = {
    request,
    revision: 0,
    rows: rows.slice(3),
    hasNextPage: false,
  };
  const changed: { ids: readonly string[]; records: readonly Record[] }[] = [];
  const props = {
    ...base,
    mode: "server" as const,
    query,
    selectable: true,
    request,
    defaultSelection: { rowIds: ["s1"] },
    onSelectionChange: (
      selection: { rowIds: readonly string[] },
      records: readonly Record[],
    ) => changed.push({ ids: selection.rowIds, records }),
  };
  const { rerender } = render(<DataGrid {...props} result={first} />);
  expect(rowIds()).toEqual(["s4", "s5", "s6"]);
  fireEvent.click(
    screen.getByRole("checkbox", { name: "Select all rows on this page" }),
  );
  expect(changed).toEqual([
    { ids: ["s1", "s4", "s5", "s6"], records: rows.slice(3) },
  ]);
  rerender(
    <DataGrid
      {...props}
      result={{
        ...first,
        revision: 5,
        request: oldRequest,
        rows: rows.slice(0, 3),
      }}
    />,
  );
  expect(rowIds()).toEqual(["s4", "s5", "s6"]);
  rerender(
    <DataGrid {...props} result={{ ...first, rows: rows.slice(0, 3) }} />,
  );
  expect(rowIds()).toEqual(["s4", "s5", "s6"]);
  expect(
    (
      screen.getByRole("checkbox", {
        name: "Select row s4",
      }) as HTMLInputElement
    ).checked,
  ).toBe(true);
});

for (const shrunkCount of [2, 0]) {
  test(`server count shrinking to ${shrunkCount} requests the corrected page once`, () => {
    const pageTwo = createGridDefaults(columns, {
      query: { pageIndex: 1, pageSize: 3 },
    }).query;
    const pageOne = { ...pageTwo, pageIndex: 0 };
    const gate = createRequestGate("shrink-grid");
    const pageTwoRequest = gate.begin(pageTwo);
    const receivedPage: DataResult<Record> = {
      request: pageTwoRequest,
      revision: 0,
      rows: rows.slice(3),
      rowCount: rows.length,
    };
    const proposals: { query: QueryState; request: RequestToken }[] = [];
    const onQueryChange = (query: QueryState) => {
      proposals.push({ query, request: gate.begin(query) });
    };
    const grid = (
      query: QueryState,
      result: DataResult<Record>,
      request = result.request,
    ) => (
      <DataGrid
        {...base}
        mode="server"
        query={query}
        request={request}
        result={result}
        onQueryChange={onQueryChange}
      />
    );
    const { rerender } = render(grid(pageTwo, receivedPage));
    expect(rowIds()).toEqual(["s4", "s5", "s6"]);
    expect(proposals).toEqual([]);

    const shrunkPage = {
      ...receivedPage,
      revision: 1,
      rows: [],
      rowCount: shrunkCount,
    };
    rerender(grid(pageTwo, shrunkPage));
    expect(proposals.map(({ query }) => query)).toEqual([pageOne]);

    // The owner has not applied the proposal yet. A duplicate or another
    // updated count with the same target must not start a second request.
    rerender(grid(pageTwo, { ...shrunkPage }));
    const latestPageTwo = {
      ...shrunkPage,
      revision: 2,
      rowCount: Math.max(0, shrunkCount - 1),
    };
    rerender(grid(pageTwo, latestPageTwo));
    expect(proposals).toHaveLength(1);

    const { request: pageOneRequest } = proposals[0];
    expect(pageOneRequest.requestId).toBe(pageTwoRequest.requestId + 1);
    rerender(grid(pageOne, latestPageTwo, pageOneRequest));
    expect(rowIds()).toEqual([]);
    expect(screen.getByText("Loading rows")).toBeTruthy();
    const correctedPage: DataResult<Record> = {
      ...latestPageTwo,
      request: pageOneRequest,
      revision: 0,
      rows: rows.slice(0, latestPageTwo.rowCount),
    };
    rerender(grid(pageOne, correctedPage));
    expect(rowIds()).toEqual(correctedPage.rows.map(getRowId));
    expect(screen.queryByText("Loading rows")).toBeNull();
    expect(
      screen
        .getByRole("button", { name: "Page 1" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      (
        screen.getByRole("button", {
          name: "Previous page",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    rerender(grid(pageOne, { ...correctedPage }));
    expect(proposals).toHaveLength(1);
  });
}

test("Grid settings change display and columns, restore focus, and reset the view without a query", () => {
  const handle = createRef<DataGridHandle>();
  let queries = 0;
  const { rerender } = render(
    <DataGrid {...base} ref={handle} onQueryChange={() => queries++} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Sort Amount" }));
  expect(queries).toBe(1);
  queries = 0;
  const sortedRows = rowIds();
  expect(
    screen.queryByRole("button", { name: "Columns", exact: true }),
  ).toBeNull();
  expect(screen.queryByRole("combobox", { name: "Density" })).toBeNull();
  expect(screen.queryByRole("combobox", { name: "Font size" })).toBeNull();
  expect(
    screen.queryByRole("checkbox", { name: "Multi-column sorting" }),
  ).toBeNull();
  const trigger = settingsTrigger();
  expect(trigger.textContent).toBe("");
  expect(trigger.querySelector("svg")).not.toBeNull();
  fireEvent.click(trigger);
  const panel = settings();
  const findColumns = panel.getByRole("searchbox", { name: "Find columns" });
  expect(document.activeElement).toBe(findColumns);
  fireEvent.change(panel.getByRole("combobox", { name: "Density" }), {
    target: { value: "compact" },
  });
  fireEvent.change(panel.getByRole("combobox", { name: "Font size" }), {
    target: { value: "12" },
  });
  const multiSort = panel.getByRole("checkbox", {
    name: "Multi-column sorting",
  }) as HTMLInputElement;
  fireEvent.click(multiSort);
  expect(multiSort.checked).toBe(true);
  fireEvent.click(panel.getByRole("button", { name: "Move Amount earlier" }));
  fireEvent.change(panel.getByRole("spinbutton", { name: "Width of Amount" }), {
    target: { value: "200" },
  });
  fireEvent.change(panel.getByRole("combobox", { name: "Pin Amount" }), {
    target: { value: "right" },
  });
  fireEvent.click(panel.getByRole("checkbox", { name: "Name" }));
  const snapshot = handle.current!.readView();
  expect(snapshot.view.density).toBe("compact");
  expect(snapshot.view.fontSize).toBe(12);
  expect(snapshot.view.columns[0]).toEqual({
    id: "amount",
    hidden: false,
    width: 200,
    pin: "right",
  });
  expect(snapshot.view.columns[1].hidden).toBe(true);
  expect(rowIds()).toEqual(sortedRows);
  fireEvent.keyDown(findColumns, { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: "Grid settings" })).toBeNull();
  expect(document.activeElement).toBe(trigger);
  fireEvent.click(trigger);
  fireEvent.click(settings().getByRole("button", { name: "Reset view" }));
  expect(handle.current!.readView().view).toEqual(
    createGridDefaults(columns).view,
  );
  expect(
    (
      settings().getByRole("checkbox", {
        name: "Multi-column sorting",
      }) as HTMLInputElement
    ).checked,
  ).toBe(false);
  fireEvent.click(settings().getByRole("button", { name: "Done" }));
  expect(document.activeElement).toBe(trigger);
  expect(
    screen
      .getByRole("columnheader", { name: "Amount" })
      .getAttribute("aria-sort"),
  ).toBe("ascending");
  expect(rowIds()).toEqual(sortedRows);
  rerender(<DataGrid {...base} columns={columns.slice(0, 4)} ref={handle} />);
  act(() => handle.current!.restoreView(JSON.stringify(snapshot)));
  expect(handle.current!.readView().view.columns.map(({ id }) => id)).toEqual([
    "amount",
    "name",
    "enabled",
    "date",
  ]);
  expect(handle.current!.readView().view.columns[0].width).toBe(200);
  expect(queries).toBe(0);
});

test("standalone column settings keep their Columns trigger and reset action", () => {
  const actions: ColumnSettingsAction[] = [];
  const { view } = createGridDefaults(columns);
  render(
    <ColumnSettings
      columns={columns}
      view={view}
      onChange={(action) => actions.push(action)}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Columns", exact: true }));
  const panel = within(screen.getByRole("dialog", { name: "Column settings" }));
  expect(panel.queryByRole("combobox", { name: "Density" })).toBeNull();
  fireEvent.click(panel.getByRole("button", { name: "Reset columns" }));
  expect(actions).toEqual([{ type: "reset", scope: "view" }]);
});

test("dispatches custom row actions by name and omits the column for an empty list", () => {
  const events: GridEvent[] = [];
  const { rerender } = render(
    <DataGrid
      {...base}
      rows={[rows[0]]}
      rowActions={[
        {
          name: "open",
          label: "Open",
          description: "View the selected record.",
        },
        {
          name: "copy",
          label: "Copy ID",
          description: "Copy this record’s identifier.",
          icon: <svg />,
        },
      ]}
      onGridEvent={(event) => events.push(event)}
    />,
  );
  const copy = screen.getByRole("button", { name: "Copy ID" });
  expect(copy.textContent).toBe("");
  expect(
    document.getElementById(copy.getAttribute("aria-describedby")!)
      ?.textContent,
  ).toContain("Copy this record’s identifier.");
  fireEvent.click(copy);
  expect(events.at(-1)).toEqual({
    type: "row",
    rowId: rows[0].id,
    action: "copy",
  });
  rerender(<DataGrid {...base} rowActions={[]} onRowAction={() => {}} />);
  expect(screen.queryByRole("columnheader", { name: "Actions" })).toBeNull();
});

test("search suppresses intermediate composition and avoids duplicate submission", () => {
  const submitted: string[] = [];
  render(
    <Search
      mode="immediate"
      value=""
      onSubmit={(value) => submitted.push(value)}
    />,
  );
  const input = screen.getByRole("searchbox");
  fireEvent.compositionStart(input);
  fireEvent.change(input, { target: { value: "z" } });
  fireEvent.submit(input.closest("form")!);
  expect(submitted).toEqual([]);
  fireEvent.change(input, { target: { value: "中文" } });
  fireEvent.compositionEnd(input);
  fireEvent.submit(input.closest("form")!);
  expect(submitted).toEqual(["中文"]);
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(submitted).toEqual(["中文", ""]);
  expect(document.activeElement).toBe(input);
});
