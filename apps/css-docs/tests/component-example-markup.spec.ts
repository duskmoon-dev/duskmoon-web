import { expect, test } from '@playwright/test';

const componentPages = [
  'actions',
  'dropdown',
  'fab',
  'swap',
  'theme-controller',
  'file-upload',
  'autocomplete',
  'cascader',
  'datepicker',
  'form',
  'form-group',
  'input',
  'join',
  'multi-select',
  'otp-input',
  'select',
  'slider',
  'textarea',
  'time-input',
  'tree-select',
  'tooltip',
  'appbar',
  'pagination',
  'stepper',
  'bottom-sheet',
  'popover',
];

test.describe('Component example markup', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Chrome Issues use the CDP Audits domain');

  for (const component of componentPages) {
    test(`${component} has no native form markup issues`, async ({ page, context }) => {
      const session = await context.newCDPSession(page);
      const issues: string[] = [];

      session.on('Audits.issueAdded', ({ issue }) => {
        if (issue.code !== 'GenericIssue') return;

        const errorType = issue.details.genericIssueDetails?.errorType;
        if (errorType) issues.push(errorType);
      });

      await session.send('Audits.enable');
      await page.goto(`/duskmoonui/docs/en/components/${component}/`);
      await page.waitForLoadState('networkidle');

      expect(issues).toEqual([]);
    });
  }

  const pickerCases = [
    { slug: 'date-picker', mode: 'date', values: ['2026-12-08'] },
    { slug: 'date-range-picker', mode: 'date', values: ['2026-12-08', '2026-12-10'] },
    { slug: 'date-time-picker', mode: 'datetime', values: ['2026-12-08T09:45:00'] },
    { slug: 'date-time-range-picker', mode: 'datetime', values: ['2026-12-08T09:45:00', '2026-12-09T17:15:00'] },
    { slug: 'time-picker', mode: 'time', values: ['10:15:00'] },
    { slug: 'time-range-picker', mode: 'time', values: ['10:15:00', '18:30:00'] },
  ];

  for (const { slug, mode, values } of pickerCases) {
    test(`${slug} edits and confirms a selection from the Data Entry catalog`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 844 });
      await page.goto('/duskmoonui/components/');
      const category = page.locator('section').filter({ has: page.getByRole('heading', { name: /Data Entry/ }) });
      await category.locator(`a[href$="/${slug}/"]`).click();
      const example = page.locator('[data-picker-example]');
      const fields = example.locator('.dm-datetime-fields');
      const inputs = fields.getByRole('textbox');
      await expect(inputs).toHaveCount(values.length);
      await expect(fields).toHaveCSS('border-top-width', '1px');
      const outline = (await fields.boundingBox())!;
      for (const control of await fields.locator('input:visible, .dm-datetime-actions').all()) {
        const bounds = (await control.boundingBox())!;
        expect(bounds.x).toBeGreaterThanOrEqual(outline.x);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(outline.x + outline.width);
      }

      await example.getByRole('button', { name: /^Open / }).click();
      const panel = example.getByRole('dialog');
      await expect(panel).toBeVisible();
      await expect(panel.locator('.datetime-picker-calendar')).toBeVisible({ visible: mode !== 'time' });
      await expect(panel.locator('.datetime-picker-time-panel')).toBeVisible({ visible: mode !== 'date' });
      await expect(panel.getByRole('button', { name: 'End', exact: true })).toHaveCount(values.length - 1);
      const output = example.locator('output');
      const initial = await output.innerText();
      const firstValue = await inputs.first().inputValue();
      await inputs.first().fill(values.at(-1)!.replace('T', ' '));
      if (values.length === 2) {
        await inputs.last().fill(values[0].replace('T', ' '));
        await expect(panel.getByRole('button', { name: 'Apply' })).toBeDisabled();
        await expect(fields).toHaveAttribute('data-invalid', '');
      }
      await panel.getByRole('button', { name: 'Cancel' }).click();
      await expect(inputs.first()).toHaveValue(firstValue);
      await expect(output).toHaveText(initial);
      for (const [index, value] of values.entries()) {
        await expect(inputs.nth(index)).toHaveAccessibleName(/.+/);
        await inputs.nth(index).fill(value.replace('T', ' '));
      }
      await expect(output).toHaveText(initial);
      await panel.getByRole('button', { name: 'Apply' }).click();
      await expect(output).toHaveText(values.join(' – '));
      await example.getByRole('button', { name: 'Clear selection' }).click();
      await expect(output).toHaveText('None');
    });
  }

  test('data grid settings open and restore focus in the static preview', async ({ page }) => {
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const grid = page.getByRole('region', { name: 'Orders', exact: true });
    const details = grid.getByRole('button', { name: 'Query details' });
    const settings = grid.getByRole('button', { name: 'Grid settings' });
    const dialog = grid.getByRole('dialog', { name: 'Grid settings' });
    await expect(grid.getByRole('row')).toHaveCount(11);
    await expect(grid.locator('input:not([name]):not([id]), select:not([name]):not([id])')).toHaveCount(0);
    await expect(details).toHaveClass(/\bbtn-ghost\b/);
    const actions = grid.getByRole('group', { name: 'Order actions' });
    expect(await actions.getByRole('button').evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')))).toEqual([
      'Edit selected orders', 'Delete selected orders', 'Add order',
    ]);
    await expect(grid.locator('.data-grid-toolbar-actions + .data-grid-toolbar-separator + .data-grid-settings-trigger')).toHaveCount(1);
    await actions.getByRole('button', { name: 'Add order', exact: true }).click();
    const addHint = grid.locator(`#${await actions.getByRole('button', { name: 'Add order', exact: true }).getAttribute('interestfor')}`);
    await expect(addHint).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(addHint).toBeHidden();
    const infoBox = (await details.boundingBox())!;
    const searchBox = (await grid.locator('.data-grid-search-box').boundingBox())!;
    expect(infoBox.x + infoBox.width).toBeLessThanOrEqual(searchBox.x);
    await grid.getByRole('button', { name: 'Advanced search' }).click();
    const advanced = grid.getByRole('dialog', { name: 'Advanced search' });
    await expect(advanced.getByLabel('Minimum amount')).toBeVisible();
    await advanced.getByRole('button', { name: 'Cancel' }).click();
    await details.click();
    await expect(grid.getByRole('dialog', { name: 'Query details' })).toContainText('Amount descending');
    await page.keyboard.press('Escape');
    await settings.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Columns' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Done' }).click();
    await expect(dialog).toBeHidden();
    await expect(settings).toBeFocused();
    const showcase = page.locator('[data-showcase]').filter({ has: page.getByRole('heading', { name: 'Orders', exact: true }) });
    await showcase.getByRole('tab', { name: 'Code' }).click();
    await expect(showcase.getByRole('tabpanel', { name: 'Code' })).toContainText('data-grid-selection-cell');
  });

  test('data grid showcases first load, pending refresh, empty results, and error details', async ({ page }) => {
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const initial = page.getByRole('region', { name: 'Loading orders', exact: true });
    await expect(initial.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    await expect(initial.locator('tbody tr:has(.skeleton)')).toHaveCount(10);
    await expect(initial.locator('.data-grid-pagination-summary')).toHaveCount(0);
    await expect(initial.getByRole('navigation').getByRole('button')).toHaveCount(1);
    await expect(initial.getByRole('navigation').locator('[aria-current="page"]')).toHaveText('1');
    const refreshing = page.getByRole('region', { name: 'Refreshing orders', exact: true });
    const progress = refreshing.getByRole('progressbar');
    await expect(progress).toBeVisible();
    const line = (await progress.boundingBox())!;
    const title = (await refreshing.getByText('Orders', { exact: true }).boundingBox())!;
    const table = (await refreshing.getByRole('table').boundingBox())!;
    expect(line.y).toBeGreaterThanOrEqual(title.y + title.height);
    expect(Math.abs(line.y + line.height - table.y)).toBeLessThanOrEqual(1);
    await expect(refreshing.locator('.data-grid-pagination-summary')).toHaveText(/11–20 of 50\s*·\s*1 selected/);
    await expect(refreshing.getByRole('navigation').locator('[aria-current="page"]')).toHaveText('2');
    for (const grid of [initial, refreshing]) {
      await expect(grid.locator('.data-grid-pagination')).not.toContainText(/Loading|Refreshing/);
      await expect(grid.getByRole('combobox', { name: 'Rows per page' })).toHaveValue('10');
    }
    await expect(refreshing.locator('tbody tr')).toHaveCount(10);
    await refreshing.getByRole('button', { name: 'Next page' }).click();
    await expect(refreshing.locator('[data-grid-page-range]')).toHaveText('21–30 of 50');
    await expect(refreshing.getByRole('cell', { name: '#1011' })).toBeVisible();
    await refreshing.getByRole('combobox', { name: 'Rows per page' }).selectOption('20');
    await expect(refreshing.locator('tbody tr')).toHaveCount(20);
    await expect(refreshing.locator('[aria-current="page"]')).toHaveText('1');
    await expect(refreshing.locator('.data-grid-viewport :is(button, input):enabled')).toHaveCount(0);
    await expect(refreshing.locator('[data-grid-refresh] svg')).toHaveCSS('animation-name', 'btn-spin');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(refreshing.locator('[data-grid-refresh] svg')).toHaveCSS('animation-name', 'none');
    await expect(refreshing.locator('.progress-bar')).toHaveCSS('animation-name', 'none');

    const empty = page.getByRole('region', { name: 'Empty orders' });
    await expect(empty.getByRole('status')).toHaveText('No orders yet.');
    const addOrder = empty.getByRole('button', { name: 'Add Order' });
    await expect(addOrder).toHaveClass(/\bbtn-primary\b/);
    await addOrder.click();
    const createOrder = page.getByRole('dialog', { name: 'Add Order' });
    await createOrder.getByLabel('Customer').fill('Lin Chen');
    await createOrder.getByLabel('Amount').fill('24.50');
    await createOrder.getByRole('button', { name: 'Add Order' }).click();
    await expect(empty.getByRole('cell', { name: '$24.50' })).toBeVisible();
    await expect(addOrder).toBeHidden();
    await empty.getByRole('button', { name: 'Remove order 1' }).click();
    await expect(addOrder).toBeVisible();
    const error = page.getByRole('region', { name: 'Order load error' });
    await expect(error.getByRole('status')).toHaveText('Orders couldn’t be loaded.');
    await error.getByText('Show error details').click();
    await expect(error.getByText(/service timed out/)).toBeVisible();
  });

  test('all data grid icon buttons describe their actions with top tooltips', async ({ page }) => {
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const grid = page.getByRole('region', { name: 'Orders', exact: true });
    const buttons = grid.locator('button[interestfor]');
    const descriptions = await buttons.evaluateAll(elements => elements.map(button => {
      const id = button.getAttribute('interestfor')!;
      const hint = document.getElementById(id);
      return {
        id,
        name: button.getAttribute('aria-label'),
        title: hint?.querySelector('.tooltip-rich-title')?.textContent?.trim(),
        detail: hint?.querySelector('.tooltip-rich-description')?.textContent?.trim(),
        described: button.getAttribute('aria-describedby')?.split(/\s+/).includes(id),
        tooltip: hint?.matches('[role="tooltip"][popover="hint"].tooltip-top.tooltip-rich'),
      };
    }));
    const iconCount = await grid.locator('button[aria-label]:has(svg), .data-grid-column-setting-move > button').count();
    expect(descriptions).toHaveLength(iconCount);
    expect(new Set(descriptions.map(({ id }) => id)).size).toBe(iconCount);
    expect(descriptions.filter(({ name, title, detail, described, tooltip }) =>
      !name || title !== name || !detail || detail === title || !described || !tooltip,
    )).toEqual([]);

    for (const name of [
      'Edit selected orders', 'Delete selected orders', 'Add order', 'Grid settings',
      'Query details', 'Open order 1048', 'Next page', 'Refresh orders', 'Move Order earlier',
    ]) {
      if (name.startsWith('Move ')) await grid.getByRole('button', { name: 'Grid settings', exact: true }).click();
      const button = grid.getByRole('button', { name, exact: true });
      const hint = grid.locator(`#${await button.getAttribute('interestfor')}`);
      await expect(button).toHaveAccessibleDescription(/\S/);
      await button.hover();
      await expect(hint).toBeVisible();
      await page.mouse.move(0, 0);
      await expect(hint).toBeHidden();
      await button.focus();
      await expect(hint).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(hint).toBeHidden();
    }
  });

  test('touching a grid icon distinguishes a long press, a drag, and a tap', async ({ page, context }) => {
    const session = await context.newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const grid = page.getByRole('region', { name: 'Orders', exact: true });
    const settings = grid.getByRole('button', { name: 'Grid settings', exact: true });
    const dialog = grid.getByRole('dialog', { name: 'Grid settings', exact: true });
    const hint = grid.locator(`#${await settings.getAttribute('aria-describedby')}`);
    await page.clock.install();
    const startPress = async () => {
      await settings.evaluate(button => button.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const box = (await settings.boundingBox())!;
      const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      return point;
    };
    const release = () => session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    const point = await startPress();
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x, y: point.y - 45 }] });
    await page.clock.fastForward(1000);
    await expect(hint).toBeHidden();
    await release();
    await expect(dialog).toBeHidden();

    await startPress();
    await page.clock.fastForward(1000);
    await expect(hint).toBeVisible();
    await expect(hint).toContainText('Adjust row density');
    await release();
    await expect(dialog).toBeHidden();
    await expect(hint).toBeVisible();

    await startPress();
    await release();
    await expect(dialog).toBeVisible();
    await expect(hint).toBeHidden();
  });

  test('data grid action overflow follows container width and preserves primary action and focus', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const grid = page.getByRole('region', { name: 'Orders', exact: true });
    const toolbar = grid.locator('.data-grid-toolbar');
    const actions = grid.locator('.data-grid-toolbar-actions');
    const edit = actions.locator('[data-grid-toolbar-action][data-grid-action-key="edit"]');
    const remove = actions.locator('[data-grid-toolbar-action][data-grid-action-key="delete"]');
    const add = actions.locator('[data-grid-action-primary]');
    const more = actions.locator('[data-grid-actions-overflow-trigger]');
    const menu = actions.locator('[data-grid-actions-overflow-menu]');
    const editItem = menu.locator('[data-grid-overflow-item="edit"]');
    const removeItem = menu.locator('[data-grid-overflow-item="delete"]');
    const setWidth = async (width: number) => grid.evaluate((element, value) => {
      (element as HTMLElement).style.inlineSize = `${value}px`;
    }, width);
    await setWidth(640);
    await expect(toolbar).toHaveAttribute('data-grid-overflow-ready', '');
    await expect(edit).toBeVisible();
    await expect(remove).toBeVisible();
    await expect(more).toBeHidden();
    await expect(add).toHaveClass(/\bbtn-primary\b/);
    await expect(remove).toHaveClass(/\bbtn-error\b/);
    const fullWidth = await toolbar.evaluate(element => {
      const layout = getComputedStyle(element);
      const grid = element.closest('.data-grid')!;
      return 15 * parseFloat(getComputedStyle(document.documentElement).fontSize)
        + element.querySelector('.data-grid-toolbar-settings')!.getBoundingClientRect().width
        + parseFloat(layout.columnGap) + parseFloat(layout.paddingLeft) + parseFloat(layout.paddingRight)
        + grid.getBoundingClientRect().width - element.getBoundingClientRect().width;
    });
    await edit.focus();
    await setWidth(Math.floor(fullWidth - 4));
    await expect(edit).toBeHidden();
    await expect(remove).toBeVisible();
    await expect(add).toBeVisible();
    await expect(more).toBeFocused();
    const moreHint = grid.locator(`#${await more.getAttribute('interestfor')}`);
    await more.hover();
    await expect(moreHint).toBeVisible();
    await more.click();
    await expect(menu).toBeVisible();
    await expect(editItem).toBeVisible();
    await expect(removeItem).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(more).toBeFocused();

    const selectPage = grid.getByRole('checkbox', { name: 'Select all orders on this page' });
    await selectPage.click();
    await selectPage.click();
    await expect(edit).toBeDisabled();
    await expect(editItem).toBeDisabled();
    await expect(remove).toBeDisabled();
    await expect(removeItem).toBeDisabled();
    await expect(add).toBeEnabled();
    await setWidth(Math.floor(fullWidth - 32));
    await expect(remove).toBeHidden();
    await expect(add).toBeVisible();
    await more.click();
    await expect(menu.locator('button:visible')).toHaveCount(2);
    expect(await menu.locator('button:visible').evaluateAll(buttons => buttons.map(button => button.getAttribute('data-grid-overflow-item')))).toEqual(['edit', 'delete']);
    await editItem.press('Enter');
    await expect(grid.locator(`#${await edit.getAttribute('interestfor')}`)).toBeHidden();
    await removeItem.focus();
    await setWidth(Math.ceil(fullWidth + 48));
    await expect(remove).toBeVisible();
    await expect(remove).toBeFocused();
    await expect(more).toBeHidden();
    await expect(menu).toBeHidden();
    expect(await menu.evaluate(element => element.matches(':popover-open'))).toBe(false);
    await setWidth(288);
    await expect(edit).toBeHidden();
    await expect(remove).toBeHidden();
    await expect(add).toBeVisible();
    await more.focus();
    await setWidth(Math.ceil(fullWidth + 48));
    await expect(more).toBeHidden();
    await expect(add).toBeFocused();
  });

  test('data grid refresh replaces rows and preserves the current view', async ({ page }) => {
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const grid = page.getByRole('region', { name: 'Orders', exact: true });
    const refresh = grid.getByRole('button', { name: 'Refresh orders' });
    const footer = grid.locator('.data-grid-pagination');
    const selectPage = grid.getByRole('checkbox', { name: 'Select all orders on this page' });
    const selectedCount = grid.locator('[data-grid-selected-count]');
    const add = grid.getByRole('button', { name: 'Add order', exact: true });
    const edit = grid.getByRole('button', { name: 'Edit selected orders', exact: true });
    const remove = grid.getByRole('button', { name: 'Delete selected orders', exact: true });
    await expect(footer).toContainText('11–20 of 50');
    await expect(selectedCount).toHaveText('1 selected');
    await expect(add).toBeEnabled();
    await expect(edit).toBeEnabled();
    await expect(remove).toBeEnabled();
    await expect(selectPage).toHaveJSProperty('indeterminate', true);
    await selectPage.click();
    await expect(selectedCount).toHaveText('10 selected');
    await expect(selectPage).toBeChecked();
    await expect(selectPage).toHaveJSProperty('indeterminate', false);
    await expect(grid.locator('tbody .table-row-selected')).toHaveCount(10);
    await selectPage.click();
    await expect(selectedCount).toHaveText('0 selected');
    await expect(add).toBeEnabled();
    await expect(edit).toBeDisabled();
    await expect(remove).toBeDisabled();
    await expect(grid.locator('tbody .table-row-selected')).toHaveCount(0);
    await grid.getByRole('checkbox', { name: 'Select order 1048' }).click();
    await expect(selectedCount).toHaveText('1 selected');
    await expect(edit).toBeEnabled();
    await expect(remove).toBeEnabled();
    const response = (await page.content()).replace('Kim Park', 'Kim Rivera').replace('11–20 of 50', '11–20 of 51');
    const pending = Promise.withResolvers<void>();
    let requests = 0;
    await page.route('**/docs/en/components/data-grid/', async (route) => {
      requests++;
      await pending.promise;
      await route.fulfill({ status: 200, contentType: 'text/html', body: response });
    });
    await refresh.scrollIntoViewIfNeeded();
    const originalFooter = await footer.elementHandle();
    const originalRow = await grid.locator('tbody tr').first().elementHandle();
    const before = (await footer.boundingBox())!;
    await refresh.click();

    await expect(grid.getByRole('progressbar')).toBeVisible();
    await expect(grid.locator('.data-grid-viewport :is(input, button):enabled')).toHaveCount(0);
    await expect(add).toBeDisabled();
    await expect(edit).toBeDisabled();
    pending.resolve();
    await expect(grid.locator('[data-grid-refresh-status]')).toHaveText('Orders refreshed.');
    await expect(grid.getByRole('progressbar')).toBeHidden();
    await expect(grid.locator('[data-grid-page-range]')).toHaveText('11–20 of 51');
    await expect(grid.getByRole('cell', { name: 'Kim Rivera', exact: true })).toBeVisible();
    await expect(grid.locator('tbody tr')).toHaveCount(10);
    await expect(grid.locator('tbody input:checked')).toHaveCount(1);
    await expect(grid.getByRole('checkbox', { name: 'Select order 1048' })).toBeChecked();
    await expect(grid.locator('tr[data-row-id="1048"]')).toHaveClass('table-row-selected');
    await expect(selectedCount).toHaveText('1 selected');
    await expect(edit).toBeEnabled();
    await expect(remove).toBeEnabled();
    await expect(selectPage).toHaveJSProperty('indeterminate', true);
    await expect(grid.locator('[aria-current="page"]')).toHaveText('2');
    await expect(grid.getByRole('combobox', { name: 'Rows per page' })).toHaveValue('10');
    await expect(refresh).toBeFocused();
    expect(requests).toBe(1);
    expect(await originalFooter!.evaluate((element) => element.isConnected)).toBe(true);
    expect(await originalRow!.evaluate((element) => element.isConnected)).toBe(false);
    const after = (await footer.boundingBox())!;
    expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(after.height - before.height)).toBeLessThanOrEqual(1);
    await grid.getByRole('checkbox', { name: 'Select order 1048' }).click();
    await expect(selectedCount).toHaveText('0 selected');
    await expect(add).toBeEnabled();
    await expect(edit).toBeDisabled();
    await expect(remove).toBeDisabled();
    await expect(selectPage).not.toBeChecked();
    await expect(selectPage).toHaveJSProperty('indeterminate', false);
    await selectPage.click();
    await expect(selectedCount).toHaveText('10 selected');
    await expect(grid.locator('tbody .table-row-selected')).toHaveCount(10);
  });

  test('refresh completion keeps the page chosen during the request', async ({ page }) => {
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const grid = page.getByRole('region', { name: 'Orders', exact: true });
    const pending = Promise.withResolvers<void>();
    await page.route('**/docs/en/components/data-grid/', async route => {
      await pending.promise;
      await route.continue();
    });
    await grid.getByRole('button', { name: 'Refresh orders' }).click();
    try {
      await grid.getByRole('button', { name: 'Next page' }).click();
      await expect(grid.locator('[data-grid-page-range]')).toHaveText('21–30 of 50');
      await expect(grid.locator('.data-grid-viewport :is(input,button):enabled')).toHaveCount(0);
    } finally {
      pending.resolve();
    }
    await expect(grid.locator('[data-grid-refresh-status]')).toHaveText('Orders refreshed.');
    await expect(grid.locator('[aria-current="page"]')).toHaveText('3');
    await expect(grid.getByRole('checkbox', { name: 'Select order 1011' })).toBeEnabled();
  });

  test('a failed refresh unlocks actions and retains the selected rows', async ({ page }) => {
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const grid = page.getByRole('region', { name: 'Orders', exact: true });
    await page.route('**/docs/en/components/data-grid/', route => route.fulfill({ status: 503 }));
    const refresh = grid.getByRole('button', { name: 'Refresh orders' });
    await refresh.click();
    await expect(grid.locator('[data-grid-refresh-status]')).toHaveText('Orders could not be refreshed. Try again.');
    await expect(grid.getByRole('progressbar')).toBeHidden();
    await expect(refresh).toBeEnabled();
    const selected = grid.getByRole('checkbox', { name: 'Select order 1047' });
    await expect(selected).toBeChecked();
    await expect(selected).toBeEnabled();
    await expect(grid.getByRole('button', { name: 'Add order', exact: true })).toBeEnabled();
    await expect(grid.getByRole('button', { name: 'Open order 1047' })).toBeEnabled();
  });

  test('Orders pages contain distinct sorted records and preserve selection when jumping and refreshing', async ({ page }) => {
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const grid = page.getByRole('region', { name: 'Orders', exact: true });
    const range = grid.locator('[data-grid-page-range]');
    const selectedCount = grid.locator('[data-grid-selected-count]');
    const freshRows = await page.content();
    await expect(range).toHaveText('11–20 of 50');
    await expect(grid.locator('tbody tr')).toHaveCount(10);
    const bottomGap = await grid.locator('.data-grid-viewport').evaluate(element => {
      element.scrollTop = element.scrollHeight;
      const lastRow = element.querySelector('tbody tr:last-child')!.getBoundingClientRect();
      return element.getBoundingClientRect().top + element.clientTop + element.clientHeight - lastRow.bottom;
    });
    expect(Math.abs(bottomGap)).toBeLessThanOrEqual(1);
    await grid.locator('[data-grid-page="1"]').click();
    await expect(range).toHaveText('1–10 of 50');
    await expect(grid.locator('[data-grid-previous]')).toBeDisabled();
    await expect(grid.locator('[data-grid-next]')).toBeEnabled();
    await grid.getByRole('checkbox', { name: 'Select order 1001', exact: true }).click();
    await expect(selectedCount).toHaveText('2 selected');

    const ids: string[] = [];
    const amounts: number[] = [];
    for (let number = 1; number <= 5; number++) {
      if (number > 1) await grid.locator(`[data-grid-page="${number}"]`).click();
      await expect(range).toHaveText(`${(number - 1) * 10 + 1}–${number * 10} of 50`);
      await expect(grid.locator('tbody tr')).toHaveCount(10);
      ids.push(...await grid.locator('tbody tr').evaluateAll(rows => rows.map(row => row.getAttribute('data-row-id')!)));
      amounts.push(...await grid.locator('tbody [data-grid-column="Amount"]').evaluateAll(cells =>
        cells.map(cell => Number(cell.textContent!.replace('$', ''))),
      ));
    }
    expect(new Set(ids).size).toBe(50);
    expect(amounts).toEqual([...amounts].sort((first, second) => second - first));
    await expect(grid.locator('[data-grid-next]')).toBeDisabled();
    await grid.locator('[data-grid-next]').press('Enter');
    await expect(range).toHaveText('41–50 of 50');
    const jump = grid.locator('[data-grid-page-jump]');
    await jump.fill('2');
    await jump.press('Enter');
    await expect(range).toHaveText('11–20 of 50');
    await expect(grid.locator('[data-grid-page="2"]')).toHaveAttribute('aria-current', 'page');
    await expect(grid.getByRole('checkbox', { name: 'Select order 1047', exact: true })).toBeChecked();
    await page.route('**/docs/en/components/data-grid/', route => route.fulfill({ status: 200, contentType: 'text/html', body: freshRows }));
    await grid.getByRole('button', { name: 'Refresh orders', exact: true }).click();
    await expect(grid.locator('[data-grid-refresh-status]')).toHaveText('Orders refreshed.');
    await expect(range).toHaveText('11–20 of 50');
    await expect(selectedCount).toHaveText('2 selected');
    await grid.locator('[data-grid-page="1"]').click();
    await expect(grid.getByRole('checkbox', { name: 'Select order 1001', exact: true })).toBeChecked();
  });

  test('Orders row actions show details, save edits and confirm deletion', async ({ page }) => {
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const grid = page.getByRole('region', { name: 'Orders', exact: true });
    const row = grid.locator('tr[data-row-id="1048"]');
    await row.getByRole('button', { name: 'Open order 1048', exact: true }).click();
    const details = page.getByRole('dialog', { name: 'Order #1048', exact: true });
    await expect(details).toContainText('Kim Park');
    await expect(details).toContainText('160.00');
    await details.getByRole('button', { name: 'Close', exact: true }).click();
    await row.getByRole('button', { name: 'Edit order 1048', exact: true }).click();
    const edit = page.getByRole('dialog', { name: 'Edit order #1048', exact: true });
    await edit.getByLabel('Customer', { exact: true }).fill('Unsaved customer');
    await edit.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(row.getByRole('cell', { name: 'Kim Park', exact: true })).toBeVisible();
    await row.getByRole('button', { name: 'Edit order 1048', exact: true }).click();
    await edit.getByLabel('Customer', { exact: true }).fill('Kim Rivera');
    await edit.getByLabel('Amount', { exact: true }).fill('159.50');
    await edit.getByLabel('Payment', { exact: true }).selectOption('unpaid');
    await edit.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(edit).toBeHidden();
    await expect(row.getByRole('cell', { name: 'Kim Rivera', exact: true })).toBeVisible();
    await expect(row.locator('[data-grid-column="Amount"]')).toHaveText('$159.50');
    await expect(row.locator('[data-grid-column="Payment"]')).toHaveText('Unpaid');
    await row.getByRole('button', { name: 'Delete order 1048', exact: true }).click();
    const remove = page.getByRole('dialog', { name: 'Delete order #1048', exact: true });
    await remove.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(row).toBeVisible();
    await expect(grid.locator('[data-grid-page-range]')).toHaveText('11–20 of 50');
    await row.getByRole('button', { name: 'Delete order 1048', exact: true }).click();
    await remove.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(remove).toBeHidden();
    await expect(row).toHaveCount(0);
    await expect(grid.locator('tbody tr')).toHaveCount(10);
    await expect(grid.locator('[data-grid-page-range]')).toHaveText('11–20 of 49');
    await expect(grid.getByRole('checkbox', { name: 'Select order 1047', exact: true })).toBeChecked();
  });

  test('data grid pin settings align columns and track physical scroll overflow after refresh', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/duskmoonui/docs/en/components/data-grid/');
    const grid = page.getByRole('region', { name: 'Orders', exact: true });
    const viewport = grid.locator('.data-grid-viewport');
    const table = viewport.getByRole('table', { name: 'Orders', exact: true });
    const freshRows = (await page.content()).replace('Kim Park', 'Kim Rivera');
    const minimumWidth = await table.evaluate(element => (element as HTMLElement).style.minInlineSize);
    const setWidth = async (width: number) => grid.evaluate((element, value) => {
      (element as HTMLElement).style.inlineSize = `${value}px`;
    }, width);
    await table.evaluate(element => { (element as HTMLElement).style.minInlineSize = '0'; });
    await setWidth(720);
    await expect(viewport).not.toHaveAttribute('data-overflow-left', '');
    await expect(viewport).not.toHaveAttribute('data-overflow-right', '');
    await expect(table.locator('thead .table-pin-left[data-pin-edge]')).toHaveAttribute('data-grid-column', 'Order');
    await expect(table.locator('thead .table-pin-right[data-pin-edge]')).toHaveAttribute('data-grid-column', 'actions');

    await table.evaluate((element, value) => { (element as HTMLElement).style.minInlineSize = value; }, minimumWidth);
    await setWidth(420);
    for (const fraction of [0, 0.5, 1]) {
      await viewport.evaluate((element, fraction) => {
        element.scrollLeft = (element.scrollWidth - element.clientWidth) * fraction;
      }, fraction);
      await expect.poll(() => viewport.evaluate(element => [
        element.hasAttribute('data-overflow-left'), element.hasAttribute('data-overflow-right'),
      ])).toEqual([fraction > 0, fraction < 1]);
      const bounds = await viewport.evaluate(element => {
        const table = element.querySelector('table')!;
        const selection = table.querySelector('th[data-grid-column="select"]')!.getBoundingClientRect();
        const order = table.querySelector('th[data-grid-column="Order"]')!.getBoundingClientRect();
        const actions = table.querySelector('th[data-grid-column="actions"]')!.getBoundingClientRect();
        const rowOrder = table.querySelector('td[data-grid-column="Order"]')!.getBoundingClientRect();
        const rowActions = table.querySelector('td[data-grid-column="actions"]')!.getBoundingClientRect();
        const start = element.getBoundingClientRect().left + element.clientLeft;
        return [selection.left - start, order.left - selection.right, actions.right - start - element.clientWidth,
          rowOrder.left - order.left, rowActions.left - actions.left];
      });
      for (const difference of bounds) expect(Math.abs(difference)).toBeLessThanOrEqual(1);
    }

    await setWidth(820);
    await grid.getByRole('button', { name: 'Grid settings', exact: true }).click();
    const pinAmount = grid.locator('[data-grid-pin-column="Amount"]');
    await pinAmount.focus();
    await pinAmount.selectOption('left');
    await expect(pinAmount).toBeFocused();
    await grid.locator('[data-grid-pin-column="Customer"]').selectOption('right');
    await grid.getByRole('button', { name: 'Done', exact: true }).click();
    const expected = ['select', 'Order', 'Amount', 'Payment', 'Customer', 'actions'];
    const columnOrders = () => table.evaluate(element => [
      Array.from(element.querySelectorAll('colgroup > col'), cell => (cell as HTMLElement).dataset.gridColumn),
      ...Array.from((element as HTMLTableElement).rows, row => Array.from(row.cells, cell => cell.dataset.gridColumn)),
    ]);
    for (const order of await columnOrders()) expect(order).toEqual(expected);
    await expect(table.locator('thead .table-pin-left[data-pin-edge]')).toHaveAttribute('data-grid-column', 'Amount');
    await expect(table.locator('thead .table-pin-right[data-pin-edge]')).toHaveAttribute('data-grid-column', 'Customer');
    const offsets = await table.evaluate(element => {
      const cell = (key: string) => element.querySelector<HTMLElement>(`th[data-grid-column="${key}"]`)!;
      return [
        parseFloat(cell('Amount').style.getPropertyValue('--dm-table-pin-offset'))
          - cell('select').getBoundingClientRect().width - cell('Order').getBoundingClientRect().width,
        parseFloat(cell('Customer').style.getPropertyValue('--dm-table-pin-offset')) - cell('actions').getBoundingClientRect().width,
      ];
    });
    for (const difference of offsets) expect(Math.abs(difference)).toBeLessThanOrEqual(1);

    await page.route('**/docs/en/components/data-grid/', route => route.fulfill({ status: 200, contentType: 'text/html', body: freshRows }));
    const refresh = grid.getByRole('button', { name: 'Refresh orders', exact: true });
    await refresh.click();
    await expect(grid.locator('[data-grid-refresh-status]')).toHaveText('Orders refreshed.');
    await expect(table.getByRole('cell', { name: 'Kim Rivera', exact: true })).toBeVisible();
    for (const order of await columnOrders()) expect(order).toEqual(expected);
    await expect(refresh).toBeFocused();
    await expect(grid.getByRole('checkbox', { name: 'Select order 1047', exact: true })).toBeChecked();
    await table.evaluate(element => { (element as HTMLElement).style.minInlineSize = '0'; });
    await setWidth(720);
    await expect(viewport).not.toHaveAttribute('data-overflow-left', '');
    await expect(viewport).not.toHaveAttribute('data-overflow-right', '');
  });

  test('bottom sheet example images load successfully', async ({ page }) => {
    const failedImages: string[] = [];

    page.on('response', (response) => {
      if (response.request().resourceType() === 'image' && response.status() >= 400) {
        failedImages.push(`${response.status()} ${response.url()}`);
      }
    });

    await page.goto('/duskmoonui/docs/en/components/bottom-sheet/');
    await page.waitForLoadState('networkidle');

    expect(failedImages).toEqual([]);
  });

  test('tree select basic demo selects an option', async ({ page }) => {
    await page.goto('/duskmoonui/docs/en/components/tree-select/');

    const showcase = page.locator('[data-showcase]').filter({
      has: page.getByRole('heading', { name: 'Basic Tree Select', exact: true }),
    });
    const trigger = showcase.locator('.tree-select-trigger');

    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const triggerBox = await trigger.boundingBox();
    const popoverBox = await showcase.locator('[popover]').boundingBox();

    expect(triggerBox).not.toBeNull();
    expect(popoverBox).not.toBeNull();
    expect(Math.abs((popoverBox?.x ?? 0) - (triggerBox?.x ?? 0))).toBeLessThanOrEqual(1);
    expect(Math.abs((popoverBox?.width ?? 0) - (triggerBox?.width ?? 0))).toBeLessThanOrEqual(1);
    expect(Math.abs((popoverBox?.y ?? 0) - ((triggerBox?.y ?? 0) + (triggerBox?.height ?? 0) + 4))).toBeLessThanOrEqual(1);

    await showcase.getByRole('treeitem', { name: 'Category 2' }).click();

    await expect(trigger).toContainText('Category 2');
    await expect(showcase.locator('[popover]')).not.toBeVisible();
  });

  test('cascader basic demo opens next to its trigger', async ({ page }) => {
    await page.goto('/duskmoonui/docs/en/components/cascader/');

    const showcase = page.locator('[data-showcase]').filter({
      has: page.getByRole('heading', { name: 'Basic Cascader', exact: true }),
    });
    const trigger = showcase.locator('.cascader-trigger');

    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const triggerBox = await trigger.boundingBox();
    const popoverBox = await showcase.locator('[popover]').boundingBox();

    expect(triggerBox).not.toBeNull();
    expect(popoverBox).not.toBeNull();
    expect(Math.abs((popoverBox?.x ?? 0) - (triggerBox?.x ?? 0))).toBeLessThanOrEqual(1);
    expect(Math.abs((popoverBox?.y ?? 0) - ((triggerBox?.y ?? 0) + (triggerBox?.height ?? 0) + 4))).toBeLessThanOrEqual(1);
  });

  test('cascader selected demo keeps its controls inside the field', async ({ page }) => {
    await page.goto('/duskmoonui/docs/en/components/cascader/');

    const showcase = page.locator('[data-showcase]').filter({
      has: page.getByRole('heading', { name: 'Cascader with Selection', exact: true }),
    });
    const root = showcase.locator('.cascader');
    const trigger = root.locator('.cascader-trigger');
    const clear = root.locator(':scope > .cascader-clear');

    await trigger.scrollIntoViewIfNeeded();
    const triggerBox = await trigger.boundingBox();
    const clearBox = await clear.boundingBox();

    await expect(trigger.locator('.cascader-arrow')).toHaveCount(1);
    await expect(trigger.locator('.cascader-clear')).toHaveCount(0);
    expect(triggerBox).not.toBeNull();
    expect(clearBox).not.toBeNull();
    expect((clearBox?.x ?? 0) + (clearBox?.width ?? 0)).toBeLessThan(
      (triggerBox?.x ?? 0) + (triggerBox?.width ?? 0),
    );
    expect(Math.abs(
      (clearBox?.y ?? 0) + (clearBox?.height ?? 0) / 2
        - ((triggerBox?.y ?? 0) + (triggerBox?.height ?? 0) / 2),
    )).toBeLessThanOrEqual(1);
  });
});
