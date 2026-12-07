import { attachDataGridHints } from '@duskmoon-dev/core/data-grid/hints';
import { mountDateTimePicker, type DateTimePickerController, type DateTimeRangeValue } from '@duskmoon-dev/core/date-time-picker';
import { initOrderPagination } from './data-grid-pagination';
import { initDataGridPinning } from './data-grid-pinning';

interface LedgerEntry {
  id: string;
  row: HTMLTableRowElement;
  fields: Record<string, string>;
}

type Sort = { column: string; direction: 'ascending' | 'descending' };
type Changes = Record<string, string>;
type LedgerFilters = { customer: string; min: string; max: string; placed: DateTimeRangeValue | null };
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const amountOf = (entry: LedgerEntry) => Number(entry.fields.Amount.replace(/[$,]/g, ''));

function readEntries(table: HTMLTableElement) {
  return Array.from(table.tBodies).flatMap(body => Array.from(body.rows, row => ({
    id: row.dataset.rowId!,
    row,
    fields: Object.fromEntries(Array.from(row.cells)
      .filter(cell => cell.dataset.gridColumn !== 'select')
      .map(cell => [cell.dataset.gridColumn!, cell.textContent.trim()])),
  })));
}

function writeFields(entry: LedgerEntry, changes: Changes) {
  Object.assign(entry.fields, changes);
  for (const cell of entry.row.cells) {
    const column = cell.dataset.gridColumn!;
    if (!(column in changes)) continue;
    const value = changes[column];
    if (column === 'Payment') {
      const badge = cell.querySelector('.badge')!;
      badge.textContent = value;
      badge.classList.toggle('badge-success', value === 'Paid');
      badge.classList.toggle('badge-neutral', value !== 'Paid');
    } else {
      cell.textContent = value;
    }
  }
}

