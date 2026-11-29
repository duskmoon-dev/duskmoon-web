import dayjs, { type Dayjs } from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import utc from 'dayjs/plugin/utc';
import { renderCalendar } from './calendar.js';
import type {
  DateTimeDisabledTimeConfig,
  DateTimePickerController,
  DateTimePickerInputOptions,
  DateTimePickerOptions,
  DateTimePreset,
  DateTimePrecision,
  DateTimeRangeValue,
  DateTimeSelection,
} from './types.js';

export type * from './types.js';

dayjs.extend(utc);
dayjs.extend(customParseFormat);

const DATE = 'YYYY-MM-DD';
const CLOCK = 'HH:mm:ss';
const CLOCK_DATE = '2000-01-01';
const EMPTY_CLOCK = dayjs.utc(`${CLOCK_DATE}T00:00:00Z`);
const MINUTE = `${DATE}THH:mm`;
const SECOND = `${MINUTE}:ss`;
const TIME_PARTS = [
  { unit: 'hour', label: 'Hour', length: 24 },
  { unit: 'minute', label: 'Minute', length: 60 },
  { unit: 'second', label: 'Second', length: 60 },
] as const;

type Endpoint = 0 | 1;
type Draft = [string, string];
type TimeUnit = (typeof TIME_PARTS)[number]['unit'];
type InputContainers = readonly [HTMLElement, HTMLElement];

export function wholeDayRange(days: number, daysAgo = 0): DateTimeRangeValue {
  if (!Number.isSafeInteger(days) || days < 1 || !Number.isSafeInteger(daysAgo) || daysAgo < 0) {
    throw new RangeError('Expected a positive day count and a non-negative day offset.');
  }
  const today = dayjs().format(DATE);
  const end = dayjs.utc(`${today}T00:00:00Z`).subtract(daysAgo, 'day');
  const start = end.subtract(days - 1, 'day');
  return [`${start.format(DATE)}T00:00:00`, `${end.format(DATE)}T23:59:59`];
}

let nextId = 0;

// UTC provides a stable arithmetic frame for civil time. The value has no offset.
function readValue(text: unknown, minuteOnly = false): Dayjs | null {
  if (typeof text !== 'string') return null;
  const value = text.trim().replace(' ', 'T');
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?$/.test(value)) return null;
  const format = value.length === 16 ? MINUTE : SECOND;
  const parsed = dayjs.utc(`${value}Z`);
  if (!parsed.isValid() || parsed.year() < 1 || parsed.format(format) !== value) return null;
  return minuteOnly && parsed.second() !== 0 ? null : parsed;
}

export function normalizeDateTimeValue(value: unknown, precision: DateTimePrecision = 'second') {
  return normalizeDateTimePickerValue(value, { precision });
}

function sameSelection(left: DateTimeSelection, right: DateTimeSelection) {
  return Array.isArray(left) && Array.isArray(right)
    ? left[0] === right[0] && left[1] === right[1]
    : left === right;
}

function setAttribute(element: HTMLElement, name: string, value?: string) {
  if (value) element.setAttribute(name, value);
  else element.removeAttribute(name);
}

function disabledTime(date: Dayjs, restriction: DateTimeDisabledTimeConfig | undefined) {
  return Boolean(
    restriction?.disabledHours?.().includes(date.hour()) ||
    restriction?.disabledMinutes?.(date.hour()).includes(date.minute()) ||
    restriction?.disabledSeconds?.(date.hour(), date.minute()).includes(date.second()),
  );
}

function disabledTimeParts(
  unit: TimeUnit,
  clock: Dayjs,
  restriction: DateTimeDisabledTimeConfig | undefined,
) {
  if (unit === 'hour') return restriction?.disabledHours?.();
  if (unit === 'minute') return restriction?.disabledMinutes?.(clock.hour());
  return restriction?.disabledSeconds?.(clock.hour(), clock.minute());
}

function readClock(text: string, format: string) {
  if (!text) return null;
  const parsed = dayjs.utc(`${CLOCK_DATE} ${text}`, `${DATE} ${format}`, true);
  if (parsed.isValid()) return parsed;

  const clock = /^(\d{1,2}):(\d\d)(?::(\d\d))?\s*([ap]m)?$/i.exec(text);
  if (!clock) return null;
  const [, rawHour, minute, second = '00', meridiem] = clock;
  let hour = Number(rawHour);
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (meridiem.toLowerCase() === 'pm' ? 12 : 0);
  }
  return readValue(`${CLOCK_DATE}T${String(hour).padStart(2, '0')}:${minute}:${second}`);
}

type DateTimeValueOptions = Pick<
  DateTimePickerOptions,
  'mode' | 'precision' | 'timeFormat' | 'use12Hours'
>;

function valueFormat(options: DateTimeValueOptions) {
  if (options.mode === 'date') return DATE;
  if (options.mode === 'time') return CLOCK;
  return SECOND;
}

function displayFormat(options: DateTimeValueOptions) {
  const minuteOnly = options.precision === 'minute';
  if (options.mode === 'date') return DATE;
  if (options.mode === 'time') {
    if (options.timeFormat) return options.timeFormat;
    if (options.use12Hours) return minuteOnly ? 'h:mm A' : 'h:mm:ss A';
    return minuteOnly ? 'HH:mm' : CLOCK;
  }
  return minuteOnly ? `${DATE} HH:mm` : `${DATE} ${CLOCK}`;
}

