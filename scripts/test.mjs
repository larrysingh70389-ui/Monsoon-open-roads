// Bundles tests/*.test.ts and runs them with Node's own test runner.
import { createRequire } from 'node:module';
import { readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const require = createRequire(import.meta.url);
let esbuild;
try { esbuild = require('esbuild'); } catch { esbuild = require(process.env.ESBUILD_PATH || '/opt/npm-tools/node_modules/esbuild'); }
const root = path.resolve(import.meta.dirname, '..'); process.chdir(root);
rmSync('.test', { recursive: true, force: true });
await esbuild.build({ entryPoints: readdirSync('tests').filter(f => f.endsWith('.test.ts')).map(f => 'tests/' + f), bundle: true, platform: 'node', format: 'esm', outdir: '.test', outExtension: { '.js': '.mjs' }, tsconfigRaw: '{}', logLevel: 'error', alias: { three: path.join(root, 'vendor/three/three.module.js') } });
const r = spawnSync(process.execPath, ['--test', ...readdirSync('.test').map(f => '.test/' + f)], { stdio: 'inherit' });
process.exit(r.status ?? 1);
