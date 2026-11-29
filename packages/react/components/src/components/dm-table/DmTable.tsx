import React, { useEffect, useMemo, useState } from "react";
import {
  createGridDefaults,
  createViewSnapshot,
  normalizeText,
  normalizeView,
  readViewSnapshot,
  reduceGridState,
  type ViewState,
} from "@duskmoon-dev/data-grid-core";
import {
  dmTableCardClass,
  dmTableColumnSettingClass,
  dmTableExtraClass,
  dmTableHeaderClass,
  dmTableIndicatorsClass,
  dmTablePaginationClass,
  dmTableSearchClass,
  dmTableTableExtraClass,
  dmTableTitleClass,
  getDmTableClasses,
} from "../../classes/dm-table";
import {
  ColumnSettings,
  type ColumnSettingsAction,
} from "../data-grid/ColumnSettings";
import { applyTableColumnView, tableColumnSpecs } from "./column-settings";
import { Card } from "../card";
import { DmPagination } from "../dm-pagination";
import { DmSearch, type DmSearchItem } from "../dm-search";
import { Table } from "../table";
import type { TableRecord } from "../table/Table.types";
import type {
  DmTableColumnType,
  DmTableColumnsType,
  DmTableProps,
} from "./DmTable.types";

function mapAndFilter<T, R>(
  list: T[],
  mapper: (value: T, index: number) => R | false | null | undefined,
) {
  return list
    .map(mapper)
    .filter((item): item is R => item !== false && item != null);
}

export function filterDmTableColumn<T>(
  column: DmTableColumnType<T>,
): DmTableColumnType<T> | false | null {
  if (column.onlySearch || column.hideInTable) return false;
  if (Array.isArray(column.children)) {
    const children = mapAndFilter(column.children, filterDmTableColumn);
    return children.length > 0 ? { ...column, children } : null;
  }
  return column;
}

function filterSearchColumn<T>(
  column: DmTableColumnType<T>,
): DmTableColumnType<T> | false | null {
  if (Array.isArray(column.children)) {
    const children = mapAndFilter(column.children, filterSearchColumn);
    return children.length > 0 ? { ...column, children } : null;
  }
  return column.search ? column : false;
}

function flattenSearchColumns<T>(
  column: DmTableColumnType<T>,
): DmTableColumnType<T>[] {
  return Array.isArray(column.children)
    ? column.children.flatMap(flattenSearchColumns)
    : [column];
}

function searchItems<T>(columns: DmTableColumnsType<T>) {
  return mapAndFilter(columns, filterSearchColumn)
    .flatMap(flattenSearchColumns)
    .map((column) => ({
      key: String(column.key ?? column.dataIndex),
      title: column.title,
      dataIndex: String(column.dataIndex ?? column.key),
      search: column.search || {
        type: "input" as const,
        extraProps: {},
        formProps: {},
      },
    }));
}

function searchValue(record: unknown, field: string) {
  if (record != null && Object.hasOwn(Object(record), field)) {
    return (record as Record<string, unknown>)[field];
  }
  return field
    .split(/[.,]/)
    .reduce<unknown>(
      (value, part) =>
        value == null ? undefined : (value as Record<string, unknown>)[part],
      record,
    );
}

function matchesSearch(
  value: unknown,
  expected: unknown,
  type: DmSearchItem["search"]["type"],
) {
  if (expected === undefined || expected === null || expected === "")
    return true;
  if (type === "input") {
    return (
      value != null &&
      normalizeText(String(value)).includes(normalizeText(String(expected)))
    );
  }
  if (type === "input-number")
    return value != null && Number(value) === Number(expected);
  if (type === "dateRange" && Array.isArray(expected)) {
    return (
      value != null &&
      (!expected[0] || String(value) >= String(expected[0])) &&
      (!expected[1] || String(value) <= String(expected[1]))
    );
  }
  if (type === "custom") return true;
  return Array.isArray(expected)
    ? !expected.length || expected.includes(value)
    : value === expected;
}

