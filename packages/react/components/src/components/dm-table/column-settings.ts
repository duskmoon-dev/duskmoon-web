import type { ColumnSpec, ViewState } from "@duskmoon-dev/data-grid-core";
import type { DmTableColumnType, DmTableColumnsType } from "./DmTable.types";

function columnId(dataIndex: unknown, key: unknown, fallback: string) {
  return `column:${String(key ?? dataIndex ?? fallback)}`;
}

export function tableColumnSpecs<T>(
  columns: DmTableColumnsType<T>,
  parent = "",
): ColumnSpec[] {
  return columns.flatMap<ColumnSpec>((column, index) => {
    const id = columnId(column.dataIndex, column.key, `${parent}/${index}`);
    if (column.children?.length) return tableColumnSpecs(column.children, id);
    return [
      {
        id,
        field: String(column.dataIndex ?? id),
        label:
          typeof column.title === "string"
            ? column.title
            : String(column.key ?? column.dataIndex ?? index + 1),
        valueType: "text",
        width:
          typeof column.width === "number" && column.width > 0
            ? column.width
            : undefined,
        minWidth: 40,
        pin: column.fixed === true ? "left" : column.fixed || null,
        movable: parent === "",
        // Preserve grouped headers as contiguous ranges.
        pinOptions:
          parent === ""
            ? undefined
            : [column.fixed === true ? "left" : column.fixed || null],
      } satisfies ColumnSpec,
    ];
  });
}

export function applyTableColumnView<T>(
  columns: DmTableColumnsType<T>,
  view: ViewState,
  defaults: ViewState,
  parent = "",
): DmTableColumnsType<T> {
  const ordered = new Map(
    view.columns.map((column, index) => [column.id, { column, index }]),
  );
  const initial = new Map(
    defaults.columns.map((column) => [column.id, column]),
  );
  return columns
    .flatMap<{ column: DmTableColumnType<T>; index: number }>(
      (column, index) => {
        const id = columnId(column.dataIndex, column.key, `${parent}/${index}`);
        if (column.children?.length) {
          const children = applyTableColumnView(
            column.children,
            view,
            defaults,
            id,
          );
          return children.length
            ? [{ column: { ...column, children }, index }]
            : [];
        }
        const state = ordered.get(id);
        const baseline = initial.get(id);
        if (!state || !baseline || state.column.hidden) return [];
        const { width, pin } = state.column;
        return [
          {
            index: state.index,
            column: {
              ...column,
              width: width === baseline.width ? column.width : width,
              fixed: pin === baseline.pin ? column.fixed : (pin ?? false),
            },
          },
        ];
      },
    )
    .sort((left, right) => left.index - right.index)
    .map(({ column }) => column);
}
