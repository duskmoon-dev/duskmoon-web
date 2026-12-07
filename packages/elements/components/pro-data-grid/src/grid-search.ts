import { BaseElement } from '@duskmoon-dev/el-base';
import { gridControlStyles } from './styles/grid-controls.css.js';

export type GridSearchMode = 'immediate' | 'debounce' | 'submit';

export class ElDmGridSearch extends BaseElement {
  static properties = {
    value: { type: String, default: '' },
    draft: { type: String, attribute: false as const },
    mode: { type: String, default: 'debounce' },
    debounceMs: { type: Number, attribute: 'debounce-ms', default: 250 },
    label: { type: String, default: 'Search records' },
    disabled: { type: Boolean, default: false },
  };

  declare value: string;
  declare draft: string | undefined;
  declare mode: GridSearchMode;
  declare debounceMs: number;
  declare label: string;
  declare disabled: boolean;

  #input?: HTMLInputElement;
  #timer?: ReturnType<typeof setTimeout>;
  #composing = false;
  #suspended = false;
  #previousValue?: string;
  #previousDraft?: string;
  #lastRequest?: string;
  #previousMode?: GridSearchMode;
  #previousDelay?: number;

  constructor() {
    super();
    this.attachStyles(gridControlStyles);
  }

  override disconnectedCallback(): void {
    this.#cancel();
    this.#composing = false;
    super.disconnectedCallback();
  }

  resetDraft(value = this.value): void {
    this.#cancel();
    this.#composing = false;
    if (!this.#input || this.#input.value === value) return;
    this.#input.value = value;
    this.#syncClearButton();
    this.emit('draft-change', { draft: value });
    this.#syncControlledDraft();
  }

  suspend(suspended: boolean): void {
    this.#suspended = suspended;
    if (suspended) this.#cancel();
  }

  protected override update(): void {
    if (!this.#input) this.#mount();
    const input = this.#input!;
    if (this.#previousValue !== this.value || this.#previousDraft !== this.draft) {
      const valueChanged = this.#previousValue !== this.value;
      const next = this.draft ?? this.value;
      if (valueChanged) this.#lastRequest = undefined;
      if (!this.#composing && input.value !== next) {
        this.#cancel();
        input.value = next;
      }
      this.#previousValue = this.value;
      this.#previousDraft = this.draft;
    }
    input.setAttribute('aria-label', this.label);
    input.placeholder = this.hasAttribute('data-integrated') ? 'Search' : this.label;
    this.#syncClearButton();
    input.disabled = this.disabled;
    for (const button of this.shadowRoot.querySelectorAll('button')) {
      button.disabled = this.disabled;
    }
    this.shadowRoot.querySelector<HTMLButtonElement>('[type=submit]')!.hidden =
      this.mode !== 'submit';
    if (
      this.disabled ||
      this.#previousMode !== this.mode ||
      this.#previousDelay !== this.debounceMs
    )
      this.#cancel();
    this.#previousMode = this.mode;
    this.#previousDelay = this.debounceMs;
  }

  #mount(): void {
    this.shadowRoot.innerHTML = `
      <form role="search">
        <div class="search-field">
          <svg class="grid-search-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg>
          <input type="search" autocomplete="off">
          <slot name="suffix"></slot>
        </div>
        <button type="submit">Search</button>
        <button type="button" aria-label="Clear search">Clear</button>
      </form>
    `;
    const input = this.shadowRoot.querySelector('input')!;
    const suffix = this.shadowRoot.querySelector('slot')!;
    suffix.addEventListener('slotchange', () => {
      suffix.parentElement!.toggleAttribute(
        'data-has-suffix',
        suffix.assignedElements().length > 0,
      );
    });
    this.#input = input;
    input.addEventListener('compositionstart', () => {
      this.#cancel();
      this.#composing = true;
    });
    input.addEventListener('compositionend', () => {
      this.#composing = false;
      this.#draftChanged();
    });
    input.addEventListener('input', (event) => {
      this.#syncClearButton();
      if (!this.#composing && !(event as InputEvent).isComposing) this.#draftChanged();
    });
    this.shadowRoot.querySelector('form')!.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!this.#composing && !this.disabled) this.#submit();
    });
    this.shadowRoot.querySelector('[type=button]')!.addEventListener('click', () => {
      this.resetDraft('');
      this.#submit();
      input.focus();
    });
  }

  #syncClearButton(): void {
    const button = this.shadowRoot.querySelector<HTMLButtonElement>('[aria-label="Clear search"]');
    if (button) button.hidden = this.hasAttribute('data-integrated') && !this.#input?.value;
  }

  #draftChanged(): void {
    const draft = this.#input!.value;
    this.emit('draft-change', { draft });
    this.#syncControlledDraft();
    this.#cancel();
    if (this.mode === 'immediate') this.#submit();
    if (this.mode === 'debounce') this.#timer = setTimeout(() => this.#submit(), this.debounceMs);
  }

  #syncControlledDraft(): void {
    if (this.draft === undefined) return;
    queueMicrotask(() => {
      if (
        !this.#composing &&
        this.isConnected &&
        this.draft !== undefined &&
        this.#input!.value !== this.draft
      ) {
        this.#cancel();
        this.#input!.value = this.draft;
      }
    });
  }

  #submit(): void {
    this.#cancel();
    if (this.disabled || this.#suspended || !this.isConnected) return;
    const keyword = this.#input!.value.trim();
    if (keyword === (this.#lastRequest ?? this.value)) return;
    this.#lastRequest = keyword;
    this.emit('search-submit', { keyword });
  }

  #cancel(): void {
    clearTimeout(this.#timer);
    this.#timer = undefined;
  }
}

export function registerGridSearch(): void {
  if (!customElements.get('el-dm-grid-search')) {
    customElements.define('el-dm-grid-search', ElDmGridSearch);
  }
}
