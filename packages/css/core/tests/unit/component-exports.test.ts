/**
 * Unit tests for component exports and ESM modules
 */

import { describe, it, expect, beforeAll } from 'bun:test';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';

describe('Component Exports', () => {
  let packageJson: any;
  const coreRoot = resolve(__dirname, '../..');

  beforeAll(async () => {
    const raw = await readFile(join(coreRoot, 'package.json'), 'utf-8');
    packageJson = JSON.parse(raw);
  });

  it('exports every component with CSS, JS, and DTS entries', () => {
    const componentExports = Object.entries(packageJson.exports).filter(
      ([key, entry]) => key.startsWith('./components/') && typeof entry === 'object',
    );

    expect(componentExports.length).toBeGreaterThanOrEqual(50);

    for (const [key, entry] of componentExports) {
      const e = entry as { types?: string; style?: string; import?: string; default?: string };
      expect(e.types).toBeDefined();
      expect(e.style).toBeDefined();
      expect(e.import).toBeDefined();
      expect(e.default).toBeDefined();

      const cssPath = join(coreRoot, e.style!);
      const jsPath = join(coreRoot, e.import!);
      const dtsPath = join(coreRoot, e.types!);

      expect(existsSync(cssPath)).toBe(true);
      expect(existsSync(jsPath)).toBe(true);
      expect(existsSync(dtsPath)).toBe(true);
    }
  });

  it('imports markdown-body ESM module without throwing ReferenceError in non-browser environment', async () => {
    const markdownBodyModule = await import('../../dist/esm/components/markdown-body.js');
    expect(typeof markdownBodyModule.css).toBe('string');
    expect(markdownBodyModule.css.length).toBeGreaterThan(0);
    expect(markdownBodyModule.styles).toBeNull();
    expect(markdownBodyModule.default).toBeNull();
  });

  for (const picker of ['date-picker', 'time-picker']) {
    it(`ships ${picker} with its shared field, panel, and button styles`, async () => {
      const entry = packageJson.exports[`./components/${picker}`];
      const stylesheet = await readFile(join(coreRoot, entry.style), 'utf8');
      expect(stylesheet).not.toMatch(/^\s*@import/m);
      expect(stylesheet).toContain('.dm-datetime-picker[data-mode]');
      expect(stylesheet).toContain('.dm-datetime-picker[data-range] .dm-datetime-fields');
      expect(stylesheet).toContain('.datepicker-dropdown');
      expect(stylesheet).toContain('.btn-primary');
    });
  }
});
