import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createConnection } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Window } from 'happy-dom';
import { chromium, firefox } from 'playwright';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const temp = await mkdtemp(join(tmpdir(), 'duskmoon-grid-elements-'));
const tableStyles = await readFile(
  join(repo, 'packages/css/core/dist/components/table.css'),
  'utf8',
);
const lateFont = await readFile(
  join(repo, 'node_modules/katex/dist/fonts/KaTeX_Main-Regular.woff2'),
);
const fixture = JSON.parse(await readFile(join(repo, 'specs/data-grid/v1/fixture.json'), 'utf8'));
const packages = [
  'packages/engines/data-grid-core',
  'packages/elements/base',
  'packages/elements/components/pro-data-grid',
  'packages/elements/elements',
];

try {
  for (const directory of packages) {
    const [{ name, filename }] = JSON.parse(
      execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', temp], {
        cwd: join(repo, directory),
        encoding: 'utf8',
      }),
    );
    const destination = join(temp, 'node_modules', name);
    await mkdir(destination, { recursive: true });
    execFileSync('tar', ['-xzf', join(temp, filename), '--strip-components=1', '-C', destination]);
  }
  checkCommonJs();
  // The package runtime closure is resolved from the locked third-party packages.
  for (const name of ['table-core', 'virtual-core']) {
    const destination = join(temp, 'node_modules/@tanstack', name);
    await mkdir(destination, { recursive: true });
    await cp(join(repo, 'node_modules/@tanstack', name), destination, {
      recursive: true,
      dereference: true,
    });
  }
  const source = join(temp, 'fixture.mts');
  await writeFile(source, await readFile(new URL('./fixture.ts', import.meta.url)));
  execFileSync(
    process.execPath,
    [
      join(repo, 'node_modules/typescript/bin/tsc'),
      '--strict',
      '--noEmit',
      '--target',
      'ES2022',
      '--module',
      'NodeNext',
      '--lib',
      'ES2022,DOM,DOM.Iterable',
      source,
    ],
    { cwd: temp, stdio: 'inherit' },
  );
  const bundle = join(temp, 'fixture.js');
  execFileSync('bun', ['build', source, '--outfile', bundle, '--minify'], {
    cwd: temp,
    stdio: 'inherit',
  });
  const script = await readFile(bundle, 'utf8');

  for (const [name, browserType, executablePath] of [
    ['chromium', chromium, process.env.CHROME_BIN],
    ['firefox', firefox, process.env.FIREFOX_BIN],
  ]) {
    const viewport = { width: 760, height: 800 };
    const profile = name === 'firefox' ? join(temp, 'firefox-profile') : undefined;
    const browser = profile ? undefined : await browserType.launch({ executablePath });
    const context = browser
      ? await browser.newContext({ viewport })
      : await browserType.launchPersistentContext(profile, {
          executablePath,
          viewport,
          args: ['--marionette', '--remote-allow-system-access'],
          env: {
            ...process.env,
            MOZ_MARIONETTE: '1',
            MOZ_MARIONETTE_PREF_STATE_ACROSS_RESTARTS: '{"port":0}',
          },
        });
    try {
      const page = context.pages()[0] ?? (await context.newPage());
      const exceptions = [];
      page.on('pageerror', (error) => exceptions.push(error.message));
      await page.route('http://elements-grid.test/**', (route) =>
        route.request().url().endsWith('/fixture.js')
          ? route.fulfill({ contentType: 'text/javascript', body: script })
          : route.fulfill({
              contentType: 'text/html',
              body: '<!doctype html><meta charset="utf-8"><el-dm-pro-data-grid></el-dm-pro-data-grid><script type="module" src="/fixture.js"></script>',
            }),
      );
      await page.goto('http://elements-grid.test/');
      await page.waitForFunction(() => window.grid !== undefined);

      await checkFixture(page);
      await checkInteraction(page);
      await checkRowActions(page);
      await checkFlexibleColumns(page);
      await checkControlled(page);
      await checkTokens(page);
      await checkServer(page);
      await checkLegacy(page);
      await checkModeSwitch(page);
      for (const count of [10_000, 100_000]) await checkVirtual(page, name, count);
      await checkFontAndZoom(page, name, profile);
      assert.deepEqual(exceptions, []);
      console.log(
        `${name} ${(browser ?? context.browser())?.version() ?? ''}: fixture, interactions, server and virtualization passed`,
      );
    } finally {
      if (browser) await browser.close();
      else await context.close();
    }
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}

function checkCommonJs() {
  const window = new Window();
  for (const name of ['HTMLElement', 'CSSStyleSheet', 'customElements', 'document']) {
    globalThis[name] = window[name];
  }
  const require = createRequire(join(temp, 'consumer.cjs'));
  require('@duskmoon-dev/elements/el-pro-data-grid/register');
  require('@duskmoon-dev/el-pro-data-grid/register');
  const leaf = require('@duskmoon-dev/el-pro-data-grid');
  const aggregate = require('@duskmoon-dev/elements/el-pro-data-grid');
  assert.equal(aggregate, leaf);
  assert.equal(
    Object.getPrototypeOf(leaf.ElDmProDataGrid.prototype),
    require('@duskmoon-dev/el-base').BaseElement.prototype,
  );
  for (const [tag, name] of [
    ['el-dm-pro-data-grid', 'ElDmProDataGrid'],
    ['el-dm-grid-column', 'ElDmGridColumn'],
    ['el-dm-grid-column-group', 'ElDmGridColumnGroup'],
    ['el-dm-grid-search', 'ElDmGridSearch'],
    ['el-dm-grid-filter', 'ElDmGridFilter'],
    ['el-dm-grid-filter-chips', 'ElDmGridFilterChips'],
    ['el-dm-grid-column-settings', 'ElDmGridColumnSettings'],
  ]) {
    assert.equal(window.customElements.get(tag), leaf[name]);
  }
  const rows = [
    { id: 'b', amount: 10 },
    { id: 'a', amount: 2 },
  ];
  const sorted = new leaf.SortEngine().sort(
    rows,
    [{ field: 'amount', direction: 'asc' }],
    [{ field: 'amount', header: 'Amount', type: 'number' }],
  );
  assert.deepEqual(
    sorted.map(({ id }) => id),
    ['a', 'b'],
  );
  console.log('Packed Node CommonJS leaf and aggregate grid entries share all seven constructors');
}

