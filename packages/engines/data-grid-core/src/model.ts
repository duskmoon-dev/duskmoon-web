import {
  createTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type ColumnDef,
  type ColumnFiltersState,
  type FilterFn,
  type SortingState,
  type Table,
  type TableOptions,
  type TableState,
} from "@tanstack/table-core"

import { safeId, sortDirections, validateColumns, validateQuery } from "./protocol.js"
import { compareValues, matchesFilter, normalizeText } from "./values.js"
import type { Column, FilterRule, GridModelInput, QueryState, SelectionState, ViewState } from "./types.js"

const definitions = new WeakMap<readonly Column<any>[], ColumnDef<any>[]>()
const sorts = new WeakMap<QueryState["sorting"], SortingState>()
const filters = new WeakMap<QueryState["filters"], ColumnFiltersState>()
const views = new WeakMap<ViewState, Pick<TableState, "columnVisibility" | "columnOrder" | "columnSizing" | "columnPinning">>()
const selections = new WeakMap<SelectionState, TableState["rowSelection"]>()
const coreRows = getCoreRowModel()
const filteredRows = getFilteredRowModel()
const sortedRows = getSortedRowModel()
const paginatedRows = getPaginationRowModel()

function createColumnDefinitions<T>(columns: readonly Column<T>[]): ColumnDef<T>[] {
  const cached = definitions.get(columns)
  if (cached) return cached as ColumnDef<T>[]

  validateColumns(columns)
  const next: ColumnDef<T>[] = columns.map((column) => ({
    id: column.id,
    header: column.label,
    accessorFn: column.accessor ?? ((row) =>
      row != null && Object.hasOwn(Object(row), column.field) ? (row as Record<string, unknown>)[column.field] : undefined),
    enableSorting: sortDirections(column).length > 0,
    // Custom typed comparison keeps equal missing values eligible for tie-breakers.
    sortUndefined: false,
    sortingFn: (a, b, id) => {
      const left = a.getValue(id)
      const right = b.getValue(id)
      return column.compare?.(left, right, a.original, b.original) ??
        compareValues(left, right, column.sort?.compare ?? column.valueType)
    },
    enableGlobalFilter: column.searchable === true,
    enableColumnFilter: column.filter !== undefined,
    filterFn: (row, id, filters: readonly FilterRule[]) =>
      filters.every((rule) => matchesFilter(row.getValue(id), rule, column.valueType)),
    enableHiding: column.hideable !== false,
    enableResizing: column.resizable !== false,
    enablePinning: column.pinOptions === undefined || column.pinOptions.length > 1,
    size: column.width ?? 160,
    minSize: column.minWidth ?? 1,
    maxSize: column.maxWidth,
  }))
  definitions.set(columns, next)
  return next
}

const textSearch: FilterFn<any> = (row, id, keyword: string) => {
  const value = row.getValue(id)
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? normalizeText(String(value)).includes(keyword)
    : false
}
textSearch.resolveFilterValue = (value: string) => normalizeText(value.trim())

function queryState(query: QueryState) {
  let sorting = sorts.get(query.sorting)
  if (!sorting) {
    sorting = query.sorting.map(({ columnId, direction }) => ({ id: columnId, desc: direction === "desc" }))
    sorts.set(query.sorting, sorting)
  }
  let columnFilters = filters.get(query.filters)
  if (!columnFilters) {
    const rules = new Map<string, FilterRule[]>()
    for (const rule of query.filters) {
      const group = rules.get(rule.columnId) ?? []
      group.push(rule)
      rules.set(rule.columnId, group)
    }
    columnFilters = Array.from(rules, ([id, value]) => ({ id, value }))
    filters.set(query.filters, columnFilters)
  }
  return { sorting, columnFilters, pagination: { pageIndex: query.pageIndex, pageSize: query.pageSize } }
}

function viewState(view: ViewState) {
  const cached = views.get(view)
  if (cached) return cached

  const state = {
    columnVisibility: Object.fromEntries(view.columns.map(({ id, hidden }) => [id, !hidden])),
    columnOrder: view.columns.map(({ id }) => id),
    columnSizing: Object.fromEntries(view.columns.map(({ id, width }) => [id, width])),
    columnPinning: {
      left: view.columns.filter(({ pin }) => pin === "left").map(({ id }) => id),
      right: view.columns.filter(({ pin }) => pin === "right").map(({ id }) => id),
    },
  }
  views.set(view, state)
  return state
}

function selectionState(selection: SelectionState) {
  const cached = selections.get(selection)
  if (cached) return cached

  const selected = Object.fromEntries(selection.rowIds.map((id) => {
    if (!safeId(id)) throw new TypeError(`Invalid row ID ${id}`)
    return [id, true]
  }))
  selections.set(selection, selected)
  return selected
}

