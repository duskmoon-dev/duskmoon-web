import { describe, expect, test } from "bun:test"
import fixture from "../../../../specs/data-grid/v1/fixture.json"
import {
  clampPageIndex,
  createGridDefaults,
  createGridModel,
  createRequestGate,
  createViewSnapshot,
  gridEvents,
  mapServerSorting,
  matchesGridResult,
  queryKey,
  readViewSnapshot,
  reduceGridState,
  validateQuery,
  type Column,
  type GridAction,
  type GridState,
} from "./index.js"
import { createGridBridge } from "./bridge.js"

type FixtureRow = (typeof fixture.rows)[number]
const columns = fixture.columns as Column<FixtureRow>[]
const getRowId = (row: FixtureRow) => row.id

describe("the v1 shared fixture", () => {
  test("preserves ordered query effects across search, filter, sort, page, and visibility", () => {
    const defaults = createGridDefaults(columns, fixture.initial)
    let state = defaults
    const input = { columns, rows: fixture.rows, getRowId, state }
    const model = createGridModel(input)
    for (const step of fixture.steps) {
      if (step.action) state = reduceGridState(state, step.action as GridAction, columns, defaults)
      model.update({ ...input, state })
      const page = model.snapshot()
      expect(state.query).toEqual(step.query)
      expect({ rows: page.rows.map((row) => row.id), rowCount: page.rowCount,
        pageIndex: state.query.pageIndex, pageCount: page.pageCount }).toEqual({
        rows: step.rows, rowCount: step.rowCount, pageIndex: step.pageIndex, pageCount: step.pageCount,
      })
    }
  })

  test("uses the same sequence and IDs through the batched bridge", () => {
    const defaults = createGridDefaults(columns, fixture.initial)
    const bridge = createGridBridge({
      columns, rows: fixture.rows.map(({ id, ...values }) => ({ id, values })),
      state: defaults, defaults, revision: 0,
    }, () => {})
    for (const step of fixture.steps) {
      if (step.action) bridge.dispatch(step.action as GridAction)
      const page = bridge.snapshot()
      expect(page.rows.map((row) => row.id)).toEqual(step.rows)
      expect(page.rowCount).toBe(step.rowCount)
      expect(page.pageCount).toBe(step.pageCount)
      expect(page.state.query).toEqual(step.query)
    }
    bridge.destroy()
  })
})

test("validates unsupported rules, non-numeric ranges, calendar dates, and zoneless timestamps", () => {
  const { query } = createGridDefaults(columns)
  const invalid = [
    { type: "or", rules: [] },
    { columnId: "enabled", operator: "contains", value: "true" },
    { columnId: "amount", operator: "range", value: ["0", 10] },
    { columnId: "amount", operator: "range", value: [null, null] },
    { columnId: "amount", operator: "eq", value: Infinity },
    { columnId: "date", operator: "eq", value: "2026-02-29" },
    { columnId: "updated", operator: "eq", value: "2026-11-01T09:00:00" },
    { columnId: "updated", operator: "eq", value: "2026-11-01T24:00:00Z" },
  ]
  for (const rule of invalid) {
    expect(() => validateQuery({ ...query, filters: [rule] } as GridState["query"], columns)).toThrow(TypeError)
  }
})

