import { expect, test, type Locator } from '@playwright/test';

test('the ledger scrolls its middle columns and 50 orders inside a 20-row viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 1100 });
  await page.goto('/duskmoonui/docs/en/components/data-grid/');
  const grid = page.locator('[data-grid-id="order-ledger"]');
  const viewport = grid.locator('.data-grid-viewport');
  const rows = viewport.locator('tbody tr');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await grid.evaluate(element => {
    const navBottom = document.querySelector('.docs-header')!.getBoundingClientRect().bottom;
    window.scrollBy({ top: element.getBoundingClientRect().top - navBottom - 16, behavior: 'instant' });
  });
  const layout = () => grid.evaluate(element => {
    const viewport = element.querySelector<HTMLElement>('.data-grid-viewport')!;
    const table = viewport.querySelector('table')!;
    const header = table.tHead!.rows[0];
    const bounds = viewport.getBoundingClientRect();
    const bottom = bounds.top + viewport.clientTop + viewport.clientHeight;
    const headerBottom = header.cells[0].getBoundingClientRect().bottom;
    const visible = Array.from(table.tBodies[0].rows, row => row.getBoundingClientRect())
      .filter(row => row.top >= headerBottom - 1 && row.bottom <= bottom + 1);
    const columns = Array.from(header.cells);
    const center = columns.find(cell => !cell.matches('.table-pin-right, .table-pin-left'))!;
    return {
      fullyVisible: visible.length,
      unusedHeight: bottom - visible.at(-1)!.bottom,
      scrollWidth: viewport.scrollWidth - viewport.clientWidth,
      scrollHeight: viewport.scrollHeight - viewport.clientHeight,
      middleLeft: center.getBoundingClientRect().left,
      pinLeft: columns[0].getBoundingClientRect().left,
      pinRight: columns.at(-1)!.getBoundingClientRect().right,
      headingTop: center.getBoundingClientRect().top,
      pagerTop: element.querySelector('.data-grid-pagination')!.getBoundingClientRect().top,
    };
  });

  await expect(rows).toHaveCount(50);
  await expect.poll(async () => (await layout()).fullyVisible).toBe(20);
  const frame = await grid.evaluate(element => {
    const { top, bottom, left, right, width } = element.getBoundingClientRect();
    const gridAt = (x: number, y: number) => element.contains(document.elementFromPoint(x, y));
    return {
      corners: [top + 1, bottom - 1].flatMap(y => [left + 1, right - 1].map(x => gridAt(x, y))),
      centers: [top + 1, bottom - 1].map(y => gridAt(left + width / 2, y)),
    };
  });
  expect(frame).toEqual({ corners: [false, false, false, false], centers: [true, true] });
  const before = await layout();
  expect(Math.abs(before.unusedHeight)).toBeLessThanOrEqual(1);
  expect(before.scrollWidth).toBeGreaterThan(0);
  expect(before.scrollHeight).toBeGreaterThan(0);
  const firstOrderCell = rows.first().locator('[data-grid-column="Order"]');
  const firstOrder = await firstOrderCell.innerText();
  await viewport.evaluate(element => {
    element.scrollLeft = (element.scrollWidth - element.clientWidth) / 2;
    element.scrollTop = element.scrollHeight;
  });
  const after = await layout();
  for (const key of ['pinLeft', 'pinRight', 'headingTop', 'pagerTop'] as const) {
    expect(Math.abs(after[key] - before[key])).toBeLessThanOrEqual(1);
  }
  expect(after.middleLeft).toBeLessThan(before.middleLeft - 10);
  const edges = viewport.locator('thead [data-pin-edge]');
  await expect.poll(() => edges.evaluateAll(cells => cells.map(c => getComputedStyle(c, '::before').opacity)))
    .toEqual(['1', '1']);
  await grid.locator('[data-grid-next]').click();
  await expect(rows).toHaveCount(50);
  await expect(firstOrderCell).not.toHaveText(firstOrder);
  await expect(grid.locator('[data-grid-page-range]')).toContainText('51–100');
  await expect.poll(() => viewport.evaluate(element => element.scrollTop)).toBe(0);
  const footer = grid.locator('.data-grid-pagination');
  await expect(footer).toHaveCSS('position', 'sticky');
});

