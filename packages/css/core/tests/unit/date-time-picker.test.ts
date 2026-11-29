import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test';
import { GlobalWindow } from 'happy-dom';
import {
  mountDateTimePicker,
  normalizeDateTimePickerValue,
  type DateTimePickerController,
  type DateTimePickerOptions,
} from '../../src/date-time-picker/index';

const window = new GlobalWindow();
const document = window.document;
const controllers: DateTimePickerController[] = [];
const globals = ['Node', 'MutationObserver'] as const;
const descriptors = globals.map((name) => Object.getOwnPropertyDescriptor(globalThis, name));

beforeAll(() => {
  Object.assign(globalThis, { Node: window.Node, MutationObserver: window.MutationObserver });
});

afterEach(() => {
  for (const controller of controllers.splice(0)) controller.destroy();
  document.body.replaceChildren();
});

afterAll(() => {
  for (const [index, name] of globals.entries()) {
    const descriptor = descriptors[index];
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
  window.happyDOM.abort();
});

function fixture(options: DateTimePickerOptions, parent: ParentNode = document.body) {
  const form = document.createElement('form');
  const root = document.createElement('div');
  form.append(root);
  parent.appendChild(form);
  const controller = mountDateTimePicker(root as unknown as HTMLElement, options);
  controllers.push(controller);
  const input = root.querySelector<HTMLInputElement>('[data-input="0"]')!;
  const click = (selector: string) => root.querySelector<HTMLButtonElement>(selector)!.click();
  const draft = (text: string) => {
    input.value = text;
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  };
  return { form, root, controller, input, click, draft };
}

describe('date-time controller form behavior', () => {
  test('validates confirmed dates against live constraints', () => {
    const options: DateTimePickerOptions = {
      mode: 'date',
      defaultValue: '2026-12-01',
      min: '2027-01-01',
      input: { name: 'appointment' },
    };
    const { form, controller } = fixture(options);
    expect(form.checkValidity()).toBe(false);
    controller.update({ ...options, min: '2026-01-01' });
    expect(form.checkValidity()).toBe(true);
    controller.update({ ...options, min: undefined, disabledDate: () => true });
    expect(form.checkValidity()).toBe(false);
  });

  test('validates confirmed clock availability and range ordering', () => {
    const options: DateTimePickerOptions = {
      mode: 'time',
      range: true,
      defaultValue: ['09:30:00', '10:30:00'],
      disabledTime: () => ({ disabledHours: () => [9] }),
    };
    const { form, controller } = fixture(options);
    expect(form.checkValidity()).toBe(false);
    controller.update({ ...options, disabledTime: undefined });
    expect(form.checkValidity()).toBe(true);
    controller.update({ ...options, disabledTime: undefined, value: ['10:30:00', '09:30:00'] });
    expect(form.checkValidity()).toBe(false);
  });

  test('keeps native required except while an erased draft has a confirmed value', () => {
    const { input, draft, click } = fixture({
      mode: 'date',
      input: { name: 'appointment', required: true },
    });
    expect(input.required).toBe(true);
    draft('2026-12-02');
    expect(input.required).toBe(true);
    click('.dm-datetime-apply');
    expect(input.required).toBe(true);
    draft('');
    expect(input.required).toBe(false);
    expect(input.getAttribute('aria-required')).toBe('true');
    draft('2026-12-03');
    expect(input.required).toBe(true);
    click('.dm-datetime-clear');
    expect(input.required).toBe(true);
  });

  test('validates canonical pattern and length constraints independently of a draft', () => {
    const options: DateTimePickerOptions = {
      mode: 'time',
      timeFormat: 'h:mm A',
      defaultValue: '21:30:00',
      input: {
        name: 'appointment',
        pattern: '[0-9]{2}:[0-9]{2}:[0-9]{2}',
        minLength: 8,
        maxLength: 8,
      },
    };
    const { form, input, draft, controller } = fixture(options);
    expect(input.value).toBe('9:30 PM');
    expect(input.maxLength).toBe(8);
    expect(form.checkValidity()).toBe(true);
    draft('');
    expect(form.checkValidity()).toBe(true);
    controller.update({ ...options, input: { pattern: '[0-9]{2}:[0-9]{2}' } });
    expect(form.checkValidity()).toBe(false);
    controller.update({ ...options, input: { minLength: 9 } });
    expect(form.checkValidity()).toBe(false);
    controller.update({ ...options, input: { maxLength: 7 } });
    expect(form.checkValidity()).toBe(false);
  });

  test('uses associated external labels, including labels inserted after mount', async () => {
    const { input, controller } = fixture({ mode: 'time', input: { id: 'appointment' } });
    expect(input.getAttribute('aria-label')).toBe('Time');
    const label = document.createElement('label');
    label.htmlFor = 'appointment';
    label.textContent = 'Appointment';
    document.body.append(label);
    await window.happyDOM.waitUntilComplete();
    expect(input.hasAttribute('aria-label')).toBe(false);
    label.htmlFor = 'another-time';
    await window.happyDOM.waitUntilComplete();
    expect(input.getAttribute('aria-label')).toBe('Time');
    label.htmlFor = 'appointment';
    await window.happyDOM.waitUntilComplete();
    expect(input.hasAttribute('aria-label')).toBe(false);
    controller.update({ mode: 'time', input: { id: 'appointment', label: 'Explicit time' } });
    expect(input.getAttribute('aria-label')).toBe('Explicit time');
  });

  test('tracks the reset tree after moving a picker to another form', async () => {
    const { form, root, controller, input, draft, click } = fixture({
      mode: 'date',
      defaultValue: '2026-12-01',
      input: { name: 'appointment' },
    });
    draft('2026-12-02');
    click('.dm-datetime-apply');
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'closed' });
    const nextForm = document.createElement('form');
    document.body.append(host);
    shadow.append(nextForm);
    nextForm.append(root);
    await window.happyDOM.waitUntilComplete();
    form.reset();
    await Promise.resolve();
    expect(controller.value).toBe('2026-12-02');
    nextForm.reset();
    await Promise.resolve();
    expect(controller.value).toBe('2026-12-01');
    expect(input.value).toBe('2026-12-01');
    expect(new window.FormData(nextForm).get('appointment')).toBe('2026-12-01');
  });
});

describe('date-time endpoint normalization', () => {
  test.each([
    { value: '2028-02-29', options: { mode: 'date' }, expected: '2028-02-29' },
    { value: '2027-02-29', options: { mode: 'date' }, expected: null },
    { value: '9:30 PM', options: { mode: 'time', use12Hours: true }, expected: '21:30:00' },
    {
      value: '09 hours 30',
      options: { mode: 'time', timeFormat: 'HH[ hours ]mm' },
      expected: '09:30:00',
    },
    { value: '09:30:01', options: { mode: 'time', precision: 'minute' }, expected: null },
    { value: '2026-12-01 09:30', options: {}, expected: '2026-12-01T09:30:00' },
    { value: '2026-12-01T09:30:01', options: { precision: 'minute' }, expected: null },
    { value: null, options: {}, expected: null },
  ] as const)('normalizes $value using the controller parser', ({ value, options, expected }) => {
    expect(normalizeDateTimePickerValue(value, options)).toBe(expected);
  });
});
