import React from "react";
import { describe, expect, test } from "bun:test";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { DmProTable } from "./DmProTable";

const columns = [{ title: "Name", dataIndex: "name", key: "name" }];

describe("DmProTable", () => {
  test("renders title bar, toolbar, and inner table rows", () => {
    render(
      <DmProTable
        headerTitle="Audit"
        toolBarRender={() => <button>Export</button>}
        columns={columns}
        rowData={[{ name: "Alpha" }]}
        columnSettingVisible
      />,
    );

    expect(screen.getByText("Audit")).toBeTruthy();
    expect(screen.getByText("Export")).toBeTruthy();
    expect(screen.getByText("Alpha")).toBeTruthy();
  });

  test("can hide title bar", () => {
    render(
      <DmProTable
        showTitleBar={false}
        headerTitle="Hidden"
        columns={columns}
        rowData={[]}
      />,
    );

    expect(screen.queryByText("Hidden")).toBeNull();
  });

  test("legacy Columns button changes visible columns and sort changes are reported", () => {
    const sorts: unknown[] = [];
    const visible: unknown[] = [];
    render(
      <DmProTable
        headerTitle="Audit"
        columns={[
          ...columns,
          {
            title: "Units",
            dataIndex: "units",
            sorter: (a, b) => a.units - b.units,
          },
        ]}
        rowData={[
          { name: "Alpha", units: 10 },
          { name: "Beta", units: 2 },
        ]}
        onSortChanged={(next) => sorts.push(next)}
        onColumnsChange={(next) =>
          visible.push(next.map(({ key, dataIndex }) => key ?? dataIndex))
        }
        columnSettingVisible
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sort Units" }));
    expect(sorts).toEqual([[{ columnKey: "units", order: "ascend" }]]);
    fireEvent.click(screen.getByRole("button", { name: "Columns" }));
    const settings = within(
      screen.getByRole("dialog", { name: "Column settings" }),
    );
    fireEvent.click(settings.getByRole("checkbox", { name: "Name" }));
    expect(screen.queryByRole("columnheader", { name: "Name" })).toBeNull();
    expect(visible).toEqual([["units"]]);
  });
});