test('page scrolling keeps the actual column headers below site navigation as each toolbar leaves', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 480 });
  await page.goto('/duskmoonui/docs/en/components/data-grid/');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  for (const id of ['orders-empty', 'orders-error']) {
    await expect(page.locator(`[data-grid-id="${id}"] .data-grid-viewport thead`)).toHaveCSS('position', 'sticky');
  }
  for (const id of ['core-orders', 'order-ledger', 'orders-initial', 'orders-refreshing']) {
    const grid = page.locator(`[data-grid-id="${id}"]`);
    await grid.evaluate(element => {
      const viewport = element.querySelector('.data-grid-viewport')!;
      const navBottom = document.querySelector('.docs-header')!.getBoundingClientRect().bottom;
      window.scrollBy({ top: viewport.getBoundingClientRect().top - navBottom + 96, behavior: 'instant' });
    });
    const columns = grid.getByRole('columnheader', { name: id === 'order-ledger' ? /^(Order|Placed)$/ : /^(Order|Customer)$/ });
    await expect(columns).toHaveCount(2);
    await expect.poll(() => columns.evaluateAll(cells => {
      const element = cells[0].closest('.data-grid')!;
      const toolbar = element.querySelector('.data-grid-toolbar')!.getBoundingClientRect();
      const firstRow = element.querySelector('tbody tr')!.getBoundingClientRect();
      const nav = document.querySelector('.docs-header')!.getBoundingClientRect();
      return {
        toolbarOffscreen: toolbar.bottom <= nav.top + 1,
        rowsBehindHeader: firstRow.top < nav.bottom,
        headersAtNavigation: cells.every(cell => Math.abs(cell.getBoundingClientRect().top - nav.bottom) <= 2),
        headersReceiveHits: cells.every(cell => {
          const rect = cell.getBoundingClientRect();
          return cell.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2));
        }),
      };
    }), { message: id }).toEqual({
      toolbarOffscreen: true, rowsBehindHeader: true, headersAtNavigation: true, headersReceiveHits: true,
    });
    if (id === 'order-ledger') {
      const footer = grid.locator('.data-grid-pagination');
      await expect.poll(() => footer.evaluate(element => Math.abs(innerHeight - element.getBoundingClientRect().bottom)))
        .toBeLessThanOrEqual(2);
    }
  }
});

test('the order grids show matching toolbars and keep their own queries and selections', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/duskmoonui/docs/en/components/data-grid/');
  const orders = page.locator('[data-grid-id="core-orders"]');
  const ledger = page.locator('[data-grid-id="order-ledger"]');
  const expectedActions = [
    'Query details', 'Advanced search', 'Edit selected orders', 'Delete selected orders', 'Add order', 'Grid settings',
  ];
  for (const grid of [orders, ledger]) {
    const toolbar = grid.locator('.data-grid-toolbar');
    await expect(toolbar.getByRole('searchbox', { name: 'Search orders' })).toBeVisible();
    const names = await toolbar.getByRole('button').evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')));
    expect(names).toEqual(expectedActions);
  }
  await expect(ledger.locator('.data-grid-toolbar :is(h1,h2,h3,h4,h5,h6):not(.sr-only)')).toHaveCount(0);
  const mainSelected = orders.getByRole('checkbox', { name: 'Select order 1047', exact: true });
  const ledgerSelected = ledger.getByRole('checkbox', { name: 'Select order 2001', exact: true });
  const mainEdit = orders.getByRole('button', { name: 'Edit selected orders', exact: true });
  const ledgerEdit = ledger.getByRole('button', { name: 'Edit selected orders', exact: true });
  await expect(mainSelected).toBeChecked();
  await expect(mainEdit).toBeEnabled();
  await expect(ledgerEdit).toBeDisabled();
  await ledgerSelected.check();
  await mainSelected.uncheck();
  await expect(mainEdit).toBeDisabled();
  await expect(ledgerEdit).toBeEnabled();

  const mainIds = orders.locator('tbody [data-grid-column="Order"]');
  const initialIds = await mainIds.allTextContents();
  const search = ledger.getByRole('searchbox', { name: 'Search orders' });
  await search.fill('#2001');
  await expect(ledger.locator('tbody [data-grid-column="Order"]')).toHaveText(['#2001']);
  await expect(ledger.locator('[data-grid-page-range]')).toHaveText('1–1 of 1');
  await expect(ledgerSelected).toBeChecked();
  await expect(orders.getByRole('searchbox', { name: 'Search orders' })).toHaveValue('');
  await expect(mainIds).toHaveText(initialIds);
  await search.fill('');
  await expect(ledger.locator('[data-grid-page-range]')).toHaveText('1–50 of 150');
  await expect(ledger.locator('[data-grid-selected-count]')).toHaveText('1 selected');
  await expect(orders.locator('[data-grid-selected-count]')).toHaveText('0 selected');
});

