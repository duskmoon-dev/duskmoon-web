import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = new URL(
  process.argv[2] ?? 'http://localhost:8000/duskmoon-web/elements-playground/date-time-picker.html',
);
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });

async function assertInputOutline(picker, inputCount) {
  const fields = picker.locator('.dm-datetime-fields');
  await fields.waitFor();
  const layout = await fields.evaluate((group) => {
    const sides = ['Top', 'Right', 'Bottom', 'Left'];
    const borderWidths = (element) => {
      const style = getComputedStyle(element);
      return sides.map((side) => Number.parseFloat(style[`border${side}Width`]));
    };
    const outline = group.getBoundingClientRect();
    const inputs = [...group.querySelectorAll('.datetime-picker-input:not([hidden])')];
    const icons = [...group.querySelectorAll('.dm-datetime-clear, .dm-datetime-trigger')];
    const inputRight = Math.max(...inputs.map((input) => input.getBoundingClientRect().right));

    return {
      outline: borderWidths(group),
      inputs: inputs.map(borderWidths),
      iconCount: icons.length,
      contained: [...inputs, ...icons].every((element) => {
        const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
        return (
          width > 0 &&
          height > 0 &&
          left >= outline.left &&
          top >= outline.top &&
          right <= outline.right &&
          bottom <= outline.bottom
        );
      }),
      trailingIcons: icons.every((icon) => icon.getBoundingClientRect().left >= inputRight),
    };
  });

  assert.ok(
    layout.outline.every((width) => width > 0),
    'The field group has one visible border',
  );
  assert.equal(layout.inputs.length, inputCount);
  assert.ok(
    layout.inputs.flat().every((width) => width === 0),
    'Inputs share the group border',
  );
  assert.equal(layout.iconCount, 2);
  assert.ok(layout.contained && layout.trailingIcons, 'The outline contains inputs and both icons');
}

