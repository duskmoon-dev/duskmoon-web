import React from "react";
import { expect, test } from "bun:test";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ColumnSpec, FilterRule } from "@duskmoon-dev/data-grid-core";
import { AdvancedSearch } from "./AdvancedSearch";
import { FilterBar, FilterChips } from "./index";

const columns: ColumnSpec[] = [
  {
    id: "customer",
    field: "customer",
    label: "Customer",
    valueType: "text",
    filter: {},
  },
  {
    id: "amount",
    field: "amount",
    label: "Amount",
    valueType: "number",
    filter: {},
  },
  { id: "date", field: "date", label: "Date", valueType: "date", filter: {} },
  {
    id: "paid",
    field: "paid",
    label: "Paid",
    valueType: "boolean",
    filter: {},
  },
  {
    id: "kind",
    field: "kind",
    label: "Kind",
    valueType: "enum",
    filter: {
      source: "server",
      options: [{ value: "legacy", label: "Legacy kind" }],
    },
  },
  { id: "id", field: "id", label: "ID", valueType: "number" },
];
const facets = { kind: [{ value: "beta", label: "Beta", count: 4 }] };
const base = { columns, facets, filters: [], onKeyword: () => {} };
const trigger = () => screen.getByRole("button", { name: "Advanced search" });
const panel = () => screen.getByRole("dialog", { name: "Advanced search" });
const editor = () => within(panel());
const change = (name: string, value: string) =>
  fireEvent.change(editor().getByLabelText(name), { target: { value } });
const submit = () =>
  fireEvent.click(editor().getByRole("button", { name: "Search" }));

test("submits keyword and default typed values in one operation, and clears an empty draft", () => {
  const submissions: [FilterRule[], string][] = [];
  const onSearch = (filters: FilterRule[], keyword: string) =>
    submissions.push([filters, keyword]);
  const { rerender } = render(
    <AdvancedSearch {...base} keyword="" onSearch={onSearch} />,
  );
  fireEvent.click(trigger());
  const keywords = editor().getByRole("searchbox", { name: "Keywords" });
  expect(document.activeElement).toBe(keywords);
  expect(panel().querySelector("form")).toBeNull();
  expect(screen.getByRole("search", { name: "Search" }).contains(panel())).toBe(
    false,
  );
  expect(
    editor()
      .getAllByRole("group")
      .map((group) => group.getAttribute("aria-label")),
  ).toEqual(["Customer", "Amount", "Date", "Paid", "Kind"]);
  const condition = editor().getByRole<HTMLSelectElement>("combobox", {
    name: "Customer condition",
  });
  expect(condition.selectedOptions[0]?.textContent).toBe("Contains");
  change("Keywords", "Béla");
  change("Customer value", "Béla");
  expect(condition.options[0]?.textContent).toBe("Any");
  change("Amount from", "0");
  change("Amount to", "0");
  change("Date to", "2026-10-01");
  change("Paid value", "false");
  change("Kind value", JSON.stringify("beta"));
  expect(editor().getByRole("option", { name: "Beta (4)" })).toBeTruthy();
  expect(editor().queryByRole("button", { name: "Apply filter" })).toBeNull();
  expect(submissions).toEqual([]);
  submit();
  expect(submissions).toEqual([
    [
      [
        { columnId: "customer", operator: "contains", value: "Béla" },
        { columnId: "amount", operator: "range", value: [0, 0] },
        { columnId: "date", operator: "range", value: [null, "2026-10-01"] },
        { columnId: "paid", operator: "eq", value: false },
        { columnId: "kind", operator: "eq", value: "beta" },
      ],
      "Béla",
    ],
  ]);
  expect(document.activeElement).toBe(trigger());
  rerender(
    <AdvancedSearch
      {...base}
      filters={submissions[0][0]}
      keyword="Béla"
      onSearch={onSearch}
    />,
  );
  fireEvent.click(trigger());
  change("Keywords", "");
  for (const name of ["Customer", "Amount", "Date", "Paid", "Kind"])
    change(`${name} condition`, "");
  change("Customer value", "transient");
  change("Customer value", "");
  submit();
  expect(submissions.at(-1)).toEqual([[], ""]);
});

