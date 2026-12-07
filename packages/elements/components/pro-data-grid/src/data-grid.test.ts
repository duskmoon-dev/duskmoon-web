import { afterEach, beforeAll, expect, test } from 'bun:test';
import type { RequestToken } from '@duskmoon-dev/data-grid-core';
import type { GridElementConfig, GridElementRequest } from './data-grid.js';
import { ElDmProDataGrid, registerProDataGrid } from './pro-data-grid.js';

beforeAll(registerProDataGrid);
afterEach(() => document.body.replaceChildren());

const config: GridElementConfig = {
  id: 'orders',
  columns: [{ id: 'id', field: 'id', label: 'Order', valueType: 'number' }],
  selectable: true,
  rowActions: [{ name: 'edit', label: 'Edit order', description: 'Update this order.' }],
  defaultState: { query: { pageSize: 2 } },
  pageSizes: [2, 4],
  refreshable: true,
};

const records = Array.from({ length: 6 }, (_, i) => ({ id: i + 1 }));
const query = <T extends HTMLElement = HTMLElement>(el: ElDmProDataGrid, selector: string) =>
  el.shadowRoot.querySelector<T>(selector)!;

async function mount(options = config, rows = records, loading = false) {
  const grid = document.createElement('el-dm-pro-data-grid') as ElDmProDataGrid;
  grid.gridConfig = options;
  grid.loading = loading;
  grid.data = rows;
  document.body.append(grid);
  await Promise.resolve();
  return grid;
}

test('initial loading keeps column titles and only the first page and selected size', async () => {
  const grid = await mount(config, [], true);
  expect(query(grid, 'thead').textContent).toContain('Order');
  expect(grid.shadowRoot.querySelectorAll('tbody [data-skeleton-row]')).toHaveLength(2);
  expect(query(grid, '[aria-current=page]').textContent).toBe('1');
  expect(query<HTMLSelectElement>(grid, '[data-setting=pageSize]').length).toBe(1);
  for (const selector of [
    '[data-page=next]',
    '[data-page=prev]',
    '[data-jump-page]',
    '.grid-summary',
    '[data-refresh]',
    '.data-status',
    '.grid-progress',
  ])
    expect(query(grid, selector).hidden).toBe(true);
});

test('refresh keeps rows and selection, locks actions, and repages the cache', async () => {
  const grid = await mount();
  query<HTMLInputElement>(grid, '[data-select-row]').click();
  grid.loading = true;
  grid.data = [];
  await Promise.resolve();
  expect(query(grid, '.grid-progress').nextElementSibling).toBe(query(grid, '.data-viewport'));
  expect(query(grid, '.grid-progress').hidden).toBe(false);
  expect(query<HTMLInputElement>(grid, '[data-select-row]').checked).toBe(true);
  for (const selector of [
    '[data-select-page]',
    '[data-select-row]',
    '[data-row-action]',
    '[data-refresh]',
  ])
    expect(query<HTMLButtonElement>(grid, selector).disabled).toBe(true);
  expect(query(grid, '.grid-summary').textContent).toContain('1–2 of 6');
  query<HTMLButtonElement>(grid, '[data-page=next]').click();
  expect(query(grid, '[data-row-id]').dataset.rowId).toBe('3');
  expect(query(grid, '.grid-summary').textContent).toContain('3–4 of 6');
  const size = query<HTMLSelectElement>(grid, '[data-setting=pageSize]');
  expect(size.disabled).toBe(false);
  size.value = '4';
  size.dispatchEvent(new Event('change', { bubbles: true }));
  expect(grid.shadowRoot.querySelectorAll('[data-row-id]')).toHaveLength(4);
  grid.loading = false;
  grid.data = records;
  expect(query<HTMLInputElement>(grid, '[data-select-row]').disabled).toBe(false);
});

test('centered empty and error states expose custom messages and named action slots', async () => {
  const grid = await mount({ ...config, tools: false, title: 'Orders' }, []);
  grid.emptyText = 'No orders yet.';
  const button = document.createElement('button');
  button.slot = 'empty-actions';
  grid.append(button);
  await Promise.resolve();
  expect(query(grid, '[data-grid-title]').textContent).toBe('Orders');
  expect(query(grid, '[data-tools-query]').hidden).toBe(true);
  expect(query(grid, '.data-status p').textContent).toBe('No orders yet.');
  expect(query<HTMLSlotElement>(grid, 'slot[name=empty-actions]').assignedElements()).toEqual([
    button,
  ]);
  grid.errorText = 'Order service unavailable.';
  await Promise.resolve();
  expect(query(grid, '.data-status [role=alert]').textContent).toBe('Order service unavailable.');
  expect(query(grid, 'slot[name=error-actions]')).toBeTruthy();
  expect(query(grid, '.data-status svg')).toBeTruthy();
});

