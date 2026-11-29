import { afterEach, describe, expect, test } from 'bun:test';
import {
  ElDmDateTimePicker,
  register,
  type DateTimePickerChangeDetail,
  type DateTimeSelection,
} from './index.js';

register();

const start = '2026-11-29T21:30:00';
const end = '2026-11-30T02:00:00';
const preset = ['2026-11-30T13:00:00', '2026-11-30T16:15:00'] as const;

function fixture(markup: string) {
  document.body.innerHTML = markup;
  return document.querySelector('el-dm-date-time-picker')!;
}

function apply(picker: ElDmDateTimePicker) {
  picker.querySelector<HTMLButtonElement>('.dm-datetime-apply')!.click();
}

function draft(picker: ElDmDateTimePicker, index: 0 | 1, value: string) {
  const input = picker.querySelector<HTMLInputElement>(`[data-input="${index}"]`)!;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

afterEach(() => document.body.replaceChildren());

describe('ElDmDateTimePicker', () => {
  test('registers idempotently and applies live field configuration', () => {
    const picker = fixture(`
      <form>
        <el-dm-date-time-picker label="Starts at" name="departure"></el-dm-date-time-picker>
      </form>
    `);
    expect(() => register()).not.toThrow();
    expect(customElements.get('el-dm-date-time-picker')).toBe(ElDmDateTimePicker);
    expect(picker.value).toBeNull();

    picker.required = true;
    picker.setAttribute('size', 'lg');
    picker.setAttribute('status', 'error');
    const input = picker.querySelector<HTMLInputElement>('[data-input="0"]')!;
    expect(input.getAttribute('aria-label')).toBe('Starts at');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.checkValidity()).toBe(false);
    expect(picker.dataset.size).toBe('lg');

    picker.disabled = true;
    expect(input.disabled).toBe(true);
    picker.disabled = false;
    picker.setAttribute('value', start);
    expect(picker.value).toBe(start);
    expect(document.querySelector('form')!.checkValidity()).toBe(true);
  });

  test('commits a configured range once and resets native form values silently', async () => {
    const picker = fixture(`
      <form>
        <el-dm-date-time-picker
          range
          start="${start}"
          end="${end}"
          start-name="activity[start]"
          end-name="activity[end]"
        ></el-dm-date-time-picker>
      </form>
    `);
    const form = document.querySelector('form')!;
    const values = () => Object.fromEntries(new window.FormData(form));
    const changes: DateTimePickerChangeDetail[] = [];
    const inputs: Record<string, FormDataEntryValue>[] = [];
    form.addEventListener('input', () => inputs.push(values()));
    form.addEventListener('change', (event) => changes.push((event as CustomEvent).detail));
    picker.presets = [{ label: 'Maintenance', value: preset }];
    picker.querySelector<HTMLButtonElement>('.dm-datetime-trigger')!.click();
    picker.querySelector<HTMLButtonElement>('.dm-datetime-presets button')!.click();
    expect(picker.value).toEqual([start, end]);
    expect(changes).toEqual([]);
    expect(inputs).toEqual([]);

    apply(picker);
    expect(picker.value).toEqual(preset);
    expect(changes).toEqual([{ value: preset }]);
    expect(inputs).toEqual([{ 'activity[start]': preset[0], 'activity[end]': preset[1] }]);
    form.reset();
    await Promise.resolve();
    expect(picker.value).toEqual([start, end]);
    expect(values()).toEqual({ 'activity[start]': start, 'activity[end]': end });
    expect(changes).toHaveLength(1);
  });

  test('preserves a committed value across reconnect while keeping the reset default', async () => {
    const picker = fixture(`
      <form>
        <el-dm-date-time-picker name="departure" value="${start}"></el-dm-date-time-picker>
      </form>
    `);
    const form = document.querySelector('form')!;
    draft(picker, 0, '2026-12-01 07:45:00');
    apply(picker);
    picker.remove();
    form.append(picker);

    expect(picker.value).toBe('2026-12-01T07:45:00');
    expect(new window.FormData(form).get('departure')).toBe(picker.value);
    form.reset();
    await Promise.resolve();
    expect(picker.value).toBe(start);
  });

  test.each([
    {
      mode: 'date',
      range: false,
      initial: ['2026-11-29'],
      edits: ['2026-11-30'],
      committed: ['2026-11-30'],
    },
    {
      mode: 'date',
      range: true,
      initial: ['2026-11-29', '2026-11-30'],
      edits: ['2026-12-01', '2026-12-05'],
      committed: ['2026-12-01', '2026-12-05'],
    },
    {
      mode: 'time',
      range: false,
      initial: ['09:30:00'],
      edits: ['2:15 PM'],
      committed: ['14:15:00'],
    },
    {
      mode: 'time',
      range: true,
      initial: ['09:30:00', '16:00:00'],
      edits: ['10:45 AM', '5:15 PM'],
      committed: ['10:45:00', '17:15:00'],
    },
  ])('submits the $mode picker with range=$range', ({ mode, range, initial, edits, committed }) => {
    const picker = fixture(`
      <form>
        <el-dm-date-time-picker
          mode="${mode}" precision="minute" use-12-hours
          ${
            range
              ? `range start="${initial[0]}" end="${initial[1]}" start-name="start" end-name="end"`
              : `value="${initial[0]}" name="value"`
          }
        ></el-dm-date-time-picker>
      </form>
    `);
    const form = document.querySelector('form')!;
    const fields = () => [...new window.FormData(form).values()];
    const changes: DateTimeSelection[] = [];
    picker.addEventListener('change', (event) => {
      changes.push((event as CustomEvent<DateTimePickerChangeDetail>).detail.value);
    });

    expect(picker.dataset.mode).toBe(mode);
    expect(picker.querySelector<HTMLElement>('.datetime-picker-calendar')!.hidden).toBe(
      mode === 'time',
    );
    expect(picker.querySelector<HTMLElement>('.datetime-picker-time-panel')!.hidden).toBe(
      mode === 'date',
    );
    expect(fields()).toEqual(initial);

    draft(picker, 0, edits[0]);
    if (range) draft(picker, 1, edits[1]);
    expect(fields()).toEqual(initial);
    expect(changes).toEqual([]);

    apply(picker);
    expect(fields()).toEqual(committed);
    expect(changes).toEqual([range ? committed : committed[0]]);
  });

  test('reflects its mode and reinterprets the default attributes', () => {
    const picker = fixture('<el-dm-date-time-picker value="09:30:00"></el-dm-date-time-picker>');
    expect(picker.mode).toBeUndefined();
    expect(picker.value).toBeNull();

    picker.mode = 'time';
    picker.setAttribute('time-format', 'HH:mm');
    expect(picker.getAttribute('mode')).toBe('time');
    expect(picker.value).toBe('09:30:00');
    expect(picker.querySelector<HTMLInputElement>('[data-input="0"]')!.value).toBe('09:30');

    picker.mode = undefined;
    expect(picker.hasAttribute('mode')).toBe(false);
    expect(picker.value).toBeNull();
  });

  test('replays own boolean properties through their setters on connection', () => {
    const picker = document.createElement('el-dm-date-time-picker');
    // Model pre-registration properties because Happy DOM replaces unknown nodes on upgrade.
    for (const property of ['disabled', 'required', 'range'] as const) {
      Object.defineProperty(picker, property, {
        configurable: true,
        writable: true,
        value: true,
      });
    }
    picker.setAttribute('start', start);
    picker.setAttribute('end', end);
    document.body.append(picker);

    expect(picker.value).toEqual([start, end]);
    for (const property of ['disabled', 'required', 'range'] as const) {
      expect(Object.hasOwn(picker, property)).toBe(false);
      expect(picker.hasAttribute(property)).toBe(true);
    }
    const input = picker.querySelector<HTMLInputElement>('[data-input="0"]')!;
    expect(input.disabled).toBe(true);
    expect(input.getAttribute('aria-required')).toBe('true');

    picker.disabled = false;
    picker.required = false;
    expect(input.disabled).toBe(false);
    expect(input.hasAttribute('aria-required')).toBe(false);
    picker.range = false;
    expect(picker.hasAttribute('range')).toBe(false);
    expect(picker.querySelector<HTMLInputElement>('[data-input="1"]')!.hidden).toBe(true);
  });
});