test("clearing direct range and enum inputs removes applied single-operator conditions", () => {
  const singleOperators: Record<string, FilterRule["operator"]> = {
    amount: "range",
    kind: "eq",
    customer: "eq",
  };
  const directColumns = columns
    .filter(({ id }) => id in singleOperators)
    .map((column) => ({
      ...column,
      filter: { ...column.filter, operators: [singleOperators[column.id]] },
    }));
  const textEquality: FilterRule = {
    columnId: "customer",
    operator: "eq",
    value: "",
  };
  const filters: FilterRule[] = [
    { columnId: "amount", operator: "range", value: [0, 10] },
    { columnId: "kind", operator: "eq", value: "beta" },
    textEquality,
  ];
  const submissions: FilterRule[][] = [];
  render(
    <AdvancedSearch
      {...base}
      columns={directColumns}
      filters={filters}
      onSearch={(rules) => submissions.push(rules)}
    />,
  );
  fireEvent.click(trigger());
  expect(editor().queryByLabelText("Amount condition")).toBeNull();
  expect(editor().queryByLabelText("Kind condition")).toBeNull();
  expect(
    editor().getByLabelText<HTMLSelectElement>("Customer condition").value,
  ).toBe("eq");
  expect(editor().getByLabelText<HTMLInputElement>("Amount from").value).toBe(
    "0",
  );
  expect(editor().getByLabelText<HTMLInputElement>("Amount to").value).toBe(
    "10",
  );
  expect(editor().getByLabelText<HTMLSelectElement>("Kind value").value).toBe(
    JSON.stringify("beta"),
  );
  change("Amount from", "");
  change("Amount to", "");
  change("Kind value", "");
  submit();
  expect(submissions).toEqual([[textEquality]]);
});

test("radio equality starts unfiltered, keeps applied choices on Cancel, and clears a criterion", () => {
  const radioColumns = columns
    .filter(({ id }) => id === "paid" || id === "kind")
    .map((column) => ({
      ...column,
      filter: { ...column.filter, operators: ["eq"], presentation: "radio" },
    })) satisfies ColumnSpec[];
  const submissions: FilterRule[][] = [];
  const onSearch = (rules: FilterRule[]) => submissions.push(rules);
  const props = { ...base, columns: radioColumns, onSearch };
  const { rerender } = render(<AdvancedSearch {...props} />);
  fireEvent.click(trigger());
  expect(editor().getAllByRole("radio")).toHaveLength(3);
  expect(editor().queryByRole("radio", { checked: true })).toBeNull();
  submit();
  expect(submissions).toEqual([[]]);

  fireEvent.click(trigger());
  fireEvent.click(editor().getByRole("radio", { name: "False" }));
  fireEvent.click(editor().getByRole("radio", { name: "Beta (4)" }));
  submit();
  expect(submissions[1]).toEqual([
    { columnId: "paid", operator: "eq", value: false },
    { columnId: "kind", operator: "eq", value: "beta" },
  ]);
  rerender(<AdvancedSearch {...props} filters={submissions[1]} />);
  fireEvent.click(trigger());
  fireEvent.click(editor().getByRole("button", { name: "Clear Paid value" }));
  fireEvent.click(editor().getByRole("button", { name: "Cancel" }));
  expect(submissions).toHaveLength(2);
  fireEvent.click(trigger());
  expect(
    editor().getByRole("radio", { name: "False", checked: true }),
  ).toBeTruthy();
  fireEvent.click(editor().getByRole("button", { name: "Clear Paid value" }));
  submit();
  expect(submissions[2]).toEqual([
    { columnId: "kind", operator: "eq", value: "beta" },
  ]);
});

test("timestamp pickers preserve zone offsets, untouched bounds, and null conditions", () => {
  const columns: ColumnSpec[] = [
    {
      id: "updated",
      field: "updated",
      label: "Updated",
      valueType: "timestamp",
      filter: {
        operators: ["range", "gt", "isNull"],
        presentation: "date-time-picker",
      },
    },
  ];
  const filters: FilterRule[] = [
    {
      columnId: "updated",
      operator: "range",
      value: ["2026-11-29T20:00:00+08:00", "2026-11-29T08:00:00.500-05:00"],
    },
  ];
  const submissions: FilterRule[][] = [];
  render(
    <AdvancedSearch
      {...base}
      columns={columns}
      filters={filters}
      onSearch={(rules) => submissions.push(rules)}
    />,
  );
  const from = () =>
    editor().getByRole<HTMLInputElement>("textbox", {
      name: "Updated from (UTC)",
    });
  const condition = () =>
    editor().getByRole("combobox", { name: "Updated condition" });
  const open = () => fireEvent.click(trigger());
  const typeTimestamp = (input: HTMLElement, value: string) =>
    fireEvent.input(input, { target: { value } });

  open();
  expect(from().value).toBe("2026-11-29 12:00:00");
  expect(
    editor().getByRole<HTMLInputElement>("textbox", {
      name: "Updated to (UTC)",
    }).value,
  ).toBe("2026-11-29 13:00:00");
  typeTimestamp(from(), "2026-11-29 12:30:00");
  fireEvent.click(editor().getByRole("button", { name: "Apply", exact: true }));
  expect(submissions).toEqual([]);
  submit();
  expect(submissions[0]).toEqual([
    {
      columnId: "updated",
      operator: "range",
      value: ["2026-11-29T20:30:00+08:00", "2026-11-29T08:00:00.500-05:00"],
    },
  ]);

  open();
  fireEvent.change(condition(), { target: { value: "gt" } });
  const single = editor().getByRole("textbox", { name: "Updated value (UTC)" });
  typeTimestamp(single, "2026-11-29 13:00:00");
  fireEvent.click(editor().getByRole("button", { name: "Apply", exact: true }));
  submit();
  expect(submissions[1]).toEqual([
    {
      columnId: "updated",
      operator: "gt",
      value: "2026-11-29T13:00:00Z",
    },
  ]);

  open();
  fireEvent.change(condition(), { target: { value: "isNull" } });
  expect(editor().queryByRole("textbox")).toBeNull();
  submit();
  expect(submissions[2]).toEqual([{ columnId: "updated", operator: "isNull" }]);
});

