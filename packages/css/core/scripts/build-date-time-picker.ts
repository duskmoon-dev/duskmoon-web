import { fileURLToPath } from 'node:url';

const license = await Bun.file(
  fileURLToPath(new URL('./LICENSE', import.meta.resolve('dayjs/package.json'))),
).text();

const result = await Bun.build({
  entrypoints: ['src/date-time-picker/index.ts'],
  outdir: 'dist',
  naming: 'date-time-picker.js',
  target: 'browser',
  format: 'esm',
  minify: true,
  banner: `/*! Bundles Day.js.\n${license.trim()}\n*/`,
});

if (!result.success) throw new AggregateError(result.logs, 'Date-time picker build failed');
