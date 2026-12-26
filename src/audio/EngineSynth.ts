/**
 * Original procedural engine synthesis. No recordings are used.
 *
 * One engine cycle is built from individual cylinder firings (order, spacing and which exhaust bank each one leaves by), then pushed
 * through pipe reflections and body resonances. Filters run around the loop until they settle, so every loop is seamless.
 * This file has no browser dependencies, which is why it can be unit-tested.
 */
export type Layout = 'i3' | 'i4' | 'b4' | 'i6' | 'v6' | 'b6' | 'v8cross' | 'v8flat' | 'v10' | 'v12';
export interface EngineVoice {
  layout: Layout;
  /** Exhaust body resonances in Hz, low to high, and how strongly each one speaks. */
  tone: [number, number, number]; mix: [number, number, number];
  /** Pipe length in metres and how much comes back from the open end. */
  pipe: number; echo: number;
  /** 0..1 each: combustion hardness, breath noise, idle lumpiness, induction level. */
  hard: number; breath: number; lump: number; intake: number; intakeHz: number;
  /** 0..1 each; zero means the car does not have it. */
  turbo: number; flutter: number; blower: number; pops: number; whine: number; electric: number; diesel?: number;
}
export type LoopKind = 'low' | 'high' | 'intake' | 'overrun';
interface Shot { at: number; bank: number; amp: number }
/** Firing angles as a fraction of the 720 degree cycle. Uneven bank order is what makes a cross-plane V8 burble. */
export const FIRING: Record<Layout, Shot[]> = (() => {
  const even = (n: number, banks: string, amp: (i: number) => number = () => 1) => Array.from({ length: n }, (_, i) => ({ at: i / n, bank: banks[i % banks.length] === 'R' ? 1 : 0, amp: amp(i) }));
  return {
    i3: even(3, 'L'), i4: even(4, 'L', i => (i % 2 ? 0.94 : 1)), b4: even(4, 'LLRR', i => [1, 0.8, 0.92, 0.7][i]), i6: even(6, 'LLLRRR', i => 1 - (i % 3) * 0.03), v6: even(6, 'LR', i => (i % 2 ? 0.82 : 1)), b6: even(6, 'LR', i => 1 - (i % 3) * 0.05),
    v8cross: even(8, 'LRLLRLRR', i => [1, 0.92, 0.96, 0.84, 1, 0.9, 0.98, 0.8][i]), v8flat: even(8, 'LR'), v10: even(10, 'LR', i => (i % 2 ? 0.88 : 1)), v12: even(12, 'LR'),
  };
})();
const BANK_DELAY: Record<Layout, number> = { i3: 0, i4: 0, b4: 0.0034, i6: 0.0004, v6: 0.0012, b6: 0.0009, v8cross: 0.0021, v8flat: 0.0003, v10: 0.0007, v12: 0.0002 };
export const CYCLES = 10;
/** The engine speeds each loop is recorded at. Playback bends pitch around these, and the two exhaust loops cross-fade. */
export const loopRpm = (kind: LoopKind, redline: number) => redline * (kind === 'low' ? 0.34 : kind === 'high' ? 0.82 : 0.55);