function renderedIds(page) {
  return page
    .locator('tr[data-row-id]')
    .evaluateAll((rows) => rows.map((row) => row.dataset.rowId));
}

async function checkFixture(page) {
  await page.evaluate(({ columns, initial, rows }) => {
    window.mount({ id: 'fixture', columns, defaultState: initial }, rows);
  }, fixture);
  for (const step of fixture.steps) {
    if (step.action) await page.evaluate((action) => window.action(action), step.action);
    assert.deepEqual(await renderedIds(page), step.rows);
    assert.equal(await page.evaluate(() => window.grid.gridState.query.pageIndex), step.pageIndex);
    assert.equal(
      await page.locator('table').getAttribute('aria-rowcount'),
      String(step.rowCount + 1),
    );
  }
}

async function checkInteraction(page) {
  await page.evaluate(({ columns, rows }) => {
    window.events = [];
    window.grid.addEventListener('grid-change', ({ detail }) => window.events.push(detail));
    window.mount({ id: 'controls', columns, selectable: true, searchMode: 'immediate' }, rows);
  }, fixture);
  const search = page.getByRole('searchbox', { name: 'Search records' });
  await search.evaluate((input) => {
    input.dispatchEvent(
      new CompositionEvent('compositionstart', { bubbles: true, composed: true }),
    );
    input.value = '中';
    input.dispatchEvent(
      new InputEvent('input', { bubbles: true, composed: true, isComposing: true }),
    );
  });
  assert.equal(await page.evaluate(() => window.grid.gridState.query.keyword), '');
  await search.evaluate((input) =>
    input.dispatchEvent(
      new CompositionEvent('compositionend', { data: '中', bubbles: true, composed: true }),
    ),
  );
  assert.deepEqual(await renderedIds(page), ['s1', 's3']);
  assert.equal(
    await page.evaluate(() => window.events.filter(({ type }) => type === 'query').length),
    1,
  );
  await page.getByRole('button', { name: 'Clear search', exact: true }).click();

  const advanced = page.getByRole('dialog', { name: 'Advanced search' });
  const advancedTrigger = page.getByRole('button', { name: 'Advanced search' });
  const searchBounds = await search.boundingBox();
  const triggerBounds = await advancedTrigger.boundingBox();
  assert(triggerBounds.width <= 35 && triggerBounds.x >= searchBounds.x);
  assert(triggerBounds.x + triggerBounds.width <= searchBounds.x + searchBounds.width + 1);
  await advancedTrigger.click();
  const advancedBounds = await advanced.boundingBox();
  assert.equal(await advanced.getAttribute('aria-modal'), null);
  assert(Math.abs(advancedBounds.x - searchBounds.x) <= 2);
  assert(advancedBounds.y >= searchBounds.y + searchBounds.height);
  assert(advancedBounds.y + advancedBounds.height <= 800);
  await advanced.getByRole('searchbox', { name: 'Keywords' }).fill('café');
  await advanced.getByRole('spinbutton', { name: 'Amount from' }).fill('1');
  await advanced.getByRole('spinbutton', { name: 'Amount to' }).fill('0');
  await advanced.getByRole('combobox', { name: 'Enabled value' }).selectOption('false');
  const queryCount = () =>
    page.evaluate(() => window.events.filter(({ type }) => type === 'query').length);
  const beforeSearch = await queryCount();
  await advanced.getByRole('button', { name: 'Add Amount condition' }).click();
  const extraAmount = advanced.getByRole('combobox', { name: 'Amount condition 2', exact: true });
  assert(await extraAmount.getByRole('option', { name: 'Between', exact: true }).isDisabled());
  await extraAmount.selectOption('isNotNull');
  await advanced.getByRole('button', { name: 'Search', exact: true }).click();
  assert.match(await advanced.getByRole('alert').textContent(), /Invalid range/);
  assert.equal(await queryCount(), beforeSearch);
  await advanced.getByRole('spinbutton', { name: 'Amount from' }).fill('0');
  await advanced.getByRole('button', { name: 'Search', exact: true }).click();
  assert.deepEqual(await renderedIds(page), ['s4']);
  assert.equal(await queryCount(), beforeSearch + 1);
  assert.deepEqual(await page.evaluate(() => window.grid.gridState.query.filters), [
    { columnId: 'amount', operator: 'range', value: [0, 0] },
    { columnId: 'amount', operator: 'isNotNull' },
    { columnId: 'enabled', operator: 'eq', value: false },
  ]);
  await advancedTrigger.click();
  assert.equal(await extraAmount.inputValue(), 'isNotNull');
  await advanced.getByRole('button', { name: 'Search', exact: true }).click();
  assert.equal(await queryCount(), beforeSearch + 1);
  await advancedTrigger.click();
  await advanced.getByRole('searchbox', { name: 'Keywords' }).fill('');
  await advanced.getByRole('combobox', { name: 'Amount condition', exact: true }).selectOption('');
  await extraAmount.selectOption('');
  await advanced.getByRole('button', { name: 'Search', exact: true }).click();
  assert.deepEqual(await renderedIds(page), ['s1', 's2', 's4', 's5']);
  await advancedTrigger.click();
  await advanced.getByRole('combobox', { name: 'Enabled value' }).selectOption('true');
  await advanced.getByRole('button', { name: 'Cancel' }).click();
  assert.equal(await queryCount(), beforeSearch + 2);
  assert(await advancedTrigger.evaluate((button) => button.getRootNode().activeElement === button));
  await advancedTrigger.click();
  await advanced.getByRole('searchbox', { name: 'Keywords' }).press('Escape');
  await advanced.waitFor({ state: 'hidden' });
  await advancedTrigger.click();
  await page.mouse.click(745, 785);
  await advanced.waitFor({ state: 'hidden' });
  assert.equal(await queryCount(), beforeSearch + 2);

  await page.getByRole('button', { name: 'Sort Amount' }).click();
  assert.deepEqual(await renderedIds(page), ['s4', 's2', 's1', 's5']);
  const settingsTrigger = page.getByRole('button', { name: 'Grid settings' });
  const settings = page.getByRole('dialog', { name: 'Grid settings' });
  const beforeSettings = await queryCount();
  await settingsTrigger.click();
  assert(
    await settings
      .getByRole('searchbox', { name: 'Find columns' })
      .evaluate((input) => input.getRootNode().activeElement === input),
  );
  await settings.getByRole('checkbox', { name: 'Multi-column sorting' }).check();
  await settings.getByRole('button', { name: 'Done' }).click();
  assert(await settingsTrigger.evaluate((button) => button.getRootNode().activeElement === button));
  assert.equal(await queryCount(), beforeSettings);
  await page.getByRole('button', { name: 'Sort Date' }).click();
  assert.equal(await page.locator('[aria-sort]').count(), 1);
  await page.getByRole('checkbox', { name: 'Select current page' }).check();
  assert.deepEqual(await page.evaluate(() => window.grid.gridState.selection.rowIds), [
    's4',
    's2',
    's1',
    's5',
  ]);

  const detailsTrigger = page.getByRole('button', { name: 'Query details' });
  const details = page.getByRole('dialog', { name: 'Query details' });
  const viewport = page.locator('.data-viewport');
  const layout = await viewport.boundingBox();
  await detailsTrigger.hover();
  await details.getByRole('button', { name: /Remove Sort 1: Amount/ }).waitFor();
  assert.deepEqual(await viewport.boundingBox(), layout);
  await detailsTrigger.click();
  await details.press('Escape');
  await details.waitFor({ state: 'hidden' });

  await settingsTrigger.click();
  await settings.getByRole('checkbox', { name: 'Amount', exact: true }).uncheck();
  assert.equal(await page.locator('th[data-column-id=amount]').count(), 0);
  await settings.getByRole('spinbutton', { name: 'Date width' }).fill('203');
  await settings.getByRole('spinbutton', { name: 'Date width' }).press('Tab');
  await settings.getByRole('combobox', { name: 'Pin Date' }).selectOption('right');
  await settings.getByRole('button', { name: 'Move Date up' }).press('Enter');
  const drag = await page.evaluate(() => {
    const settings = window.grid.shadowRoot.querySelector('[data-column-editor]');
    const before = window.events.length;
    const source = settings.querySelector('[data-column=enabled] [data-drag-handle]');
    const target = settings.querySelector('[data-column=notes]');
    const transfer = new DataTransfer();
    source.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: transfer }));
    target.dispatchEvent(new DragEvent('dragover', { bubbles: true, dataTransfer: transfer }));
    target.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: transfer }));
    return {
      last: window.grid.gridState.view.columns.at(-1).id,
      added: window.events.length - before,
    };
  });
  assert.deepEqual(drag, { last: 'enabled', added: 1 });
  const state = await page.evaluate(() => {
    const snapshot = window.grid.getViewSnapshot();
    window.action({ type: 'reset', scope: 'view' });
    window.grid.restoreViewSnapshot(JSON.stringify(snapshot));
    return window.grid.gridState.view.columns.find(({ id }) => id === 'date');
  });
  assert.equal(state.width, 203);
  assert.equal(state.pin, 'right');
  assert.equal(
    await settings.getByRole('checkbox', { name: 'Multi-column sorting' }).isChecked(),
    false,
  );
  assert.deepEqual(
    await page.evaluate(() => window.grid.gridState.query.sorting.map(({ columnId }) => columnId)),
    ['amount', 'date'],
  );
  await settings.getByRole('searchbox', { name: 'Find columns' }).press('Escape');
  await settings.waitFor({ state: 'hidden' });
  assert(await settingsTrigger.evaluate((button) => button.getRootNode().activeElement === button));

  await page.evaluate(() => {
    const standalone = document.createElement('el-dm-grid-column-settings');
    standalone.columns = window.grid.gridConfig.columns;
    standalone.view = window.grid.gridState.view;
    standalone.addEventListener('grid-control', ({ detail }) => {
      window.standaloneAction = detail;
    });
    document.body.append(standalone);
  });
  const standalone = page.locator('body > el-dm-grid-column-settings');
  await standalone.locator('summary').click();
  await standalone.getByRole('button', { name: 'Reset view' }).click();
  assert.deepEqual(await page.evaluate(() => window.standaloneAction), {
    type: 'reset',
    scope: 'view',
  });
  await standalone.getByRole('searchbox', { name: 'Find columns' }).press('Escape');
  assert.equal(await standalone.locator('details').getAttribute('open'), null);
  await standalone.evaluate((node) => node.remove());
}

