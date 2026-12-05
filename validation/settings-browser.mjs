import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const distDir = join(process.cwd(), 'apps/elements-playground/dist');
const settingsBundle = readdirSync(join(distDir, 'assets')).find(
  (file) => file.startsWith('settings-') && file.endsWith('.js'),
);
assert.ok(settingsBundle, 'Expected built settings playground bundle in dist/assets');

const restorePageHtml = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>Restore</title></head>
  <body data-theme="sunshine">
    <form id="restore-form">
      <input id="native-check" type="checkbox" name="native" value="yes" />
      <el-dm-settings-switch-tile id="switch-check" name="pref" value="yes" title="Notifications"></el-dm-settings-switch-tile>
      <a id="away-link" href="/away.html">Away</a>
    </form>
    <script type="module">
      await import('/assets/${settingsBundle}');
      window.__restoreReady = true;
    </script>
  </body>
</html>`;

const awayPageHtml = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>Away</title></head>
  <body><p>Navigated away</p></body>
</html>`;

const lifecyclePageHtml = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>Lifecycle</title></head>
  <body data-theme="sunshine">
    <form id="reset-form">
      <el-dm-settings-switch-tile id="lazy" name="lazy" value="yes" title="Lazy tile"></el-dm-settings-switch-tile>
    </form>
    <form id="a11y-form">
      <label id="ext-label" for="ext-only">External alerts</label>
      <el-dm-settings-switch-tile id="ext-only" name="ext"></el-dm-settings-switch-tile>
      <el-dm-settings-switch-tile id="host-aria" name="host_aria" aria-label="Alerts"></el-dm-settings-switch-tile>
    </form>
    <script>
      document.querySelector('#lazy').checked = true;
    </script>
    <script type="module">
      await import('/assets/${settingsBundle}');
      const form = document.querySelector('#reset-form');
      const eager = document.createElement('el-dm-settings-switch-tile');
      eager.id = 'eager';
      eager.name = 'eager';
      eager.value = 'yes';
      eager.title = 'Eager tile';
      eager.checked = true;
      form.appendChild(eager);
      window.__lifecycleReady = true;
    </script>
  </body>
