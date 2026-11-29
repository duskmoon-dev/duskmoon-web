/**
 * DuskMoon Pagination Element
 *
 * A customizable pagination component for page navigation.
 * Supports first/last, previous/next buttons, and page number display with ellipsis.
 *
 * @element el-dm-pagination
 *
 * @attr {number} total - Total number of pages
 * @attr {number} total-items - When set, calculate the number of pages from the item count
 * @attr {number} page-size - Items per page (default: 10)
 * @attr {boolean} show-size-changer - Show the page-size selector
 * @attr {boolean} show-quick-jumper - Show the page jump input
 * @attr {number} current - Current active page (1-indexed)
 * @attr {number} siblings - Number of pages to show around current page
 * @attr {number} boundaries - Number of pages to show at start/end
 * @attr {string} size - Button size: xs, sm, md, lg
 * @attr {string} color - Color variant: primary, secondary, neutral
 *
 * @slot prev - Declarative server-rendered previous-page control
 * @slot previous - Alias for the declarative previous-page control
 * @slot page - Declarative server-rendered page or ellipsis control
 * @slot next - Declarative server-rendered next-page control
 *
 * @csspart container - The pagination container
 * @csspart button - Navigation buttons (first, prev, next, last)
 * @csspart page - Page number buttons
 * @csspart ellipsis - Ellipsis indicators
 *
 * @fires change - Fired when the current page changes, detail: { page: number }
 * @fires page-size-change - Fired when the page size changes, detail: { page: number, pageSize: number }
 */

import { BaseElement, css } from '@duskmoon-dev/el-base';

export type PaginationSize = 'xs' | 'sm' | 'md' | 'lg';
export type PaginationColor = 'primary' | 'secondary' | 'neutral';

const styles = css`
  :host {
    display: inline-flex;
    max-inline-size: 100%;
    min-inline-size: 0;
    vertical-align: middle;
    --pagination-control-height: 2rem;
    --pagination-control-font: 0.875rem;
    --pagination-control-radius: var(--radius-sm, 0.375rem);
  }

  :host([hidden]) {
    display: none !important;
  }

  .pagination {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    font-family: inherit;
    max-inline-size: 100%;
    overflow-x: auto;
    padding: 3px;
  }

  .pagination > * {
    flex: none;
  }

  .pagination-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--color-border, var(--color-outline, #d1d5db));
    background: var(--color-surface, #ffffff);
    color: var(--color-text, var(--color-on-surface, #374151));
    cursor: pointer;
    font-family: inherit;
    font-weight: 500;
    transition:
      background-color 0.15s ease,
      border-color 0.15s ease,
      color 0.15s ease;
    border-radius: var(--pagination-control-radius);
    min-width: var(--pagination-control-height);
    height: var(--pagination-control-height);
    padding: 0 0.5rem;
    font-size: var(--pagination-control-font);
    line-height: 1;
  }

  .pagination-btn:hover:not(:disabled) {
    background: var(--color-surface-hover, var(--color-surface-container, #f3f4f6));
    border-color: var(--color-border-hover, #9ca3af);
  }

  .pagination-btn:focus-visible,
  .pagination-field > :is(input, select):focus-visible {
    outline: 2px solid var(--color-primary, #3b82f6);
    outline-offset: 2px;
  }

  .pagination-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .pagination-btn.active {
    background: var(--color-primary, #3b82f6);
    border-color: var(--color-primary, #3b82f6);
    color: var(--color-primary-contrast, var(--color-primary-content, #ffffff));
  }

  .pagination-btn.nav-btn {
    padding: 0 0.375rem;
  }

  .pagination-btn.nav-btn svg {
    width: 1em;
    height: 1em;
  }

  .pagination-field {
    position: relative;
    display: inline-flex;
    align-items: center;
    color: var(--color-text, var(--color-on-surface, #374151));
  }

  .pagination-field > :is(input, select) {
    block-size: var(--pagination-control-height);
    padding-block: 0;
    border: 1px solid var(--color-border, var(--color-outline, #d1d5db));
    border-radius: var(--pagination-control-radius);
    background: var(--color-surface, #ffffff);
    color: inherit;
    font: inherit;
    font-size: var(--pagination-control-font);
    font-variant-numeric: tabular-nums;
  }

  .pagination-field > select {
    appearance: none;
    padding-inline: 1.75rem 1.5rem;
    cursor: pointer;
  }

  .pagination-field > input {
    appearance: textfield;
    inline-size: 4.25rem;
    padding-inline: 1.75rem 0.5rem;
    text-align: center;
  }

  .pagination-field > input::-webkit-inner-spin-button {
    appearance: none;
  }

  .pagination-field > svg {
    position: absolute;
    pointer-events: none;
  }

  .pagination-field > svg:first-child {
    inset-inline-start: 0.5rem;
  }

  .pagination-field > svg:last-child {
    inset-inline-end: 0.5rem;
  }

  .pagination:dir(rtl) :is(.nav-btn, .pagination-jumper) > svg {
    transform: scaleX(-1);
  }

  .ellipsis {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: var(--pagination-control-height);
    height: var(--pagination-control-height);
    color: var(--color-text-muted, #6b7280);
    font-size: var(--pagination-control-font);
    user-select: none;
  }

  ::slotted([slot='prev']),
  ::slotted([slot='previous']),
  ::slotted([slot='page']),
  ::slotted([slot='next']) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 2rem;
    height: 2rem;
    padding: 0 0.5rem;
    border: 1px solid var(--color-border, #d1d5db);
    border-radius: var(--radius-md, 0.375rem);
    color: var(--color-text, #374151);
    font: inherit;
    text-decoration: none;
  }

  ::slotted([slot='page'][aria-current='page']),
  ::slotted([slot='page'][data-active='true']) {
    border-color: var(--color-primary, #3b82f6);
    background: var(--color-primary, #3b82f6);
    color: var(--color-primary-contrast, #ffffff);
  }

  ::slotted([disabled]),
  ::slotted([aria-disabled='true']) {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Size variants */
  :host([size='xs']) {
    --pagination-control-height: 1.5rem;
    --pagination-control-font: 0.75rem;
  }

  :host([size='xs']) .pagination-btn {
    padding: 0 0.25rem;
  }

  :host([size='sm']) {
    --pagination-control-height: 1.75rem;
    --pagination-control-font: 0.8125rem;
  }

  :host([size='sm']) .pagination-btn {
    padding: 0 0.375rem;
  }

  :host([size='lg']) {
    --pagination-control-height: 2.5rem;
    --pagination-control-font: 1rem;
  }

  :host([size='lg']) .pagination-btn {
    padding: 0 0.75rem;
  }

  /* Color variants */
  :host([color='secondary']) .pagination-btn.active {
    background: var(--color-secondary, #8b5cf6);
    border-color: var(--color-secondary, #8b5cf6);
    color: var(--color-secondary-contrast, #ffffff);
  }

  :host([color='secondary']) .pagination-btn:focus-visible {
    outline-color: var(--color-secondary, #8b5cf6);
  }

  :host([color='neutral']) .pagination-btn.active {
    background: var(--color-neutral, #6b7280);
    border-color: var(--color-neutral, #6b7280);
    color: var(--color-neutral-contrast, #ffffff);
  }

  :host([color='neutral']) .pagination-btn:focus-visible {
    outline-color: var(--color-neutral, #6b7280);
  }
`;

