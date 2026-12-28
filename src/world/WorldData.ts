import { clamp, hash2, noise, rng } from '../core/math';
import { BRIDGE, Edge, GROUND, RoadNetwork, TUNNEL } from './RoadGenerator';
import { HALF, LAKE, RegionId, cityMask, coastX, regionAt } from './TerrainGenerator';
import { Scenery } from './Scenery';

export const CHUNK = 256, CELL = 8, GRID = CHUNK / CELL + 1;
export const SURF = { road: 0, dirt: 1, gravel: 2, grass: 3, sand: 4 };
export const SURFACE = [
  { name: 'Tarmac', grip: 1, wet: 0.74, drag: 0.012, rough: 0 },
  { name: 'Dirt', grip: 0.76, wet: 0.82, drag: 0.03, rough: 0.035 },
  { name: 'Gravel', grip: 0.7, wet: 0.9, drag: 0.045, rough: 0.03 },
  { name: 'Grass', grip: 0.62, wet: 0.78, drag: 0.06, rough: 0.05 },
  { name: 'Sand', grip: 0.56, wet: 1.05, drag: 0.1, rough: 0.045 },
];
export interface Ground { y: number; nx: number; ny: number; nz: number; surf: number; edge: Edge | null; d: number; i: number }
export const newGround = (): Ground => ({ y: 0, nx: 0, ny: 1, nz: 0, surf: 0, edge: null, d: 0, i: 0 });
/** r > 0 is a cylinder; otherwise a rotated box. */
export interface Collider { x: number; z: number; r: number; hw: number; hd: number; c: number; s: number; y0: number; y1: number }
export type TreeKind = 0 | 1 | 2 | 3 | 4; // broadleaf, palm, teak, bush, bamboo
export interface Tree { k: TreeKind; x: number; y: number; z: number; s: number; a: number; t: number }

/** Raised city pavement: width beyond the carriageway, and height. The drawn kerb uses the same numbers. */
export const PAVE = 3.2, KERB = 0.16;
const key = (cx: number, cz: number) => (cx + 64) * 256 + cz + 64;

/** Everything about the world that does not need a screen: heights, surfaces, colliders and object placement. */
export class WorldData {
  net = new RoadNetwork();
  private tiles = new Map<number, Float32Array>();
  private trees = new Map<number, Tree[]>();
  private solids = new Map<number, Collider[]>();
  scenery: Scenery;
  /** Extra ground and obstacles, used only by the development proving ground. */
  overlay: ((x: number, z: number, y: number, o: Ground) => boolean) | null = null; extra: Collider[] | null = null;
  constructor() { this.scenery = new Scenery(this); }