async function checkRowActions(page) {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.evaluate(({ columns, rows }) => {
    const icon = document.createElement('span');
    icon.textContent = '✎';
    const rowActions = [
      { name: 'open', label: 'Open', description: 'View details for this row.' },
      { name: 'edit', label: 'Edit', description: 'Edit this record.', icon },
      { name: 'delete', label: 'Delete', description: 'Delete this record.' },
    ];
    window.events = [];
    const pinned = columns.map((column) =>
      column.id === 'date' ? { ...column, width: 108, pin: 'right' } : column,
    );
    window.mount(
      {
        id: 'row-actions',
        columns: pinned,
        selectable: true,
        rowActions,
        defaultState: { query: { pageSize: 3 } },
      },
      rows,
    );
    window.actionIcon = icon;
  }, fixture);
  assert(
    await page.evaluate(() => {
      const root = window.grid.shadowRoot;
      const viewport = root.querySelector('.data-viewport');
      viewport.scrollLeft = 600;
      const selector = root.querySelector('thead [data-select-page]').getBoundingClientRect();
      const first = root.querySelector('tbody [data-select-row]').getBoundingClientRect();
      const heading = [...root.querySelectorAll('th')].at(-1).getBoundingClientRect();
      const cell = root.querySelector('td[data-column-id="$action"]').getBoundingClientRect();
      const date = root.querySelector('td[data-column-id=date]').getBoundingClientRect();
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        Math.abs(selector.left - first.left) < 1 &&
        Math.abs(heading.right - cell.right) < 1 &&
        Math.abs(date.right - cell.left) < 1 &&
        Math.abs(cell.right - viewport.getBoundingClientRect().right) < 1
      );
    }),
  );
  const firstRow = page.locator('tr[data-row-id=s1]');
  const edit = firstRow.getByRole('button', { name: 'Edit' });
  assert(
    await edit.evaluate(
      (button) =>
        button.firstElementChild !== window.actionIcon &&
        button.firstElementChild.textContent === window.actionIcon.textContent,
    ),
  );
  await edit.hover();
  assert.match(await page.getByRole('tooltip').textContent(), /Edit.*Edit this record\./s);
  await edit.press('Escape');
  await page.getByRole('tooltip').waitFor({ state: 'hidden' });
  await edit.press('Enter');
  assert.deepEqual(await page.evaluate(() => window.events.find(({ type }) => type === 'row')), {
    type: 'row',
    rowId: 's1',
    action: 'edit',
  });
  await page.getByRole('checkbox', { name: 'Select row s1' }).check();
  await page.getByRole('button', { name: 'Page 2' }).click();
  await page.getByRole('checkbox', { name: 'Select row s4' }).check();
  assert.deepEqual(await page.evaluate(() => window.grid.gridState.selection.rowIds), ['s1', 's4']);
  await page.evaluate(() => {
    window.grid.data = window.grid.data.filter(({ id }) => id !== 's4');
    window.action({ type: 'select', rowIds: ['s4'], selected: false });
  });
  assert.deepEqual(await page.evaluate(() => window.grid.gridState.selection.rowIds), ['s1']);
  assert.deepEqual(await renderedIds(page), ['s5', 's6']);
  await page.setViewportSize({ width: 760, height: 800 });
}

