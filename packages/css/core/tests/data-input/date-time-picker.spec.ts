import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import type { DateTimePickerOptions } from '../../src/date-time-picker';

const assets = process.env.DATA_INPUT_CORE_DIR || join(import.meta.dirname, '../..');
const moduleUrl =
  'data:text/javascript;base64,' +
  readFileSync(join(assets, 'dist/date-time-picker.js')).toString('base64');
const css = [
  'base.css',
  'themes/generated/sunshine.css',
  'components/button.css',
  'components/datepicker.css',
  'components/date-time-picker.css',
]
  .map((file) => readFileSync(join(assets, 'dist', file), 'utf8'))
  .join('\n');

test.use({ timezoneId: 'UTC' });

async function mount(page: Page, options: DateTimePickerOptions, shadow?: ShadowRootMode) {
  return page.evaluateHandle(
    async ({ moduleUrl, css, options, shadow }) => {
      const { mountDateTimePicker }: typeof import('../../src/date-time-picker') = await import(
        moduleUrl
      );
      const host = document.createElement('div');
      document.body.append(host);
      const tree = shadow ? host.attachShadow({ mode: shadow }) : host;
      document.documentElement.dataset.theme = 'sunshine';
      tree.innerHTML = `
      <form id="original">
        <label for="appointment">Appointment</label>
        <div id="picker"></div>
        <button type="submit">Book</button>
      </form>
      <form id="other"></form>
    `;
      const style = document.createElement('style');
      style.textContent = css;
      tree.prepend(style);
      const form = tree.querySelector('form')!;
      const picker = tree.querySelector<HTMLElement>('#picker')!;
      const submissions: (FormDataEntryValue | null)[] = [];
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        submissions.push(new FormData(form).get('when'));
      });
      const controller = mountDateTimePicker(picker, options);
      return { tree, form, picker, controller, submissions };
    },
    { moduleUrl, css, options, shadow },
  );
}

test('Enter in the Hour listbox leaves the choice as a draft until Apply', async ({ page }) => {
  const fixture = await mount(page, {
    mode: 'time',
    defaultValue: '09:30:00',
    input: { name: 'when' },
  });
  const input = page.getByRole('textbox');
  await input.press('ArrowDown');
  const hours = page.getByRole('listbox', { name: 'Hour' });
  await hours.press('ArrowDown');
  await hours.press('Enter');
  await expect(input).toHaveValue('10:30:00');
  expect(
    await fixture.evaluate(({ submissions, form }) => ({
      submissions,
      value: new FormData(form).get('when'),
    })),
  ).toEqual({ submissions: [], value: '09:30:00' });
  await page.getByRole('button', { name: 'Apply' }).click();
  await page.getByRole('button', { name: 'Book' }).click();
  expect(await fixture.evaluate(({ submissions }) => submissions)).toEqual(['10:30:00']);
});

test('native form validation follows the confirmed date and current constraints', async ({
  page,
}) => {
  const options = {
    mode: 'date',
    defaultValue: '2026-12-01',
    min: '2027-01-01',
    input: { name: 'when', required: true },
  } as const;
  const fixture = await mount(page, options);
  const submit = () =>
    fixture.evaluate(({ form, submissions }) => {
      form.requestSubmit();
      return { valid: form.checkValidity(), submissions };
    });
  const input = page.getByRole('textbox');
  await input.fill('2027-02-01');
  expect(await submit()).toEqual({ valid: false, submissions: [] });
  await page.getByRole('button', { name: 'Apply' }).click();
  await input.fill('');
  expect(await submit()).toEqual({ valid: true, submissions: ['2027-02-01'] });
  await fixture.evaluate(
    ({ controller }, options) => controller.update({ ...options, max: '2027-01-31' }),
    options,
  );
  expect(await submit()).toEqual({ valid: false, submissions: ['2027-02-01'] });
});

test('an associated label supplies the accessible name', async ({ page }) => {
  await mount(page, { mode: 'time', input: { id: 'appointment' } });
  await expect(page.getByRole('textbox')).toHaveAccessibleName('Appointment');
});

test('reset in a shadow tree tracks the associated form', async ({ page }) => {
  const options = { mode: 'date', defaultValue: '2026-12-01', input: { name: 'when' } } as const;
  const fixture = await mount(page, options, 'open');
  const input = page.getByRole('textbox');
  const edit = async () => {
    await input.fill('2027-02-01');
    await input.press('Enter');
  };
  const state = () =>
    fixture.evaluate(({ tree, controller }) => {
      const input = tree.querySelector<HTMLInputElement>('[data-input]')!;
      return [input.value, controller.value, new FormData(input.form!).get('when')];
    });
  await edit();
  await fixture.evaluate(({ form }) => form.reset());
  expect(await state()).toEqual(Array(3).fill('2026-12-01'));
  await fixture.evaluate(
    ({ controller }, options) =>
      controller.update({ ...options, input: { ...options.input, form: 'other' } }),
    options,
  );
  await edit();
  await fixture.evaluate(({ form }) => form.reset());
  expect(await state()).toEqual(Array(3).fill('2027-02-01'));
  await fixture.evaluate(({ tree }) => tree.querySelector<HTMLFormElement>('#other')!.reset());
  expect(await state()).toEqual(Array(3).fill('2026-12-01'));
});

test('a closed shadow root allows day selection and dismisses clicks outside the picker', async ({
  page,
}) => {
  const fixture = await mount(
    page,
    { mode: 'date', defaultValue: '2026-12-01', defaultOpen: true },
    'closed',
  );
  // Closed roots cannot be traversed by page locators. Send real pointer input to each element.
  const click = async (selector: string) => {
    const point = await fixture.evaluate(({ tree }, selector) => {
      const target = tree.querySelector<HTMLElement>(selector)!;
      target.scrollIntoView();
      const { x, y, width, height } = target.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    }, selector);
    await page.mouse.click(point.x, point.y);
  };
  const state = () =>
    fixture.evaluate(({ picker }) => ({
      open: !picker.querySelector<HTMLElement>('[role="dialog"]')!.hidden,
      value: picker.querySelector<HTMLInputElement>('[data-input]')!.value,
    }));
  await click('[data-date="2026-12-02"]');
  expect(await state()).toEqual({ open: true, value: '2026-12-02' });
  await click('label[for="appointment"]');
  expect(await state()).toEqual({ open: false, value: '2026-12-01' });
});

test('Now shows the minute-precision clock that Apply will submit', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-01T21:30:55Z'));
  const fixture = await mount(page, {
    mode: 'time',
    precision: 'minute',
    timeFormat: 'HH:mm:ss',
    defaultOpen: true,
    showNow: true,
    input: { name: 'when' },
  });
  await page.getByRole('button', { name: 'Now' }).click();
  await expect(page.getByRole('textbox')).toHaveValue('21:30:00');
  const shown = await page.getByRole('textbox').inputValue();
  await page.getByRole('button', { name: 'Apply' }).click();
  expect(await fixture.evaluate(({ form }) => new FormData(form).get('when'))).toBe(shown);
});
