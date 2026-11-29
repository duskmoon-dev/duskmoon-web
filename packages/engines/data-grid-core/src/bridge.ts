import { createVirtualWindow, type VirtualWindowOptions } from "./browser.js"
import { createGridModel } from "./model.js"
import { createGridDefaults, normalizeView, queryKey } from "./protocol.js"
import { gridEvents, reduceGridState } from "./state.js"
import {
  GRID_PROTOCOL_VERSION,
  type ColumnSpec,
  type GridAction,
  type GridEvent,
  type GridModelInput,
  type GridState,
  type Pin,
  type Scalar,
} from "./types.js"

export { GRID_PROTOCOL_VERSION } from "./types.js"

export interface ProjectedRow {
  id: string
  values: Record<string, Scalar>
}

type StateSlice = keyof GridState
export type BridgeVirtualOptions = Omit<VirtualWindowOptions, "rowIds">
export type GridBridgeInput = Omit<GridModelInput<ProjectedRow>, "getRowId"> & {
  columns: readonly ColumnSpec[]
  revision: number
  controlled?: readonly StateSlice[]
  defaults?: GridState
}

export interface GridBridgeSnapshot {
  state: GridState
  rows: { id: string; index: number; start?: number; size?: number }[]
  columns: { id: string; width: number; pin: Pin; offset: number }[]
  totalSize?: number
  rowCount?: number
  loadedRowCount: number
  pageCount?: number
  hasPreviousPage: boolean
  hasNextPage: boolean
  pageAllSelected: boolean
  /** At least one, but not every, row on the loaded page is selected. */
  pageSomeSelected: boolean
}

const getRowId = (row: ProjectedRow) => row.id
const bridgeColumns = new WeakMap<readonly ColumnSpec[], GridModelInput<ProjectedRow>["columns"]>()

function toModelInput(input: GridBridgeInput): GridModelInput<ProjectedRow> {
  let columns = bridgeColumns.get(input.columns)
  if (!columns) {
    columns = input.columns.map((column) => ({
      ...column,
      accessor: (row: ProjectedRow) => Object.hasOwn(row.values, column.field) ? row.values[column.field] : undefined,
    }))
    bridgeColumns.set(input.columns, columns)
  }
  return { ...input, columns, getRowId }
}