async function checkFlexibleColumns(page) {
  await page.evaluate(({ columns, rows }) => {
    window.mount(
      {
        id: 'flexible-columns',
        columns: [
          { ...columns[0], width: 125, pin: 'left' },
          { ...columns[1], maxWidth: 180 },
          columns[2],
        ],
        rowActions: true,
      },
      rows,
    );
  }, fixture);
  const layout = () =>
    page.evaluate(() => {
      const root = window.grid.shadowRoot;
      const width = (selector) => root.querySelector(selector).getBoundingClientRect().width;
      return {
        table: width('table'),
        viewport: root.querySelector('.data-viewport').clientWidth,
        fixed: width('th[data-column-id=name]'),
        capped: width('th[data-column-id=amount]'),
        flexible: width('th[data-column-id=enabled]'),
        action: width('th[data-column-id="$action"]'),
      };
    });
  const wide = await layout();
  assert.equal(wide.table, wide.viewport);
  assert.equal(wide.fixed, 125);
  assert.equal(wide.capped, 180);
  assert.equal(wide.action, 112);
  await page.setViewportSize({ width: 390, height: 760 });
  await page.waitForFunction(
    (width) => window.grid.shadowRoot.querySelector('table').getBoundingClientRect().width < width,
    wide.table,
  );
  const narrow = await layout();
  assert(narrow.table > narrow.viewport);
  assert.equal(narrow.fixed, wide.fixed);
  assert.equal(narrow.action, wide.action);
  assert(narrow.flexible < wide.flexible);
  await page.setViewportSize({ width: 760, height: 800 });
}

async function checkControlled(page) {
  await page.evaluate(({ columns, rows }) => {
    window.events = [];
    window.mount(
      {
        id: 'controlled',
        columns,
        selectable: true,
        searchMode: 'debounce',
        debounceMs: 15,
        searchDraft: '',
        state: { query: { keyword: '', filters: [], sorting: [], pageIndex: 1, pageSize: 3 } },
      },
      rows,
    );
    window.grid.addEventListener('draft-change', ({ detail }) => {
      window.grid.gridConfig = { ...window.grid.gridConfig, searchDraft: detail.draft };
    });
  }, fixture);
  await page.getByRole('searchbox', { name: 'Search records' }).fill('alpha');
  await page.waitForFunction(
    () => window.events.filter(({ type }) => type === 'query').length === 1,
  );
  assert.deepEqual(await renderedIds(page), ['s4', 's5', 's6']);
  assert.equal(
    await page.evaluate(() => {
      const proposed = window.events.find(({ type }) => type === 'query').query;
      window.grid.gridConfig = { ...window.grid.gridConfig, state: { query: proposed } };
      return proposed.pageIndex;
    }),
    0,
  );
  assert.deepEqual(await renderedIds(page), ['s1', 's2']);
  assert.equal(
    await page.evaluate(() => window.events.filter(({ type }) => type === 'query').length),
    1,
  );
}

