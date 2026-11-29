import { createElement } from "react";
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

export const DuskmoonOrderGrid = createDuskmoonDataGrid({
  actionIcons: {
    edit: actionIcon("m16 4 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15l-1 5Z"),
    delete: actionIcon("M4 7h16m-14 0 1 14h10l1-14M9 7V4h6v3m-5 4v6m4-6v6"),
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
