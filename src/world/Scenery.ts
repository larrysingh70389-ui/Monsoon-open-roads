import { hash2, rng, smooth } from '../core/math';
import { Geo, L, RGB, rgb } from './Geo';
import { BRIDGE, Edge, GROUND, ROAD, TUNNEL } from './RoadGenerator';
import { LAKE, coastX, regionAt } from './TerrainGenerator';
import { Collider, KERB, PAVE, type WorldData } from './WorldData';

type Kind = 'tower' | 'flats' | 'shops' | 'house' | 'hut' | 'depot' | 'factory' | 'boxes' | 'temple' | 'fuel' | 'festival' | 'lighthouse' | 'billboard' | 'gantry' | 'chai' | 'boat' | 'hay' | 'watertower' | 'turbine' | 'pylon' | 'monument' | 'signal' | 'lamp' | 'busstop' | 'curve' | 'pumphouse' | 'cart' | 'school' | 'mast';
export interface Item { k: Kind; x: number; y: number; z: number; a: number; w: number; d: number; h: number; q: number; big: boolean; t: number }

const C = Object.fromEntries(Object.entries({ white: 0xe9e4d8, cream: 0xe6d6b0, ochre: 0xd29a4a, pink: 0xd98f8a, mint: 0x9cc7ae, sky: 0x8fb5cf, terra: 0xb8603f, grey: 0x8b8d8c, dark: 0x2c2f33, steel: 0xa9b0b4, tile: 0xa84c30, straw: 0xb09660, yellow: 0xf0b429, red: 0xb3261e, blue: 0x2766a8, green: 0x2f7d4f, black: 0x15171a, concrete: 0x9d9a92, wood: 0x6b4a2e, orange: 0xe8762c, glassB: 0x7ea6b8, glassG: 0x86b0a0, glassD: 0x5f7485, laterite: 0x9a4b34, cloth: 0xc2185b, teal: 0x13847b }).map(([k, v]) => [k, rgb(v)])) as Record<string, RGB>;
const WALLS = [C.white, C.cream, C.ochre, C.pink, C.mint, C.sky, C.cream, C.white];

export const FESTIVAL = { x: 1080, z: 130 };
export const MEETS = [{ x: 0, z: 0, a: 0 }];

/** Things that used to be scenery you could drive through. Lamps on flyovers stay out: they stand behind the parapet. */
const SOLID_ANYWAY = new Set<Kind>(['gantry', 'fuel', 'busstop', 'cart']);
/** Collision shapes for a placed item: only the parts a car can reach, in the item's own axes. What is drawn is in emit(); the audit test compares the two. */
export function shapes(it: Item): Collider[] {
  const { w, d, h } = it, c = Math.cos(it.a), s = Math.sin(it.a), out: Collider[] = [], add = (u: number, v: number, r: number, hw: number, hd: number, y1: number, y0 = -3) => out.push({ x: it.x + u * c + v * s, z: it.z - u * s + v * c, r, hw, hd, c, s, y0: it.y + y0, y1: it.y + y1 }), box = (u: number, v: number, W: number, D: number, y1: number) => add(u, v, 0, W / 2, D / 2, y1), post = (u: number, v: number, r: number, y1: number) => add(u, v, r, 0, 0, y1);
  switch (it.k) {
    case 'house': box(0, 1.05, w, d + 2.1, h); break;
    case 'school': box(0, 0, w, d, h); for (let i = 0; i < 7; i++) post(-w / 2 + 1 + i * ((w - 2) / 6), d / 2 + 2, 0.2, 3); post(-w / 2 - 3, d / 2 + 4, 0.1, 9); break;
    case 'factory': box(0, 0, w, d, h); post(-w / 2 - 6, 0, 4, 9); break;
    case 'boxes': for (let i = 0; i < Math.floor(w / 12.6); i++) for (let j = 0; j < Math.floor(d / 2.7); j++) { const n = Math.floor(hash2(i + it.x, j + it.z) * 4); if (n) box(-w / 2 + 6.3 + i * 12.6, -d / 2 + 1.35 + j * 2.7, 12.1, 2.4, n * 2.6); } break;
    case 'fuel': for (const x of [-w / 3, w / 3]) { box(x, 0, 0.6, 0.6, 5); box(x, 2, 1, 0.7, 1.9); box(x, -2, 1, 0.7, 1.9); } box(0, -d / 2 - 3.5, 12, 5, 4); box(w / 2 + 2, d / 2, 0.4, 0.4, 8); break;
    case 'festival': box(0, 0, w + 1.5, d, h); for (const x of [-34, 34]) box(x, -2, 7, 7, 2.4); for (let i = 0; i < 9; i++) { const x = -48 + i * 12; if (Math.abs(x) >= 26) post(x, 6, 0.1, 7); } break;
    case 'lighthouse': post(0, 0, 3, h); break;
    case 'billboard': for (const x of [-w / 3, w / 3]) post(x, 0, 0.16, h); break;
    case 'gantry': for (const x of [-w / 2, w / 2]) post(x, 0, 0.2, h); break;
    case 'chai': box(0, -0.4, w, d - 1, 1.1); for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) post(x, d / 2, 0.08, 2.6); box(w * 0.8, d / 2, 2, 0.5, 0.5); break;
    case 'boat': box(0, 0.6, 2.1, 7, 1.3); break;
    case 'hay': post(0, 0, 2.15, 3); break;
    case 'pumphouse': box(0, 0, 3, 3, 2.4); post(4, 0, 1.6, 0.7); break;
    case 'watertower': for (const x of [-3, 3]) for (const z of [-3, 3]) box(x, z, 0.6, 0.6, 15); break;
    case 'turbine': post(0, 0, 1.6, h); break;
    case 'pylon': box(0, 0, 4.9, 4.9, h); break;
    case 'temple': box(0, 0, 10, 10, h); break;
    case 'mast': box(0, 0, 1.1, 1.1, h); break;
    case 'monument': post(0, 0, 8.9, 0.9); add(0, 0, 4, 0, 0, h, 0.9); break;
    case 'signal': post(0, 0, 0.16, h); break;
    case 'lamp': post(0, 0, 0.13, h); break;
    case 'curve': post(0, 0, 0.06, 1.3); break;
    case 'busstop': box(0, -0.9, w, 0.12, 2.4); box(0, -0.5, w - 1, 0.4, 0.5); break;
    case 'cart': box(0, 0, w, d, 1.2); break;
    default: box(0, 0, w, d, h);
  }
  return out;
}

