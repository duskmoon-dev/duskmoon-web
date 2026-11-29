import React from "react";
import {
  dmProTableHeaderClass,
  dmProTableTitleClass,
  dmProTableToolbarClass,
  getDmProTableClasses,
} from "../../classes/dm-pro-table";
import { DmTable } from "../dm-table";
import { DmToolbar } from "../dm-toolbar";
import type { TableRecord } from "../table/Table.types";
import type { DmProTableProps } from "./DmProTable.types";

function renderToolbar(toolBarRender: DmProTableProps["toolBarRender"]) {
  if (typeof toolBarRender === "function") return toolBarRender();
  return toolBarRender;
}

export function DmProTable<T extends TableRecord = TableRecord>({
  headerTitle,
  toolBarRender,
  toolbarItems,
  showTitleBar = true,
  columnSettingVisible,
  className,
  rowData,
  onSortChanged,
  onChange,
  ...props
}: DmProTableProps<T>) {
  return (
    <div className={getDmProTableClasses({ className })}>
      {showTitleBar ? (
        <div className={dmProTableHeaderClass}>
          <div className={dmProTableTitleClass}>{headerTitle}</div>
          <div className={dmProTableToolbarClass}>
            {toolbarItems?.length ? (
              <DmToolbar items={toolbarItems} />
            ) : (
              renderToolbar(toolBarRender)
            )}
          </div>
        </div>
      ) : null}
      <DmTable
        {...props}
        columnSettingVisible={columnSettingVisible ?? !showTitleBar}
        onChange={(pagination, filters, sorter, extra) => {
          onChange?.(pagination, filters, sorter, extra);
          if (extra.action === "sort") {
            onSortChanged?.(
              sorter.order
                ? [{ columnKey: sorter.columnKey, order: sorter.order }]
                : [],
            );
          }
        }}
        dataSource={rowData}
      />
    </div>
  );
}

DmProTable.displayName = "DmProTable";
