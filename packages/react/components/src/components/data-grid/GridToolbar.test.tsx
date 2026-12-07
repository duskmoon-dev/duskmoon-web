import React from "react";
import { expect, test } from "bun:test";
import { act, fireEvent, render } from "@testing-library/react";
import { GridToolbar, type DataGridToolbarAction } from "./GridToolbar";

test("moves secondary actions into More as the grid narrows and restores focus when they fit", () => {
  const browser = document.defaultView!;
  const originalObserver = browser.ResizeObserver;
  let resized: () => void = () => {};
  browser.ResizeObserver = class implements ResizeObserver {
    constructor(callback: ResizeObserverCallback) {
      resized = () => callback([], this);
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  try {
    const invoked: string[] = [];
    const actions: DataGridToolbarAction[] = ["Edit", "Delete", "Add"].map(
      (name) => ({
        name,
        label: name,
        description: `${name} an order`,
        icon: <svg />,
        primary: name === "Add",
        danger: name === "Delete",
        disabled: name === "Delete",
        onClick: () => invoked.push(name),
      }),
    );
    const { container } = render(
      <GridToolbar
        title={<strong>Orders</strong>}
        query={null}
        settings={null}
        actions={actions}
      />,
    );
    const bar = container.querySelector<HTMLElement>(".data-grid-toolbar")!;
    const edit = bar.querySelector<HTMLButtonElement>(
      '[data-grid-toolbar-action="Edit"]',
    )!;
    const add = bar.querySelector<HTMLButtonElement>(
      '[data-grid-toolbar-action="Add"]',
    )!;
    const more = bar.querySelector<HTMLButtonElement>(
      '[aria-label="More actions"]',
    )!;
    const editItem = bar.querySelector<HTMLButtonElement>(
      '[data-grid-overflow-item="Edit"]',
    )!;
    const deleteItem = bar.querySelector<HTMLButtonElement>(
      '[data-grid-overflow-item="Delete"]',
    )!;
    let width = 200;
    Object.defineProperty(bar, "clientWidth", { get: () => width });
    for (const button of bar.querySelectorAll<HTMLButtonElement>("button"))
      button.style.width = "24px";
    act(resized);
    expect(more.hidden).toBe(true);
    expect(edit.hidden).toBe(false);
    edit.focus();
    width = 48;
    act(resized);
    expect(more.hidden).toBe(false);
    expect(add.hidden).toBe(false);
    expect(edit.hidden).toBe(true);
    expect(document.activeElement).toBe(more);
    expect(editItem.hidden).toBe(false);
    expect(
      deleteItem.classList.contains("data-grid-actions-menu-item-danger"),
    ).toBe(true);
    fireEvent.click(deleteItem);
    expect(invoked).toEqual([]);
    fireEvent.click(editItem);
    expect(invoked).toEqual(["Edit"]);
    editItem.focus();
    width = 200;
    act(resized);
    expect(more.hidden).toBe(true);
    expect(editItem.hidden).toBe(true);
    expect(document.activeElement).toBe(edit);
    expect(
      document.getElementById(edit.getAttribute("aria-describedby")!)
        ?.textContent,
    ).toContain("Edit an order");
  } finally {
    browser.ResizeObserver = originalObserver;
  }
});
