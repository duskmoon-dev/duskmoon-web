import {
  createGridTableOptions,
  getGridPageInfo,
  type GridModelInput,
} from "@duskmoon-dev/data-grid-core";
import { useReactTable } from "@tanstack/react-table";
import { useMemo } from "react";

/** Derive the current display rows and visible columns for a custom React renderer. */
export function useDataGridModel<T>(input: GridModelInput<T>) {
  const options = useMemo(() => createGridTableOptions(input), [input]);
  const table = useReactTable(options);
  return {
    rows: table.getRowModel().rows,
    columns: [
      ...table.getLeftVisibleLeafColumns(),
      ...table.getCenterVisibleLeafColumns(),
      ...table.getRightVisibleLeafColumns(),
    ],
    page: getGridPageInfo(table, input),
  };
}