async function checkTokens(page) {
  await page.addStyleTag({ content: tableStyles });
  const values = await page.evaluate(() => {
    const table = document.createElement('table');
    table.className = 'table';
    table.innerHTML =
      '<thead><tr><th>Column</th></tr></thead><tbody><tr><td>Value</td></tr></tbody>';
    const tokens = {
      '--dm-table-font-size': '15px',
      '--dm-table-line-height': '1.4',
      '--dm-table-header-font-size': '16px',
      '--dm-table-header-weight': '650',
      '--dm-table-header-line-height': '1.25',
      '--dm-table-cell-padding-inline': '13px',
    };
    for (const [name, value] of Object.entries(tokens)) {
      table.style.setProperty(name, value);
      window.grid.style.setProperty(name, value);
    }
    document.body.append(table);
    const core = {
      body: getComputedStyle(table.querySelector('td')).fontSize,
      bodyPadding: getComputedStyle(table.querySelector('td')).paddingInlineStart,
      header: getComputedStyle(table.querySelector('th')).fontSize,
      headerWeight: getComputedStyle(table.querySelector('th')).fontWeight,
      headerLine: getComputedStyle(table.querySelector('th')).lineHeight,
    };
    const root = window.grid.shadowRoot;
    const cell = getComputedStyle(root.querySelector('[data-column-id=name] .data-cell'));
    const heading = getComputedStyle(root.querySelector('[data-column-id=name] .data-heading'));
    const shadow = {
      body: cell.fontSize,
      bodyPadding: cell.paddingInlineStart,
      header: heading.fontSize,
      headerWeight: heading.fontWeight,
      headerLine: heading.lineHeight,
    };
    table.remove();
    for (const name of Object.keys(tokens)) window.grid.style.removeProperty(name);
    return { core, shadow };
  });
  assert.deepEqual(values.core, {
    body: '15px',
    bodyPadding: '13px',
    header: '16px',
    headerWeight: '650',
    headerLine: '20px',
  });
  assert.deepEqual(values.core, values.shadow);
}

async function checkServer(page) {
  await page.evaluate(({ columns }) => {
    window.requests = [];
    window.grid.addEventListener('grid-request', ({ detail }) => window.requests.push(detail));
    window.mount({ id: 'server', columns, mode: 'server', selectable: true }, []);
  }, fixture);
  await page.waitForFunction(() => window.requests.length === 1);
  const initial = await page.evaluate(() => window.requests[0].request);
  const firstRows = Array.from({ length: 20 }, (_, index) => ({
    id: String(index + 1),
    text: `Row ${index + 1}`,
  }));
  const secondRows = firstRows.map((row) => ({ ...row, id: String(Number(row.id) + 20) }));
  const apply = (request, rows, info) =>
    page.evaluate(
      ({ request, rows, info }) =>
        window.grid.applyGridResult({ request, revision: 0, rows, ...info }),
      { request, rows, info },
    );
  assert.equal(await apply(initial, firstRows, { rowCount: 40 }), true);
  const pager = page.getByRole('navigation', { name: 'Data grid pagination' });
  const activePage = pager.locator('[aria-current=page]');
  assert.equal(await activePage.getAttribute('aria-label'), 'Page 1');
  await pager.getByRole('button', { name: 'Page 2' }).evaluate((node) => {
    window.pageTwo = node;
  });
  const settledHeight = (await page.locator('.data-viewport').boundingBox()).height;
  await page.getByRole('checkbox', { name: 'Select row 1', exact: true }).check();
  await pager.getByRole('spinbutton', { name: 'Jump to page' }).fill('2');
  await pager.getByRole('spinbutton', { name: 'Jump to page' }).press('Enter');
  await page.waitForFunction(() => window.requests.length === 2);
  assert.equal(await activePage.getAttribute('aria-label'), 'Page 1');
  assert(
    await pager.getByRole('button', { name: 'Page 2' }).evaluate((node) => node === window.pageTwo),
  );
  assert.equal(await pager.getByRole('combobox', { name: 'Page size' }).inputValue(), '20');
  assert.equal((await page.locator('.data-viewport').boundingBox()).height, settledHeight);
  const second = await page.evaluate(() => window.requests[1].request);
  assert.equal(await apply(second, secondRows, { hasNextPage: false }), true);
  assert.equal(await activePage.textContent(), 'Page 2');
  assert.equal(await pager.getByRole('button', { name: 'Page 2' }).count(), 0);
  assert.equal(await pager.getByRole('button', { name: 'Next page' }).isDisabled(), true);
  assert.equal(await pager.getByRole('button', { name: 'Previous page' }).isEnabled(), true);
  assert.equal(await apply(initial, firstRows, { hasNextPage: true }), false);
  assert.equal(await apply(second, firstRows, { hasNextPage: true }), false);
  assert.deepEqual(
    await renderedIds(page),
    secondRows.map(({ id }) => id),
  );
  assert.deepEqual(await page.evaluate(() => window.grid.gridState.selection.rowIds), ['1']);
  assert.equal(
    await page.evaluate(
      (request) =>
        window.grid.applyGridResult({
          request,
          revision: 1,
          rows: [],
          rowCount: 20,
        }),
      second,
    ),
    true,
  );
  await page.waitForFunction(() => window.requests.length === 3);
  assert.equal(await page.evaluate(() => window.requests[2].query.pageIndex), 0);
  const errorRequest = await page.evaluate(() => window.requests.at(-1).request);
  assert.equal(
    await apply(errorRequest, [], { error: 'Source unavailable', hasNextPage: false }),
    true,
  );
  await page.getByRole('button', { name: 'Retry' }).click();
  await page.waitForFunction(() => window.requests.length === 4);
  const retry = await page.evaluate(() => window.requests.at(-1).request);
  assert.equal(await apply(retry, firstRows, { rowCount: 20 }), true);
  await page.evaluate(() => {
    window.grid.remove();
    document.body.append(window.grid);
  });
  await page.waitForFunction(() => window.requests.length === 5);
  assert.equal(await apply(retry, firstRows, { rowCount: 20 }), false);
}

