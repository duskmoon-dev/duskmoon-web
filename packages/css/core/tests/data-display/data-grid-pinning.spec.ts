import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const cells = (header: boolean) => {
  const tag = header ? 'th' : 'td';
  return `<${tag} class="table-pin-left">Select</${tag}>
    <${tag} class="table-pin-left" data-pin-edge style="--dm-table-pin-offset:40px">Order</${tag}>
    <${tag}>Customer</${tag}><${tag}>Amount</${tag}>
    <${tag} class="table-pin-right" data-pin-edge style="--dm-table-pin-offset:80px">Payment</${tag}>
    <${tag} class="table-pin-right data-grid-actions-cell">Actions</${tag}>`;
};

const markup = `<section class="data-grid" data-grid-id="pinned-orders" data-pinned-actions style="width:500px">
  <div class="data-grid-viewport" style="max-height:180px">
    <table class="table table-fixed table-sticky table-zebra table-hover" style="width:1000px">
      <colgroup>${[40, 120, 500, 160, 100, 80].map(width => `<col style="width:${width}px" />`).join('')}</colgroup>
      <thead><tr>${cells(true)}</tr></thead>
      <tbody>${Array.from({ length: 8 }, (_, row) => `<tr data-row-id="${row}"${row === 1 ? ' class="selected"' : ''}>${cells(false)}</tr>`).join('')}</tbody>
    </table>
  </div>
</section>`;

test('left and right pin shadows use the theme color for the active color scheme', async ({ page }) => {
  const css = readFileSync(new URL('../../dist/components/data-grid.css', import.meta.url), 'utf8');
  await page.setContent(`<style>${css}</style>${markup}`);
  const viewport = page.locator('.data-grid-viewport');
  await viewport.evaluate(element => { element.scrollLeft = 100; });
  const edges = page.locator('thead [data-pin-edge]');
  await expect.poll(() => edges.evaluateAll(cells =>
    cells.map(cell => Number(getComputedStyle(cell, '::before').opacity)),
  )).toEqual([1, 1]);

  const gradients = (scheme: 'light' | 'dark', shadow: string, onSurface: string) =>
    edges.evaluateAll((cells, colors) => {
      const grid = cells[0].closest<HTMLElement>('.data-grid')!;
      grid.style.colorScheme = colors.scheme;
      grid.style.setProperty('--color-shadow', colors.shadow);
      grid.style.setProperty('--color-on-surface', colors.onSurface);
      return cells.map(cell => getComputedStyle(cell, '::before').backgroundImage);
    }, { scheme, shadow, onSurface });

  const light = await gradients('light', 'black', 'white');
  const dark = await gradients('dark', 'black', 'white');
  expect(await gradients('light', 'black', 'teal')).toEqual(light);
  expect(await gradients('dark', 'teal', 'white')).toEqual(dark);
  const tintedLight = await gradients('light', 'teal', 'white');
  const tintedDark = await gradients('dark', 'black', 'teal');
  for (let side = 0; side < light.length; side++) {
    expect(light[side]).not.toEqual(dark[side]);
    expect(tintedLight[side]).not.toEqual(light[side]);
    expect(tintedDark[side]).not.toEqual(dark[side]);
  }
});

