import { build } from 'esbuild';
import { cpSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
cpSync('static', 'dist', { recursive: true });
cpSync('LICENSE', 'dist/LICENSE');

await build({
  entryPoints: ['src/background.ts', 'src/content.ts', 'src/options.ts', 'src/welcome.ts'],
  outdir: 'dist',
  bundle: true,
  format: 'iife',
  target: 'chrome120',
  loader: { '.png': 'binary' },
  logLevel: 'warning',
});