function resonate(x: Float32Array, y: Float32Array, f: number, q: number, gain: number, sr: number) {
  // band-pass biquad, run round the loop until the state repeats
  const w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr, a = Math.sin(w) / (2 * q), a0 = 1 + a, b0 = a / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - a) / a0, n = x.length; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { const v = b0 * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; if (pass) y[i] += v * gain; }
}
export function synthLoop(v: EngineVoice, kind: LoopKind, redline: number, sr: number, rnd: () => number): Float32Array {
  const rpm = loopRpm(kind, redline), cyc = (sr * 120) / rpm, n = Math.round(cyc * CYCLES), load = kind === 'overrun' ? 0.25 : 1, x = new Float32Array(n), shots = FIRING[v.layout], gap = cyc / shots.length, inlet = kind === 'intake';
  // combustion: a pressure pulse and a puff of turbulence for every firing
  const rise = Math.max(2, sr * (0.00016 + 0.0005 * (1 - v.hard)) * (inlet ? 1.9 : load < 1 ? 2.6 : 1)), wob = (load < 1 ? 0.34 : 0.12) + v.lump * 0.16, breath = v.breath * (inlet ? 1.5 : load < 1 ? 0.35 : 0.8), dn = Math.round(sr * 0.0032 * (inlet ? 2.4 : 1)), knock = (v.diesel || 0) * (inlet ? 0 : 1);
  for (let c = 0; c < CYCLES; c++) for (const s of shots) {
    const at = (c + s.at) * cyc + s.bank * BANK_DELAY[v.layout] * sr * (inlet ? 0.3 : 1) + (rnd() - 0.5) * gap * 0.05 * (1 + v.lump), amp = s.amp * (1 - wob / 2 + rnd() * wob) * (s.bank ? 0.88 : 1) * (inlet ? -1 : 1), i0 = Math.floor(at) + n, L = Math.ceil(rise * 9);
    for (let i = 0; i < L; i++) { const t = (i0 - n + i - at) / rise; if (t > 0) x[(i0 + i) % n] += amp * t * Math.exp(1 - t) * (1 - t * 0.34); }
    let lp = 0; for (let i = 0; i < dn * 4; i++) { lp += ((rnd() * 2 - 1) - lp) * 0.55; x[(i0 + i) % n] += amp * lp * breath * Math.exp(-i / dn); }
    if (knock) for (let i = 0; i < sr * 0.004; i++) x[(i0 + i) % n] += amp * knock * 0.7 * Math.sin((i / sr) * 6.2832 * 2350) * Math.exp(-i / (sr * 0.0009));
  }
  if (!inlet && v.echo > 0) { const D = Math.max(8, Math.round((sr * 2 * v.pipe) / 480)) % n; const src = x.slice(); for (let p = 0; p < 4; p++) for (let i = 0; i < n; i++) x[i] = src[i] - x[(i - D + n) % n] * v.echo; }
  const y = new Float32Array(n);
  if (inlet) { resonate(x, y, v.intakeHz, 1.6, 1.5, sr); resonate(x, y, v.intakeHz * 2.3, 2.2, 0.8, sr); resonate(x, y, v.intakeHz * 4.7, 1.5, 0.35 + v.breath * 0.5, sr); }
  else { const hi = kind === 'high' ? 2.3 : kind === 'low' ? 1.3 : 0.25, [a, b, c] = v.tone, m = v.mix; resonate(x, y, a, 1.1, m[0] * (kind === 'high' ? 0.8 : 1.15), sr); resonate(x, y, b, 1.7, m[1], sr); resonate(x, y, c, 1.4, m[2] * hi, sr); resonate(x, y, c * 2.6, 0.8, m[2] * hi * v.hard * 0.55, sr); for (let i = 0; i < n; i++) y[i] += x[i] * 0.12 * load; }
  let mean = 0; for (let i = 0; i < n; i++) mean += y[i]; mean /= n; let e = 0; for (let i = 0; i < n; i++) { y[i] -= mean; e += y[i] * y[i]; } let g = 1 / Math.sqrt(e / n + 1e-12);
  // gentle overload, harder for the angrier engines, then equal loudness so no car is simply turned up
  const drive = (load < 1 ? 0.45 : 0.6 + v.hard * 0.8) * g; mean = 0; for (let i = 0; i < n; i++) { y[i] = Math.tanh(y[i] * drive); mean += y[i]; } mean /= n; e = 0; for (let i = 0; i < n; i++) { y[i] -= mean; e += y[i] * y[i]; } g = 0.23 / Math.sqrt(e / n + 1e-12); let pk = 0; for (let i = 0; i < n; i++) { y[i] *= g; pk = Math.max(pk, Math.abs(y[i])); } if (pk > 0.98) for (let i = 0; i < n; i++) y[i] *= 0.98 / pk; return y;
}
/** Exponentially decaying noise with early slap-back: a concrete tube. */
export function tunnelImpulse(sr: number, seconds: number, rnd: () => number) { const n = Math.round(sr * seconds), d = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = 0.55 - 0.42 * (t / seconds); lp += ((rnd() * 2 - 1) - lp) * k; d[i] = lp * Math.exp((-5.2 * t) / seconds) * (t < 0.012 ? t / 0.012 : 1); } for (const [t, a] of [[0.021, 0.8], [0.034, -0.6], [0.052, 0.5], [0.083, -0.35]]) d[Math.round(t * sr)] += a; let e = 0; for (const v of d) e += v * v; const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= g; return d; }