export class Scenery {
  private bins = new Map<number, Item[]>();
  private solidBins = new Map<number, Collider[]>();
  private grid = new Map<number, Item[]>();
  private parks: [number, number][] = [];
  count = 0;
  static key = (cx: number, cz: number) => (cx + 64) * 256 + cz + 64;

  constructor(private w: WorldData) {
    this.city(); this.industry(); this.villages(); this.roadside(); this.landmarks(); this.piers();
  }
  items(cx: number, cz: number) { return this.bins.get(Scenery.key(cx, cz)) || []; }
  solids(cx: number, cz: number) { return this.solidBins.get(Scenery.key(cx, cz)) || []; }
  isPark(x: number, z: number) { return this.parks.some(p => Math.abs(p[0] - x) < 82 && Math.abs(p[1] - z) < 82); }
  blocked(x: number, z: number, r: number) {
    const l = this.grid.get(Scenery.key(Math.floor(x / 64), Math.floor(z / 64))); if (!l) return false;
    for (const b of l) { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.a), s = Math.sin(b.a), u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < b.w / 2 + r && Math.abs(v) < b.d / 2 + r) return true; }
    return false;
  }
  private free(x: number, z: number, w: number, d: number, a: number, road = 1.5) {
    const c = Math.cos(a), s = Math.sin(a);
    for (const [u, v] of [[0, 0], [w / 2, d / 2], [-w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2], [w / 2, 0], [-w / 2, 0], [0, d / 2], [0, -d / 2]]) { const X = x + u * c + v * s, Z = z - u * s + v * c; if (this.w.net.nearestDistance(X, Z) < road || this.blocked(X, Z, 0.8)) return false; }
    return true;
  }
  /** Local x is width, local z (facing the road) is depth. solid: 0 none, 1 whole footprint, or a pole radius. */
  private add(k: Kind, x: number, z: number, a: number, w: number, d: number, h: number, solid = 1, big = h > 7, t = 0, y?: number) {
    const base = y ?? this.w.terrainAt(x, z);
    const it: Item = { k, x, y: base, z, a, w, d, h, q: hash2(x * 7, z * 7), big, t };
    const push = <T,>(m: Map<number, T[]>, key: number, v: T) => { const l = m.get(key); l ? l.push(v) : m.set(key, [v]); };
    push(this.bins, Scenery.key(Math.floor(x / 256), Math.floor(z / 256)), it); this.count++;
    const R = Math.hypot(w, d) / 2;
    if (solid || SOLID_ANYWAY.has(k)) for (const c of shapes(it)) { const q = c.r || Math.hypot(c.hw, c.hd); for (let i = Math.floor((c.x - q) / 256); i <= Math.floor((c.x + q) / 256); i++) for (let j = Math.floor((c.z - q) / 256); j <= Math.floor((c.z + q) / 256); j++) push(this.solidBins, Scenery.key(i, j), c); }
    if (w > 2) for (let i = Math.floor((x - R) / 64); i <= Math.floor((x + R) / 64); i++) for (let j = Math.floor((z - R) / 64); j <= Math.floor((z + R) / 64); j++) push(this.grid, Scenery.key(i, j), it);
    return it;
  }

  private city() {
    const r = rng(4242);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const cx = 1300 + i * 200, cz = -400 + j * 200, dist = Math.hypot(cx - 1660, cz + 20);
      if ((i === 3 && j === 3) || (i === 0 && j === 4)) { this.parks.push([cx, cz]); this.add(i === 3 ? 'monument' : 'watertower', cx, cz, 0, 14, 14, 24); continue; }
      const core = dist < 260;
      for (let s = 0; s < 4; s++) { // four street frontages
        const a = (s * Math.PI) / 2, dx = Math.sin(a), dz = Math.cos(a); let u = -80;
        while (u < 74) {
          const w = Math.min(core ? 26 + r() * 14 : 17 + r() * 15, 80 - u), d = core ? 30 : 20 + r() * 7; if (w < 13) break;
          const m = u + w / 2, o = 85 - d / 2, x = cx + dx * o + dz * m, z = cz + dz * o - dx * m; u += w + (r() < 0.25 ? 7 : 1.5);
          if (Math.abs(m) > 80 - d && s % 2) continue; if (r() < 0.05) continue;
          if (!this.free(x, z, w - 1, d, a, 3)) continue;
          const p = r();
          if (core && p < 0.72) this.add('tower', x, z, a, w, d, 38 + r() * 78 * (1.15 - dist / 420), 1, true);
          else if (p < 0.5) this.add('flats', x, z, a, w, d, 13.6 + Math.floor(r() * (dist < 420 ? 9 : 5)) * 3.4, 1, true);
          else this.add('shops', x, z, a, w, d, 7 + Math.floor(r() * 3) * 3.5, 1, true);
        }
      }
    }
    // outskirts along the approach roads
    for (const e of this.w.net.edges) if (e.type === 'city' && /West|East/.test(e.name)) for (let s = 60; s < e.len - 60; s += 32) for (const side of [-1, 1]) this.along(e, s, side, 16, 'shops', 22, 15, 7 + (hash2(s, e.i) > 0.5 ? 3.5 : 0));
    for (const n of Object.values(this.w.net.nodes)) if (n.lights) for (let q = 0; q < 4; q++) { const a = (q * Math.PI) / 2, x = n.x + Math.cos(a + 0.785) * 16.2, z = n.z + Math.sin(a + 0.785) * 16.2; /* set back on the corner of the pavement */ this.add('signal', x, z, -a, 0.5, 0.5, 6, 0.16, false, q, n.y); }
    for (const n of Object.values(this.w.net.nodes)) if (n.round) this.add('monument', n.x, n.z, 0, 15, 15, 24, 8.8, true, 0, n.y);
    this.add('festival', FESTIVAL.x, FESTIVAL.z + 60, 0, 46, 16, 15, 1, true);
  }
  private along(e: Edge, s: number, side: number, gap: number, k: Kind, w: number, d: number, h: number, solid = 1, t = 0) {
    const i = Math.min(e.n - 2, Math.round((s / e.len) * (e.n - 1))); if (e.flag[i] !== GROUND) return null;
    const o = (e.hw + gap) * side, x = e.x[i] - e.tz[i] * o, z = e.z[i] + e.tx[i] * o, a = Math.atan2(e.tz[i] * side, -e.tx[i] * side); // local +z faces the road
    if (w > 2 && !this.free(x, z, w, d, a)) return null; const y = this.w.terrainAt(x, z); if (y < 2.6 || Math.abs(y - e.y[i]) > 7) return null;
    return this.add(k, x, z, a, w, d, h, solid, h > 7, t);
  }

  private industry() {
    const r = rng(77), put = (x: number, z: number, a: number, k: Kind, w: number, d: number, h: number) => { if (this.free(x, z, w, d, a, 4)) this.add(k, x, z, a, w, d, h, 1, true); };
    for (const [z, face] of [[-2205, Math.PI], [-1945, 0], [-1850, Math.PI], [-2300, 0]]) for (let x = 900; x < 2130; x += 74) { const p = r(); put(x + r() * 8, z + (face ? 1 : -1) * 10, face, p < 0.62 ? 'depot' : p < 0.8 ? 'boxes' : 'factory', p < 0.62 ? 56 : 44, p < 0.62 ? 32 : 26, p < 0.62 ? 10 + r() * 4 : 13); }
    for (let x = 900; x < 2130; x += 58) for (const z of [-2120, -2060]) { const p = r(); put(x, z, 0, p < 0.6 ? 'boxes' : 'depot', 38, p < 0.6 ? 14 : 24, 10); }
    for (let x = 960; x < 2100; x += 210) put(x, -2440, 0, 'boxes', 50, 14, 8);
    put(2300, -2230, 0, 'watertower', 10, 10, 24);
  }

  private villages() {
    const net = this.w.net, sites: [string, string, number, string, number][] = [ // a, b, position along, style, houses
      ['C1', 'C2', 0.22, 'hut', 13], ['C1', 'C2', 0.78, 'hut', 12], ['C2', 'C3', 0.16, 'hut', 14], ['C2', 'C3', 0.62, 'house', 18], ['C3', 'C4', 0.2, 'hut', 14], ['C3', 'C4', 0.82, 'hut', 12],
      ['J', 'S1', 0.18, 'house', 18], ['J', 'S1', 0.72, 'house', 14], ['J', 'S2', 0.55, 'house', 18], ['S1', 'S2', 0.2, 'house', 14], ['S2', 'S3', 0.45, 'house', 18], ['J', 'W', 0.5, 'house', 16], ['g25', 'S2', 0.55, 'house', 16],
      ['I4', 'g20', 0.5, 'house', 14], ['H', 'J', 0.8, 'house', 9], ['S1', 'D1', 0.5, 'house', 9], ['D1', 'S3', 0.45, 'house', 10], ['N1', 'I1', 0.6, 'house', 12],
    ];
    for (const [a, b, f, style, n] of sites) {
      const e = net.edgeBetween(a, b)!, r = rng(e.i * 100 + n); let s = f * e.len - n * 7;
      for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1; s += side > 0 ? 15 + r() * 8 : 0; const hut = style === 'hut' && r() < 0.55; this.along(e, s, side, 11 + r() * 5, hut ? 'hut' : 'house', 9 + r() * 5, 7.5 + r() * 2, hut ? 3.4 : r() < 0.3 ? 6.2 : 3.4); if (r() < 0.6) this.along(e, s + 6, side, 28 + r() * 16, hut ? 'hut' : 'house', 9 + r() * 4, 8, 3.4); }
      this.along(e, f * e.len + 46, 1, 8, 'chai', 4.5, 3, 3); this.along(e, f * e.len - 60, -1, 4, 'busstop', 5, 2, 2.8, 0);
      if (n > 13) this.along(e, f * e.len + n * 5, -1, 17, style === 'hut' ? 'house' : 'temple', 10, 10, 13); if (n > 15) this.along(e, f * e.len - n * 8, 1, 20, 'school', 30, 11, 7);
      for (let i = 0; i < 4; i++) this.along(e, f * e.len - 40 + i * 24, i % 2 ? 1 : -1, 7.5, 'cart', 2.6, 1.4, 1.6, 0);
    }
  }

  private roadside() {
    const net = this.w.net;
    for (const e of net.edges) {
      const cfg = ROAD[e.type], ds = e.len / (e.n - 1);
      if (cfg.lit) for (let s = 30, q = 0; s < e.len - 22; s += 36, q++) {
        const i = Math.round(s / ds), fl = e.flag[i]; if (fl === TUNNEL) continue; const side = q % 2 ? 1 : -1, o = (e.hw + (fl ? 0.25 : 1.6)) * side;
        this.add('lamp', e.x[i] - e.tz[i] * o, e.z[i] + e.tx[i] * o, Math.atan2(e.tz[i] * side, -e.tx[i] * side), 0.4, 0.4, 9, fl ? 0 : 0.15, false, 0, e.y[i]);
      }
      if (e.type === 'ghat') for (let i = 8; i < e.n - 8; i += 3) { // chevrons on the outside of tight bends
        const j = i + 4, cr = e.tx[i - 4] * e.tz[j] - e.tz[i - 4] * e.tx[j]; if (Math.abs(cr) < 0.55 || e.flag[i]) continue; const side = cr > 0 ? -1 : 1, o = (e.hw + 1.7) * side;
        this.add('curve', e.x[i] - e.tz[i] * o, e.z[i] + e.tx[i] * o, Math.atan2(e.tz[i] * side, -e.tx[i] * side), 0.8, 0.2, 1.5, 0, false, cr > 0 ? 1 : 0, e.y[i]);
      }
      if ((e.type === 'hwy' || e.type === 'exp') && e.len > 700) { this.along(e, 120, -1, 6, 'billboard', 9, 1, 9, 0.3, e.i % 3); this.along(e, e.len - 160, 1, 6, 'billboard', 9, 1, 9, 0.3, (e.i + 1) % 3); }
      if (e.type === 'exp' && e.len > 900 && !e.name.includes('Flyover')) for (const f of [0.08, 0.93]) { const i = Math.round(f * (e.n - 1)); if (e.flag[i] === GROUND) this.add('gantry', e.x[i], e.z[i], Math.atan2(e.tx[i], e.tz[i]), 2 * e.hw + 5, 0.4, 7.5, 0, true, 3, e.y[i]); }
      if (e.type === 'ghat' && e.len > 1000) this.along(e, 90, -1, 2.6, 'billboard', 4, 0.5, 4, 0.2, 4);
    }
    for (const [a, b, f] of [['C2', 'C3', 0.4], ['J', 'W', 0.22], ['S2', 'S3', 0.75], ['I6', 'W', 0.6], ['I5', 'E2', 0.5], ['C3', 'C4', 0.45]] as [string, string, number][]) { const e = net.edgeBetween(a, b)!; this.along(e, e.len * f, -1, 14, 'fuel', 22, 14, 6.5, 0); }
    // pylons marching across the plains
    let last = null; for (let i = 0; i < 26; i++) { const x = 300 + i * 118, z = 560 + i * 62 + 40 * Math.sin(i); if (x > 3300 || z > 3000) break; if (net.nearestDistance(x, z) > 8 && this.w.terrainAt(x, z) > LAKE.level) last = this.add('pylon', x, z, -0.48, 5, 5, 26, 1, true); } void last;
  }

  /** Where a bridge sample stands on the ground: one central pier, or twin columns on the pavements when a street runs below. */
  private columns(e: Edge, i: number): { x: number; z: number; r: number }[] {
    if (i % 5 !== 2) return []; const free = (x: number, z: number, pad: number) => { let ok = true; this.w.net.forEachNear(x, z, false, h => { if (h.e !== e && Math.abs(h.d) < h.e.hw + pad && h.y < e.y[i] - 3) ok = false; }); return ok; }, x = e.x[i], z = e.z[i];
    if (free(x, z, 1.5)) return [{ x, z, r: 1.05 }]; const o = 8.9; return [-1, 1].map(s => ({ x: x - e.tz[i] * o * s, z: z + e.tx[i] * o * s, r: 0.65 })).filter(c => free(c.x, c.z, 0.7));
  }
  private piers() { for (const e of this.w.net.edges) for (let i = 2; i < e.n - 1; i += 5) if (e.flag[i] === BRIDGE && e.flag[i + 1] === BRIDGE) for (const p of this.columns(e, i)) { const y0 = this.w.terrainAt(p.x, p.z); if (y0 < 1 || e.y[i] - y0 < 4) continue; const k = Scenery.key(Math.floor(p.x / 256), Math.floor(p.z / 256)), c: Collider = { x: p.x, z: p.z, r: p.r, hw: 0, hd: 0, c: 1, s: 0, y0: y0 - 2, y1: e.y[i] - 2.4 }, l = this.solidBins.get(k); l ? l.push(c) : this.solidBins.set(k, [c]); } }

  private landmarks() {
    const w = this.w, lx = coastX(-160) + 34; this.add('lighthouse', lx, -160, 0, 8, 8, 27, 1, true);
    for (let z = -2650; z < 2700; z += 74) { const q = hash2(z, 5); if (q < 0.55) continue; const x = coastX(z) + 22 + q * 14; if (w.net.nearestDistance(x, z) > 8 && w.terrainAt(x, z) > 0.6) this.add('boat', x, z, q * 9, 2.4, 8, 1.6, 0.9, false); }
    for (let i = 0; i < 60; i++) { const x = 300 + hash2(i, 1) * 2900, z = 1000 + hash2(i, 2) * 1900; if (regionAt(x, z) === 'plains' && w.net.nearestDistance(x, z) > 14 && w.terrainAt(x, z) > LAKE.level + 1.5 && !this.blocked(x, z, 4)) this.add(i % 5 ? 'hay' : 'pumphouse', x, z, hash2(i, 3) * 6, i % 5 ? 4.4 : 4, 4, 3.4, i % 5 ? 2 : 1, false); }
    for (let i = 0; i < 9; i++) { const z = 1050 + i * 190, x = -1130 + 150 * Math.sin(i * 1.9); if (w.net.nearestDistance(x, z) > 30) this.add('turbine', x, z, 0.5, 3, 3, 62, 1.6, true); }
    const v = w.net.nodes.V; for (let i = 0; i < 4; i++) if (w.net.nearestDistance(v.x + 17 + i * 6, v.z + 12) > 4) this.add('chai', v.x + 17 + i * 6, v.z + 12 - i, -1.4, 4.5, 3, 3); if (w.net.nearestDistance(v.x + 34, v.z - 18) > 5) this.add('mast', v.x + 34, v.z - 18, 0, 3, 3, 40, 1, true);
    const c = w.net.nodes.H; for (const [k, dx, dz, a, s, h] of [['temple', 26, -34, 0.6, 10, 13], ['temple', -30, -34, 0.6, 10, 13], ['chai', -26, 34, 2.4, 4, 3], ['chai', 30, 6, -1.2, 4, 3], ['house', 34, 36, 0.4, 11, 3.4], ['house', -38, -6, 1.9, 11, 3.4]] as [Kind, number, number, number, number, number][]) if (w.net.nearestDistance(c.x + dx, c.z + dz) > 7) this.add(k, c.x + dx, c.z + dz, a, s, s - 1, h);
  }

  emit(g: Geo, it: Item) {
    const { w, d, h, q } = it; g.at(it.x, it.y, it.z, it.a); const wall = WALLS[Math.floor(q * 97) % WALLS.length];
    switch (it.k) {
      case 'tower': {
        const gl = [C.glassB, C.glassG, C.glassD][Math.floor(q * 31) % 3], flat = q > 0.7; g.box(0, -1, 0, w, 9, d, C.concrete, L.shop, C.concrete);
        g.box(0, 8, 0, w * 0.86, h * 0.7, d * 0.86, flat ? wall : gl, flat ? L.flats : L.glass, C.concrete); g.box(0, 8 + h * 0.7, 0, w * 0.62, h * 0.3 - 8 > 3 ? h * 0.3 : 3, d * 0.62, flat ? C.concrete : gl, flat ? L.flats : L.glass, C.concrete);
        if (q > 0.45 && !flat) g.cyl(0, 8 + h, 0, 0.35, 0.1, 12, C.steel, 5); g.box(w * 0.32, 8 + h * 0.7, 0, 3, 2.4, 3, C.black); break;
      }
      case 'flats': {
        g.box(0, -1, 0, w, h + 1, d, wall, L.flats, C.concrete); g.box(0, h, 0, w + 0.3, 0.9, d + 0.3, wall, 0, C.concrete); g.box(-w / 4, h, -d / 5, 5, 3, 4, wall, 0, C.concrete);
        for (let i = 0; i < 2; i++) g.cyl(w / 5 + i * 2.4, h + 0.9, -d / 5, 0.95, 0.85, 1.9, C.black, 7); break;
      }
      case 'shops': {
        g.box(0, -1, 0, w, 4.4, d, wall, L.shop, C.concrete); g.box(0, 3.4, 0, w * 0.98, h - 3.4, d * 0.96, wall, L.old, C.concrete); const col = [C.red, C.blue, C.green, C.yellow, C.cloth, C.teal];
        for (let i = 0, n = Math.max(2, Math.round(w / 6)); i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n); g.box(x, 2.9, d / 2 + 0.25, w / n - 0.5, 0.95, 0.3, col[Math.floor(q * 50 + i * 2.3) % 6]); g.quad([x - w / n / 2 + 0.3, 2.5, d / 2 + 1.7], [x + w / n / 2 - 0.3, 2.5, d / 2 + 1.7], [x + w / n / 2 - 0.3, 2.9, d / 2], [x - w / n / 2 + 0.3, 2.9, d / 2], col[Math.floor(q * 70 + i * 1.7) % 6]); }
        g.cyl(-w / 4, h, 0, 0.9, 0.8, 1.7, C.black, 7); break;
      }
      case 'school': g.box(0, -1, 0, w, h + 1, d, C.cream, L.old, C.concrete); g.box(0, 2.9, d / 2 + 1.1, w, 0.25, 2.4, C.blue); for (let i = 0; i < 7; i++) g.box(-w / 2 + 1 + i * ((w - 2) / 6), -1, d / 2 + 2, 0.3, 3.9, 0.3, C.white); g.cyl(-w / 2 - 3, 0, d / 2 + 4, 0.08, 0.05, 9, C.steel, 5); break;
      case 'house': {
        const lat = q > 0.55; g.box(0, -1.2, 0, w, h + 1.2, d, lat ? C.laterite : wall, lat ? L.stone : L.old, C.concrete); g.gable(0, h, 0, w, 2.3, d, C.tile, L.tile, lat ? C.laterite : wall);
        g.quad([-w / 2, 2.1, d / 2 + 2.1], [w / 2, 2.1, d / 2 + 2.1], [w / 2, 2.8, d / 2], [-w / 2, 2.8, d / 2], C.tile, L.tile, w / 3, 0.8); for (const x of [-w / 2 + 0.3, 0, w / 2 - 0.3]) g.box(x, -1, d / 2 + 1.9, 0.16, 3.1, 0.16, C.wood); g.box(0, -1.2, d / 2 + 1, w, 1.4, 2, C.concrete); break;
      }
      case 'hut': g.box(0, -1, 0, w, 3.2, d, wall, 0, wall); g.box(0, 0, d / 2 + 0.02, 1.2, 2, 0.1, C.teal); g.gable(0, 2.2, 0, w, 2.7, d, C.straw, L.thatch, C.wood, 1.2); break;
      case 'depot': g.box(0, -1, 0, w, h - 1, d, q > 0.5 ? C.steel : C.sky, L.depot, C.steel); g.gable(0, h - 2, 0, w, 2.6, d, q > 0.6 ? C.steel : q > 0.3 ? C.teal : C.terra, L.metal, C.steel, 0.4); for (let i = -1; i < 2; i++) g.box(i * w * 0.28, -1, d / 2 + 0.05, 6, 6, 0.2, i ? C.blue : C.dark, L.metal); break;
      case 'factory': g.box(0, -1, 0, w, h, d, C.concrete, L.depot, C.grey); for (let i = 0; i < 4; i++) g.gable(-w / 2 + (i + 0.5) * (w / 4), h - 1, 0, w / 4 - 0.4, 3, d, C.steel, L.metal, C.grey, 0); for (let i = 0; i < 2; i++) { g.cyl(w / 2 - 5 - i * 6, h, -d / 4, 1.7, 1.1, 24, C.white, 10); g.cyl(w / 2 - 5 - i * 6, h + 20, -d / 4, 1.32, 1.24, 2.4, C.red, 10); } g.cyl(-w / 2 - 6, -1, 0, 4, 4, 10, C.steel, 12); break;
      case 'boxes': { const cl = [C.red, C.blue, C.teal, C.orange, C.steel, C.ochre]; for (let i = 0; i < Math.floor(w / 12.6); i++) for (let j = 0; j < Math.floor(d / 2.7); j++) { const n = Math.floor(hash2(i + it.x, j + it.z) * 4); for (let k = 0; k < n; k++) g.box(-w / 2 + 6.3 + i * 12.6, k * 2.6 - 0.1, -d / 2 + 1.35 + j * 2.7, 12.1, 2.55, 2.4, cl[Math.floor(hash2(i * 3 + k + it.x, j * 5 + it.z) * 6)], L.metal); } break; }
      case 'temple': {
        g.box(0, -1, 0, 10, 1.9, 10, C.concrete, L.stone); g.box(0, 0.9, -0.6, 6.4, 3.6, 6.4, C.cream, 0); g.box(0, 0.9, 3.4, 5, 0.3, 2.4, C.concrete); for (const x of [-2.2, 2.2]) g.cyl(x, 0.9, 4.2, 0.28, 0.24, 3.1, C.orange, 8); g.box(0, 4, 3.2, 5.6, 0.5, 2.8, C.orange);
        for (let i = 0; i < 7; i++) { const s = 5.6 * (1 - (i / 7) ** 1.5 * 0.82); g.box(0, 4.5 + i * 1.05, -0.6, s, 1, s, i % 2 ? C.white : [C.orange, C.cream, C.pink][Math.floor(q * 3)]); } g.cyl(0, 11.8, -0.6, 0.7, 0.1, 1.2, C.yellow, 8); g.cyl(0, 13, -0.6, 0.05, 0.05, 2.4, C.wood, 4); g.quad([0, 14.4, -0.6], [1.6, 14.7, -0.6], [1.6, 15.1, -0.6], [0, 15.4, -0.6], C.orange); g.quad([1.6, 14.7, -0.62], [0, 14.4, -0.62], [0, 15.4, -0.62], [1.6, 15.1, -0.62], C.orange); break;
      }
      case 'fuel': g.box(0, 5, 0, w, 1.1, d, C.white, 0, C.white); g.box(0, 5.15, 0, w + 0.1, 0.4, d + 0.1, C.orange); for (const x of [-w / 3, w / 3]) { g.box(x, 0, 0, 0.6, 5, 0.6, C.white); g.box(x, 0, 2, 1, 1.9, 0.7, C.orange); g.box(x, 0, -2, 1, 1.9, 0.7, C.teal); } g.box(0, 0, -d / 2 - 3.5, 12, 4, 5, C.white, L.old, C.concrete); g.box(w / 2 + 2, 0, d / 2, 0.4, 8, 0.4, C.steel); g.box(w / 2 + 2, 6, d / 2, 3, 3, 0.4, C.orange); break;
      case 'festival': {
        g.box(0, 0, 0, w, 1.3, d, C.black); const cl = [C.cloth, C.orange, C.yellow, C.teal]; for (const x of [-w / 2, w / 2]) for (let i = 0; i < 10; i++) g.box(x, i * 1.4, d / 2 - 1, 1.5, 1.4, 1.5, cl[i % 4]);
        g.box(0, 13, d / 2 - 1, w + 1.5, 2.6, 0.9, C.cloth); g.quad([-14, 13.1, d / 2 - 0.5], [14, 13.1, d / 2 - 0.5], [14, 15.5, d / 2 - 0.5], [-14, 15.5, d / 2 - 0.5], [1, 1, 1], L.sign0); g.box(0, 1.3, -d / 2 + 1, w - 6, 10, 0.6, C.dark); g.quad([-14, 2.6, -d / 2 + 1.4], [14, 2.6, -d / 2 + 1.4], [14, 10, -d / 2 + 1.4], [-14, 10, -d / 2 + 1.4], [1, 1, 1], L.sign0);
        for (let i = 0; i < 9; i++) { const x = -48 + i * 12; if (Math.abs(x) < 26) continue; g.cyl(x, 0, 6, 0.08, 0.05, 7, C.white, 5); g.box(x + 0.7, 4, 6, 1.3, 3, 0.05, cl[i % 4]); } for (const x of [-34, 34]) { g.box(x, 0, -2, 7, 2.4, 7, cl[x > 0 ? 0 : 3]); g.gable(x, 2.4, -2, 7, 2.4, 7, C.white, 0, C.white, 0.6); } break;
      }
      case 'lighthouse': for (let i = 0; i < 6; i++) g.cyl(0, i * 3.6 - 1, 0, 3 - i * 0.24, 3 - (i + 1) * 0.24, 3.6, i % 2 ? C.red : C.white, 14, 0, false); g.cyl(0, 20.6, 0, 2.4, 2.4, 0.4, C.dark, 14); g.cyl(0, 21, 0, 1.1, 1.1, 2.6, [3, 2.6, 1.6], 10); g.cyl(0, 23.6, 0, 1.6, 0.1, 1.6, C.red, 12); break;
      case 'billboard': { const s = w > 6 ? 1 : 0, y = s ? 4 : 1.4, H = h - y; for (const x of [-w / 3, w / 3]) g.box(x, -1, 0, 0.25, y + 1.4, 0.25, C.steel); g.box(0, y, -0.1, w, H, 0.15, C.dark); g.quad([-w / 2, y, 0.05], [w / 2, y, 0.05], [w / 2, y + H, 0.05], [-w / 2, y + H, 0.05], [1, 1, 1], L.sign0 + it.t); break; }
      case 'gantry': for (const x of [-w / 2, w / 2]) g.box(x, -1, 0, 0.35, h + 1, 0.35, C.steel); g.box(0, h - 0.4, 0, w, 0.35, 0.35, C.steel); for (const s of [-1, 1]) { const z = 0.25 * s; for (const x of [-4.4, 4.4]) g.quad([x - 3.4 * s, h - 2.2, z], [x + 3.4 * s, h - 2.2, z], [x + 3.4 * s, h + 0.7, z], [x - 3.4 * s, h + 0.7, z], [1, 1, 1], L.sign0 + 3); } break;
      case 'chai': g.box(0, -0.5, -0.4, w, 1.6, d - 1, C.teal); g.box(0, 1.1, -d / 2 + 0.2, w, 1.5, 0.12, C.wood); for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) for (const z of [-d / 2 + 0.2, d / 2]) g.box(x, -0.5, z, 0.1, 3.1, 0.1, C.wood); g.quad([-w / 2 - 0.4, 2.3, d / 2 + 0.7], [w / 2 + 0.4, 2.3, d / 2 + 0.7], [w / 2 + 0.4, 2.9, -d / 2], [-w / 2 - 0.4, 2.9, -d / 2], C.blue, L.metal, 2, 1.3); g.box(0, 2.5, d / 2 + 0.3, w * 0.9, 0.7, 0.06, C.yellow); g.box(w * 0.8, -0.4, d / 2, 2, 0.9, 0.5, C.wood); break;
      case 'boat': g.at(it.x, it.y + 0.2, it.z, it.a); { const col = [C.blue, C.teal, C.red, C.yellow][Math.floor(q * 40) % 4]; const s = [[-1, -3], [1, -3], [1.2, 0], [0.9, 2.6], [0, 4.4], [-0.9, 2.6], [-1.2, 0]]; for (let i = 0; i < 7; i++) { const a = s[i], b = s[(i + 1) % 7]; g.quad([b[0] * 0.6, -0.3, b[1] * 0.9], [a[0] * 0.6, -0.3, a[1] * 0.9], [a[0], 1, a[1]], [b[0], 1, b[1]], col); g.quad([a[0] * 0.6, -0.2, a[1] * 0.9], [b[0] * 0.6, -0.2, b[1] * 0.9], [b[0], 1, b[1]], [a[0], 1, a[1]], C.wood); } g.box(0, 0.6, -0.5, 2, 0.12, 0.5, C.wood); g.cyl(0, 0, 0.5, 0.07, 0.05, 3.6, C.wood, 5); } break;
      case 'hay': g.cyl(0, -0.3, 0, 2.1, 2.2, 1.7, C.straw, 10, L.thatch); g.cyl(0, 1.4, 0, 2.3, 0.15, 2, C.straw, 10, L.thatch); break;
      case 'pumphouse': g.box(0, -0.6, 0, 3, 3, 3, C.white, 0, C.concrete); g.cyl(4, -0.6, 0, 1.6, 1.6, 1.3, C.concrete, 12, L.stone); break;
      case 'watertower': { for (const x of [-3, 3]) for (const z of [-3, 3]) { g.box(x, -1, z, 0.6, 16, 0.6, C.concrete); } for (const y of [4, 9]) { g.box(0, y, 3, 6, 0.3, 0.3, C.concrete); g.box(0, y, -3, 6, 0.3, 0.3, C.concrete); } g.cyl(0, 14, 0, 3, 5.2, 2, C.white, 16); g.cyl(0, 16, 0, 5.2, 5.2, 4, C.white, 16); g.cyl(0, 20, 0, 5.2, 0.4, 2, C.sky, 16); break; }
      case 'turbine': g.cyl(0, -2, 0, 1.6, 0.8, h + 2, C.white, 10); g.box(0, h - 0.4, 0.6, 1.8, 1.8, 4.4, C.white); for (let i = 0; i < 3; i++) { const a = q * 6 + (i * Math.PI * 2) / 3; g.bar([0, h + 0.4, 3], [Math.cos(a) * 26, h + 0.4 + Math.sin(a) * 26, 3], 0.32, C.white); } break;
      case 'pylon': for (const x of [-2.4, 2.4]) for (const z of [-2.4, 2.4]) g.bar([x, -1, z], [x * 0.15, h, z * 0.15], 0.13, C.steel); for (const y of [16, 20, 24]) { g.bar([-5.5, y, 0], [5.5, y, 0], 0.13, C.steel); for (const x of [-5.4, 5.4]) g.cyl(x, y - 1.3, 0, 0.14, 0.14, 1.3, C.dark, 5); } for (let i = 0; i < 4; i++) { const y = i * 4, k = 2.4 * (1 - y / 30); g.bar([-k, y, k], [k * 0.85, y + 4, k * 0.85], 0.07, C.steel); g.bar([k, y, -k], [-k * 0.85, y + 4, -k * 0.85], 0.07, C.steel); } break;
      case 'mast': for (let i = 0; i < 8; i++) g.box(0, i * 5, 0, 1.1 - i * 0.1, 5, 1.1 - i * 0.1, i % 2 ? C.white : C.red); break;
      case 'monument': g.cyl(0, -0.5, 0, 9, 8, 1.4, C.concrete, 20, L.stone); g.cyl(0, 0.9, 0, 3.2, 2.6, 3, C.cream, 12, L.stone); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; g.bar([Math.cos(a) * 2.2, 3.6, Math.sin(a) * 2.2], [Math.cos(a) * 5.6, 15, Math.sin(a) * 5.6], 0.28, C.steel); g.bar([Math.cos(a) * 5.6, 15, Math.sin(a) * 5.6], [0, 23, 0], 0.24, C.yellow); } g.cyl(0, 11, 0, 0.3, 2.4, 2, C.teal, 14); g.cyl(0, 13, 0, 2.4, 0.3, 2, C.teal, 14); break;
      case 'signal': g.cyl(0, -0.2, 0, 0.1, 0.08, 4.6, C.yellow, 6); for (let i = 0; i < 4; i++) g.box(0, i * 0.9, 0, 0.24, 0.45, 0.24, i % 2 ? C.yellow : C.black); g.box(0, 4.1, 0, 0.5, 1.5, 0.5, C.black); break;
      case 'lamp': g.cyl(0, -0.4, 0, 0.12, 0.07, h + 0.4, C.steel, 6); g.bar([0, h, 0], [0, h + 0.45, 2.4], 0.05, C.steel); g.box(0, h + 0.33, 2.7, 0.36, 0.14, 0.9, C.steel); g.quad([-0.17, h + 0.32, 3.1], [-0.17, h + 0.32, 2.3], [0.17, h + 0.32, 2.3], [0.17, h + 0.32, 3.1], [1, 0.8, 0.5], 31); break;
      case 'busstop': g.box(0, 0, -0.9, w, 2.4, 0.1, C.steel); g.box(0, 2.4, 0, w + 0.4, 0.14, 2.2, C.blue); g.box(0, 0.4, -0.5, w - 1, 0.1, 0.4, C.wood); break;
      case 'curve': g.box(0, -0.4, 0, 0.08, 1, 0.08, C.steel); g.box(0, 0.6, 0, 0.75, 0.75, 0.05, C.yellow); for (const y of [0.62, 0.98]) { const s = it.t ? 1 : -1, u = y < 0.8 ? 0 : 0.36; void u; g.quad(s > 0 ? [-0.1, y, 0.04] : [-0.2, y, 0.04], s > 0 ? [0.1, y, 0.04] : [0.0, y, 0.04], y < 0.8 ? [0.1 + 0.15 * s, y + 0.36, 0.04] : [0.1 - 0.15 * s, y + 0.36, 0.04], y < 0.8 ? [-0.1 + 0.15 * s, y + 0.36, 0.04] : [-0.1 - 0.15 * s, y + 0.36, 0.04], C.black); } break;
      case 'cart': g.box(0, 0.7, 0, w, 0.12, d, C.wood); for (const x of [-0.9, 0.9]) for (const z of [-0.7, 0.7]) g.box(x, 0, z, 0.55, 0.55, 0.06, C.dark); for (const x of [-1.2, 1.2]) g.box(x, 0.8, 0, 0.06, 1.3, 0.06, C.wood); g.quad([-1.5, 2, 1], [1.5, 2, 1], [1.5, 2.3, 0], [-1.5, 2.3, 0], [C.cloth, C.orange, C.teal][Math.floor(q * 3)]); g.quad([1.5, 2, -1], [-1.5, 2, -1], [-1.5, 2.3, 0], [1.5, 2.3, 0], [C.cloth, C.orange, C.teal][Math.floor(q * 3)]); g.box(0, 0.82, 0, 2, 0.3, 1, C.green); g.box(0.4, 1.05, 0, 0.8, 0.2, 0.7, C.orange); break;
    }
  }
  /** Bridges, tunnels, rails and kerbs that follow the road inside one chunk. */
  roadworks(g: Geo, e: Edge, i: number, detail: boolean) {
    g.at(0, 0, 0); const j = i + 1, P = (k: number, o: number, y: number) => [e.x[k] - e.tz[k] * o, e.y[k] + y, e.z[k] + e.tx[k] * o], hw = e.hw, fl = e.flag[i] === e.flag[j] ? e.flag[i] : GROUND;
    const strip = (o0: number, y0: number, o1: number, y1: number, c: RGB, l = 0, u = 1, v = 1) => g.quad(P(i, o0, y0), P(j, o0, y0), P(j, o1, y1), P(i, o1, y1), c, l, u, v);
    if (fl === BRIDGE) {
      for (const s of [-1, 1]) { const a = (hw + 0.1) * s, b = (hw + 0.55) * s; if (s > 0) { strip(b, -1.7, b, 0.95, C.concrete, 8, 2, 1); strip(a, 0.95, a, 0, C.concrete); strip(b, 0.95, a, 0.95, C.white); } else { strip(b, 0.95, b, -1.7, C.concrete, 8, 2, 1); strip(a, 0, a, 0.95, C.concrete); strip(a, 0.95, b, 0.95, C.white); } }
      strip(-hw - 0.55, -1.7, hw + 0.55, -1.7, C.concrete);
      const cols = this.columns(e, i); for (const p of cols) { const y0 = this.w.terrainAt(p.x, p.z), H = e.y[i] - 1.6 - y0 + 2; if (H < 2.5) continue; g.at(p.x, y0 - 2, p.z, Math.atan2(e.tx[i], e.tz[i])); g.box(0, 0, 0, p.r * (cols.length > 1 || p.r < 1 ? 1.7 : 2), H, p.r * 1.6, C.concrete); if (p.r > 1) g.box(0, H - 1.2, 0, hw * 1.7, 1.2, 1.8, C.concrete); }
      if (cols.length && cols[0].r < 1) { g.at(e.x[i], e.y[i] - 2.7, e.z[i], Math.atan2(e.tx[i], e.tz[i])); g.box(0, 0, 0, 19, 1.1, 1.3, C.concrete); }
      return;
    }
    if (fl === TUNNEL) {
      const w = hw + 1, H = 5.4, wall = C.concrete;
      strip(-w, 0, -w, H * 0.6, wall, 8, 2, 1); strip(w, H * 0.6, w, 0, wall, 8, 2, 1); strip(-w, H * 0.6, -w * 0.62, H, C.grey); strip(w * 0.62, H, w, H * 0.6, C.grey); strip(-w * 0.62, H, w * 0.62, H, C.grey); strip(-w, 0.02, -hw, 0.02, C.grey); strip(hw, 0.02, w, 0.02, C.grey);
      for (const s of [-1, 1]) if (i % 2) { const o = w * 0.7 * s; g.quad(P(i, o - 0.25, H - 0.62), P(i, o + 0.25, H - 0.62), P(j, o + 0.25, H - 0.62), P(j, o - 0.25, H - 0.62), [1, 0.75, 0.4], 31); g.quad(P(i, o + 0.25, H - 0.62), P(i, o - 0.25, H - 0.62), P(j, o - 0.25, H - 0.62), P(j, o + 0.25, H - 0.62), [1, 0.75, 0.4], 31); }
      for (const end of [-1, 1]) { const k = end < 0 ? i : j, q = end < 0 ? i - 1 : j + 1; if (q >= 0 && q < e.n && e.flag[q] === TUNNEL) continue; g.at(e.x[k], e.y[k], e.z[k], Math.atan2(e.tx[k] * end, e.tz[k] * end)); const X = w + 9, T = 15;
        g.box(-(w + X) / 2, -3, 0, X - w, T + 3, 1.4, C.laterite, L.stone); g.box((w + X) / 2, -3, 0, X - w, T + 3, 1.4, C.laterite, L.stone); g.box(0, H, 0, 2 * w, T - H, 1.4, C.laterite, L.stone); g.box(0, T, 0, 2 * X + 0.8, 0.7, 2, C.concrete); g.box(0, H + 1.5, 0.75, 9, 1.8, 0.15, C.green); }
      return;
    }
    if (!detail) return;
    for (const s of [-1, 1]) { const r = s < 0 ? e.railL : e.railR; if (!(r[i] && r[j])) continue; const o = (hw + 0.7) * s;
      if (e.type === 'ghat') { // painted parapet stones
        const c = i % 2 ? C.white : C.yellow, a = o - 0.2, b = o + 0.2; strip(a, 0.72, a, -0.6, c); strip(b, -1.2, b, 0.72, c); strip(b, 0.72, a, 0.72, c);
      } else { strip(o, 0.45, o, 0.8, C.steel); strip(o, 0.8, o, 0.45, C.steel); g.at(e.x[i] - e.tz[i] * o, e.y[i], e.z[i] + e.tx[i] * o); g.box(0, -0.8, 0, 0.12, 1.5, 0.12, C.steel); g.at(0, 0, 0); } }
    if (e.type === 'city') { const near = Math.min(e.s[i], e.len - e.s[j]); if (near > 10) for (const s of [-1, 1]) { const a = hw * s, b = (hw + PAVE) * s; if (s > 0) { strip(b, KERB, a, KERB, C.concrete, 8, 2, 1); strip(a, KERB, a, -0.05, i % 2 ? C.yellow : C.black); } else { strip(a, KERB, b, KERB, C.concrete, 8, 2, 1); strip(a, -0.05, a, KERB, i % 2 ? C.yellow : C.black); } } }
    void smooth;
  }
}