  tile(cx: number, cz: number): Float32Array {
    const k = key(cx, cz); let t = this.tiles.get(k);
    if (!t) { t = new Float32Array(GRID * GRID); for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) t[j * GRID + i] = this.net.terrainHeight(cx * CHUNK + i * CELL, cz * CHUNK + j * CELL); this.tiles.set(k, t); }
    return t;
  }
  hasTile(cx: number, cz: number) { return this.tiles.has(key(cx, cz)); }
  get cached() { return this.tiles.size + this.trees.size + this.solids.size; }
  /** Forgets ground, tree and collider data far from the player. All of it can be worked out again, identically. */
  prune(cx: number, cz: number, r: number) { if (this.cached < 700) return; for (const m of [this.tiles, this.trees, this.solids] as Map<number, unknown>[]) for (const k of m.keys()) { const x = Math.floor(k / 256) - 64, z = (k % 256) - 64; if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) > r) m.delete(k); } }
  /** Same result as tile(), a few rows at a time. If something needs the tile sooner, tile() wins and this stops. */
  *tileSlices(cx: number, cz: number): Generator<void, void> { const k = key(cx, cz), t = new Float32Array(GRID * GRID); for (let j = 0; j < GRID; j++) { if (this.tiles.has(k)) return; for (let i = 0; i < GRID; i++) t[j * GRID + i] = this.net.terrainHeight(cx * CHUNK + i * CELL, cz * CHUNK + j * CELL); if (j % 4 === 3) yield; } this.tiles.set(k, t); }
  private tn = { x: 0, y: 1, z: 0 };
  terrainAt(x: number, z: number, n?: { x: number; y: number; z: number }) {
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK), t = this.tile(cx, cz), gx = (x - cx * CHUNK) / CELL, gz = (z - cz * CHUNK) / CELL;
    const i = Math.min(gx | 0, GRID - 2), j = Math.min(gz | 0, GRID - 2), fx = gx - i, fz = gz - j, k = j * GRID + i, a = t[k], b = t[k + 1], c = t[k + GRID], d = t[k + GRID + 1];
    let sx, sz, h; // triangles (a,c,b) and (b,c,d), matching the mesh
    if (fx + fz <= 1) { sx = b - a; sz = c - a; h = a + sx * fx + sz * fz; } else { sx = d - c; sz = d - b; h = d - sx * (1 - fx) - sz * (1 - fz); }
    if (n) { const nx = -sx / CELL, nz = -sz / CELL, m = 1 / Math.sqrt(nx * nx + 1 + nz * nz); n.x = nx * m; n.y = m; n.z = nz * m; }
    return h;
  }
  /** Highest drivable surface at or just above y: this is what lets cars pass under flyovers and through tunnels. */
  groundAt(x: number, z: number, y: number, o: Ground): Ground {
    if (this.overlay && this.overlay(x, z, y, o)) return o; const h = this.terrainAt(x, z, this.tn), top = y + 1.6; let best = -1e9, near = 99, cap = 99;
    o.edge = null; o.d = 99; let pave = -1e9, paveD = PAVE;
    this.net.forEachNear(x, z, false, q => {
      const d = Math.abs(q.d) - q.e.hw, fl = q.e.flag[q.i] || q.e.flag[q.i + 1];
      if (d < 0.5 && q.y <= top) {
        // square hits beat rounded segment ends, which only fill the wedge outside a bend
        const end = q.f === 0 || q.f === 1; if (end ? cap > 0 && Math.abs(q.d) < cap : cap > 0 || q.y > best) { best = q.y; o.edge = q.e; o.d = q.d; o.i = q.i; cap = end ? Math.abs(q.d) : 0; }
      }
      if (d > -0.02 && d < PAVE + 0.1 && q.e.type === 'city' && !fl && q.y <= top && Math.abs(q.y - y) < 3 && Math.min(q.e.s[q.i], q.e.len - q.e.s[q.i + 1]) > 10) { if (d < paveD) { paveD = d; pave = q.y + KERB * Math.min(1, (d + 0.02) / 0.22); } } // nearest strip wins, with a short ramp at the kerb
      if (!fl && d < near && Math.abs(q.y - y) < 6) near = d;
    });
    const hitE = o.edge as Edge | null; if (pave > -1e8 && (!hitE || Math.abs(o.d) > hitE.hw - 0.02)) { o.edge = null; o.y = pave; o.nx = 0; o.ny = 1; o.nz = 0; o.surf = SURF.road; return o; } if (hitE && (h > top || best > y - 3)) { // on a road: its smooth surface wins over the coarser terrain grid
      const e = hitE, i = o.i, sl = (e.y[i + 1] - e.y[i]) / (e.s[i + 1] - e.s[i]), m = 1 / Math.sqrt(1 + sl * sl);
      o.y = best; o.nx = -e.tx[i] * sl * m; o.ny = m; o.nz = -e.tz[i] * sl * m; o.surf = e.type === 'dirt' ? SURF.dirt : SURF.road; return o;
    }
    o.edge = null; o.y = h; o.nx = this.tn.x; o.ny = this.tn.y; o.nz = this.tn.z;
    const r = near < 99 && near < 2.5;
    o.surf = cityMask(x, z) > 0.6 ? SURF.road : r ? SURF.gravel : h < 3.6 && x < coastX(z) + 130 ? SURF.sand : SURF.grass;
    return o;
  }
  /** Is terrain cut away here for a tunnel mouth? */
  tunnelHole(x: number, z: number, h: number) {
    let hole = false; this.net.forEachNear(x, z, true, q => { if (!hole && (q.e.flag[q.i] === TUNNEL || q.e.flag[q.i + 1] === TUNNEL) && Math.abs(q.d) < q.e.hw + 5 && h < q.y + 13 && h > q.y - 6) hole = true; }); return hole;
  }

  treesIn(cx: number, cz: number): Tree[] { const t = this.trees.get(key(cx, cz)); if (t) return t; for (const _ of this.treeSlices(cx, cz)); return this.trees.get(key(cx, cz))!; }
  /** Plants a chunk a few trees at a time. If something needs them sooner, treesIn() finishes first and this stops. */
  *treeSlices(cx: number, cz: number): Generator<void, void> {
    const k = key(cx, cz); if (this.trees.has(k)) return; const out: Tree[] = [];
    const X = cx * CHUNK, Z = cz * CHUNK, r = rng(k * 7919 + 13), mid = regionAt(X + 128, Z + 128);
    const want: Record<RegionId, number> = { ghats: 230, plains: 60, coast: 85, city: 40, industrial: 26 };
    const n = want[mid];
    for (let i = 0; i < n; i++) {
      if (i % 24 === 23) { yield; if (this.trees.has(k)) return; }
      const x = X + r() * CHUNK, z = Z + r() * CHUNK, a = r() * 6.28, q = r(), p = r(), reg = regionAt(x, z);
      const clump = noise(x / 70, z / 70); if (reg === 'plains' && clump < 0.05 && p < 0.8) continue; if (reg === 'ghats' && clump < -0.45) continue;
      const y = this.terrainAt(x, z, this.tn); if (y < 2.2 || this.tn.y < 0.74 || Math.abs(x) > HALF || Math.abs(z) > HALF) continue;
      if ((x - LAKE.x) ** 2 + (z - LAKE.z) ** 2 < (LAKE.r + 45) ** 2 && y < LAKE.level + 0.8) continue;
      const rd = this.net.nearestDistance(x, z); if (rd < 4.5) continue;
      if (reg === 'city' && !this.scenery.isPark(x, z)) continue;
      if (this.scenery.blocked(x, z, 3.5)) continue;
      let kind: TreeKind = 0, s = 0.8 + q * 0.7;
      if (reg === 'coast') kind = x < coastX(z) + 420 || p < 0.55 ? 1 : p < 0.85 ? 0 : 3;
      else if (reg === 'ghats') { kind = p < 0.5 ? 0 : p < 0.78 ? 2 : p < 0.9 ? 3 : 4; s *= 1.12; }
      else if (reg === 'plains') kind = p < 0.55 ? 0 : p < 0.7 ? 1 : p < 0.9 ? 3 : 4;
      else kind = p < 0.75 ? 0 : 1;
      if (kind === 3) s *= 0.8;
      out.push({ k: kind, x, y: y - 0.15, z, s, a, t: 0.82 + hash2(x * 10, z * 10) * 0.32 });
    }
    // trees along country roads
    for (const e of this.net.edges) if (e.type === 'hwy') for (let i = 6; i < e.n - 6; i += 4) {
      const side = i % 8 ? 1 : -1; if (e.flag[i] || hash2(e.i, i) < 0.42) continue; const o = (e.hw + 5 + hash2(i, e.i) * 4) * side, x = e.x[i] - e.tz[i] * o, z = e.z[i] + e.tx[i] * o;
      if (x < X || x >= X + CHUNK || z < Z || z >= Z + CHUNK) continue; const y = this.terrainAt(x, z, this.tn); if (y < 2.2 || this.tn.y < 0.8 || this.net.nearestDistance(x, z) < 4 || this.scenery.blocked(x, z, 3)) continue;
      out.push({ k: x < -1900 ? 1 : 0, x, y: y - 0.15, z, s: 0.95 + hash2(i * 3, e.i) * 0.5, a: i, t: 0.95 });
    }
    this.trees.set(k, out);
  }

  collidersIn(cx: number, cz: number): Collider[] {
    const k = key(cx, cz); let l = this.solids.get(k);
    if (!l) { l = this.scenery.solids(cx, cz).slice(); for (const t of this.treesIn(cx, cz)) if (t.k !== 3) l.push({ x: t.x, z: t.z, r: t.k === 1 ? 0.28 : 0.42 * t.s, hw: 0, hd: 0, c: 1, s: 0, y0: t.y - 2, y1: t.y + 7 }); this.solids.set(k, l); }
    return l;
  }
  forSolids(x: number, z: number, r: number, fn: (c: Collider) => void) {
    if (this.extra) for (const c of this.extra) { const q = r + (c.r || c.hw + c.hd); if ((c.x - x) ** 2 + (c.z - z) ** 2 < q * q) fn(c); }
    const m = r + 2.5; for (let a = Math.floor((x - m) / CHUNK); a <= Math.floor((x + m) / CHUNK); a++) for (let b = Math.floor((z - m) / CHUNK); b <= Math.floor((z + m) / CHUNK); b++) {
      const l = this.collidersIn(a, b); for (let i = 0; i < l.length; i++) { const c = l[i], q = r + (c.r || c.hw + c.hd); const dx = c.x - x, dz = c.z - z; if (dx * dx + dz * dz < q * q) fn(c); }
    }
  }
  /** A safe pose on the nearest road. */
  nearestRoadPose(x: number, z: number, hx = 0, hz = 1) {
    let m = Infinity, R = { x: 0, y: 0, z: 0, yaw: 0, edge: this.net.edges[0], i: 0 };
    for (const e of this.net.edges) for (let i = 4; i < e.n - 4; i += 2) { const d = (e.x[i] - x) ** 2 + (e.z[i] - z) ** 2; if (d < m && e.flag[i] !== BRIDGE) { m = d; const f = e.tx[i] * hx + e.tz[i] * hz >= 0 ? 1 : -1, o = -Math.min(2.4, e.hw * 0.42) * f; R = { x: e.x[i] - e.tz[i] * o, y: e.y[i], z: e.z[i] + e.tx[i] * o, yaw: Math.atan2(e.tx[i] * f, e.tz[i] * f), edge: e, i }; } }
    return R;
  }
  isGround = (e: Edge, i: number) => e.flag[i] === GROUND;
  clampToWorld(x: number, z: number) { return { x: clamp(x, -HALF + 80, HALF - 80), z: clamp(z, -HALF + 80, HALF - 80) }; }
}
