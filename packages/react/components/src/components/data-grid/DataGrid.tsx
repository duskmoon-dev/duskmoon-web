import { attachDataGridStickyHeader } from "@duskmoon-dev/core/data-grid/sticky-header";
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
import { paginationInfoClass } from "../../classes/pagination";
import { Button } from "../button";
import { Pagination } from "../pagination";
import type { DataGridProps } from "./DataGrid.types";
import { AdvancedSearch } from "./AdvancedSearch";
import { GridSettings } from "./GridSettings";
import { GridToolbar } from "./GridToolbar";
import { GridIconButton } from "./GridIconButton";
import { GridSkeletonRows, GridStatus } from "./GridStatus";
import { QueryDetails } from "./QueryDetails";
import { defaultRowActions, RowActionButton } from "./RowActionButton";
import { useDataGridModel } from "./useDataGridModel";
import { useVirtualRows } from "./useVirtualRows";
import { useGridPinShadows } from "./useGridPinShadows";

const emptyRows: readonly never[] = [];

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

function pinOffset<T>(
  column: Column<T>,
  selectionWidth: number,
  actionWidth: number,
): CSSProperties {
  const side = column.getIsPinned();
  if (side === "left")
    return { left: column.getStart("left") + selectionWidth };
  if (side === "right")
    return { right: column.getAfter("right") + actionWidth };
  return {};
}

