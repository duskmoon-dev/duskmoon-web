import { createElement } from "react";
import {
  createViewSnapshot,
  normalizeView,
} from "@duskmoon-dev/data-grid-core";
import { createDuskmoonDataGrid } from "duskmoon_phoenix/react-data-grid";

const orderAmount = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function actionIcon(path) {
  return createElement(
    "svg",
    {
      width: 16,
      height: 16,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.75,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    },
    createElement("path", { d: path }),
  );
}

const orderHook = createDuskmoonDataGrid({
  actionIcons: {
    add: actionIcon("M12 5v14M5 12h14"),
    open: actionIcon(
      "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z",
    ),
    edit: actionIcon("m16 4 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15l-1 5Z"),
    delete: actionIcon("M4 7h16m-14 0 1 14h10l1-14M9 7V4h6v3m-5 4v6m4-6v6"),
  },
  stateRenderers: {
    "add-order": (send) =>
      createElement(
        "button",
        {
          type: "button",
          className: "btn btn-sm btn-primary",
          onClick: () => send("add"),
        },
        "Add Order",
      ),
    "order-error": () =>
      createElement(
        "details",
        null,
        createElement(
          "summary",
          { className: "btn btn-sm btn-outlined" },
          "Show error details",
        ),
        createElement(
          "p",
          { className: "mt-3" },
          "The order service timed out while fetching this page.",
        ),
      ),
  },
  renderers: {
    "order-reference": (value) =>
      createElement(
        "span",
        { className: "font-medium tabular-nums" },
        `#${String(value).padStart(4, "0")}`,
      ),
    "order-amount": (value) =>
      createElement(
        "span",
        { className: "tabular-nums" },
        orderAmount.format(value),
      ),
    "order-payment": (paid) =>
      createElement(
        "span",
        {
          className: paid
            ? "badge badge-sm badge-soft badge-success"
            : "badge badge-sm badge-soft badge-neutral",
        },
        paid ? "Paid" : "Unpaid",
      ),
  },
});

const narrowWidths = new Map([
  ["order", 60],
  ["customer", 96],
  ["payment", 68],
]);

export const DuskmoonOrderGrid = {
  ...orderHook,
  mounted() {
    orderHook.mounted.call(this);
    if (this.el.id !== "orders-ledger") return;
    const media =
      this.el.ownerDocument.defaultView.matchMedia("(max-width: 40rem)");
    const desktopWidths = new Map(
      this.grid.columns.map((column) => [column.id, column.width]),
    );
    this.resizeLedger = (reset = false) => {
      const view =
        (!reset && this.api?.readView().view) ||
        normalizeView(this.grid.defaultView, this.grid.columns);
      const columns = view.columns.map((column) => {
        const narrow = narrowWidths.get(column.id);
        if (!narrow) return column;
        const desktop = desktopWidths.get(column.id);
        const from = media.matches ? desktop : narrow;
        const to = media.matches ? narrow : desktop;
        return column.width === from ? { ...column, width: to } : column;
      });
      if (columns.every((column, i) => column === view.columns[i])) return;
      this.savedView = createViewSnapshot(this.el.id, this.grid.schemaVersion, {
        ...view,
        columns,
      });
      this.renderGrid();
    };
    const update = () => this.resizeLedger();
    this.stopLedgerResize = () => media.removeEventListener("change", update);
    media.addEventListener("change", update);
    update();
  },
  sendGrid(type, value) {
    orderHook.sendGrid.call(this, type, value);
    if (type === "reset" && ["all", "view"].includes(value.scope))
      this.resizeLedger?.(true);
  },
  destroyed() {
    this.stopLedgerResize?.();
    orderHook.destroyed.call(this);
  },
};
