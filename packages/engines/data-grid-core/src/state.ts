import { createGridDefaults, normalizeView, queryKey, safeId, sortDirections, validateQuery } from "./protocol.js"
import type { ColumnSpec, GridAction, GridEvent, GridState, QueryState, ViewState } from "./types.js"

function updateQuery(
  state: GridState,
  query: QueryState,
  columns: readonly ColumnSpec[],
  resetPage = false,
): GridState {
  validateQuery(query, columns)
  if (queryKey(query) === queryKey(state.query)) return state
  return { ...state, query: resetPage ? { ...query, pageIndex: 0 } : query }
}

function updateView(state: GridState, view: ViewState, columns: readonly ColumnSpec[]): GridState {
  const next = normalizeView(view, columns)
  const previous = state.view
  if (next.density === previous.density && next.fontSize === previous.fontSize &&
    next.columns.length === previous.columns.length && next.columns.every((column, index) => {
      const current = previous.columns[index]
      return column.id === current.id && column.hidden === current.hidden &&
        column.width === current.width && column.pin === current.pin
    })) return state
  return { ...state, view: next }
}

export function reduceGridState(
  state: GridState,
  action: GridAction,
  columns: readonly ColumnSpec[],
  defaults?: GridState,
): GridState {
  const query = state.query
  const view = state.view
  const column = "columnId" in action ? columns.find((item) => item.id === action.columnId) : undefined

  switch (action.type) {
    case "search":
      return updateQuery(state, {
        ...query,
        keyword: action.keyword.trim(),
        filters: action.filters,
      }, columns, true)
    case "keyword": {
      const keyword = action.keyword.trim()
      return keyword === query.keyword ? state : updateQuery(state, { ...query, keyword, pageIndex: 0 }, columns)
    }
    case "filter": {
      const { rule } = action
      const filters = query.filters.slice()
      const index = filters.findIndex((filter) => filter.columnId === rule.columnId && filter.operator === rule.operator)
      if (index === -1) filters.push(rule)
      else filters[index] = rule
      if (queryKey({ ...query, filters }) === queryKey(query)) return state
      return updateQuery(state, { ...query, filters, pageIndex: 0 }, columns)
    }
    case "removeFilter": {
      const filters = query.filters.filter((rule) => rule.columnId !== action.columnId ||
        (action.operator !== undefined && rule.operator !== action.operator))
      return filters.length === query.filters.length ? state :
        updateQuery(state, { ...query, filters, pageIndex: 0 }, columns)
    }
    case "clearFilters":
      return query.filters.length === 0 && query.keyword === "" ? state :
        updateQuery(state, { ...query, keyword: "", filters: [], pageIndex: 0 }, columns)
    case "sort": {
      if (!column) return state
      const directions = sortDirections(column)
      if (!directions.length) return state
      const previous = query.sorting.find((rule) => rule.columnId === column.id)
      const direction = previous ? directions[directions.indexOf(previous.direction) + 1] : directions[0]
      const sorting = action.multi ? query.sorting.slice() : []
      const index = sorting.findIndex((rule) => rule.columnId === column.id)
      if (direction) {
        const rule = { columnId: column.id, direction }
        if (index === -1) sorting.push(rule)
        else sorting[index] = rule
      } else if (index !== -1) sorting.splice(index, 1)
      return updateQuery(state, { ...query, sorting, pageIndex: 0 }, columns)
    }
    case "removeSort": {
      const sorting = query.sorting.filter((rule) => rule.columnId !== action.columnId)
      return sorting.length === query.sorting.length ? state :
        updateQuery(state, { ...query, sorting, pageIndex: 0 }, columns)
    }
    case "page":
      return updateQuery(state, { ...query, pageIndex: action.pageIndex }, columns)
    case "pageSize":
      return action.pageSize === query.pageSize ? state :
        updateQuery(state, { ...query, pageSize: action.pageSize, pageIndex: 0 }, columns)
    case "density":
      return updateView(state, { ...view, density: action.density }, columns)
    case "fontSize":
      return updateView(state, { ...view, fontSize: action.fontSize }, columns)
    case "visibility":
      if (!column || column.hideable === false) return state
      return updateView(state, {
        ...view,
        columns: view.columns.map((item) => item.id === column.id ? { ...item, hidden: action.hidden } : item),
      }, columns)
    case "width":
      if (!column || column.resizable === false || !Number.isFinite(action.width) || action.width <= 0) return state
      return updateView(state, {
        ...view,
        columns: view.columns.map((item) => item.id === column.id ? { ...item, width: action.width } : item),
      }, columns)
    case "pin":
      if (!column || (column.pinOptions && !column.pinOptions.includes(action.pin))) return state
      return updateView(state, {
        ...view,
        columns: view.columns.map((item) => item.id === column.id ? { ...item, pin: action.pin } : item),
      }, columns)
    case "move":
    case "moveTo": {
      if (!column || column.movable === false) return state
      const order = view.columns.slice()
      const from = order.findIndex((item) => item.id === action.columnId)
      const to = action.type === "move" ? from + action.offset :
        order.findIndex((item) => item.id === action.targetId)
      if (from < 0 || to < 0 || to >= order.length || from === to) return state
      const locked = new Set(columns.filter((item) => item.movable === false).map((item) => item.id))
      if (order.slice(Math.min(from, to), Math.max(from, to) + 1).some((item) => locked.has(item.id))) {
        return state
      }
      const [item] = order.splice(from, 1)
      order.splice(to, 0, item)
      return updateView(state, { ...view, columns: order }, columns)
    }
    case "select": {
      const ids = new Set(state.selection.rowIds)
      for (const id of action.rowIds) {
        if (!safeId(id)) throw new TypeError(`Invalid row ID ${id}`)
        if (action.selected) ids.add(id)
        else ids.delete(id)
      }
      if (ids.size === state.selection.rowIds.length && state.selection.rowIds.every((id) => ids.has(id))) {
        return state
      }
      return { ...state, selection: { rowIds: [...ids] } }
    }
    case "reset": {
      const start = defaults ?? createGridDefaults(columns)
      let next = state
      if (action.scope === "view" || action.scope === "all") next = updateView(next, start.view, columns)
      if (action.scope === "query" || action.scope === "all") next = updateQuery(next, start.query, columns)
      if ((action.scope === "selection" || action.scope === "all") &&
        (next.selection.rowIds.length !== start.selection.rowIds.length ||
          next.selection.rowIds.some((id, index) => id !== start.selection.rowIds[index]))) {
        next = { ...next, selection: start.selection }
      }
      return next
    }
    case "restore":
      return updateView(state, action.view, columns)
  }
}

export function gridEvents(previous: GridState, next: GridState, action: GridAction): GridEvent[] {
  if (previous === next) return []
  const events: GridEvent[] = []
  if (previous.query !== next.query) events.push({ type: "query", query: next.query })
  if (previous.view !== next.view) events.push({ type: "view", view: next.view })
  if (previous.selection !== next.selection) events.push({ type: "selection", selection: next.selection })
  if (action.type === "reset") events.push({ type: "reset", scope: action.scope })
  if (action.type === "restore") events.push({ type: "restore", view: next.view })
  return events
}

export function clampPageIndex(query: QueryState, rowCount: number): number {
  if (!Number.isSafeInteger(rowCount) || rowCount < 0) throw new TypeError("Invalid row count")
  return Math.min(query.pageIndex, Math.max(0, Math.ceil(rowCount / query.pageSize) - 1))
}
