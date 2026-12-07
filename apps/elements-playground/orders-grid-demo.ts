import {
  register,
  type ElDmProDataGrid,
  type GridElementColumn,
  type GridElementRowAction,
} from '@duskmoon-dev/el-pro-data-grid';
import type { GridEvent } from '@duskmoon-dev/data-grid-core';

import {
  ledger,
  orders as sampleOrders,
  type Order as SampleOrder,
} from '../shared/data-grid/orders';

type Order = Omit<SampleOrder, 'id'> & { id: string };
type Operation = { kind: 'add' } | { kind: 'open' | 'edit' | 'delete'; orders: Order[] };

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function renderPayment(value: unknown) {
  const badge = document.createElement('span');
  badge.textContent = value ? 'Paid' : 'Unpaid';
  badge.className = `badge badge-sm badge-soft ${value ? 'badge-success' : 'badge-neutral'}`;
  return badge;
}

const columns: GridElementColumn[] = [
  {
    id: 'order',
    field: 'id',
    label: 'Order',
    valueType: 'text',
    width: 88,
    searchable: true,
    sort: {},
    pin: 'left',
    renderCell: (value) => `#${value}`,
  },
  {
    id: 'customer',
    field: 'customer',
    label: 'Customer',
    valueType: 'text',
    minWidth: 144,
    searchable: true,
    sort: {},
    filter: {},
  },
  {
    id: 'amount',
    field: 'amount',
    label: 'Amount',
    valueType: 'number',
    width: 120,
    align: 'right',
    sort: {},
    filter: {},
    renderCell: (value) => currency.format(Number(value)),
  },
  {
    id: 'payment',
    field: 'paid',
    label: 'Payment',
    valueType: 'boolean',
    width: 112,
    filter: {},
    renderCell: renderPayment,
  },
];

const ledgerColumns: GridElementColumn[] = [
  { ...columns[0], width: 76, minWidth: 60 },
  { ...columns[1], width: 144, minWidth: 96, pin: 'left' },
  { id: 'placed', field: 'placed', label: 'Placed', valueType: 'date', width: 128 },
  { id: 'channel', field: 'channel', label: 'Channel', valueType: 'text', width: 128 },
  { id: 'destination', field: 'destination', label: 'Ship to', valueType: 'text', width: 160 },
  { id: 'warehouse', field: 'warehouse', label: 'Warehouse', valueType: 'text', width: 144 },
  { id: 'shipping', field: 'shipping', label: 'Shipping', valueType: 'text', width: 128 },
  { id: 'items', field: 'items', label: 'Items', valueType: 'number', width: 80, align: 'right' },
  { id: 'reference', field: 'reference', label: 'Reference', valueType: 'text', minWidth: 140 },
  { ...columns[2], width: 128 },
  { ...columns[3], width: 84, minWidth: 68, pin: 'right' },
];

const stateColumns = columns.slice(0, 3).map((column) => ({
  ...column,
  pin: null,
  sort: undefined,
  width: undefined,
  minWidth: 64,
}));
const rowActions: readonly GridElementRowAction[] = [
  { name: 'open', label: 'Open', description: 'View the order details.' },
  { name: 'edit', label: 'Edit', description: 'Change the selected order.' },
  { name: 'delete', label: 'Delete', description: 'Review and confirm removing this order.' },
];

const toolbarActions = [
  {
    name: 'edit',
    label: 'Edit selected orders',
    description: 'Update the selected orders.',
  },
  {
    name: 'delete',
    label: 'Delete selected orders',
    description: 'Remove the selected orders.',
    danger: true,
  },
  {
    name: 'add',
    label: 'Add order',
    description: 'Create a new order.',
    primary: true,
  },
];

const normalizeOrders = (rows: SampleOrder[]): Order[] =>
  rows.map((row) => ({ ...row, id: String(row.id) }));