test('server refresh keeps the previous confirmed page and rejects outdated responses', async () => {
  const grid = document.createElement('el-dm-pro-data-grid') as ElDmProDataGrid;
  grid.gridConfig = { ...config, mode: 'server' };
  let request!: RequestToken;
  grid.addEventListener('grid-request', (event) => {
    request = (event as CustomEvent<GridElementRequest>).detail.request;
  });
  document.body.append(grid);
  await Promise.resolve();
  await Promise.resolve();
  const first = request;
  expect(
    grid.applyGridResult({ request, rows: records.slice(0, 2), rowCount: 6, revision: 1 }),
  ).toBe(true);
  query<HTMLButtonElement>(grid, '[data-page=next]').click();
  await Promise.resolve();
  expect(query(grid, '.grid-progress').hidden).toBe(false);
  expect(query(grid, '[data-row-id]').dataset.rowId).toBe('1');
  expect(grid.applyGridResult({ request: first, revision: 2, rows: [], rowCount: 0 })).toBe(false);
  expect(
    grid.applyGridResult({ request, revision: 0, loading: true, rows: [], hasNextPage: true }),
  ).toBe(true);
  expect(query(grid, '[data-row-id]').dataset.rowId).toBe('1');
  expect(
    grid.applyGridResult({ request, rows: records.slice(2, 4), rowCount: 6, revision: 1 }),
  ).toBe(true);
  expect(query(grid, '[data-row-id]').dataset.rowId).toBe('3');
  expect(query(grid, '.grid-progress').hidden).toBe(true);
});

test('toolbar actions keep their labels, primary and danger styles, and emit their name', async () => {
  const grid = await mount({
    ...config,
    toolbarActions: [
      { name: 'delete', label: 'Delete', danger: true, disabled: true },
      { name: 'add', label: 'Add order', description: 'Create an order.', primary: true },
    ],
  });
  const calls: string[] = [];
  grid.addEventListener('grid-toolbar-action', (event) =>
    calls.push((event as CustomEvent).detail.action),
  );
  const add = query<HTMLButtonElement>(grid, '[data-toolbar-actions] > [data-primary]');
  expect(add.getAttribute('aria-label')).toBe('Add order');
  expect(add.dataset.hint).toBe('Create an order.');
  query<HTMLButtonElement>(grid, '[data-danger]').click();
  add.click();
  expect(calls).toEqual(['add']);
});

test('density changes resize structural tracks and recalculate the pinned edges', async () => {
  const grid = await mount({
    ...config,
    columns: [
      { ...config.columns[0], pin: 'left' },
      { id: 'name', field: 'name', label: 'Name', valueType: 'text' },
      { id: 'total', field: 'total', label: 'Total', valueType: 'number', pin: 'right' },
    ],
    rowActions: ['open', 'edit', 'delete'].map((name) => ({
      name,
      label: name,
      description: name,
    })),
  });
  grid.dispatchGridAction({ type: 'density', density: 'compact' });
  expect(query(grid, 'col:first-child').style.width).toBe('40px');
  expect(query(grid, 'col:last-child').style.width).toBe('96px');
  expect(query(grid, 'td[data-column-id=id]').style.left).toBe('40px');
  expect(query(grid, 'td[data-column-id=total]').style.right).toBe('96px');
  grid.dispatchGridAction({ type: 'density', density: 'default' });
  expect(query(grid, 'td[data-column-id=id]').style.left).toBe('56px');
  expect(query(grid, 'th[data-column-id=total]').style.right).toBe('140px');

  const viewport = query(grid, '.data-viewport');
  const table = query(grid, 'table');
  const bounds = (left: number, right: number): DOMRect =>
    ({ left, right, width: right - left, top: 0, bottom: 80, height: 80 }) as DOMRect;
  Object.defineProperty(viewport, 'clientWidth', { value: 350 });
  viewport.getBoundingClientRect = () => bounds(0, 350);
  let left = 0;
  table.getBoundingClientRect = () => bounds(left, 700 + left);
  viewport.dispatchEvent(new Event('scroll'));
  expect(viewport.hasAttribute('data-overflow-left')).toBe(false);
  expect(viewport.hasAttribute('data-overflow-right')).toBe(true);
  left = -350;
  viewport.dispatchEvent(new Event('scroll'));
  expect(viewport.hasAttribute('data-overflow-left')).toBe(true);
  expect(viewport.hasAttribute('data-overflow-right')).toBe(false);
});
