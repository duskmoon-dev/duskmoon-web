import {
  filterOperators,
  validateFilterRule,
  type ColumnSpec,
  type FilterOperator,
  type FilterOption,
  type FilterRule,
  type QueryState,
  type Scalar,
} from '@duskmoon-dev/data-grid-core';
import { choice, escapeGridText, type ElDmGridFilterChips } from './grid-filter.js';

const operatorLabels: Record<FilterOperator, string> = {
  contains: 'Contains',
  eq: 'Equals',
  gt: 'Greater than',
  gte: 'At least',
  lt: 'Less than',
  lte: 'At most',
  range: 'Between',
  in: 'One of',
  isNull: 'Is empty',
  isNotNull: 'Is not empty',
};
type Facets = Readonly<Record<string, readonly FilterOption[]>>;
type SearchAction = { type: 'search'; keyword: string; filters: readonly FilterRule[] };

export const advancedSearchTrigger = `
  <button type="button" slot="suffix" data-advanced-search aria-label="Advanced search" data-hint="Filter by keyword or column values." aria-description="Filter by keyword or column values."
    aria-haspopup="dialog" aria-expanded="false" aria-controls="grid-advanced-search" popovertarget="grid-advanced-search">
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 6h8m4 0h4M4 12h4m4 0h8M4 18h10m4 0h2M12 4v4m-4 2v4m6 2v4"/>
    </svg>
  </button>`;

export const queryControlsMarkup = `
  <button type="button" data-query-details aria-label="Query details" title="Query details"
    aria-haspopup="dialog" aria-expanded="false" aria-controls="grid-query-details">
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>
    </svg>
  </button>
  <section id="grid-query-details" class="grid-query-details" role="dialog" aria-label="Query details" tabindex="-1" popover="auto">
    <h2>Query details</h2>
    <p data-no-conditions hidden>No active search, filters or sorting.</p>
    <el-dm-grid-filter-chips></el-dm-grid-filter-chips>
  </section>
  <section id="grid-advanced-search" class="grid-advanced-search" role="dialog" aria-labelledby="grid-advanced-title" popover="auto">
    <form data-search-form>
      <h2 id="grid-advanced-title">Advanced search</h2>
      <label>Keywords <input type="search" name="keyword"></label>
      <div data-filter-fields></div>
      <p role="alert" data-search-error hidden></p>
      <footer>
        <button type="button" data-cancel-search>Cancel</button>
        <button type="submit">Search</button>
      </footer>
    </form>
  </section>`;

function defaultOperator(column: ColumnSpec): FilterOperator | undefined {
  const operators = filterOperators(column);
  const preferred =
    column.valueType === 'text'
      ? 'contains'
      : ['number', 'date', 'timestamp'].includes(column.valueType)
        ? 'range'
        : 'eq';
  return operators.includes(preferred)
    ? preferred
    : operators.find((operator) => operator !== 'isNull' && operator !== 'isNotNull');
}

function renderValue(
  column: ColumnSpec,
  operator: FilterOperator | '',
  facets: Facets | undefined,
  rule?: FilterRule,
  rowNumber = 1,
): string {
  if (!operator || operator === 'isNull' || operator === 'isNotNull') return '';
  const label = escapeGridText(
    rowNumber === 1 ? column.label : `${column.label} condition ${rowNumber}`,
  );
  const value = rule && 'value' in rule ? rule.value : undefined;
  const type = column.filter?.control ?? column.valueType;
  if (operator === 'in' || (operator === 'eq' && (type === 'enum' || type === 'boolean'))) {
    const options =
      column.filter?.source === 'server'
        ? (facets?.[column.id] ?? [])
        : (column.filter?.options ??
          (type === 'boolean'
            ? [
                { value: true, label: 'True' },
                { value: false, label: 'False' },
              ]
            : []));
    const selected = value === undefined ? [] : Array.isArray(value) ? value : [value];
    const choices = new Map(
      options.map(({ value, label, count }) => [
        JSON.stringify(value),
        count === undefined ? label : `${label} (${count})`,
      ]),
    );
    for (const entry of selected) {
      const key = JSON.stringify(entry);
      if (!choices.has(key)) choices.set(key, entry === null ? 'Empty' : String(entry));
    }
    const multiple = operator === 'in';
    return `<select name="value" aria-label="${label} value" ${multiple ? 'multiple' : ''}>
      ${multiple ? '' : choice('', 'Any', selected.length === 0)}
      ${Array.from(choices, ([key, text]) =>
        choice(
          key,
          text,
          selected.some((entry) => JSON.stringify(entry) === key),
        ),
      ).join('')}
    </select>`;
  }
  const inputType =
    column.valueType === 'number' || column.valueType === 'date' ? column.valueType : 'text';
  const step = inputType === 'number' ? ' step="any"' : '';
  const input = (name: string, kind: string, current: unknown) =>
    `<input type="${inputType}" name="${name}" aria-label="${label} ${kind}"${step} value="${escapeGridText(current ?? '')}">`;
  if (operator === 'range') {
    const bounds = Array.isArray(value) ? value : [];
    return input('value', 'from', bounds[0]) + input('upper', 'to', bounds[1]);
  }
  return input('value', 'value', value);
}

