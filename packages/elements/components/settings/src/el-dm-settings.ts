/**
 * DuskMoon Settings Elements
 *
 * Grouped application preferences, editable controls, navigation rows, and read-only information.
 * Uses styles from @duskmoon-dev/core for consistent theming.
 */

import { BaseElement, css } from '@duskmoon-dev/el-base';
import { css as settingsCSS } from '@duskmoon-dev/core/components/settings';
import { css as switchCSS } from '@duskmoon-dev/core/components/switch';

export type SettingsHeadingLevel = 2 | 3 | 4 | 5 | 6;

export interface SettingsSwitchChangeDetail {
  checked: boolean;
  name?: string;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripEdgeControls(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && value.charCodeAt(start) <= 0x20) start += 1;
  while (end > start && value.charCodeAt(end - 1) <= 0x20) end -= 1;
  return value.slice(start, end);
}

/**
 * Validate the parsed URL protocol while preserving relative destinations.
 */
export function sanitizeHref(href: string | undefined): string {
  if (!href) return '#';
  const trimmed = stripEdgeControls(href);
  if (!trimmed) return '#';
  try {
    const parsed = new URL(trimmed, 'https://duskmoon.invalid');
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return '#';
    }
    return trimmed;
  } catch {
    return '#';
  }
}

function normalizeHeadingLevel(level: number | string | undefined): SettingsHeadingLevel {
  const parsed = typeof level === 'number' ? level : Number(level);
  if (parsed === 3 || parsed === 4 || parsed === 5 || parsed === 6) {
    return parsed;
  }
  return 2;
}

function hasAssignedContent(slot: HTMLSlotElement | null): boolean {
  if (!slot) return false;
  return slot.assignedNodes({ flatten: true }).some((node) => {
    if (node.nodeType === 1) return true;
    return node.nodeType === 3 && Boolean(node.textContent?.trim());
  });
}

function preserveStringProperty(element: BaseElement, propName: string, fallback = ''): void {
  const descriptor = Object.getOwnPropertyDescriptor(element, propName);
  if (!descriptor?.get || !descriptor.set) return;
  const baseGet = descriptor.get;
  const baseSet = descriptor.set;
  Object.defineProperty(element, propName, {
    get: () => {
      const current = baseGet.call(element);
      return typeof current === 'string' ? current : fallback;
    },
    set: (next: unknown) => {
      baseSet.call(element, next == null ? fallback : String(next));
    },
    enumerable: descriptor.enumerable,
    configurable: true,
  });
}

function preserveHeadingLevel(element: BaseElement): void {
  const descriptor = Object.getOwnPropertyDescriptor(element, 'headingLevel');
  if (!descriptor?.get || !descriptor.set) return;
  const baseGet = descriptor.get;
  const baseSet = descriptor.set;
  Object.defineProperty(element, 'headingLevel', {
    get: () => normalizeHeadingLevel(baseGet.call(element) as number | string | undefined),
    set: (next: unknown) => {
      baseSet.call(element, normalizeHeadingLevel(next as number | string | undefined));
    },
    enumerable: descriptor.enumerable,
    configurable: true,
  });
}

// Adopt complete Core stylesheets intact so every @layer block stays valid in Shadow DOM.
const coreSettingsSheet = css`
  ${settingsCSS}
`;

const coreSwitchSheet = css`
  ${switchCSS}
`;

// Mirror Core switch :checked states onto button[role="switch"][aria-checked="true"]
// so the switch never emits duplicate composed native checkbox input events.
const switchButtonStyles = css`
  @layer components {
    .switch[aria-checked='true'] {
      grid-template-columns: 1fr 1fr 0fr;
      background-color: var(--switch-color);
      border-color: var(--switch-color);
    }

    .switch[aria-checked='true']::before {
      background-color: var(--switch-content-color);
    }

    .switch[aria-checked='true']:hover:not(:disabled) {
      background-color: color-mix(in oklch, var(--switch-color), black 10%);
      border-color: color-mix(in oklch, var(--switch-color), black 10%);
    }

    .switch[aria-checked='true']:hover:not(:disabled)::before {
      background-color: var(--switch-container-color);
    }

    .switch[aria-checked='true']:active:not(:disabled)::before {
      margin-left: -0.25rem;
    }

    .switch:disabled[aria-checked='true'] {
      background-color: color-mix(in oklch, var(--color-on-surface) 12%, transparent);
      border-color: transparent;
    }

    .switch:disabled[aria-checked='true']::before {
      background-color: var(--color-surface);
    }
  }
`;