export function setupLedger(grid: HTMLElement) {
  const viewport = grid.querySelector<HTMLElement>('.data-grid-viewport')!;
  const table = viewport.querySelector('table')!;
  const body = table.tBodies[0];
  const selectPage = table.querySelector<HTMLInputElement>('[name="select-page"]')!;
  const selectedCount = grid.querySelector<HTMLElement>('[data-grid-selected-count]')!;
  const refresh = grid.querySelector<HTMLButtonElement>('[data-grid-refresh]')!;
  const status = grid.querySelector<HTMLElement>('[data-grid-refresh-status]')!;
  const keyword = grid.querySelector<HTMLInputElement>('[data-ledger-search]')!;
  const advanced = grid.querySelector<HTMLFormElement>('[data-ledger-advanced-form]')!;
  const queryInfo = grid.querySelector<HTMLElement>('[data-ledger-query-info]')!;
  const queryHint = grid.querySelector<HTMLElement>('#order-ledger-query-details-hint .tooltip-rich-description')!;
  const multiSort = grid.querySelector<HTMLInputElement>('[name="multi-sort"]')!;
  const empty = grid.querySelector<HTMLElement>('[data-ledger-empty]')!;
  const selected = new Set<string>();
  const edited = new Map<string, Changes>();
  const added = new Map<string, LedgerEntry>();
  const deleted = new Set<string>();
  let entries = readEntries(table);
  let matches = entries;
  let nextId = Math.max(...entries.map(entry => Number(entry.id))) + 1;
  let filters: LedgerFilters = { customer: '', min: '', max: '', placed: null };
  let sorts: Sort[] = [];
  const rowTemplate = entries[0].row.cloneNode(true) as HTMLTableRowElement;
  for (const section of Array.from(table.tBodies).slice(1)) section.remove();
  const applyPins = initDataGridPinning(grid)!;

  function updateSelection() {
    const inputs = body.querySelectorAll<HTMLInputElement>('input[name="selected-order"]');
    const busy = grid.hasAttribute('data-refreshing');
    let checked = 0;
    for (const input of inputs) {
      input.checked = selected.has(input.value);
      input.disabled = busy;
      input.closest('tr')!.classList.toggle('table-row-selected', input.checked);
      if (input.checked) checked++;
    }
    selectPage.checked = inputs.length > 0 && checked === inputs.length;
    selectPage.indeterminate = checked > 0 && checked < inputs.length;
    selectPage.disabled = busy || inputs.length === 0;
    selectedCount.textContent = `${selected.size} selected`;
    for (const button of grid.querySelectorAll<HTMLButtonElement>('[data-ledger-action]')) {
      if (busy || (button.hasAttribute('data-grid-requires-selection') && !selected.size)) {
        button.setAttribute('aria-disabled', 'true');
      } else {
        button.removeAttribute('aria-disabled');
      }
    }
  }

  const visibility = Array.from(grid.querySelectorAll<HTMLInputElement>('[data-ledger-visible]'));
  function applyLayout() {
    const hidden = new Set(visibility.filter(input => !input.checked).map(input => input.dataset.ledgerVisible));
    for (const cell of table.querySelectorAll<HTMLElement>('[data-grid-column]')) {
      cell.hidden = hidden.has(cell.dataset.gridColumn);
    }
    applyPins();
  }

  let previousOffset = 0;
  let previousSize = body.rows.length;
  const render = initOrderPagination(grid, () => matches.length, (offset, size) => {
    const page = matches.slice(offset, offset + size);
    body.replaceChildren(...page.map(entry => entry.row));
    empty.hidden = page.length > 0;
    viewport.style.setProperty('--dm-data-grid-visible-rows', String(Math.min(20, page.length)));
    if (offset !== previousOffset || size !== previousSize) viewport.scrollTop = 0;
    previousOffset = offset;
    previousSize = size;
    applyLayout();
    updateSelection();
  });

  function query(page?: number, focusEntry?: LedgerEntry) {
    const text = keyword.value.trim().toLowerCase();
    const customerText = filters.customer.toLowerCase();
    matches = entries.filter(entry =>
      (!text || Object.values(entry.fields).some(value => value.toLowerCase().includes(text)))
      && entry.fields.Customer.toLowerCase().includes(customerText)
      && (!filters.min || amountOf(entry) >= Number(filters.min))
      && (!filters.max || amountOf(entry) <= Number(filters.max))
      && (!filters.placed || (entry.fields.Placed >= filters.placed[0] && entry.fields.Placed <= filters.placed[1])));
    if (sorts.length) matches.sort((a, b) => {
      for (const { column, direction } of sorts) {
        const difference = column === 'Amount' ? amountOf(a) - amountOf(b)
          : collator.compare(a.fields[column], b.fields[column]);
        if (difference) return direction === 'ascending' ? difference : -difference;
      }
      return 0;
    });
    const conditions = [
      ...(text ? [`Keywords: ${keyword.value.trim()}`] : []),
      ...(customerText ? [`Customer: ${filters.customer}`] : []),
      ...(filters.min ? [`Minimum amount: ${money.format(Number(filters.min))}`] : []),
      ...(filters.max ? [`Maximum amount: ${money.format(Number(filters.max))}`] : []),
      ...(filters.placed ? [`Placed: ${filters.placed[0]} – ${filters.placed[1]}`] : []),
      ...sorts.map(sort => `${sort.column} ${sort.direction}`),
    ];
    const summary = conditions.length ? conditions : ['No active filters or sorting.'];
    queryHint.textContent = summary.join(' · ');
    queryInfo.replaceChildren(...summary.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
    if (focusEntry) {
      const index = matches.indexOf(focusEntry);
      if (index >= 0) page = Math.floor(index / previousSize) + 1;
    }
    render(page);
    if (page === 1) viewport.scrollTop = 0;
  }

  keyword.addEventListener('input', () => query(1));
  const advancedInput = (name: string) => advanced.elements.namedItem(name) as HTMLInputElement;
  const minInput = advancedInput('min-amount');
  const maxInput = advancedInput('max-amount');
  const advancedPopover = advanced.closest<HTMLElement>('[popover]')!;
  const placedHost = advanced.querySelector<HTMLElement>('[data-ledger-placed-picker]')!;
  let placedPicker: DateTimePickerController | undefined;
  advancedPopover.addEventListener('beforetoggle', event => {
    if ((event as ToggleEvent).newState === 'closed') {
      placedPicker?.destroy();
      placedPicker = undefined;
      return;
    }
    advancedInput('advanced-keyword').value = keyword.value;
    advancedInput('customer').value = filters.customer;
    minInput.value = filters.min;
    maxInput.value = filters.max;
    maxInput.setCustomValidity('');
    placedPicker = mountDateTimePicker(placedHost, {
      mode: 'date',
      range: true,
      size: 'sm',
      defaultValue: filters.placed,
      startInput: { label: 'Placed from', placeholder: 'Start date' },
      endInput: { label: 'Placed through', placeholder: 'End date' },
      presets: [{ label: 'Jan 2–3, 2026', value: ['2026-01-02', '2026-01-03'] }],
    });
  });
  advanced.addEventListener('input', () => maxInput.setCustomValidity(''));
  advanced.addEventListener('submit', event => {
    event.preventDefault();
    maxInput.setCustomValidity(minInput.value && maxInput.value && maxInput.valueAsNumber < minInput.valueAsNumber
      ? 'Maximum amount must be at least the minimum amount.' : '');
    if (!advanced.reportValidity()) return;
    keyword.value = advancedInput('advanced-keyword').value;
    const dates = placedPicker?.value;
    filters = {
      customer: advancedInput('customer').value.trim(), min: minInput.value, max: maxInput.value,
      placed: dates && typeof dates !== 'string' ? dates : null,
    };
    query(1);
    advancedPopover.hidePopover();
  });

  function updateSort() {
    for (const button of table.querySelectorAll<HTMLButtonElement>('button[data-ledger-sort]')) {
      const index = sorts.findIndex(sort => sort.column === button.dataset.ledgerSort);
      const sort = sorts[index];
      const header = button.closest('th')!;
      if (index === 0) header.setAttribute('aria-sort', sort.direction);
      else header.removeAttribute('aria-sort');
      button.setAttribute('aria-label', sort
        ? `Sort by ${sort.column}, ${sort.direction}, priority ${index + 1}`
        : `Sort by ${button.dataset.ledgerSort}`);
      button.querySelector('.table-sort-icon')!.textContent = !sort ? '↕' : sort.direction === 'ascending' ? '↑' : '↓';
    }
    query(1);
  }
  table.tHead!.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-ledger-sort]') : null;
    if (!button) return;
    const column = button.dataset.ledgerSort!;
    const criteria = multiSort.checked ? sorts.slice() : sorts.filter(sort => sort.column === column);
    const index = criteria.findIndex(sort => sort.column === column);
    if (index < 0) criteria.push({ column, direction: 'ascending' });
    else if (criteria[index].direction === 'ascending') criteria[index] = { column, direction: 'descending' };
    else criteria.splice(index, 1);
    sorts = criteria;
    updateSort();
  });
  multiSort.addEventListener('change', () => {
    if (!multiSort.checked) sorts = sorts.slice(0, 1);
    updateSort();
  });

  body.addEventListener('change', event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.name !== 'selected-order') return;
    if (input.checked) selected.add(input.value);
    else selected.delete(input.value);
    updateSelection();
  });
  selectPage.addEventListener('change', () => {
    for (const row of body.rows) {
      if (selectPage.checked) selected.add(row.dataset.rowId!);
      else selected.delete(row.dataset.rowId!);
    }
    updateSelection();
  });
  setupDisplay(grid, table, visibility, applyLayout);

  setupActions(grid, () => entries.filter(entry => selected.has(entry.id)), (action, targets, changes) => {
    if (action === 'delete') {
      for (const target of targets) {
        deleted.add(target.id);
        added.delete(target.id);
        edited.delete(target.id);
        selected.delete(target.id);
      }
      entries = entries.filter(entry => !deleted.has(entry.id));
      query();
    } else if (action === 'edit') {
      for (const target of targets) {
        writeFields(target, changes);
        edited.set(target.id, { ...edited.get(target.id), ...changes });
      }
      query();
    } else {
      const id = String(nextId++);
      const row = rowTemplate.cloneNode(true) as HTMLTableRowElement;
      row.dataset.rowId = id;
      const input = row.querySelector<HTMLInputElement>('input')!;
      input.value = id;
      input.setAttribute('aria-label', `Select order ${id}`);
      const entry = { id, row, fields: {} };
      writeFields(entry, {
        Order: `#${id}`, Placed: new Date().toISOString().slice(0, 10), Channel: 'Manual',
        'Ship to': '—', Warehouse: '—', Shipping: '—', Items: '1', Reference: '—', ...changes,
      });
      added.set(id, entry);
      entries.push(entry);
      query(undefined, entry);
    }
    status.textContent = action === 'add' ? 'Order added.' : `${targets.length} ${targets.length === 1 ? 'order' : 'orders'} ${action === 'edit' ? 'updated' : 'deleted'}.`;
  });

  refresh.addEventListener('click', async () => {
    if (grid.hasAttribute('data-refreshing')) return;
    grid.setAttribute('data-refreshing', '');
    refresh.setAttribute('aria-disabled', 'true');
    body.setAttribute('aria-busy', 'true');
    status.textContent = 'Refreshing orders…';
    updateSelection();
    try {
      const response = await fetch(location.href, { cache: 'no-cache' });
      if (!response.ok) throw new Error('Could not load the ledger.');
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      const source = page.querySelector<HTMLTableElement>('[data-grid-id="order-ledger"] table');
      if (!source?.tBodies.length) throw new Error('The order ledger is missing.');
      entries = readEntries(source).filter(entry => !deleted.has(entry.id) && !added.has(entry.id));
      for (const entry of entries) {
        const changes = edited.get(entry.id);
        if (changes) writeFields(entry, changes);
      }
      entries.push(...added.values());
      const ids = new Set(entries.map(entry => entry.id));
      for (const id of selected) if (!ids.has(id)) selected.delete(id);
      nextId = Math.max(nextId, ...entries.map(entry => Number(entry.id) + 1));
      query();
      status.textContent = 'Orders refreshed.';
    } catch {
      status.textContent = 'Orders could not be refreshed. Try again.';
    } finally {
      grid.removeAttribute('data-refreshing');
      refresh.removeAttribute('aria-disabled');
      body.removeAttribute('aria-busy');
      updateSelection();
    }
  });

  const resize = new ResizeObserver(() => {
    const scrollbarSize = `${viewport.offsetHeight - viewport.clientHeight}px`;
    if (viewport.style.getPropertyValue('--dm-data-grid-scrollbar-size') !== scrollbarSize) {
      viewport.style.setProperty('--dm-data-grid-scrollbar-size', scrollbarSize);
    }
  });
  resize.observe(viewport);
  const detachHints = attachDataGridHints(grid);
  document.addEventListener('astro:before-swap', () => {
    placedPicker?.destroy();
    resize.disconnect();
    detachHints();
  }, { once: true });
  updateSort();
}

