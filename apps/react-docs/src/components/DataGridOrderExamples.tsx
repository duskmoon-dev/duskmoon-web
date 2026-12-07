import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { normalizeView } from "@duskmoon-dev/data-grid-core";
import { Button } from "@duskmoon-dev/components/button";
import {
  DataGrid,
  type DataGridColumn,
  type DataGridRowAction,
  type SelectionState,
  type ViewState,
} from "@duskmoon-dev/components/data-grid";
import { Modal } from "@duskmoon-dev/components/modal";
import { ledger, orders, type Order } from "../../../shared/data-grid/orders";

type Example =
  "orders" | "ledger" | "initial" | "refreshing" | "empty" | "error";
type Operation = { kind: "add" | "open" | "edit" | "delete"; rows: Order[] };
type OrderChanges = Partial<Pick<Order, "customer" | "amount" | "paid">>;

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const getOrderId = (row: Order) => String(row.id);
const formatRange = (
  total: number | undefined,
  [start, end]: [number, number],
) => `${start}–${end} of ${total ?? "?"}`;

function glyph(path: string) {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}
const icons = {
  open: glyph(
    "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z",
  ),
  edit: glyph("m16 4 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15l-1 5Z"),
  delete: glyph("M4 7h16m-14 0 1 14h10l1-14M9 7V4h6v3m-5 4v6m4-6v6"),
  add: glyph("M12 5v14M5 12h14"),
};
const actions: DataGridRowAction[] = [
  {
    name: "open",
    label: "Open",
    description: "View this order’s customer and payment details.",
    icon: icons.open,
  },
  {
    name: "edit",
    label: "Edit",
    description: "Change this order’s customer, amount, or payment.",
    icon: icons.edit,
  },
  {
    name: "delete",
    label: "Delete",
    description: "Remove this order from the list.",
    icon: icons.delete,
  },
];
const orderColumns: DataGridColumn<Order>[] = [
  {
    id: "order",
    field: "id",
    label: "Order",
    valueType: "number",
    pin: "left",
    width: 88,
    renderCell: (value) => `#${value}`,
  },
  {
    id: "customer",
    field: "customer",
    label: "Customer",
    valueType: "text",
    searchable: true,
    minWidth: 216,
    filter: { operators: ["contains", "eq"] },
  },
  {
    id: "amount",
    field: "amount",
    label: "Amount",
    valueType: "number",
    align: "right",
    sort: { compare: "number" },
    width: 120,
    filter: { operators: ["range", "gte", "lte"] },
    renderCell: (_, row) => money.format(row.amount),
  },
  {
    id: "payment",
    field: "paid",
    label: "Payment",
    valueType: "boolean",
    width: 112,
    filter: {
      options: [
        { value: true, label: "Paid" },
        { value: false, label: "Unpaid" },
      ],
    },
    renderCell: (_, row) => (
      <span
        className={`badge badge-sm badge-soft ${row.paid ? "badge-success" : "badge-neutral"}`}
      >
        {row.paid ? "Paid" : "Unpaid"}
      </span>
    ),
  },
];
const stateColumns = orderColumns.slice(0, 3).map((column) => ({
  ...column,
  pin: null,
  sort: { directions: [] },
  width: undefined,
  minWidth: 64,
}));
const ledgerTrackWidths: Record<string, { desktop: number; narrow: number }> = {
  order: { desktop: 76, narrow: 60 },
  customer: { desktop: 144, narrow: 96 },
  payment: { desktop: 84, narrow: 68 },
};

const ledgerColumns: DataGridColumn<Order>[] = (
  [
    { ...orderColumns[0], width: ledgerTrackWidths.order.desktop },
    {
      ...orderColumns[1],
      pin: "left",
      width: ledgerTrackWidths.customer.desktop,
      minWidth: ledgerTrackWidths.customer.narrow,
    },
    {
      id: "placed",
      field: "placed",
      label: "Placed",
      valueType: "date",
      width: 128,
    },
    {
      id: "channel",
      field: "channel",
      label: "Channel",
      valueType: "text",
      width: 128,
    },
    {
      id: "destination",
      field: "destination",
      label: "Ship to",
      valueType: "text",
      searchable: true,
      width: 160,
    },
    {
      id: "warehouse",
      field: "warehouse",
      label: "Warehouse",
      valueType: "text",
      width: 144,
    },
    {
      id: "shipping",
      field: "shipping",
      label: "Shipping",
      valueType: "text",
      width: 128,
    },
    {
      id: "items",
      field: "items",
      label: "Items",
      valueType: "number",
      width: 80,
      align: "right",
    },
    {
      id: "reference",
      field: "reference",
      label: "Reference",
      valueType: "text",
      searchable: true,
      minWidth: 160,
    },
    { ...orderColumns[2], width: 128 },
    {
      ...orderColumns[3],
      pin: "right",
      width: ledgerTrackWidths.payment.desktop,
    },
  ] satisfies DataGridColumn<Order>[]
).map((column) => ({ ...column, sort: {} }));
const desktopLedgerView = normalizeView(
  { density: "compact", fontSize: 13 },
  ledgerColumns,
);
const ledgerMediaQuery = "(max-width: 40rem)";