async function checkLegacy(page) {
  assert.deepEqual(await page.evaluate(() => window.legacy()), {
    matches: ['legacy-2'],
    height: 40,
  });
  const text = page.getByRole('gridcell', { name: 'Ten', exact: true });
  const editor = page.locator('[data-editor]');
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await text.dispatchEvent('dblclick', { bubbles: true, composed: true });
  await editor.evaluate((input) => {
    input.value = 'Edited';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  });
  await page.evaluate(() => window.grid.stopEditingCell());
  assert.match(await page.evaluate(() => window.grid.getDataAsCsv()), /Edited,10/);
  await page.evaluate(() => window.grid.undo());
  assert.match(await page.evaluate(() => window.grid.getDataAsCsv()), /Ten,10/);
  const column = page.getByRole('columnheader', { name: /Amount/ });
  await column.dispatchEvent('click', { bubbles: true, composed: true });
  assert.equal(await page.evaluate(() => window.grid.sortModel[0].direction), 'asc');
  await page.evaluate(() => {
    window.grid.remove();
    document.body.append(window.grid);
  });
  await column.dispatchEvent('click', { bubbles: true, composed: true });
  assert.equal(await page.evaluate(() => window.grid.sortModel[0].direction), 'desc');
  await text.dispatchEvent('dblclick', { bubbles: true, composed: true });
  assert.equal(await editor.count(), 1);
  assert.match(await page.evaluate(() => window.grid.getDataAsCsv()), /Ten,10/);
  await page.evaluate(() => {
    window.grid.style.removeProperty('height');
    window.grid.removeAttribute('editable');
    window.grid.removeAttribute('selection-mode');
  });
}

async function checkModeSwitch(page) {
  const committed = await page.evaluate(() => {
    const { grid } = window;
    const next = [
      { id: 'latest-30', text: 'Alpha', amount: 30 },
      { id: 'latest-20', text: 'Beta', amount: 20 },
      { id: 'latest-10', text: 'Gamma', amount: 10 },
    ];
    window.mount(
      {
        id: 'mode-switch',
        columns: [
          { id: 'text', field: 'text', label: 'Text', valueType: 'text' },
          { id: 'amount', field: 'amount', label: 'Amount', valueType: 'number' },
        ],
      },
      next,
    );
    window.legacyCalls = { compare: 0, filter: 0 };
    grid.columns = grid.columns.map((column) =>
      column.field === 'amount'
        ? {
            ...column,
            comparator: (a, b) => {
              window.legacyCalls.compare++;
              return Number(a) - Number(b);
            },
          }
        : column,
    );
    grid.sortModel = [{ field: 'amount', direction: 'asc' }];
    grid.filterModel = { text: { type: 'text', operator: 'contains', value: 'a' } };
    grid.setExternalFilter((row) => {
      window.legacyCalls.filter++;
      return row.id !== 'latest-20';
    });
    grid.startEditingCell(0, 'text', 'Unexpected edit');
    grid.stopEditingCell();
    grid.applyTransaction({ add: [{ id: 'latest-1', text: 'Delta', amount: 1 }] });
    return {
      legacyCalls: window.legacyCalls,
      sorting: grid.gridState.query.sorting,
      filters: grid.gridState.query.filters,
    };
  });
  assert.deepEqual(committed, { legacyCalls: { compare: 0, filter: 0 }, sorting: [], filters: [] });
  assert.deepEqual(await renderedIds(page), ['latest-30', 'latest-20', 'latest-10', 'latest-1']);
  await page.evaluate(() => {
    window.grid.gridConfig = undefined;
  });
  const column = page.getByRole('columnheader', { name: /Amount/ });
  await column.waitFor();
  const restored = await page.evaluate(() => ({
    csv: window.grid.getDataAsCsv().trim().split(/\r?\n/),
    legacyCalls: window.legacyCalls,
    v1: window.grid.gridState,
  }));
  assert.deepEqual(restored.csv, ['Text,Amount', 'Delta,1', 'Gamma,10', 'Alpha,30']);
  assert.equal(restored.legacyCalls.filter, 4);
  assert(restored.legacyCalls.compare > 0);
  assert.equal(restored.v1, undefined);
  assert.equal(await page.locator('[data-editor]').count(), 0);
  await column.dispatchEvent('click', { bubbles: true, composed: true });
  assert.equal(await page.evaluate(() => window.grid.sortModel[0].direction), 'desc');
}