</html>`;

const server = Bun.serve({
  port: 0,
  fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });
    if (url.pathname === '/restore.html') {
      // Force reload on Back navigation so Chrome exercises formStateRestoreCallback
      return new Response(restorePageHtml, {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
        },
      });
    }
    if (url.pathname === '/away.html') {
      return new Response(awayPageHtml, {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
        },
      });
    }
    if (url.pathname === '/lifecycle.html') {
      return new Response(lifecyclePageHtml, {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    }
    return new Response(Bun.file(join(distDir, url.pathname === '/' ? 'index.html' : url.pathname)));
  },
});

const launchOptions = process.env.CHROME_BIN
  ? { executablePath: process.env.CHROME_BIN }
  : { channel: 'chrome' };
const browser = await chromium.launch(launchOptions);

try {
  const page = await browser.newPage();
  const cdp = await page.context().newCDPSession(page);
  const origin = `http://127.0.0.1:${server.port}`;

  // 1. Back-navigation form state restoration (formStateRestoreCallback)
  await page.goto(`${origin}/restore.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__restoreReady === true);
  await page.click('#native-check');
  await page.evaluate(() => {
    document.querySelector('#switch-check').shadowRoot.querySelector('[role=switch]').click();
  });
  const beforeLeave = await page.evaluate(() => {
    const form = document.querySelector('#restore-form');
    return {
      native: document.querySelector('#native-check').checked,
      sw: document.querySelector('#switch-check').checked,
      formData: Object.fromEntries(new FormData(form).entries()),
    };
  });
  assert.deepEqual(beforeLeave, {
    native: true,
    sw: true,
    formData: { native: 'yes', pref: 'yes' },
  });

  await Promise.all([page.waitForURL('**/away.html'), page.click('#away-link')]);
  await page.goBack({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__restoreReady === true);

  const afterBack = await page.evaluate(() => {
    const form = document.querySelector('#restore-form');
    return {
      native: document.querySelector('#native-check').checked,
      sw: document.querySelector('#switch-check').checked,
      formData: Object.fromEntries(new FormData(form).entries()),
    };
  });
  assert.deepEqual(
    afterBack,
    { native: true, sw: true, formData: { native: 'yes', pref: 'yes' } },
    'Settings switch must restore checkedness and FormData on Back navigation',
  );

  // 2. Lazy pre-upgrade vs eager form.reset(), live external label & aria-label AXTree updates, and host.focus()
  await page.goto(`${origin}/lifecycle.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__lifecycleReady === true);

  const resetResult = await page.evaluate(() => {
    const form = document.querySelector('#reset-form');
    const lazy = document.querySelector('#lazy');
    const eager = document.querySelector('#eager');
    lazy.checked = false;
    eager.checked = false;
    form.reset();
    return Object.fromEntries(new FormData(form).entries());
  });
  assert.deepEqual(resetResult, { lazy: 'yes', eager: 'yes' });

  const getSwitchNames = async () => {
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    return nodes
      .filter((node) => node.role?.value === 'switch')
      .map((node) => node.name?.value ?? '');
  };

  let switchNames = await getSwitchNames();
  assert.ok(switchNames.includes('External alerts'), `Expected External alerts in ${switchNames}`);
  assert.ok(switchNames.includes('Alerts'), `Expected Alerts in ${switchNames}`);

  // Mutate both host aria-label and external <label> text without moving focus
  await page.evaluate(() => {
    document.querySelector('#host-aria').setAttribute('aria-label', 'SMS');
    document.querySelector('#ext-label').textContent = 'Push notifications';
  });
  await page.waitForTimeout(20);

  switchNames = await getSwitchNames();
  assert.ok(switchNames.includes('SMS'), `Expected updated SMS name in ${switchNames}`);
  assert.ok(
    switchNames.includes('Push notifications'),
    `Expected updated Push notifications name in ${switchNames}`,
  );
  assert.ok(!switchNames.includes('Alerts'), `Stale Alerts name remained in ${switchNames}`);

  // Programmatic host.focus() via form.elements.namedItem(name).focus()
  const focusResult = await page.evaluate(() => {
    const form = document.querySelector('#a11y-form');
    const tile = form.elements.namedItem('host_aria');
    tile.focus();
    const button = tile.shadowRoot.querySelector('[role=switch]');
    return {
      activeIsTile: document.activeElement === tile,
      shadowActiveIsButton: tile.shadowRoot.activeElement === button,
      checked: tile.checked,
    };
  });
  assert.deepEqual(focusResult, {
    activeIsTile: true,
    shadowActiveIsButton: true,
    checked: false,
  });

  // 3. Playground light-DOM Core control styles + stacked textarea width + non-navigating Enter submit
  await page.goto(`${origin}/settings.html`, { waitUntil: 'networkidle' });
  const styleChecks = await page.evaluate(() => {
    const input = document.querySelector('input[name=profile]');
    const textarea = document.querySelector('textarea[name=notes]');
    const button = document.querySelector('button[type=submit]');
    const row = textarea.closest('el-dm-settings-tile');
    return {
      inputBorderStyle: getComputedStyle(input).borderStyle,
      btnDisplay: getComputedStyle(button).display,
      textareaWidth: textarea.getBoundingClientRect().width,
      tileWidth: row.getBoundingClientRect().width,
    };
  });
  assert.notEqual(styleChecks.inputBorderStyle, 'none');
  assert.ok(
    styleChecks.textareaWidth > styleChecks.tileWidth * 0.85,
    `Expected stacked textarea to fill row width (${styleChecks.textareaWidth} vs ${styleChecks.tileWidth})`,
  );

  await page.locator('input[name=profile]').fill('Studio');
  await page.locator('input[name=profile]').press('Enter');
  assert.equal(page.url(), `${origin}/settings.html`);
  const output = await page.locator('#settings-form-output').textContent();
  assert.equal(JSON.parse(output ?? '{}').profile, 'Studio');

  console.log('settings-browser.mjs: all browser regression checks passed');
} finally {
  await browser.close();
  server.stop();
}
