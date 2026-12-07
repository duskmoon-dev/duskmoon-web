import { BaseElement } from '@duskmoon-dev/el-base';
import type { ColumnSpec, GridAction, Pin, ViewState } from '@duskmoon-dev/data-grid-core';
import { choice, escapeGridText } from './grid-filter.js';
import { gridControlStyles } from './styles/grid-controls.css.js';

/** Shared by the standalone control and the integrated settings dialog. */
export class ColumnSettingsEditor {
  #root: HTMLElement | ShadowRoot;
  #onAction: (action: GridAction) => void;
  #search: HTMLInputElement;
  #list: HTMLUListElement;
  #columns?: readonly ColumnSpec[];
  #view?: ViewState;
  #disabled = false;
  #dragged?: string;

  constructor(root: HTMLElement | ShadowRoot, onAction: (action: GridAction) => void) {
    this.#root = root;
    this.#onAction = onAction;
    this.#search = root.querySelector('input[type=search]')!;
    this.#list = root.querySelector('ul')!;
    this.#search.addEventListener('input', () => this.#renderRows());
    root.addEventListener('change', (event) => this.#handleControl(event));
    root.addEventListener('click', (event) => this.#handleControl(event));
    root.addEventListener('dragstart', (event) => {
      const drag = event as DragEvent;
      const handle = (drag.target as HTMLElement).closest('[data-drag-handle]');
      if (!handle || this.#disabled) return;
      this.#dragged = handle.closest<HTMLElement>('[data-column]')?.dataset.column;
      if (drag.dataTransfer && this.#dragged) {
        drag.dataTransfer.effectAllowed = 'move';
        drag.dataTransfer.setData('text/plain', this.#dragged);
      }
    });
    root.addEventListener('dragover', (event) => {
      const targetId = (event.target as HTMLElement).closest<HTMLElement>('[data-column]')?.dataset
        .column;
      if (!this.#disabled && this.#dragged && targetId && targetId !== this.#dragged)
        event.preventDefault();
    });
    root.addEventListener('drop', (event) => {
      const targetId = (event.target as HTMLElement).closest<HTMLElement>('[data-column]')?.dataset
        .column;
      const columnId = this.#dragged;
      this.#dragged = undefined;
      if (this.#disabled || !columnId || !targetId || targetId === columnId) return;
      event.preventDefault();
      this.#onAction({ type: 'moveTo', columnId, targetId });
    });
    root.addEventListener('dragend', () => {
      this.#dragged = undefined;
    });
  }

  update(columns?: readonly ColumnSpec[], view?: ViewState, disabled = false): void {
    if (columns === this.#columns && view === this.#view && disabled === this.#disabled) return;
    this.#columns = columns;
    this.#view = view;
    this.#disabled = disabled;
    this.#search.disabled = disabled;
    const reset = this.#root.querySelector<HTMLButtonElement>('[data-command=reset]');
    if (reset) reset.disabled = disabled;
    this.#renderRows();
  }

  focusSearch(): void {
    this.#search.focus({ preventScroll: true });
  }

  #handleControl(event: Event): void {
    if (this.#disabled) return;
    const control = event.target as HTMLButtonElement | HTMLInputElement | HTMLSelectElement;
    if (!control.dataset.command || control.disabled) return;
    if ((event.type === 'click') !== (control.tagName === 'BUTTON')) return;
    const columnId = control.closest<HTMLElement>('[data-column]')?.dataset.column;
    let action: GridAction;
    if (control.dataset.command === 'reset') action = { type: 'reset', scope: 'view' };
    else if (!columnId) return;
    else if (control.dataset.command === 'visibility') {
      action = { type: 'visibility', columnId, hidden: !(control as HTMLInputElement).checked };
    } else if (control.dataset.command === 'width') {
      const width = (control as HTMLInputElement).valueAsNumber;
      if (!Number.isFinite(width) || width <= 0) {
        this.#renderRows();
        return;
      }
      action = { type: 'width', columnId, width };
    } else if (control.dataset.command === 'pin') {
      action = { type: 'pin', columnId, pin: (control.value || null) as Pin };
    } else {
      action = { type: 'move', columnId, offset: control.dataset.command === 'up' ? -1 : 1 };
    }
    const previousView = this.#view;
    this.#onAction(action);
    queueMicrotask(() => {
      if (this.#list.isConnected && this.#view === previousView) this.#renderRows();
    });
  }

  #renderRows(): void {
    const list = this.#list;
    const needle = this.#search.value.toLowerCase();
    const previous = (this.#root.getRootNode() as ShadowRoot).activeElement as HTMLElement | null;
    const previousColumn = previous?.closest<HTMLElement>('[data-column]')?.dataset.column;
    const previousCommand = previous?.dataset.command;
    const specs = new Map(this.#columns?.map((column) => [column.id, column]));
    const rows = this.#view?.columns ?? [];
    const disabled = (condition: boolean) => (this.#disabled || condition ? 'disabled' : '');
    list.innerHTML = rows
      .map((view, index) => {
        const column = specs.get(view.id);
        if (!column || !column.label.toLowerCase().includes(needle)) return '';
        const label = escapeGridText(column.label);
        const preceding = rows[index - 1];
        const following = rows[index + 1];
        const positions = column.pinOptions ?? [null, 'left', 'right'];
        return `
          <li class="settings-row" data-column="${escapeGridText(view.id)}">
            ${this.#disabled || column.movable === false ? '' : '<span draggable="true" data-drag-handle aria-hidden="true" title="Drag to move">⠿</span>'}
            <label><input class="checkbox checkbox-sm" type="checkbox" data-command="visibility" ${view.hidden ? '' : 'checked'}
                ${disabled(column.hideable === false)}> ${label}</label>
            <button type="button" data-command="up" aria-label="Move ${label} up"
                ${disabled(!preceding || column.movable === false || specs.get(preceding.id)?.movable === false)}>↑</button>
            <button type="button" data-command="down" aria-label="Move ${label} down"
                ${disabled(!following || column.movable === false || specs.get(following.id)?.movable === false)}>↓</button>
            <label><span>Width</span> <input type="number" data-command="width" aria-label="${label} width"
                step="any" value="${view.width}" ${disabled(column.resizable === false)}></label>
            <label><span>Pin</span> <select data-command="pin" aria-label="Pin ${label}" ${disabled(positions.length < 2)}>
                ${positions.map((pin) => choice(pin ?? '', pin === 'left' ? 'Left' : pin === 'right' ? 'Right' : 'None', view.pin === pin)).join('')}
            </select></label>
          </li>`;
      })
      .join('');
    if (previousColumn) {
      const row = Array.from(list.children).find(
        (child) => (child as HTMLElement).dataset.column === previousColumn,
      );
      const sameControl = Array.from(
        row?.querySelectorAll<HTMLElement>('[data-command]:enabled') ?? [],
      ).find((control) => control.dataset.command === previousCommand);
      (
        sameControl ??
        row?.querySelector<HTMLElement>('[data-command]:enabled') ??
        this.#root.querySelector<HTMLElement>('summary') ??
        this.#search
      )?.focus();
    }
  }
}

export class ElDmGridColumnSettings extends BaseElement {
  static properties = {
    columns: { type: Array, attribute: false as const },
    view: { type: Object, attribute: false as const },
    disabled: { type: Boolean, default: false },
  };

  declare columns?: readonly ColumnSpec[];
  declare view?: ViewState;
  declare disabled: boolean;

  #editor: ColumnSettingsEditor;

  constructor() {
    super();
    this.attachStyles(gridControlStyles);
    this.shadowRoot.innerHTML = `
      <details>
        <summary>Columns</summary>
        <div>
          <div class="controls">
            <input type="search" aria-label="Find columns" placeholder="Find columns">
            <button type="button" data-command="reset">Reset view</button>
          </div>
          <ul aria-label="Column settings"></ul>
        </div>
      </details>`;
    this.#editor = new ColumnSettingsEditor(this.shadowRoot, (action) =>
      this.emit('grid-control', action),
    );
    this.shadowRoot.addEventListener('keydown', (event) => {
      const details = this.query<HTMLDetailsElement>('details')!;
      if ((event as KeyboardEvent).key === 'Escape' && details.open) {
        event.stopPropagation();
        details.open = false;
        this.query<HTMLElement>('summary')?.focus();
      }
    });
  }

  protected override update(): void {
    this.#editor.update(this.columns, this.view, this.disabled);
  }
}

export function registerGridColumnSettings(): void {
  if (!customElements.get('el-dm-grid-column-settings')) {
    customElements.define('el-dm-grid-column-settings', ElDmGridColumnSettings);
  }
}