export function DmTable<T extends TableRecord = TableRecord>({
  name,
  extra,
  indicators,
  pagination,
  columns: inputColumns,
  columnSettingVisible = true,
  onColumnsChange,
  columnState,
  searchProps,
  tableExtra,
  className,
  dataSource,
  rowSelection,
  ...props
}: DmTableProps<T>) {
  const tableColumns = useMemo(
    () => mapAndFilter(inputColumns, filterDmTableColumn),
    [inputColumns],
  );
  const specs = useMemo(() => tableColumnSpecs(tableColumns), [tableColumns]);
  const defaults = useMemo(() => createGridDefaults(specs), [specs]);
  const persistenceKey = columnState?.persistenceKey;
  const [savedView, setSavedView] = useState<ViewState>();
  useEffect(() => {
    setSavedView(undefined);
    if (!persistenceKey) return;
    try {
      const snapshot = globalThis.localStorage?.getItem(persistenceKey);
      if (snapshot)
        setSavedView(
          readViewSnapshot(JSON.parse(snapshot), persistenceKey, specs).view,
        );
    } catch {
      // The browser may restrict storage or a previously stored value may use another schema.
    }
  }, [persistenceKey]);
  const view = useMemo(
    () => normalizeView(savedView ?? defaults.view, specs),
    [savedView, defaults, specs],
  );
  const columns = useMemo(
    () =>
      savedView
        ? applyTableColumnView(tableColumns, view, defaults.view)
        : tableColumns,
    [savedView, tableColumns, view, defaults],
  );
  const items = useMemo(
    () =>
      searchProps?.items?.length
        ? searchProps.items
        : searchItems(inputColumns),
    [inputColumns, searchProps?.items],
  );
  const paginationObj = typeof pagination === "object" ? pagination : undefined;
  const { ref: _paginationRef, ...paginationProps } = paginationObj ?? {};
  const [filters, setFilters] = useState<Record<string, unknown>>();
  const localSearch = props.dataMode !== "server" && !searchProps?.onSearch;
  const rowFilter = useMemo(() => {
    if (!localSearch || !filters) return props.rowFilter;
    const allItems = searchProps?.fastFilterItem
      ? [searchProps.fastFilterItem, ...items]
      : items;
    return (record: T) =>
      (props.rowFilter?.(record) ?? true) &&
      allItems.every((item) =>
        matchesSearch(
          searchValue(record, item.dataIndex),
          filters[item.dataIndex],
          item.search.type,
        ),
      );
  }, [
    filters,
    items,
    localSearch,
    props.rowFilter,
    searchProps?.fastFilterItem,
  ]);
  const selectedTotal = rowSelection?.selectedRowKeys?.length ?? 0;

  function changeColumns(action: ColumnSettingsAction) {
    const state = { ...defaults, view };
    const next = reduceGridState(state, action, specs, defaults);
    if (next === state && action.type !== "reset") return;
    setSavedView(action.type === "reset" ? undefined : next.view);
    onColumnsChange?.(
      applyTableColumnView(tableColumns, next.view, defaults.view),
    );
    if (!persistenceKey) return;
    try {
      if (action.type === "reset") {
        globalThis.localStorage?.removeItem(persistenceKey);
      } else {
        const snapshot = createViewSnapshot(persistenceKey, 1, next.view);
        globalThis.localStorage?.setItem(
          persistenceKey,
          JSON.stringify(snapshot),
        );
      }
    } catch {
      // The in-memory view remains usable when storage is restricted.
    }
  }

  return (
    <div className={getDmTableClasses({ className })}>
      {items.length > 0 || searchProps?.fastFilterItem ? (
        <Card className={dmTableSearchClass} padding="md">
          <DmSearch
            {...searchProps}
            items={items}
            onSearch={
              localSearch
                ? (values) => {
                    setFilters(values);
                  }
                : searchProps?.onSearch
            }
            onReset={
              searchProps?.onReset &&
              ((values) => {
                if (localSearch) setFilters(values);
                searchProps.onReset?.(values);
              })
            }
          />
        </Card>
      ) : null}
      {indicators ? (
        <div className={dmTableIndicatorsClass}>{indicators}</div>
      ) : null}
      <Card className={dmTableCardClass} padding="md">
        {name || extra || columnSettingVisible ? (
          <div className={dmTableHeaderClass}>
            <div className={dmTableTitleClass}>{name}</div>
            <div className={dmTableExtraClass}>
              {extra}
              {columnSettingVisible ? (
                <ColumnSettings
                  className={dmTableColumnSettingClass}
                  columns={specs}
                  view={view}
                  onChange={changeColumns}
                />
              ) : null}
            </div>
          </div>
        ) : null}
        {tableExtra ? (
          <div className={dmTableTableExtraClass}>{tableExtra}</div>
        ) : null}
        <Table
          {...props}
          dataSource={dataSource}
          rowSelection={rowSelection}
          rowFilter={rowFilter}
          size={props.size ?? "small"}
          scroll={props.scroll ?? { x: 680 }}
          columns={columns}
          pagination={
            pagination
              ? {
                  current: paginationObj?.current,
                  defaultCurrent: paginationObj?.defaultCurrent,
                  pageSize: paginationObj?.pageSize,
                  defaultPageSize: paginationObj?.defaultPageSize,
                  total: paginationObj?.total,
                  disabled: paginationObj?.disabled,
                  onChange: paginationObj?.onChange,
                }
              : false
          }
          paginationRender={
            pagination
              ? (page) => (
                  <DmPagination
                    {...paginationProps}
                    {...page}
                    className={dmTablePaginationClass}
                    selectedTotal={selectedTotal}
                    showSizeChanger={paginationObj?.showSizeChanger ?? true}
                  />
                )
              : undefined
          }
        />
      </Card>
    </div>
  );
}

DmTable.displayName = "DmTable";