function mountOrdersDemo(host: HTMLElement, index: number) {
  const example = host.dataset.ordersDemo || 'orders';
  const wide = example === 'ledger';
  const narrow = wide ? window.matchMedia('(max-width: 40rem)') : undefined;
  const primary = wide || example === 'orders';
  const cached = example === 'refreshing';
  const id = `elements-${example}-${index + 1}`;
  host.classList.add('orders-demo');
  host.innerHTML = `
    <el-dm-pro-data-grid tabindex="-1">
      ${example === 'empty' ? '<button slot="empty-actions" class="btn btn-sm btn-primary" type="button">Add Order</button>' : ''}
      ${example === 'error' ? '<details slot="error-actions"><summary class="btn btn-sm btn-outlined">Show error details</summary><p>The order service timed out while fetching this page.</p></details>' : ''}
    </el-dm-pro-data-grid>
    <p class="orders-status" role="status" data-order-status></p>
    <dialog class="modal orders-dialog" aria-labelledby="${id}-dialog-title">
      <div class="modal-box">
        <form>
          <h3 id="${id}-dialog-title" class="modal-title"></h3>
          <p data-bulk-help hidden>Fill in the fields you want to change. Blank fields keep their current values.</p>
          <div class="orders-fields" hidden>
            <label>Customer <input class="input input-outlined" name="customer" maxlength="80" /></label>
            <label>Amount (USD) <input class="input input-outlined" name="amount" type="number" min="0" step="0.01" /></label>
            <label>Payment
              <select class="select select-outlined" name="paid">
                <option value="">Unchanged</option>
                <option value="true">Paid</option>
                <option value="false">Unpaid</option>
              </select>
            </label>
            <label>Placed <input class="input input-outlined" name="placed" type="date" /></label>
          </div>
          <dl class="orders-details" hidden></dl>
          <div data-delete-details hidden>
            <p data-delete-message></p>
            <ul class="orders-delete-list"></ul>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outlined" type="button" data-cancel>Cancel</button>
            <button class="btn btn-primary" type="submit" data-confirm>Save</button>
          </div>
        </form>
      </div>
    </dialog>`;

  const grid = host.querySelector<ElDmProDataGrid>('el-dm-pro-data-grid')!;
  const emptyAdd = grid.querySelector<HTMLButtonElement>('[slot="empty-actions"]');
  const status = host.querySelector<HTMLElement>('[data-order-status]')!;
  const dialog = host.querySelector<HTMLDialogElement>('dialog')!;
  const title = dialog.querySelector<HTMLElement>('h3')!;
  const form = dialog.querySelector<HTMLFormElement>('form')!;
  const fields = form.querySelector<HTMLElement>('.orders-fields')!;
  const bulkHelp = form.querySelector<HTMLElement>('[data-bulk-help]')!;
  const details = form.querySelector<HTMLDListElement>('.orders-details')!;
  const deletion = form.querySelector<HTMLElement>('[data-delete-details]')!;
  const deletionMessage = deletion.querySelector<HTMLElement>('[data-delete-message]')!;
  const deletionList = deletion.querySelector<HTMLUListElement>('ul')!;
  const cancel = form.querySelector<HTMLButtonElement>('[data-cancel]')!;
  const confirm = form.querySelector<HTMLButtonElement>('[data-confirm]')!;
  const customer = form.querySelector<HTMLInputElement>('[name="customer"]')!;
  const amount = form.querySelector<HTMLInputElement>('[name="amount"]')!;
  const paid = form.querySelector<HTMLSelectElement>('[name="paid"]')!;
  const placed = form.querySelector<HTMLInputElement>('[name="placed"]')!;
  placed.closest('label')!.hidden = !wide;
  const fieldControls = wide ? [customer, amount, paid, placed] : [customer, amount, paid];
  const seed = wide ? ledger : primary || cached ? sampleOrders : [];
  let orders = normalizeOrders(seed);
  const changes = new Map<string, Order | null>();
  let nextId = Math.max(0, ...orders.map((order) => Number(order.id))) + 1;
  let operation: Operation | undefined;
  let trigger: HTMLElement | undefined;
  const selectedIds = cached || example === 'orders' ? ['1047'] : [];
  const actionsFor = (selected: boolean) =>
    toolbarActions.map((action) => ({
      ...action,
      disabled: action.name !== 'add' && !selected,
    }));

  grid.setAttribute(
    'empty-text',
    example === 'empty' ? 'No orders yet.' : 'No orders match this search.',
  );
  if (example === 'error') grid.setAttribute('error-text', 'Orders couldn’t be loaded.');
  grid.toggleAttribute('loading', example === 'initial' || cached);
  grid.data = orders;
  grid.gridConfig = {
    id,
    label: wide ? 'Order ledger' : 'Orders',
    rowLabel: 'orders',
    title: primary ? undefined : 'Orders',
    tools: primary,
    refreshable: primary || cached,
    toolbarActions: primary ? actionsFor(selectedIds.length > 0) : undefined,
    columns: wide
      ? ledgerColumns.map((column) =>
          narrow?.matches && column.pin ? { ...column, width: column.minWidth } : column,
        )
      : primary
        ? columns
        : stateColumns,
    selectable: true,
    rowActions: wide ? [] : primary ? rowActions : [rowActions[1]],
    pageSizes: [10, 20, 50],
    pagination: example !== 'empty' && example !== 'error',
    visibleRows: wide ? 20 : undefined,
    defaultState: {
      query: {
        pageSize: wide ? 50 : 10,
        pageIndex: selectedIds.length ? 1 : 0,
        sorting: example === 'orders' ? [{ columnId: 'amount', direction: 'desc' }] : [],
      },
      view: { fontSize: 13, density: primary ? 'compact' : 'default' },
      selection: { rowIds: selectedIds },
    },
  };

  function resizeLedgerPins() {
    for (const column of ledgerColumns) {
      if (!column.pin || !column.width || !column.minWidth) continue;
      const width = narrow?.matches ? column.minWidth : column.width;
      const previous = narrow?.matches ? column.width : column.minWidth;
      const current = grid.gridState?.view.columns.find((view) => view.id === column.id);
      if (current?.width === previous) {
        grid.dispatchGridAction({ type: 'width', columnId: column.id, width });
      }
    }
  }
  narrow?.addEventListener('change', resizeLedgerPins);

  function selectedOrders(rowIds: readonly string[] = grid.gridState?.selection.rowIds ?? []) {
    const selected = new Set(rowIds);
    return orders.filter(({ id }) => selected.has(id));
  }

  async function refresh() {
    if (!primary || grid.hasAttribute('loading')) return;
    grid.setAttribute('loading', '');
    try {
      let snapshot = seed;
      if (host.dataset.source) {
        const response = await fetch(host.dataset.source, { cache: 'no-cache' });
        if (!response.ok) throw new Error(String(response.status));
        snapshot = await response.json();
      } else {
        await new Promise(requestAnimationFrame);
      }
      const next = new Map(normalizeOrders(snapshot).map((order) => [order.id, order]));
      for (const [id, change] of changes) {
        if (change) next.set(id, change);
        else next.delete(id);
      }
      orders = [...next.values()];
      grid.data = orders;
      status.textContent = 'Orders refreshed.';
    } catch {
      status.textContent = 'Orders could not be refreshed. Try again.';
    } finally {
      grid.removeAttribute('loading');
    }
  }

  function showDetails(order: Order) {
    const values = [
      ['Customer', order.customer],
      ['Amount', currency.format(order.amount)],
      ['Payment', order.paid ? 'Paid' : 'Unpaid'],
      ...(order.placed ? [['Placed', order.placed]] : []),
    ];
    details.replaceChildren();
    for (const [label, value] of values) {
      const term = document.createElement('dt');
      term.textContent = label;
      const description = document.createElement('dd');
      description.textContent = value;
      details.append(term, description);
    }
  }

  function open(next: Operation, from: HTMLElement | undefined) {
    if (dialog.open) return;
    trigger = from;
    operation = next;
    const editing = next.kind === 'add' || next.kind === 'edit';
    const deleting = next.kind === 'delete';
    const rows = 'orders' in next ? next.orders : [];
    const single = rows.length === 1 ? rows[0] : undefined;
    const bulk = rows.length > 1;
    const target = single ? `order #${single.id}` : `${rows.length} orders`;

    title.textContent = {
      add: 'Add order',
      edit: `Edit ${target}`,
      delete: `Delete ${target}`,
      open: `Order #${single?.id}`,
    }[next.kind];
    fields.hidden = !editing;
    bulkHelp.hidden = next.kind !== 'edit' || !bulk;
    details.hidden = next.kind !== 'open';
    deletion.hidden = !deleting;
    confirm.hidden = next.kind === 'open';
    cancel.textContent = next.kind === 'open' ? 'Close' : 'Cancel';
    confirm.textContent = deleting ? 'Delete' : next.kind === 'add' ? 'Add order' : 'Save changes';
    confirm.classList.toggle('btn-error', deleting);
    confirm.classList.toggle('btn-primary', !deleting);

    for (const field of fieldControls) {
      field.disabled = !editing;
      field.required = editing && !bulk;
    }
    customer.setCustomValidity('');
    customer.value = single?.customer ?? '';
    amount.value = single ? single.amount.toFixed(2) : '';
    paid.value = single ? String(single.paid) : bulk ? '' : 'false';
    placed.value = single?.placed ?? (bulk ? '' : new Date().toISOString().slice(0, 10));

    if (next.kind === 'open' && single) showDetails(single);
    if (deleting) {
      deletionMessage.textContent = bulk
        ? `Delete these ${rows.length} orders?`
        : `Delete order #${single?.id}?`;
      deletionList.replaceChildren();
      for (const row of rows) {
        const item = document.createElement('li');
        item.textContent = `#${row.id} · ${row.customer}`;
        deletionList.append(item);
      }
    }

    dialog.showModal();
    (editing ? customer : cancel).focus();
  }

  function readFields() {
    const changes: Partial<Omit<Order, 'id'>> = {};
    const name = customer.value.trim();
    if (name) changes.customer = name;
    if (amount.value !== '') changes.amount = amount.valueAsNumber;
    if (paid.value !== '') changes.paid = paid.value === 'true';
    if (wide && placed.value !== '') changes.placed = placed.value;
    return changes;
  }

  function applyEdit(targets: Order[], fields: Partial<Omit<Order, 'id'>>) {
    const ids = new Set(targets.map(({ id }) => id));
    orders = orders.map((row) => {
      if (!ids.has(row.id)) return row;
      const updated = { ...row, ...fields };
      changes.set(row.id, updated);
      return updated;
    });
    return targets.length === 1
      ? `Updated order #${targets[0].id}.`
      : `Updated ${targets.length} orders.`;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!operation || operation.kind === 'open') return;
    let message: string;
    if (operation.kind === 'delete') {
      const deleted = new Set(operation.orders.map(({ id }) => id));
      for (const id of deleted) changes.set(id, null);
      orders = orders.filter(({ id }) => !deleted.has(id));
      grid.dispatchGridAction({ type: 'select', rowIds: [...deleted], selected: false });
      message =
        deleted.size === 1
          ? `Deleted order #${operation.orders[0].id}.`
          : `Deleted ${deleted.size} orders.`;
    } else {
      const fields = readFields();
      if (customer.required && !fields.customer) {
        customer.setCustomValidity('Enter a customer name.');
        customer.reportValidity();
        return;
      }
      if (operation.kind === 'add') {
        const order: Order = {
          id: String(nextId++),
          customer: fields.customer!,
          amount: fields.amount!,
          paid: fields.paid!,
          placed: fields.placed,
        };
        changes.set(order.id, order);
        orders = [order, ...orders];
        grid.dispatchGridAction({ type: 'page', pageIndex: 0 });
        message = `Added order #${order.id}.`;
      } else if (Object.keys(fields).length) {
        message = applyEdit(operation.orders, fields);
      } else {
        dialog.close();
        return;
      }
    }
    grid.data = orders;
    status.textContent = message;
    dialog.close();
  });
  customer.addEventListener('input', () => customer.setCustomValidity(''));
  cancel.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    operation = undefined;
    const target = trigger?.isConnected && !trigger.matches(':disabled') ? trigger : grid;
    target.focus({ preventScroll: true });
    trigger = undefined;
  });

  emptyAdd?.addEventListener('click', () => open({ kind: 'add' }, emptyAdd));
  grid.addEventListener('grid-refresh', refresh);
  grid.addEventListener('grid-toolbar-action', (event) => {
    const { action } = (event as CustomEvent<{ action: string }>).detail;
    const from = grid.shadowRoot?.activeElement;
    const target = from instanceof HTMLElement ? from : undefined;
    if (action === 'add') open({ kind: 'add' }, target);
    else if (action === 'edit' || action === 'delete') {
      const selected = selectedOrders();
      if (selected.length) open({ kind: action, orders: selected }, target);
    }
  });
  grid.addEventListener('grid-change', (event) => {
    const change = (event as CustomEvent<GridEvent>).detail;
    if (wide && change.type === 'reset') queueMicrotask(resizeLedgerPins);
    if (primary && change.type === 'selection') {
      grid.gridConfig = {
        ...grid.gridConfig!,
        toolbarActions: actionsFor(change.selection.rowIds.length > 0),
      };
    }
    if (change.type !== 'row') return;
    const row = orders.find(({ id }) => id === change.rowId);
    if (!row) return;
    const kind = change.action === 'activate' ? 'open' : change.action;
    if (kind === 'open' || kind === 'edit' || kind === 'delete') {
      const active = grid.shadowRoot?.activeElement;
      open({ kind, orders: [row] }, active instanceof HTMLElement ? active : undefined);
    }
  });
}

register();
document.querySelectorAll<HTMLElement>('[data-orders-demo]').forEach(mountOrdersDemo);