const listStyles = css`
  :host {
    display: block;
    min-inline-size: 0;
  }

  :host([hidden]) {
    display: none !important;
  }
`;

const sectionStyles = css`
  :host {
    display: block;
    min-inline-size: 0;
  }

  :host([hidden]) {
    display: none !important;
  }

  .settings-section-description[hidden] {
    display: none;
  }
`;

const tileBaseStyles = css`
  :host {
    display: block;
    position: relative;
    min-inline-size: 0;
  }

  :host([hidden]) {
    display: none !important;
  }

  .settings-row {
    position: relative;
  }

  :host([data-settings-divider]) .settings-row::before {
    position: absolute;
    inset-block-start: 0;
    inset-inline: var(--settings-row-padding, 1rem);
    border-block-start: 1px solid var(--color-outline-variant);
    pointer-events: none;
    content: '';
  }

  :host([data-settings-divider]) .settings-row.has-leading::before {
    inset-inline-start: calc(
      var(--settings-row-padding, 1rem) + var(--settings-leading-size, 1.25rem) +
        var(--settings-row-gap, 0.75rem)
    );
  }

  .settings-row-leading[hidden],
  .settings-row-description[hidden],
  .settings-row-trailing[hidden] {
    display: none;
  }

  .settings-row-leading ::slotted(svg),
  .settings-row-leading ::slotted(*) {
    inline-size: 100%;
    block-size: 100%;
  }

  .settings-row-trailing ::slotted(input),
  .settings-row-trailing ::slotted(select),
  .settings-row-trailing ::slotted(textarea) {
    max-inline-size: 100%;
  }
`;

/**
 * DuskMoon Settings List Element
 *
 * Vertical stack of grouped settings sections.
 *
 * @element el-dm-settings-list
 *
 * @slot - Default slot for `el-dm-settings-section` elements
 *
 * @csspart list - The outer settings list container
 */
export class ElDmSettingsList extends BaseElement {
  constructor() {
    super();
    this.attachStyles([coreSettingsSheet, listStyles]);
  }

  render(): string {
    return `
      <div class="settings-list" part="list">
        <slot></slot>
      </div>
    `;
  }
}

/**
 * DuskMoon Settings Section Element
 *
 * Grouped settings section with accessible heading, rounded surface, inset separators, and optional description.
 *
 * @element el-dm-settings-section
 *
 * @attr {string} title - Visible heading for the settings group
 * @attr {string} description - Supporting description displayed below the group
 * @attr {number} heading-level - Semantic heading level (2-6, default: 2)
 *
 * @slot title - Custom heading content (overrides `title` attribute)
 * @slot - Settings tile rows (`el-dm-settings-tile`, `el-dm-settings-link-tile`, `el-dm-settings-switch-tile`)
 * @slot description - Custom description content (overrides `description` attribute)
 *
 * @csspart section - The `<section>` landmark
 * @csspart title - The section heading element
 * @csspart items - The grouped rows surface (`role="list"`)
 * @csspart description - The optional description container
 */
export class ElDmSettingsSection extends BaseElement {
  static properties = {
    title: { type: String, reflect: true, default: '' },
    description: { type: String, reflect: true, default: '' },
    headingLevel: { type: Number, reflect: true, attribute: 'heading-level', default: 2 },
  };

  declare title: string;
  declare description: string;
  declare headingLevel: SettingsHeadingLevel;

  private _onSlotChange = (): void => {
    this._syncSlots();
  };

