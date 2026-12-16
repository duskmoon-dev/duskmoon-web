import { iconSvg } from '@duskmoon-dev/icons';
import dmMoreHorizontalIcon from '@duskmoon-dev/icons/ui/more-horizontal';
import dmChevronLeftIcon from '@duskmoon-dev/icons/ui/chevron-left';
import dmChevronRightIcon from '@duskmoon-dev/icons/ui/chevron-right';
import dmTableIcon from '@duskmoon-dev/icons/ui/table';
import dmPageJumpIcon from '@duskmoon-dev/icons/ui/page-jump';
import dmRefreshIcon from '@duskmoon-dev/icons/ui/refresh';
import dmSettingsIcon from '@duskmoon-dev/icons/ui/settings';
import {
  clampPageIndex,
  createGridDefaults,
  createGridModel,
  createRequestGate,
  createViewSnapshot,
  gridEvents,
  normalizeView,
  queryKey,
  readViewSnapshot,
  reduceGridState,
  sortDirections,
  validateFilterRule,
  type Column,
  type DataResult,
  type GridAction,
  type GridEvent,
  type GridMode,
  type GridModelInput,
  type GridState,
  type QueryState,
  type RequestToken,
  type SelectionState,
  type ViewSnapshot,
  type ViewState,
} from '@duskmoon-dev/data-grid-core';
import { attachDataGridStickyHeader } from '@duskmoon-dev/core/data-grid/sticky-header';
import { createVirtualWindow } from '@duskmoon-dev/data-grid-core/browser';
import { ColumnSettingsEditor } from './grid-column-settings.js';
import { choice, registerGridFilter } from './grid-filter.js';
import {
  advancedSearchTrigger,
  GridQueryControls,
  queryControlsMarkup,
} from './grid-query-controls.js';
import { ElDmGridSearch, registerGridSearch, type GridSearchMode } from './grid-search.js';
import {
  actionIcon,
  gridIcon,
  GridToolbarActions,
  stateIcon,
  type GridElementToolbarAction,
} from './grid-presentation.js';
import type { Row } from './types.js';

export interface GridElementColumn extends Column<Row> {
  renderCell?: (value: unknown, row: Row, rowId: string) => string | Node;
  renderHeader?: () => string | Node;
  renderFooter?: () => string | Node;
}

export interface GridElementRowAction {
  name: string;
  label: string;
  description: string;
  icon?: Node;
}

export interface GridElementConfig {
  id: string;
  label?: string;
  title?: string;
  tools?: boolean;
  toolbarActions?: readonly GridElementToolbarAction[];
  refreshable?: boolean;
  rowLabel?: string;
  visibleRows?: number;
  schemaVersion?: number;
  columns: readonly GridElementColumn[];
  getRowId?: (row: Row) => string;
  mode?: GridMode;
  pagination?: boolean;
  selectable?: boolean;
  rowActions?: true | readonly GridElementRowAction[];
  multipleSort?: boolean;
  defaultState?: {
    query?: Partial<QueryState>;
    view?: Partial<ViewState>;
    selection?: SelectionState;
  };
  state?: Partial<GridState>;
  searchMode?: GridSearchMode;
  searchDraft?: string;
  debounceMs?: number;
  virtual?: boolean | { height?: number; overscan?: number };
  pageSizes?: readonly number[];
}

export interface GridElementRequest {
  request: RequestToken;
  query: QueryState;
}

type Model = ReturnType<typeof createGridModel<Row>>;
type ModelSnapshot = ReturnType<Model['snapshot']>;
type RowModel = ModelSnapshot['rows'][number];
type ColumnModel = ModelSnapshot['columns'][number];
type FlexibleTrack = { element: HTMLTableColElement; width: number; capacity: number };
const emptyRows: Row[] = [];
const defaultActions: readonly GridElementRowAction[] = [
  { name: 'open', label: 'Open', description: 'View details for this row.' },
];
const largeDataset = 10_000;
let instance = 0;

function pageNumbers(current: number, last: number): (number | null)[] {
  if (last <= 7) return Array.from({ length: last }, (_, index) => index + 1);
  const low = Math.max(2, Math.min(current - 1, last - 4));
  const high = Math.min(last - 1, Math.max(current + 1, 5));
  const pages: (number | null)[] = [1];
  if (low > 2) pages.push(null);
  for (let page = low; page <= high; page++) pages.push(page);
  if (high < last - 1) pages.push(null);
  pages.push(last);
  return pages;
}

function dispatch<T>(target: HTMLElement, type: string, detail: T): void {
  target.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
}

function addContent(element: HTMLElement, content: string | Node): void {
  if (typeof content === 'string') element.textContent = content;
  else element.append(content);
}

/** The virtualizer and style assignments use CSS pixels, even inside CSS zoom. */
function layoutHeight(element: HTMLElement): number {
  const zoom = element.currentCSSZoom;
  return zoom > 0 ? element.getBoundingClientRect().height / zoom : element.offsetHeight;
}

export class DataGridElementRuntime {
  #host: HTMLElement;
  #config: GridElementConfig;
  #rows: readonly Row[];
  #defaults: GridState;
  #initialState: GridElementConfig['defaultState'];
  #local: GridState;
  #state: GridState;
  #columns: Map<string, GridElementColumn>;
  #model: Model;
  #snapshot: ModelSnapshot;
  #requestGate: ReturnType<typeof createRequestGate>;
  #request?: RequestToken;
  #result?: DataResult<Row>;
  #live = true;
  #queryKey?: string;
  #lastControlledView?: ViewState;
  #controlledView?: ViewState;
  #shell: HTMLElement;
  #viewport: HTMLElement;
  #table: HTMLTableElement;
  #probe: HTMLElement;
  #settings: HTMLDialogElement;
  #columnEditor: ColumnSettingsEditor;
  #queryControls: GridQueryControls;
  #toolbar: GridToolbarActions;
  #multiSort = false;
  #virtual?: ReturnType<typeof createVirtualWindow>;
  #rowIds: string[] = [];
  #rowModels?: readonly RowModel[];
  #mounted = new Map<string, { original: Row; element: HTMLTableRowElement }>();
  #observer?: ResizeObserver;
  #detachHeader?: () => void;
  #rowHeight = 38;
  #columnLayout = '';
  #headerLayout = '';
  #baseTableWidth = 0;
  #flexibleTracks: FlexibleTrack[] = [];
  #selection = new Set<string>();
  #selectionIds?: readonly string[];
  #selectionPageIds?: readonly string[];
  #selectedOnPage = 0;
  #rendering = false;
  #pendingQueries: GridAction[] = [];
  #queryFrame?: number;
  #emptyText = 'No data';
  #loading = false;
  #lastPageCorrection?: string;
  #cachedResult?: DataResult<Row>;
  #cachedQuery?: QueryState;
  #errorText = '';
  #touchTimer?: ReturnType<typeof setTimeout>;
  #heldButton?: HTMLButtonElement;
  #helpTrigger?: HTMLButtonElement;
  #helpId = 0;