function setupDisplay(grid: HTMLElement, table: HTMLTableElement, visibility: HTMLInputElement[], layout: () => void) {
  const form = grid.querySelector<HTMLFormElement>('[data-ledger-settings-form]')!;
  const density = form.elements.namedItem('density') as HTMLSelectElement;
  const font = form.elements.namedItem('font-size') as HTMLSelectElement;
  const pinControls = new Map(Array.from(form.querySelectorAll<HTMLSelectElement>('[data-grid-pin-column]'),
    input => [input.dataset.gridPinColumn, input]));
  const widths = new Map(Array.from(form.querySelectorAll<HTMLInputElement>('[data-ledger-width]'),
    input => [input.dataset.ledgerWidth, input]));
  const cols = new Map(Array.from(table.querySelectorAll<HTMLTableColElement>('col[data-grid-column]'),
    col => [col.dataset.gridColumn, col]));
  const defaultWidths = new Map(Array.from(cols, ([name, col]) => [name, col.style.width]));
  const savedPins = new Map<string, string>();

  function measureWidths() {
    for (const header of table.tHead!.rows[0].cells) {
      const input = widths.get(header.dataset.gridColumn);
      if (input && !header.hidden) input.value = String(Math.round(header.getBoundingClientRect().width));
    }
  }
  function display() {
    grid.classList.remove('table-compact', 'table-comfortable', 'table-font-12', 'table-font-13', 'table-font-14');
    if (density.value !== 'default') grid.classList.add(`table-${density.value}`);
    grid.classList.add(`table-font-${font.value}`);
  }

  grid.querySelector('.data-grid-settings-trigger')!.addEventListener('click', measureWidths);
  density.addEventListener('change', display);
  font.addEventListener('change', display);
  for (const input of visibility) {
    input.addEventListener('change', () => {
      const name = input.dataset.ledgerVisible!;
      const pin = pinControls.get(name)!;
      if (!input.checked && visibility.every(control => !control.checked)) input.checked = true;
      if (!input.checked) {
        savedPins.set(name, pin.value);
        pin.value = 'none';
      } else if (savedPins.has(name)) {
        pin.value = savedPins.get(name)!;
        savedPins.delete(name);
      }
      pin.disabled = !input.checked;
      const width = widths.get(name);
      if (width) width.disabled = !input.checked;
      layout();
      measureWidths();
    });
  }
  for (const [name, input] of widths) {
    input.addEventListener('change', () => {
      if (!input.reportValidity()) return;
      cols.get(name)!.style.width = input.value ? `${input.valueAsNumber}px` : defaultWidths.get(name)!;
      layout();
      measureWidths();
    });
  }
  form.addEventListener('reset', () => {
    queueMicrotask(() => {
      savedPins.clear();
      for (const control of pinControls.values()) control.disabled = false;
      for (const input of widths.values()) input.disabled = false;
      for (const [name, col] of cols) col.style.width = defaultWidths.get(name)!;
      display();
      layout();
      measureWidths();
      (form.elements.namedItem('multi-sort') as HTMLInputElement).dispatchEvent(new Event('change'));
    });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    form.closest('dialog')?.close();
  });
}