function resizeLedgerView(view: ViewState, narrow: boolean): ViewState {
  return {
    ...view,
    columns: view.columns.map((column) => {
      const widths = ledgerTrackWidths[column.id];
      if (!widths) return column;
      const previous = narrow ? widths.desktop : widths.narrow;
      const next = narrow ? widths.narrow : widths.desktop;
      return column.width === previous ? { ...column, width: next } : column;
    }),
  };
}

const labels: Record<Example, string> = {
  orders: "Orders",
  ledger: "Order ledger",
  initial: "Loading orders",
  refreshing: "Refreshing orders",
  empty: "Empty orders",
  error: "Order load error",
};

function OrderDialog({
  operation,
  onClose,
  onSave,
}: {
  operation: Operation;
  onClose: () => void;
  onSave: (changes: OrderChanges) => void;
}) {
  const formId = useId();
  const { kind, rows } = operation;
  const single = rows.length === 1 ? rows[0] : undefined;
  const bulk = rows.length > 1;
  const editing = kind === "edit" || kind === "add";
  const title =
    kind === "add"
      ? "Add Order"
      : kind === "open"
        ? `Order #${single!.id}`
        : `${kind === "edit" ? "Edit" : "Delete"} ${single ? `order #${single.id}` : `${rows.length} selected orders`}`;
  return (
    <Modal
      open
      centered
      closable={false}
      title={title}
      onCancel={onClose}
      footer={
        <>
          <Button
            size="sm"
            appearance="outline"
            type="button"
            onClick={onClose}
          >
            {kind === "open" ? "Close" : "Cancel"}
          </Button>
          {editing && (
            <Button size="sm" color="primary" type="submit" form={formId}>
              {kind === "add" ? "Add Order" : "Save"}
            </Button>
          )}
          {kind === "delete" && (
            <Button
              size="sm"
              color="error"
              type="button"
              onClick={() => onSave({})}
            >
              Delete
            </Button>
          )}
        </>
      }
    >
      {editing ? (
        <form
          id={formId}
          className="order-demo-form"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const customer = String(data.get("customer")).trim();
            const amount = String(data.get("amount"));
            const payment = String(data.get("payment"));
            onSave({
              ...(customer && { customer }),
              ...(amount && { amount: Number(amount) }),
              ...(payment && { paid: payment === "paid" }),
            });
          }}
        >
          {bulk && <p>Leave a field blank to keep its current value.</p>}
          <label>
            Customer
            <input
              className="input input-outlined"
              name="customer"
              autoFocus
              required={!bulk}
              pattern=".*\S.*"
              defaultValue={single?.customer}
            />
          </label>
          <label>
            Amount
            <input
              className="input input-outlined"
              name="amount"
              required={!bulk}
              type="number"
              min="0"
              step="0.01"
              defaultValue={single?.amount.toFixed(2)}
            />
          </label>
          <label>
            Payment
            <select
              className="select select-outlined"
              name="payment"
              defaultValue={
                single
                  ? single.paid
                    ? "paid"
                    : "unpaid"
                  : bulk
                    ? ""
                    : "unpaid"
              }
            >
              {bulk && <option value="">Keep current payment</option>}
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </label>
        </form>
      ) : kind === "open" && single ? (
        <dl className="order-demo-fields">
          <dt>Customer</dt>
          <dd>{single.customer}</dd>
          <dt>Amount</dt>
          <dd>{money.format(single.amount)}</dd>
          <dt>Payment</dt>
          <dd>{single.paid ? "Paid" : "Unpaid"}</dd>
        </dl>
      ) : (
        <p>
          Remove{" "}
          {single
            ? `${single.customer}’s order for ${money.format(single.amount)}`
            : `these ${rows.length} orders`}
          ?
        </p>
      )}
    </Modal>
  );
}