test('the ledger searches the inclusive dates selected in the Placed range picker', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-15T12:00:00Z'));
  await page.goto('/duskmoonui/docs/en/components/data-grid/');
  const grid = page.locator('[data-grid-id="order-ledger"]');
  const advanced = grid.getByRole('button', { name: 'Advanced search', exact: true });
  const dialog = grid.getByRole('dialog', { name: 'Advanced search', exact: true });
  const picker = dialog.locator('.dm-datetime-picker[data-mode="date"][data-range]');
  const calendar = picker.getByRole('dialog');
  const apply = calendar.getByRole('button', { name: 'Apply', exact: true });
  const search = dialog.getByRole('button', { name: 'Search', exact: true });
  const orders = grid.locator('tbody [data-grid-column="Order"]');
  const range = grid.locator('[data-grid-page-range]');

  await grid.locator('[data-grid-next]').click();
  await advanced.click();
  await picker.getByRole('button', { name: /open .*picker/i }).click();
  await calendar.locator('[data-date="2026-01-02"]').click();
  await expect(apply).toBeDisabled();
  await calendar.getByRole('button', { name: 'End', exact: true }).click();
  await calendar.locator('[data-date="2026-01-03"]').click();
  await apply.click();
  await expect(calendar).toBeHidden();
  await expect(range).toHaveText('51–100 of 150');
  await search.click();
  await expect(dialog).toBeHidden();
  await expect(range).toHaveText('1–6 of 6');
  await expect(orders).toHaveText(['#2004', '#2005', '#2006', '#2007', '#2008', '#2009']);

  await advanced.click();
  await picker.getByRole('textbox').first().click();
  await calendar.locator('[data-date="2026-01-03"]').click();
  await apply.click();
  await search.click();
  await expect(orders).toHaveText(['#2007', '#2008', '#2009']);

  await advanced.click();
  await picker.getByRole('button', { name: 'Clear selection' }).click();
  await search.click();
  await expect(range).toHaveText('1–50 of 150');
});

test('canceling the Placed calendar or advanced search restores the applied range', async ({ page }) => {
  await page.goto('/duskmoonui/docs/en/components/data-grid/');
  const grid = page.locator('[data-grid-id="order-ledger"]');
  const advanced = grid.getByRole('button', { name: 'Advanced search', exact: true });
  const dialog = grid.getByRole('dialog', { name: 'Advanced search', exact: true });
  const picker = dialog.locator('.dm-datetime-picker[data-mode="date"][data-range]');
  const calendar = picker.getByRole('dialog');
  const from = picker.getByRole('textbox').first();
  const through = picker.getByRole('textbox').last();
  const apply = calendar.getByRole('button', { name: 'Apply', exact: true });
  const range = grid.locator('[data-grid-page-range]');

  await advanced.click();
  await from.fill('2026-01-02');
  await through.fill('2026-01-03');
  await apply.click();
  await dialog.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(range).toHaveText('1–6 of 6');

  await advanced.click();
  await through.fill('2026-01-01');
  await expect(apply).toBeDisabled();
  await calendar.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(through).toHaveValue('2026-01-03');

  await through.fill('2026-01-04');
  await apply.click();
  await expect(through).toHaveValue('2026-01-04');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(range).toHaveText('1–6 of 6');
  await advanced.click();
  await expect(from).toHaveValue('2026-01-02');
  await expect(through).toHaveValue('2026-01-03');
});