for (const entry of ['components/data-grid.css', 'index.css']) {
  for (const fallback of [false, true]) {
    test(`${entry} pins groups and shows only obscured inner edges with ${fallback ? 'viewport flags' : 'native scroll state'}`, async ({ page }) => {
      const css = readFileSync(new URL(`../../dist/${entry}`, import.meta.url), 'utf8');
      await page.setContent(`<style>${css}
        :root {
          --color-surface:rgb(250,250,250);
          --color-surface-container:rgb(225,225,225);
          --color-surface-container-low:rgb(240,240,240);
          --color-on-surface:rgb(20,20,20);
          --color-shadow:rgb(0,0,0);
          --color-primary-container:rgb(180,200,240);
          --color-on-primary-container:rgb(10,30,70);
          --color-outline-variant:rgb(190,190,190);
          --dm-table-hover:rgb(210,210,210);
        }
      </style>${markup}`);
      const viewport = page.locator('.data-grid-viewport');
      if (fallback) {
        await page.locator('[data-pin-edge]').evaluateAll(elements => {
          for (const element of elements) (element as HTMLElement).style.containerType = 'normal';
        });
      } else {
        expect(await page.evaluate(() => CSS.supports('container-type', 'scroll-state'))).toBe(true);
      }

      const left = page.locator('thead .table-pin-left[data-pin-edge]');
      const right = page.locator('thead .table-pin-right[data-pin-edge]');
      const leftBox = await left.boundingBox();
      const rightBox = await right.boundingBox();
      await expect(left).toHaveCSS('left', '40px');
      await expect(right).toHaveCSS('right', '80px');
      await expect(left).toHaveCSS('background-color', 'rgb(225, 225, 225)');
      await expect(page.locator('tbody tr').nth(1).locator('.table-pin-left').first()).toHaveCSS('background-color', 'rgb(180, 200, 240)');
      await expect(page.locator('tbody tr').nth(3).locator('.table-pin-left').first()).toHaveCSS('background-color', 'rgb(240, 240, 240)');
      const headerLayer = await left.evaluate(element => Number(getComputedStyle(element).zIndex));
      const bodyLayer = await page.locator('tbody .table-pin-left').first().evaluate(element => Number(getComputedStyle(element).zIndex));
      expect(headerLayer).toBeGreaterThan(bodyLayer);

      for (const [position, expected] of [[0, [0, 1]], [100, [1, 1]], [10000, [1, 0]]] as const) {
        await viewport.evaluate((element, state) => {
          element.scrollLeft = state.position;
          if (state.fallback) {
            element.toggleAttribute('data-overflow-left', element.scrollLeft > 0);
            element.toggleAttribute('data-overflow-right', element.scrollLeft < element.scrollWidth - element.clientWidth - 1);
          }
        }, { position, fallback });
        await expect.poll(async () => [
          await left.evaluate(element => Number(getComputedStyle(element, '::before').opacity)),
          await right.evaluate(element => Number(getComputedStyle(element, '::before').opacity)),
        ]).toEqual([...expected]);
        expect((await left.boundingBox())!.x).toBeCloseTo(leftBox!.x, 1);
        expect((await right.boundingBox())!.x).toBeCloseTo(rightBox!.x, 1);
        const boundary = await left.evaluate(element => {
          const style = getComputedStyle(element, '::before');
          return { width: style.width, pointerEvents: style.pointerEvents };
        });
        expect(boundary).toEqual({ width: '8px', pointerEvents: 'none' });
        const internalShadow = await page.locator('thead .table-pin-left:not([data-pin-edge])').evaluate(element => getComputedStyle(element, '::before').content);
        expect(internalShadow).toBe('none');
      }
      for (const pinned of [true, false]) {
        await page.locator('table').evaluate((table, pin) => {
          for (const row of table.querySelectorAll('tr')) {
            const amount = row.children[3] as HTMLElement;
            amount.classList.toggle('table-pin-left', pin);
            amount.toggleAttribute('data-pin-edge', pin);
            if (pin) amount.style.setProperty('--dm-table-pin-offset', '160px');
            else amount.style.removeProperty('--dm-table-pin-offset');
            row.children[1].toggleAttribute('data-pin-edge', !pin);
          }
        }, pinned);
        await expect(page.locator('thead th').nth(3)).toHaveCSS('background-color', 'rgb(225, 225, 225)');
        await expect(page.locator('tbody tr').nth(1).locator('td').nth(3)).toHaveCSS('background-color', 'rgb(180, 200, 240)');
        await expect(page.locator('tbody tr').nth(3).locator('td').nth(3)).toHaveCSS('background-color', 'rgb(240, 240, 240)');
      }
      await page.locator('tbody tr').nth(2).locator('.table-pin-left').first().hover();
      await expect(page.locator('tbody tr').nth(2).locator('.table-pin-right').first()).toHaveCSS('background-color', 'rgb(210, 210, 210)');
      await page.locator('tbody tr').nth(1).locator('.table-pin-left').first().hover();
      await expect(page.locator('tbody tr').nth(1).locator('.table-pin-right').first()).toHaveCSS('background-color', 'rgb(180, 200, 240)');
    });
  }
}
