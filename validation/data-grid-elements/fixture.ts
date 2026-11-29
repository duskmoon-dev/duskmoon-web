import '@duskmoon-dev/elements/el-pro-data-grid/register';
import '@duskmoon-dev/el-pro-data-grid/register';
import {
  ElDmProDataGrid,
  ElDmGridColumn,
  ElDmGridColumnGroup,
  ElDmGridSearch,
  ElDmGridFilter,
  ElDmGridFilterChips,
  ElDmGridColumnSettings,
  SortEngine,
  FilterEngine,
  VirtualScroller,
  type GridElementColumn,
  type GridElementConfig,
  type Row,
} from '@duskmoon-dev/el-pro-data-grid';
import * as aggregateGrid from '@duskmoon-dev/elements/el-pro-data-grid';
import { BaseElement } from '@duskmoon-dev/el-base';
import type { GridAction } from '@duskmoon-dev/data-grid-core';

const grid = document.querySelector<ElDmProDataGrid>('el-dm-pro-data-grid')!;
if (!(grid instanceof ElDmProDataGrid)) throw new Error('Register and root exports disagree');
for (const [tag, name, element] of [
  ['el-dm-pro-data-grid', 'ElDmProDataGrid', ElDmProDataGrid],
  ['el-dm-grid-column', 'ElDmGridColumn', ElDmGridColumn],
  ['el-dm-grid-column-group', 'ElDmGridColumnGroup', ElDmGridColumnGroup],
  ['el-dm-grid-search', 'ElDmGridSearch', ElDmGridSearch],
  ['el-dm-grid-filter', 'ElDmGridFilter', ElDmGridFilter],
  ['el-dm-grid-filter-chips', 'ElDmGridFilterChips', ElDmGridFilterChips],
  ['el-dm-grid-column-settings', 'ElDmGridColumnSettings', ElDmGridColumnSettings],
] as const) {
  if (aggregateGrid[name] !== element || customElements.get(tag) !== element) {
    throw new Error(`Public entries disagree on ${tag}`);
  }
}
if (!(grid instanceof BaseElement)) throw new Error('The grid uses a different BaseElement');

function mount(config: GridElementConfig, rows: Row[]) {
  grid.gridConfig = config;
  grid.data = rows;
}

function action(value: GridAction) {
  grid.dispatchGridAction(value);
}

function large(count: number) {
  let accesses = 0;
  const columns: GridElementColumn[] = Array.from({ length: 12 }, (_, index) => ({
    id: `column-${index}`,
    field: `column${index}`,
    label: `Column ${index + 1}`,
    valueType: (['text', 'number', 'boolean', 'date'] as const)[index % 4],
    width: 125,
    sort: {},
    searchable: index === 0,
    ...(index === 0
      ? {
          accessor: (row: Row) => {
            accesses++;
            return row.column0;
          },
          pin: 'left' as const,
          hideable: false,
        }
      : {}),
  }));
  const rows: Row[] = Array.from({ length: count }, (_, index) => {
    const row: Row = { id: String(index + 1) };
    for (let col = 0; col < 12; col++) {
      const seed = ((index + 1) * 48271 + col * 43) % 2147483647;
      row[`column${col}`] = [
        `Record ${index + 1} · ${seed}`,
        seed % 500,
        seed % 7 === 0,
        `2026-11-${String((seed % 28) + 1).padStart(2, '0')}`,
      ][col % 4];
    }
    return row;
  });
  const start = performance.now();
  mount(
    {
      id: `large-${count}`,
      columns,
      pagination: false,
      selectable: true,
      virtual: { height: 360, overscan: 4 },
    },
    rows,
  );
  return {
    elapsed: performance.now() - start,
    count,
    columns: columns.length,
    accesses: () => accesses,
  };
}

function legacy() {
  grid.gridConfig = undefined;
  grid.columns = [
    { field: 'text', header: 'Text', sortable: true, editable: true },
    { field: 'amount', header: 'Amount', sortable: true, type: 'number' },
  ];
  grid.setAttribute('editable', '');
  grid.style.height = '300px';
  const rows = [
    { id: 'legacy-10', text: 'Ten', amount: 10 },
    { id: 'legacy-2', text: 'Two', amount: 2 },
  ];
  grid.data = rows;
  const sorted = new SortEngine().sort(rows, [{ field: 'amount', direction: 'asc' }], grid.columns);
  const filtered = new FilterEngine().filter(
    sorted,
    { text: { type: 'text', operator: 'contains', value: 'two' } },
    grid.columns,
  );
  const scroller = new VirtualScroller({ rowHeight: 20, viewportHeight: 40, totalRows: 2 });
  return { matches: filtered.map(({ id }) => id), height: scroller.totalContentHeight };
}

Object.assign(window, { grid, mount, action, large, legacy });
