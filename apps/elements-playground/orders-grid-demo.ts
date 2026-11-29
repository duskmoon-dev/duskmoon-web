import {
  register,
  type ElDmProDataGrid,
  type GridElementColumn,
  type GridElementRowAction,
} from '@duskmoon-dev/el-pro-data-grid';
import type { GridEvent } from '@duskmoon-dev/data-grid-core';

type Order = {
  id: string;
  customer: string;
  amount: number;
  paid: boolean;
  placed: string;
};

type Operation = { kind: 'add' } | { kind: 'open' | 'edit' | 'delete'; orders: Order[] };

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const customers = [
  'Ana Reyes',
  'Béla Nagy',
  'Kim Park',
  'Lin Chen · 上海',
  'Sam Patel',
  'Maya Lewis',
  'Nora Silva',
];
const starterOrders: Order[] = Array.from({ length: 125 }, (_, index) => ({
  id: String(1001 + index),
  customer: customers[index % customers.length],
  amount: (499 + ((index * 3257) % 38000)) / 100,
  paid: index % 4 !== 1,
  placed: new Date(Date.UTC(2026, 8, 15 + Math.floor(index / 4))).toISOString().slice(0, 10),
}));

function renderPayment(value: unknown) {
  const badge = document.createElement('span');
  badge.textContent = value ? 'Paid' : 'Unpaid';
  badge.style.cssText =
    'border-radius: 999px; padding-inline: .375rem; font-size: .75rem; font-weight: 600';
  badge.style.backgroundColor = value
    ? 'var(--color-success-container, #dcefdc)'
    : 'var(--color-surface-container-high)';
  badge.style.color = value
    ? 'var(--color-on-success-container, #24512a)'
    : 'var(--color-on-surface-variant)';
  return badge;
}

const columns: GridElementColumn[] = [
  {
    id: 'order',
    field: 'id',
    label: 'Order',
    valueType: 'text',
    width: 92,
    searchable: true,
    sort: {},
    hideable: false,
    movable: false,
    pin: 'left',
    pinOptions: ['left'],
    renderCell: (value) => `#${value}`,
  },
  {
    id: 'customer',
    field: 'customer',
    label: 'Customer',
    valueType: 'text',
    width: 210,
    searchable: true,
    sort: {},
    filter: {},
  },
  {
    id: 'amount',
    field: 'amount',
    label: 'Amount',
    valueType: 'number',
    width: 116,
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
    width: 106,
    filter: {},
    renderCell: renderPayment,
  },
  {
    id: 'placed',
    field: 'placed',
    label: 'Placed',
    valueType: 'date',
    width: 132,
    sort: {},
    filter: {},
    renderCell: (value) => date.format(new Date(String(value))),
  },
];

const rowActions: readonly GridElementRowAction[] = [
  { name: 'open', label: 'Open', description: 'View the order details.' },
  { name: 'edit', label: 'Edit', description: 'Change the customer, amount, payment or date.' },
  { name: 'delete', label: 'Delete', description: 'Review and confirm removing this order.' },
];

const toolbarActions = [
  { name: 'Add', description: 'Create a new order.', path: 'M5 12h14M12 5v14' },
  {
    name: 'Edit',
    description: 'Change fields on the selected orders.',
    path: 'm16 4 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15l-1 5Z',
  },
  {
    name: 'Delete',
    description: 'Review and confirm removing the selected orders.',
    path: 'M4 7h16m-14 0 1 14h10l1-14M9 7V4h6v3m-5 4v6m4-6v6',
  },
] as const;

function actionMarkup(id: string, { name, description, path }: (typeof toolbarActions)[number]) {
  const hint = `${id}-${name.toLowerCase()}-hint`;
  return `
    <span class="orders-action">
      <button class="btn btn-sm btn-square ${name === 'Add' ? 'btn-primary' : 'btn-ghost'}" type="button"
        aria-label="${name}" aria-describedby="${hint}" aria-haspopup="dialog"${name === 'Add' ? '' : ' disabled'}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"></path></svg>
      </button>
      <span id="${hint}" popover="manual" role="tooltip" class="tooltip tooltip-bottom tooltip-rich">
        <strong class="tooltip-rich-title">${name}</strong>
        <span class="tooltip-rich-description">${description}</span>
      </span>
    </span>`;
}

function attachHint(button: HTMLButtonElement) {
  const wrapper = button.parentElement!;
  const hint = wrapper.querySelector<HTMLElement>('[popover]')!;
  const anchor = `--${hint.id}`;
  wrapper.style.setProperty('anchor-name', anchor);
  hint.style.setProperty('position-anchor', anchor);

  const show = () => hint.showPopover();
  const hide = () => hint.hidePopover();
  wrapper.addEventListener('pointerenter', show);
  wrapper.addEventListener('pointerleave', () => {
    if (!button.matches(':focus-visible')) hide();
  });
  button.addEventListener('focusin', () => {
    if (button.matches(':focus-visible')) show();
  });
  button.addEventListener('focusout', () => {
    if (!wrapper.matches(':hover')) hide();
  });
  button.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide();
  });
  button.addEventListener('click', hide);
}

