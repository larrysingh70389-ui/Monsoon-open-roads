import test from 'node:test';
import assert from 'node:assert/strict';
import { CYCLES, FIRING, LoopKind, loopRpm, synthLoop, tunnelImpulse } from '../src/audio/EngineSynth';
import { DEFAULTS, sanitizeSettings } from '../src/core/SettingsManager';
import { rng } from '../src/core/math';
import { VEHICLES } from '../src/vehicles/VehicleDatabase';

const SR = 24000, KINDS: LoopKind[] = ['low', 'high', 'intake', 'overrun'];
const rms = (d: Float32Array) => Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length);
/** Log energy in 14 bands: a crude picture of timbre. */
const BANDS = [45, 65, 90, 125, 175, 250, 350, 500, 700, 1000, 1400, 2000, 3000, 5000];
const timbre = (d: Float32Array) => { const e = BANDS.map(f => { const w = (6.2832 * f) / SR, a = Math.sin(w) / 5, a0 = 1 + a, b = a / a0, c1 = (-2 * Math.cos(w)) / a0, c2 = (1 - a) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0, s = 0; for (const x of d) { const y = b * (x - x2) - c1 * y1 - c2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; s += y * y; } return 10 * Math.log10(s / d.length + 1e-9); }); const m = e.reduce((a, b) => a + b) / e.length; return e.map(v => v - m); };

test('audio: every car has its own engine description', () => { for (const v of VEHICLES) { assert.ok(v.voice, v.id); assert.ok(FIRING[v.voice.layout], v.id); assert.equal(FIRING[v.voice.layout].length, v.cyl, `${v.id} fires as many cylinders as the car has`); } const s = new Set(VEHICLES.map(v => JSON.stringify(v.voice))); assert.equal(s.size, VEHICLES.length); });
test('audio: loops are finite, centred, unclipped and equally loud', () => { for (const v of VEHICLES) for (const k of KINDS) { const d = synthLoop(v.voice, k, v.redline, SR, rng(7)); let peak = 0, mean = 0; for (const x of d) { assert.ok(Number.isFinite(x), v.id + k); peak = Math.max(peak, Math.abs(x)); mean += x; } assert.ok(peak < 0.99, `${v.id} ${k} peak ${peak}`); assert.ok(Math.abs(mean / d.length) < 0.02, `${v.id} ${k} offset`); const r = rms(d); assert.ok(r > 0.1 && r < 0.26, `${v.id} ${k} level ${r}`); } });
test('audio: loops join without a click', () => { for (const v of VEHICLES) for (const k of KINDS) { const d = synthLoop(v.voice, k, v.redline, SR, rng(7)), step: number[] = []; for (let i = 1; i < d.length; i++) step.push(Math.abs(d[i] - d[i - 1])); step.sort((a, b) => a - b); assert.ok(Math.abs(d[0] - d[d.length - 1]) <= step[step.length - 2] * 1.02, `${v.id} ${k} seam`); } });
test('audio: loops are a whole number of engine cycles, so pitch follows rpm exactly', () => { for (const v of VEHICLES) { const n = synthLoop(v.voice, 'low', v.redline, SR, rng(1)).length; assert.ok(Math.abs(n - (SR * 120 * CYCLES) / loopRpm('low', v.redline)) <= 1); } });
test('audio: no two cars share a timbre, even with pitch set aside', () => { // same red line for all, so speed cannot be what separates them
  const T = VEHICLES.map(v => timbre(synthLoop(v.voice, 'high', 7000, SR, rng(3)))); let worst = 99, pair = ''; for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) { const d = Math.sqrt(T[a].reduce((s, x, i) => s + (x - T[b][i]) ** 2, 0) / BANDS.length); if (d < worst) { worst = d; pair = VEHICLES[a].id + '/' + VEHICLES[b].id; } } console.log(`closest pair ${pair}: ${worst.toFixed(1)} dB apart`); assert.ok(worst > 1.5, `${pair} only ${worst.toFixed(2)} dB apart`); });
test('audio: opening the throttle brightens the exhaust, closing it dulls it', () => { for (const v of VEHICLES) { const hi = timbre(synthLoop(v.voice, 'high', v.redline, SR, rng(3))), off = timbre(synthLoop(v.voice, 'overrun', v.redline, SR, rng(3))), top = (t: number[]) => t.slice(-4).reduce((a, b) => a + b) - t.slice(0, 5).reduce((a, b) => a + b); assert.ok(top(hi) > top(off), v.id); } });
test('audio: tunnel impulse decays and has unit energy', () => { const d = tunnelImpulse(SR, 1.7, rng(5)), h = d.length >> 1; let a = 0, b = 0; d.forEach((v, i) => (i < h ? (a += v * v) : (b += v * v))); assert.ok(Math.abs(a + b - 1) < 1e-3); assert.ok(a > b * 50); });
test('settings: v1.1 settings load with the new audio and shading options added', () => { const old: any = { ...DEFAULTS, master: 0.3, fx: 0.2, mute: true }; delete old.amb; delete old.ao; const s = sanitizeSettings(old); assert.equal(s.master, 0.3); assert.equal(s.fx, 0.2); assert.equal(s.mute, true); assert.equal(s.amb, DEFAULTS.amb); assert.equal(s.ao, false); });