// SVG icons for navigation buttons
const ICONS = {
  first: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M15.79 14.77a.75.75 0 01-1.06.02l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 111.04 1.08L11.832 10l3.938 3.71a.75.75 0 01.02 1.06zm-6 0a.75.75 0 01-1.06.02l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 111.04 1.08L5.832 10l3.938 3.71a.75.75 0 01.02 1.06z" clip-rule="evenodd"/></svg>`,
  prev: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clip-rule="evenodd"/></svg>`,
  next: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clip-rule="evenodd"/></svg>`,
  last: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M4.21 5.23a.75.75 0 011.06-.02l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 11-1.04-1.08L8.168 10 4.23 6.29a.75.75 0 01-.02-1.06zm6 0a.75.75 0 011.06-.02l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 11-1.04-1.08L14.168 10l-3.938-3.71a.75.75 0 01-.02-1.06z" clip-rule="evenodd"/></svg>`,
};

function fieldIcon(path: string, size = 14): string {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}" /></svg>`;
}

export class ElDmPagination extends BaseElement {
  static properties = {
    total: { type: Number, reflect: true, default: 1 },
    totalItems: { type: Number, reflect: true },
    pageSize: { type: Number, reflect: true, default: 10 },
    showSizeChanger: { type: Boolean, reflect: true, default: false },
    showQuickJumper: { type: Boolean, reflect: true, default: false },
    current: { type: Number, reflect: true, default: 1 },
    siblings: { type: Number, reflect: true, default: 1 },
    boundaries: { type: Number, reflect: true, default: 1 },
    size: { type: String, reflect: true },
    color: { type: String, reflect: true },
  };

  /** Total number of pages */
  declare total: number;

  declare totalItems: number | undefined;
  declare pageSize: number;
  declare showSizeChanger: boolean;
  declare showQuickJumper: boolean;

  /** Current active page (1-indexed) */
  declare current: number;

  /** Number of pages shown around the current page */
  declare siblings: number;

  /** Number of pages shown at the start and end */
  declare boundaries: number;

  /** Button size: xs, sm, md, lg */
  declare size: PaginationSize;

  /** Color variant: primary, secondary, neutral */
  declare color: PaginationColor;