test("compares configured numeric and timestamp boundaries without matching missing values", () => {
  const operators = ["gt", "gte", "lt", "lte"] as const
  const specs: Column<{ id: string; amount?: unknown; updated?: string }>[] = [
    { id: "amount", field: "amount", label: "Amount", valueType: "number", filter: { operators } },
    { id: "updated", field: "updated", label: "Updated", valueType: "timestamp", filter: { operators } },
  ]
  const rows = [
    { id: "below", amount: -0.5, updated: "2026-11-29T12:00:00.499Z" },
    { id: "at", amount: 0, updated: "2026-11-29T14:00:00.500+02:00" },
    { id: "above", amount: 0.5, updated: "2026-11-29T07:00:00.501-05:00" },
    { id: "missing" },
    { id: "invalid", amount: "0", updated: "2026-11-29T12:00:00" },
  ]
  const state = createGridDefaults(specs)
  const input = { columns: specs, rows, state, getRowId: (row: (typeof rows)[number]) => row.id }
  const model = createGridModel(input)
  const expected = { gt: ["above"], gte: ["at", "above"], lt: ["below"], lte: ["below", "at"] }
  for (const operator of operators) {
    for (const [columnId, value] of [["amount", 0], ["updated", "2026-11-29T12:00:00.500Z"]] as const) {
      const query = { ...state.query, filters: [{ columnId, operator, value }] }
      model.update({ ...input, state: { ...state, query } })
      expect(model.snapshot().rows.map((row) => row.id)).toEqual(expected[operator])
    }
  }
  for (const value of ["0", null, Infinity]) {
    expect(() => validateQuery({
      ...state.query, filters: [{ columnId: "amount", operator: "lt", value }],
    } as GridState["query"], specs)).toThrow(TypeError)
  }
  expect(() => validateQuery({
    ...state.query, filters: [{ columnId: "amount", operator: "gt", value: 0 }],
  }, columns)).toThrow(TypeError)
})

test("applies ordered default sorting, supported directions, and whitelist mapping", () => {
  const specs = [
    { ...columns[1], sort: { ...columns[1].sort, defaultDirection: "asc", priority: 2 } },
    { ...columns[3], sort: { ...columns[3].sort, defaultDirection: "desc", priority: 1, serverField: "approved_date" } },
    columns[2],
  ] as const
  const defaults = createGridDefaults(specs)
  expect(defaults.query.sorting).toEqual([
    { columnId: "date", direction: "desc" }, { columnId: "amount", direction: "asc" },
  ])
  expect(mapServerSorting(defaults.query, specs, new Set(["approved_amount", "approved_date"]))).toEqual([
    { field: "approved_date", direction: "desc" }, { field: "approved_amount", direction: "asc" },
  ])
  expect(() => mapServerSorting(defaults.query, specs, new Set(["approved_amount"]))).toThrow()
  const canceled = reduceGridState(defaults, { type: "sort", columnId: "date", multi: true }, specs, defaults)
  expect(canceled.query.sorting).toEqual([{ columnId: "amount", direction: "asc" }])
  expect(reduceGridState(canceled, { type: "sort", columnId: "enabled" }, specs)).toBe(canceled)
  expect(reduceGridState(canceled, { type: "reset", scope: "query" }, specs, defaults).query).toEqual(defaults.query)
})

test("shares stable TanStack stages across viewport, presentation, and page changes", () => {
  const defaults = createGridDefaults(columns, { query: { keyword: "alpha", pageSize: 1 } })
  const input = { columns, rows: fixture.rows, getRowId, state: defaults }
  const model = createGridModel(input)
  const pre = model.table.getPrePaginationRowModel()
  const afterDensity = reduceGridState(defaults, { type: "density", density: "compact" }, columns)
  model.update({ ...input, state: afterDensity })
  expect(model.table.getPrePaginationRowModel()).toBe(pre)
  const afterPage = reduceGridState(afterDensity, { type: "page", pageIndex: 1 }, columns)
  model.update({ ...input, state: afterPage })
  expect(model.table.getPrePaginationRowModel()).toBe(pre)
  expect(model.snapshot().rows.map((row) => row.id)).toEqual(["s2"])
})

test("preserves stable ties with invalid and missing values during typed sort", () => {
  const state = createGridDefaults(columns, { query: {
    sorting: [{ columnId: "amount", direction: "asc" }],
  } })
  const model = createGridModel({ columns, rows: fixture.rows, getRowId, state })
  expect(model.snapshot().rows.map((row) => row.id)).toEqual(["s4", "s2", "s3", "s1", "s5", "s6"])
  expect(() => model.update({
    columns, getRowId, state, rows: [fixture.rows[0], fixture.rows[0]],
  })).toThrow("duplicate row ID")
})

