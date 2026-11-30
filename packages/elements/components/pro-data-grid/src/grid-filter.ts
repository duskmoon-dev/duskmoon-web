import { BaseElement } from '@duskmoon-dev/el-base';
import {
  filterOperators,
  validateFilterRule,
  type ColumnSpec,
  type FilterOperator,
  type FilterOption,
  type FilterRule,
  type GridAction,
  type QueryState,
} from '@duskmoon-dev/data-grid-core';
import { gridControlStyles } from './styles/grid-controls.css.js';

const operatorLabels: Record<FilterOperator, string> = {
  contains: 'Contains',
  eq: 'Equals',
  gt: 'Greater than',
  gte: 'At least',
  lt: 'Less than',
  lte: 'At most',
  in: 'Is one of',
  range: 'Is in range',
  isNull: 'Is empty',
  isNotNull: 'Is present',
};

export function escapeGridText(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!;
  });
}

export function choice(value: string, label: unknown, selected = false): string {
  return `<option value="${escapeGridText(value)}"${selected ? ' selected' : ''}>${escapeGridText(label)}</option>`;
}

export class ElDmGridFilter extends BaseElement {
  static properties = {
    columns: { type: Array, attribute: false as const },
    facets: { type: Object, attribute: false as const },
    disabled: { type: Boolean, default: false },
  };

  declare columns?: readonly ColumnSpec[];
  declare facets?: Readonly<Record<string, readonly FilterOption[]>>;
  declare disabled: boolean;

  constructor() {
    super();
    this.attachStyles(gridControlStyles);
    this.shadowRoot.addEventListener('change', (event) => {
      const target = event.target as HTMLSelectElement;
      if (target.name === 'field' || target.name === 'operator')
        this.#renderInputs(target.name === 'field');
      this.#report('');
    });
    this.shadowRoot.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!this.disabled) {
        try {
          this.#apply();
        } catch (error) {
          this.#report(error instanceof Error ? error.message : String(error));
        }
      }
    });
  }

  protected override update(): void {
    const columns = this.columns?.filter((column) => column.filter) ?? [];
    const oldField = this.query<HTMLSelectElement>('[name=field]')?.value;
    if (!this.query('form')) {
      this.shadowRoot.innerHTML = `
        <form aria-label="Filter records">
          <select name="field" aria-label="Filter field"></select>
          <select name="operator" aria-label="Filter operator"></select>
          <div class="controls" data-values></div>
          <button type="submit">Add filter</button>
        </form>
        <div role="alert" data-filter-error hidden></div>
      `;
    }
    const field = this.query<HTMLSelectElement>('[name=field]')!;
    const options = columns.map((column) => choice(column.id, column.label)).join('');
    if (field.innerHTML !== options) field.innerHTML = options;
    if (oldField && columns.some((column) => column.id === oldField)) field.value = oldField;
    this.#renderInputs(field.value !== oldField);
  }

  #column(): ColumnSpec | undefined {
    const id = this.query<HTMLSelectElement>('[name=field]')?.value;
    return this.columns?.find((column) => column.id === id);
  }

  #options(column: ColumnSpec): readonly FilterOption[] {
    return column.filter?.source === 'server'
      ? (this.facets?.[column.id] ?? [])
      : (column.filter?.options ?? []);
  }

  #renderInputs(resetOperator: boolean): void {
    const column = this.#column();
    const operator = this.query<HTMLSelectElement>('[name=operator]')!;
    const values = this.query<HTMLElement>('[data-values]')!;
    const previous = resetOperator ? undefined : operator.value;
    const supported = column ? filterOperators(column) : [];
    operator.innerHTML = supported
      .map((op) => choice(op, operatorLabels[op], op === previous))
      .join('');
    let input = '';
    if (column) {
      const op = operator.value;
      const type = column.filter?.control ?? column.valueType;
      if (op === 'in' || (op === 'eq' && type === 'enum')) {
        const options = this.#options(column).map(({ value, label, count }) =>
          choice(JSON.stringify(value), count === undefined ? label : `${label} (${count})`),
        );
        input = `<select name="value" aria-label="Filter values" required ${op === 'in' ? 'multiple' : ''}>${options.join('')}</select>`;
      } else if (op === 'eq' && type === 'boolean') {
        input =
          '<select name="value" aria-label="Filter value"><option value="true">True</option><option value="false">False</option></select>';
      } else if (op !== 'isNull' && op !== 'isNotNull') {
        const inputType =
          type === 'timestamp'
            ? 'datetime-local'
            : type === 'number' || type === 'date'
              ? type
              : 'text';
        const step = type === 'number' ? ' step="any"' : '';
        input =
          op === 'range'
            ? `<input name="value" type="${inputType}"${step} aria-label="Minimum">
             <input name="upper" type="${inputType}"${step} aria-label="Maximum">`
            : `<input name="value" type="${inputType}"${step} aria-label="Filter value" ${op === 'contains' || inputType !== 'text' ? 'required' : ''}>`;
      }
    }
    if (resetOperator || values.dataset.markup !== input) {
      values.innerHTML = input;
      values.dataset.markup = input;
    }
    for (const control of this.shadowRoot.querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLButtonElement
    >('select,input,button'))
      control.disabled = this.disabled || !column;
  }

  #apply(): void {
    const column = this.#column();
    if (!column) return;
    const columnId = column.id;
    const operator = this.query<HTMLSelectElement>('[name=operator]')!.value as FilterOperator;
    const value = this.query<HTMLInputElement | HTMLSelectElement>('[name=value]');
    const type = column.filter?.control ?? column.valueType;
    const scalar = (input: string) => {
      if (type === 'enum' || type === 'boolean')
        return JSON.parse(input) as string | number | boolean | null;
      if (type === 'number') return Number(input);
      if (type === 'timestamp' && input !== '') return new Date(input).toISOString();
      return input;
    };
    let rule: FilterRule;
    switch (operator) {
      case 'isNull':
      case 'isNotNull':
        rule = { columnId, operator };
        break;
      case 'contains':
        rule = { columnId, operator, value: value!.value };
        break;
      case 'eq':
        if (type === 'enum' && !value?.value) return;
        rule = { columnId, operator, value: scalar(value!.value) };
        break;
      case 'gt':
      case 'gte':
      case 'lt':
      case 'lte': {
        if (!value?.value) return;
        rule = {
          columnId,
          operator,
          value:
            column.valueType === 'number'
              ? Number(value.value)
              : new Date(value.value).toISOString(),
        };
        break;
      }
      case 'in': {
        const selected = Array.from((value as HTMLSelectElement).selectedOptions, (option) =>
          JSON.parse(option.value),
        );
        if (selected.length === 0) return;
        rule = { columnId, operator, value: selected };
        break;
      }
      case 'range': {
        const lower = value!.value;
        const upper = this.query<HTMLInputElement>('[name=upper]')!.value;
        if (!lower && !upper) {
          this.#report('Enter a minimum or maximum to apply the range.');
          return;
        }
        rule = {
          columnId,
          operator,
          value: [
            lower ? (scalar(lower) as string | number) : null,
            upper ? (scalar(upper) as string | number) : null,
          ],
        };
        break;
      }
      default:
        return;
    }
    validateFilterRule(rule, column);
    this.#report('');
    this.emit('grid-control', { type: 'filter', rule } satisfies GridAction);
  }

  #report(message: string): void {
    const error = this.query<HTMLElement>('[data-filter-error]')!;
    error.textContent = message;
    error.hidden = message === '';
  }
}