for (const forcedColors of ['none', 'active'] as const) {
  test(`ledger fields keep keyboard focus within their visible controls (forced colors: ${forcedColors})`, async ({ page }) => {
    await page.emulateMedia({ forcedColors, reducedMotion: 'reduce' });
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    if (forcedColors === 'active') {
      test.skip(!await page.evaluate(() => matchMedia('(forced-colors: active)').matches), 'Forced colors emulation is unavailable');
    }
    const grid = page.locator('[data-grid-id="order-ledger"]');
    const pill = grid.locator('.data-grid-search-box');
    const quick = grid.getByRole('searchbox', { name: 'Search orders' });
    const trigger = grid.getByRole('button', { name: 'Advanced search', exact: true });
    const advancedFields = ['advanced-keyword', 'customer', 'min-amount', 'max-amount'].map(name =>
      grid.locator(`[data-ledger-advanced-form] input[name="${name}"]`));
    const pagerControls = [
      grid.getByRole('button', { name: 'Next page', exact: true }),
      grid.getByRole('combobox', { name: 'Rows per page' }),
      grid.getByRole('spinbutton', { name: 'Jump to page' }),
      grid.getByRole('button', { name: 'Refresh orders', exact: true }),
    ];
    const decoration = (control: Locator) => control.evaluate(element => {
      const style = getComputedStyle(element);
      const outlined = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
      return {
        border: parseFloat(style.borderBottomWidth) > 0 ? style.borderBottom : 'none',
        outline: outlined ? style.outline : 'none',
        shadow: style.boxShadow,
        contained: (!outlined || parseFloat(style.outlineOffset) <= -parseFloat(style.outlineWidth))
          && (style.boxShadow === 'none' || style.boxShadow.includes('inset')),
      };
    });
    const expectIndicator = async (control: Locator, resting: Awaited<ReturnType<typeof decoration>>) => {
      await expect.poll(() => decoration(control)).not.toEqual(resting);
      expect((await decoration(control)).contained).toBe(true);
    };
    const [restingPill, restingTrigger, ...restingFields] =
      await Promise.all([pill, trigger, ...advancedFields].map(decoration));
    const restingPager = await Promise.all(pagerControls.map(decoration));

    await grid.getByRole('button', { name: 'Query details', exact: true }).focus();
    await page.keyboard.press('Tab');
    await expect(quick).toBeFocused();
    await expectIndicator(pill, restingPill);
    if (forcedColors === 'none') await expect(pill).toHaveCSS('box-shadow', /inset/);
    expect(await decoration(quick)).toMatchObject({ outline: 'none', shadow: 'none' });
    await page.keyboard.press('Tab');
    await expect(trigger).toBeFocused();
    await expectIndicator(trigger, restingTrigger);
    await expect(trigger).toHaveCSS('outline-style', 'solid');
    await expect.poll(() => decoration(pill)).toEqual(restingPill);

    await page.keyboard.press('Enter');
    await expect(grid.getByRole('dialog', { name: 'Advanced search' })).toBeVisible();
    if (!await advancedFields[0].evaluate(field => field === document.activeElement)) await page.keyboard.press('Tab');
    await expect.poll(() => decoration(trigger)).toEqual(restingTrigger);
    for (const [i, field] of advancedFields.entries()) {
      await expect(field).toBeFocused();
      await expectIndicator(field, restingFields[i]);
      if (forcedColors === 'none') {
        await expect(field).toHaveCSS('outline-style', 'none');
        await expect(field).toHaveCSS('box-shadow', /inset/);
        await expect(field).toHaveCSS('border-bottom-style', 'solid');
      } else {
        await expect(field).toHaveCSS('outline-style', 'solid');
      }
      await expect.poll(() => decoration(pill)).toEqual(restingPill);
      await page.keyboard.press('Tab');
      await expect.poll(() => decoration(field)).toEqual(restingFields[i]);
    }
    await page.keyboard.press('Escape');

    await grid.locator('nav.pagination button[data-grid-page]:visible').last().focus();
    for (const [i, control] of pagerControls.entries()) {
      await page.keyboard.press('Tab');
      await expect(control).toBeFocused();
      await expectIndicator(control, restingPager[i]);
      await expect(control).toHaveCSS('outline-style', 'solid');
      await expect(control).toHaveCSS('outline-offset', '-2px');
      await expect(control).toHaveCSS('box-shadow', 'none');
      if (i > 0) await expect.poll(() => decoration(pagerControls[i - 1])).toEqual(restingPager[i - 1]);
    }
    await page.keyboard.press('Tab');
    await expect.poll(() => decoration(pagerControls[3])).toEqual(restingPager[3]);
  });
}

