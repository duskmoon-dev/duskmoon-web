export const GRID_PROTOCOL_VERSION = 1

export type Density = "compact" | "default" | "comfortable"
export type Pin = "left" | "right" | null
export type SortDirection = "asc" | "desc"
export type ValueType = "text" | "number" | "boolean" | "date" | "timestamp" | "enum"
export type Scalar = string | number | boolean | null
export type FilterOperator = FilterRule["operator"]

export interface FilterOption {
  value: Scalar
  label: string
  count?: number
}

export interface ColumnSpec {
  id: string
  field: string
  label: string
  valueType: ValueType
  searchable?: boolean
  filter?: {
    operators?: readonly FilterOperator[]
    control?: "text" | "number" | "enum" | "boolean" | "date" | "timestamp"
    /** React filter presentation for discrete equality or timestamp inputs. */
    presentation?: "radio" | "date-time-picker"
    options?: readonly FilterOption[]
    source?: "static" | "server"
  }
  sort?: {
    directions?: readonly SortDirection[]
    compare?: ValueType
    defaultDirection?: SortDirection
    priority?: number
    serverField?: string
  }
  hidden?: boolean
  hideable?: boolean
  movable?: boolean
  width?: number
  minWidth?: number
  maxWidth?: number
  resizable?: boolean
  pin?: Pin
  pinOptions?: readonly Pin[]
  align?: "left" | "center" | "right"
  wrap?: boolean
}

export type Column<T> = ColumnSpec & {
  accessor?: (row: T) => unknown
  compare?: (left: unknown, right: unknown, leftRow: T, rightRow: T) => number
}

export type FilterRule =
  | { columnId: string; operator: "contains"; value: string }
  | { columnId: string; operator: "eq"; value: Scalar }
  | { columnId: string; operator: "gt" | "gte" | "lt" | "lte"; value: number | string }
  | { columnId: string; operator: "in"; value: readonly Scalar[] }
  | { columnId: string; operator: "range"; value: readonly [string | number | null, string | number | null] }
  | { columnId: string; operator: "isNull" | "isNotNull" }

export interface SortRule {
  columnId: string
  direction: SortDirection
}

export interface QueryState {
  keyword: string
  filters: readonly FilterRule[]
  sorting: readonly SortRule[]
  pageIndex: number
  pageSize: number
}

export interface ColumnView {
  id: string
  hidden: boolean
  width: number
  pin: Pin
}

/** Columns appear in this order before grouping left/center/right pinned columns. */
export interface ViewState {
  density: Density
  fontSize: number
  columns: readonly ColumnView[]
}

export interface SelectionState {
  rowIds: readonly string[]
}

export interface GridState {
  query: QueryState
  view: ViewState
  selection: SelectionState
}

export type GridAction =
  | { type: "keyword"; keyword: string }
  | { type: "search"; keyword: string; filters: readonly FilterRule[] }
  | { type: "filter"; rule: FilterRule }
  | { type: "removeFilter"; columnId: string; operator?: FilterOperator }
  | { type: "clearFilters" }
  | { type: "sort"; columnId: string; multi?: boolean }
  | { type: "removeSort"; columnId: string }
  | { type: "page"; pageIndex: number }
  | { type: "pageSize"; pageSize: number }
  | { type: "density"; density: Density }
  | { type: "fontSize"; fontSize: number }
  | { type: "visibility"; columnId: string; hidden: boolean }
  | { type: "move"; columnId: string; offset: -1 | 1 }
  | { type: "moveTo"; columnId: string; targetId: string }
  | { type: "width"; columnId: string; width: number }
  | { type: "pin"; columnId: string; pin: Pin }
  | { type: "select"; rowIds: readonly string[]; selected: boolean }
  | { type: "reset"; scope: "query" | "view" | "selection" | "all" }
  | { type: "restore"; view: ViewState }

export interface ViewSnapshot {
  version: typeof GRID_PROTOCOL_VERSION
  gridId: string
  schemaVersion: number
  view: ViewState
}

export type GridMode = "client" | "server"

export interface RequestToken {
  instanceId: string
  queryKey: string
  requestId: number
}

export type PageInfo =
  | { rowCount: number; hasNextPage?: boolean }
  | { rowCount?: undefined; hasNextPage: boolean }

export type DataResult<T> = PageInfo & {
  request: RequestToken
  revision: number
  rows: readonly T[]
  loading?: boolean
  error?: string
  facets?: Readonly<Record<string, readonly FilterOption[]>>
}

export type GridEvent =
  | { type: "query"; query: QueryState }
  | { type: "view"; view: ViewState }
  | { type: "selection"; selection: SelectionState }
  | { type: "row"; rowId: string; action: string }
  | { type: "reset"; scope: "query" | "view" | "selection" | "all" }
  | { type: "restore"; view: ViewState }

export interface GridModelInput<T> {
  columns: readonly Column<T>[]
  rows: readonly T[]
  getRowId: (row: T) => string
  state: GridState
  mode?: GridMode
  pagination?: boolean
  rowCount?: number
  hasNextPage?: boolean
}
