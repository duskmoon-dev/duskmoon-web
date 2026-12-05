import { mkdir } from 'node:fs/promises';

const format = Bun.argv[2];
const watch = Bun.argv.includes('--watch');

if (format !== 'esm' && format !== 'cjs') {
  throw new Error('Expected esm or cjs');
}

const outdir = `./dist/${format}`;
const extension = format === 'esm' ? 'js' : 'cjs';
const registerSource =
  format === 'esm'
    ? "import { register } from './index.js';\nregister();\n"
    : "require('./index.cjs').register();\n";

await mkdir(outdir, { recursive: true });
// The side-effect entry and root import share the exact same registered constructors.
await Bun.write(`${outdir}/register.${extension}`, registerSource);

if (watch) {
  const proc = Bun.spawn(
    [
      'bun',
      'build',
      './src/index.ts',
      '--outdir',
      outdir,
      '--format',
      format,
      '--sourcemap=linked',
      '--external',
      '@duskmoon-dev/el-base',
      '--external',
      '@duskmoon-dev/core',
      '--watch',
    ],
    {
      stdout: 'inherit',
      stderr: 'inherit',
      stdin: 'inherit',
    },
  );
  process.exit(await proc.exited);
}

const result = await Bun.build({
  entrypoints: ['./src/index.ts'],
  outdir,
  format,
  naming: `[name].${extension}`,
  sourcemap: 'linked',
  external: ['@duskmoon-dev/el-base', '@duskmoon-dev/core'],
});

if (!result.success) {
  for (const log of result.logs) {
    console.error(log);
  }
  process.exit(1);
}