async function assertOuterFocus(input, token) {
  const style = await input.evaluate((element, color) => {
    const group = element.closest('.dm-datetime-fields');
    const probe = document.createElement('span');
    probe.style.color = `var(--color-${color})`;
    group.append(probe);
    const expectedColor = getComputedStyle(probe).color;
    probe.style.color = `color-mix(in oklch, var(--color-${color}) 18%, transparent)`;
    const expectedHalo = getComputedStyle(probe).color;
    probe.remove();

    const field = getComputedStyle(element);
    const outer = getComputedStyle(group);
    return {
      outline: field.outlineStyle,
      innerShadow: field.boxShadow,
      outerShadow: outer.boxShadow,
      borderColor: outer.borderTopColor,
      expectedColor,
      expectedHalo,
    };
  }, token);

  assert.equal(style.outline, 'none', 'The focused text input has no inset focus ring');
  assert.equal(style.innerShadow, 'none', 'The focused text input has no inset shadow');
  assert.equal(style.borderColor, style.expectedColor, `The shared border uses --color-${token}`);
  assert.ok(style.outerShadow.includes(style.expectedHalo), 'The focus halo matches the border');
}

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    timezoneId: 'America/New_York',
  });
  // In New York this is 23:30 on March 8, the spring DST transition day.
  await page.clock.setFixedTime(new Date('2026-03-09T03:30:00Z'));
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(new URL('index.html', url).href);
  await page.getByRole('link', { name: /Date and Time Pickers/ }).click();
  assert.equal(page.url(), url.href);

  const upgrade = await page.evaluate(async () => {
    const Picker = await customElements.whenDefined('el-dm-date-time-picker');
    const form = document.createElement('form');
    document.body.append(form);
    const picker = document.createElement('test-lazy-date-time-picker');
    form.append(picker);
    picker.disabled = picker.required = picker.range = true;
    customElements.define('test-lazy-date-time-picker', class extends Picker {});
    const reflected = ['disabled', 'required', 'range'].every((name) => picker.hasAttribute(name));
    const disabled = picker.querySelector('[data-input="0"]').disabled;
    picker.disabled = false;
    const required = !form.checkValidity();
    picker.required = picker.range = false;
    const optional = form.checkValidity();
    const single = picker.querySelector('[data-input="1"]').hidden;
    form.remove();
    return { reflected, disabled, required, optional, single };
  });
  assert.deepEqual(upgrade, {
    reflected: true,
    disabled: true,
    required: true,
    optional: true,
    single: true,
  });

  const single = page.locator('#single-picker');
  await assertInputOutline(single, 1);
  const singleInput = single.getByRole('textbox', { name: 'Starts at' });
  const singleApply = single.getByRole('button', { name: 'Apply' });
  await singleInput.focus();
  await assertOuterFocus(singleInput, 'primary');
  await single.evaluate((picker) => picker.setAttribute('status', 'error'));
  assert.equal(await singleInput.getAttribute('aria-invalid'), 'true');
  await assertOuterFocus(singleInput, 'error');
  await single.evaluate((picker) => picker.removeAttribute('status'));
  assert.equal(await singleInput.getAttribute('aria-invalid'), null);

  const singleResult = page.locator('#single-result');
  const singleDialog = single.getByRole('dialog');
  const initialMonth = single.getByRole('button', { name: 'November 2026, choose year' });
  const years = single.getByRole('grid', { name: 'Choose a year' });
  await singleInput.press('ArrowDown');
  assert.equal(await initialMonth.getAttribute('aria-expanded'), 'false');
  await initialMonth.click();
  const returnToMonth = single.getByRole('button', { name: 'Return to November 2026 calendar' });
  assert.equal(await returnToMonth.getAttribute('aria-expanded'), 'true');
  assert.ok(await years.isVisible());
  assert.equal(await returnToMonth.getAttribute('aria-controls'), await years.getAttribute('id'));
  await single.getByRole('button', { name: 'Next years' }).click();
  assert.equal(await years.getByRole('button', { name: '2026', exact: true }).count(), 0);
  await single.getByRole('button', { name: 'Previous years' }).click();
  await years.getByRole('button', { name: '2027', exact: true }).click();
  const movedMonth = single.getByRole('button', { name: 'November 2027, choose year' });
  assert.equal(await movedMonth.getAttribute('aria-expanded'), 'false');
  assert.ok(await single.getByRole('grid', { name: 'November 2027', exact: true }).isVisible());
  assert.equal(await singleInput.inputValue(), '2026-11-29 09:30:00');
  assert.equal(await singleResult.innerText(), '2026-11-29T09:30:00');

  await movedMonth.press('Enter');
  assert.equal(await page.locator(':focus').textContent(), '2027');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator(':focus').textContent(), '2026');
  await page.keyboard.press('Escape');
  assert.equal(await years.isVisible(), false);
  assert.equal(await singleDialog.isVisible(), true);
  assert.equal(await movedMonth.evaluate((heading) => document.activeElement === heading), true);
  await movedMonth.press('Space');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  assert.equal(await initialMonth.getAttribute('aria-expanded'), 'false');
  assert.ok(await single.getByRole('grid', { name: 'November 2026', exact: true }).isVisible());
  assert.equal(await singleResult.innerText(), '2026-11-29T09:30:00');

  await singleInput.press('ArrowDown');
  assert.equal(await page.locator(':focus').getAttribute('data-date'), '2026-11-29');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator(':focus').getAttribute('data-date'), '2026-12-01');
  await page.keyboard.press('Enter');
  await single.getByRole('listbox', { name: 'Hour', exact: true }).selectOption('13');
  await singleApply.click();
  assert.equal(await page.locator('#single-result').innerText(), '2026-12-01T13:30:00');
  assert.equal(await singleInput.evaluate((input) => document.activeElement === input), true);
  await singleInput.fill('2026-02-29 13:30:00');
  assert.equal(await singleApply.isDisabled(), true);
  assert.equal(await singleInput.getAttribute('aria-invalid'), 'true');
  await assertOuterFocus(singleInput, 'error');
  await singleInput.press('Escape');
  assert.equal(await singleInput.inputValue(), '2026-12-01 13:30:00');
  await assertOuterFocus(singleInput, 'primary');

  // This wall time falls in the spring DST gap in New York.
  await singleInput.fill('2026-03-08 02:30:00');
  await singleInput.press('Enter');
  assert.equal(await page.locator('#single-result').innerText(), '2026-03-08T02:30:00');

  const range = page.locator('#range-picker');
  await assertInputOutline(range, 2);
  const rangeStart = range.getByRole('textbox', { name: 'Start date and time' });
  const rangeEnd = range.getByRole('textbox', { name: 'End date and time' });
  const rangeApply = range.getByRole('button', { name: 'Apply' });
  const confirmedRange = page.locator('#range-result');
  const initialRange = await confirmedRange.innerText();
  await range.evaluate((picker) => {
    picker.addEventListener('change', (event) => {
      if (!(event instanceof CustomEvent)) return;
      const changes = JSON.parse(picker.dataset.changes ?? '[]');
      changes.push(event.detail.value);
      picker.dataset.changes = JSON.stringify(changes);
    });
  });

  await rangeStart.fill('2026-11-30 03:00:00');
  assert.equal(await rangeApply.isDisabled(), true);
  assert.ok(await range.getByText('The end must be on or after the start.').isVisible());
  await assertOuterFocus(rangeStart, 'error');
  assert.equal(await confirmedRange.innerText(), initialRange);
  assert.equal(await range.getAttribute('data-changes'), null);
  await rangeStart.press('Escape');
  assert.equal(await range.getByRole('dialog').isVisible(), false);
  assert.equal(await rangeStart.inputValue(), '2026-11-29 21:30:00');

  await rangeEnd.fill('2026-11-30 03:00:00');
  await page.getByRole('heading', { name: 'Single date and time', exact: true }).click();
  assert.equal(await range.getByRole('dialog').isVisible(), false);
  assert.equal(await rangeEnd.inputValue(), '2026-11-30 02:00:00');
  assert.equal(await range.getAttribute('data-changes'), null);

  await rangeStart.fill('2026-11-29 22:30:00');
  await range.getByRole('button', { name: 'End', exact: true }).click();
  await range.getByRole('listbox', { name: 'Hour', exact: true }).selectOption('4');
  assert.equal(await range.getAttribute('data-changes'), null);
  await rangeApply.click();
  const selectedRange = ['2026-11-29T22:30:00', '2026-11-30T04:00:00'];
  assert.equal(await confirmedRange.innerText(), selectedRange.join(' – '));
  assert.deepEqual(JSON.parse(await range.getAttribute('data-changes')), [selectedRange]);

  const quickRange = page.locator('#quick-range-picker');
  const quickStart = quickRange.getByRole('textbox', { name: 'Start date and time' });
  const quickEnd = quickRange.getByRole('textbox', { name: 'End date and time' });
  const openQuickRange = quickRange.getByRole('button', { name: 'Open activity range picker' });
  const quickDialog = quickRange.getByRole('dialog');
  const quickPresets = quickDialog.getByRole('group', { name: 'Quick ranges' });
  const quickApply = quickDialog.getByRole('button', { name: 'Apply', exact: true });
  const quickResult = page.locator('#quick-range-result');
  const expectedPresets = [
    ['100 days', '2025-11-29', '2026-03-08'],
    ['30 days', '2026-02-07', '2026-03-08'],
    ['15 days', '2026-02-22', '2026-03-08'],
    ['7 days', '2026-03-02', '2026-03-08'],
    ['3 days', '2026-03-06', '2026-03-08'],
    ['Yesterday', '2026-03-07', '2026-03-07'],
    ['Today', '2026-03-08', '2026-03-08'],
  ];

  await quickRange.evaluate((picker) => {
    picker.dataset.changes = '[]';
    picker.addEventListener('change', (event) => {
      if (!(event instanceof CustomEvent)) return;
      const changes = JSON.parse(picker.dataset.changes);
      changes.push(event.detail.value);
      picker.dataset.changes = JSON.stringify(changes);
    });
  });
  const committedPresets = [];
  const quickChanges = async () => JSON.parse(await quickRange.getAttribute('data-changes'));

  for (const [index, [label, start, end]] of expectedPresets.entries()) {
    await openQuickRange.click();
    if (index === 0) {
      assert.deepEqual(
        await quickPresets.getByRole('button').allTextContents(),
        expectedPresets.map(([presetLabel]) => presetLabel),
      );
    }
    const previousResult = await quickResult.innerText();
    await quickPresets.getByRole('button', { name: label, exact: true }).click();
    assert.equal(await quickStart.inputValue(), `${start} 00:00:00`, label);
    assert.equal(await quickEnd.inputValue(), `${end} 23:59:59`, label);
    assert.equal(await quickResult.innerText(), previousResult);
    assert.deepEqual(await quickChanges(), committedPresets);

    await quickApply.click();
    const confirmed = [`${start}T00:00:00`, `${end}T23:59:59`];
    committedPresets.push(confirmed);
    assert.equal(await quickResult.innerText(), confirmed.join(' – '));
    assert.deepEqual(await quickChanges(), committedPresets);
    assert.equal(await quickDialog.isVisible(), false);
  }
  const confirmedQuickRange = await quickResult.innerText();
  for (const dismiss of [
    () => quickDialog.getByRole('button', { name: 'Cancel', exact: true }).click(),
    () => quickApply.press('Escape'),
  ]) {
    await openQuickRange.click();
    await quickPresets.getByRole('button', { name: 'Yesterday', exact: true }).click();
    assert.equal(await quickStart.inputValue(), '2026-03-07 00:00:00');
    await dismiss();
    assert.equal(await quickDialog.isVisible(), false);
    assert.equal(await quickStart.inputValue(), '2026-03-08 00:00:00');
    assert.equal(await quickEnd.inputValue(), '2026-03-08 23:59:59');
    assert.equal(await quickResult.innerText(), confirmedQuickRange);
    assert.deepEqual(await quickChanges(), committedPresets);
  }

  const bookingForm = page.locator('#booking-form');
  const booking = bookingForm.locator('#booking-picker');
  const bookingStart = booking.getByRole('textbox', { name: 'Start date and time' });
  const bookingEnd = booking.getByRole('textbox', { name: 'End date and time' });
  const bookingApply = booking.getByRole('button', { name: 'Apply' });
  const bookingResult = bookingForm.locator('#booking-result');
  const submit = bookingForm.getByRole('button', { name: 'Submit booking' });
  const initialBooking = { start: '2026-11-29T09:30:00', end: '2026-11-29T16:00:00' };

  const oldBounds = await booking.evaluate((picker) => {
    const bounds = [picker.getAttribute('min'), picker.getAttribute('max')];
    picker.setAttribute('min', '2025-12-01T09:00:00');
    picker.setAttribute('max', '2027-03-02T17:00:00');
    return bounds;
  });
  const bookingTrigger = booking.getByRole('button', { name: 'Open booking window picker' });
  await bookingTrigger.click();
  await booking.getByRole('button', { name: 'November 2026, choose year' }).click();
  const bookingYears = booking.getByRole('grid', { name: 'Choose a year' });
  await bookingYears.getByRole('button', { name: '2027', exact: true }).click();
  await booking.getByRole('button', { name: 'March 2027, choose year' }).click();
  await bookingYears.getByRole('button', { name: '2025', exact: true }).click();
  assert.ok(await booking.getByRole('grid', { name: 'December 2025', exact: true }).isVisible());
  assert.equal(await bookingStart.inputValue(), '2026-11-29 09:30');
  assert.equal(await bookingEnd.inputValue(), '2026-11-29 16:00');
  await booking.getByRole('button', { name: 'Cancel', exact: true }).click();
  await booking.evaluate((picker, [min, max]) => {
    picker.setAttribute('min', min);
    picker.setAttribute('max', max);
  }, oldBounds);

  await submit.click();
  assert.deepEqual(JSON.parse(await bookingResult.innerText()), initialBooking);
  await bookingStart.fill('2026-11-29 07:30');
  assert.equal(await bookingApply.isDisabled(), true);
  assert.ok(await booking.getByText('Choose a time on or after', { exact: false }).isVisible());
  await bookingStart.fill('2026-12-01 10:15');
  await bookingEnd.fill('2026-12-02 14:45');
  await bookingApply.click();
  await submit.click();
  assert.deepEqual(JSON.parse(await bookingResult.innerText()), {
    start: '2026-12-01T10:15:00',
    end: '2026-12-02T14:45:00',
  });
  await bookingForm.getByRole('button', { name: 'Reset' }).click();
  assert.equal(await bookingStart.inputValue(), '2026-11-29 09:30');
  assert.equal(await bookingEnd.inputValue(), '2026-11-29 16:00');
  assert.equal(await bookingResult.innerText(), 'No submission yet');
  await submit.click();
  assert.deepEqual(JSON.parse(await bookingResult.innerText()), initialBooking);

  const allowedBookingRange = ['2026-11-29T09:00:00', '2026-12-02T17:00:00'];
  await booking.evaluate((picker, allowedRange) => {
    picker.presets = [
      { label: 'Entire booking window', value: allowedRange },
      { label: 'Before opening', value: ['2026-11-29T08:59:00', allowedRange[1]] },
      { label: 'After closing', value: [allowedRange[0], '2026-12-02T17:01:00'] },
    ];
  }, allowedBookingRange);
  await booking.getByRole('button', { name: 'Open booking window picker' }).click();
  const bookingPresets = booking.getByRole('group', { name: 'Quick ranges' });
  assert.equal(
    await bookingPresets.getByRole('button', { name: 'Before opening' }).isDisabled(),
    true,
  );
  assert.equal(
    await bookingPresets.getByRole('button', { name: 'After closing' }).isDisabled(),
    true,
  );
  await bookingPresets.getByRole('button', { name: 'Entire booking window' }).click();
  await bookingApply.click();
  await submit.click();
  assert.deepEqual(JSON.parse(await bookingResult.innerText()), {
    start: allowedBookingRange[0],
    end: allowedBookingRange[1],
  });

  assert.deepEqual(errors, []);

  const viewport = { width: 360, height: 660 };
  const phone = await browser.newPage({ viewport, isMobile: true, deviceScaleFactor: 2 });
  await phone.goto(url.href);
  await assertInputOutline(phone.locator('#single-picker'), 1);
  const phonePicker = phone.locator('#booking-picker');
  await assertInputOutline(phonePicker, 2);
  await phonePicker.getByRole('button', { name: 'Open booking window picker' }).click();
  const dialog = phonePicker.getByRole('dialog');
  const bounds = await dialog.boundingBox();
  assert.ok(bounds, 'The mobile booking panel is visible');
  assert.ok(
    bounds.x >= 0 && bounds.x + bounds.width <= viewport.width,
    'The panel fits horizontally',
  );
  assert.ok(
    bounds.y >= 0 && bounds.y + bounds.height <= viewport.height,
    'The panel fits vertically',
  );
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), viewport.width);
  await phonePicker.getByRole('button', { name: 'Cancel' }).click();
  assert.equal(await dialog.isVisible(), false);

  console.log('Date and time picker browser checks passed.');
} finally {
  await browser.close();
}