function readPickerValue(text: unknown, options: DateTimeValueOptions, bounds = false) {
  if (typeof text !== 'string') return null;
  const value = text.trim();
  const { mode } = options;
  const minuteOnly = options.precision === 'minute' && !bounds;
  if (mode === 'date') {
    return /^\d{4}-\d\d-\d\d$/.test(value) ? readValue(`${value}T00:00:00`) : null;
  }
  if (mode === 'time') {
    const clock = readClock(value, displayFormat(options));
    return clock && (!minuteOnly || clock.second() === 0) ? clock : null;
  }
  return readValue(value, minuteOnly);
}

export function normalizeDateTimePickerValue(
  value: unknown,
  options: DateTimeValueOptions = {},
): string | null {
  return readPickerValue(value, options)?.format(valueFormat(options)) ?? null;
}

class Picker implements DateTimePickerController {
  #root: HTMLElement;
  #options: DateTimePickerOptions;
  #lifetime = new AbortController();
  #inputs!: [HTMLInputElement, HTMLInputElement];
  #formFields!: [HTMLInputElement, HTMLInputElement];
  #label!: HTMLElement;
  #anchor!: HTMLElement;
  #trigger!: HTMLButtonElement;
  #clear!: HTMLButtonElement;
  #now!: HTMLButtonElement;
  #apply!: HTMLButtonElement;
  #panel!: HTMLElement;
  #presetList!: HTMLElement;
  #calendar!: HTMLElement;
  #error!: HTMLElement;
  #endpoints!: [HTMLButtonElement, HTMLButtonElement];
  #timeInputs!: { unit: TimeUnit; select: HTMLSelectElement }[];
  #initial: DateTimeSelection = null;
  #value: DateTimeSelection = null;
  #draft: Draft = ['', ''];
  #clockDraft: [string?, string?] = [];
  #active: Endpoint = 0;
  #month = '';
  #openListeners?: AbortController;
  #focusReturn?: HTMLElement;
  #requestedOpen?: { index: Endpoint; source: HTMLElement; focus: boolean; text?: string };
  #restoreFocus = false;
  #reportedInvalid = false;
  #resetTree?: Node;
  #resetListeners = new AbortController();
  #resetObserver?: MutationObserver;

  get value(): DateTimeSelection {
    return typeof this.#value === 'string' || this.#value === null ? this.#value : [...this.#value];
  }

  get #range() {
    return Boolean(this.#options.range);
  }