interface PreparedRows<T> {
  data: T[]
  getRowId: (row: T, index: number) => string
}

const rowCache = new WeakMap<readonly any[], WeakMap<readonly Column<any>[], WeakMap<(row: any) => string, PreparedRows<any>>>>()

function prepareRows<T>(input: GridModelInput<T>): PreparedRows<T> {
  let byColumn = rowCache.get(input.rows)
  if (!byColumn) {
    byColumn = new WeakMap()
    rowCache.set(input.rows, byColumn)
  }
  let byIdAccessor = byColumn.get(input.columns)
  if (!byIdAccessor) {
    byIdAccessor = new WeakMap()
    byColumn.set(input.columns, byIdAccessor)
  }
  const cached = byIdAccessor.get(input.getRowId)
  if (cached) return cached

  const seen = new Set<string>()
  const ids = input.rows.map((row) => {
    const id = input.getRowId(row)
    if (!safeId(id) || seen.has(id)) throw new TypeError(`Invalid or duplicate row ID ${id}`)
    seen.add(id)
    return id
  })
  // TanStack keys its core row/accessor cache by the data array identity.
  const prepared = { data: input.rows.slice(), getRowId: (_: T, index: number) => ids[index] }
  byIdAccessor.set(input.getRowId, prepared)
  return prepared
}

const validQueries = new WeakMap<QueryState, WeakSet<readonly Column<any>[]>>()

/** Use these options in the framework's one table instance. Treat model inputs as immutable. */
export function createGridTableOptions<T>(input: GridModelInput<T>): TableOptions<T> {
  const columns = createColumnDefinitions(input.columns)
  const { query, view, selection } = input.state
  let validated = validQueries.get(query)
  if (!validated) {
    validated = new WeakSet()
    validQueries.set(query, validated)
  }
  if (!validated.has(input.columns)) {
    validateQuery(query, input.columns)
    validated.add(input.columns)
  }

  const server = input.mode === "server"
  const pageCount = server && input.rowCount === undefined ? -1 : undefined

  return {
    ...prepareRows(input),
    columns,
    state: {
      ...queryState(query),
      globalFilter: query.keyword.trim(),
      ...viewState(view),
      rowSelection: selectionState(selection),
    },
    getColumnCanGlobalFilter: (column) => column.columnDef.enableGlobalFilter === true,
    globalFilterFn: textSearch,
    getCoreRowModel: coreRows as TableOptions<T>["getCoreRowModel"],
    getFilteredRowModel: filteredRows as TableOptions<T>["getFilteredRowModel"],
    getSortedRowModel: sortedRows as TableOptions<T>["getSortedRowModel"],
    getPaginationRowModel: paginatedRows as TableOptions<T>["getPaginationRowModel"],
    autoResetPageIndex: false,
    manualFiltering: server,
    manualSorting: server,
    manualPagination: server || input.pagination === false,
    rowCount: server ? input.rowCount : undefined,
    pageCount,
  }
}

export function getGridPageInfo<T>(table: Table<T>, input: GridModelInput<T>) {
  const rowCount = input.mode === "server" ? input.rowCount : table.getPrePaginationRowModel().rows.length
  const { pageIndex, pageSize } = input.state.query
  if (input.pagination === false) return { rowCount, pageCount: 1, hasPreviousPage: false, hasNextPage: false }

  const pageCount = rowCount === undefined ? undefined : Math.ceil(rowCount / pageSize)
  return {
    rowCount,
    pageCount,
    hasPreviousPage: pageIndex > 0,
    hasNextPage: pageCount === undefined ? input.hasNextPage === true : pageIndex + 1 < pageCount,
  }
}

export function createGridModel<T>(initial: GridModelInput<T>) {
  let input = initial
  const fixedOptions = { onStateChange: () => {}, renderFallbackValue: null }
  const options = createGridTableOptions(input)
  const table = createTable<T>({ ...options, ...fixedOptions, state: options.state ?? {} })
  return {
    table,
    update(next: GridModelInput<T>): void {
      const nextOptions = createGridTableOptions(next)
      input = next
      table.setOptions({ ...nextOptions, ...fixedOptions, state: nextOptions.state ?? {} })
    },
    snapshot() {
      return {
        rows: table.getRowModel().rows,
        columns: [
          ...table.getLeftVisibleLeafColumns(),
          ...table.getCenterVisibleLeafColumns(),
          ...table.getRightVisibleLeafColumns(),
        ],
        ...getGridPageInfo(table, input),
      }
    },
  }
}
