// After building @duskmoon-dev/el-markdown-input, run with CHROME_BIN=/path/to/chrome node validation/markdown-input-browser.mjs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { chromium, expect } from '@playwright/test';
import { build } from 'esbuild';

const require = createRequire(import.meta.url);
const source = '[Guide](/notes/example.md) · [Index](/index.md)';
const { outputFiles } = await build({
  stdin: { contents: "import '@duskmoon-dev/el-markdown-input/register'", resolveDir: process.cwd() },
  bundle: true,
  write: false,
});
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
try {
  const page = await browser.newPage({ viewport: { width: 780, height: 260 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // Exercise the production theme URLs with the locked Prism styles and grammar offline.
  for (const palette of ['coy', 'tomorrow']) {
    await page.route(
      `https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/themes/prism-${palette}.min.css`,
      (route) => route.fulfill({ path: require.resolve(`prismjs/themes/prism-${palette}.min.css`) }),
    );
  }
  await page.setContent(`<!doctype html><html data-theme="moonlight">
    <body style="margin:24px;background:var(--color-surface)">
      <form><el-dm-markdown-input name="document" theme="auto" value="${source}"></el-dm-markdown-input></form>
    </body></html>`);
  for (const theme of ['moonlight', 'sunshine']) {
    await page.addStyleTag({ path: require.resolve(`@duskmoon-dev/core/themes/${theme}`) });
  }
  await page.addScriptTag({ path: require.resolve('prismjs') });
  await page.addScriptTag({ path: require.resolve('prismjs/components/prism-markdown.js') });
  await page.addScriptTag({ content: outputFiles[0].text });
  const editor = page.locator('el-dm-markdown-input');
  const textarea = editor.locator('textarea');
  await expect(editor.locator('.render-layer .token.url .token.url')).toHaveCount(2);
  await textarea.evaluate((node) => {
    window.originalTextarea = node;
    node.setSelectionRange(7, 7);
  });
  await checkTheme(page, 'tomorrow', { start: 7, end: 7, focused: false });

  await page.evaluate(() => {
    document.documentElement.dataset.theme = 'sunshine';
  });
  await checkTheme(page, 'coy', { start: 7, end: 7, focused: false });

  await textarea.focus();
  await textarea.evaluate((node) => node.setSelectionRange(1, 6, 'forward'));
  await page.evaluate(() => {
    document.documentElement.dataset.theme = 'moonlight';
  });
  await checkTheme(page, 'tomorrow', { start: 1, end: 6, focused: true });
  assert.equal(
    await textarea.evaluate((node) => node.value.slice(node.selectionStart, node.selectionEnd)),
    'Guide',
  );
  const selection = await textarea.evaluate((node) => getComputedStyle(node, '::selection').backgroundColor);
  assert.notEqual(selection, 'rgba(0, 0, 0, 0)', 'A real selection must retain a visible background');
  if (process.env.MARKDOWN_INPUT_SCREENSHOT)
    await page.screenshot({ path: process.env.MARKDOWN_INPUT_SCREENSHOT });

  // The legacy dark attribute continues to take precedence over auto mode.
  await page.evaluate(() => {
    document.querySelector('el-dm-markdown-input').setAttribute('dark', '');
    document.documentElement.dataset.theme = 'sunshine';
  });
  await checkTheme(page, 'tomorrow', { start: 1, end: 6, focused: true });
  await editor.evaluate((node) => node.removeAttribute('dark'));
  await checkTheme(page, 'coy', { start: 1, end: 6, focused: true });
  await page.keyboard.insertText('Selected');
  await expect(textarea).toHaveValue(source.replace('Guide', 'Selected'));
  assert.equal(
    await page.evaluate(() => new FormData(document.querySelector('form')).get('document')),
    source.replace('Guide', 'Selected'),
  );
  assert.deepEqual(errors, []);
  console.log(
    `Chromium ${browser.version()}: Markdown Input theme contrast, transparent links, caret, selection and editing passed`,
  );
} finally {
  await browser.close();
}

async function checkTheme(page, palette, selection) {
  await expect
    .poll(() =>
      page
        .locator('el-dm-markdown-input')
        .evaluate((node) => node.shadowRoot.getElementById('prism-theme')?.textContent),
    )
    .toContain(`prism-${palette}.min.css`);
  // Wait for the imported theme to finish applying before reading its colors.
  await expect.poll(async () => (await readState(page)).paletteLoaded).toBe(true);
  const state = await readState(page);
  assert.equal(state.value, source);
  assert.equal(state.formValue, source);
  assert.equal(state.sameTextarea, true, 'Changing themes must preserve the textarea');
  assert.deepEqual(state.selection, selection);
  assert(state.caretContrast >= 4.5, `Caret contrast ${state.caretContrast.toFixed(2)} is below 4.5`);
  assert.equal(state.links.length, 4, 'Each link has an outer label and an inner destination');
  for (const token of state.links) {
    assert.equal(token.background[3], 0, `Link token ${token.text} has a selection-like background`);
    assert(
      token.contrast >= 4.5,
      `Link token ${token.text} contrast ${token.contrast.toFixed(2)} is below 4.5`,
    );
  }
}

async function readState(page) {
  return page.locator('el-dm-markdown-input').evaluate((node) => {
    const root = node.shadowRoot;
    const textarea = root.querySelector('textarea');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d');
    const rgba = (color) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const luminance = (color) =>
      color
        .slice(0, 3)
        .map((value) => {
          const channel = value / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        })
        .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
    const surface = rgba(getComputedStyle(root.querySelector('.editor')).backgroundColor);
    const contrast = (foreground) => {
      const light = luminance(rgba(foreground));
      const dark = luminance(surface);
      return (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05);
    };
    const imported = root.getElementById('prism-theme').sheet?.cssRules[0]?.styleSheet;
    return {
      // The import sheet exists once its local stylesheet response has loaded.
      paletteLoaded: Boolean(imported),
      value: textarea.value,
      formValue: new FormData(document.querySelector('form')).get('document'),
      sameTextarea: textarea === window.originalTextarea,
      selection: {
        start: textarea.selectionStart,
        end: textarea.selectionEnd,
        focused: root.activeElement === textarea,
      },
      caretContrast: contrast(getComputedStyle(textarea).caretColor),
      links: [...root.querySelectorAll('.render-layer .token.url')].map((token) => ({
        text: token.textContent,
        background: rgba(getComputedStyle(token).backgroundColor),
        contrast: contrast(getComputedStyle(token).color),
      })),
    };
  });
}
