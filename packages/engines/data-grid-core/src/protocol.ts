import {
  GRID_PROTOCOL_VERSION,
  type ColumnSpec,
  type ColumnView,
  type GridState,
  type Pin,
  type QueryState,
  type SelectionState,
  type SortDirection,
  type ViewSnapshot,
  type ViewState,
} from "./types.js"
import { validateFilterOperators, validateFilterRule } from "./values.js"

const pinOptions = [null, "left", "right"] as const
const densities = ["compact", "default", "comfortable"] as const
const sortableDirections = ["asc", "desc"] as const
const valueTypes = ["text", "number", "boolean", "date", "timestamp", "enum"] as const

export function sortDirections(column: ColumnSpec): readonly SortDirection[] {
  return column.sort?.directions ?? (column.sort ? sortableDirections : [])
}

function positiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
}

export function safeId(id: unknown): id is string {
  return typeof id === "string" && id.trim().length > 0 && !Object.hasOwn(Object.prototype, id)
}

export function validateColumns(columns: readonly ColumnSpec[]): void {
  const ids = new Set()
  for (const column of columns) {
    if (!safeId(column.id) || column.id === "__global__" || ids.has(column.id)) {
      throw new TypeError(`Invalid or duplicate column ID ${column.id}`)
    }
    ids.add(column.id)
    if (typeof column.field !== "string" || !column.field || typeof column.label !== "string" ||
      !valueTypes.includes(column.valueType)) {
      throw new TypeError(`Invalid field, label, or value type for column ${column.id}`)
    }
    const directions = sortDirections(column)
    if (directions.some((direction) => !sortableDirections.includes(direction)) ||
      new Set(directions).size !== directions.length ||
      (column.sort?.defaultDirection && !directions.includes(column.sort.defaultDirection)) ||
      (column.sort?.compare && !valueTypes.includes(column.sort.compare)) ||
      (column.sort?.priority !== undefined && !Number.isFinite(column.sort.priority))) {
      throw new TypeError(`Invalid sort configuration for column ${column.id}`)
    }
    if ([column.width, column.minWidth, column.maxWidth].some((width) => width !== undefined && !positiveNumber(width)) ||
      (column.minWidth !== undefined && column.maxWidth !== undefined && column.minWidth > column.maxWidth)) {
      throw new TypeError(`Invalid widths for column ${column.id}`)
    }
    const allowedPins = column.pinOptions ?? pinOptions
    if (allowedPins.some((pin) => !pinOptions.includes(pin)) || !allowedPins.includes(column.pin ?? null)) {
      throw new TypeError(`Invalid pin configuration for column ${column.id}`)
    }
    validateFilterOperators(column)
  }
}

export function validateQuery(query: QueryState, columns: readonly ColumnSpec[]): void {
  if (!query || typeof query.keyword !== "string" || !Array.isArray(query.filters) ||
    !Array.isArray(query.sorting) || !Number.isSafeInteger(query.pageIndex) || query.pageIndex < 0 ||
    !Number.isSafeInteger(query.pageSize) || query.pageSize < 1) {
    throw new TypeError("Invalid DataGrid query state")
  }

  const byId = new Map(columns.map((column) => [column.id, column]))
  for (const rule of query.filters) {
    const column = byId.get(rule?.columnId)
    if (!column) throw new TypeError(`Unknown filter column ${rule?.columnId}`)
    validateFilterRule(rule, column)
  }

  const sortedIds = new Set<string>()
  for (const rule of query.sorting) {
    const column = byId.get(rule?.columnId)
    if (!column || !sortDirections(column).includes(rule.direction) || sortedIds.has(rule.columnId)) {
      throw new TypeError(`Invalid sort rule for column ${rule?.columnId}`)
    }
    sortedIds.add(rule.columnId)
  }
}

export function queryKey(query: QueryState): string {
  return JSON.stringify([
    query.keyword,
    query.filters.map((rule) => [rule.columnId, rule.operator, "value" in rule ? rule.value : undefined]),
    query.sorting.map((rule) => [rule.columnId, rule.direction]),
    query.pageIndex,
    query.pageSize,
  ])
}