  constructor(
    host: HTMLElement,
    config: GridElementConfig,
    rows: readonly Row[],
    saved?: GridState,
  ) {
    this.#host = host;
    this.#config = config;
    this.#rows = rows;
    this.#columns = new Map(config.columns.map((column) => [column.id, column]));
    this.#initialState = config.defaultState;
    this.#defaults = createGridDefaults(config.columns, this.#initialState);
    this.#local = saved ? this.#reconcile(saved) : this.#defaults;
    this.#state = this.#effectiveState();
    this.#requestGate = createRequestGate(`${config.id}:${++instance}`);
    this.#model = createGridModel(this.#modelInput());
    this.#snapshot = this.#model.snapshot();

    registerGridSearch();
    registerGridFilter();
    this.#shell = host.ownerDocument.createElement('section');
    this.#shell.className = 'dm-data-grid';
    this.#shell.innerHTML = `
      <div class="grid-tools">
        <strong data-grid-title hidden></strong>
        <div data-tools-query>${queryControlsMarkup}
          <el-dm-grid-search data-integrated>${advancedSearchTrigger}</el-dm-grid-search>
        </div>
        <div data-toolbar-actions hidden role="group" aria-label="Grid actions">
          <button type="button" data-more aria-label="More actions" data-hint="Show actions that do not fit in the toolbar."
            popovertarget="grid-more-actions" aria-haspopup="dialog" aria-expanded="false" hidden>${gridIcon(dmMoreHorizontalIcon)}</button>
          <div id="grid-more-actions" popover="auto" role="dialog" aria-label="More actions"></div>
        </div>
        <span class="tools-separator" aria-hidden="true" hidden></span>
        <button type="button" data-open-settings aria-label="Grid settings" data-hint="Adjust row density, text size, and column layout."
          aria-haspopup="dialog" aria-expanded="false" aria-controls="grid-settings">
          ${iconSvg(dmSettingsIcon, { size: 16 })}
        </button>
        <span role="status" data-query-pending hidden>Updating records…</span>
      </div>
      <dialog id="grid-settings" class="grid-settings" aria-labelledby="grid-settings-title">
        <header>
          <h2 id="grid-settings-title">Grid settings</h2>
        </header>
        <div class="grid-settings-layout">
          <section aria-labelledby="grid-display-title">
            <h3 id="grid-display-title">Display</h3>
            <div class="grid-display-options">
            <label>Density <select data-setting="density">
              <option value="compact">Compact</option>
              <option value="default">Default</option>
              <option value="comfortable">Comfortable</option>
            </select></label>
            <label>Font size <select data-setting="fontSize"></select></label>
            <label class="grid-multi-sort"><input class="checkbox checkbox-sm" type="checkbox" data-multi-sort> Multi-column sorting</label>
            </div>
          </section>
          <section aria-labelledby="grid-columns-title" data-column-editor>
            <h3 id="grid-columns-title">Columns</h3>
            <input type="search" aria-label="Find columns" placeholder="Find columns">
            <div class="settings-labels" aria-hidden="true"><span>Column</span><span>Width (px)</span><span>Pin</span><span>Move</span></div>
            <ul aria-label="Column settings"></ul>
          </section>
        </div>
        <form class="grid-settings-footer" method="dialog">
          <button type="button" data-reset-view>Reset view</button>
          <button type="submit" data-done-settings>Done</button>
        </form>
      </dialog>
      <div class="grid-progress" role="progressbar" aria-label="Refreshing records" hidden></div>
      <div class="data-viewport data-grid-viewport" tabindex="0" aria-label="Data rows">
        <div class="data-row-probe" aria-hidden="true"></div>
        <table><colgroup></colgroup><thead></thead><tbody></tbody><tfoot></tfoot></table>
      </div>
      <div class="data-status" hidden></div>
      <span class="grid-sr-only" role="status" data-loading-status></span>
      <div class="grid-action-help" role="tooltip" popover="manual">
        <strong></strong><span></span>
      </div>
      <footer class="grid-pager">
        <div class="grid-summary" hidden><span data-page-range></span> <span data-selected-summary></span></div>
        <nav class="grid-pager-controls" aria-label="Data grid pagination">
        <button type="button" data-page="prev" aria-label="Previous page" data-hint="Show the preceding page.">
          ${gridIcon(dmChevronLeftIcon)}
        </button>
        <div class="grid-page-numbers"></div>
        <button type="button" data-page="next" aria-label="Next page" data-hint="Show the following page.">
          ${gridIcon(dmChevronRightIcon)}
        </button>
        <label class="grid-size">${gridIcon(dmTableIcon)}<select data-setting="pageSize" aria-label="Rows per page"></select></label>
        <form data-jump-page>${gridIcon(dmPageJumpIcon)}
          <input type="number" min="1" step="1" aria-label="Jump to page" placeholder="Page">
        </form>
        <button type="button" data-refresh aria-label="Refresh records" data-hint="Reload this page and keep your selection.">${gridIcon(dmRefreshIcon)}</button>
        </nav>
      </footer>`;
    this.#viewport = this.#query('.data-viewport');
    this.#table = this.#query('table');
    this.#probe = this.#query('.data-row-probe');
    this.#settings = this.#query('.grid-settings');
    this.#toolbar = new GridToolbarActions(this.#query('.grid-tools'));
    this.#columnEditor = new ColumnSettingsEditor(this.#query('[data-column-editor]'), (action) =>
      this.dispatch(action),
    );
    const search = this.#query<ElDmGridSearch>('el-dm-grid-search');
    this.#queryControls = new GridQueryControls(
      this.#shell,
      () => search.shadowRoot?.querySelector('input')?.value ?? this.#state.query.keyword,
      (action) => this.#scheduleQuery(action),
      (open) => {
        search.suspend(open);
      },
    );
    host.shadowRoot!.replaceChildren(this.#shell);
    for (const button of this.#shell.querySelectorAll<HTMLButtonElement>('button[data-hint]')) {
      button.setAttribute('aria-description', button.dataset.hint!);
    }
    this.#listen();
    if (typeof ResizeObserver !== 'undefined')
      this.#detachHeader = attachDataGridStickyHeader(this.#shell);
    const Observer = host.ownerDocument.defaultView?.ResizeObserver;
    if (Observer) {
      this.#observer = new Observer(() => {
        if (!this.#live) return;
        this.#fillColumns();
        this.#toolbar.fit();
        this.#updateWindow(false);
      });
      this.#observer.observe(this.#query('.grid-tools'));
      this.#observer.observe(this.#probe);
      this.#observer.observe(this.#table.tHead!);
      this.#observer.observe(this.#viewport);
    }
  }

  get state(): GridState {
    return this.#state;
  }
  get config(): GridElementConfig {
    return this.#config;
  }
  get id(): string {
    return this.#config.id;
  }
  get mode(): GridMode {
    return this.#config.mode ?? 'client';
  }
  get selectedRows(): Row[] {
    const rowsById = this.#model.table.getCoreRowModel().rowsById;
    return this.#state.selection.rowIds.flatMap((id) =>
      rowsById[id] ? [rowsById[id].original] : [],
    );
  }

  update(
    config: GridElementConfig,
    rows: readonly Row[],
    loading: boolean,
    emptyText: string,
    errorText = '',
  ): void {
    if (this.#config.rowActions !== config.rowActions) this.#columnLayout = '';
    if (this.#config.columns !== config.columns) {
      this.#columns = new Map(config.columns.map((column) => [column.id, column]));
      const previous = this.#reconcile(this.#defaults);
      this.#defaults = createGridDefaults(config.columns, {
        query: {
          ...previous.query,
          sorting:
            this.#initialState?.query?.sorting === undefined
              ? createGridDefaults(config.columns).query.sorting
              : previous.query.sorting,
        },
        view: previous.view,
        selection: previous.selection,
      });
      this.#local = this.#reconcile(this.#local);
      this.#lastControlledView = undefined;
      this.#columnLayout = '';
      this.#headerLayout = '';
    }
    this.#config = config;
    this.#loading = loading;
    this.#emptyText = emptyText;
    this.#errorText = errorText;
    if (!loading || rows.length) this.#rows = rows;
    this.#refresh();
    if (
      this.mode === 'client' &&
      !this.#locked &&
      this.#config.pagination !== false &&
      this.#snapshot.rowCount !== undefined
    )
      this.#correctPage(this.#snapshot.rowCount);
  }

  dispatch(action: GridAction): void {
    const before = this.#state;
    const next = reduceGridState(before, action, this.#config.columns, this.#defaults);
    if (action.type === 'reset' && (action.scope === 'view' || action.scope === 'all')) {
      this.#multiSort = false;
      this.#query<HTMLInputElement>('[data-multi-sort]').checked = false;
    }
    if (
      action.type === 'search' ||
      (action.type === 'reset' && action.scope !== 'view' && action.scope !== 'selection')
    ) {
      this.#query<ElDmGridSearch>('el-dm-grid-search').resetDraft(next.query.keyword);
    }
    if (before === next) return;
    this.#local = {
      query: this.#config.state?.query ?? next.query,
      view: this.#config.state?.view ?? next.view,
      selection: this.#config.state?.selection ?? next.selection,
    };
    this.#refresh();
    for (const event of gridEvents(before, next, action)) this.#emit(event);
  }

  applyResult(result: DataResult<Row>): boolean {
    if (!this.#live || this.mode !== 'server' || !this.#requestGate.accept(result)) return false;
    this.#result = result;
    if (!result.loading && !result.error) {
      this.#cachedResult = result;
      this.#cachedQuery = this.#state.query;
    }
    this.#refresh();
    if (result.rowCount !== undefined && !result.loading && !result.error) {
      this.#correctPage(result.rowCount);
    }
    return true;
  }

  getViewSnapshot(): ViewSnapshot {
    return createViewSnapshot(this.id, this.#config.schemaVersion ?? 1, this.#state.view);
  }

  restoreView(snapshot: unknown): void {
    const { view } = readViewSnapshot(snapshot, this.id, this.#config.columns);
    this.dispatch({ type: 'restore', view });
  }

  scrollToRow(id: string): void {
    if (this.#virtual) this.#virtual.scrollToRow(id);
    else this.#mounted.get(id)?.element.scrollIntoView({ block: 'nearest' });
  }

  scrollToIndex(index: number): void {
    const id = this.#rowIds[index];
    if (id !== undefined) this.scrollToRow(id);
  }

  setPageSelected(selected: boolean): void {
    if (!this.#config.selectable) return;
    this.dispatch({
      type: 'select',
      rowIds: selected ? this.#rowIds : this.#state.selection.rowIds,
      selected,
    });
  }

  destroy(): void {
    this.#live = false;
    if (this.#settings.open) this.#settings.close();
    this.#queryControls.close();
    this.#toolbar.close();
    clearTimeout(this.#touchTimer);
    this.#hideActionHelp();
    if (this.#queryFrame !== undefined)
      this.#host.ownerDocument.defaultView?.cancelAnimationFrame(this.#queryFrame);
    this.#pendingQueries = [];
    this.#observer?.disconnect();
    this.#detachHeader?.();
    this.#virtual?.destroy();
    this.#requestGate.destroy();
    this.#shell.remove();
  }

  #query<T extends HTMLElement>(selector: string): T {
    return this.#shell.querySelector<T>(selector)!;
  }

  get #rowActions(): readonly GridElementRowAction[] {
    const actions = this.#config.rowActions;
    return actions === true ? defaultActions : (actions ?? []);
  }

  get #selectionWidth(): number {
    if (!this.#config.selectable) return 0;
    return this.#state.view.density === 'compact' ? 40 : 56;
  }

  get #actionWidth(): number {
    const length = this.#rowActions.length;
    if (!length) return 0;
    return this.#state.view.density === 'compact'
      ? Math.max(64, 24 + length * 24)
      : Math.max(112, 32 + length * 36);
  }

  #effectiveState(): GridState {
    const { state } = this.#config;
    if (state?.view !== this.#lastControlledView) {
      this.#lastControlledView = state?.view;
      this.#controlledView = state?.view
        ? normalizeView(state.view, this.#config.columns)
        : undefined;
    }
    return {
      query: state?.query ?? this.#local.query,
      view: this.#controlledView ?? this.#local.view,
      selection: state?.selection ?? this.#local.selection,
    };
  }

  #reconcile(state: GridState): GridState {
    const filters = state.query.filters.filter((rule) => {
      const column = this.#columns.get(rule.columnId);
      if (!column) return false;
      try {
        validateFilterRule(rule, column);
        return true;
      } catch {
        return false;
      }
    });
    const sorting = state.query.sorting.filter((rule) => {
      const column = this.#columns.get(rule.columnId);
      return column && sortDirections(column).includes(rule.direction);
    });
    return {
      query: { ...state.query, filters, sorting },
      view: normalizeView(state.view, [...this.#columns.values()]),
      selection: state.selection,
    };
  }

  #rowKey?: string;
  #fallbackRowId?: (row: Row) => string;

  get #pending(): boolean {
    return this.#loading || (this.mode === 'server' && (!this.#result || !!this.#result.loading));
  }

  get #error(): string {
    return this.#errorText || this.#result?.error || '';
  }

  get #initial(): boolean {
    return (
      this.#pending &&
      !this.#error &&
      !this.#snapshot.rows.length &&
      !this.#cachedResult &&
      !this.#rows.length
    );
  }

  get #locked(): boolean {
    return this.#pending || !!this.#error;
  }

  #modelInput(): GridModelInput<Row> {
    const key = this.#host.getAttribute('row-key') || 'id';
    if (!this.#fallbackRowId || this.#rowKey !== key) {
      this.#rowKey = key;
      this.#fallbackRowId = (row: Row) => {
        const id = row[key];
        return typeof id === 'string' || typeof id === 'number' ? String(id) : '';
      };
    }
    const result = this.#result;
    const page =
      !result || (result.loading && !result.rows.length) ? (this.#cachedResult ?? result) : result;
    return {
      columns: this.#config.columns,
      rows: this.mode === 'client' ? this.#rows : (page?.rows ?? emptyRows),
      getRowId: this.#config.getRowId ?? this.#fallbackRowId,
      state: this.#state,
      mode: this.mode,
      pagination: this.mode === 'server' || this.#config.pagination !== false,
      rowCount: page?.rowCount,
      hasNextPage: page?.hasNextPage ?? false,
    };
  }

  #beginRequest(): void {
    this.#result = undefined;
    this.#request = this.#requestGate.begin(this.#state.query);
    const request = this.#request;
    queueMicrotask(() => {
      if (this.#live && this.#request === request) {
        dispatch<GridElementRequest>(this.#host, 'grid-request', {
          request,
          query: this.#state.query,
        });
      }
    });
  }

  #correctPage(rowCount: number): void {
    const pageIndex = clampPageIndex(this.#state.query, rowCount);
    if (pageIndex === this.#state.query.pageIndex) {
      this.#lastPageCorrection = undefined;
      return;
    }
    const correction = JSON.stringify([this.#queryKey, pageIndex]);
    if (this.#lastPageCorrection === correction) return;
    this.#lastPageCorrection = correction;
    this.dispatch({ type: 'page', pageIndex });
  }

  #refresh(): void {
    if (!this.#live) return;
    this.#state = this.#effectiveState();
    const key = queryKey(this.#state.query);
    const queryChanged = key !== this.#queryKey;
    this.#queryKey = key;
    if (queryChanged && this.mode === 'server') this.#beginRequest();
    this.#model.update(this.#modelInput());
    this.#snapshot = this.#model.snapshot();
    if (this.#rowModels !== this.#snapshot.rows) {
      this.#rowModels = this.#snapshot.rows;
      this.#rowIds = this.#rowModels.map((row) => row.id);
    }
    this.#updatePageSelection();
    this.#rendering = true;
    try {
      this.#renderControls();
      this.#renderHeader();
      this.#updateWindow(queryChanged);
      this.#renderStatus();
      this.#renderRows();
    } finally {
      this.#rendering = false;
    }
  }

  #emit(event: GridEvent): void {
    dispatch(this.#host, 'grid-change', event);
  }

  #listen(): void {
    const settingsTrigger = this.#query<HTMLButtonElement>('[data-open-settings]');
    settingsTrigger.addEventListener('click', () => {
      if (this.#settings.open) return;
      this.#queryControls.close();
      this.#hideActionHelp();
      this.#settings.showModal();
      settingsTrigger.setAttribute('aria-expanded', 'true');
      this.#columnEditor.focusSearch();
    });
    this.#settings.addEventListener('close', () => {
      settingsTrigger.setAttribute('aria-expanded', 'false');
      if (this.#live) settingsTrigger.focus({ preventScroll: true });
    });
    this.#settings.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      this.#settings.close();
    });
    this.#query<HTMLFormElement>('[data-jump-page]').addEventListener('submit', (event) => {
      event.preventDefault();
      const input = this.#query<HTMLInputElement>('[data-jump-page] input');
      if (
        input.disabled ||
        !Number.isSafeInteger(input.valueAsNumber) ||
        input.valueAsNumber < 1 ||
        input.valueAsNumber > Number(input.max)
      )
        return;
      const pageIndex = input.valueAsNumber - 1;
      this.dispatch({ type: 'page', pageIndex });
      input.value = String(this.#state.query.pageIndex + 1);
    });
    this.#query<HTMLInputElement>('[data-jump-page] input').addEventListener('change', (event) => {
      const input = event.currentTarget as HTMLInputElement;
      if (
        Number.isSafeInteger(input.valueAsNumber) &&
        input.valueAsNumber >= 1 &&
        input.valueAsNumber <= Number(input.max)
      )
        this.dispatch({ type: 'page', pageIndex: input.valueAsNumber - 1 });
      input.value = String(this.#state.query.pageIndex + 1);
    });
    this.#shell.addEventListener('grid-control', (event) => {
      event.stopPropagation();
      const action = (event as CustomEvent<GridAction>).detail;
      if (action.type === 'reset' && action.scope !== 'view' && action.scope !== 'selection') {
        this.#scheduleQuery(action);
      } else if (
        ['filter', 'removeFilter', 'clearFilters', 'keyword', 'removeSort'].includes(action.type)
      ) {
        this.#scheduleQuery(action);
      } else this.dispatch(action);
    });
    this.#shell.addEventListener('search-submit', (event) => {
      event.stopPropagation();
      this.#scheduleQuery({
        type: 'keyword',
        keyword: (event as CustomEvent<{ keyword: string }>).detail.keyword,
      });
    });
    this.#shell.addEventListener('change', (event) => {
      const control = event.target as HTMLSelectElement;
      if (control.dataset.setting === 'density') {
        this.dispatch({ type: 'density', density: control.value as ViewState['density'] });
      }
      if (control.matches('[data-multi-sort]'))
        this.#multiSort = (control as unknown as HTMLInputElement).checked;
      if (control.dataset.setting === 'fontSize' || control.dataset.setting === 'pageSize') {
        const size = Number(control.value);
        this.dispatch(
          control.dataset.setting === 'fontSize'
            ? { type: 'fontSize', fontSize: size }
            : { type: 'pageSize', pageSize: size },
        );
      }
      if (control.matches('[data-select-page]'))
        this.dispatch({
          type: 'select',
          rowIds: this.#rowIds,
          selected: (control as unknown as HTMLInputElement).checked,
        });
      if (control.matches('[data-select-row]')) {
        const input = control as unknown as HTMLInputElement;
        this.dispatch({
          type: 'select',
          rowIds: [input.dataset.selectRow!],
          selected: input.checked,
        });
      }
    });
    this.#shell.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
      if (!button || button.disabled) return;
      if (button.dataset.toolbarAction !== undefined) {
        if (button.getAttribute('aria-disabled') === 'true' || this.#locked) return;
        if (button.closest('#grid-more-actions')) {
          this.#toolbar.close();
          this.#query('[data-more]').focus();
        }
        dispatch(this.#host, 'grid-toolbar-action', { action: button.dataset.toolbarAction });
      }
      if (button.hasAttribute('data-refresh')) {
        if (this.mode === 'server') {
          this.#beginRequest();
          this.#refresh();
        }
        dispatch(this.#host, 'grid-refresh', { query: this.#state.query });
      }
      if (button.dataset.sortId !== undefined) {
        this.#scheduleQuery({
          type: 'sort',
          columnId: button.dataset.sortId,
          multi:
            this.#config.multipleSort !== false &&
            (this.#multiSort || (event as MouseEvent).shiftKey),
        });
      }
      if (button.matches('[data-reset-view]')) this.dispatch({ type: 'reset', scope: 'view' });
      if (button.dataset.rowAction !== undefined && !this.#locked) {
        const row = button.closest<HTMLTableRowElement>('tr[data-row-id]');
        if (row)
          this.#emit({ type: 'row', rowId: row.dataset.rowId!, action: button.dataset.rowAction });
        this.#hideActionHelp();
      }
      if (button.dataset.page) {
        const target = button.dataset.page;
        this.dispatch({
          type: 'page',
          pageIndex:
            target === 'next'
              ? this.#state.query.pageIndex + 1
              : target === 'prev'
                ? this.#state.query.pageIndex - 1
                : Number(target) - 1,
        });
      }
      if (button.matches('[data-retry]')) {
        this.#beginRequest();
        this.#refresh();
      }
      if (button.matches('[data-clear]')) this.#scheduleQuery({ type: 'clearFilters' });
    });
    this.#table.addEventListener('dblclick', (event) => {
      const row = (event.target as HTMLElement).closest<HTMLTableRowElement>('[data-row-id]');
      if (row && !this.#locked)
        this.#emit({ type: 'row', rowId: row.dataset.rowId!, action: 'activate' });
    });
    this.#table.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') this.#hideActionHelp();
      const row = (event.target as HTMLElement).closest<HTMLTableRowElement>('[data-row-id]');
      if (row && !this.#locked && row === event.target && event.key === 'Enter') {
        this.#emit({ type: 'row', rowId: row.dataset.rowId!, action: 'activate' });
      }
    });
    const hintButton = (event: Event) =>
      (event.target as Element).closest<HTMLButtonElement>('[data-hint]');
    this.#shell.addEventListener('pointerdown', (event) => {
      this.#heldButton = undefined;
      if (event.pointerType === 'mouse') return;
      const button = hintButton(event);
      if (!button || button.disabled) return;
      clearTimeout(this.#touchTimer);
      this.#touchTimer = setTimeout(() => {
        this.#heldButton = button;
        this.#showActionHelp(button);
      }, 500);
    });
    for (const event of ['pointerup', 'pointercancel', 'pointerleave'])
      this.#shell.addEventListener(event, () => clearTimeout(this.#touchTimer));
    this.#shell.addEventListener(
      'click',
      (event) => {
        if (this.#heldButton && hintButton(event) === this.#heldButton) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.#heldButton = undefined;
        } else this.#hideActionHelp();
      },
      true,
    );
    this.#shell.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') this.#hideActionHelp();
    });
    for (const event of ['pointerover', 'focusin'])
      this.#shell.addEventListener(event, (e) => {
        if (event === 'pointerover' && (e as PointerEvent).pointerType === 'touch') return;
        const button = hintButton(e);
        if (button && !button.disabled) this.#showActionHelp(button);
      });
    for (const event of ['pointerout', 'focusout'])
      this.#shell.addEventListener(event, (e) => {
        const related = (e as MouseEvent | FocusEvent).relatedTarget as Node | null;
        if (this.#helpTrigger && !this.#helpTrigger.contains(related)) this.#hideActionHelp();
      });
    this.#viewport.addEventListener(
      'scroll',
      () => {
        this.#hideActionHelp();
        this.#updatePinShadows();
      },
      { passive: true },
    );
  }

  #showActionHelp(button: HTMLButtonElement): void {
    if (this.#helpTrigger === button) return;
    this.#hideActionHelp();
    const popup = this.#query('.grid-action-help');
    popup.querySelector('strong')!.textContent = button.getAttribute('aria-label');
    popup.querySelector('span')!.textContent = button.dataset.hint ?? '';
    const anchor = getComputedStyle(button).getPropertyValue('anchor-name').trim();
    if (anchor && anchor !== 'none') popup.style.setProperty('position-anchor', anchor);
    else {
      popup.style.removeProperty('position-anchor');
      button.style.setProperty('anchor-name', '--grid-action-anchor');
    }
    this.#helpTrigger = button;
    popup.showPopover?.();
  }

  #hideActionHelp(): void {
    if (!this.#helpTrigger) return;
    this.#helpTrigger.style.removeProperty('anchor-name');
    this.#helpTrigger = undefined;
    this.#query('.grid-action-help').hidePopover?.();
  }

  #scheduleQuery(action: GridAction): void {
    const window = this.#host.ownerDocument.defaultView;
    if (!window || this.mode === 'server' || this.#rows.length < largeDataset) {
      this.dispatch(action);
      return;
    }
    this.#pendingQueries.push(action);
    this.#renderStatus();
    if (this.#queryFrame !== undefined) return;
    // Leave a rendering opportunity between scheduling and full-table work.
    // The draft and pending status can paint before TanStack derives rows.
    this.#queryFrame = window.requestAnimationFrame(() => {
      this.#queryFrame = window.requestAnimationFrame(() => {
        this.#queryFrame = undefined;
        if (!this.#live) return;
        const actions = this.#pendingQueries;
        this.#pendingQueries = [];
        for (const pending of actions) this.dispatch(pending);
        this.#renderStatus();
      });
    });
  }

  #updatePageSelection(): void {
    const ids = this.#state.selection.rowIds;
    if (ids !== this.#selectionIds) {
      this.#selection = new Set(ids);
    } else if (this.#rowIds === this.#selectionPageIds) return;
    this.#selectionIds = ids;
    this.#selectionPageIds = this.#rowIds;
    this.#selectedOnPage = this.#selection.size
      ? this.#rowIds.reduce((count, id) => count + Number(this.#selection.has(id)), 0)
      : 0;
  }

  #renderControls(): void {
    const { columns, virtual, selectable, mode, pagination } = this.#config;
    const { view, query } = this.#state;
    this.#shell.dataset.density = view.density;
    this.#shell.style.setProperty('--grid-font-size', `${view.fontSize / 16}rem`);
    this.#shell.toggleAttribute('data-virtual', !!virtual);
    if (virtual)
      this.#viewport.style.height = `${typeof virtual === 'object' ? (virtual.height ?? 360) : 360}px`;
    else this.#viewport.style.removeProperty('height');
    const search = this.#query<ElDmGridSearch>('el-dm-grid-search');
    search.label = `Search ${this.#config.rowLabel ?? 'records'}`;
    search.value = query.keyword;
    search.draft = this.#config.searchDraft;
    search.mode = this.#config.searchMode ?? 'debounce';
    search.debounceMs = this.#config.debounceMs ?? 250;
    this.#queryControls.update(columns, query, this.#result?.facets);
    this.#columnEditor.update(columns, view);
    this.#query('.grid-multi-sort').hidden =
      this.#config.multipleSort === false ||
      columns.filter((column) => sortDirections(column).length).length < 2;
    this.#query<HTMLInputElement>('[data-multi-sort]').checked = this.#multiSort;
    this.#query<HTMLSelectElement>('[data-setting=density]').value = view.density;
    this.#renderChoices(this.#query('[data-setting=fontSize]'), [12, 13, 14], view.fontSize);
    const title = this.#query('[data-grid-title]');
    title.textContent = this.#config.title ?? '';
    title.hidden = !this.#config.title;
    const showTools = this.#config.tools !== false;
    this.#query('[data-tools-query]').hidden = !showTools;
    this.#query('[data-open-settings]').hidden = !showTools;
    this.#query('.tools-separator').hidden = !showTools || !this.#config.toolbarActions?.length;
    this.#query('.grid-tools').hidden =
      !showTools && title.hidden && !this.#config.toolbarActions?.length;
    this.#toolbar.update(this.#config.toolbarActions, this.#locked);
    this.#shell.toggleAttribute('data-scroll-rows', !!this.#config.visibleRows && !virtual);
    this.#viewport.style.setProperty('--grid-visible-rows', String(this.#config.visibleRows ?? 20));
    this.#query('.grid-pager').hidden =
      (mode !== 'server' && pagination === false) ||
      !!this.#error ||
      (!this.#pending && !this.#snapshot.rows.length && !query.pageIndex);
    this.#renderPager();
    this.#table.setAttribute('aria-label', this.#config.label ?? 'Data grid');
    this.#table.setAttribute(
      'aria-colcount',
      String(this.#snapshot.columns.length + Number(!!selectable) + Number(this.#actionWidth > 0)),
    );
    const rowCount = this.#snapshot.rowCount;
    this.#table.setAttribute(
      'aria-rowcount',
      this.#initial || rowCount === undefined ? '-1' : String(rowCount + 1),
    );
  }

  #renderPager(): void {
    const { pageIndex, pageSize } = this.#state.query;
    const { pageCount, hasPreviousPage, hasNextPage } = this.#snapshot;
    const initial = this.#initial;
    const current = initial ? 1 : pageIndex + 1;
    const last = initial ? 1 : pageCount === undefined ? undefined : Math.max(1, pageCount);
    const numbers = this.#query('.grid-page-numbers');
    const key = `${current}:${last}`;
    if (numbers.dataset.pageKey !== key) {
      numbers.dataset.pageKey = key;
      numbers.innerHTML =
        last === undefined
          ? `<span aria-current="page"><span class="grid-sr-only">Page </span>${current}</span>`
          : pageNumbers(current, last)
              .map((page) =>
                page === null
                  ? '<span aria-hidden="true">…</span>'
                  : `<button type="button" data-page="${page}" aria-label="Page ${page}"${page === current ? ' aria-current="page"' : ''}>${page}</button>`,
              )
              .join('');
    }
    for (const button of numbers.querySelectorAll<HTMLButtonElement>('button'))
      button.disabled = initial;
    const previous = this.#query<HTMLButtonElement>('[data-page=prev]');
    const next = this.#query<HTMLButtonElement>('[data-page=next]');
    previous.hidden = next.hidden = initial;
    previous.disabled = !hasPreviousPage;
    next.disabled = !hasNextPage;
    const size = this.#query<HTMLSelectElement>('[data-setting=pageSize]');
    this.#renderChoices(
      size,
      initial ? [pageSize] : (this.#config.pageSizes ?? [10, 20, 50, 100]),
      pageSize,
    );
    size.disabled = initial;
    this.#query('[data-jump-page]').hidden = initial;
    const jump = this.#query<HTMLInputElement>('[data-jump-page] input');
    jump.max = String(last ?? current + Number(hasNextPage));
    if (jump.dataset.page !== String(current)) {
      jump.value = jump.dataset.page = String(current);
    }
    const total = this.#snapshot.rowCount;
    const previousPage =
      this.#cachedQuery && this.mode === 'server' && this.#pending && !this.#result?.rows.length;
    const offset = previousPage
      ? this.#cachedQuery!.pageIndex * this.#cachedQuery!.pageSize
      : pageIndex * pageSize;
    this.#query('.grid-summary').hidden = initial;
    this.#query('[data-page-range]').textContent =
      `${this.#snapshot.rows.length ? offset + 1 : 0}–${offset + this.#snapshot.rows.length}${total === undefined ? '' : ` of ${total}`}`;
    this.#query('[data-selected-summary]').textContent = this.#config.selectable
      ? `· ${this.#selection.size} selected`
      : '';
    const refresh = this.#query<HTMLButtonElement>('[data-refresh]');
    refresh.hidden = initial || (!this.#config.refreshable && !this.#pending);
    refresh.disabled = this.#pending;
    refresh.setAttribute('aria-label', `Refresh ${this.#config.rowLabel ?? 'records'}`);
  }

  #renderChoices(select: HTMLSelectElement, options: readonly number[], current: number): void {
    const sizes = Array.from(new Set([...options, current])).sort((a, b) => a - b);
    const values = sizes.join(',');
    if (select.dataset.values !== values) {
      select.innerHTML = sizes.map((size) => choice(String(size), size)).join('');
      select.dataset.values = values;
    }
    select.value = String(current);
  }