async function checkVirtual(page, browserName, count) {
  const metrics = await page.evaluate((count) => {
    const { elapsed, columns, accesses } = window.large(count);
    window.readAccesses = accesses;
    return { elapsed, columns };
  }, count);
  await page.waitForFunction(() => {
    const root = window.grid.shadowRoot;
    return (
      root.querySelector('tr[data-row-id]') &&
      root.querySelector('.data-viewport').scrollHeight > 10_000
    );
  });
  const mounted = (await renderedIds(page)).length;
  assert(mounted > 0 && mounted < 30, `Mounted ${mounted} of ${count}`);
  assert.equal(await page.locator('table').getAttribute('aria-rowcount'), String(count + 1));

  const target = String(Math.floor(count / 2));
  await page.evaluate((target) => window.grid.scrollToRowId(target), target);
  await page.waitForFunction(
    (target) => window.grid.shadowRoot.querySelector(`[data-row-id="${target}"]`),
    target,
  );
  const anchor = () =>
    page.evaluate(() => {
      const root = window.grid.shadowRoot;
      const top = root.querySelector('thead').getBoundingClientRect().bottom;
      return Array.from(root.querySelectorAll('[data-row-id]')).find(
        (row) => row.getBoundingClientRect().bottom > top + 1,
      )?.dataset.rowId;
    });
  const before = await anchor();
  const beforeAccesses = await page.evaluate(() => window.readAccesses());
  await page.getByRole('button', { name: 'Grid settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Grid settings' });
  for (const density of ['compact', 'comfortable', 'default']) {
    await settings.getByLabel('Density').selectOption(density);
    for (const font of ['12', '13', '14']) {
      await settings.getByLabel('Font size').selectOption(font);
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      assert.equal(await anchor(), before);
      const fontSize = await page
        .locator('.dm-data-grid')
        .evaluate((element) => getComputedStyle(element).fontSize);
      assert.equal(fontSize, `${font}px`);
    }
  }
  await settings.getByRole('button', { name: 'Done' }).click();
  const afterAccesses = await page.evaluate(() => window.readAccesses());
  assert(
    afterAccesses - beforeAccesses < 100,
    `Layout changes read ${afterAccesses - beforeAccesses} values`,
  );
  await page.setViewportSize({ width: 390, height: 760 });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const sizes = await page.evaluate(() => {
    const root = window.grid.shadowRoot;
    const viewport = root.querySelector('.data-viewport');
    viewport.scrollLeft = 500;
    const [selector, first] = root.querySelector('thead tr').cells;
    return [
      selector.getBoundingClientRect().left,
      first.getBoundingClientRect().left,
      viewport.getBoundingClientRect().left,
    ];
  });
  assert(Math.abs(sizes[0] - sizes[2]) < 1);
  assert(Math.abs(sizes[1] - sizes[2] - 56) < 1);
  await page.setViewportSize({ width: 760, height: 800 });

  const feedback = await page.evaluate(() => {
    const root = window.grid.shadowRoot;
    const start = performance.now();
    root.querySelector('[data-sort-id=column-1]').click();
    return new Promise((resolve) =>
      requestAnimationFrame(() => {
        resolve({
          feedbackMs: performance.now() - start,
          showingPending: !root.querySelector('[data-query-pending]').hidden,
          busy: root.querySelector('table').getAttribute('aria-busy'),
          applied: window.grid.gridState.query.sorting.length,
        });
      }),
    );
  });
  assert.equal(feedback.showingPending, true);
  assert.equal(feedback.busy, 'true');
  assert.equal(feedback.applied, 0);
  await page.waitForFunction(() => window.grid.gridState.query.sorting[0]?.columnId === 'column-1');
  await page.evaluate(() => window.action({ type: 'reset', scope: 'query' }));

  const queryTiming = await page.evaluate(async () => {
    const root = window.grid.shadowRoot;
    const viewport = root.querySelector('.data-viewport');
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    let peakRows = 0;
    const scrollStart = performance.now();
    for (let step = 0; step < 8; step++) {
      viewport.scrollTop += 160;
      await frame();
      peakRows = Math.max(peakRows, root.querySelectorAll('tr[data-row-id]').length);
    }
    const scrollMs = performance.now() - scrollStart;
    const sortStart = performance.now();
    window.action({ type: 'sort', columnId: 'column-1' });
    const sortMs = performance.now() - sortStart;
    const searchStart = performance.now();
    window.action({ type: 'keyword', keyword: 'Record 123' });
    const searchMs = performance.now() - searchStart;
    await new Promise((resolve) => requestAnimationFrame(resolve));
    return { sortMs, searchMs, scrollMs, peakRows };
  });
  assert(queryTiming.peakRows < 30);
  console.log(
    JSON.stringify({
      browserName,
      count,
      mounted,
      ...metrics,
      ...queryTiming,
      feedbackMs: feedback.feedbackMs,
    }),
  );
}