  get #minuteOnly() {
    return this.#options.precision === 'minute';
  }

  get #valueFormat() {
    return valueFormat(this.#options);
  }

  get #displayFormat() {
    return displayFormat(this.#options);
  }

  get #fieldName() {
    return this.#options.mode ?? 'date and time';
  }

  constructor(
    root: HTMLElement,
    options: DateTimePickerOptions,
    inputContainers?: InputContainers,
  ) {
    this.#root = root;
    this.#options = options;
    this.#initial = this.#normalize(options.defaultValue);
    this.#value = options.value === undefined ? this.#initial : this.#normalize(options.value);
    this.#mount(inputContainers);
    this.#syncOptions();
    this.#syncCommitted();
    if (options.open ?? options.defaultOpen) this.#open(this.#active, this.#trigger);
  }

  update(options: DateTimePickerOptions) {
    if (this.#lifetime.signal.aborted) return;
    const previous = this.#options;
    this.#options = options;
    const rangeChanged = Boolean(previous.range) !== this.#range;
    const modeChanged = previous.mode !== options.mode;
    const precisionChanged = (previous.precision === 'minute') !== this.#minuteOnly;
    const formatChanged =
      previous.timeFormat !== options.timeFormat || previous.use12Hours !== options.use12Hours;
    const constraintsChanged =
      previous.min !== options.min ||
      previous.max !== options.max ||
      previous.disabledDate !== options.disabledDate ||
      previous.disabledTime !== options.disabledTime;
    if (rangeChanged || modeChanged || precisionChanged) {
      this.#initial = this.#normalize(options.defaultValue);
    }
    const value =
      options.value === undefined ? this.#normalize(this.#value) : this.#normalize(options.value);
    const changed =
      rangeChanged ||
      modeChanged ||
      precisionChanged ||
      formatChanged ||
      !sameSelection(value, this.#value);
    this.#value = value;
    if (rangeChanged) this.#active = 0;
    if (modeChanged) this.#syncMode();
    else if (precisionChanged || formatChanged) this.#syncTimeColumns();
    this.#syncOptions();
    if (this.#openListeners && (options.disabled || options.open === false)) {
      this.#close(this.#restoreFocus && !options.disabled);
      this.#restoreFocus = false;
    } else if (!this.#openListeners && options.open && !options.disabled) {
      const request = this.#requestedOpen;
      this.#requestedOpen = undefined;
      this.#open(
        request?.index ?? this.#active,
        request?.source ?? this.#trigger,
        request?.focus,
        request?.text,
      );
    } else if (this.#openListeners) {
      if (changed) {
        this.#resetDraft();
        this.#syncInputs();
        this.#selectEndpoint(this.#active, true);
      } else if (constraintsChanged) {
        this.#updatePanel();
      }
      if (
        previous.presets !== options.presets ||
        rangeChanged ||
        modeChanged ||
        precisionChanged ||
        formatChanged ||
        constraintsChanged
      ) {
        this.#renderPresets();
        this.#position();
      }
    }
    this.#syncCommitted();
  }

  destroy() {
    this.#close(false);
    this.#lifetime.abort();
    this.#resetListeners.abort();
    this.#resetObserver?.disconnect();
    this.#root.replaceChildren();
    this.#root.classList.remove('dm-datetime-picker');
    for (const name of ['data-mode', 'data-range', 'data-size', 'data-status']) {
      this.#root.removeAttribute(name);
    }
  }

  #mount(inputContainers?: InputContainers) {
    this.#root.innerHTML = `
      <fieldset class="dm-datetime-fieldset">
        <legend class="dm-datetime-label"></legend>
        <div class="dm-datetime-fields">
          <input class="datetime-picker-input" type="text" autocomplete="off" data-input="0">
          <span class="dm-datetime-separator" aria-hidden="true"><span data-separator-text></span></span>
          <input class="datetime-picker-input" type="text" autocomplete="off" data-input="1">
          <div class="dm-datetime-actions">
            <button class="btn btn-sm btn-ghost dm-datetime-clear" type="button" aria-label="Clear selection">×</button>
            <button class="btn btn-sm btn-ghost dm-datetime-trigger" type="button" aria-haspopup="dialog" aria-expanded="false">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                <g data-icon="calendar">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M8 3v4m8-4v4M3 10h18" />
                </g>
                <g data-icon="clock">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" stroke-linecap="round" stroke-linejoin="round" />
                </g>
              </svg>
            </button>
          </div>
        </div>
      </fieldset>
      <input type="hidden" data-form-field="0">
      <input type="hidden" data-form-field="1">
      <div class="datepicker-dropdown dm-datetime-panel" role="dialog" popover="manual" hidden>
        <div class="dm-datetime-endpoints">
          <button class="btn btn-sm" type="button" data-endpoint="0" aria-label="Start">
            Start <span aria-hidden="true"></span>
          </button>
          <button class="btn btn-sm" type="button" data-endpoint="1" aria-label="End">
            End <span aria-hidden="true"></span>
          </button>
        </div>
        <div class="dm-datetime-presets" role="group" aria-label="Quick ranges" hidden></div>
        <div class="datetime-picker-body dm-datetime-body">
          <div class="datetime-picker-calendar"></div>
          <div class="datetime-picker-time-panel">
            <div class="datetime-picker-time-header">Time</div>
            <div class="datetime-picker-time-columns dm-datetime-times"></div>
          </div>
        </div>
        <p class="dm-datetime-error" aria-live="polite" hidden></p>
        <div class="datepicker-footer dm-datetime-footer">
          <button class="btn btn-sm btn-ghost dm-datetime-now" type="button">Now</button>
          <button class="btn btn-sm btn-ghost dm-datetime-cancel" type="button">Cancel</button>
          <button class="btn btn-sm btn-primary dm-datetime-apply" type="button">Apply</button>
        </div>
      </div>`;

    const find = <T extends HTMLElement>(selector: string) =>
      this.#root.querySelector<T>(selector)!;
    inputContainers?.forEach((container, index) => {
      find(`[data-input="${index}"]`).replaceWith(container);
    });
    this.#label = find('.dm-datetime-label');
    this.#anchor = find('.dm-datetime-fields');
    this.#trigger = find('.dm-datetime-trigger');
    this.#clear = find('.dm-datetime-clear');
    this.#now = find('.dm-datetime-now');
    this.#apply = find('.dm-datetime-apply');
    this.#panel = find('.dm-datetime-panel');
    this.#presetList = find('.dm-datetime-presets');
    this.#calendar = find('.datetime-picker-calendar');
    this.#error = find('.dm-datetime-error');
    this.#inputs = [find('[data-input="0"]'), find('[data-input="1"]')];
    this.#formFields = [find('[data-form-field="0"]'), find('[data-form-field="1"]')];
    this.#endpoints = [find('[data-endpoint="0"]'), find('[data-endpoint="1"]')];

    const id = `dm-datetime-${++nextId}`;
    this.#panel.id = `${id}-panel`;
    this.#error.id = `${id}-error`;
    this.#trigger.setAttribute('aria-controls', this.#panel.id);
    this.#syncMode();

    const { signal } = this.#lifetime;
    for (const index of [0, 1] as const) {
      const input = this.#inputs[index];
      input.addEventListener(
        'focus',
        () => {
          if (this.#openListeners) this.#selectEndpoint(index);
        },
        { signal },
      );
      input.addEventListener('click', () => this.#requestOpen(index, input), { signal });
      input.addEventListener(
        'input',
        () => {
          const text = input.value;
          this.#requestOpen(index, input, false, text);
          if (this.#openListeners) this.#updateDraft(text);
          else this.#syncInputs();
        },
        { signal },
      );
      input.addEventListener(
        'invalid',
        () => {
          this.#reportedInvalid = true;
          this.#syncInvalidState();
        },
        { signal },
      );
      input.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            this.#requestOpen(index, input, true);
          }
          if (event.key === 'Enter' && this.#openListeners) {
            event.preventDefault();
            this.#confirm();
          }
        },
        { signal },
      );
      this.#endpoints[index].addEventListener('click', () => this.#selectEndpoint(index));
    }
    // Adapters may delegate listeners at the input's container. Let them receive drafts
    // before isolating those events from the form, which observes confirmed changes.
    for (const type of ['input', 'change']) {
      this.#anchor.addEventListener(type, (event) => event.stopPropagation(), { signal });
    }

    this.#trigger.addEventListener('click', () => {
      if (this.#openListeners) this.#requestClose(true);
      else this.#requestOpen(this.#active, this.#trigger, true);
    });
    this.#clear.addEventListener('click', () => {
      this.#requestClose(false);
      this.#commit(null);
      this.#inputs[this.#active].focus();
    });
    this.#now.addEventListener('click', () => {
      const now = this.#minuteOnly ? dayjs().startOf('minute') : dayjs();
      const text = now.format(this.#displayFormat);
      if (this.#options.mode === 'time') {
        const clock = now.format(CLOCK);
        if (this.#range) {
          this.#draft = [text, text];
          this.#clockDraft = [clock, clock];
          this.#syncInputs();
        }
        this.#updateDraft(text, clock);
      } else {
        this.#updateDraft(text);
      }
      this.#revealTimeSelection();
    });
    this.#apply.addEventListener('click', () => this.#confirm());
    find('.dm-datetime-cancel').addEventListener('click', () => this.#requestClose(true));
    this.#root.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape' && this.#openListeners) {
          event.preventDefault();
          event.stopPropagation();
          this.#requestClose(true);
        }
      },
      { signal },
    );
    this.#root.addEventListener(
      'focusout',
      (event) => {
        if (event.relatedTarget instanceof Node && !this.#root.contains(event.relatedTarget)) {
          this.#requestClose(false);
        }
      },
      { signal },
    );
    this.#resetObserver = new MutationObserver((records) => {
      const previousTree = this.#resetTree;
      this.#syncResetTree();
      if (previousTree !== this.#resetTree || this.#labelsChanged(records)) {
        this.#syncAccessibleNames();
      }
    });
    this.#syncResetTree();
  }

  #syncResetTree = () => {
    const tree = this.#root.getRootNode();
    if (tree === this.#resetTree) return;
    this.#resetTree = tree;
    this.#resetListeners.abort();
    this.#resetListeners = new AbortController();
    tree.addEventListener('reset', this.#onReset, {
      signal: this.#resetListeners.signal,
      capture: true,
    });
    this.#resetObserver?.disconnect();
    const observed = {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['id', 'for'],
      attributeOldValue: true,
    };
    this.#resetObserver?.observe(tree, observed);
    if (tree === this.#root) {
      this.#resetObserver?.observe(this.#root.ownerDocument, observed);
    }
  };

  #labelsChanged(records: MutationRecord[]) {
    const ids = new Set(this.#inputs.map((input) => input.id).filter(Boolean));
    return records.some((record) => {
      if (record.type === 'attributes') {
        if (this.#inputs.includes(record.target as HTMLInputElement)) return true;
        const label = record.target as HTMLLabelElement;
        return (
          label.localName === 'label' && (ids.has(label.htmlFor) || ids.has(record.oldValue ?? ''))
        );
      }
      return [...record.addedNodes, ...record.removedNodes].some((node) => {
        if (node.contains(this.#root)) return true;
        if (node.nodeType !== 1 || !ids.size) return false;
        const element = node as Element;
        const labels =
          element.localName === 'label' ? [element] : element.querySelectorAll('label');
        return Array.from(labels).some((label) => ids.has(label.getAttribute('for') ?? ''));
      });
    });
  }

  #onReset = (event: Event) => {
    const associated =
      event.target === this.#inputs[0].form ||
      (this.#range && event.target === this.#inputs[1].form);
    if (!associated) return;
    queueMicrotask(() => {
      if (event.defaultPrevented || this.#lifetime.signal.aborted) return;
      this.#reportedInvalid = false;
      this.#requestClose(false);
      if (this.#options.value === undefined) this.#value = this.#initial;
      if (this.#openListeners) {
        this.#resetDraft();
        this.#syncInputs();
        this.#selectEndpoint(this.#active, true);
      }
      this.#syncCommitted();
    });
  };

  #normalize(selection?: DateTimeSelection): DateTimeSelection {
    const parse = (text: string) => normalizeDateTimePickerValue(text, this.#options);
    if (!this.#range) return typeof selection === 'string' ? parse(selection) : null;
    if (!Array.isArray(selection)) return null;
    const start = parse(selection[0]);
    const end = parse(selection[1]);
    // Pure date and clock adapters can receive existing ranges with a missing endpoint.
    if (this.#options.mode && (start || end)) return [start ?? '', end ?? ''];
    return start && end ? [start, end] : null;
  }

  #read(text: unknown, bounds = false) {
    return readPickerValue(text, this.#options, bounds);
  }

  #syncMode() {
    const { mode } = this.#options;
    const clockOnly = mode === 'time';
    setAttribute(this.#root, 'data-mode', mode);
    this.#calendar.hidden = clockOnly;
    if (clockOnly) this.#calendar.replaceChildren();
    this.#root.querySelector<HTMLElement>('.datetime-picker-time-panel')!.hidden = mode === 'date';
    this.#trigger.querySelector('[data-icon="calendar"]')!.toggleAttribute('hidden', clockOnly);
    this.#trigger.querySelector('[data-icon="clock"]')!.toggleAttribute('hidden', !clockOnly);
    this.#syncTimeColumns();
  }

  #syncOptions() {
    this.#syncResetTree();
    const { label, size, status, disabled, input, startInput, endInput } = this.#options;
    const fieldName = this.#fieldName;
    const defaultLabel = `${fieldName[0].toUpperCase()}${fieldName.slice(1)}`;
    const name = label ?? (this.#range ? `${defaultLabel} range` : defaultLabel);
    this.#root.classList.add('dm-datetime-picker');
    this.#label.textContent = name;
    this.#label.hidden = !label;
    this.#panel.setAttribute('aria-label', `Choose ${name.toLowerCase()}`);
    this.#trigger.setAttribute('aria-label', `Open ${name.toLowerCase()} picker`);
    this.#root.toggleAttribute('data-range', this.#range);
    setAttribute(this.#root, 'data-size', size);
    setAttribute(this.#root, 'data-status', status);
    this.#inputs[1].hidden = !this.#range;
    const separator = this.#root.querySelector<HTMLElement>('.dm-datetime-separator')!;
    separator.hidden = !this.#range;
    separator.querySelector('[data-separator-text]')!.textContent = this.#options.separator ?? '–';
    this.#root.querySelector<HTMLElement>('.dm-datetime-endpoints')!.hidden = !this.#range;
    this.#now.hidden = (this.#range && this.#options.mode !== 'time') || !this.#options.showNow;
    this.#trigger.disabled = Boolean(disabled);

    const inputs = this.#range ? [startInput, endInput] : [input, undefined];
    for (const index of [0, 1] as const) {
      const config = inputs[index];
      const visible = this.#inputs[index];
      const hidden = this.#formFields[index];
      visible.disabled = Boolean(disabled);
      setAttribute(visible, 'autocomplete', config?.autoComplete ?? 'off');
      visible.placeholder = config?.placeholder ?? this.#displayFormat;
      setAttribute(visible, 'id', config?.id);
      setAttribute(visible, 'form', config?.form);
      setAttribute(
        visible,
        'aria-describedby',
        [config?.ariaDescribedBy, this.#error.id].filter(Boolean).join(' '),
      );
      setAttribute(visible, 'aria-labelledby', config?.ariaLabelledBy);
      visible.required = Boolean(config?.required);
      setAttribute(visible, 'aria-required', config?.required ? 'true' : undefined);
      setAttribute(
        visible,
        'maxlength',
        config?.maxLength === undefined ? undefined : String(config.maxLength),
      );
      visible.readOnly = Boolean(config?.readOnly);
      hidden.disabled = Boolean(disabled);
      setAttribute(hidden, 'name', config?.name);
      setAttribute(hidden, 'form', config?.form);
    }
    this.#syncAccessibleNames();
  }

  #syncAccessibleNames() {
    const configs = this.#range
      ? [this.#options.startInput, this.#options.endInput]
      : [this.#options.input];
    for (const [index, input] of this.#inputs.entries()) {
      const config = configs[index];
      const fallback = this.#range
        ? `${index === 0 ? 'Start' : 'End'} ${this.#fieldName}`
        : (this.#label.textContent ?? undefined);
      const hasLabel = Boolean(config?.ariaLabelledBy || input.labels?.length);
      const label = config?.label ?? (hasLabel ? undefined : fallback);
      if (input.getAttribute('aria-label') !== (label || null)) {
        setAttribute(input, 'aria-label', label);
      }
    }
  }

  #format(value: string) {
    if (this.#options.mode === 'date') return value;
    if (this.#options.mode === 'time') {
      return readValue(`${CLOCK_DATE}T${value}`)?.format(this.#displayFormat) ?? '';
    }
    return (this.#minuteOnly ? value.slice(0, 16) : value).replace('T', ' ');
  }

  #committedFields(value: DateTimeSelection = this.#value): Draft {
    if (Array.isArray(value)) return [this.#format(value[0]), this.#format(value[1])];
    return [this.#format(typeof value === 'string' ? value : ''), ''];
  }

  #resetDraft(value: DateTimeSelection = this.#value) {
    this.#draft = this.#committedFields(value);
    // Display formats can omit seconds or meridiem. Keep exact clock selections until edited.
    this.#clockDraft =
      this.#options.mode === 'time' && value !== null
        ? typeof value === 'string'
          ? [value]
          : [...value]
        : [];
  }

  #readDraft(index: Endpoint) {
    return this.#read(this.#clockDraft[index] ?? this.#draft[index]);
  }

  #syncInputs() {
    const values = this.#openListeners ? this.#draft : this.#committedFields();
    for (const index of [0, 1] as const) {
      if (this.#inputs[index].value !== values[index]) this.#inputs[index].value = values[index];
    }
    this.#syncRequired();
  }

  #syncRequired() {
    const configs = this.#range
      ? [this.#options.startInput, this.#options.endInput]
      : [this.#options.input];
    const value = typeof this.#value === 'string' ? [this.#value] : this.#value;
    for (const [index, input] of this.#inputs.entries()) {
      // An erased draft must not make the confirmed submitted value missing.
      input.required = Boolean(configs[index]?.required && (!value?.[index] || input.value));
    }
  }

  #inputValidation(value: string, config?: DateTimePickerInputOptions) {
    if (!value) return config?.required ? `Choose a ${this.#fieldName}.` : '';
    if (
      config?.minLength !== undefined &&
      config.minLength >= 0 &&
      value.length < config.minLength
    ) {
      return `Use at least ${config.minLength} characters.`;
    }
    if (
      config?.maxLength !== undefined &&
      config.maxLength >= 0 &&
      value.length > config.maxLength
    ) {
      return `Use at most ${config.maxLength} characters.`;
    }
    if (config?.pattern === undefined) return '';
    const validator = this.#root.ownerDocument.createElement('input');
    validator.pattern = config.pattern;
    validator.value = value;
    return validator.validity.patternMismatch
      ? validator.validationMessage || 'Match the requested format.'
      : '';
  }

  #syncCommitted() {
    const defaults = this.#committedFields(
      this.#options.value === undefined ? this.#initial : this.#value,
    );
    this.#clear.hidden = Boolean(
      this.#options.disabled || this.#options.allowClear === false || this.#value === null,
    );
    const config = this.#range
      ? [this.#options.startInput, this.#options.endInput]
      : [this.#options.input];
    const value = typeof this.#value === 'string' ? [this.#value] : this.#value;
    const validation = this.#validation([value?.[0] ?? '', value?.[1] ?? '']);
    const messages = config.map(
      (input, index) => validation.message || this.#inputValidation(value?.[index] ?? '', input),
    );
    for (const index of [0, 1] as const) {
      if (this.#inputs[index].defaultValue !== defaults[index]) {
        this.#inputs[index].defaultValue = defaults[index];
      }
      this.#formFields[index].value = value?.[index] ?? '';
      this.#inputs[index].setCustomValidity(messages[index] ?? '');
    }
    this.#syncInputs();
    if (!messages.some(Boolean)) {
      this.#reportedInvalid = false;
    }
    this.#syncInvalidState();
  }

  #requestOpen(index: Endpoint, source: HTMLElement, focus = false, text?: string) {
    this.#syncResetTree();
    if (this.#trigger.matches(':disabled')) return;
    if (this.#openListeners) {
      this.#open(index, source, focus, text);
      return;
    }
    if (this.#options.open === false) {
      this.#requestedOpen = { index, source, focus, text };
    } else {
      this.#open(index, source, focus, text);
    }
    this.#options.onOpenChange?.(true);
  }

  #requestClose(restoreFocus: boolean) {
    if (!this.#openListeners) return;
    if (this.#options.open === true) this.#restoreFocus = restoreFocus;
    else this.#close(restoreFocus);
    this.#options.onOpenChange?.(false);
  }

  #open(index: Endpoint, source: HTMLElement, focusPanel = false, text?: string) {
    if (this.#trigger.matches(':disabled')) return;
    this.#focusReturn = source;
    if (!this.#openListeners) {
      this.#resetDraft();
      if (text !== undefined) {
        this.#draft[index] = text;
        this.#clockDraft[index] = undefined;
      }
      this.#selectEndpoint(index, true);
      this.#renderPresets();
      this.#panel.hidden = false;
      if (this.#panel.isConnected) this.#panel.showPopover?.();
      this.#trigger.setAttribute('aria-expanded', 'true');
      this.#openListeners = new AbortController();
      const { signal } = this.#openListeners;
      const document = this.#root.ownerDocument;
      const window = document.defaultView;
      const internalPointerEvents = new WeakSet<Event>();
      this.#root.addEventListener('pointerdown', (event) => internalPointerEvents.add(event), {
        signal,
      });
      document.addEventListener(
        'pointerdown',
        (event) => {
          if (!internalPointerEvents.has(event) && !event.composedPath().includes(this.#root)) {
            this.#requestClose(false);
          }
        },
        { signal },
      );
      window?.addEventListener('scroll', this.#position, { signal, capture: true });
      window?.addEventListener('resize', this.#position, { signal });
      this.#syncInputs();
      this.#position();
      this.#revealTimeSelection();
    } else {
      this.#selectEndpoint(index);
    }

    if (focusPanel) {
      (
        this.#presetList.querySelector<HTMLButtonElement>('button:not(:disabled)') ??
        this.#calendar.querySelector<HTMLButtonElement>(
          '.dm-datetime-years:not([hidden]) [data-year][tabindex="0"]',
        ) ??
        this.#calendar.querySelector<HTMLButtonElement>('[data-date][tabindex="0"]') ??
        this.#timeInputs.find(({ select }) => !select.disabled)?.select ??
        this.#apply
      ).focus();
    }
  }

  #close(restoreFocus: boolean) {
    if (!this.#openListeners) return;
    this.#openListeners.abort();
    this.#openListeners = undefined;
    if (this.#panel.isConnected) this.#panel.hidePopover?.();
    this.#panel.hidden = true;
    this.#trigger.setAttribute('aria-expanded', 'false');
    this.#syncCommitted();
    this.#showError('');
    if (restoreFocus) this.#focusReturn?.focus();
  }

  #position = () => {
    const anchor = this.#anchor.getBoundingClientRect();
    const panel = this.#panel.getBoundingClientRect();
    const { clientWidth, clientHeight } = this.#root.ownerDocument.documentElement;
    const margin = 8;
    const below = anchor.bottom + margin;
    const above = anchor.top - panel.height - margin;
    const top = below + panel.height > clientHeight - margin && above >= margin ? above : below;
    this.#panel.style.top = `${Math.max(margin, Math.min(top, clientHeight - panel.height - margin))}px`;
    this.#panel.style.left = `${Math.max(margin, Math.min(anchor.left, clientWidth - panel.width - margin))}px`;
  };

  #selectEndpoint(index: Endpoint, force = false) {
    if (this.#active === index && !force) return;
    this.#active = index;
    const value =
      this.#read(this.#draft[index], true) ?? this.#read(this.#draft[index === 0 ? 1 : 0], true);
    this.#month = (value ?? dayjs()).format('YYYY-MM');
    const { min, max } = this.#bounds();
    if (min && this.#month < min.format('YYYY-MM')) this.#month = min.format('YYYY-MM');
    if (max && this.#month > max.format('YYYY-MM')) this.#month = max.format('YYYY-MM');
    this.#updatePanel();
    if (this.#openListeners) this.#revealTimeSelection();
  }

  #updateDraft(text: string, clock?: string) {
    this.#draft[this.#active] = text;
    this.#clockDraft[this.#active] = clock;
    const input = this.#inputs[this.#active];
    if (input.value !== text) input.value = text;
    this.#syncRequired();
    const date = this.#read(text, true);
    if (date) this.#month = date.format('YYYY-MM');
    this.#updatePanel();
  }

  #readPreset(preset: DateTimePreset): DateTimeSelection {
    const raw = typeof preset.value === 'function' ? preset.value() : preset.value;
    if (typeof raw === 'string') return this.#range ? null : this.#validation([raw, '']).value;
    if (!this.#range || !raw) return null;
    if ('days' in raw) {
      if (this.#options.mode === 'time') return null;
      const offset = raw.daysAgo ?? 0;
      if (
        !Number.isSafeInteger(raw.days) ||
        raw.days < 1 ||
        !Number.isSafeInteger(offset) ||
        offset < 0
      )
        return null;
      const range = wholeDayRange(raw.days, offset);
      if (this.#options.mode === 'date') {
        return this.#validation([range[0].slice(0, 10), range[1].slice(0, 10)]).value;
      }
      return this.#validation(this.#minuteOnly ? [range[0], range[1].slice(0, 16)] : range).value;
    }
    if (typeof raw[0] !== 'string' || typeof raw[1] !== 'string') return null;
    return this.#validation(raw).value;
  }

  #renderPresets() {
    const presets = this.#options.presets ?? [];
    this.#presetList.setAttribute(
      'aria-label',
      this.#range ? 'Quick ranges' : this.#options.mode === 'time' ? 'Quick times' : 'Quick dates',
    );
    this.#presetList.hidden = presets.length === 0;
    this.#presetList.replaceChildren(
      ...presets.map((preset) => {
        const button = this.#root.ownerDocument.createElement('button');
        button.className = 'btn btn-sm btn-outline';
        button.type = 'button';
        button.textContent = preset.label;
        button.disabled = !this.#readPreset(preset);
        button.addEventListener('click', () => {
          const value = this.#readPreset(preset);
          if (!value) {
            button.disabled = true;
            return;
          }
          this.#resetDraft(value);
          this.#syncInputs();
          this.#selectEndpoint(0, true);
        });
        return button;
      }),
    );
  }

  #bounds() {
    const min = this.#read(this.#options.min, true);
    const max = this.#read(this.#options.max, true);
    return this.#minuteOnly
      ? {
          min: min?.add(min.second() ? 1 : 0, 'minute').startOf('minute'),
          max: max?.startOf('minute'),
        }
      : { min, max };
  }

  #endpoint(index: number) {
    return this.#range ? (index === 0 ? 'start' : 'end') : undefined;
  }

  #defaultTime(date: string) {
    const configured = this.#options.defaultTime;
    const time = typeof configured === 'string' ? configured : configured?.[this.#active];
    return (
      (time && readValue(`${date}T${time}`, this.#minuteOnly)?.format('HH:mm:ss')) || '00:00:00'
    );
  }

  #timeRestriction(value: Dayjs, index: number) {
    return this.#options.mode === 'date'
      ? undefined
      : this.#options.disabledTime?.(
          value.format(this.#options.mode === 'time' ? CLOCK : DATE),
          this.#endpoint(index),
        );
  }

  #updatePanel() {
    const { min, max } = this.#bounds();
    const value = this.#readDraft(this.#active);
    for (const index of [0, 1] as const) {
      const button = this.#endpoints[index];
      button.setAttribute('aria-pressed', String(index === this.#active));
      button.classList.toggle('btn-primary', index === this.#active);
      button.classList.toggle('btn-ghost', index !== this.#active);
      button.firstElementChild!.textContent = this.#draft[index];
    }

    if (this.#options.mode !== 'time') {
      const dates = this.#draft.map((text) => this.#read(text, true)?.format(DATE));
      renderCalendar(this.#calendar, {
        month: this.#month,
        today: dayjs().format(DATE),
        selectedDate: value?.format(DATE) ?? '',
        rangeStart: this.#range ? (dates[0] ?? '') : undefined,
        rangeEnd: this.#range ? (dates[1] ?? '') : undefined,
        minDate: min?.format(DATE),
        maxDate: max?.format(DATE),
        disabledDate: (date) =>
          Boolean(this.#options.disabledDate?.(date, this.#endpoint(this.#active))),
        onMonthChange: (month) => {
          this.#month = month;
          this.#updatePanel();
        },
        onLayoutChange: this.#position,
        onSelect: (date) =>
          this.#updateDraft(
            this.#options.mode === 'date'
              ? date
              : this.#format(`${date}T${value?.format(CLOCK) ?? this.#defaultTime(date)}`),
          ),
      });
    }

    const clockOnly = this.#options.mode === 'time';
    const clock = value ?? (clockOnly ? EMPTY_CLOCK : null);
    const restriction =
      clock && !clockOnly ? this.#timeRestriction(clock, this.#active) : undefined;
    for (const { unit, select } of this.#timeInputs) {
      select.disabled = !clock;
      select.value = value ? String(value.get(unit)) : '';
      const excluded = clock ? disabledTimeParts(unit, clock, restriction) : undefined;
      for (const option of select.options) {
        const number = Number(option.value);
        const candidate = clock?.set(unit, number);
        const optionExcluded =
          clockOnly && candidate
            ? disabledTimeParts(unit, candidate, this.#timeRestriction(candidate, this.#active))
            : excluded;
        option.disabled =
          !!candidate &&
          ((!!min && candidate.endOf(unit).isBefore(min)) ||
            (!!max && candidate.startOf(unit).isAfter(max)) ||
            !!optionExcluded?.includes(number));
      }
    }

    const validation = this.#validation();
    this.#apply.disabled = validation.value === null;
    this.#showError(validation.message);
  }

  #syncTimeColumns() {
    const columns = this.#root.querySelector<HTMLElement>('.dm-datetime-times')!;
    columns.replaceChildren();
    this.#timeInputs = this.#options.mode === 'date' ? [] : this.#renderTimeColumns(columns);
  }

  #renderTimeColumns(container: HTMLElement) {
    const document = container.ownerDocument;
    const format = this.#displayFormat;
    const clockOnly = this.#options.mode === 'time';
    const twelveHour =
      clockOnly && (this.#options.use12Hours || (/h/.test(format) && /[Aa]/.test(format)));
    const parts = clockOnly
      ? TIME_PARTS.filter(
          ({ unit }) =>
            unit === 'hour' ||
            (unit === 'minute' ? format.includes('m') : !this.#minuteOnly && format.includes('s')),
        )
      : this.#minuteOnly
        ? TIME_PARTS.slice(0, 2)
        : TIME_PARTS;
    return parts.map(({ unit, label, length }) => {
      const column = document.createElement('label');
      column.className = 'dm-datetime-time-column';
      column.append(label);
      const select = document.createElement('select');
      select.setAttribute('aria-label', label);
      select.size = 6;
      for (let value = 0; value < length; value++) {
        const option = document.createElement('option');
        option.textContent =
          twelveHour && unit === 'hour'
            ? EMPTY_CLOCK.hour(value).format('h A')
            : String(value).padStart(2, '0');
        option.value = String(value);
        select.add(option);
      }
      select.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          this.#selectTime(unit, Number(select.value));
        }
      });
      select.addEventListener('input', (event) => event.stopPropagation());
      select.addEventListener('change', (event) => {
        event.stopPropagation();
        this.#selectTime(unit, Number(select.value));
      });
      column.append(select);
      container.append(column);
      return { unit, select };
    });
  }

  #selectTime(unit: TimeUnit, number: number) {
    const clockOnly = this.#options.mode === 'time';
    const value = this.#readDraft(this.#active) ?? (clockOnly ? EMPTY_CLOCK : null);
    if (!value) return;
    const { min, max } = this.#bounds();
    let candidate = value.set(unit, number);
    if (min && candidate.isBefore(min) && candidate.isSame(min, unit)) candidate = min;
    if (max && candidate.isAfter(max) && candidate.isSame(max, unit)) candidate = max;
    const next = candidate.format(this.#valueFormat);
    this.#updateDraft(this.#format(next), clockOnly ? next : undefined);
  }

  #revealTimeSelection() {
    for (const { select } of this.#timeInputs) {
      // Updating the selection via DOM does not always scroll a native listbox.
      const height = select.clientHeight / select.size;
      select.scrollTop = Math.max(0, select.selectedIndex - 1) * height;
    }
  }

  #validation(draft?: DateTimeRangeValue): {
    value: DateTimeSelection;
    message: string;
  } {
    const input = draft ?? this.#draft;
    const fields = this.#range ? input : input.slice(0, 1);
    const values = fields.map((text, index) =>
      this.#read((draft ? undefined : this.#clockDraft[index]) ?? text),
    );
    const fieldName = this.#fieldName;
    if (fields.some((text, index) => text.trim() && !values[index])) {
      return {
        value: null,
        message: `Enter a valid ${fieldName} in ${this.#displayFormat} format.`,
      };
    }
    const { min, max } = this.#bounds();
    if (
      values.some((value) => value && ((min && value.isBefore(min)) || (max && value.isAfter(max))))
    ) {
      const limits = [
        min && `on or after ${this.#format(min.format(this.#valueFormat))}`,
        max && `on or before ${this.#format(max.format(this.#valueFormat))}`,
      ];
      return {
        value: null,
        message: `Choose a ${this.#options.mode ?? 'time'} ${limits.filter(Boolean).join(' and ')}.`,
      };
    }
    if (
      values.some((value, index) => {
        if (!value) return false;
        const date = value.format(DATE);
        const endpoint = this.#endpoint(index);
        return (
          (this.#options.mode !== 'time' && this.#options.disabledDate?.(date, endpoint)) ||
          disabledTime(value, this.#timeRestriction(value, index))
        );
      })
    ) {
      return { value: null, message: `Choose an available ${fieldName}.` };
    }
    const [start, end] = values;
    if (!start || (this.#range && !end)) return { value: null, message: '' };
    if (end && start.isAfter(end)) {
      return { value: null, message: 'The end must be on or after the start.' };
    }
    const format = this.#valueFormat;
    return {
      value: end ? [start.format(format), end.format(format)] : start.format(format),
      message: '',
    };
  }

  #showError(message: string) {
    this.#error.hidden = !message;
    this.#error.textContent = message;
    this.#syncInvalidState();
    if (this.#openListeners) this.#position();
  }

  #syncInvalidState() {
    const invalid =
      this.#options.status === 'error' || this.#reportedInvalid || !this.#error.hidden;
    const { input, startInput, endInput } = this.#options;
    const settings = this.#range ? [startInput, endInput] : [input];
    this.#anchor.toggleAttribute(
      'data-invalid',
      invalid || settings.some((config) => config?.ariaInvalid),
    );
    for (const [index, field] of this.#inputs.entries()) {
      const isInvalid = (invalid || settings[index]?.ariaInvalid) && !field.hidden;
      setAttribute(field, 'aria-invalid', isInvalid ? 'true' : undefined);
    }
  }

  #confirm() {
    const { value, message } = this.#validation();
    if (value) {
      this.#requestClose(true);
      this.#commit(value);
    } else if (
      !message &&
      this.#range &&
      this.#draft[this.#active] &&
      !this.#draft[this.#active === 0 ? 1 : 0]
    ) {
      const other = this.#active === 0 ? 1 : 0;
      this.#inputs[other].focus();
      this.#showError(`Choose a ${other === 0 ? 'start' : 'end'} ${this.#fieldName}.`);
    } else {
      this.#showError(message || `Choose a ${this.#fieldName}.`);
    }
  }

  #commit(value: DateTimeSelection) {
    if (sameSelection(this.#value, value)) return;
    if (this.#options.value === undefined) this.#value = value;
    this.#syncCommitted();
    const text = this.#range
      ? ([this.#format(value?.[0] ?? ''), this.#format(value?.[1] ?? '')] as const)
      : this.#format(typeof value === 'string' ? value : '');
    this.#options.onChange?.(value, text);
    if (sameSelection(this.#value, value)) {
      this.#formFields
        .find((field) => field.name)
        ?.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
}

/** Adapters can supply containers with their own text inputs marked data-input="0" and "1". */
export function mountDateTimePicker(
  root: HTMLElement,
  options: DateTimePickerOptions,
  inputContainers?: InputContainers,
): DateTimePickerController {
  return new Picker(root, options, inputContainers);
}