type Action = 'add' | 'edit' | 'delete';

function setupActions(
  grid: HTMLElement,
  selection: () => LedgerEntry[],
  commit: (action: Action, targets: LedgerEntry[], changes: Changes) => void,
) {
  const dialog = grid.querySelector<HTMLDialogElement>('#order-ledger-action-dialog')!;
  const form = dialog.querySelector('form')!;
  const fields = form.querySelector('fieldset')!;
  const customer = form.elements.namedItem('customer') as HTMLInputElement;
  const amount = form.elements.namedItem('amount') as HTMLInputElement;
  const payment = form.elements.namedItem('payment') as HTMLSelectElement;
  const description = dialog.querySelector<HTMLElement>('[data-ledger-action-description]')!;
  const title = dialog.querySelector('h3')!;
  const submit = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
  let action: Action = 'add';
  let targets: LedgerEntry[] = [];

  grid.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-ledger-action]') : null;
    if (!button) return;
    if (button.getAttribute('aria-disabled') === 'true' || grid.hasAttribute('data-refreshing')) {
      event.preventDefault();
      return;
    }
    const key = button.dataset.ledgerAction;
    if (key !== 'add' && key !== 'edit' && key !== 'delete') return;
    event.preventDefault();
    action = key;
    targets = key === 'add' ? [] : selection();
    if (key !== 'add' && !targets.length) return;
    const bulk = targets.length > 1;
    const deleting = key === 'delete';
    const target = targets[0];
    const name = bulk ? `${targets.length} selected orders` : `order #${target?.id}`;
    fields.hidden = fields.disabled = deleting;
    description.hidden = !deleting && !bulk;
    description.textContent = deleting ? `Remove ${name} from the ledger?` : bulk ? 'Leave a field blank to keep its current value.' : '';
    customer.required = amount.required = !bulk;
    payment.options[0].hidden = !bulk;
    customer.setCustomValidity('');
    customer.value = key === 'edit' && !bulk ? target.fields.Customer : '';
    amount.value = key === 'edit' && !bulk ? String(amountOf(target)) : '';
    payment.value = key === 'add' ? 'Unpaid' : bulk ? '' : target.fields.Payment;
    title.textContent = key === 'add' ? 'Add order' : `${deleting ? 'Delete' : 'Edit'} ${name}`;
    submit.textContent = deleting ? 'Delete' : key === 'add' ? 'Add order' : 'Save';
    submit.classList.toggle('btn-error', deleting);
    submit.classList.toggle('btn-primary', !deleting);
    button.closest<HTMLElement>('[popover]:popover-open')?.hidePopover();
    dialog.showModal();
    (deleting ? form.querySelector<HTMLButtonElement>('button[command="close"]')! : customer).focus();
  });
  form.addEventListener('input', () => customer.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (grid.hasAttribute('data-refreshing')) return;
    const changes: Changes = {};
    if (action !== 'delete') {
      if (customer.value.trim()) changes.Customer = customer.value.trim();
      if (amount.value) changes.Amount = money.format(amount.valueAsNumber);
      if (payment.value) changes.Payment = payment.value;
      if (customer.value && !changes.Customer) customer.setCustomValidity('Enter a customer name.');
      else if (!Object.keys(changes).length) customer.setCustomValidity('Enter at least one change.');
      if (!form.reportValidity()) return;
    }
    commit(action, targets, changes);
    dialog.close();
  });
}