function settleFrames(page, count = 4) {
  return page.evaluate(async (count) => {
    for (let frame = 0; frame < count; frame++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  }, count);
}

function readAnchor(page) {
  return page.evaluate(() => {
    const root = window.grid.shadowRoot;
    const viewport = root.querySelector('.data-viewport');
    const probe = root.querySelector('.data-row-probe');
    const zoom = probe.currentCSSZoom ?? 1;
    const headerBottom = root.querySelector('thead').getBoundingClientRect().bottom;
    const bottom = viewport.getBoundingClientRect().top + viewport.clientHeight * zoom;
    const rectangles = Array.from(root.querySelectorAll('[data-row-id]'), (row) => ({
      id: row.dataset.rowId,
      ...row.getBoundingClientRect().toJSON(),
    }));
    const visible = rectangles.filter((row) => row.bottom > headerBottom + 1 && row.top < bottom);
    const first = visible[0];
    return {
      id: first?.id,
      offset: first ? (first.top - headerBottom) / zoom : null,
      rowHeight: first ? first.height / zoom : null,
      probeHeight: probe.getBoundingClientRect().height / zoom,
      largestGap: Math.max(
        0,
        ...visible.slice(1).map(({ top }, index) => Math.abs(top - visible[index].bottom)),
      ),
      uncoveredBottom: visible.length ? Math.max(0, bottom - visible.at(-1).bottom) : Infinity,
    };
  });
}

function assertAnchor(before, after, phase) {
  assert(before.id, `${phase}: the starting viewport has no anchor`);
  assert.equal(after.id, before.id, `${phase}: the first visible row changed`);
  assert(
    Math.abs(after.offset - before.offset) <= 2,
    `${phase}: relative row offset ${before.offset} → ${after.offset}`,
  );
  assert(
    Math.abs(after.rowHeight - after.probeHeight) <= 1,
    `${phase}: row height ${after.rowHeight} disagrees with probe ${after.probeHeight}`,
  );
  assert(after.largestGap <= 1, `${phase}: gap or overlap ${after.largestGap}`);
  assert(after.uncoveredBottom <= 1, `${phase}: blank viewport below the rendered rows`);
}

async function withBrowserZoom(page, firefoxProfile, run) {
  if (!firefoxProfile) {
    const session = await page.context().newCDPSession(page);
    try {
      await run('visual viewport', (scale) =>
        session.send('Emulation.setPageScaleFactor', { pageScaleFactor: scale }),
      );
    } finally {
      await session.detach();
    }
    return;
  }

  // This driver connects only to the temporary Firefox profile launched above.
  const port = Number(await readFile(join(firefoxProfile, 'MarionetteActivePort'), 'utf8'));
  const socket = createConnection({ port, host: '127.0.0.1' });
  socket.setTimeout(10_000, () => socket.destroy(new Error('Firefox zoom driver timed out')));
  const messages = socket[Symbol.asyncIterator]();
  let bytes = Buffer.alloc(0);
  let sequence = 0;

  async function receive() {
    while (true) {
      const colon = bytes.indexOf(':');
      const end = colon === -1 ? Infinity : colon + 1 + Number(bytes.subarray(0, colon).toString());
      if (bytes.length >= end) {
        const value = JSON.parse(bytes.subarray(colon + 1, end));
        bytes = bytes.subarray(end);
        return value;
      }
      const chunk = await messages.next();
      if (chunk.done) throw new Error('Firefox zoom driver disconnected');
      bytes = Buffer.concat([bytes, chunk.value]);
    }
  }

  async function send(name, args = {}) {
    const payload = JSON.stringify([0, ++sequence, name, args]);
    socket.write(`${Buffer.byteLength(payload)}:${payload}`);
    const [kind, id, error, result] = await receive();
    assert.equal(kind, 1);
    assert.equal(id, sequence);
    if (error) throw new Error(error.message);
    return result;
  }

  try {
    assert.equal((await receive()).applicationType, 'gecko');
    await send('WebDriver:NewSession', { capabilities: { alwaysMatch: {}, firstMatch: [{}] } });
    await send('Marionette:SetContext', { value: 'chrome' });
    await run('full page', async (scale) => {
      const { value } = await send('WebDriver:ExecuteScript', {
        script: `
          const window = Services.wm.getMostRecentWindow('navigator:browser');
          const tab = window.gBrowser.browsers.find((tab) => tab.currentURI.spec === arguments[0]);
          tab.fullZoom = arguments[1];
          return tab.fullZoom;
        `,
        args: [page.url(), scale],
      });
      assert.equal(value, scale);
    });
  } finally {
    socket.destroy();
  }
}

async function checkFontAndZoom(page, browserName, firefoxProfile) {
  let releaseFont;
  const fontGate = new Promise((resolve) => {
    releaseFont = resolve;
  });
  try {
    await page.route('**/late-grid.woff2', async (route) => {
      await fontGate;
      await route.fulfill({ contentType: 'font/woff2', body: lateFont });
    });
    const requested = page.waitForRequest('**/late-grid.woff2');
    await page.evaluate(() => {
      window.large(10_000);
      const face = new FontFace('Grid Late', 'url(/late-grid.woff2)', {
        display: 'swap',
        ascentOverride: '175%',
        descentOverride: '50%',
        lineGapOverride: '0%',
      });
      document.fonts.add(face);
      window.gridLateFont = face;
      const tokens = {
        '--font-family': '"Grid Late", sans-serif',
        '--dm-table-font-size': '18px',
        '--dm-table-line-height': 'normal',
        '--dm-table-row-min-size': '0px',
        '--dm-table-header-min-size': '0px',
        '--dm-table-control-size': '0px',
        '--dm-table-cell-padding-block': '3px',
      };
      for (const [name, value] of Object.entries(tokens)) {
        window.grid.style.setProperty(name, value);
      }
      void face.load();
    });
    await requested;
    await settleFrames(page);
    assert.equal(await page.evaluate(() => window.gridLateFont.status), 'loading');
    await page.evaluate(() => window.grid.scrollToRowId('5000'));
    await page.waitForFunction(() => window.grid.shadowRoot.querySelector('[data-row-id="5000"]'));
    await page.evaluate(() => {
      window.grid.shadowRoot.querySelector('.data-viewport').scrollTop += 7;
    });
    await settleFrames(page);
    const fallback = await readAnchor(page);
    assert.equal(fallback.id, '5000');
    assert(Math.abs(fallback.offset + 7) <= 2);

    releaseFont();
    await page.evaluate(async () => {
      await window.gridLateFont.loaded;
      await document.fonts.ready;
    });
    assert.equal(await page.evaluate(() => window.gridLateFont.status), 'loaded');
    await settleFrames(page);
    const loaded = await readAnchor(page);
    assert(
      loaded.probeHeight - fallback.probeHeight >= 10,
      `Font did not change measured height: ${fallback.probeHeight} → ${loaded.probeHeight}`,
    );
    assertAnchor(fallback, loaded, 'late font');

    await page.setViewportSize({ width: 410, height: 680 });
    await settleFrames(page);
    assertAnchor(loaded, await readAnchor(page), 'resize');
    await page.setViewportSize({ width: 760, height: 800 });
    await settleFrames(page);

    let nativeZoom;
    await withBrowserZoom(page, firefoxProfile, async (mode, setZoom) => {
      const before = await page.evaluate(() => ({
        visualScale: visualViewport.scale,
        layoutWidth: innerWidth,
      }));
      await setZoom(1.25);
      await page.waitForFunction(
        ({ mode, before }) =>
          mode === 'full page'
            ? innerWidth < before.layoutWidth
            : visualViewport.scale > before.visualScale,
        { mode, before },
      );
      await settleFrames(page);
      assertAnchor(loaded, await readAnchor(page), mode + ' zoom');
      const after = await page.evaluate(() => ({
        visualScale: visualViewport.scale,
        layoutWidth: innerWidth,
      }));
      nativeZoom = { mode, before, after };
      await setZoom(1);
      await settleFrames(page);
      assertAnchor(loaded, await readAnchor(page), 'reset native zoom');
    });

    await page.evaluate(() => {
      window.grid.style.zoom = '1.25';
    });
    await settleFrames(page);
    assert.equal(await page.evaluate(() => getComputedStyle(window.grid).zoom), '1.25');
    assertAnchor(loaded, await readAnchor(page), 'CSS zoom');
    await page.evaluate(() => {
      window.grid.style.removeProperty('zoom');
    });
    await settleFrames(page);
    assertAnchor(loaded, await readAnchor(page), 'reset CSS zoom');

    console.log(
      JSON.stringify({ browserName, lateFont: { before: fallback, after: loaded }, nativeZoom }),
    );
  } finally {
    releaseFont();
  }
}