  constructor() {
    super();
    preserveStringProperty(this, 'title', '');
    preserveStringProperty(this, 'description', '');
    preserveHeadingLevel(this);
    this.attachStyles([coreSettingsSheet, sectionStyles]);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.shadowRoot.addEventListener('slotchange', this._onSlotChange);
    this._syncSlots();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.shadowRoot.removeEventListener('slotchange', this._onSlotChange);
  }

  protected update(): void {
    super.update();
    this._syncSlots();
  }

  private _syncSlots(): void {
    const itemsSlot = this.query<HTMLSlotElement>('slot:not([name])');
    if (itemsSlot) {
      const elements = itemsSlot.assignedElements({ flatten: true });
      elements.forEach((element, index) => {
        if (index === 0) {
          element.removeAttribute('data-settings-divider');
        } else {
          element.setAttribute('data-settings-divider', '');
        }
      });
    }

    const descriptionSlot = this.query<HTMLSlotElement>('slot[name="description"]');
    const descriptionEl = this.query<HTMLElement>('.settings-section-description');
    const sectionEl = this.query<HTMLElement>('section.settings-section');
    const hasDescription = Boolean(this.description?.trim()) || hasAssignedContent(descriptionSlot);

    if (descriptionEl) {
      descriptionEl.hidden = !hasDescription;
    }
    if (sectionEl) {
      if (hasDescription) {
        sectionEl.setAttribute('aria-describedby', 'section-description');
      } else {
        sectionEl.removeAttribute('aria-describedby');
      }
    }
  }

  render(): string {
    const level = normalizeHeadingLevel(this.headingLevel);
    const titleText = this.title ? escapeHtml(this.title) : '';
    const descriptionText = this.description ? escapeHtml(this.description) : '';
    const hasDescription = Boolean(this.description?.trim());

    return `
      <section
        class="settings-section"
        part="section"
        aria-labelledby="section-title"
        ${hasDescription ? 'aria-describedby="section-description"' : ''}
      >
        <h${level} id="section-title" class="settings-section-title" part="title">
          <slot name="title">${titleText}</slot>
        </h${level}>
        <div class="settings-section-items" role="list" part="items">
          <slot></slot>
        </div>
        <div
          id="section-description"
          class="settings-section-description"
          part="description"
          ${hasDescription ? '' : 'hidden'}
        >
          <slot name="description">${descriptionText}</slot>
        </div>
      </section>
    `;
  }
}

/**
 * DuskMoon Settings Tile Element
 *
 * Static or custom-control row inside a settings section.
 *
 * @element el-dm-settings-tile
 *
 * @attr {string} title - Visible name of the setting
 * @attr {string} description - Optional supporting help text
 * @attr {boolean} stacked - Place a wider trailing control on its own line
 *
 * @slot leading - Decorative leading icon (`aria-hidden="true"`)
 * @slot title - Custom title content (overrides `title` attribute)
 * @slot description - Custom description content (overrides `description` attribute)
 * @slot trailing - Trailing value or control
 * @slot - Default slot (also placed in the trailing area)
 *
 * @csspart row - The row container
 * @csspart leading - The leading icon wrapper
 * @csspart content - The title/description column
 * @csspart title - The row title
 * @csspart description - The row description
 * @csspart trailing - The trailing value/control container
 */
export class ElDmSettingsTile extends BaseElement {
  static properties = {
    title: { type: String, reflect: true, default: '' },
    description: { type: String, reflect: true, default: '' },
    stacked: { type: Boolean, reflect: true, default: false },
  };

  declare title: string;
  declare description: string;
  declare stacked: boolean;

  private _rendered = false;

  private _onSlotChange = (): void => {
    this._syncSlots();
  };

  constructor() {
    super();
    preserveStringProperty(this, 'title', '');
    preserveStringProperty(this, 'description', '');
    this.attachStyles([coreSettingsSheet, tileBaseStyles]);
  }

