// Builds dist/. esbuild does what Vite would do here (bundle, minify, dev server) with one dependency.
import { cpSync, mkdirSync, rmSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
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
  minify: !serve && !process.argv.includes('--readable'), sourcemap: serve, legalComments: 'none',
  tsconfigRaw: '{"compilerOptions":{"target":"ES2021"}}',
  define: { __TRACK__: String(process.argv.includes('--track')), __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 10)) },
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
  const read = f => readFileSync(f, 'utf8'), html = read('dist/index.html'), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('index.html no longer contains ' + a); return s.replace(a, () => b); };
  if (process.argv.includes('--single')) {
    // One self-contained index.html: easy to upload to GitHub from a phone.
    const css = read('dist/style.css').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff;base64,${readFileSync('dist/' + f).toString('base64')})`), js = read('dist/game.js').replace(/<\/script/gi, '<\\/script');
    let s = swap(html, '<link rel="stylesheet" href="style.css">', `<style>${css}</style>`); const tag = s.match(/<script type="module" src="game\.js"[^>]*><\/script>/)[0]; s = swap(s, tag, `<script type="module">${js}</script>`);
    const out = process.argv.includes('--track') ? 'dist-track' : 'dist-single'; rmSync(out, { recursive: true, force: true }); mkdirSync(out); writeFileSync(out + '/index.html', s); console.log(`built ${out}/index.html`, (s.length / 1024).toFixed(0) + ' KB');
  } else if (!process.argv.includes('--no-hash')) {
    // A content hash makes phones fetch the new files after every release instead of mixing old and new.
    let s = html; for (const [f, a] of [['game.js', 'src="game.js"'], ['style.css', 'href="style.css"']]) s = swap(s, a, a.replace(f, f + '?v=' + createHash('sha256').update(readFileSync('dist/' + f)).digest('hex').slice(0, 10))); writeFileSync('dist/index.html', s);
  }
  console.log('built dist/game.js', (statSync('dist/game.js').size / 1024).toFixed(0) + ' KB');
}
