const format = Bun.argv[2];
if (format !== 'esm' && format !== 'cjs') throw new Error('Expected esm or cjs');

const outdir = `./dist/${format}`;
const extension = format === 'esm' ? 'js' : 'cjs';

await Bun.build({
  entrypoints: ['./src/index.ts'],
  outdir,
  format,
  naming: `[name].${extension}`,
  sourcemap: 'linked',
  external: ['@duskmoon-dev/core/date-time-picker'],
});

// The side-effect entry and root import use the same registered constructor.
await Bun.write(
  `${outdir}/register.${extension}`,
  format === 'esm'
    ? "import { register } from './index.js';\nregister();\n"
    : "require('./index.cjs').register();\n",
);