  connectedCallback(): void {
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'listitem');
    }
    super.connectedCallback();
    this.shadowRoot.addEventListener('slotchange', this._onSlotChange);
    this._syncState();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.shadowRoot.removeEventListener('slotchange', this._onSlotChange);
  }

  protected update(): void {
    if (!this._rendered) {
      this.shadowRoot.innerHTML = this._renderTemplate();
      this._rendered = true;
    }
    this._syncState();
  }

  private _syncState(): void {
    if (!this._rendered) return;

    const rowEl = this.query<HTMLElement>('.settings-row');
    if (rowEl) {
      rowEl.classList.toggle('settings-row-stacked', Boolean(this.stacked));
    }

    const titleSlot = this.query<HTMLSlotElement>('slot[name="title"]');
    if (titleSlot) {
      titleSlot.textContent = this.title || '';
    }

    const descriptionSlot = this.query<HTMLSlotElement>('slot[name="description"]');
    if (descriptionSlot) {
      descriptionSlot.textContent = this.description || '';
    }

    this._syncSlots();
  }

  private _syncSlots(): void {
    const rowEl = this.query<HTMLElement>('.settings-row');
    const leadingSlot = this.query<HTMLSlotElement>('slot[name="leading"]');
    const leadingEl = this.query<HTMLElement>('.settings-row-leading');
    const descriptionSlot = this.query<HTMLSlotElement>('slot[name="description"]');
    const descriptionEl = this.query<HTMLElement>('.settings-row-description');
    const trailingSlot = this.query<HTMLSlotElement>('slot[name="trailing"]');
    const defaultSlot = this.query<HTMLSlotElement>('slot:not([name])');
    const trailingEl = this.query<HTMLElement>('.settings-row-trailing');

    const hasLeading = hasAssignedContent(leadingSlot);
    if (leadingEl) {
      leadingEl.hidden = !hasLeading;
    }
    if (rowEl) {
      rowEl.classList.toggle('has-leading', hasLeading);
    }

    const hasDescription = Boolean(this.description?.trim()) || hasAssignedContent(descriptionSlot);
    if (descriptionEl) {
      descriptionEl.hidden = !hasDescription;
    }

    const hasTrailing = hasAssignedContent(trailingSlot) || hasAssignedContent(defaultSlot);
    if (trailingEl) {
      trailingEl.hidden = !hasTrailing;
    }
  }

  private _renderTemplate(): string {
    return `
      <div class="settings-row" part="row">
        <span class="settings-row-leading" part="leading" aria-hidden="true" hidden>
          <slot name="leading"></slot>
        </span>
        <span class="settings-row-content" part="content">
          <span class="settings-row-title" part="title">
            <slot name="title"></slot>
          </span>
          <span class="settings-row-description" part="description" hidden>
            <slot name="description"></slot>
          </span>
        </span>
        <div class="settings-row-trailing" part="trailing" hidden>
          <slot name="trailing"></slot>
          <slot></slot>
        </div>
      </div>
    `;
  }
}

/**
 * DuskMoon Settings Link Tile Element
 *
 * Navigation row with native anchor, optional current value, and decorative chevron.
 *
 * @element el-dm-settings-link-tile
 *
 * @attr {string} title - Visible name of the setting
 * @attr {string} description - Optional supporting help text
 * @attr {string} href - Destination URL
 * @attr {string} target - Optional anchor target (e.g. `_blank`)
 * @attr {string} rel - Optional anchor rel attribute
 * @attr {string} value - Optional current value shown before the chevron
 *
 * @slot leading - Decorative leading icon (`aria-hidden="true"`)
 * @slot title - Custom title content (overrides `title` attribute)
 * @slot description - Custom description content (overrides `description` attribute)
 * @slot value - Custom current value content (overrides `value` attribute)
 *
 * @csspart row - The anchor row element
 * @csspart leading - The leading icon wrapper
 * @csspart content - The title/description column
 * @csspart title - The row title
 * @csspart description - The row description
 * @csspart trailing - The trailing value and chevron container
 * @csspart chevron - The decorative chevron indicator
 */