// Clip cell content without clipping the shadow painted outside a pinned cell.
function clipAtPinEdge(content: ReactNode, edge: boolean) {
  return edge ? (
    <div style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
      {content}
    </div>
  ) : (
    content
  );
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
  onRefresh,
  emptyMessage,
  emptyContent,
  errorContent,
  selectable = false,
  pagination = true,
  pageSizes,
  showTotal,
  virtual,
  search,
  toolbar,
  toolbarTitle,
  toolbarActions,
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
  const deliveredRows = guarded
    ? (accepted?.rows ?? emptyRows)
    : (propsRows ?? emptyRows);
  const total = guarded ? accepted?.rowCount : rowCount;
  const nextPage = guarded ? accepted?.hasNextPage : hasNextPage;
  const filterFacets = guarded ? accepted?.facets : facets;
  const isLoading = guarded ? (accepted?.loading ?? !accepted) : loading;
  const errorMessage = guarded ? accepted?.error : error;

  // A request may clear the previous rows and totals before its result arrives.
  const lastPage = useRef<{
    gridId: string;
    mode: typeof mode;
    schemaVersion: number;
    instanceId?: string;
    query: QueryState;
    rows: readonly T[];
    rowCount?: number;
    pageLength: number;
    hasNextPage: boolean;
    bodyHeight: string;
  }>(undefined);
  const instanceId = request?.instanceId;
  const previousPage = lastPage.current;
  const confirmedPage =
    (isLoading || errorMessage) &&
    previousPage?.gridId === gridId &&
    previousPage.mode === mode &&
    previousPage.schemaVersion === schemaVersion &&
    previousPage.instanceId === instanceId
      ? previousPage
      : undefined;
  const retainedPage = mode === "server" ? confirmedPage : undefined;
  // Client rows can be repaged locally. A server page belongs to its exact query.
  const rows =
    isLoading &&
    !deliveredRows.length &&
    confirmedPage &&
    (mode === "client" || queryKey(confirmedPage.query) === queryIdentity)
      ? confirmedPage.rows
      : deliveredRows;
  const initialLoading = Boolean(
    isLoading && !errorMessage && !rows.length && !confirmedPage,
  );
  const refreshing = Boolean(isLoading && !errorMessage && !initialLoading);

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
  const compact = view.density === "compact";
  const selectionWidth = selectable ? (compact ? 40 : 48) : 0;
  const actionWidth = !hasActions
    ? 0
    : compact
      ? Math.max(64, 24 + rowActions.length * 24)
      : Math.max(112, 32 + rowActions.length * 36);
  const structuralColumns =
    currentColumns.length + Number(selectable) + Number(hasActions);
  const colSpan = Math.max(1, structuralColumns);
  const structuralWidth = selectionWidth + actionWidth;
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
  const leftEdge =
    currentColumns.findLast((column) => column.getIsPinned() === "left")?.id ??
    "$selection";
  const rightEdge =
    currentColumns.find((column) => column.getIsPinned() === "right")?.id ??
    "$action";
  useGridPinShadows(viewport, pinColumns && pinnedWidth > 0);
  React.useLayoutEffect(() => {
    const grid = viewport.current?.closest<HTMLElement>("[data-grid-id]");
    if (grid && typeof ResizeObserver !== "undefined")
      return attachDataGridStickyHeader(grid);
  }, [viewport]);

  function pinAttributes(
    id: string,
    side: false | "left" | "right",
    baseClass?: string,
  ) {
    const pinned = pinColumns && side;
    return {
      className: cn(baseClass, pinned && `table-pin-${pinned}`),
      "data-pin-edge":
        pinned && id === (side === "left" ? leftEdge : rightEdge)
          ? ""
          : undefined,
    };
  }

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
  React.useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () => {
      setViewportWidth(element.clientWidth);
      if (!isLoading && !errorMessage) {
        lastPage.current = {
          gridId,
          mode,
          schemaVersion,
          instanceId,
          query,
          rows,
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
    rows,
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
    if (isLoading) return;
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
            {...pinAttributes("$selection", "left", "data-grid-selection-cell")}
            style={fixedCell}
          >
            {cellContent(
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                aria-label={`Select row ${row.id}`}
                checked={selected}
                disabled={isLoading}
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
          const pin = pinAttributes(column.id, column.getIsPinned());
          const edge = pin["data-pin-edge"] !== undefined;
          return (
            <td
              key={column.id}
              data-column-id={column.id}
              {...pin}
              style={{
                ...fixedCell,
                ...(pinColumns &&
                  pinOffset(column, selectionWidth, actionWidth)),
                textAlign: spec.align,
                whiteSpace: spec.wrap && !virtualOptions ? "normal" : "nowrap",
                overflow: edge ? "visible" : "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {clipAtPinEdge(
                cellContent(
                  spec.renderCell
                    ? spec.renderCell(value, row.original, index, (name) =>
                        activate(row, name),
                      )
                    : defaultCell(value),
                ),
                edge && !virtualOptions,
              )}
            </td>
          );
        })}
        {hasActions && (
          <td
            data-column-id="$action"
            {...pinAttributes("$action", "right", "data-grid-actions-cell")}
            style={fixedCell}
          >
            {cellContent(
              <div className="data-grid-row-actions">
                {rowActions.map((action) => (
                  <RowActionButton
                    key={action.name}
                    action={action}
                    disabled={isLoading}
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

  const showSkeletons = Boolean(isLoading && !errorMessage && !pageRows.length);
  const showState = Boolean(
    errorMessage ||
    (!showSkeletons && (!pageRows.length || !structuralColumns)),
  );
  const stateMessage = !structuralColumns
    ? "Use Columns to show a column"
    : (emptyMessage ??
      (query.keyword || query.filters.length ? "No matching rows" : "No rows"));
  const skeletonCount = virtualOptions
    ? Math.min(
        query.pageSize,
        Math.ceil(virtualOptions.height / layout.rowHeight),
      )
    : query.pageSize;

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
      data-refreshing={refreshing ? "" : undefined}
      data-pinned-actions={hasActions && pinColumns ? "" : undefined}
      style={
        {
          "--dm-table-font-size": `${view.fontSize / 16}rem`,
          ...style,
        } as CSSProperties
      }
    >
      <GridToolbar
        title={toolbarTitle}
        query={
          <>
            <QueryDetails
              columns={columns}
              query={query}
              facets={filterFacets}
              visibleColumnIds={visibleColumnIds}
              canReset={queryIdentity !== queryKey(defaults.query)}
              onChange={dispatch}
            />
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
          </>
        }
        settings={
          <GridSettings
            columns={columns}
            view={view}
            onChange={dispatch}
            multiSort={multiSort}
            onMultiSortChange={setMultiSort}
          />
        }
        extra={toolbar}
        actions={toolbarActions}
        disabled={Boolean(isLoading)}
      />
      {isLoading && (
        <span className="sr-only" role="status">
          Loading rows
        </span>
      )}
      {refreshing && (
        <div
          className="progress progress-indeterminate data-grid-refresh-progress"
          role="progressbar"
          aria-label="Refreshing rows"
        >
          <div className="progress-bar" />
        </div>
      )}
      <div
        className="data-grid-viewport"
        ref={layout.viewport}
        tabIndex={0}
        role="region"
        aria-label="Table viewport"
        aria-busy={isLoading || undefined}
        style={{
          blockSize: showState ? "auto" : virtualOptions?.height,
          minHeight:
            refreshing && retainedPage && !virtualOptions
              ? retainedPage.bodyHeight
              : undefined,
        }}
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
          aria-busy={isLoading || undefined}
          aria-rowcount={
            initialLoading || displayedRowCount === undefined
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
          <thead ref={layout.header}>
            <tr>
              {selectable && (
                <th
                  scope="col"
                  data-column-id="$selection"
                  {...pinAttributes(
                    "$selection",
                    "left",
                    "data-grid-selection-cell",
                  )}
                >
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm"
                    ref={(element) => {
                      if (element) element.indeterminate = someChecked;
                    }}
                    aria-label="Select all rows on this page"
                    checked={allChecked}
                    disabled={
                      isLoading || Boolean(errorMessage) || !pageRows.length
                    }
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
                const pin = pinAttributes(column.id, column.getIsPinned());
                const edge = pin["data-pin-edge"] !== undefined;
                return (
                  <th
                    key={column.id}
                    scope="col"
                    data-column-id={column.id}
                    {...pin}
                    aria-sort={
                      position === 0
                        ? direction === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                    style={{
                      ...(pinColumns &&
                        pinOffset(column, selectionWidth, actionWidth)),
                      overflow: edge ? "visible" : "hidden",
                      textOverflow: "ellipsis",
                      textAlign: spec.align,
                    }}
                  >
                    {clipAtPinEdge(
                      sortable ? (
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
                      ),
                      edge,
                    )}
                  </th>
                );
              })}
              {hasActions && (
                <th
                  scope="col"
                  data-column-id="$action"
                  {...pinAttributes(
                    "$action",
                    "right",
                    "data-grid-actions-cell",
                  )}
                >
                  Actions
                </th>
              )}
              {!structuralColumns && <th scope="col">No visible columns</th>}
            </tr>
          </thead>
          <tbody>
            {showSkeletons ? (
              <GridSkeletonRows
                count={skeletonCount}
                columns={colSpan}
                selectable={selectable}
                actions={hasActions}
              />
            ) : (
              !showState && renderRows()
            )}
          </tbody>
          {summary && !isLoading && !errorMessage && (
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
      {showState && (
        <GridStatus
          error={Boolean(errorMessage)}
          message={errorMessage || stateMessage}
        >
          {errorMessage ? (
            <>
              {errorContent}
              {onRetry && (
                <Button type="button" size="sm" onClick={onRetry}>
                  Retry
                </Button>
              )}
            </>
          ) : (
            structuralColumns > 0 && emptyContent
          )}
        </GridStatus>
      )}
      {pagination && (
        <footer className="data-grid-pagination">
          {!initialLoading && (showTotal || selectable) && (
            <div className="data-grid-pagination-summary" aria-live="polite">
              {showTotal && (
                <span
                  data-grid-page-range
                  className={paginationInfoClass}
                  style={{ display: "inline" }}
                >
                  {typeof showTotal === "function"
                    ? showTotal(displayedRowCount, range)
                    : `${range[0]}–${range[1]}/${displayedRowCount ?? "?"}`}
                </span>
              )}
              {showTotal && selectable && <span aria-hidden="true"> · </span>}
              {selectable && (
                <span data-grid-selected-count>
                  {selectedIds.size} selected
                </span>
              )}
            </div>
          )}
          <Pagination
            size="sm"
            className="pagination-outlined"
            aria-label="Data grid pagination"
            current={initialLoading ? 1 : pagerQuery.pageIndex + 1}
            pageSize={pagerQuery.pageSize}
            pageSizeOptions={initialLoading ? [pagerQuery.pageSize] : pageSizes}
            total={initialLoading ? undefined : displayedRowCount}
            hasNextPage={
              initialLoading
                ? undefined
                : retainedPage
                  ? retainedPage.hasNextPage
                  : page.hasNextPage
            }
            disabled={initialLoading}
            showNavigationButtons={!initialLoading}
            showSizeChanger
            showQuickJumper={!initialLoading}
            onChange={(current, pageSize) =>
              dispatch(
                pageSize === query.pageSize
                  ? { type: "page", pageIndex: current - 1 }
                  : { type: "pageSize", pageSize },
              )
            }
          >
            {!initialLoading && (onRefresh || refreshing) && (
              <GridIconButton
                className="pagination-item"
                label="Refresh rows"
                description="Reload the current rows and keep your page and selection."
                data-grid-refresh
                disabled={!onRefresh}
                aria-disabled={refreshing || !onRefresh}
                onClick={() => {
                  if (!refreshing) onRefresh?.();
                }}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="14"
                  height="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 7v5h-5M4 17v-5h5M6.1 7a7 7 0 0 1 11.5-2l2.4 2M4 17l2.4 2A7 7 0 0 0 17.9 17" />
                </svg>
              </GridIconButton>
            )}
          </Pagination>
        </footer>
      )}
    </div>
  );
}