test("reopens compound conditions, preserves missing facet values, and validates all edits before submission", () => {
  const applied: FilterRule[] = [
    { columnId: "amount", operator: "range", value: [null, 5] },
    { columnId: "kind", operator: "in", value: ["legacy", "beta"] },
    { columnId: "amount", operator: "eq", value: 0 },
  ];
  const submissions: FilterRule[][] = [];
  render(
    <AdvancedSearch
      {...base}
      filters={applied}
      onSearch={(filters) => submissions.push(filters)}
    />,
  );
  fireEvent.click(trigger());
  expect(editor().queryByRole("searchbox", { name: "Keywords" })).toBeNull();
  expect(
    editor().getByRole<HTMLOptionElement>("option", { name: "Legacy kind" })
      .selected,
  ).toBe(true);
  expect(
    editor().getByLabelText<HTMLInputElement>("Amount condition 2 value").value,
  ).toBe("0");
  change("Amount from", "6");
  submit();
  expect(editor().getByRole("alert").textContent).toContain("Invalid range");
  expect(submissions).toEqual([]);
  change("Amount from", "0");
  change("Customer condition", "eq");
  fireEvent.click(
    editor().getByRole("button", { name: "Add Customer condition" }),
  );
  expect(document.activeElement).toBe(
    editor().getByLabelText("Customer condition 2"),
  );
  change("Customer condition 2", "isNotNull");
  submit();
  expect(submissions).toEqual([
    [
      { columnId: "amount", operator: "range", value: [0, 5] },
      applied[1],
      applied[2],
      { columnId: "customer", operator: "eq", value: "" },
      { columnId: "customer", operator: "isNotNull" },
    ],
  ]);
});

test("cancels draft changes and suspends debounced quick search while editing", async () => {
  const keywordRequests: string[] = [];
  const submissions: FilterRule[][] = [];
  render(
    <AdvancedSearch
      {...base}
      keyword="applied"
      search={{ delay: 20 }}
      onKeyword={(keyword) => keywordRequests.push(keyword)}
      onSearch={(filters) => submissions.push(filters)}
    />,
  );
  const quick = screen.getByRole<HTMLInputElement>("searchbox", {
    name: "Search",
  });
  fireEvent.change(quick, { target: { value: "quick draft" } });
  fireEvent.click(trigger());
  expect(
    editor().getByRole<HTMLInputElement>("searchbox", { name: "Keywords" })
      .value,
  ).toBe("quick draft");
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));
  expect(keywordRequests).toEqual([]);
  change("Amount from", "0");
  fireEvent.keyDown(panel(), { key: "Escape" });
  expect(document.activeElement).toBe(trigger());
  expect(quick.value).toBe("applied");
  fireEvent.click(trigger());
  expect(editor().getByLabelText<HTMLInputElement>("Amount from").value).toBe(
    "",
  );
  expect(
    editor().getByRole<HTMLInputElement>("searchbox", { name: "Keywords" })
      .value,
  ).toBe("applied");
  fireEvent.click(editor().getByRole("button", { name: "Cancel" }));
  expect(submissions).toEqual([]);
  expect(screen.queryByRole("dialog", { name: "Advanced search" })).toBeNull();
  expect(document.activeElement).toBe(trigger());
});

test("standalone filter entry and chips retain their public controls", () => {
  const added: FilterRule[] = [];
  const removed: FilterRule[] = [];
  const rule: FilterRule = { columnId: "paid", operator: "eq", value: false };
  render(
    <>
      <FilterBar columns={columns} onAdd={(next) => added.push(next)} />
      <FilterChips
        columns={columns}
        query={{ keyword: "", filters: [rule] }}
        onRemove={(next) => removed.push(next)}
      />
    </>,
  );
  fireEvent.change(screen.getByRole("combobox", { name: "Filter field" }), {
    target: { value: "paid" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Paid value" }), {
    target: { value: "false" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Apply filter" }));
  fireEvent.click(
    screen.getByRole("button", { name: "Remove filter Paid Equals false" }),
  );
  expect(added).toEqual([rule]);
  expect(removed).toEqual([rule]);
});