export class ElDmSettingsLinkTile extends BaseElement {
  static properties = {
    title: { type: String, reflect: true, default: '' },
    description: { type: String, reflect: true, default: '' },
    href: { type: String, reflect: true, default: '#' },
    target: { type: String, reflect: true, default: '' },
    rel: { type: String, reflect: true, default: '' },
    value: { type: String, reflect: true, default: '' },
  };

  declare title: string;
  declare description: string;
  declare href: string;
  declare target: string;
  declare rel: string;
  declare value: string;

  private _rendered = false;

  private _onSlotChange = (): void => {
    this._syncSlots();
  };

  constructor() {
    super();
    preserveStringProperty(this, 'title', '');
    preserveStringProperty(this, 'description', '');
    preserveStringProperty(this, 'href', '#');
    preserveStringProperty(this, 'target', '');
    preserveStringProperty(this, 'rel', '');
    preserveStringProperty(this, 'value', '');
    this.attachStyles([coreSettingsSheet, tileBaseStyles]);
  }

  connectedCallback(): void {
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'listitem');
    }
    super.connectedCallback();
    this.shadowRoot.addEventListener('slotchange', this._onSlotChange);
    this._syncState();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.shadowRoot.removeEventListener('slotchange', this._onSlotChange);
  }

  protected update(): void {
    if (!this._rendered) {
      this.shadowRoot.innerHTML = this._renderTemplate();
      this._rendered = true;
    }
    this._syncState();
  }

  private _syncState(): void {
    if (!this._rendered) return;

    const anchor = this.query<HTMLAnchorElement>('a.settings-row');
    if (anchor) {
      anchor.setAttribute('href', sanitizeHref(this.href));
      if (this.target) {
        anchor.setAttribute('target', this.target);
      } else {
        anchor.removeAttribute('target');
      }
      const relValue = this.rel || (this.target === '_blank' ? 'noopener noreferrer' : '');
      if (relValue) {
        anchor.setAttribute('rel', relValue);
      } else {
        anchor.removeAttribute('rel');
      }
    }

    const titleSlot = this.query<HTMLSlotElement>('slot[name="title"]');
    if (titleSlot) {
      titleSlot.textContent = this.title || '';
    }

    const descriptionSlot = this.query<HTMLSlotElement>('slot[name="description"]');
    if (descriptionSlot) {
      descriptionSlot.textContent = this.description || '';
    }

    const valueSlot = this.query<HTMLSlotElement>('slot[name="value"]');
    if (valueSlot) {
      valueSlot.textContent = this.value || '';
    }

    this._syncSlots();
  }

  private _syncSlots(): void {
    const rowEl = this.query<HTMLElement>('.settings-row');
    const leadingSlot = this.query<HTMLSlotElement>('slot[name="leading"]');
    const leadingEl = this.query<HTMLElement>('.settings-row-leading');
    const descriptionSlot = this.query<HTMLSlotElement>('slot[name="description"]');
    const descriptionEl = this.query<HTMLElement>('.settings-row-description');

    const hasLeading = hasAssignedContent(leadingSlot);
    if (leadingEl) {
      leadingEl.hidden = !hasLeading;
    }
    if (rowEl) {
      rowEl.classList.toggle('has-leading', hasLeading);
    }

    const hasDescription = Boolean(this.description?.trim()) || hasAssignedContent(descriptionSlot);
    if (descriptionEl) {
      descriptionEl.hidden = !hasDescription;
    }
  }

  private _renderTemplate(): string {
    return `
      <a class="settings-row" part="row" href="#">
        <span class="settings-row-leading" part="leading" aria-hidden="true" hidden>
          <slot name="leading"></slot>
        </span>
        <span class="settings-row-content" part="content">
          <span class="settings-row-title" part="title">
            <slot name="title"></slot>
          </span>
          <span class="settings-row-description" part="description" hidden>
            <slot name="description"></slot>
          </span>
        </span>
        <span class="settings-row-trailing" part="trailing">
          <slot name="value"></slot>
          <span class="settings-row-chevron" part="chevron" aria-hidden="true"></span>
        </span>
      </a>
    `;
  }
}

