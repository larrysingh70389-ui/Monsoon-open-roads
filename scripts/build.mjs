// Builds dist/. esbuild does what Vite would do here (bundle, minify, dev server) with one dependency.
import { cpSync, mkdirSync, rmSync, statSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
let esbuild;
try { esbuild = require('esbuild'); } catch { esbuild = require(process.env.ESBUILD_PATH || '/opt/npm-tools/node_modules/esbuild'); }
const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);
const serve = process.argv.includes('--serve');
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
cpSync('public', 'dist', { recursive: true });
cpSync('index.html', 'dist/index.html');
const opts = {
  entryPoints: ['src/main.ts'], bundle: true, format: 'esm', target: 'es2021', outfile: 'dist/game.js',
  minify: !serve, sourcemap: serve, legalComments: 'none',
  tsconfigRaw: '{"compilerOptions":{"target":"ES2021"}}',
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 10)) },
  plugins: [{ name: 'three', setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(root, 'vendor/three/three.module.js') }));
    b.onResolve({ filter: /^three\/addons\// }, a => ({ path: path.join(root, 'vendor/three', a.path.slice(13)) }));
  } }],
};
if (serve) {
  const ctx = await esbuild.context(opts); await ctx.watch();
  const s = await ctx.serve({ servedir: 'dist', port: 5173 });
  console.log('dev server: http://localhost:' + s.port);
} else {
  await esbuild.build(opts);
  console.log('built dist/game.js', (statSync('dist/game.js').size / 1024).toFixed(0) + ' KB', existsSync('dist/index.html') ? '+ index.html' : '');
}
