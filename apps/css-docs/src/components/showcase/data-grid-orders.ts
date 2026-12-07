import { initOrderPagination } from './data-grid-pagination';

export interface Order {
  id: string;
  customer: string;
  amount: number;
  paid: boolean;
}

export interface OrderRowActions {
  getOrder(id: string): Order | undefined;
  updateOrder(order: Order): void;
  deleteOrder(id: string): void;
  isRefreshing(): boolean;
}

function collectOrders(grid: HTMLElement) {
  const body = grid.querySelector('tbody');
  if (!body) throw new Error('The orders table is missing.');

  const sections = [{ number: Number(grid.querySelector<HTMLElement>('[aria-current="page"]')?.dataset.gridPage), body }];
  const templates = grid.ownerDocument.querySelectorAll<HTMLTemplateElement>('template[data-grid-order-page]');
  for (const template of templates) {
    const body = template.content.querySelector('tbody');
    if (!body) throw new Error('The sample orders page is missing.');
    sections.push({ number: Number(template.dataset.gridOrderPage), body });
  }
  return sections.sort((a, b) => a.number - b.number)
    .flatMap(({ body }) => Array.from(body.rows, row => row.cloneNode(true) as HTMLTableRowElement));
}

function writeOrder(row: HTMLTableRowElement, order: Order) {
  row.dataset.orderAmount = String(order.amount);
  row.dataset.orderPaid = String(order.paid);
  row.querySelector('[data-grid-column="Customer"]')!.textContent = order.customer;
  row.querySelector('[data-grid-column="Amount"]')!.textContent = `$${order.amount.toFixed(2)}`;
  const badge = row.querySelector('[data-grid-column="Payment"] .badge')!;
  badge.textContent = order.paid ? 'Paid' : 'Unpaid';
  badge.classList.toggle('badge-success', order.paid);
  badge.classList.toggle('badge-neutral', !order.paid);
}