test("treats server pages as prepared data, handles unknown and reduced counts", () => {
  const rows = Array.from({ length: 20 }, (_, i) => ({ ...fixture.rows[0], id: String(i + 20) }))
  const state = createGridDefaults(columns, { query: { pageIndex: 1, keyword: "no matches" } })
  const input = { columns, rows, getRowId, state, mode: "server" as const }
  const model = createGridModel({ ...input, hasNextPage: true })
  expect(model.snapshot().rows.map((row) => row.id)).toEqual(rows.map(getRowId))
  expect(model.snapshot().hasNextPage).toBe(true)
  expect(model.snapshot().pageCount).toBeUndefined()
  model.update({ ...input, rowCount: 37, hasNextPage: true })
  expect(model.snapshot().hasNextPage).toBe(false)
  expect(model.snapshot().pageCount).toBe(2)
  expect(clampPageIndex(state.query, 19)).toBe(0)
  expect(clampPageIndex(state.query, 0)).toBe(0)
})

test("advances server request revisions, ignoring delayed, duplicate and destroyed work", () => {
  const { query } = createGridDefaults(columns)
  const gate = createRequestGate("grid-mount-1")
  const a = gate.begin(query)
  const next = { ...query, keyword: "beta" }
  const b = gate.begin(next)
  expect(gate.accept({ request: a, revision: 99 })).toBe(false)
  expect(gate.accept({ request: b, revision: 0 })).toBe(true)
  expect(gate.accept({ request: b, revision: 0 })).toBe(false)
  expect(gate.accept({ request: b, revision: 2 })).toBe(true)
  expect(gate.accept({ request: b, revision: 1 })).toBe(false)
  expect(matchesGridResult({ request: b, revision: 5 }, b, query)).toBe(false)
  expect(matchesGridResult({ request: b, revision: 5 }, b, next, 4)).toBe(true)
  gate.destroy()
  expect(gate.accept({ request: b, revision: 3 })).toBe(false)
  const remount = createRequestGate("grid-mount-2")
  const c = remount.begin(next)
  expect(remount.accept({ request: b, revision: 3 })).toBe(false)
  expect(remount.accept({ request: c, revision: 0 })).toBe(true)
})

test("atomically replaces search criteria while retaining sort, page size, view, and selection", () => {
  const previous = createGridDefaults(columns, {
    query: {
      keyword: "previous",
      filters: [{ columnId: "name", operator: "contains", value: "alpha" }],
      sorting: [{ columnId: "amount", direction: "asc" }],
      pageIndex: 2,
      pageSize: 3,
    },
    selection: { rowIds: ["s4"] },
  })
  const action: GridAction = {
    type: "search",
    keyword: " 中文 ",
    filters: [
      { columnId: "enabled", operator: "eq", value: false },
      { columnId: "amount", operator: "eq", value: 0 },
    ],
  }
  const next = reduceGridState(previous, action, columns)
  expect(next.query).toEqual({ ...previous.query, keyword: "中文", filters: action.filters, pageIndex: 0 })
  expect(next.view).toBe(previous.view)
  expect(next.selection).toBe(previous.selection)
  expect(gridEvents(previous, next, action)).toEqual([{ type: "query", query: next.query }])

  const laterPage = reduceGridState(next, { type: "page", pageIndex: 1 }, columns)
  const unchanged = reduceGridState(laterPage, {
    ...action,
    filters: action.filters.map((rule) => ({ ...rule })),
  }, columns)
  expect(unchanged).toBe(laterPage)
  expect(gridEvents(laterPage, unchanged, action)).toEqual([])
})

test("does not apply any search criteria when one rule is invalid", () => {
  const previous = createGridDefaults(columns, { query: { keyword: "previous", pageIndex: 2 } })
  const action: GridAction = {
    type: "search",
    keyword: "updated",
    filters: [
      { columnId: "enabled", operator: "eq", value: false },
      { columnId: "amount", operator: "range", value: [5, 0] },
    ],
  }
  expect(() => reduceGridState(previous, action, columns)).toThrow("Invalid range value for column amount")
  expect(previous.query).toMatchObject({ keyword: "previous", filters: [], pageIndex: 2 })
})

