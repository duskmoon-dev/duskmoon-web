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
    const settings = grid.getByRole('button', { name: 'Grid settings' });
    const dialog = grid.getByRole('dialog', { name: 'Grid settings' });
    await expect(grid.getByRole('row')).toHaveCount(6);
    await expect(grid.locator('input:not([name]):not([id]), select:not([name]):not([id])')).toHaveCount(0);
    await grid.getByRole('button', { name: 'Advanced search' }).click();
    const advanced = grid.getByRole('dialog', { name: 'Advanced search' });
    await expect(advanced.getByLabel('Minimum amount')).toBeVisible();
    await advanced.getByRole('button', { name: 'Cancel' }).click();
    await grid.getByRole('button', { name: 'Query details' }).click();
    await expect(grid.getByRole('dialog', { name: 'Query details' })).toContainText('Amount descending');
    await page.keyboard.press('Escape');
    await settings.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Columns' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Done' }).click();
    await expect(dialog).toBeHidden();
    await expect(settings).toBeFocused();
    await page.getByRole('tab', { name: 'Code' }).click();
    await expect(page.getByRole('tabpanel', { name: 'Code' })).toContainText('data-grid-selection-cell');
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