  #renderStatus(): void {
    const computing = this.#pendingQueries.length > 0;
    const error = this.#error;
    const refreshing = this.#pending && !this.#initial && !error;
    this.#query('[data-query-pending]').hidden = !computing;
    this.#table.setAttribute('aria-busy', String(this.#pending || computing));
    this.#shell.toggleAttribute('data-refreshing', refreshing);
    this.#query('.grid-progress').hidden = !refreshing;
    this.#query('[data-loading-status]').textContent = this.#initial
      ? 'Loading records…'
      : refreshing
        ? 'Refreshing records…'
        : '';
    const status = this.#query('.data-status');
    const filtered = !!(this.#state.query.keyword || this.#state.query.filters.length);
    const message =
      error ||
      (!this.#pending && !this.#snapshot.rows.length
        ? filtered
          ? 'No matching records.'
          : this.#emptyText
        : '');
    status.hidden = !message;
    this.#table.tFoot!.hidden = !!message || this.#initial;
    const state = error ? 'error' : filtered ? 'filtered' : 'empty';
    if (message && status.dataset.state !== state) {
      status.dataset.state = state;
      const fallback =
        error && this.mode === 'server'
          ? '<button type="button" data-retry>Retry</button>'
          : !error && filtered
            ? '<button type="button" data-clear>Clear search and filters</button>'
            : '';
      status.innerHTML = `${stateIcon(!!error)}<p role="${error ? 'alert' : 'status'}"></p><slot name="${error ? 'error-actions' : 'empty-actions'}">${fallback}</slot>`;
    }
    if (message) status.querySelector('p')!.textContent = message;
  }

