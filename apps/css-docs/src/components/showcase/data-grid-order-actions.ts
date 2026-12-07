import type { OrderRowActions } from './data-grid-orders';

export function initOrderRowActions(grid: HTMLElement, orders: OrderRowActions) {
  const doc = grid.ownerDocument;
  const dialog = doc.getElementById('core-orders-row-dialog') as HTMLDialogElement;
  const title = dialog.querySelector('.modal-title')!;
  const details = dialog.querySelector<HTMLElement>('[data-order-details]')!;
  const fields = dialog.querySelector<HTMLFieldSetElement>('[data-order-fields]')!;
  const confirmation = dialog.querySelector<HTMLElement>('#core-orders-delete-description')!;
  const cancel = dialog.querySelector<HTMLButtonElement>('[data-order-cancel]')!;
  const submit = dialog.querySelector<HTMLButtonElement>('[data-order-submit]')!;
  const form = dialog.querySelector('form')!;
  const customer = form.elements.namedItem('customer') as HTMLInputElement;
  const amount = form.elements.namedItem('amount') as HTMLInputElement;
  const payment = form.elements.namedItem('payment') as HTMLSelectElement;
  const status = doc.getElementById('core-orders-action-status')!;
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  let active: { id: string; action: 'open' | 'edit' | 'delete'; rowIndex: number } | null = null;

  grid.addEventListener('click', event => {
    if (!(event.target instanceof Element) || orders.isRefreshing() || dialog.open) return;
    const button = event.target.closest<HTMLButtonElement>('button[data-grid-row-action]');
    const row = button?.closest<HTMLTableRowElement>('tr[data-row-id]');
    const action = button?.dataset.gridRowAction;
    if (!row || !row.dataset.rowId || (action !== 'open' && action !== 'edit' && action !== 'delete')) return;
    const order = orders.getOrder(row.dataset.rowId);
    if (!order) return;
    active = { id: order.id, action, rowIndex: row.sectionRowIndex };
    status.textContent = '';
    const editing = action === 'edit';
    const deleting = action === 'delete';
    const orderLabel = `Order #${order.id}`;
    title.textContent = action === 'open' ? orderLabel : `${editing ? 'Edit' : 'Delete'} order #${order.id}`;
    details.hidden = action !== 'open';
    fields.disabled = fields.hidden = !editing;
    confirmation.hidden = !deleting;
    cancel.textContent = action === 'open' ? 'Close' : 'Cancel';
    submit.hidden = action === 'open';
    submit.textContent = deleting ? 'Delete' : 'Save';
    submit.classList.toggle('btn-error', deleting);
    submit.classList.toggle('btn-primary', editing);
    dialog.removeAttribute('aria-describedby');
    if (editing) {
      customer.setCustomValidity('');
      customer.value = order.customer;
      amount.value = order.amount.toFixed(2);
      payment.value = order.paid ? 'paid' : 'unpaid';
    } else if (deleting) {
      confirmation.textContent = `Remove ${order.customer}’s order for ${money.format(order.amount)} from the list?`;
      dialog.setAttribute('aria-describedby', confirmation.id);
    } else {
      details.querySelector('[data-order-customer]')!.textContent = order.customer;
      details.querySelector('[data-order-amount]')!.textContent = money.format(order.amount);
      details.querySelector('[data-order-payment]')!.textContent = order.paid ? 'Paid' : 'Unpaid';
    }
    dialog.showModal();
    (editing ? customer : cancel).focus();
  });

  cancel.addEventListener('click', () => dialog.close());
  customer.addEventListener('input', () => customer.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!active || orders.isRefreshing()) return;
    const { action, id } = active;
    if (action === 'edit') {
      const name = customer.value.trim();
      customer.setCustomValidity(name ? '' : 'Enter a customer name.');
      if (!form.reportValidity()) return;
      orders.updateOrder({ id, customer: name, amount: amount.valueAsNumber, paid: payment.value === 'paid' });
      status.textContent = `Order #${id} updated.`;
    } else if (action === 'delete') {
      orders.deleteOrder(id);
      status.textContent = `Order #${id} deleted.`;
    }
    dialog.close();
  });

  dialog.addEventListener('close', () => {
    if (!active) return;
    const { id, action, rowIndex } = active;
    active = null;
    const rows = grid.querySelectorAll<HTMLTableRowElement>('tbody tr[data-row-id]');
    const originalRow = Array.from(rows).find(row => row.dataset.rowId === id);
    const nextRow = rows[Math.min(rowIndex, rows.length - 1)];
    const target = originalRow?.querySelector<HTMLElement>(`button[data-grid-row-action="${action}"]`)
      ?? nextRow?.querySelector<HTMLElement>('button[data-grid-row-action="open"]')
      ?? grid.querySelector<HTMLElement>('.data-grid-viewport');
    target?.focus({ preventScroll: true });
  });
}