export function mapServerSorting(query: QueryState, columns: readonly ColumnSpec[], allowedFields: ReadonlySet<string>) {
  validateQuery(query, columns)
  const byId = new Map(columns.map((column) => [column.id, column]))
  return query.sorting.map(({ columnId, direction }) => {
    const field = byId.get(columnId)?.sort?.serverField
    if (!field || !allowedFields.has(field)) throw new TypeError(`No allowed server sort field for ${columnId}`)
    return { field, direction }
  })
}

function widthFor(column: ColumnSpec, width: unknown): number {
  const preferred = column.resizable !== false && positiveNumber(width) ? width : column.width ?? 160
  return Math.min(column.maxWidth ?? Number.MAX_VALUE, Math.max(column.minWidth ?? 1, preferred))
}

export function normalizeView(view: Partial<ViewState>, columns: readonly ColumnSpec[]): ViewState {
  const specs = new Map(columns.map((column) => [column.id, column]))
  const previous = new Map<string, ColumnView>()
  for (const column of view.columns ?? []) {
    if (specs.has(column.id) && !previous.has(column.id)) previous.set(column.id, column)
  }
  const reordered = Array.from(previous.keys())
  reordered.push(...columns.filter((column) => !previous.has(column.id)).map((column) => column.id))
  const movable = reordered.filter((id) => specs.get(id)?.movable !== false)
  let nextMovable = 0

  return {
    density: view.density && densities.includes(view.density) ? view.density : "default",
    fontSize: positiveNumber(view.fontSize) ? view.fontSize : 14,
    columns: columns.map((column) => {
      const id = column.movable === false ? column.id : movable[nextMovable++]
      const spec = specs.get(id)!
      const saved = previous.get(id)
      const allowedPins = spec.pinOptions ?? pinOptions
      return {
        id,
        hidden: spec.hideable !== false && (typeof saved?.hidden === "boolean" ? saved.hidden : spec.hidden ?? false),
        width: widthFor(spec, saved?.width),
        pin: saved && allowedPins.includes(saved.pin) ? saved.pin : spec.pin ?? null,
      }
    }),
  }
}

export function createGridDefaults(columns: readonly ColumnSpec[], initial: {
  query?: Partial<QueryState>
  view?: Partial<ViewState>
  selection?: SelectionState
} = {}): GridState {
  validateColumns(columns)
  const sorting = columns.filter((column) => column.sort?.defaultDirection)
    .sort((a, b) => (a.sort?.priority ?? Number.MAX_SAFE_INTEGER) - (b.sort?.priority ?? Number.MAX_SAFE_INTEGER))
    .map((column) => ({ columnId: column.id, direction: column.sort!.defaultDirection! }))
  const query = { keyword: "", filters: [], sorting, pageIndex: 0, pageSize: 20, ...initial.query }
  validateQuery(query, columns)
  return {
    query,
    view: normalizeView(initial.view ?? {}, columns),
    selection: { rowIds: [...new Set(initial.selection?.rowIds)] },
  }
}

export function createViewSnapshot(gridId: string, schemaVersion: number, view: ViewState): ViewSnapshot {
  if (!gridId || !Number.isSafeInteger(schemaVersion) || schemaVersion < 1) {
    throw new TypeError("Invalid grid ID or schema version")
  }
  return { version: GRID_PROTOCOL_VERSION, gridId, schemaVersion, view }
}

export function readViewSnapshot(data: unknown, gridId: string, columns: readonly ColumnSpec[]): ViewSnapshot {
  const snapshot = typeof data === "string" ? JSON.parse(data) as unknown : data
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("Invalid DataGrid view snapshot")
  const envelope = snapshot as Partial<ViewSnapshot>
  if (envelope.version !== GRID_PROTOCOL_VERSION || envelope.gridId !== gridId ||
    !Number.isSafeInteger(envelope.schemaVersion) || (envelope.schemaVersion ?? 0) < 1 ||
    !envelope.view || !densities.includes(envelope.view.density) ||
    !positiveNumber(envelope.view.fontSize) || !Array.isArray(envelope.view.columns)) {
    throw new TypeError("Invalid DataGrid view snapshot or grid ID")
  }
  for (const view of envelope.view.columns) {
    if (!view || typeof view.id !== "string" || typeof view.hidden !== "boolean" ||
      !positiveNumber(view.width) || !pinOptions.includes(view.pin as Pin)) {
      throw new TypeError("Invalid DataGrid column view")
    }
  }
  return createViewSnapshot(gridId, envelope.schemaVersion!, normalizeView(envelope.view, columns))
}