export function createGridBridge(
  initial: GridBridgeInput,
  onSnapshot: (snapshot: GridBridgeSnapshot) => void,
  onEvent?: (event: GridEvent) => void,
) {
  if (!Number.isSafeInteger(initial.revision) || initial.revision < 0) {
    throw new TypeError("Invalid DataGrid revision")
  }
  let destroyed = false
  let input = initial
  let defaults = input.defaults ?? createGridDefaults(input.columns)
  const model = createGridModel(toModelInput(input))
  let modelSnapshot = model.snapshot()
  let rowIds = modelSnapshot.rows.map((row) => row.id)
  let pageSelection = selectedOnPage()

  function selectedOnPage() {
    const selected = new Set(input.state.selection.rowIds)
    const any = selected.size > 0 && rowIds.some((id) => selected.has(id))
    const all = any && rowIds.length <= selected.size && rowIds.every((id) => selected.has(id))
    return { pageAllSelected: all, pageSomeSelected: any && !all }
  }
  let viewport: ReturnType<typeof createVirtualWindow> | undefined
  let virtualOptions: BridgeVirtualOptions | undefined
  let published: GridBridgeSnapshot | undefined

  function snapshot(): GridBridgeSnapshot {
    const layout = viewport?.snapshot()
    return {
      state: input.state,
      rows: layout ? layout.items.map(({ key, index, start, size }) => ({ id: key, index, start, size })) :
        rowIds.map((id, index) => ({ id, index })),
      columns: modelSnapshot.columns.map((column) => {
        const pin = column.getIsPinned() || null
        return {
          id: column.id,
          width: column.getSize(),
          pin,
          offset: pin === "left" ? column.getStart("left") : pin === "right" ? column.getAfter("right") : 0,
        }
      }),
      totalSize: layout?.totalSize,
      rowCount: modelSnapshot.rowCount,
      loadedRowCount: rowIds.length,
      pageCount: modelSnapshot.pageCount,
      hasPreviousPage: modelSnapshot.hasPreviousPage,
      hasNextPage: modelSnapshot.hasNextPage,
      ...pageSelection,
    }
  }

  function publish() {
    if (destroyed) return
    const next = snapshot()
    if (published && next.state === published.state && next.totalSize === published.totalSize &&
      next.rowCount === published.rowCount && next.loadedRowCount === published.loadedRowCount && next.pageCount === published.pageCount &&
      next.hasPreviousPage === published.hasPreviousPage && next.hasNextPage === published.hasNextPage &&
      next.pageAllSelected === published.pageAllSelected && next.pageSomeSelected === published.pageSomeSelected &&
      next.rows.length === published.rows.length && next.columns.length === published.columns.length &&
      next.rows.every((row, i) => row.id === published!.rows[i].id && row.index === published!.rows[i].index &&
        row.start === published!.rows[i].start && row.size === published!.rows[i].size) &&
      next.columns.every((column, i) => column.id === published!.columns[i].id && column.width === published!.columns[i].width &&
        column.offset === published!.columns[i].offset && column.pin === published!.columns[i].pin)) return
    published = next
    onSnapshot(next)
  }

  function commit(next: GridBridgeInput) {
    const resetScroll = next.state.query !== input.state.query && queryKey(next.state.query) !== queryKey(input.state.query)
    model.update(toModelInput(next))
    const previousRows = modelSnapshot.rows
    modelSnapshot = model.snapshot()
    const selectionChanged = next.state.selection !== input.state.selection
    input = next
    if (previousRows !== modelSnapshot.rows) rowIds = modelSnapshot.rows.map((row) => row.id)
    if (previousRows !== modelSnapshot.rows || selectionChanged) pageSelection = selectedOnPage()
    if (viewport && virtualOptions) viewport.update({ ...virtualOptions, rowIds }, { resetScroll })
    publish()
  }

  function dispatch(action: GridAction): void {
    if (destroyed) return
    const previous = input.state
    const proposed = reduceGridState(previous, action, input.columns, defaults)
    if (previous === proposed) return
    const controlled = input.controlled ?? []
    const state = {
      query: controlled.includes("query") ? previous.query : proposed.query,
      view: controlled.includes("view") ? previous.view : proposed.view,
      selection: controlled.includes("selection") ? previous.selection : proposed.selection,
    }
    if (state.query !== previous.query || state.view !== previous.view || state.selection !== previous.selection) {
      commit({ ...input, state })
    }
    for (const event of gridEvents(previous, proposed, action)) {
      if (!destroyed) onEvent?.(event)
    }
  }

  return {
    snapshot,
    update(patch: Partial<GridBridgeInput> & Pick<GridBridgeInput, "revision">): boolean {
      if (destroyed || !Number.isSafeInteger(patch.revision) || patch.revision <= input.revision) return false
      const next = { ...input, ...patch }
      if (next.columns !== input.columns) next.state = { ...next.state, view: normalizeView(next.state.view, next.columns) }
      commit(next)
      if (patch.defaults) defaults = patch.defaults
      return true
    },
    dispatch,
    selectPage(selected: boolean): void {
      dispatch({ type: "select", rowIds, selected })
    },
    rowAction(rowId: string, action: string): void {
      if (!destroyed && model.table.getCoreRowModel().rowsById[rowId]) onEvent?.({ type: "row", rowId, action })
    },
    mount(element: HTMLElement, options: BridgeVirtualOptions): void {
      if (destroyed) return
      viewport?.destroy()
      virtualOptions = options
      viewport = createVirtualWindow(element, { ...options, rowIds }, publish)
      publish()
    },
    measure(options: BridgeVirtualOptions): void {
      if (destroyed) return
      virtualOptions = options
      viewport?.update({ ...options, rowIds })
    },
    scrollToRow(rowId: string): boolean {
      return viewport?.scrollToRow(rowId) ?? false
    },
    unmount(): void {
      if (destroyed || !viewport) return
      viewport.destroy()
      viewport = undefined
      publish()
    },
    destroy(): void {
      if (destroyed) return
      destroyed = true
      viewport?.destroy()
      viewport = undefined
    },
  }
}