test('ledger selection and row counts follow navigation, page sizes, and refresh', async ({ page }) => {
  await page.goto('/duskmoonui/docs/en/components/data-grid/');
  const grid = page.locator('[data-grid-id="order-ledger"]');
  const rows = grid.locator('tbody tr');
  const range = grid.locator('[data-grid-page-range]');
  const count = grid.locator('[data-grid-selected-count]');
  const selectPage = grid.getByRole('checkbox', { name: 'Select all orders on this page' });
  const order = (id: number) => grid.getByRole('checkbox', { name: `Select order ${id}`, exact: true });
  const size = grid.locator('[name="page-size"]');
  const jump = grid.locator('[data-grid-page-jump]');
  const jumpTo = async (number: number) => {
    await jump.fill(String(number));
    await jump.press('Enter');
  };

  await expect(size).toHaveValue('50');
  await expect(count).toHaveText('0 selected');
  await order(2001).check();
  await expect(selectPage).toHaveJSProperty('indeterminate', true);
  await grid.locator('[data-grid-next]').click();
  await expect(range).toHaveText('51–100 of 150');
  await expect(count).toHaveText('1 selected');
  await expect(selectPage).not.toBeChecked();
  await expect(selectPage).toHaveJSProperty('indeterminate', false);
  await selectPage.check();
  await expect(rows.locator('input:checked')).toHaveCount(50);
  await expect(count).toHaveText('51 selected');
  await selectPage.uncheck();
  await expect(count).toHaveText('1 selected');
  await order(2051).check();

  await size.selectOption('20');
  await expect(rows).toHaveCount(20);
  await expect(range).toHaveText('1–20 of 150');
  await expect(order(2001)).toBeChecked();
  await jumpTo(8);
  await expect(range).toHaveText('141–150 of 150');
  await expect(grid.locator('[data-grid-page][aria-current="page"]')).toHaveText('8');
  await expect(rows).toHaveCount(10);
  await order(2150).check();
  await expect(count).toHaveText('3 selected');

  await size.selectOption('10');
  await expect(range).toHaveText('1–10 of 150');
  await jumpTo(6);
  await expect(range).toHaveText('51–60 of 150');
  await expect(grid.locator('[data-grid-page][aria-current="page"]')).toHaveText('6');
  await expect(rows).toHaveCount(10);
  await expect(order(2051)).toBeChecked();
  await rows.first().evaluate(row => row.setAttribute('data-before-refresh', ''));
  const [response] = await Promise.all([
    page.waitForResponse(response => response.url() === page.url() && response.request().resourceType() === 'fetch'),
    grid.locator('[data-grid-refresh]').click(),
  ]);
  expect(response.ok()).toBe(true);
  await expect(grid.locator('[data-grid-refresh-status]')).toHaveText('Orders refreshed.');
  await expect(rows.first()).not.toHaveAttribute('data-before-refresh', '');
  await expect(range).toHaveText('51–60 of 150');
  await expect(count).toHaveText('3 selected');
  await expect(order(2051)).toBeChecked();
  await size.selectOption('50');
  await expect(rows).toHaveCount(50);
  await expect(range).toHaveText('1–50 of 150');
  await expect(order(2001)).toBeChecked();
});

for (const theme of ['moonlight', 'ocean']) {
  test(`the ledger scrollbars have visible contrast and scroll both axes in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 950 });
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const grid = page.locator('[data-grid-id="order-ledger"]');
    await grid.evaluate((element, theme) => element.setAttribute('data-theme', theme), theme);
    const viewport = grid.locator('.data-grid-viewport');
    await expect(viewport).toHaveCSS('color-scheme', 'dark');
    await expect(viewport).toHaveCSS('overflow-x', /^(auto|scroll)$/);
    await expect(viewport).toHaveCSS('overflow-y', /^(auto|scroll)$/);
    await expect(viewport).not.toHaveCSS('scrollbar-width', 'none');
    const contrast = await viewport.evaluate(element => {
      const colors = getComputedStyle(element).scrollbarColor;
      // Computed CSS colors can contain spaces, including rgb() and oklch().
      const separator = Array.from(colors).findIndex((char, i) => char === ' '
        && CSS.supports('color', colors.slice(0, i)) && CSS.supports('color', colors.slice(i + 1)));
      if (separator === -1) throw new Error(`Expected scrollbar thumb and track colors, got ${colors}`);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const luminance = (color: string) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const rgb = Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3).map(channel => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
      };
      const track = luminance(colors.slice(separator + 1));
      const thumb = luminance(colors.slice(0, separator));
      return (Math.max(thumb, track) + 0.05) / (Math.min(thumb, track) + 0.05);
    });
    expect(contrast).toBeGreaterThanOrEqual(3);
    await viewport.evaluate(element => element.scrollTo({ left: 100, top: 100, behavior: 'instant' }));
    await expect.poll(() => viewport.evaluate(element => [element.scrollLeft, element.scrollTop])).toEqual([100, 100]);
  });
}
