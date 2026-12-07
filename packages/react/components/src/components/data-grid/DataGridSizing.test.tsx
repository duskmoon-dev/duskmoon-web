import React, { createRef } from "react";
import { expect, test } from "bun:test";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { DataGrid, type DataGridColumn, type DataGridHandle } from "./index";

type Record = { id: string };

test("stretches undeclared center widths while preserving caps, fixed tracks and stored widths", () => {
  const browser = document.defaultView!;
  const originalObserver = browser.ResizeObserver;
  const originalWidth = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "clientWidth",
  );
  const nativeWidth =
    originalWidth ??
    Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
  const callbacks = new Set<() => void>();
  let viewportWidth = 1080;
  const resize = (next: number) =>
    act(() => {
      viewportWidth = next;
      callbacks.forEach((callback) => callback());
    });
  browser.ResizeObserver = class implements ResizeObserver {
    constructor(private callback: ResizeObserverCallback) {}
    private measure = () => this.callback([], this);
    observe() {
      callbacks.add(this.measure);
    }
    unobserve() {
      this.disconnect();
    }
    disconnect() {
      callbacks.delete(this.measure);
    }
  };
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get(this: HTMLElement) {
      return this.classList.contains("data-grid-viewport")
        ? viewportWidth
        : (nativeWidth?.get?.call(this) ?? 0);
    },
  });

  try {
    const columns: DataGridColumn<Record>[] = [
      {
        id: "name",
        field: "name",
        label: "Name",
        valueType: "text",
        pin: "left",
        width: 120,
      },
      {
        id: "cost",
        field: "cost",
        label: "Cost",
        valueType: "number",
        maxWidth: 200,
      },
      {
        id: "customer",
        field: "customer",
        label: "Customer",
        valueType: "text",
      },
      {
        id: "status",
        field: "status",
        label: "Status",
        valueType: "text",
        width: 100,
      },
      {
        id: "date",
        field: "date",
        label: "Date",
        valueType: "date",
        pin: "right",
        width: 100,
      },
    ];
    const handle = createRef<DataGridHandle>();
    const changes: string[] = [];
    const { container, unmount } = render(
      <DataGrid
        gridId="sizing"
        columns={columns}
        rows={[{ id: "1" }]}
        getRowId={(row) => row.id}
        selectable
        onRowAction={() => {}}
        onViewChange={(view) => changes.push(JSON.stringify(view))}
        ref={handle}
      />,
    );
    const table = screen.getByRole("table");
    const widths = () =>
      Array.from(table.querySelectorAll("col"), (column) => column.style.width);
    expect(table.style.width).toBe("1080px");
    expect(widths()).toEqual([
      "48px",
      "120px",
      "200px",
      "400px",
      "100px",
      "100px",
      "112px",
    ]);
    expect(
      container.querySelector<HTMLTableCellElement>('td[data-column-id="name"]')
        ?.style.left,
    ).toBe("48px");
    expect(
      container.querySelector<HTMLTableCellElement>('td[data-column-id="date"]')
        ?.style.right,
    ).toBe("112px");
    expect(
      [...table.querySelectorAll<HTMLElement>("thead [data-pin-edge]")].map(
        (cell) => cell.dataset.columnId,
      ),
    ).toEqual(["name", "date"]);
    expect(
      table
        .querySelector("tbody .table-pin-left[data-pin-edge]")
        ?.getAttribute("data-column-id"),
    ).toBe("name");
    expect(
      table
        .querySelector("tbody .table-pin-right[data-pin-edge]")
        ?.getAttribute("data-column-id"),
    ).toBe("date");
    expect(
      handle.current!.readView().view.columns.map(({ width }) => width),
    ).toEqual([120, 160, 160, 100, 100]);

    resize(600);
    expect(table.style.width).toBe("800px");
    expect(widths()).toEqual([
      "48px",
      "120px",
      "160px",
      "160px",
      "100px",
      "100px",
      "112px",
    ]);
    resize(1080);
    expect(table.style.width).toBe("1080px");
    expect(changes).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Grid settings" }));
    fireEvent.change(
      within(screen.getByRole("dialog", { name: "Grid settings" })).getByRole(
        "spinbutton",
        { name: "Width of Customer" },
      ),
      {
        target: { value: "220" },
      },
    );
    expect(table.style.width).toBe("900px");
    expect(widths()).toEqual([
      "48px",
      "120px",
      "200px",
      "220px",
      "100px",
      "100px",
      "112px",
    ]);
    expect(
      handle.current!.readView().view.columns.map(({ width }) => width),
    ).toEqual([120, 160, 220, 100, 100]);
    expect(changes).toHaveLength(1);
    resize(320);
    expect(table.querySelector("[data-pin-edge]")).toBeNull();
    unmount();
    expect(callbacks.size).toBe(0);
  } finally {
    browser.ResizeObserver = originalObserver;
    if (originalWidth)
      Object.defineProperty(
        HTMLElement.prototype,
        "clientWidth",
        originalWidth,
      );
    else Reflect.deleteProperty(HTMLElement.prototype, "clientWidth");
  }
});
