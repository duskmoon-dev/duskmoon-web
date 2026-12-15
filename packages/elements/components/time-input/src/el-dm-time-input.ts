/**
 * @duskmoon-dev/el-time-input
 *
 * A time selection input component.
 */

import { BaseElement, css } from '@duskmoon-dev/el-base';
import { css as timeInputCSS } from '@duskmoon-dev/core/components/time-input';

const coreStyles = timeInputCSS
  .replace(/@layer\s+components\s*\{/, '')
  .replace(/\}\s*$/, '');

export type TimeInputColor =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'success'
  | 'warning'
  | 'error';

const styles = css`
  :host {
    display: block;
    width: 100%;
  }
  :host([hidden]) {
    display: none !important;
  }
  ${coreStyles}
`;

export class ElDmTimeInput extends BaseElement {
  static properties = {
    value: { type: String, reflect: true, default: '' },
    disabled: { type: Boolean, reflect: true },
    color: { type: String, reflect: true, default: 'primary' },
  };

  declare value: string;
  declare disabled: boolean;
  declare color: TimeInputColor;

  constructor() {
    super();
    this.attachStyles(styles);
  }

  protected update(): void {
    // Keep the native time segments and focus intact while editing.
    let input = this.shadowRoot.querySelector('input');
    if (!input) {
      super.update();
      input = this.shadowRoot.querySelector('input')!;
      for (const type of ['input', 'change']) {
        input.addEventListener(type, (event) => {
          this.value = (event.currentTarget as HTMLInputElement).value;
          this.emit(`dm-${type}`, { value: this.value });
        });
      }
    }
    input.parentElement!.className = `time-input time-input-${this.color || 'primary'}`;
    input.disabled = !!this.disabled;
    const value = this.value ?? '';
    if (input.value !== value) input.value = value;
  }

  render(): string {
    return '<div class="time-input"><input type="time" class="time-input-field" /></div>';
  }
}

export function register(): void {
  if (!customElements.get('el-dm-time-input')) {
    customElements.define('el-dm-time-input', ElDmTimeInput);
  }
}
