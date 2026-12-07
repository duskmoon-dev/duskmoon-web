import type { ComponentProps, ReactNode, Ref } from "react";
import type {
  Column,
  ColumnView,
  DataResult,
  FilterOption,
  GridEvent,
  GridMode,
  GridState,
  QueryState,
  RequestToken,
  SelectionState,
  ViewSnapshot,
  ViewState,
} from "@duskmoon-dev/data-grid-core";
import type { DataGridSearchProps } from "./Search";
import type { DataGridToolbarAction } from "./GridToolbar";
import type { DataGridVirtualOptions } from "./useVirtualRows";

export type DataGridColumn<T> = Column<T> & {
  renderCell?: (
    value: unknown,
    row: T,
    index: number,
    action: (name: string) => void,
  ) => ReactNode;
  renderHeader?: (column: DataGridColumn<T>) => ReactNode;
};

export interface DataGridRowAction {
  /** Value delivered to onRowAction and the grid's row event. */
  name: string;
  label: string;
  description: string;
  icon?: ReactNode;
  danger?: boolean;
}

export interface DataGridHandle {
  readView: () => ViewSnapshot;
  restoreView: (snapshot: unknown) => void;
  scrollToRow: (rowId: string) => boolean;
  reset: (scope?: "query" | "view" | "selection" | "all") => void;
}

export interface DataGridProps<T> extends Omit<
  ComponentProps<"div">,
  "onChange" | "children" | "ref"
> {
  gridId: string;
  schemaVersion?: number;
  columns: readonly DataGridColumn<T>[];
  rows?: readonly T[];
  getRowId: (row: T) => string;
  mode?: GridMode;
  query?: QueryState;
  view?: ViewState;
  selection?: SelectionState;
  /** Pending proposals for controlled slices. Only used to compose subsequent actions. */
  pendingState?: Partial<GridState>;
  defaultQuery?: Partial<QueryState>;
  defaultView?: Partial<ViewState>;
  defaultSelection?: SelectionState;
  onQueryChange?: (query: QueryState) => void;
  onViewChange?: (view: ViewState) => void;
  onSelectionChange?: (
    selection: SelectionState,
    knownRows: readonly T[],
  ) => void;
  onRowAction?: (row: T, id: string, action: string) => void;
  rowActions?: readonly DataGridRowAction[];
  onGridEvent?: (event: GridEvent) => void;
  /** External expected request for request-scoped, controlled server results. */
  request?: RequestToken;
  result?: DataResult<T>;
  rowCount?: number;
  hasNextPage?: boolean;
  facets?: Readonly<Record<string, readonly FilterOption[]>>;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  /** Reload the current page. Set loading while the request is in flight. */
  onRefresh?: () => void;
  emptyMessage?: string;
  /** Additional controls below the empty-state message. */
  emptyContent?: ReactNode;
  /** Additional controls below the error message. */
  errorContent?: ReactNode;
  selectable?: boolean;
  pagination?: boolean;
  pageSizes?: readonly number[];
  /** Show the current result range, or render it with a custom formatter. Unknown totals are undefined. */
  showTotal?:
    | boolean
    | ((total: number | undefined, range: [number, number]) => ReactNode);
  virtual?: boolean | DataGridVirtualOptions;
  search?:
    | false
    | Pick<DataGridSearchProps, "mode" | "delay" | "label" | "placeholder">;
  toolbar?: ReactNode;
  /** Display a simple title in place of query and settings controls. */
  toolbarTitle?: ReactNode;
  toolbarActions?: readonly DataGridToolbarAction[];
  summary?: (
    pageRows: readonly T[],
    visibleColumns: readonly ColumnView[],
  ) => ReactNode;
  ref?: Ref<DataGridHandle>;
}