export class ElDmGridFilterChips extends BaseElement {
  static properties = {
    columns: { type: Array, attribute: false as const },
    queryState: { type: Object, attribute: false as const },
    disabled: { type: Boolean, default: false },
  };

  declare columns?: readonly ColumnSpec[];
  declare queryState?: QueryState;
  declare disabled: boolean;

  constructor() {
    super();
    this.attachStyles(gridControlStyles);
    this.shadowRoot.addEventListener('click', (event) => {
      const index = (event.target as HTMLElement).closest('button')?.dataset.condition;
      let action: GridAction | undefined;
      const current = this.queryState;
      if (index === undefined || this.disabled || !current) return;
      if (index === 'keyword') action = { type: 'keyword', keyword: '' };
      else if (index === 'clear') action = { type: 'clearFilters' };
      else if (index === 'reset') action = { type: 'reset', scope: 'query' };
      else if (index.startsWith('sort-')) {
        const rule = current.sorting[Number(index.slice(5))];
        if (rule) action = { type: 'removeSort', columnId: rule.columnId };
      } else {
        const rule = current.filters[Number(index)];
        if (rule)
          action = { type: 'removeFilter', columnId: rule.columnId, operator: rule.operator };
      }
      if (action) this.emit('grid-control', action);
    });
  }

  protected override update(): void {
    const state = this.queryState;
    if (!state) {
      this.shadowRoot.innerHTML = '';
      return;
    }
    const focused = (this.shadowRoot.activeElement as HTMLButtonElement | null)?.dataset.condition;
    const label = (id: string) => this.columns?.find((column) => column.id === id)?.label ?? id;
    const chip = (key: string, text: string, remove = true) => `
      <button type="button" data-condition="${key}" ${this.disabled ? 'disabled' : ''}
        aria-label="${escapeGridText(remove ? `Remove ${text}` : text)}">${escapeGridText(text)}${remove ? ' ×' : ''}</button>`;
    const html = `<div class="condition-list" aria-label="Active conditions">
      ${state.keyword ? chip('keyword', `Search: ${state.keyword}`) : ''}
      ${state.filters.map((rule, index) => chip(String(index), `${label(rule.columnId)} ${operatorLabels[rule.operator]}${'value' in rule ? ` ${JSON.stringify(rule.value)}` : ''}`)).join('')}
      ${state.sorting.map((rule, index) => chip(`sort-${index}`, `Sort ${index + 1}: ${label(rule.columnId)} ${rule.direction === 'asc' ? 'ascending' : 'descending'}`)).join('')}
      ${state.filters.length || state.keyword ? chip('clear', 'Clear search and filters', false) : ''}
      ${chip('reset', 'Reset query', false)}
    </div>`;
    if (html === this.shadowRoot.innerHTML) return;
    this.shadowRoot.innerHTML = html;
    if (focused !== undefined) {
      const buttons = Array.from(this.shadowRoot.querySelectorAll('button'));
      (buttons.find((button) => button.dataset.condition === focused) ?? buttons[0])?.focus();
    }
  }
}

export function registerGridFilter(): void {
  if (!customElements.get('el-dm-grid-filter')) {
    customElements.define('el-dm-grid-filter', ElDmGridFilter);
  }
  if (!customElements.get('el-dm-grid-filter-chips')) {
    customElements.define('el-dm-grid-filter-chips', ElDmGridFilterChips);
  }
}
