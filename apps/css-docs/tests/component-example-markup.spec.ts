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

  for (const mode of ['date', 'time']) {
    test(`${mode} picker renders the static panel and range error on phones`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 844 });
      await page.goto(`/duskmoonui/docs/en/components/${mode}-picker/`);

      const panel = page.locator('.dm-datetime-body');
      await expect(panel).toBeVisible();
      await expect(panel.locator('.datetime-picker-calendar')).toHaveCount(mode === 'date' ? 1 : 0);
      await expect(panel.locator('.datetime-picker-time-panel')).toHaveCount(mode === 'time' ? 1 : 0);

      const controls = await page.locator('.dm-datetime-picker :is(input, select)').evaluateAll(
        (elements: (HTMLInputElement | HTMLSelectElement)[]) => elements.map((element) => ({
          id: element.id,
          labelled: Boolean(element.getAttribute('aria-label') || element.labels?.length),
        })),
      );
      expect(controls).toHaveLength(mode === 'date' ? 3 : 6);
      expect(controls.every(({ id, labelled }) => id && labelled)).toBe(true);
      expect(new Set(controls.map(({ id }) => id)).size).toBe(controls.length);

      const fields = page.locator('.dm-datetime-picker[data-range] .dm-datetime-fields');
      await expect(fields).toHaveCSS('border-top-width', '1px');
      await expect(fields).toHaveAttribute('data-invalid', '');
      const outline = (await fields.boundingBox())!;
      for (const control of await fields.locator('input, .dm-datetime-actions').all()) {
        const bounds = (await control.boundingBox())!;
        expect(bounds.x).toBeGreaterThanOrEqual(outline.x);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(outline.x + outline.width);
      }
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