export function OrderGridExample({
  example,
  sourceUrl,
}: {
  example: Example;
  sourceUrl?: string;
}) {
  const wide = example === "ledger";
  const primary = wide || example === "orders";
  const [ledgerView, setLedgerView] = useState(desktopLedgerView);
  useEffect(() => {
    if (!wide) return;
    const media = window.matchMedia(ledgerMediaQuery);
    function resize() {
      setLedgerView((view) => resizeLedgerView(view, media.matches));
    }
    resize();
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, [wide]);
  const [source, setSource] = useState<Order[]>(() =>
    wide
      ? ledger
      : example === "orders" || example === "refreshing"
        ? orders
        : [],
  );
  const [changes, setChanges] = useState(new Map<number, Order | null>());
  const rows = useMemo(() => {
    const records = new Map(source.map((row) => [row.id, row]));
    for (const [id, update] of changes) {
      if (update) records.set(id, update);
      else records.delete(id);
    }
    return [...records.values()];
  }, [source, changes]);
  const [selection, setSelection] = useState<SelectionState>(() => ({
    rowIds: example === "orders" || example === "refreshing" ? ["1047"] : [],
  }));
  const [operation, setOperation] = useState<Operation>();
  const [loading, setLoading] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function refresh() {
    if (!sourceUrl || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setRefreshError("");
    try {
      const response = await fetch(sourceUrl, {
        cache: "no-cache",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const snapshot: Order[] = await response.json();
      if (!controller.signal.aborted) setSource(snapshot);
    } catch {
      if (!controller.signal.aborted)
        setRefreshError("Orders couldn’t be refreshed. Try again.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
      request.current = null;
    }
  }

  function save(fields: OrderChanges) {
    if (!operation) return;
    const updates = new Map(changes);
    if (operation.kind === "add") {
      const id =
        1 + Math.max(0, ...source.map((row) => row.id), ...changes.keys());
      updates.set(id, {
        id,
        customer: fields.customer!,
        amount: fields.amount!,
        paid: fields.paid ?? false,
      });
    } else {
      for (const row of operation.rows)
        updates.set(
          row.id,
          operation.kind === "delete" ? null : { ...row, ...fields },
        );
      if (operation.kind === "delete") {
        const removed = new Set(operation.rows.map(getOrderId));
        setSelection({
          rowIds: selection.rowIds.filter((id) => !removed.has(id)),
        });
      }
    }
    setChanges(updates);
    setOperation(undefined);
  }

  const selected = new Set(selection.rowIds);
  const selectedRows = rows.filter((row) => selected.has(getOrderId(row)));
  const buttons = [
    {
      name: "edit",
      label: "Edit selected orders",
      description: "Update the selected orders.",
      icon: icons.edit,
      disabled: !selectedRows.length,
      onClick: () => setOperation({ kind: "edit", rows: selectedRows }),
    },
    {
      name: "delete",
      label: "Delete selected orders",
      description: "Remove the selected orders.",
      icon: icons.delete,
      danger: true,
      disabled: !selectedRows.length,
      onClick: () => setOperation({ kind: "delete", rows: selectedRows }),
    },
    {
      name: "add",
      label: "Add order",
      description: "Create a new order.",
      icon: icons.add,
      primary: true,
      onClick: () => setOperation({ kind: "add", rows: [] }),
    },
  ];

  return (
    <>
      <DataGrid
        role="region"
        aria-label={labels[example]}
        gridId={`react-${example}`}
        className={wide ? "data-grid-scrollable" : undefined}
        columns={wide ? ledgerColumns : primary ? orderColumns : stateColumns}
        rows={rows}
        getRowId={getOrderId}
        selectable
        selection={selection}
        onSelectionChange={setSelection}
        defaultView={{ density: primary ? "compact" : "default", fontSize: 13 }}
        view={wide ? ledgerView : undefined}
        onViewChange={wide ? setLedgerView : undefined}
        onGridEvent={
          wide
            ? (event) => {
                if (
                  event.type === "reset" &&
                  (event.scope === "view" || event.scope === "all")
                ) {
                  setLedgerView(
                    resizeLedgerView(
                      desktopLedgerView,
                      window.matchMedia(ledgerMediaQuery).matches,
                    ),
                  );
                }
              }
            : undefined
        }
        defaultQuery={{
          pageIndex: example === "orders" || example === "refreshing" ? 1 : 0,
          pageSize: wide ? 50 : 10,
          sorting:
            example === "orders"
              ? [{ columnId: "amount", direction: "desc" }]
              : [],
        }}
        pageSizes={[10, 20, 50]}
        showTotal={formatRange}
        pagination={example !== "empty" && example !== "error"}
        rowActions={
          wide
            ? []
            : primary
              ? actions
              : [example === "empty" ? actions[2] : actions[1]]
        }
        onRowAction={(row, _id, action) => {
          if (action === "open" || action === "edit" || action === "delete")
            setOperation({ kind: action, rows: [row] });
        }}
        search={
          primary ? { label: "Search orders", placeholder: "Search" } : false
        }
        toolbarTitle={primary ? undefined : <strong>Orders</strong>}
        toolbarActions={primary ? buttons : undefined}
        loading={loading || example === "initial" || example === "refreshing"}
        onRefresh={primary || example === "refreshing" ? refresh : undefined}
        error={example === "error" ? "Orders couldn’t be loaded." : undefined}
        emptyMessage={
          example === "empty"
            ? "No orders yet."
            : "No orders match this search."
        }
        emptyContent={
          example === "empty" && (
            <Button
              size="sm"
              color="primary"
              onClick={() => setOperation({ kind: "add", rows: [] })}
            >
              Add Order
            </Button>
          )
        }
        errorContent={
          example === "error" && (
            <details className="order-demo-error">
              <summary className="btn btn-sm btn-outlined">
                Show error details
              </summary>
              <p>The order service timed out while fetching this page.</p>
            </details>
          )
        }
      />
      {refreshError && <p role="alert">{refreshError}</p>}
      {operation && (
        <OrderDialog
          operation={operation}
          onClose={() => setOperation(undefined)}
          onSave={save}
        />
      )}
    </>
  );
}