function readRule(row: HTMLElement, column: ColumnSpec): FilterRule | undefined {
  const operator = row.querySelector<HTMLSelectElement>('[name=condition]')!.value as
    FilterOperator | '';
  if (!operator) return;
  const columnId = column.id;
  if (operator === 'isNull' || operator === 'isNotNull') return { columnId, operator };
  const input = row.querySelector<HTMLInputElement | HTMLSelectElement>('[name=value]')!;
  const raw = input.value;
  const parse = (value: string): Scalar =>
    input.tagName === 'SELECT'
      ? JSON.parse(value)
      : column.valueType === 'number'
        ? Number(value)
        : value;
  if (operator === 'in') {
    const values = Array.from((input as HTMLSelectElement).selectedOptions, (option) =>
      parse(option.value),
    );
    return values.length ? { columnId, operator, value: values } : undefined;
  }
  if (operator === 'range') {
    const upper = row.querySelector<HTMLInputElement>('[name=upper]')!.value;
    if (!raw && !upper) return;
    return {
      columnId,
      operator,
      value: [
        raw ? (parse(raw) as string | number) : null,
        upper ? (parse(upper) as string | number) : null,
      ],
    };
  }
  if (operator === 'contains') {
    return raw || row.dataset.emptyRule ? { columnId, operator, value: raw } : undefined;
  }
  if (operator === 'eq') {
    if (raw) return { columnId, operator, value: parse(raw) };
    if (row.dataset.emptyRule) return { columnId, operator, value: '' };
    if (row.dataset.nullRule && input.tagName !== 'SELECT')
      return { columnId, operator, value: null };
    return;
  }
  if (raw) return { columnId, operator, value: column.valueType === 'number' ? Number(raw) : raw };
}

export class GridQueryControls {
  #root: HTMLElement;
  #advanced: HTMLElement;
  #advancedTrigger: HTMLButtonElement;
  #details: HTMLElement;
  #detailsTrigger: HTMLButtonElement;
  #columns: readonly ColumnSpec[] = [];
  #query?: QueryState;
  #facets?: Facets;
  #previewTimer?: ReturnType<typeof setTimeout>;
  #pinned = false;