test("scopes saved views and reconciles new columns, widths and locks", () => {
  const source = createGridDefaults(columns)
  const saved = {
    ...source.view,
    fontSize: 12,
    columns: [
      { id: "notes", hidden: true, width: 900, pin: "right" as const },
      { id: "old", hidden: false, width: 160, pin: null },
      ...source.view.columns.filter((column) => column.id !== "notes"),
    ],
  }
  const snapshot = createViewSnapshot("alpha", 1, saved)
  const specs = [
    { ...columns[0], movable: false },
    { ...columns[6], hideable: false, pinOptions: [null] as const, maxWidth: 220 },
    { ...columns[2], id: "new", width: 85 },
  ]
  const restored = readViewSnapshot(JSON.stringify(snapshot), "alpha", specs)
  expect(restored.view).toEqual({
    density: "default", fontSize: 12,
    columns: [
      { id: "name", hidden: false, width: 160, pin: null },
      { id: "notes", hidden: false, width: 220, pin: null },
      { id: "new", hidden: false, width: 85, pin: null },
    ],
  })
  expect(() => readViewSnapshot(snapshot, "beta", specs)).toThrow()
})

test("bridge proposes controlled state once and applies new revisions without echoing", () => {
  const state = createGridDefaults(columns, { query: { pageSize: 3 } })
  const updates: GridState[] = []
  const events: string[] = []
  const bridge = createGridBridge({
    columns, rows: fixture.rows.map(({ id, ...values }) => ({ id, values })),
    revision: 0, state, controlled: ["query"],
  }, (snapshot) => updates.push(snapshot.state), (event) => events.push(event.type))
  bridge.dispatch({ type: "page", pageIndex: 1 })
  expect(updates).toEqual([])
  expect(events).toEqual(["query"])
  const query = { ...state.query, pageIndex: 1 }
  expect(bridge.update({ revision: 1, state: { ...state, query } })).toBe(true)
  expect(bridge.update({ revision: 1, state })).toBe(false)
  expect(updates.map(({ query }) => queryKey(query))).toEqual([queryKey(query)])
  expect(events).toEqual(["query"])
  bridge.selectPage(true)
  expect(bridge.snapshot().pageAllSelected).toBe(true)
  expect(bridge.snapshot().pageSomeSelected).toBe(false)
  expect(bridge.snapshot().state.selection.rowIds).toEqual(["s4", "s5", "s6"])
  bridge.update({ revision: 2, state: { ...bridge.snapshot().state, query: state.query } })
  expect(bridge.snapshot().pageAllSelected).toBe(false)
  expect(bridge.snapshot().pageSomeSelected).toBe(false)
  bridge.selectPage(true)
  expect(bridge.snapshot().state.selection.rowIds).toEqual(["s4", "s5", "s6", "s1", "s2", "s3"])
  bridge.selectPage(false)
  expect(bridge.snapshot().state.selection.rowIds).toEqual(["s4", "s5", "s6"])
  bridge.update({ revision: 3, state: { ...bridge.snapshot().state, selection: { rowIds: ["s1", "s6"] } } })
  expect(bridge.snapshot().pageSomeSelected).toBe(true)
  expect(bridge.snapshot().pageAllSelected).toBe(false)
  bridge.destroy()
  bridge.dispatch({ type: "page", pageIndex: 1 })
  expect(bridge.update({ revision: 3, state })).toBe(false)
  expect(events).toEqual(["query", "selection", "selection", "selection"])
})

test("moves a column to a stable target in one action and respects locked boundaries", () => {
  const specs = columns.map((column, i) => ({ ...column, movable: i !== 3 }))
  const state = createGridDefaults(specs)
  const moved = reduceGridState(state, { type: "moveTo", columnId: "name", targetId: "enabled" }, specs)
  expect(moved.view.columns.slice(0, 4).map((column) => column.id)).toEqual(["amount", "enabled", "name", "date"])
  expect(reduceGridState(moved, { type: "moveTo", columnId: "name", targetId: "notes" }, specs)).toBe(moved)
})
