import { clamp } from '../core/math';
import type { WorldData } from '../world/WorldData';
import { GROUND } from '../world/RoadGenerator';

/** A drivable line through the road graph, resampled every 5 m, with a cornering-speed profile. */
export class Route {
  x: number[] = []; y: number[] = []; z: number[] = []; s: number[] = []; hw: number[] = []; k: number[] = []; len = 0; n = 0; static STEP = 5;
  constructor(w: WorldData, public nodes: string[], public loop = false, free?: [number, number][]) {
    const net = w.net, raw: [number, number, number, number][] = []; // x, y, z, half width
    if (free) for (let i = 0; i < free.length - 1; i++) { const [ax, az] = free[i], [bx, bz] = free[i + 1], m = Math.ceil(Math.hypot(bx - ax, bz - az) / 5); for (let k = 0; k < m; k++) { const X = ax + ((bx - ax) * k) / m, Z = az + ((bz - az) * k) / m; raw.push([X, w.terrainAt(X, Z), Z, 16]); } }
    else for (let i = 0; i < nodes.length - 1; i++) {
      const e = net.edgeBetween(nodes[i], nodes[i + 1]); if (!e) throw new Error(`no road ${nodes[i]}-${nodes[i + 1]}`); const f = e.a === nodes[i], A = net.nodes[nodes[i]], B = net.nodes[nodes[i + 1]], first = i === 0 && !loop, last = i === nodes.length - 2 && !loop, ca = A.round ? 24 : A.edges.length > 2 || loop ? 17 : 3, cb = B.round ? 24 : B.edges.length > 2 || loop ? 17 : 3;
      const seg: [number, number, number, number][] = []; for (let q = 0; q < e.n; q++) { const j = f ? q : e.n - 1 - q, d = f ? e.s[j] : e.len - e.s[j]; if ((d < ca && !first) || (e.len - d < cb && !last)) continue; seg.push([e.x[j], e.y[j], e.z[j], e.hw]); }
      const join = (p: typeof raw, N: typeof A, q: typeof raw) => { const a = p[p.length - 1], a0 = p[p.length - 2], b = q[0], b1 = q[1], d0 = Math.hypot(a[0] - a0[0], a[2] - a0[2]), d1 = Math.hypot(b1[0] - b[0], b1[2] - b[2]); for (const [X, Z] of net.junction(N, a[0], a[2], (a[0] - a0[0]) / d0, (a[2] - a0[2]) / d0, b[0], b[2], (b1[0] - b[0]) / d1, (b1[2] - b[2]) / d1)) p.push([X, N.y, Z, Math.min(a[3], b[3])]); };
      if (raw.length) join(raw, A, seg); raw.push(...seg); if (loop && i === nodes.length - 2) join(raw, B, raw);
    }
    if (loop) raw.push(raw[0]);
    let acc = 0; const cum = [0]; for (let i = 1; i < raw.length; i++) cum.push((acc += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][2] - raw[i - 1][2]))); this.len = acc; const n = Math.max(4, Math.round(acc / Route.STEP)); this.n = n + (loop ? 0 : 1);
    for (let i = 0, j = 0; i < this.n; i++) { const d = (i / n) * acc; while (j < cum.length - 2 && cum[j + 1] < d) j++; const f = clamp((d - cum[j]) / (cum[j + 1] - cum[j] || 1), 0, 1), a = raw[j], b = raw[j + 1]; this.x.push(a[0] + (b[0] - a[0]) * f); this.y.push(a[1] + (b[1] - a[1]) * f); this.z.push(a[2] + (b[2] - a[2]) * f); this.hw.push(a[3]); this.s.push(d); }
    // straighten towards a racing line, staying inside the road
    const ox = this.x.slice(), oz = this.z.slice(); if (!free) for (let it = 0; it < 70; it++) for (let i = loop ? 0 : 1; i < (loop ? this.n : this.n - 1); i++) { const a = this.i(i - 1), b = this.i(i + 1); let X = this.x[i] + ((this.x[a] + this.x[b]) / 2 - this.x[i]) * 0.5, Z = this.z[i] + ((this.z[a] + this.z[b]) / 2 - this.z[i]) * 0.5; const dx = X - ox[i], dz = Z - oz[i], d = Math.hypot(dx, dz), m = Math.max(0.5, this.hw[i] * 0.62 - 1); if (d > m) { X = ox[i] + (dx / d) * m; Z = oz[i] + (dz / d) * m; } this.x[i] = X; this.z[i] = Z; }
    for (let i = 0; i < this.n; i++) { const a = this.i(i - 2), b = this.i(i + 2), x0 = this.x[i] - this.x[a], z0 = this.z[i] - this.z[a], x1 = this.x[b] - this.x[i], z1 = this.z[b] - this.z[i], c = x0 * z1 - z0 * x1, l = Math.hypot(x0, z0) * Math.hypot(x1, z1) * Math.hypot(x0 + x1, z0 + z1); this.k.push(l > 1 ? (2 * c) / l : 0); } void GROUND;
  }
  i(i: number) { return this.loop ? ((i % this.n) + this.n) % this.n : clamp(i, 0, this.n - 1); }
  /** Speed limit per sample for a car with this much grip and braking. */
  profile(mu: number, vmax: number, down = 0, mass = 1400): Float32Array { const v = new Float32Array(this.n), g = 9.81; for (let i = 0; i < this.n; i++) { const k = Math.abs(this.k[i]); v[i] = Math.min(vmax, Math.sqrt((mu * g) / Math.max(k - (mu * down) / mass, 1e-4))); } const a = mu * g * 0.72, L = Route.STEP; for (let p = 0; p < 2; p++) for (let i = this.n - (this.loop ? 1 : 2); i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[this.i(i + 1)] ** 2 + 2 * a * L)); return v; }
  /** A brisk but human time for this car, from grip, braking and power. */
  estimate(c: { grip: number; vmax: number; down: number; mass: number; kw: number }) { const v = this.profile(c.grip * 0.82, (c.vmax / 3.6) * 0.96, c.down, c.mass); let u = 1, t = 0; for (let i = 0; i < this.n - (this.loop ? 0 : 1); i++) { const a = Math.min(c.grip * 9.81 * 0.6, (c.kw * 780) / (c.mass * Math.max(u, 5)) - 0.0004 * u * u); u = Math.min(v[i], Math.sqrt(u * u + 2 * Math.max(a, 0) * Route.STEP)); t += Route.STEP / Math.max(u, 3); } return t; }
  /** Nearest sample, searching around a hint so parallel hairpins are not confused. */
  nearest(x: number, z: number, hint = -1, span = 14) { let b = 0, m = Infinity; const lo = hint < 0 ? 0 : hint - span, hi = hint < 0 ? this.n - 1 : hint + span; for (let q = lo; q <= hi; q++) { const i = this.i(q), d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; if (d < m) { m = d; b = i; } } return { i: b, d: Math.sqrt(m) }; }
  dir(i: number) { const a = this.i(i), b = this.i(i + 1), p = a === b ? this.i(i - 1) : a, dx = this.x[b] - this.x[p], dz = this.z[b] - this.z[p], l = Math.hypot(dx, dz) || 1; return { x: dx / l, z: dz / l }; }
}
/** The next clear left or right within 320 m: how far, and which way (left is -1). Gentle bends are not worth saying. */
export function nextTurn(r: Route, i: number): { d: number; dir: number } | null {
  for (let j = i + 1; j < i + 64; j++) { if (!r.loop && j > r.n - 4) return null; const a = r.dir(r.i(j - 3)), b = r.dir(r.i(j + 4)), cross = a.x * b.z - a.z * b.x; if (Math.abs(cross) < 0.62 && a.x * b.x + a.z * b.z > 0) continue; return { d: Math.max(0, (j - i) * Route.STEP), dir: cross > 0 ? 1 : -1 }; } return null;
}
