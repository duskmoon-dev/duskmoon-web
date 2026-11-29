import {
  mountDateTimePicker,
  type DateTimePickerController,
  type DateTimePickerOptions,
  type DateTimePreset,
  type DateTimeSelection,
} from '@duskmoon-dev/core/date-time-picker';

const HTMLElementBase = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);

export interface DateTimePickerChangeDetail {
  value: DateTimeSelection;
}

export type DateTimePickerMode = NonNullable<DateTimePickerOptions['mode']>;

export class ElDmDateTimePicker extends HTMLElementBase {
  static observedAttributes = [
    'label',
    'mode',
    'range',
    'value',
    'start',
    'end',
    'name',
    'start-name',
    'end-name',
    'start-label',
    'end-label',
    'precision',
    'time-format',
    'use-12-hours',
    'min',
    'max',
    'disabled',
    'required',
    'form',
    'size',
    'status',
  ];

  #controller?: DateTimePickerController;
  #detachedValue?: DateTimeSelection;
  #presets: readonly DateTimePreset[] = [];

  get value(): DateTimeSelection {
    if (this.#controller) return this.#controller.value;
    const value = this.#detachedValue;
    return value && typeof value !== 'string' ? [value[0], value[1]] : (value ?? null);
  }

  get mode(): DateTimePickerMode | undefined {
    const mode = this.getAttribute('mode');
    return mode === 'date' || mode === 'time' ? mode : undefined;
  }

  set mode(mode: DateTimePickerMode | undefined) {
    if (mode === undefined) this.removeAttribute('mode');
    else this.setAttribute('mode', mode);
  }

  get range(): boolean {
    return this.hasAttribute('range');
  }

  set range(range: boolean) {
    this.toggleAttribute('range', range);
  }

  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }

  set disabled(disabled: boolean) {
    this.toggleAttribute('disabled', disabled);
  }

  get required(): boolean {
    return this.hasAttribute('required');
  }

  set required(required: boolean) {
    this.toggleAttribute('required', required);
  }

  get presets(): readonly DateTimePreset[] {
    return this.#presets;
  }

  set presets(presets: readonly DateTimePreset[]) {
    this.#presets = presets;
    this.#controller?.update(this.#options());
  }

  connectedCallback() {
    for (const property of ['disabled', 'required', 'range'] as const) {
      if (Object.hasOwn(this, property)) {
        const value = this[property];
        Reflect.deleteProperty(this, property);
        this[property] = value;
      }
    }

    if (Object.hasOwn(this, 'mode')) {
      const mode = this.mode;
      Reflect.deleteProperty(this, 'mode');
      this.mode = mode;
    }

    if (Object.hasOwn(this, 'presets')) {
      const presets = this.presets;
      Reflect.deleteProperty(this, 'presets');
      this.presets = presets;
    }

    const options = this.#options();
    this.#controller = mountDateTimePicker(this, { ...options, value: this.#detachedValue });
    if (this.#detachedValue !== undefined) this.#controller.update(options);
  }

  disconnectedCallback() {
    this.#detachedValue = this.#controller?.value;
    this.#controller?.destroy();
    this.#controller = undefined;
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next) return;

    if (
      name === 'mode' ||
      name === 'range' ||
      (this.range ? name === 'start' || name === 'end' : name === 'value')
    ) {
      this.#detachedValue = undefined;
      if (this.#controller) {
        this.#controller.destroy();
        this.#controller = mountDateTimePicker(this, this.#options());
      }
      return;
    }

    this.#controller?.update(this.#options());
  }

  #options(): DateTimePickerOptions {
    const attribute = (name: string) => this.getAttribute(name) ?? undefined;
    const start = attribute('start');
    const end = attribute('end');
    const size = attribute('size');
    const status = attribute('status');
    const field = { form: attribute('form'), required: this.required };

    return {
      mode: this.mode,
      range: this.range,
      label: attribute('label'),
      defaultValue: this.range ? (start && end ? [start, end] : null) : this.getAttribute('value'),
      precision: attribute('precision') === 'minute' ? 'minute' : 'second',
      timeFormat: attribute('time-format'),
      use12Hours: this.hasAttribute('use-12-hours'),
      min: attribute('min'),
      max: attribute('max'),
      disabled: this.disabled,
      size: size === 'sm' || size === 'lg' ? size : 'md',
      status: status === 'success' || status === 'error' ? status : undefined,
      showNow: this.mode === 'time' || !this.range,
      presets: this.#presets,
      input: { ...field, name: attribute('name') },
      startInput: { ...field, name: attribute('start-name'), label: attribute('start-label') },
      endInput: { ...field, name: attribute('end-name'), label: attribute('end-label') },
      onChange: (value) =>
        this.dispatchEvent(
          new CustomEvent<DateTimePickerChangeDetail>('change', {
            bubbles: true,
            composed: true,
            detail: { value },
          }),
        ),
    };
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'el-dm-date-time-picker': ElDmDateTimePicker;
  }
}
