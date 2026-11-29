import {
  register,
  type ElDmProDataGrid,
  type GridElementColumn,
  type GridElementRequest,
  type Row,
} from '@duskmoon-dev/el-pro-data-grid';
import {
  createGridModel,
  createGridDefaults,
  mapServerSorting,
} from '@duskmoon-dev/data-grid-core';

register();

const teams = ['Engineering', 'Operations', 'Design', 'Research'];
const rows: Row[] = Array.from({ length: 1000 }, (_, index) => ({
  id: String(index + 1),
  name: index % 2 === 0 ? `李 Employee ${index + 1}` : `Employee ${index + 1}`,
  team: teams[index % teams.length],
  active: index % 5 !== 0,
  score: (index * 17) % 100,
  joined: `2026-${String(1 + (index % 12)).padStart(2, '0')}-01`,
}));

function cellLink(value: unknown, _row: Row, id: string) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = String(value);
  element.addEventListener('click', () => {
    document.querySelector('#v1-selection')!.textContent = `Opened record ${id}`;
  });
  return element;
}

const columns: GridElementColumn[] = [
  {
    id: 'employee',
    field: 'name',
    label: 'Employee',
    valueType: 'text',
    width: 220,
    searchable: true,
    filter: {},
    sort: { serverField: 'name' },
    hideable: false,
    pin: 'left',
    renderCell: cellLink,
  },
  {
    id: 'team',
    field: 'team',
    label: 'Team',
    valueType: 'enum',
    searchable: true,
    sort: { serverField: 'team' },
    filter: { control: 'enum', options: teams.map((team) => ({ label: team, value: team })) },
  },
  {
    id: 'score',
    field: 'score',
    label: 'Score',
    valueType: 'number',
    align: 'right',
    filter: {},
    sort: { serverField: 'score', directions: ['desc', 'asc'] },
  },
  { id: 'active', field: 'active', label: 'Active', valueType: 'boolean', filter: {} },
  {
    id: 'joined',
    field: 'joined',
    label: 'Joined',
    valueType: 'date',
    filter: {},
    sort: { serverField: 'joined' },
  },
];

const local = document.querySelector<ElDmProDataGrid>('#grid-v1-local')!;
local.gridConfig = {
  id: 'employees-local',
  label: 'Local employees',
  columns,
  selectable: true,
  defaultState: { view: { density: 'compact', fontSize: 12 } },
};
local.data = rows;
let view: ReturnType<ElDmProDataGrid['getViewSnapshot']>;
document.querySelector('#v1-save')!.addEventListener('click', () => {
  view = local.getViewSnapshot();
  document.querySelector('#v1-selection')!.textContent = 'Saved view';
});
document.querySelector('#v1-restore')!.addEventListener('click', () => {
  if (view) {
    local.restoreViewSnapshot(view);
    document.querySelector('#v1-selection')!.textContent = 'Restored view';
  }
});

const virtual = document.querySelector<ElDmProDataGrid>('#grid-v1-virtual')!;
virtual.gridConfig = {
  id: 'employees-virtual',
  label: 'Virtual employees',
  columns,
  pagination: false,
  virtual: { height: 280, overscan: 4 },
};
virtual.data = rows;

const remote = document.querySelector<ElDmProDataGrid>('#grid-v1-server')!;
remote.gridConfig = {
  id: 'employees-server',
  label: 'Server employees',
  columns,
  selectable: true,
  mode: 'server',
  searchMode: 'submit',
  virtual: { height: 250 },
};
const serverColumns = [
  ...columns,
  {
    id: 'record-id',
    field: 'id',
    label: 'Record ID',
    valueType: 'number' as const,
    accessor: (row: Row) => Number(row.id),
    sort: {},
  },
];
const getRowId = (row: Row) => String(row.id);
const defaults = createGridDefaults(serverColumns);
const simulator = createGridModel({ columns: serverColumns, rows, getRowId, state: defaults });
const allowedSortingFields = new Set(['name', 'team', 'score', 'joined']);
const columnForField = new Map(serverColumns.map((column) => [column.field, column.id]));
let failOnce = true;
remote.addEventListener('grid-request', (event) => {
  const { request, query } = (event as CustomEvent<GridElementRequest>).detail;
  const sorting = mapServerSorting(query, columns, allowedSortingFields).map(
    ({ field, direction }) => ({
      columnId: columnForField.get(field)!,
      direction,
    }),
  );
  simulator.update({
    columns: serverColumns,
    rows,
    getRowId,
    state: {
      ...defaults,
      query: { ...query, sorting: [...sorting, { columnId: 'record-id', direction: 'asc' }] },
    },
  });
  const page = simulator.snapshot();
  const error =
    query.keyword === 'retry' && failOnce ? 'The data source is unavailable.' : undefined;
  if (error) failOnce = false;
  setTimeout(
    () =>
      remote.applyGridResult({
        request,
        revision: 0,
        rows: error ? [] : page.rows.map((row) => row.original),
        hasNextPage: page.hasNextPage,
        error,
      }),
    query.keyword === 'slow' ? 1200 : 250,
  );
});