  #renderHeader(): void {
    const { columns } = this.#snapshot;
    const selectable = this.#config.selectable;
    const selectionWidth = this.#selectionWidth;
    const actionWidth = this.#actionWidth;
    const widths = columns.map((column) => [column.id, column.getSize(), column.getIsPinned()]);
    const layout = JSON.stringify([selectionWidth, actionWidth, widths]);
    const colgroup = this.#query('colgroup');
    const headerChanged = layout !== this.#columnLayout;
    if (headerChanged) {
      this.#columnLayout = layout;
      colgroup.innerHTML = `${selectable ? `<col style="width:${selectionWidth}px">` : ''}${columns.map((column) => `<col style="width:${column.getSize()}px">`).join('')}${actionWidth ? `<col style="width:${actionWidth}px">` : ''}`;
      this.#baseTableWidth = columns.reduce(
        (width, column) => width + column.getSize(),
        selectionWidth + actionWidth,
      );
      const naturalWidths = new Map(
        normalizeView({}, this.#config.columns).columns.map(({ id, width }) => [id, width]),
      );
      this.#flexibleTracks = columns
        .flatMap((column, index) => {
          const spec = this.#columns.get(column.id)!;
          const width = column.getSize();
          const capacity = (spec.maxWidth ?? Infinity) - width;
          if (
            column.getIsPinned() ||
            spec.width !== undefined ||
            spec.resizable === false ||
            width !== naturalWidths.get(column.id) ||
            capacity <= 0
          )
            return [];
          return [
            {
              element: colgroup.children[index + Number(!!selectable)] as HTMLTableColElement,
              width,
              capacity,
            },
          ];
        })
        .sort((a, b) => a.capacity - b.capacity);
      this.#fillColumns();
      this.#mounted.clear();
      this.#renderFooter();
    }
    const headerLayout = JSON.stringify([layout, this.#state.query.sorting]);
    if (headerLayout !== this.#headerLayout) {
      this.#headerLayout = headerLayout;
      const prevFocus = this.#host.shadowRoot!.activeElement as HTMLElement | null;
      const sortFocus = prevFocus?.dataset.sortId;
      const selectFocus = prevFocus?.matches('[data-select-page]');
      const thead = this.#table.tHead!;
      thead.replaceChildren();
      const tr = thead.insertRow();
      tr.setAttribute('aria-rowindex', '1');
      if (selectable) {
        const selector = this.#host.ownerDocument.createElement('th');
        selector.scope = 'col';
        selector.innerHTML =
          '<div class="data-heading data-selection"><input class="checkbox checkbox-sm" type="checkbox" data-select-page aria-label="Select current page"></div>';
        this.#pin(selector, 'left', 0);
        tr.append(selector);
      }
      for (const column of columns) {
        const spec = this.#columns.get(column.id)!;
        const index = this.#state.query.sorting.findIndex((item) => item.columnId === column.id);
        const direction = this.#state.query.sorting[index]?.direction;
        const th = this.#host.ownerDocument.createElement('th');
        th.scope = 'col';
        th.dataset.columnId = column.id;
        if (index === 0)
          th.setAttribute('aria-sort', direction === 'asc' ? 'ascending' : 'descending');
        this.#applyPin(th, column);
        const heading = this.#host.ownerDocument.createElement('div');
        heading.className = 'data-heading';
        if (sortDirections(spec).length > 0) {
          const sort = this.#host.ownerDocument.createElement('button');
          sort.className = 'data-sort';
          sort.type = 'button';
          sort.dataset.sortId = column.id;
          sort.setAttribute(
            'aria-label',
            `Sort ${spec.label}${direction ? `, ${direction === 'asc' ? 'ascending' : 'descending'} priority ${index + 1}` : ''}`,
          );
          const customHeader = spec.renderHeader?.();
          if (customHeader !== undefined) {
            const label = this.#host.ownerDocument.createElement('span');
            addContent(label, customHeader);
            heading.append(label);
            if (!direction) sort.textContent = '↕';
          } else sort.textContent = spec.label;
          if (direction)
            sort.append(
              ` ${direction === 'asc' ? '↑' : '↓'}${this.#state.query.sorting.length > 1 ? index + 1 : ''}`,
            );
          heading.append(sort);
        } else addContent(heading, spec.renderHeader?.() ?? spec.label);
        th.append(heading);
        tr.append(th);
      }
      if (actionWidth) {
        const actions = this.#host.ownerDocument.createElement('th');
        actions.scope = 'col';
        actions.dataset.columnId = '$action';
        actions.innerHTML = '<div class="data-heading data-actions">Actions</div>';
        this.#pin(actions, 'right', 0);
        tr.append(actions);
      }
      if (selectFocus)
        thead.querySelector<HTMLInputElement>('[data-select-page]')?.focus({ preventScroll: true });
      if (sortFocus !== undefined) {
        const restored = Array.from(thead.querySelectorAll('button')).find(
          (button) => button.dataset.sortId === sortFocus,
        );
        (restored ?? this.#viewport).focus({ preventScroll: true });
      }
    }
    const selector = this.#table.tHead!.querySelector<HTMLInputElement>('[data-select-page]');
    if (selector) {
      const selected = this.#selectedOnPage;
      selector.checked = selected > 0 && selected === this.#rowIds.length;
      selector.indeterminate = selected > 0 && selected < this.#rowIds.length;
      selector.disabled = this.#locked || this.#rowIds.length === 0;
    }
  }

  #fillColumns(): void {
    let space = Math.max(0, this.#viewport.clientWidth - this.#baseTableWidth);
    let width = this.#baseTableWidth;
    for (const [index, track] of this.#flexibleTracks.entries()) {
      const growth = Math.min(track.capacity, space / (this.#flexibleTracks.length - index));
      track.element.style.width = `${track.width + growth}px`;
      space -= growth;
      width += growth;
    }
    this.#table.style.width = `${width}px`;
    this.#updatePinShadows();
  }

  #updatePinShadows(): void {
    const viewport = this.#viewport;
    const left =
      viewport.getBoundingClientRect().left + viewport.clientLeft * (viewport.currentCSSZoom || 1);
    const right = left + viewport.clientWidth * (viewport.currentCSSZoom || 1);
    const bounds = this.#table.getBoundingClientRect();
    if (this.#config.visibleRows)
      viewport.style.setProperty(
        '--grid-scrollbar-size',
        `${viewport.offsetHeight - viewport.clientHeight}px`,
      );
    viewport.toggleAttribute(
      'data-overflow-left',
      viewport.clientWidth > 0 && bounds.left < left - 1,
    );
    viewport.toggleAttribute(
      'data-overflow-right',
      viewport.clientWidth > 0 && bounds.right > right + 1,
    );
  }

  #renderFooter(): void {
    const footer = this.#table.tFoot!;
    footer.replaceChildren();
    if (!this.#snapshot.columns.some((column) => this.#columns.get(column.id)?.renderFooter))
      return;
    const row = footer.insertRow();
    if (this.#config.selectable) this.#pin(row.insertCell(), 'left', 0);
    for (const column of this.#snapshot.columns) {
      const cell = row.insertCell();
      this.#applyPin(cell, column);
      const content = this.#cellContent(column);
      addContent(
        content.firstElementChild as HTMLElement,
        this.#columns.get(column.id)!.renderFooter?.() ?? '',
      );
      cell.append(content);
    }
    if (this.#actionWidth) this.#pin(row.insertCell(), 'right', 0);
  }

  #updateWindow(resetScroll: boolean): void {
    const virtual = this.#config.virtual;
    if (!virtual) {
      this.#virtual?.destroy();
      this.#virtual = undefined;
      if (resetScroll) this.#viewport.scrollTop = 0;
      this.#shell.style.removeProperty('--grid-used-row-height');
      return;
    }
    this.#rowHeight = layoutHeight(this.#probe) || this.#rowHeight;
    this.#shell.style.setProperty('--grid-used-row-height', `${this.#rowHeight}px`);
    const headerHeight = layoutHeight(this.#table.tHead!);
    const options = {
      rowIds: this.#rowIds,
      rowHeight: this.#rowHeight,
      overscan: typeof virtual === 'object' ? virtual.overscan : undefined,
      scrollMargin: headerHeight,
      scrollPaddingStart: headerHeight,
    };
    if (this.#virtual) this.#virtual.update(options, { resetScroll });
    else
      this.#virtual = createVirtualWindow(this.#viewport, options, () => {
        if (this.#live && !this.#rendering) this.#renderRows();
      });
  }

  #applyPin(element: HTMLElement, column: ColumnModel): void {
    const pinned = column.getIsPinned();
    if (pinned === 'left')
      this.#pin(element, 'left', column.getStart('left') + this.#selectionWidth);
    if (pinned === 'right')
      this.#pin(element, 'right', column.getAfter('right') + this.#actionWidth);
  }

  #pin(element: HTMLElement, side: 'left' | 'right', offset: number): void {
    element.dataset.pinned = side;
    element.style[side] = `${offset}px`;
  }

  #cellContent(column: ColumnModel): HTMLDivElement {
    const content = this.#host.ownerDocument.createElement('div');
    content.className = 'data-cell';
    const spec = this.#columns.get(column.id)!;
    if (spec.align) content.dataset.align = spec.align;
    if (spec.wrap) content.dataset.wrap = '';
    content.append(this.#host.ownerDocument.createElement('span'));
    return content;
  }

  #renderRow(row: RowModel): HTMLTableRowElement {
    const tr = this.#host.ownerDocument.createElement('tr');
    tr.dataset.rowId = row.id;
    tr.tabIndex = 0;
    if (this.#config.selectable) {
      const td = tr.insertCell();
      this.#pin(td, 'left', 0);
      td.innerHTML =
        '<div class="data-cell data-selection"><input class="checkbox checkbox-sm" type="checkbox"></div>';
      const checkbox = td.querySelector<HTMLInputElement>('input')!;
      checkbox.dataset.selectRow = row.id;
      checkbox.setAttribute('aria-label', `Select row ${row.id}`);
    }
    for (const column of this.#snapshot.columns) {
      const td = tr.insertCell();
      td.dataset.columnId = column.id;
      this.#applyPin(td, column);
      const value = row.getValue(column.id);
      const spec = this.#columns.get(column.id)!;
      const content = this.#cellContent(column);
      addContent(
        content.firstElementChild as HTMLElement,
        spec.renderCell?.(value, row.original, row.id) ?? String(value ?? ''),
      );
      td.append(content);
    }
    if (this.#actionWidth) this.#renderActions(tr.insertCell());
    return tr;
  }

  #renderActions(cell: HTMLTableCellElement): void {
    cell.dataset.columnId = '$action';
    this.#pin(cell, 'right', 0);
    const document = this.#host.ownerDocument;
    const content = document.createElement('div');
    content.className = 'data-cell data-actions';
    for (const action of this.#rowActions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.rowAction = action.name;
      button.setAttribute('aria-label', action.label);
      button.dataset.hint = action.description;
      button.toggleAttribute('data-danger', action.name === 'delete');
      const description = document.createElement('span');
      description.id = `grid-action-description-${++this.#helpId}`;
      description.textContent = action.description;
      description.className = 'grid-sr-only';
      button.setAttribute('aria-describedby', description.id);
      if (action.icon) button.append(action.icon.cloneNode(true));
      else button.innerHTML = actionIcon(action.name);
      content.append(button, description);
    }
    cell.append(content);
  }

  #spacer(name: string, size: number): HTMLTableRowElement {
    const body = this.#table.tBodies[0];
    let tr = body.querySelector<HTMLTableRowElement>(`[data-spacer=${name}]`);
    if (!tr) {
      tr = this.#host.ownerDocument.createElement('tr');
      tr.dataset.spacer = name;
      tr.setAttribute('aria-hidden', 'true');
      tr.insertCell();
    }
    const cell = tr.cells[0];
    cell.colSpan = Math.max(
      1,
      this.#snapshot.columns.length +
        Number(!!this.#config.selectable) +
        Number(this.#actionWidth > 0),
    );
    cell.style.height = `${Math.max(0, size)}px`;
    tr.hidden = size <= 0;
    return tr;
  }

  #renderRows(): void {
    const body = this.#table.tBodies[0];
    if (this.#initial || this.#error) {
      this.#mounted.clear();
      const columns = Math.max(
        1,
        this.#snapshot.columns.length +
          Number(!!this.#config.selectable) +
          Number(!!this.#actionWidth),
      );
      const count = this.#initial ? this.#state.query.pageSize : 0;
      const key = JSON.stringify([columns, count, !!this.#config.selectable, !!this.#actionWidth]);
      if (body.dataset.skeleton !== key) {
        body.dataset.skeleton = key;
        body.innerHTML = Array.from(
          { length: count },
          (_, row) =>
            `<tr aria-hidden="true" data-skeleton-row>${Array.from(
              { length: columns },
              (_, column) => {
                const control =
                  (this.#config.selectable && column === 0) ||
                  (this.#actionWidth && column === columns - 1);
                return `<td><div class="data-cell"><span class="grid-skeleton${control ? ' grid-skeleton-control' : ''}" style="width:${control ? '1rem' : 55 + ((row + column * 2) % 5) * 7 + '%'}"></span></div></td>`;
              },
            ).join('')}</tr>`,
        ).join('');
      }
      return;
    }
    delete body.dataset.skeleton;
    const range = this.#virtual?.snapshot();
    const items = range?.items ?? this.#snapshot.rows.map((_, index) => ({ index }));
    const first = range?.items[0];
    const last = range?.items.at(-1);
    const top = this.#spacer('top', first?.start ?? 0);
    const bottom = this.#spacer(
      'bottom',
      range ? range.totalSize - (last ? last.start + last.size : 0) : 0,
    );
    const active = this.#host.shadowRoot!.activeElement as HTMLElement | null;
    const activeId = active?.closest<HTMLTableRowElement>('[data-row-id]')?.dataset.rowId;
    const next = new Map<string, { original: Row; element: HTMLTableRowElement }>();
    const desired = [top];
    const offset =
      this.#config.pagination !== false || this.mode === 'server'
        ? this.#state.query.pageIndex * this.#state.query.pageSize
        : 0;
    for (const { index } of items) {
      const row = this.#snapshot.rows[index];
      if (!row) continue;
      const existing = this.#mounted.get(row.id);
      const element = existing?.original === row.original ? existing.element : this.#renderRow(row);
      element.setAttribute('aria-rowindex', String(index + offset + 2));
      element.dataset.parity = (index + offset) % 2 === 0 ? 'odd' : 'even';
      const checkbox = element.querySelector<HTMLInputElement>('[data-select-row]');
      if (checkbox) {
        checkbox.disabled = this.#locked;
        checkbox.checked = this.#selection.has(row.id);
        element.toggleAttribute('data-selected', checkbox.checked);
      }
      for (const button of element.querySelectorAll<HTMLButtonElement>('[data-row-action]'))
        button.disabled = this.#locked;
      desired.push(element);
      next.set(row.id, { original: row.original, element });
    }
    desired.push(bottom);
    const keep = new Set(desired);
    for (const child of Array.from(body.children)) {
      if (!keep.has(child as HTMLTableRowElement)) child.remove();
    }
    let previous: HTMLTableRowElement | null = null;
    for (const row of desired) {
      const expected: Element | null = previous
        ? previous.nextElementSibling
        : body.firstElementChild;
      if (expected !== row) body.insertBefore(row, expected);
      previous = row;
    }
    if (activeId !== undefined && active && this.#host.shadowRoot!.activeElement !== active) {
      const restored = next.get(activeId)?.element;
      const sameControl = restored?.contains(active) ? active : undefined;
      (sameControl ?? restored ?? this.#viewport).focus({ preventScroll: true });
    }
    if (this.#helpTrigger && !this.#helpTrigger.isConnected) this.#hideActionHelp();
    this.#mounted = next;
  }
}