  constructor(
    root: HTMLElement,
    readKeyword: () => string,
    onSearch: (action: SearchAction) => void,
    onDialog: (open: boolean) => void,
  ) {
    this.#root = root;
    this.#advanced = root.querySelector('.grid-advanced-search')!;
    this.#details = root.querySelector('.grid-query-details')!;
    this.#detailsTrigger = root.querySelector('[data-query-details]')!;
    const trigger = root.querySelector<HTMLButtonElement>('[data-advanced-search]')!;
    this.#advancedTrigger = trigger;
    const keyword = this.#advanced.querySelector<HTMLInputElement>('input[name=keyword]')!;
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      if (this.#advanced.matches(':popover-open')) {
        this.#closeAdvanced(true);
        return;
      }
      this.#closeDetails();
      keyword.value = readKeyword();
      this.#renderDraft();
      this.#error('');
      this.#advanced.showPopover({ source: trigger });
      keyword.focus({ preventScroll: true });
    });
    this.#advanced.addEventListener('beforetoggle', (event) => {
      const open = (event as ToggleEvent).newState === 'open';
      onDialog(open);
      trigger.setAttribute('aria-expanded', String(open));
    });
    this.#advanced
      .querySelector('[data-cancel-search]')!
      .addEventListener('click', () => this.#closeAdvanced(true));
    this.#advanced.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      this.#closeAdvanced(true);
    });
    this.#advanced.addEventListener('change', (event) => {
      const select = event.target as HTMLSelectElement;
      if (select.name !== 'condition') return;
      const row = select.closest<HTMLElement>('[data-filter-rule]')!;
      const field = row.closest<HTMLElement>('[data-filter-column]')!;
      const column = this.#columns.find(({ id }) => id === field.dataset.filterColumn);
      if (!column) return;
      delete row.dataset.nullRule;
      delete row.dataset.emptyRule;
      row.querySelector('[data-filter-value]')!.innerHTML = renderValue(
        column,
        select.value as FilterOperator,
        this.#facets,
        undefined,
        Number(row.dataset.filterRule),
      );
      this.#updateOperators(field, column);
      this.#error('');
    });
    this.#advanced.addEventListener('click', (event) => {
      const add = (event.target as Element).closest<HTMLButtonElement>('[data-add-condition]');
      if (!add) return;
      const field = add.closest<HTMLElement>('[data-filter-column]')!;
      const column = this.#columns.find(({ id }) => id === field.dataset.filterColumn);
      if (!column) return;
      const list = field.querySelector('[data-filter-conditions]')!;
      list.insertAdjacentHTML(
        'beforeend',
        this.#renderCondition(column, list.children.length + 1, ''),
      );
      this.#updateOperators(field, column);
      list.lastElementChild?.querySelector('select')?.focus();
    });
    this.#advanced.querySelector('form')!.addEventListener('submit', (event) => {
      event.preventDefault();
      try {
        const filters = Array.from(
          this.#advanced.querySelectorAll<HTMLElement>('[data-filter-rule]'),
        )
          .flatMap((row) => {
            const fieldId = row.closest<HTMLElement>('[data-filter-column]')?.dataset.filterColumn;
            const column = this.#columns.find(({ id }) => id === fieldId);
            const rule = column && readRule(row, column);
            if (!column || !rule) return [];
            validateFilterRule(rule, column);
            return [
              { rule, position: Number(row.dataset.appliedPosition ?? Number.MAX_SAFE_INTEGER) },
            ];
          })
          .sort((a, b) => a.position - b.position)
          .map(({ rule }) => rule);
        onSearch({ type: 'search', keyword: keyword.value, filters });
        this.#closeAdvanced(true);
      } catch (error) {
        this.#error(error instanceof Error ? error.message : String(error));
      }
    });
    this.#listenDetails();
  }

  update(columns: readonly ColumnSpec[], query: QueryState, facets?: Facets): void {
    this.#columns = columns;
    this.#query = query;
    this.#facets = facets;
    const chips = this.#details.querySelector<ElDmGridFilterChips>('el-dm-grid-filter-chips')!;
    chips.columns = columns;
    chips.queryState = query;
    this.#details.querySelector<HTMLElement>('[data-no-conditions]')!.hidden = !!(
      query.keyword ||
      query.filters.length ||
      query.sorting.length
    );
  }

  close(): void {
    this.#closeAdvanced(false);
    this.#closeDetails();
  }

  #closeDetails(): void {
    clearTimeout(this.#previewTimer);
    this.#pinned = false;
    if (this.#details.matches(':popover-open')) this.#details.hidePopover();
    this.#detailsTrigger.setAttribute('aria-expanded', 'false');
  }

  #closeAdvanced(restoreFocus: boolean): void {
    if (!this.#advanced.matches(':popover-open')) return;
    this.#advanced.hidePopover();
    if (restoreFocus) this.#advancedTrigger.focus({ preventScroll: true });
  }

  #renderDraft(): void {
    const applied = this.#query?.filters.map((rule, position) => ({ rule, position })) ?? [];
    this.#advanced.querySelector('[data-filter-fields]')!.innerHTML = this.#columns
      .filter((column) => filterOperators(column).length)
      .map((column) => {
        const filters = applied.filter(({ rule }) => rule.columnId === column.id);
        const label = escapeGridText(column.label);
        const conditions = filters.length
          ? filters
              .map(({ rule, position }, index) =>
                this.#renderCondition(column, index + 1, rule.operator, rule, position),
              )
              .join('')
          : this.#renderCondition(column, 1, defaultOperator(column) ?? '');
        return `<fieldset data-filter-column="${escapeGridText(column.id)}">
            <legend>${label}</legend>
            <div data-filter-conditions>${conditions}</div>
            <button type="button" data-add-condition aria-label="Add ${label} condition">Add condition</button>
          </fieldset>`;
      })
      .join('');
    for (const field of this.#advanced.querySelectorAll<HTMLElement>('[data-filter-column]')) {
      const column = this.#columns.find(({ id }) => id === field.dataset.filterColumn)!;
      this.#updateOperators(field, column);
    }
  }

  #renderCondition(
    column: ColumnSpec,
    rowNumber: number,
    operator: FilterOperator | '',
    rule?: FilterRule,
    position = Number.MAX_SAFE_INTEGER,
  ): string {
    const label = escapeGridText(column.label);
    const value = rule && 'value' in rule ? rule.value : undefined;
    return `<div data-filter-rule="${rowNumber}" data-applied-position="${position}"${value === null ? ' data-null-rule="true"' : ''}${value === '' ? ' data-empty-rule="true"' : ''}>
      <select name="condition" aria-label="${label} condition${rowNumber > 1 ? ` ${rowNumber}` : ''}">
        ${choice('', 'Any')}
        ${filterOperators(column)
          .map((option) => choice(option, operatorLabels[option], option === operator))
          .join('')}
      </select>
      <div data-filter-value>${renderValue(column, operator, this.#facets, rule, rowNumber)}</div>
    </div>`;
  }

  #updateOperators(field: HTMLElement, column: ColumnSpec): void {
    const selects = Array.from(field.querySelectorAll<HTMLSelectElement>('[name=condition]'));
    for (const select of selects) {
      for (const option of select.options) {
        option.disabled =
          !!option.value &&
          option.value !== select.value &&
          selects.some((other) => other !== select && other.value === option.value);
      }
    }
    field.querySelector<HTMLButtonElement>('[data-add-condition]')!.hidden =
      selects.length >= filterOperators(column).length || selects.some((select) => !select.value);
  }

  #error(message: string): void {
    const error = this.#advanced.querySelector<HTMLElement>('[data-search-error]')!;
    error.textContent = message;
    error.hidden = !message;
  }

  #listenDetails(): void {
    const show = () => {
      clearTimeout(this.#previewTimer);
      if (!this.#details.matches(':popover-open')) this.#details.showPopover();
      this.#detailsTrigger.setAttribute('aria-expanded', 'true');
    };
    const leave = () => {
      clearTimeout(this.#previewTimer);
      if (!this.#pinned) this.#previewTimer = setTimeout(() => this.#closeDetails(), 160);
    };
    this.#detailsTrigger.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' && !this.#advanced.matches(':popover-open')) show();
    });
    this.#detailsTrigger.addEventListener('pointerleave', leave);
    this.#details.addEventListener('pointerenter', () => clearTimeout(this.#previewTimer));
    this.#details.addEventListener('pointerleave', leave);
    this.#detailsTrigger.addEventListener('click', () => {
      if (this.#pinned) this.#closeDetails();
      else {
        this.#pinned = true;
        show();
        this.#details.focus({ preventScroll: true });
      }
    });
    this.#details.addEventListener('toggle', () => {
      if (!this.#details.matches(':popover-open')) this.#closeDetails();
    });
    this.#root.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !this.#details.matches(':popover-open')) return;
      event.preventDefault();
      event.stopPropagation();
      const pinned = this.#pinned;
      this.#closeDetails();
      if (pinned) this.#detailsTrigger.focus({ preventScroll: true });
    });
  }
}