  private _controlsObserver?: MutationObserver;

  constructor() {
    super();
    this.attachStyles(styles);
    this.shadowRoot.addEventListener('click', this._handleClick.bind(this));
    this.shadowRoot.addEventListener('change', this._handleSizeChange.bind(this));
    this.shadowRoot.addEventListener('keydown', (event) =>
      this._handleKeydown(event as KeyboardEvent),
    );
    this.addEventListener('keydown', (event) => {
      if (event.composedPath()[0] === this) this._handleKeydown(event);
    });
  }

  connectedCallback(): void {
    super.connectedCallback();
    this._controlsObserver = new MutationObserver(() => this.update());
    this._controlsObserver.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['slot'],
    });
  }

  disconnectedCallback(): void {
    this._controlsObserver?.disconnect();
    super.disconnectedCallback();
  }

  /**
   * Calculate the range of page numbers to display
   */
  private _getPageRange(total: number, current: number): (number | 'ellipsis')[] {
    const siblings = Math.max(0, this.siblings);
    const boundaries = Math.max(0, this.boundaries);

    // If total pages fit without ellipsis
    const totalPageNumbers = boundaries * 2 + siblings * 2 + 3; // boundaries + siblings + current + 2 ellipsis spots
    if (total <= totalPageNumbers) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const leftSiblingIndex = Math.max(current - siblings, boundaries + 1);
    const rightSiblingIndex = Math.min(current + siblings, total - boundaries);

    const showLeftEllipsis = leftSiblingIndex > boundaries + 2;
    const showRightEllipsis = rightSiblingIndex < total - boundaries - 1;

    const pages: (number | 'ellipsis')[] = [];

    // Add left boundary pages
    for (let i = 1; i <= boundaries; i++) {
      pages.push(i);
    }

    // Add left ellipsis or connecting page
    if (showLeftEllipsis) {
      pages.push('ellipsis');
    } else if (boundaries + 1 < leftSiblingIndex) {
      pages.push(boundaries + 1);
    }

    // Add sibling pages and current page
    for (let i = leftSiblingIndex; i <= rightSiblingIndex; i++) {
      if (i > boundaries && i <= total - boundaries) {
        pages.push(i);
      }
    }

    // Add right ellipsis or connecting page
    if (showRightEllipsis) {
      pages.push('ellipsis');
    } else if (rightSiblingIndex < total - boundaries) {
      pages.push(total - boundaries);
    }

    // Add right boundary pages
    for (let i = total - boundaries + 1; i <= total; i++) {
      if (i > 0 && !pages.includes(i)) {
        pages.push(i);
      }
    }

    return pages;
  }

  private _hasDeclarativeControls(): boolean {
    return (
      this.querySelector('[slot="prev"], [slot="previous"], [slot="page"], [slot="next"]') !== null
    );
  }

  private get _pageSize(): number {
    return Number.isFinite(this.pageSize) ? Math.max(1, Math.floor(this.pageSize)) : 10;
  }

  private get _pageCount(): number {
    const itemCount = this.totalItems;
    const count =
      itemCount !== undefined && Number.isFinite(itemCount)
        ? Math.ceil(itemCount / this._pageSize)
        : this.total;
    return Number.isFinite(count) ? Math.max(1, Math.floor(count)) : 1;
  }

  private _clampPage(page: number): number {
    return Number.isFinite(page) ? Math.min(Math.max(1, Math.floor(page)), this._pageCount) : 1;
  }

  /**
   * Navigate to a specific page
   */
  private _goToPage(page: number): void {
    const newPage = this._clampPage(page);
    if (newPage !== this.current) {
      this.current = newPage;
      this.emit('change', { page: newPage });
    }
  }

  /**
   * Handle click events on pagination buttons
   */
  private _handleClick(event: Event): void {
    if (this._hasDeclarativeControls()) return;

    const target = event.target as Element;
    const button = target.closest('button');

    if (!button || button.disabled) return;

    const action = button.dataset.action;
    const page = button.dataset.page;

    if (action === 'first') {
      this._goToPage(1);
    } else if (action === 'prev') {
      this._goToPage(this._clampPage(this.current) - 1);
    } else if (action === 'next') {
      this._goToPage(this._clampPage(this.current) + 1);
    } else if (action === 'last') {
      this._goToPage(this._pageCount);
    } else if (page) {
      this._goToPage(parseInt(page, 10));
    }
  }

  private _handleSizeChange(event: Event): void {
    const select = event.target as HTMLSelectElement | null;
    if (select?.localName !== 'select' || !select.matches('[data-control="page-size"]')) return;

    event.stopPropagation();
    const pageSize = Number(select.value);
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize === this._pageSize) return;

    const current = this.current;
    this.pageSize = pageSize;
    const page = this._clampPage(current);
    this.current = page;
    if (page !== current) this.emit('change', { page });
    this.emit('page-size-change', { page, pageSize });
  }

  /**
   * Handle keyboard navigation
   */
  private _handleKeydown(event: KeyboardEvent): void {
    if (this._hasDeclarativeControls()) return;

    const target = event.target as HTMLInputElement | null;
    if (target?.localName === 'select') return;
    if (target?.localName === 'input') {
      if (event.key === 'Enter' && target.matches('[data-control="page-jump"]')) {
        event.preventDefault();
        const page = target.valueAsNumber;
        if (Number.isFinite(page)) {
          target.value = '';
          this._goToPage(page);
        }
      }
      return;
    }

    const current = this._clampPage(this.current);
    const rtl = this.matches(':dir(rtl)');

    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        this._goToPage(current + (rtl ? 1 : -1));
        break;
      case 'ArrowRight':
        event.preventDefault();
        this._goToPage(current + (rtl ? -1 : 1));
        break;
      case 'Home':
        event.preventDefault();
        this._goToPage(1);
        break;
      case 'End':
        event.preventDefault();
        this._goToPage(this._pageCount);
        break;
    }
  }

  protected update(): void {
    const active = this.shadowRoot.activeElement;
    const control = active?.getAttribute('data-control');
    const draft = active?.localName === 'input' ? (active as HTMLInputElement).value : undefined;
    const scrollLeft = this.query<HTMLElement>('nav')?.scrollLeft ?? 0;

    super.update();

    const nav = this.query<HTMLElement>('nav');
    if (nav) nav.scrollLeft = scrollLeft;
    if (control === 'page-size' || control === 'page-jump') {
      const input = this.query<HTMLInputElement>(`[data-control="${control}"]`);
      if (input) {
        if (draft !== undefined) input.value = draft;
        input.focus({ preventScroll: true });
      }
    }
  }

  render(): string {
    if (this._hasDeclarativeControls()) {
      return `
        <nav class="pagination" part="container" role="navigation" aria-label="Pagination">
          <slot name="previous"></slot>
          <slot name="prev"></slot>
          <slot name="page"></slot>
          <slot name="next"></slot>
        </nav>
      `;
    }

    const total = this._pageCount;
    const current = this._clampPage(this.current);
    const pages = this._getPageRange(total, current);

    const isFirstPage = current === 1;
    const isLastPage = current === total;

    let pagesHtml = '';

    for (const page of pages) {
      if (page === 'ellipsis') {
        pagesHtml += `
          <span class="ellipsis" part="ellipsis" aria-hidden="true">…</span>
        `;
      } else {
        const isActive = page === current;
        pagesHtml += `
          <button
            type="button"
            class="pagination-btn${isActive ? ' active' : ''}"
            part="page"
            data-page="${page}"
            aria-label="Page ${page}"
            aria-current="${isActive ? 'page' : 'false'}"
          >${page}</button>
        `;
      }
    }

    const pageSize = this._pageSize;
    const sizes = [...new Set([10, 20, 50, 100, pageSize])].sort((a, b) => a - b);

    return `
      <nav class="pagination" part="container" role="navigation" aria-label="Pagination">
        <button
          type="button"
          class="pagination-btn nav-btn"
          part="button"
          data-action="first"
          aria-label="Go to first page"
          ${isFirstPage ? 'disabled' : ''}
        >${ICONS.first}</button>
        <button
          type="button"
          class="pagination-btn nav-btn"
          part="button"
          data-action="prev"
          aria-label="Go to previous page"
          ${isFirstPage ? 'disabled' : ''}
        >${ICONS.prev}</button>
        ${pagesHtml}
        <button
          type="button"
          class="pagination-btn nav-btn"
          part="button"
          data-action="next"
          aria-label="Go to next page"
          ${isLastPage ? 'disabled' : ''}
        >${ICONS.next}</button>
        <button
          type="button"
          class="pagination-btn nav-btn"
          part="button"
          data-action="last"
          aria-label="Go to last page"
          ${isLastPage ? 'disabled' : ''}
        >${ICONS.last}</button>
        ${
          this.showSizeChanger
            ? `
          <label class="pagination-field">
            ${fieldIcon('m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5')}
            <select part="page-size" data-control="page-size" aria-label="Page size">
              ${sizes.map((size) => `<option${size === pageSize ? ' selected' : ''}>${size}</option>`).join('')}
            </select>
            ${fieldIcon('m6 9 6 6 6-6', 12)}
          </label>`
            : ''
        }
        ${
          this.showQuickJumper
            ? `
          <label class="pagination-field pagination-jumper">
            ${fieldIcon('M4 12h12m-5-5 5 5-5 5m9-12v14')}
            <input part="page-jump" data-control="page-jump" type="number" min="1" max="${total}" aria-label="Jump to page" />
          </label>`
            : ''
        }
      </nav>
    `;
  }
}