/**
 * DuskMoon Settings Switch Tile Element
 *
 * Form-associated binary preference row with a native switch labeled by the row title and description.
 *
 * @element el-dm-settings-switch-tile
 *
 * @attr {string} title - Visible name of the setting
 * @attr {string} description - Optional supporting help text
 * @attr {boolean} checked - Whether the switch is enabled
 * @attr {boolean} disabled - Whether the switch is disabled
 * @attr {string} name - Optional form field name
 * @attr {string} value - Optional submitted value when checked (default: `on`)
 *
 * @slot leading - Decorative leading icon (`aria-hidden="true"`)
 * @slot title - Custom title content (overrides `title` attribute)
 * @slot description - Custom description content (overrides `description` attribute)
 *
 * @csspart row - The row container
 * @csspart leading - The leading icon wrapper
 * @csspart content - The title/description column
 * @csspart title - The row title
 * @csspart description - The row description
 * @csspart trailing - The trailing control wrapper
 * @csspart switch - The native switch input
 *
 * @fires input - Fired once per toggle (`detail: { checked, name }`)
 * @fires change - Fired when the switch state changes (`detail: { checked, name }`)
 */
export class ElDmSettingsSwitchTile extends BaseElement {
  static formAssociated = true;

  static properties = {
    title: { type: String, reflect: true, default: '' },
    description: { type: String, reflect: true, default: '' },
    checked: { type: Boolean, reflect: true, default: false },
    disabled: { type: Boolean, reflect: true, default: false },
    name: { type: String, reflect: true, default: '' },
    value: { type: String, reflect: true, default: 'on' },
  };

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'aria-label', 'id'];
  }

  declare title: string;
  declare description: string;
  declare checked: boolean;
  declare disabled: boolean;
  declare name: string;
  declare value: string;

  private _internals: ElementInternals | null = null;
  private _rendered = false;
  private _defaultCheckedRecorded = false;
  private _defaultChecked = false;
  private _formDisabled = false;
  private _labelObserver: MutationObserver | null = null;

  private _onSlotChange = (): void => {
    this._syncSlots();
  };

  private _onFocusIn = (): void => {
    this._observeExternalLabels();
    this._syncAccessibleName();
  };

  private _toggle(): void {
    if (this._isEffectivelyDisabled()) {
      return;
    }

    const nextChecked = !this.checked;
    this.checked = nextChecked;
    const button = this.query<HTMLButtonElement>('button[role="switch"]');
    if (button) {
      this._syncSwitchAttributes(button);
    }
    this._syncFormValue();

    const detail = this._eventDetail(nextChecked);
    this.emit('input', detail);
    this.emit('change', detail);
  }

  private _onSwitchClick = (): void => {
    this._toggle();
  };

  private _onHostClick = (event: MouseEvent): void => {
    // Only forward direct host activations (such as <label for="..."> or host.click()),
    // ignoring clicks that already originated on the shadow button or slotted content.
    if (event.composedPath()[0] !== this) {
      return;
    }
    if (this._isEffectivelyDisabled()) {
      return;
    }
    const button = this.query<HTMLButtonElement>('button[role="switch"]');
    button?.focus();
    this._toggle();
  };

  constructor() {
    super();
    if (typeof this.attachInternals === 'function') {
      try {
        this._internals = this.attachInternals();
      } catch {
        this._internals = null;
      }
    }
    preserveStringProperty(this, 'title', '');
    preserveStringProperty(this, 'description', '');
    preserveStringProperty(this, 'name', '');
    preserveStringProperty(this, 'value', 'on');
    this._wrapSyncFormProperties();
    this.attachStyles([coreSettingsSheet, coreSwitchSheet, switchButtonStyles, tileBaseStyles]);
  }

  get form(): HTMLFormElement | null {
    return this._internals?.form ?? null;
  }

  override focus(options?: FocusOptions): void {
    if (this._isEffectivelyDisabled()) {
      return;
    }
    const button = this.query<HTMLButtonElement>('button[role="switch"]');
    if (button && !button.disabled) {
      button.focus(options);
      return;
    }
    super.focus(options);
  }

  connectedCallback(): void {
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'listitem');
    }
    // Restore any pre-upgrade property assignments before capturing the reset baseline.
    super.connectedCallback();
    if (!this._defaultCheckedRecorded) {
      this._defaultChecked = Boolean(this.checked);
      this._defaultCheckedRecorded = true;
    }
    this.addEventListener('click', this._onHostClick);
    this.addEventListener('focusin', this._onFocusIn);
    this.shadowRoot.addEventListener('slotchange', this._onSlotChange);
    this._observeExternalLabels();
    this._syncState();
    queueMicrotask(() => {
      this._observeExternalLabels();
      this._syncAccessibleName();
    });
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('click', this._onHostClick);
    this.removeEventListener('focusin', this._onFocusIn);
    this.shadowRoot.removeEventListener('slotchange', this._onSlotChange);
    this._labelObserver?.disconnect();
    this._labelObserver = null;
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    super.attributeChangedCallback(name, oldValue, newValue);
    if (name === 'checked' || name === 'disabled' || name === 'value' || name === 'name') {
      this._syncFormValue();
    }
    if (name === 'aria-label' || name === 'id') {
      this._observeExternalLabels();
      this._syncAccessibleName();
    }
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    this._syncState();
  }

  formResetCallback(): void {
    this.checked = this._defaultChecked;
    this._syncState();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') {
      this.checked = state === 'checked';
      this._syncState();
    }
  }

  protected update(): void {
    if (!this._rendered) {
      this.shadowRoot.innerHTML = this._renderTemplate();
      const button = this.query<HTMLButtonElement>('button[role="switch"]');
      if (button) {
        button.addEventListener('click', this._onSwitchClick);
      }
      this._rendered = true;
    }
    this._syncState();
  }

  private _wrapSyncFormProperties(): void {
    for (const propName of ['checked', 'disabled', 'value', 'name'] as const) {
      const descriptor = Object.getOwnPropertyDescriptor(this, propName);
      if (!descriptor?.get || !descriptor.set) continue;
      const baseGet = descriptor.get;
      const baseSet = descriptor.set;
      Object.defineProperty(this, propName, {
        get: () => baseGet.call(this),
        set: (next: unknown) => {
          baseSet.call(this, next);
          this._syncFormValue();
        },
        enumerable: descriptor.enumerable,
        configurable: true,
      });
    }
  }

  private _isEffectivelyDisabled(): boolean {
    return Boolean(this.disabled || this._formDisabled);
  }

  private _submittedValue(): string {
    return this.value ?? 'on';
  }

  private _eventDetail(checked: boolean): SettingsSwitchChangeDetail {
    return {
      checked,
      ...(this.name ? { name: this.name } : {}),
    };
  }

  private _syncSwitchAttributes(button: HTMLButtonElement): void {
    const isChecked = Boolean(this.checked);
    const isDisabled = this._isEffectivelyDisabled();

    button.disabled = isDisabled;
    button.setAttribute('aria-checked', isChecked ? 'true' : 'false');
    if (this.name) {
      button.setAttribute('name', this.name);
    } else {
      button.removeAttribute('name');
    }
    button.value = this._submittedValue();
  }

  private _syncFormValue(): void {
    if (!this._internals) return;
    const isChecked = Boolean(this.checked);
    const submissionValue =
      isChecked && !this._isEffectivelyDisabled() ? this._submittedValue() : null;
    this._internals.setFormValue(submissionValue, isChecked ? 'checked' : 'unchecked');
  }

  private _syncState(): void {
    if (!this._rendered) {
      this._syncFormValue();
      return;
    }

    const titleSlot = this.query<HTMLSlotElement>('slot[name="title"]');
    if (titleSlot) {
      titleSlot.textContent = this.title || '';
    }

    const descriptionSlot = this.query<HTMLSlotElement>('slot[name="description"]');
    if (descriptionSlot) {
      descriptionSlot.textContent = this.description || '';
    }

    const button = this.query<HTMLButtonElement>('button[role="switch"]');
    if (button) {
      this._syncSwitchAttributes(button);
    }

    this._syncSlots();
    this._syncFormValue();
  }

  private _syncSlots(): void {
    const rowEl = this.query<HTMLElement>('.settings-row');
    const leadingSlot = this.query<HTMLSlotElement>('slot[name="leading"]');
    const leadingEl = this.query<HTMLElement>('.settings-row-leading');
    const descriptionSlot = this.query<HTMLSlotElement>('slot[name="description"]');
    const descriptionEl = this.query<HTMLElement>('.settings-row-description');
    const switchButton = this.query<HTMLButtonElement>('button[role="switch"]');

    const hasLeading = hasAssignedContent(leadingSlot);
    if (leadingEl) {
      leadingEl.hidden = !hasLeading;
    }
    if (rowEl) {
      rowEl.classList.toggle('has-leading', hasLeading);
    }

    const hasDescription = Boolean(this.description?.trim()) || hasAssignedContent(descriptionSlot);
    if (descriptionEl) {
      descriptionEl.hidden = !hasDescription;
    }
    if (switchButton) {
      if (hasDescription) {
        switchButton.setAttribute('aria-describedby', 'tile-description');
      } else {
        switchButton.removeAttribute('aria-describedby');
      }
    }
    this._syncAccessibleName();
  }

  private _observeExternalLabels(): void {
    this._labelObserver?.disconnect();
    this._labelObserver = null;
    if (typeof MutationObserver !== 'function') return;
    const labels = this._internals?.labels;
    if (!labels || labels.length === 0) return;

    const observer = new MutationObserver(() => {
      this._syncAccessibleName();
    });
    for (const label of Array.from(labels)) {
      observer.observe(label, {
        characterData: true,
        childList: true,
        subtree: true,
      });
    }
    this._labelObserver = observer;
  }

  private _externalLabelText(): string {
    const labels = this._internals?.labels;
    if (labels && labels.length > 0) {
      const parts: string[] = [];
      for (const label of Array.from(labels)) {
        const text = label.textContent?.trim();
        if (text) parts.push(text);
      }
      if (parts.length > 0) return parts.join(' ');
    }
    return this.getAttribute('aria-label')?.trim() ?? '';
  }

  private _syncAccessibleName(): void {
    const switchButton = this.query<HTMLButtonElement>('button[role="switch"]');
    if (!switchButton) return;
    const titleSlot = this.query<HTMLSlotElement>('slot[name="title"]');
    const hasTitle = Boolean(this.title.trim()) || hasAssignedContent(titleSlot);
    if (hasTitle) {
      switchButton.setAttribute('aria-labelledby', 'tile-title');
      switchButton.removeAttribute('aria-label');
    } else {
      switchButton.removeAttribute('aria-labelledby');
      const externalLabel = this._externalLabelText();
      if (externalLabel) {
        switchButton.setAttribute('aria-label', externalLabel);
      } else {
        switchButton.removeAttribute('aria-label');
      }
    }
  }

  private _renderTemplate(): string {
    return `
      <div class="settings-row" part="row">
        <span class="settings-row-leading" part="leading" aria-hidden="true" hidden>
          <slot name="leading"></slot>
        </span>
        <span class="settings-row-content" part="content">
          <span id="tile-title" class="settings-row-title" part="title">
            <slot name="title"></slot>
          </span>
          <span
            id="tile-description"
            class="settings-row-description"
            part="description"
            hidden
          >
            <slot name="description"></slot>
          </span>
        </span>
        <div class="settings-row-trailing" part="trailing">
          <button
            class="switch"
            part="switch"
            type="button"
            role="switch"
            aria-labelledby="tile-title"
            aria-checked="false"
            value="on"
          ></button>
        </div>
      </div>
    `;
  }
}
