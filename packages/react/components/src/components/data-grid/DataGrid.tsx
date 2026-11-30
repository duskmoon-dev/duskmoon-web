import {
  clampPageIndex,
  createGridDefaults,
  createViewSnapshot,
  gridEvents,
  matchesGridResult,
  normalizeView,
  queryKey,
  readViewSnapshot,
  reduceGridState,
  sortDirections,
  type DataResult,
  type GridAction,
  type GridModelInput,
  type RequestToken,
  type QueryState,
} from "@duskmoon-dev/data-grid-core";
import type { Column, Row } from "@tanstack/react-table";
import React, {
  Fragment,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "../../utils";
import {
  paginationInfoClass,
  paginationInfoTextClass,
} from "../../classes/pagination";
import { Button } from "../button";
import { Pagination } from "../pagination";
import type { DataGridProps } from "./DataGrid.types";
import { AdvancedSearch } from "./AdvancedSearch";
import { GridSettings } from "./GridSettings";
import { QueryDetails } from "./QueryDetails";
import { defaultRowActions, RowActionButton } from "./RowActionButton";
import { useDataGridModel } from "./useDataGridModel";
import { useVirtualRows } from "./useVirtualRows";

const emptyRows: readonly never[] = [];
const selectionWidth = 48;

function activeResult<T>(
  current: DataResult<T> | undefined,
  request: RequestToken | undefined,
  query: QueryState,
) {
  return current && request && matchesGridResult(current, request, query)
    ? current
    : undefined;
}

function useServerResult<T>(
  incoming: DataResult<T> | undefined,
  request: RequestToken | undefined,
  query: QueryState,
) {
  const [accepted, setAccepted] = useState<DataResult<T>>();
  const current = activeResult(accepted, request, query);
  if (
    incoming &&
    request &&
    matchesGridResult(incoming, request, query, current?.revision)
  ) {
    setAccepted(incoming);
    return incoming;
  }
  return current;
}

function spacer(key: number | string, height: number, colSpan: number) {
  return height > 0.01 ? (
    <tr key={key} aria-hidden="true">
      <td colSpan={colSpan} style={{ height, padding: 0, border: 0 }} />
    </tr>
  ) : null;
}

function pinnedCell<T>(
  column: Column<T>,
  selectable: boolean,
  actionWidth: number,
  selected = false,
): CSSProperties {
  const position = column.getIsPinned();
  if (position === false) return {};
  return {
    position: "sticky",
    zIndex: 1,
    [position]:
      position === "left"
        ? column.getStart("left") + (selectable ? selectionWidth : 0)
        : column.getAfter("right") + actionWidth,
    backgroundColor: selected
      ? "var(--dm-table-selected, var(--color-primary-container))"
      : "var(--color-surface, Canvas)",
  };
}

function defaultCell(value: unknown): ReactNode {
  if (value == null) return "";
  return typeof value === "string" || typeof value === "number"
    ? value
    : String(value);
}

export function DataGrid<T>({
  gridId,
  schemaVersion = 1,
  columns,
  rows: propsRows,
  getRowId,
  mode = "client",
  defaultQuery,
  defaultView,
  defaultSelection,
  query: controlledQuery,
  view: controlledView,
  selection: controlledSelection,
  pendingState,
  onQueryChange,
  onViewChange,
  onSelectionChange,
  onRowAction,
  rowActions = onRowAction ? defaultRowActions : [],
  onGridEvent,
  request,
  result,
  rowCount,
  hasNextPage,
  facets,
  loading,
  error,
  onRetry,
  selectable = false,
  pagination = true,
  pageSizes,
  showTotal,
  virtual,
  search,
  toolbar,
  summary,
  ref,
  className,
  style,
  ...props
}: DataGridProps<T>) {
  const [defaults] = useState(() =>
    createGridDefaults(columns, {
      query: defaultQuery,
      view: defaultView,
      selection: defaultSelection,
    }),
  );
  const [localState, setLocalState] = useState(defaults);
  const [multiSort, setMultiSort] = useState(false);
  const query = controlledQuery ?? localState.query;
  const currentView = controlledView ?? localState.view;
  const view = useMemo(
    () => normalizeView(currentView, columns),
    [currentView, columns],
  );
  const selection = controlledSelection ?? localState.selection;
  const state = useMemo(
    () => ({ query, view, selection }),
    [query, view, selection],
  );
  const queryIdentity = useMemo(() => queryKey(query), [query]);
  const accepted = useServerResult(result, request, query);
  const guarded = mode === "server" && Boolean(request || result);
  const rows = guarded
    ? (accepted?.rows ?? emptyRows)
    : (propsRows ?? emptyRows);
  const total = guarded ? accepted?.rowCount : rowCount;
  const nextPage = guarded ? accepted?.hasNextPage : hasNextPage;
  const filterFacets = guarded ? accepted?.facets : facets;
  const isLoading = guarded ? (accepted?.loading ?? !accepted) : loading;
  const errorMessage = guarded ? accepted?.error : error;

  function dispatch(action: GridAction) {
    const previous = pendingState
      ? {
          query: (controlledQuery && pendingState.query) ?? state.query,
          view: (controlledView && pendingState.view) ?? state.view,
          selection:
            (controlledSelection && pendingState.selection) ?? state.selection,
        }
      : state;
    const next = reduceGridState(previous, action, columns, defaults);
    if (previous === next) return;
    if (
      (!controlledQuery && state.query !== next.query) ||
      (!controlledView && state.view !== next.view) ||
      (!controlledSelection && state.selection !== next.selection)
    ) {
      setLocalState((previous) => ({
        query: controlledQuery ? previous.query : next.query,
        view: controlledView ? previous.view : next.view,
        selection: controlledSelection ? previous.selection : next.selection,
      }));
    }
    for (const event of gridEvents(previous, next, action)) {
      switch (event.type) {
        case "query":
          onQueryChange?.(event.query);
          break;
        case "view":
          onViewChange?.(event.view);
          break;
        case "selection":
          if (onSelectionChange) {
            const selected = new Set(event.selection.rowIds);
            onSelectionChange(
              event.selection,
              rows.filter((row) => selected.has(getRowId(row))),
            );
          }
          break;
      }
      onGridEvent?.(event);
    }
  }

  const input: GridModelInput<T> = useMemo(
    () => ({
      columns,
      rows,
      getRowId,
      state,
      mode,
      pagination,
      rowCount: total,
      hasNextPage: nextPage,
    }),
    [columns, rows, getRowId, state, mode, pagination, total, nextPage],
  );
  const {
    rows: pageRows,
    columns: currentColumns,
    page,
  } = useDataGridModel(input);
  const specs = useMemo(
    () => new Map(columns.map((column) => [column.id, column])),
    [columns],
  );
  const byId = useMemo(
    () => new Map(view.columns.map((column) => [column.id, column])),
    [view.columns],
  );
  const summaryRows = useMemo(
    () => (summary ? pageRows.map((row) => row.original) : emptyRows),
    [pageRows, summary],
  );
  const selectedIds = useMemo(
    () => new Set(selection.rowIds),
    [selection.rowIds],
  );
  const [allChecked, someChecked] = useMemo(() => {
    if (!selectable || !selectedIds.size || !pageRows.length)
      return [false, false];
    const all = pageRows.every((row) => selectedIds.has(row.id));
    return [all, !all && pageRows.some((row) => selectedIds.has(row.id))];
  }, [pageRows, selectable, selectedIds]);
  const hasActions = rowActions.length > 0;
  const actionWidth = hasActions
    ? Math.max(112, 32 + rowActions.length * 36)
    : 0;
  const structuralColumns =
    currentColumns.length + Number(selectable) + Number(hasActions);
  const colSpan = Math.max(1, structuralColumns);
  const structuralWidth = (selectable ? selectionWidth : 0) + actionWidth;
  const [focus, setFocus] = useState<{ rowId: string; columnId: string }>();
  const virtualOptions =
    virtual === true ? { height: 420 } : virtual || undefined;
  const layout = useVirtualRows(
    pageRows,
    queryIdentity,
    virtualOptions,
    focus?.rowId,
  );
  const [viewportWidth, setViewportWidth] = useState(0);
  const pinnedWidth = view.columns.reduce(
    (width, column) =>
      width + (!column.hidden && column.pin ? column.width : 0),
    structuralWidth,
  );
  // When pinned tracks occupy the entire viewport, let every column scroll into reach.
  const pinColumns = !viewportWidth || viewportWidth > pinnedWidth;
  const { viewport } = layout;
  // Server requests can clear both rows and totals before a page is acknowledged.
  const lastPage = useRef<{
    gridId: string;
    schemaVersion: number;
    instanceId?: string;
    query: QueryState;
    rowCount?: number;
    pageLength: number;
    hasNextPage: boolean;
    bodyHeight: string;
  }>(undefined);
  const instanceId = request?.instanceId;
  const previousPage = lastPage.current;
  const retainedPage =
    mode === "server" &&
    pagination &&
    (isLoading || errorMessage) &&
    previousPage?.gridId === gridId &&
    previousPage.schemaVersion === schemaVersion &&
    previousPage.instanceId === instanceId
      ? previousPage
      : undefined;
  const pagerQuery = retainedPage?.query ?? query;
  const displayedRowCount = retainedPage
    ? retainedPage.rowCount
    : page.rowCount;
  const pageOffset = pagerQuery.pageIndex * pagerQuery.pageSize;
  const rangeEnd = Math.min(
    pageOffset + (retainedPage?.pageLength ?? pageRows.length),
    displayedRowCount ?? Infinity,
  );
  const range: [number, number] =
    rangeEnd > pageOffset ? [pageOffset + 1, rangeEnd] : [0, 0];
  const proposedQuery = pendingState?.query ?? query;
  const changingPage =
    retainedPage &&
    proposedQuery.pageIndex !== pagerQuery.pageIndex &&
    queryKey({ ...proposedQuery, pageIndex: pagerQuery.pageIndex }) ===
      queryKey(pagerQuery);

  React.useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () => {
      setViewportWidth(element.clientWidth);
      if (mode === "server" && pagination && !isLoading && !errorMessage) {
        lastPage.current = {
          gridId,
          schemaVersion,
          instanceId,
          query,
          rowCount: page.rowCount,
          pageLength: pageRows.length,
          hasNextPage: page.hasNextPage,
          bodyHeight: getComputedStyle(element).height,
        };
      }
    };
    measure();
    const Observer = element.ownerDocument.defaultView?.ResizeObserver;
    if (!Observer) return;
    const observer = new Observer(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [
    viewport,
    gridId,
    schemaVersion,
    instanceId,
    mode,
    pagination,
    isLoading,
    errorMessage,
    query,
    page.rowCount,
    pageRows.length,
    page.hasNextPage,
  ]);

  const naturalWidths = useMemo(
    () =>
      new Map(
        normalizeView({}, columns).columns.map(({ id, width }) => [id, width]),
      ),
    [columns],
  );
  const { displayWidths, tableWidth } = useMemo(() => {
    const visible = view.columns.filter(({ hidden }) => !hidden);
    const displayWidths = new Map(visible.map(({ id, width }) => [id, width]));
    const baseWidth = visible.reduce(
      (total, { width }) => total + width,
      structuralWidth,
    );
    let space = viewportWidth - baseWidth;
    if (space <= 0) return { displayWidths, tableWidth: baseWidth };

    // Only unpinned columns at their undeclared default width can stretch.
    // Pinned and explicitly resized tracks keep their model width and offsets.
    const flexible = visible
      .filter(({ id, pin, width }) => {
        const spec = specs.get(id)!;
        return (
          pin === null &&
          spec.width === undefined &&
          spec.resizable !== false &&
          width === naturalWidths.get(id) &&
          width < (spec.maxWidth ?? Infinity)
        );
      })
      .map(({ id, width }) => ({
        id,
        width,
        capacity: (specs.get(id)!.maxWidth ?? Infinity) - width,
      }))
      .sort((a, b) => a.capacity - b.capacity);

    // Satisfy capped tracks first, then divide their unused share among the rest.
    flexible.forEach(({ id, width, capacity }, index) => {
      const growth = Math.min(capacity, space / (flexible.length - index));
      displayWidths.set(id, width + growth);
      space -= growth;
    });
    return { displayWidths, tableWidth: viewportWidth - space };
  }, [view.columns, naturalWidths, specs, structuralWidth, viewportWidth]);
  const corrected = useRef<{ from: string; to: number }>(undefined);

  useEffect(() => {
    if (page.rowCount === undefined || !pagination || isLoading || errorMessage)
      return;
    const pageIndex = clampPageIndex(query, page.rowCount);
    if (pageIndex === query.pageIndex) {
      corrected.current = undefined;
      return;
    }
    if (
      corrected.current?.from === queryIdentity &&
      corrected.current.to === pageIndex
    )
      return;
    corrected.current = { from: queryIdentity, to: pageIndex };
    dispatch({ type: "page", pageIndex });
  }, [queryIdentity, page.rowCount, pagination, isLoading, errorMessage]);

  useEffect(() => {
    if (!focus) return;
    const hasRow = pageRows.some((row) => row.id === focus.rowId);
    const column = byId.get(focus.columnId);
    const hasColumn =
      (column && !column.hidden) ||
      (focus.columnId === "$selection" && selectable) ||
      (focus.columnId === "$action" && hasActions);
    if (hasRow && hasColumn) return;
    const viewport = layout.viewport.current;
    if (
      viewport &&
      viewport.ownerDocument.activeElement === viewport.ownerDocument.body
    )
      viewport.focus();
    setFocus(undefined);
  }, [focus, byId, pageRows, selectable, hasActions]);

  useImperativeHandle(ref, () => ({
    readView: () => createViewSnapshot(gridId, schemaVersion, view),
    restoreView: (snapshot) =>
      dispatch({
        type: "restore",
        view: readViewSnapshot(snapshot, gridId, columns).view,
      }),
    scrollToRow: layout.scrollToRow,
    reset: (scope = "all") => dispatch({ type: "reset", scope }),
  }));

  function activate(row: Row<T>, action: string) {
    onRowAction?.(row.original, row.id, action);
    onGridEvent?.({ type: "row", rowId: row.id, action });
  }

  function cellContent(content: ReactNode) {
    return virtualOptions ? (
      <div
        style={{
          height: layout.rowHeight,
          boxSizing: "border-box",
          overflow: "hidden",
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
          alignContent: "center",
          paddingInline: "var(--dm-table-cell-padding-inline, 1rem)",
          boxShadow:
            "inset 0 -1px var(--dm-table-border,var(--color-outline-variant,transparent))",
        }}
      >
        {content}
      </div>
    ) : (
      content
    );
  }

  const fixedCell: CSSProperties = virtualOptions
    ? { padding: 0, border: 0, height: layout.rowHeight }
    : {};
  const stickySelection: CSSProperties = pinColumns
    ? {
        position: "sticky",
        left: 0,
        zIndex: 1,
        backgroundColor: "var(--color-surface, Canvas)",
      }
    : {};
  const headingStyle: CSSProperties = virtualOptions
    ? {
        position: "sticky",
        top: 0,
        zIndex: 2,
        backgroundColor: "var(--color-surface-container, Canvas)",
      }
    : {};

  function renderRow(row: Row<T>, index: number) {
    const selected = selectedIds.has(row.id);
    return (
      <tr
        key={row.id}
        className={selected ? "table-row-selected" : undefined}
        data-row-id={row.id}
        aria-rowindex={
          (pagination ? query.pageIndex * query.pageSize : 0) + index + 2
        }
        onFocus={(event) => {
          const cell = (event.target as HTMLElement).closest("td");
          const columnId = cell?.dataset.columnId;
          if (
            columnId &&
            (focus?.rowId !== row.id || focus.columnId !== columnId)
          ) {
            setFocus({ rowId: row.id, columnId });
          }
        }}
        onBlur={(event) => {
          if (
            event.relatedTarget &&
            !event.currentTarget.contains(event.relatedTarget)
          )
            setFocus(undefined);
        }}
      >
        {selectable && (
          <td
            data-column-id="$selection"
            className="data-grid-selection-cell"
            style={{
              ...fixedCell,
              ...stickySelection,
              backgroundColor: selected
                ? "var(--dm-table-selected, var(--color-primary-container))"
                : stickySelection.backgroundColor,
            }}
          >
            {cellContent(
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                aria-label={`Select row ${row.id}`}
                checked={selected}
                onChange={(event) =>
                  dispatch({
                    type: "select",
                    rowIds: [row.id],
                    selected: event.currentTarget.checked,
                  })
                }
              />,
            )}
          </td>
        )}
        {currentColumns.map((column) => {
          const spec = specs.get(column.id)!;
          const value = row.getValue(column.id);
          return (
            <td
              key={column.id}
              data-column-id={column.id}
              style={{
                ...fixedCell,
                ...(pinColumns &&
                  pinnedCell(column, selectable, actionWidth, selected)),
                textAlign: spec.align,
                whiteSpace: spec.wrap && !virtualOptions ? "normal" : "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {cellContent(
                spec.renderCell
                  ? spec.renderCell(value, row.original, index, (name) =>
                      activate(row, name),
                    )
                  : defaultCell(value),
              )}
            </td>
          );
        })}
        {hasActions && (
          <td
            data-column-id="$action"
            className="data-grid-actions-cell"
            style={fixedCell}
          >
            {cellContent(
              <div className="data-grid-row-actions">
                {rowActions.map((action) => (
                  <RowActionButton
                    key={action.name}
                    action={action}
                    onClick={() => activate(row, action.name)}
                  />
                ))}
              </div>,
            )}
          </td>
        )}
      </tr>
    );
  }

  function renderRows() {
    if (!layout.items) return pageRows.map(renderRow);
    let previousEnd = 0;
    return (
      <>
        {layout.items.map((item) => {
          const start = item.start - layout.margin;
          const gap = start - previousEnd;
          previousEnd = item.end - layout.margin;
          return (
            <Fragment key={item.key}>
              {spacer("gap", gap, colSpan)}
              {renderRow(pageRows[item.index], item.index)}
            </Fragment>
          );
        })}
        {spacer("remaining", layout.totalSize - previousEnd, colSpan)}
      </>
    );
  }

  const visibleColumnIds = new Set(currentColumns.map((column) => column.id));
  const quickSearch =
    search !== false && columns.some((column) => column.searchable);
  const searchQuery = (controlledQuery && pendingState?.query) ?? query;

  return (
    <div
      {...props}
      className={cn(
        "data-grid",
        view.density === "compact" && "table-compact",
        view.density === "comfortable" && "table-comfortable",
        className,
      )}
      data-grid-id={gridId}
      data-pinned-actions={hasActions && pinColumns ? "" : undefined}
      style={
        {
          "--dm-table-font-size": `${view.fontSize / 16}rem`,
          ...style,
        } as CSSProperties
      }
    >
      <div className="data-grid-toolbar">
        <div className="data-grid-toolbar-query">
          <AdvancedSearch
            columns={columns}
            facets={filterFacets}
            keyword={quickSearch ? searchQuery.keyword : undefined}
            search={search || undefined}
            filters={searchQuery.filters}
            onKeyword={(keyword) => dispatch({ type: "keyword", keyword })}
            onSearch={(filters, keyword) =>
              dispatch({
                type: "search",
                keyword: quickSearch ? keyword : searchQuery.keyword,
                filters,
              })
            }
          />
          <QueryDetails
            columns={columns}
            query={query}
            facets={filterFacets}
            visibleColumnIds={visibleColumnIds}
            canReset={queryIdentity !== queryKey(defaults.query)}
            onChange={dispatch}
          />
        </div>
        {toolbar != null && (
          <div className="data-grid-toolbar-extra">{toolbar}</div>
        )}
        <GridSettings
          columns={columns}
          view={view}
          onChange={dispatch}
          multiSort={multiSort}
          onMultiSortChange={setMultiSort}
        />
      </div>
      {errorMessage && (
        <div role="alert">
          {errorMessage}
          {onRetry && (
            <Button type="button" size="sm" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      )}
      <div
        className="data-grid-body"
        style={
          isLoading && retainedPage && !virtualOptions
            ? { minHeight: retainedPage.bodyHeight }
            : undefined
        }
      >
        {isLoading && (
          <div className="data-grid-loading-status" role="status">
            Loading rows
          </div>
        )}
        <div
          className="data-grid-viewport"
          ref={layout.viewport}
          tabIndex={0}
          role="region"
          aria-label="Table viewport"
          aria-busy={isLoading || undefined}
          style={virtualOptions && { height: virtualOptions.height }}
        >
          {virtualOptions && (
            <div
              aria-hidden="true"
              ref={layout.probe}
              style={{
                position: "absolute",
                visibility: "hidden",
                width: 0,
                pointerEvents: "none",
                lineHeight: "var(--dm-table-line-height, 1.4)",
                height:
                  "max(var(--dm-table-row-min-size, 0px), calc(max(var(--dm-table-control-size, 1.75rem), 1lh) + var(--dm-table-cell-padding-block, 0.75rem) * 2 + 1px))",
              }}
            />
          )}
          <table
            className="table table-fixed"
            aria-rowcount={
              displayedRowCount === undefined
                ? -1
                : displayedRowCount + 1 + Number(Boolean(summary))
            }
            aria-colcount={colSpan}
            style={{
              width: tableWidth || "100%",
              minWidth: 0,
              borderCollapse: "separate",
              borderSpacing: 0,
            }}
          >
            <colgroup>
              {selectable && <col style={{ width: selectionWidth }} />}
              {currentColumns.map((column) => (
                <col
                  key={column.id}
                  style={{ width: displayWidths.get(column.id) }}
                />
              ))}
              {hasActions && <col style={{ width: actionWidth }} />}
            </colgroup>
            <thead ref={layout.header} style={headingStyle}>
              <tr>
                {selectable && (
                  <th
                    scope="col"
                    className="data-grid-selection-cell"
                    style={{
                      ...stickySelection,
                      backgroundColor: "var(--color-surface-container, Canvas)",
                    }}
                  >
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm"
                      ref={(element) => {
                        if (element) element.indeterminate = someChecked;
                      }}
                      aria-label="Select all rows on this page"
                      checked={allChecked}
                      disabled={!pageRows.length}
                      onChange={(event) =>
                        dispatch({
                          type: "select",
                          rowIds: pageRows.map((row) => row.id),
                          selected: event.currentTarget.checked,
                        })
                      }
                    />
                  </th>
                )}
                {currentColumns.map((column) => {
                  const spec = specs.get(column.id)!;
                  const position = query.sorting.findIndex(
                    (rule) => rule.columnId === column.id,
                  );
                  const direction = query.sorting[position]?.direction;
                  const sortable = sortDirections(spec).length > 0;
                  const title = spec.renderHeader?.(spec) ?? spec.label;
                  const pinStyle = pinColumns
                    ? pinnedCell(column, selectable, actionWidth)
                    : {};
                  return (
                    <th
                      key={column.id}
                      scope="col"
                      data-column-id={column.id}
                      aria-sort={
                        position === 0
                          ? direction === "asc"
                            ? "ascending"
                            : "descending"
                          : undefined
                      }
                      style={{
                        ...pinStyle,
                        backgroundColor: pinStyle.position
                          ? "var(--color-surface-container, Canvas)"
                          : undefined,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        textAlign: spec.align,
                      }}
                    >
                      {sortable ? (
                        <>
                          {spec.renderHeader && title}
                          <button
                            type="button"
                            className="table-sort"
                            aria-label={
                              direction
                                ? `Sort ${spec.label}, ${direction === "asc" ? "ascending" : "descending"}, priority ${position + 1}`
                                : `Sort ${spec.label}`
                            }
                            onClick={(event) =>
                              dispatch({
                                type: "sort",
                                columnId: column.id,
                                multi: multiSort || event.shiftKey,
                              })
                            }
                          >
                            {spec.renderHeader ? "Sort" : title}
                            {direction && (
                              <span
                                className="table-sort-icon"
                                aria-hidden="true"
                              >
                                {direction === "asc" ? "↑" : "↓"}
                                {query.sorting.length > 1 && position + 1}
                              </span>
                            )}
                          </button>
                        </>
                      ) : (
                        title
                      )}
                    </th>
                  );
                })}
                {hasActions && (
                  <th
                    scope="col"
                    data-column-id="$action"
                    className="data-grid-actions-cell"
                  >
                    Actions
                  </th>
                )}
                {!structuralColumns && <th scope="col">No visible columns</th>}
              </tr>
            </thead>
            <tbody>
              {!pageRows.length || !structuralColumns ? (
                <tr>
                  <td colSpan={colSpan} className="table-empty">
                    {isLoading
                      ? "Loading…"
                      : errorMessage
                        ? "Rows unavailable"
                        : !structuralColumns
                          ? "Use Columns to show a column"
                          : query.keyword || query.filters.length
                            ? "No matching rows"
                            : "No rows"}
                  </td>
                </tr>
              ) : (
                renderRows()
              )}
            </tbody>
            {summary && (
              <tfoot>
                <tr>
                  <td colSpan={colSpan}>
                    {summary(
                      summaryRows,
                      currentColumns.map(({ id }) => byId.get(id)!),
                    )}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
      {pagination && (
        <div className="data-grid-pagination">
          {showTotal && (
            <div className={paginationInfoClass} aria-live="polite">
              <span className={paginationInfoTextClass}>
                {typeof showTotal === "function"
                  ? showTotal(displayedRowCount, range)
                  : `${range[0]}–${range[1]}/${displayedRowCount ?? "?"}`}
              </span>
            </div>
          )}
          <Pagination
            size="sm"
            aria-label="Data grid pagination"
            current={pagerQuery.pageIndex + 1}
            pageSize={pagerQuery.pageSize}
            pageSizeOptions={pageSizes}
            total={displayedRowCount}
            hasNextPage={
              retainedPage ? retainedPage.hasNextPage : page.hasNextPage
            }
            navigationDisabled={isLoading && !changingPage}
            showSizeChanger
            showQuickJumper
            onChange={(current, pageSize) =>
              dispatch(
                pageSize === query.pageSize
                  ? { type: "page", pageIndex: current - 1 }
                  : { type: "pageSize", pageSize },
              )
            }
          />
        </div>
      )}
    </div>
  );
}