export function initGridOrders(grid: HTMLElement, applyPins?: () => void): OrderRowActions {
  const body = grid.querySelector('tbody')!;
  const refresh = grid.querySelector<HTMLButtonElement>('[data-grid-refresh]')!;
  const status = grid.querySelector('[data-grid-refresh-status]')!;
  const selectPage = grid.querySelector<HTMLInputElement>('input[name="select-page"]')!;
  const selectedCount = grid.querySelector('[data-grid-selected-count]')!;
  const pageRange = grid.querySelector('[data-grid-page-range]')!;
  const selectionActions = grid.querySelectorAll<HTMLButtonElement>('[data-grid-requires-selection]');
  const nav = grid.querySelector('nav.pagination')!;
  const initialSize = Number(nav.querySelector<HTMLSelectElement>('[name="page-size"]')!.value);
  const initialPage = Number(nav.querySelector<HTMLButtonElement>('[aria-current="page"]')!.dataset.gridPage);
  const rowInputs = () => body.querySelectorAll<HTMLInputElement>('input[name="selected-order"]');
  const selected = new Set(Array.from(rowInputs()).filter(input => input.checked).map(input => input.value));
  const edits = new Map<string, Order>();
  const deleted = new Set<string>();
  let rows = collectOrders(grid);
  const locked = new Set<HTMLInputElement | HTMLButtonElement>();
  let refreshedRange: string | null = null;

  const isRefreshing = () => grid.hasAttribute('data-refreshing');
  const findRow = (id: string) => rows.find(row => row.dataset.rowId === id);
  const sortByAmount = () => rows.sort((a, b) => Number(b.dataset.orderAmount) - Number(a.dataset.orderAmount));

  function updateSelection() {
    const inputs = rowInputs();
    let checked = 0;
    for (const input of inputs) {
      input.checked = selected.has(input.value);
      input.closest('tr')!.classList.toggle('table-row-selected', input.checked);
      if (input.checked) checked++;
    }
    selectPage.checked = inputs.length > 0 && checked === inputs.length;
    selectPage.indeterminate = checked > 0 && checked < inputs.length;
    selectPage.disabled = inputs.length === 0;
    selectedCount.textContent = `${selected.size} selected`;
    for (const action of selectionActions) {
      if (selected.size === 0) action.setAttribute('aria-disabled', 'true');
      else action.removeAttribute('aria-disabled');
    }
  }

  function lockDataControls() {
    const controls = grid.querySelectorAll<HTMLInputElement | HTMLButtonElement>(
      '.data-grid-viewport :is(input[type="checkbox"], button):enabled, .data-grid-toolbar-actions button:enabled',
    );
    for (const control of controls) {
      control.disabled = true;
      locked.add(control);
    }
  }

  const renderPage = initOrderPagination(grid, () => rows.length, (offset, size) => {
    body.replaceChildren(...rows.slice(offset, offset + size).map(row => row.cloneNode(true)));
    applyPins?.();
    updateSelection();
    if (isRefreshing()) lockDataControls();
    if (refreshedRange && size === initialSize && offset === (initialPage - 1) * size) {
      pageRange.textContent = refreshedRange;
    }
  });
  const select = (input: HTMLInputElement) => {
    if (input.checked) selected.add(input.value);
    else selected.delete(input.value);
  };
  body.addEventListener('change', event => {
    if (event.target instanceof HTMLInputElement && event.target.name === 'selected-order') {
      select(event.target);
      updateSelection();
    }
  });
  selectPage.addEventListener('change', () => {
    for (const input of rowInputs()) {
      input.checked = selectPage.checked;
      select(input);
    }
    updateSelection();
  });
  updateSelection();

  refresh.addEventListener('click', async () => {
    if (isRefreshing()) return;
    lockDataControls();
    grid.setAttribute('data-refreshing', '');
    refresh.setAttribute('aria-disabled', 'true');
    body.setAttribute('aria-busy', 'true');
    status.textContent = 'Refreshing orders…';
    try {
      const response = await fetch(location.href, { cache: 'no-cache' });
      if (!response.ok) throw new Error('The orders page could not be loaded.');
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const fresh = doc.querySelector<HTMLElement>('[data-grid-id="core-orders"]');
      if (!fresh) throw new Error('The orders table is missing.');
      const updated = collectOrders(fresh).filter(row => !deleted.has(row.dataset.rowId!));
      for (const row of updated) {
        const edit = edits.get(row.dataset.rowId!);
        if (edit) writeOrder(row, edit);
      }
      rows = updated;
      if (edits.size) sortByAmount();
      for (const id of selected) if (!findRow(id)) selected.delete(id);
      refreshedRange = deleted.size === 0 ? fresh.querySelector('[data-grid-page-range]')?.textContent ?? null : null;
      renderPage();
      status.textContent = 'Orders refreshed.';
    } catch {
      status.textContent = 'Orders could not be refreshed. Try again.';
    } finally {
      for (const control of locked) control.disabled = false;
      locked.clear();
      grid.removeAttribute('data-refreshing');
      body.removeAttribute('aria-busy');
      refresh.removeAttribute('aria-disabled');
      updateSelection();
    }
  });

  return {
    isRefreshing,
    getOrder(id) {
      const row = findRow(id);
      if (row) return {
        id,
        customer: row.querySelector('[data-grid-column="Customer"]')!.textContent!.trim(),
        amount: Number(row.dataset.orderAmount),
        paid: row.dataset.orderPaid === 'true',
      };
    },
    updateOrder(order) {
      const row = findRow(order.id);
      if (!row || isRefreshing()) return;
      writeOrder(row, order);
      edits.set(order.id, { ...order });
      sortByAmount();
      renderPage();
    },
    deleteOrder(id) {
      if (!findRow(id) || isRefreshing()) return;
      deleted.add(id);
      edits.delete(id);
      selected.delete(id);
      rows = rows.filter(row => row.dataset.rowId !== id);
      refreshedRange = null;
      renderPage();
    },
  };
}
