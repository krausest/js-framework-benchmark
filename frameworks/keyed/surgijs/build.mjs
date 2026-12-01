import { build } from 'esbuild';
import surgi from '@surgijs/compiler/esbuild';

await build({
  entryPoints: ['src/main.tsx'],
  bundle: true,
  outfile: 'dist/main.js',
  format: 'iife',
  target: 'es2022',
  platform: 'browser',
  minify: true,
  legalComments: 'none',
  conditions: ['production', 'browser'],
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [surgi()],
  logLevel: 'info',
});
