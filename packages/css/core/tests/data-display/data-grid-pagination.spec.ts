import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const icon = (size: number) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="M4 12h16" /></svg>`;
const markup = `
  <section class="data-grid table-compact table-font-13" data-grid-id="orders">
    <table class="table"><tbody>
      <tr><td class="data-grid-selection-cell"><input class="checkbox" type="checkbox" aria-label="Select first order" /></td><td>Order 1</td></tr>
      <tr><td class="data-grid-selection-cell"><input class="checkbox" type="checkbox" aria-label="Select second order" /></td><td>Order 2</td></tr>
    </tbody></table>
    <div class="data-grid-pagination">
      <p class="data-grid-pagination-summary">125 orders · 1 selected</p>
      <nav class="pagination pagination-sm" aria-label="Orders pages">
        <button class="pagination-prev" type="button" aria-label="Previous page" aria-disabled="true" interestfor="previous-help">${icon(16)}</button>
        ${Array.from({ length: 7 }, (_, page) => `<button class="pagination-item" type="button">${page + 1}</button>`).join('')}
        <button class="pagination-next" type="button" aria-label="Next page">${icon(16)}</button>
        <label class="pagination-size-changer">${icon(14)}<select aria-label="Rows per page"><option>20</option></select>${icon(12)}</label>
        <label class="pagination-jumper">${icon(14)}<input type="number" aria-label="Go to page" value="2" /></label>
        <button class="pagination-item" type="button" aria-label="Refresh orders">${icon(14)}</button>
      </nav>
      <span class="tooltip tooltip-rich" id="previous-help" popover><span class="tooltip-rich-title">Previous page</span><span class="tooltip-rich-description">Already at the first page.</span></span>
    </div>
  </section>
  <nav class="pagination" aria-label="Other pages"><button class="pagination-item">1</button></nav>`;

for (const entry of ['components/data-grid.css', 'index.css']) {
  test(`${entry} keeps both quick-search wrapper structures level with icon controls`, async ({ page }) => {
    const css = readFileSync(new URL(`../../dist/${entry}`, import.meta.url), 'utf8');
    const search = `<form class="data-grid-search" role="search">
      <span class="input-affix-wrapper">
        <span class="input-prefix"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" /></svg></span>
        <input class="input input-sm" type="search" aria-label="Search orders" />
      </span>
    </form>
    <button class="btn btn-sm btn-square data-grid-advanced-search-trigger" aria-label="Advanced search"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><path d="M2 12h20" /></svg></button>`;
    const grids = ['combined', 'nested'].map((structure) => `<section class="data-grid" data-grid-id="${structure}">
      <div class="data-grid-toolbar"><div class="data-grid-toolbar-query">
        <button class="btn btn-sm btn-square btn-ghost" aria-label="Query details">i</button>
        ${structure === 'combined'
          ? `<div class="popover-wrapper data-grid-search-box">${search}</div>`
          : `<div class="popover-wrapper"><div class="data-grid-search-box">${search}</div></div>`}
      </div><div class="data-grid-toolbar-settings">
        <div class="data-grid-toolbar-actions" role="group" aria-label="Order actions">
          <button class="btn btn-xs btn-square btn-ghost data-grid-actions-overflow-trigger" aria-label="More actions" popovertarget="${structure}-actions" hidden>⋯</button>
          <div class="popover popover-top popover-end data-grid-actions-overflow-menu" id="${structure}-actions" role="dialog" popover="auto">
            <button class="data-grid-actions-menu-item" data-menu-action="edit" hidden><span><span class="data-grid-actions-menu-label">Edit orders</span><span class="data-grid-actions-menu-description">Update selected orders.</span></span></button>
            <button class="data-grid-actions-menu-item data-grid-actions-menu-item-danger" data-menu-action="delete" hidden><span><span class="data-grid-actions-menu-label">Delete orders</span><span class="data-grid-actions-menu-description">Remove selected orders.</span></span></button>
          </div>
          <button class="btn btn-xs btn-square btn-ghost" aria-label="Edit orders" data-toolbar-action="edit">✎</button>
          <button class="btn btn-xs btn-square btn-ghost btn-error" aria-label="Delete orders" data-toolbar-action="delete">×</button>
          <button class="btn btn-xs btn-square btn-primary" aria-label="Add order">+</button>
        </div>
        <span class="data-grid-toolbar-separator" aria-hidden="true"></span>
        <button class="btn btn-square btn-ghost data-grid-settings-trigger" aria-label="Grid settings"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" /></svg></button>
      </div></div>
    </section>`).join('');
    await page.setContent(`<style>${css} :root { --color-primary: rgb(10, 20, 30); }</style>${grids}<input class="input input-sm" aria-label="Ordinary input" />`);
    for (const structure of ['combined', 'nested']) {
      const grid = page.locator(`[data-grid-id="${structure}"]`);
      const heights = await grid.evaluate((element) => {
        const rect = element.querySelector('.data-grid-search-box')!.getBoundingClientRect();
        const info = element.querySelector('[aria-label="Query details"]')!.getBoundingClientRect();
        const settings = element.querySelector('[aria-label="Grid settings"]')!.getBoundingClientRect();
        const glyph = element.querySelector('.input-prefix svg')!.getBoundingClientRect();
        const gear = element.querySelector('[aria-label="Grid settings"] svg')!.getBoundingClientRect();
        return { search: rect.height, width: rect.width, info: info.height, settings: settings.height, gear: gear.height, centered: Math.abs(glyph.top + glyph.height / 2 - rect.top - rect.height / 2), infoBeforeSearch: info.right < rect.left, level: Math.abs(info.top - rect.top) };
      });
      expect(heights.search).toBe(32);
      expect(heights.search).toBe(heights.info);
      expect(heights.settings).toBe(16);
      expect(heights.gear).toBe(12);
      expect(heights.width).toBe(320);
      expect(heights.infoBeforeSearch).toBe(true);
      expect(heights.level).toBeLessThanOrEqual(1);
      expect(heights.centered).toBeLessThanOrEqual(1);
      const actionOrder = await grid.getByRole('group', { name: 'Order actions' }).getByRole('button').evaluateAll((buttons) => buttons.map(button => button.getAttribute('aria-label')));
      expect(actionOrder).toEqual(['Edit orders', 'Delete orders', 'Add order']);
      await expect(grid.locator('.data-grid-actions-overflow-trigger')).toHaveCSS('display', 'none');
      await expect(grid.locator('[data-menu-action="edit"]')).toHaveCSS('display', 'none');
      await expect(grid.getByRole('button', { name: 'Add order' })).toHaveCSS('background-color', 'rgb(10, 20, 30)');
      await expect(grid.getByRole('button', { name: 'Delete orders' })).toHaveClass(/btn-error/);
      for (const action of await grid.getByRole('group', { name: 'Order actions' }).getByRole('button').all()) {
        const box = await action.boundingBox();
        expect(box!.width).toBe(24);
        expect(box!.height).toBe(24);
      }
      const gearTarget = await grid.getByRole('button', { name: 'Grid settings' }).evaluate((element) => {
        const box = element.getBoundingClientRect();
        return { border: getComputedStyle(element).borderWidth, expandedHit: document.elementFromPoint(box.left - 3, box.top + box.height / 2) === element };
      });
      expect(gearTarget.border).toBe('0px');
      expect(gearTarget.expandedHit).toBe(true);
      const input = grid.getByRole('searchbox');
      await input.fill('Lin');
      await expect(input).toHaveValue('Lin');
      await expect(grid.locator('.data-grid-search-box')).toHaveCSS('border-color', 'rgb(10, 20, 30)');
    }
    const ordinary = await page.getByRole('textbox', { name: 'Ordinary input' }).boundingBox();
    expect(ordinary!.height).toBeGreaterThan(32);
    for (const width of [375, 320]) {
      await page.setViewportSize({ width, height: 800 });
      for (const structure of ['combined', 'nested']) {
        const grid = page.locator(`[data-grid-id="${structure}"]`);
        await grid.evaluate((element) => {
          for (const action of ['edit', 'delete']) {
            element.querySelector<HTMLElement>(`[data-toolbar-action="${action}"]`)!.hidden = true;
            element.querySelector<HTMLElement>(`[data-menu-action="${action}"]`)!.hidden = false;
          }
          element.querySelector<HTMLElement>('.data-grid-actions-overflow-trigger')!.hidden = false;
        });
        await expect(grid.locator('[data-toolbar-action="edit"]')).toHaveCSS('display', 'none');
        const overflow = await grid.getByRole('button', { name: 'More actions' }).boundingBox();
        expect(overflow!.width).toBe(16);
        expect(overflow!.height).toBe(24);
        const narrow = await grid.evaluate((element) => {
          const search = element.querySelector('.data-grid-search-box')!.getBoundingClientRect();
          const info = element.querySelector('[aria-label="Query details"]')!.getBoundingClientRect();
          const settings = element.querySelector('[aria-label="Grid settings"]')!.getBoundingClientRect();
          const input = element.querySelector('input[type="search"]')!;
          const inputStyle = getComputedStyle(input);
          const textWidth = input.getBoundingClientRect().width - parseFloat(inputStyle.paddingLeft) - parseFloat(inputStyle.paddingRight);
          return { width: search.width, textWidth, height: search.height, level: Math.abs(info.top - search.top), actionsAboveSearch: settings.bottom < search.top, infoBeforeSearch: info.right < search.left, pageOverflow: document.documentElement.scrollWidth > window.innerWidth };
        });
        expect(narrow.width).toBeLessThan(320);
        expect(narrow.width).toBeGreaterThan(192);
        expect(narrow.textWidth).toBeGreaterThan(80);
        expect(narrow.height).toBe(32);
        expect(narrow.level).toBeLessThanOrEqual(1);
        expect(narrow.actionsAboveSearch).toBe(width === 320);
        expect(narrow.infoBeforeSearch).toBe(true);
        expect(narrow.pageOverflow).toBe(false);
      }
    }
  });

  test(`${entry} aligns the summary and pager at opposite ends and keeps narrow controls reachable`, async ({ page }) => {
    const css = readFileSync(new URL(`../../dist/${entry}`, import.meta.url), 'utf8');
    await page.setContent(`<style>${css} body { margin: 0; }</style>${markup}`);

    const footer = page.locator('.data-grid-pagination');
    const pager = page.getByRole('navigation', { name: 'Orders pages' });
    const previous = page.getByRole('button', { name: 'Previous page' });
    const refresh = page.getByRole('button', { name: 'Refresh orders' });
    const footerBox = await footer.boundingBox();
    expect(footerBox!.height).toBeCloseTo(29, 1);
    const position = await footer.evaluate((element) => {
      const nav = element.querySelector('nav')!;
      const summary = element.querySelector('.data-grid-pagination-summary')!.getBoundingClientRect();
      const rect = element.getBoundingClientRect();
      return {
        footerStart: rect.left + parseFloat(getComputedStyle(element).paddingLeft),
        footerEnd: rect.right - parseFloat(getComputedStyle(element).paddingRight),
        summaryStart: summary.left,
        summaryEnd: summary.right,
        pagerStart: nav.getBoundingClientRect().left,
        pagerEnd: nav.getBoundingClientRect().right,
        clipped: nav.scrollWidth > nav.clientWidth,
      };
    });
    expect(Math.abs(position.footerEnd - position.pagerEnd)).toBeLessThanOrEqual(1);
    expect(Math.abs(position.footerStart - position.summaryStart)).toBeLessThanOrEqual(1);
    expect(position.summaryEnd).toBeLessThan(position.pagerStart);
    expect(position.clipped).toBe(false);
    await expect(footer.locator('.data-grid-pagination-summary')).toHaveText('125 orders · 1 selected');
    await expect(pager.locator(':scope > :last-child')).toHaveAttribute('aria-label', 'Refresh orders');
    await expect(page.getByRole('navigation', { name: 'Other pages' })).toHaveCSS('overflow-x', 'visible');
    await expect(page.getByRole('navigation', { name: 'Other pages' }).getByRole('button')).toHaveCSS('font-size', '14px');
    await expect(previous).toHaveCSS('opacity', '0.5');
    await expect(previous).toHaveCSS('cursor', 'not-allowed');
    await expect(previous).toHaveCSS('pointer-events', 'auto');
    await expect(footer.locator('.tooltip-rich-title')).toHaveCSS('display', 'block');
    await expect(footer.locator('.tooltip-rich-title')).toHaveCSS('font-size', '13px');
    await expect(footer.locator('.tooltip-rich-description')).toHaveCSS('font-size', '12px');
    const jump = await pager.getByRole('spinbutton').boundingBox();
    expect(jump!.width).toBeCloseTo(68 * 0.8, 1);
    for (const [selector, original] of [['.pagination-prev > svg', 16], ['.pagination-item > svg', 14], ['.pagination-size-changer > svg:last-child', 12]] as const) {
      const glyph = await pager.locator(selector).boundingBox();
      expect(glyph!.width).toBeCloseTo(original * 0.8, 1);
      expect(glyph!.height).toBeCloseTo(original * 0.8, 1);
    }
    for (const [density, expectedHeight, controlSize] of [['', 43.2, 24], ['table-comfortable', 65, 32], ['table-compact', 29, 24]] as const) {
      await page.locator('[data-grid-id="orders"]').evaluate(async (element, nextDensity) => {
        element.classList.remove('table-compact', 'table-comfortable');
        if (nextDensity) element.classList.add(nextDensity);
        await Promise.all(element.getAnimations({ subtree: true }).map(animation => animation.finished));
      }, density);
      const box = await footer.boundingBox();
      const expectedControl = controlSize * 0.8;
      const expectedWhitespace = (expectedHeight - expectedControl - 1) / 2;
      expect(box!.height).toBeCloseTo(expectedHeight, 1);
      for (const control of [previous, pager.locator('.pagination-item').first(), pager.getByRole('combobox'), pager.getByRole('spinbutton'), refresh]) {
        const controlBox = await control.boundingBox();
        expect(controlBox!.height).toBeCloseTo(expectedControl, 1);
        const whitespace = (box!.height - controlBox!.height - 1) / 2;
        expect(whitespace).toBeCloseTo(expectedWhitespace, 1);
        const topSpace = controlBox!.y - box!.y - 1;
        const bottomSpace = box!.y + box!.height - controlBox!.y - controlBox!.height;
        expect(Math.abs(topSpace - bottomSpace)).toBeLessThanOrEqual(1);
      }
      const summaryBox = await footer.locator('.data-grid-pagination-summary').boundingBox();
      const contentCenter = box!.y + 1 + (box!.height - 1) / 2;
      expect(Math.abs(summaryBox!.y + summaryBox!.height / 2 - contentCenter)).toBeLessThanOrEqual(1);
      for (const text of [footer.locator('.data-grid-pagination-summary'), pager.locator('.pagination-item').first(), pager.getByRole('combobox'), pager.getByRole('spinbutton')]) {
        const fontSize = await text.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
        expect(fontSize).toBeCloseTo(13 * 0.8 * 0.8, 1);
      }
    }

    await page.setViewportSize({ width: 320, height: 800 });
    const narrow = await pager.evaluate((element) => ({
      clipped: element.scrollWidth > element.clientWidth,
      firstVisible: element.firstElementChild!.getBoundingClientRect().left >= element.getBoundingClientRect().left,
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
    }));
    expect(narrow.clipped).toBe(true);
    expect(narrow.firstVisible).toBe(true);
    expect(narrow.pageOverflow).toBe(false);
    const summary = await footer.locator('.data-grid-pagination-summary').boundingBox();
    const navigation = await pager.boundingBox();
    const narrowFooter = await footer.boundingBox();
    expect(narrowFooter!.height).toBe(footerBox!.height);
    expect(Math.abs(summary!.y + summary!.height / 2 - navigation!.y - navigation!.height / 2)).toBeLessThanOrEqual(1);
    await previous.click();
    await pager.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
    const refreshVisible = await refresh.evaluate((element) => {
      const button = element.getBoundingClientRect();
      const nav = element.parentElement!.getBoundingClientRect();
      return button.left >= nav.left && button.right <= nav.right + 1;
    });
    expect(refreshVisible).toBe(true);
    await refresh.click();
  });
}