function mountOrdersDemo(host: HTMLElement, index: number) {
  const id = `elements-orders-${index + 1}`;
  host.classList.add('orders-demo');
  host.innerHTML = `
    <header class="orders-header">
      <div class="orders-title">
        <h2>Orders</h2>
        <span data-order-count></span>
      </div>
      <div class="orders-actions" role="group" aria-label="Order actions">
        ${toolbarActions.map((action) => actionMarkup(id, action)).join('')}
      </div>
    </header>
    <el-dm-pro-data-grid></el-dm-pro-data-grid>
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
  const group = host.querySelector<HTMLElement>('.orders-actions')!;
  const addButton = group.querySelector<HTMLButtonElement>('[aria-label="Add"]')!;
  const editButton = group.querySelector<HTMLButtonElement>('[aria-label="Edit"]')!;
  const deleteButton = group.querySelector<HTMLButtonElement>('[aria-label="Delete"]')!;
  const count = host.querySelector<HTMLElement>('[data-order-count]')!;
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
  const fieldControls = [customer, amount, paid, placed];
  let orders = starterOrders.slice();
  let nextId = 1001 + orders.length;
  let operation: Operation | undefined;
  let trigger: HTMLElement | undefined;

  grid.gridConfig = {
    id,
    label: 'Orders',
    columns,
    selectable: true,
    rowActions,
    defaultState: {
      query: { pageSize: 20 },
      view: { fontSize: 13 },
    },
    virtual: { height: 430, overscan: 4 },
  };
  grid.data = orders;

  function selectedOrders(rowIds: readonly string[] = grid.gridState?.selection.rowIds ?? []) {
    const selected = new Set(rowIds);
    return orders.filter(({ id }) => selected.has(id));
  }

  function updateToolbar(rowIds?: readonly string[]) {
    const selected = selectedOrders(rowIds).length;
    editButton.disabled = deleteButton.disabled = selected === 0;
    count.textContent = `${orders.length} ${orders.length === 1 ? 'order' : 'orders'}`;
    if (selected) count.textContent += ` · ${selected} selected`;
  }

  function showDetails(order: Order) {
    const values = [
      ['Customer', order.customer],
      ['Amount', currency.format(order.amount)],
      ['Payment', order.paid ? 'Paid' : 'Unpaid'],
      ['Placed', date.format(new Date(order.placed))],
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
    if (placed.value !== '') changes.placed = placed.value;
    return changes;
  }

  function applyEdit(targets: Order[], changes: Partial<Omit<Order, 'id'>>) {
    const ids = new Set(targets.map(({ id }) => id));
    orders = orders.map((row) => (ids.has(row.id) ? { ...row, ...changes } : row));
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
      orders = orders.filter(({ id }) => !deleted.has(id));
      grid.dispatchGridAction({ type: 'select', rowIds: [...deleted], selected: false });
      message =
        deleted.size === 1
          ? `Deleted order #${operation.orders[0].id}.`
          : `Deleted ${deleted.size} orders.`;
    } else {
      const changes = readFields();
      if (customer.required && !changes.customer) {
        customer.setCustomValidity('Enter a customer name.');
        customer.reportValidity();
        return;
      }
      if (operation.kind === 'add') {
        const order: Order = {
          id: String(nextId++),
          customer: changes.customer!,
          amount: changes.amount!,
          paid: changes.paid!,
          placed: changes.placed!,
        };
        orders = [order, ...orders];
        grid.dispatchGridAction({ type: 'page', pageIndex: 0 });
        message = `Added order #${order.id}.`;
      } else if (Object.keys(changes).length) {
        message = applyEdit(operation.orders, changes);
      } else {
        dialog.close();
        return;
      }
    }
    grid.data = orders;
    updateToolbar();
    status.textContent = message;
    dialog.close();
  });
  customer.addEventListener('input', () => customer.setCustomValidity(''));
  cancel.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    operation = undefined;
    const target = trigger?.isConnected && !trigger.matches(':disabled') ? trigger : addButton;
    target.focus({ preventScroll: true });
    trigger = undefined;
  });

  for (const button of [addButton, editButton, deleteButton]) attachHint(button);
  addButton.addEventListener('click', () => open({ kind: 'add' }, addButton));
  editButton.addEventListener('click', () => {
    const selected = selectedOrders();
    if (selected.length) open({ kind: 'edit', orders: selected }, editButton);
  });
  deleteButton.addEventListener('click', () => {
    const selected = selectedOrders();
    if (selected.length) open({ kind: 'delete', orders: selected }, deleteButton);
  });
  grid.addEventListener('grid-change', (event) => {
    const change = (event as CustomEvent<GridEvent>).detail;
    if (change.type === 'selection') updateToolbar(change.selection.rowIds);
    if (change.type !== 'row') return;
    const row = orders.find(({ id }) => id === change.rowId);
    if (!row) return;
    const kind = change.action === 'activate' ? 'open' : change.action;
    if (kind === 'open' || kind === 'edit' || kind === 'delete') {
      const active = grid.shadowRoot?.activeElement;
      open({ kind, orders: [row] }, active instanceof HTMLElement ? active : undefined);
    }
  });
  updateToolbar();
}

register();
document.querySelectorAll<HTMLElement>('[data-orders-demo]').forEach(mountOrdersDemo);
