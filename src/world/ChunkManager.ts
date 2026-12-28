import * as THREE from 'three';
import { clamp, hash2, rng, smooth } from '../core/math';
import { Materials, U } from '../rendering/Materials';
import { Geo } from './Geo';
import { BRIDGE, ROAD, RoadType, TUNNEL } from './RoadGenerator';
import { HALF, LAKE, cityMask, ghatX, industrialMask } from './TerrainGenerator';
import { cardSizes, cardGeometry, grassGeometry, treeGeometry } from './Trees';
import { CELL, CHUNK, GRID, Tree, WorldData } from './WorldData';

const LAYER: Record<RoadType, number> = { hwy: 0, exp: 1, ghat: 2, city: 3, ind: 3, dirt: 4, strip: 6 };
const N = CHUNK / CELL;
interface TreeSet { im: any; mats: Float32Array; near: Uint8Array; list: Tree[] }
/** `base` is the ground and road: chunks at different distances share the same coarse version, so it is handed on instead of rebuilt. */
interface Chunk { base: any[] | null; M: number; cx: number; cz: number; lod: number; gen: number; m: Materials; g: any; geos: any[]; trees: TreeSet[]; /** Highest point of anything in it. */ top: number }
type Job = { cx: number; cz: number; lod: number; d: number };
const ZERO = new Float32Array(16);

export class ChunkManager {
  group = new THREE.Group(); chunks = new Map<number, Chunk>(); radius = 5; treeRing = 3; nearDist = 90; grassOn = true; shadows = true; treeDensity = 1;
  private segs = new Map<number, [number, number][]>(); private nodesIn = new Map<number, string[]>();
  private idx: any[] = []; private treeGeo: any[][] = []; private grass = grassGeometry(); private card = cardGeometry(); private far: any; private ccx = 1e9; private ccz = 1e9; private queue: Job[] = []; private job: { q: Job; run: Generator<void, Chunk> } | null = null; private gen = 0; private old: Materials[] = []; private pools: { im: any; n: number }[] = []; private static CAP = 420;
  buildMs = 0; worst = 0; private hx = 0; private hz = 0; private sx = 1e9; private sz = 1e9; private m4 = new THREE.Matrix4(); private c3 = new THREE.Color();

  constructor(private w: WorldData, private m: Materials) {
    const K = (x: number, z: number) => this.key(Math.floor(x / CHUNK), Math.floor(z / CHUNK));
    for (const e of w.net.edges) for (let i = 0; i < e.n - 1; i++) { const k = K((e.x[i] + e.x[i + 1]) / 2, (e.z[i] + e.z[i + 1]) / 2); let l = this.segs.get(k); if (!l) this.segs.set(k, l = []); l.push([e.i, i]); }
    for (const n of Object.values(w.net.nodes)) { const k = K(n.x, n.z); let l = this.nodesIn.get(k); if (!l) this.nodesIn.set(k, l = []); l.push(n.id); }
    for (let lod = 0; lod < 3; lod++) this.idx.push(this.makeIndex(N >> lod, null));
    for (let k = 0; k < 5; k++) this.treeGeo.push([treeGeometry(k, true), treeGeometry(k, false)]);
    for (let k = 0; k < 5; k++) { const im = new THREE.InstancedMesh(this.treeGeo[k][0], m.tree, ChunkManager.CAP); im.count = 0; im.frustumCulled = false; im.matrixAutoUpdate = false; im.setColorAt(0, new THREE.Color(1, 1, 1)); this.pools.push({ im, n: 0 }); this.group.add(im); }
    this.buildFar();
  }

  /** Grid triangles plus a skirt that hides cracks between detail levels. Vertex layout: grid first, then the four skirt edges. */
  private makeIndex(n: number, keep: ((i: number, j: number, t: number) => boolean) | null) {
    const ix: number[] = [], s = n + 1; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * s + i, b = a + 1, c = a + s, d = c + 1; if (!keep || keep(i, j, 0)) ix.push(a, c, b); if (!keep || keep(i, j, 1)) ix.push(b, c, d); }
    let q = s * s; const edge = (f: (t: number) => number, flip: boolean) => { for (let t = 0; t < n; t++) { const a = f(t), b = f(t + 1), c = q + t, d = q + t + 1; flip ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d); } q += s; };
    edge(t => t, true); edge(t => n * s + t, false); edge(t => t * s, false); edge(t => t * s + n, true);
    return new THREE.BufferAttribute(new Uint16Array(ix), 1);
  }
  private mix(x: number, z: number, h: number, near: number, o: Uint8Array, k: number) {
    const c = cityMask(x, z), ind = industrialMask(x, z), g = (x - ghatX(z)) / 620, park = c > 0.5 && this.w.scenery.isPark(x, z), lake = Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 120 ? smooth(LAKE.level + 0.6, LAKE.level + 2.5, h) : 1;
    o[k] = 255 * smooth(1.35, 1.75, g) * (1 - c) * (1 - ind) * (1 - smooth(2900, 3150, Math.max(Math.abs(z), x))) * lake * smooth(5, 9, near);
    o[k + 1] = 255 * (park ? 0 : Math.max(smooth(0.8, 0.98, c), smooth(0.75, 0.98, ind) * 0.75)); o[k + 2] = 255 * (1 - smooth(1.5, 7, near)); o[k + 3] = 255 * clamp(Math.exp(-g * g * 0.8) * 1.15, 0, 1);
  }
  private *terrain(cx: number, cz: number, lod: number): Generator<void, any> {
    // each height tile is worked out in its own slice; the normals need the four neighbours too
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (!this.w.hasTile(cx + a, cz + b)) yield* this.w.tileSlices(cx + a, cz + b);
    const w = this.w, st = 1 << lod, n = N >> lod, s = n + 1, X = cx * CHUNK, Z = cz * CHUNK, t = w.tile(cx, cz), tot = s * s + 4 * s, p = new Float32Array(tot * 3), nr = new Int8Array(tot * 3), mx = new Uint8Array(tot * 4), sky = new Uint8Array(tot), step = CELL * st;
    const H = (i: number, j: number) => (i >= 0 && j >= 0 && i < GRID && j < GRID ? t[j * GRID + i] : w.terrainAt(X + (i < 0 || i >= GRID ? i * CELL : Math.min(i * CELL, CHUNK - 0.01)), Z + (j < 0 || j >= GRID ? j * CELL : Math.min(j * CELL, CHUNK - 0.01)))); let tunnel = false;
    for (const q of this.segs.get(this.key(cx, cz)) || []) if (w.net.edges[q[0]].flag[q[1]] === TUNNEL) tunnel = true;
    for (let j = 0; j < s; j++) { if (j && j % 3 === 0) yield; for (let i = 0; i < s; i++) {
      const a = i * st, b = j * st, k = j * s + i, x = X + a * CELL, z = Z + b * CELL, nx = H(a - 1, b) - H(a + 1, b), nz = H(a, b - 1) - H(a, b + 1), m = 127 / Math.hypot(nx, 2 * CELL, nz), near = w.net.nearestDistance(x, z);
      let h = t[b * GRID + a]; if (lod && near < step * 1.2) h -= 0.35 * lod + 0.1; p[k * 3] = x; p[k * 3 + 1] = h; p[k * 3 + 2] = z; nr[k * 3] = nx * m; nr[k * 3 + 1] = 2 * CELL * m; nr[k * 3 + 2] = nz * m; this.mix(x, z, h, near, mx, k * 4);
      // baked: how much sky this spot sees, from how far the ground around it stands above it. True at any hour, so sun and weather stay live
      const y0 = t[b * GRID + a], up2 = (H(a - 2, b) + H(a + 2, b) + H(a, b - 2) + H(a, b + 2)) / 4 - y0, up5 = (H(a - 5, b) + H(a + 5, b) + H(a, b - 5) + H(a, b + 5)) / 4 - y0; sky[k] = 255 * clamp(1 - Math.max(0, up2) / 16 * 0.42 - Math.max(0, up5) / 40 * 0.62, 0.5, 1);
    } }
    yield;
    let q = s * s; for (const f of [(u: number) => u, (u: number) => n * s + u, (u: number) => u * s, (u: number) => u * s + n]) for (let u = 0; u < s; u++, q++) { const a = f(u); p[q * 3] = p[a * 3]; p[q * 3 + 1] = p[a * 3 + 1] - 6 * st; p[q * 3 + 2] = p[a * 3 + 2]; for (let c = 0; c < 3; c++) nr[q * 3 + c] = nr[a * 3 + c]; for (let c = 0; c < 4; c++) mx[q * 4 + c] = mx[a * 4 + c]; sky[q] = sky[a]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3, true)); g.setAttribute('mixw', new THREE.BufferAttribute(mx, 4, true)); g.setAttribute('sky', new THREE.BufferAttribute(sky, 1, true));
    if (tunnel) { const open = new Uint8Array(n * n * 2); for (let j = 0; j < n; j++) { if (j % 4 === 3) yield; for (let i = 0; i < n; i++) for (let u = 0; u < 2; u++) { const f = u ? 0.67 : 0.33, x = X + (i + f) * step, z = Z + (j + f) * step; if (w.tunnelHole(x, z, w.terrainAt(x, z))) open[(j * n + i) * 2 + u] = 1; } } g.setIndex(this.makeIndex(n, (i, j, u) => !open[(j * n + i) * 2 + u])); } else g.setIndex(this.idx[lod]);
    g.computeBoundingSphere(); return g;
  }

  private roads(cx: number, cz: number, lod: number) {
    const segs = this.segs.get(this.key(cx, cz)), nodes = this.nodesIn.get(this.key(cx, cz)); if (!segs && !nodes) return null;
    const p: number[] = [], n: number[] = [], r: number[] = [], ix: number[] = [], up = lod ? 0.12 + lod * 0.1 : 0, net = this.w.net;
    let pe = -1, pi = -9; const row = (e: any, i: number, L: number) => { const t = e.type === 'dirt' ? 0.9 : 0, w = e.hw + t; for (const s of [-1, 0, 1]) { p.push(e.x[i] - e.tz[i] * w * s, e.y[i] + up + (s ? 0 : 0.05), e.z[i] + e.tx[i] * w * s); n.push(0, 1, 0); r.push(0.5 + s * 0.5, e.s[i], L); } };
    for (const [ei, i] of segs || []) {
      const e = net.edges[ei], ra = net.nodes[e.a].r * 0.55, rb = net.nodes[e.b].r * 0.55; if (e.s[i + 1] < ra || e.s[i] > e.len - rb) continue; if (lod > 1 && e.flag[i] === TUNNEL && e.flag[i + 1] === TUNNEL) continue;
      const L = LAYER[e.type] + 0.25 + (ROAD[e.type].lit && e.flag[i] !== TUNNEL ? 0.5 : 0); if (pe !== ei || pi !== i - 1) row(e, i, L); row(e, i + 1, L); pe = ei; pi = i; const k = p.length / 3 - 6; ix.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4, k + 2, k + 5, k + 4);
    }
    for (const id of nodes || []) { const nd = net.nodes[id], dirt = nd.edges.every(q => net.edges[q].type === 'dirt'), k = p.length / 3, seg = nd.round ? 36 : 18, L = (dirt ? 4 : 5) + 0.25; if (nd.edges.length < 2) continue; p.push(nd.x, nd.y + up + 0.07, nd.z); n.push(0, 1, 0); r.push(0.5, nd.z % 12, L); for (let i = 0; i <= seg; i++) { const a = (i / seg) * 6.2832, c = Math.cos(a) * nd.r, s = Math.sin(a) * nd.r; p.push(nd.x + c, nd.y + up + 0.05, nd.z + s); n.push(0, 1, 0); r.push(dirt ? 0.5 + c / nd.r * 0.44 : c / 12, nd.z % 12 + s, L); if (i) ix.push(k, k + i + 1, k + i); } }
    if (!ix.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('rd', new THREE.Float32BufferAttribute(r, 3)); g.setIndex(ix); g.computeBoundingSphere(); return g;
  }

  /** Builds one chunk in small slices so no single frame pays for all of it. */
  private *build(cx: number, cz: number, lod: number): Generator<void, Chunk> {
    const w = this.w, m = this.m, g = new THREE.Group(), geos: any[] = [], old = this.chunks.get(this.key(cx, cz)), reuse = !!old && !!old.base && old.gen === this.gen && old.M === Math.min(lod, 2); let base: any[] | null = null; const trees: TreeSet[] = [], M = Math.min(lod, 2), add = (geo: any, mat: any, cast: boolean, rec: boolean) => { const o = new THREE.Mesh(geo, mat); o.castShadow = cast && this.shadows; o.receiveShadow = rec && this.shadows; o.matrixAutoUpdate = false; g.add(o); geos.push(geo); return o; };
    try {
      if (!reuse) { base = [add(yield* this.terrain(cx, cz, M), m.terrain, false, lod < 2)]; yield; const rd = this.roads(cx, cz, M); if (rd) base.push(add(rd, m.road, false, lod < 2)); geos.length = 0; yield; }
      const b = new Geo(); let n = 0; for (const it of w.scenery.items(cx, cz)) if (lod < 2 || (it.big && (lod < 3 || it.h > 9))) { w.scenery.emit(b, it); if (++n % 8 === 0) yield; }
      for (const [ei, i] of this.segs.get(this.key(cx, cz)) || []) { const e = w.net.edges[ei]; if (lod < 2 || e.flag[i] === BRIDGE || (lod < 3 && e.flag[i] === TUNNEL)) w.scenery.roadworks(b, e, i, lod < 2); if (++n % 10 === 0) yield; }
      yield; if (!b.empty) { add(b.build(), m.building, lod < 2, lod < 1); yield; }
      if (lod <= this.treeRing) {
        const by: Tree[][] = [[], [], [], [], []], all = (yield* w.treeSlices(cx, cz), w.treesIn(cx, cz)); yield; if (lod < 2) all.forEach((t, i) => { if (hash2(i, cx) <= this.treeDensity) by[t.k].push(t); });
        const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
        if (lod >= 2) { // half a kilometre away a tree is a few pixels: one picture each, all kinds in a single draw
          const l = all.filter((t, i) => !(i % 2 || t.k === 3 || hash2(i, cx) > this.treeDensity)); if (l.length) { const im = new THREE.InstancedMesh(this.card, m.treeCard, l.length); q.identity(); const CARD = cardSizes(); l.forEach((t, i) => { const s = t.s * 1.3; mt.compose(ps.set(t.x, t.y, t.z), q, sc.set(CARD[t.k][0] * s, CARD[t.k][1] * s, 1)); im.setMatrixAt(i, mt); im.setColorAt(i, col.setRGB(Math.min(t.t, 1.6), t.k / 5, 0)); }); im.matrixAutoUpdate = false; im.boundingSphere = new THREE.Sphere(new THREE.Vector3((cx + 0.5) * CHUNK, this.midY(cx, cz), (cz + 0.5) * CHUNK), 260); g.add(im); }
        } else for (let k = 0; k < 5; k++) { const l = by[k]; if (!l.length) continue; const im = new THREE.InstancedMesh(this.treeGeo[k][1], m.treeFar, l.length); l.forEach((t, i) => { const s = t.s; mt.compose(ps.set(t.x, t.y, t.z), q.setFromAxisAngle(Y, t.a), sc.set(s, s, s)); im.setMatrixAt(i, mt); im.setColorAt(i, col.setRGB(t.t * 1.02, t.t, t.t * 0.9)); }); im.matrixAutoUpdate = false; im.computeBoundingSphere(); g.add(im); if (lod === 0) trees.push({ im, mats: im.instanceMatrix.array.slice(), near: new Uint8Array(l.length), list: l }); yield; }
      }
      if (lod === 0 && this.grassOn) {
        const r = rng(cx * 91 + cz * 17), pts: number[][] = []; let c = 0; for (const [ei, i] of this.segs.get(this.key(cx, cz)) || []) { const e = w.net.edges[ei]; if (e.flag[i] || e.type === 'city' || e.type === 'ind' || e.type === 'strip') continue; if (++c % 12 === 0) yield; for (let k = 0; k < 11; k++) { const o = (e.hw + 1.6 + r() * r() * 24) * (r() < 0.5 ? -1 : 1), f = r(), x = e.x[i] + (e.x[i + 1] - e.x[i]) * f - e.tz[i] * o, z = e.z[i] + (e.z[i + 1] - e.z[i]) * f + e.tx[i] * o; if (cityMask(x, z) > 0.3 || w.net.nearestDistance(x, z) < 1.3) continue; const y = w.terrainAt(x, z); if (y > 3.4) pts.push([x, y, z, r() * 6, 0.6 + r() * 0.9, r()]); } }
        if (pts.length) { const im = new THREE.InstancedMesh(this.grass, m.grass, pts.length), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), P = new THREE.Vector3(), S = new THREE.Vector3(); pts.forEach((t, i) => { mt.compose(P.set(t[0], t[1], t[2]), q.setFromAxisAngle(Y, t[3]), S.set(t[4], t[4], t[4])); im.setMatrixAt(i, mt); im.setColorAt(i, col.setRGB(0.3 + t[5] * 0.26, 0.56 + t[5] * 0.14, 0.12)); }); im.matrixAutoUpdate = false; im.computeBoundingSphere(); g.add(im); }
      }
      let top = -1e9; const T = w.tile(cx, cz); for (let i = 0; i < T.length; i++) if (T[i] > top) top = T[i]; top += lod <= this.treeRing ? 16 : 2; if (!b.empty) for (let i = 1; i < b.p.length; i += 3) if (b.p[i] > top) top = b.p[i];
      return { top, base, M, cx, cz, lod, gen: this.gen, m, g, geos, trees };
    } catch (e) { for (const q of geos) q.dispose(); for (const q of base || []) q.geometry.dispose(); throw e; }
  }
  /** Detailed trees live in one small pool per kind around the car; chunks hold the light versions and blank out the swapped ones. */
  private swapTrees(x: number, z: number) {
    const D = this.nearDist, d0 = D * D, d1 = (D + 9) ** 2, mt = this.m4, col = this.c3; for (const p of this.pools) p.n = 0;
    for (const c of this.chunks.values()) if (c.lod === 0) for (const t of c.trees) { const k = t.list[0].k, p = this.pools[k]; let dirty = false; for (let i = 0; i < t.list.length; i++) { const q = t.list[i], dx = q.x - x, dz = q.z - z, d = dx * dx + dz * dz, near = d < (t.near[i] ? d1 : d0) && p.n < ChunkManager.CAP; if (near) { mt.fromArray(t.mats, i * 16); p.im.setMatrixAt(p.n, mt); p.im.setColorAt(p.n, col.setRGB(q.t * 1.02, q.t, q.t * 0.9)); p.n++; } if (near !== !!t.near[i]) { t.near[i] = near ? 1 : 0; t.im.instanceMatrix.array.set(near ? ZERO : t.mats.subarray(i * 16, i * 16 + 16), i * 16); dirty = true; } } if (dirty) t.im.instanceMatrix.needsUpdate = true; }
    for (const p of this.pools) { p.im.count = p.n; p.im.visible = p.n > 0; p.im.instanceMatrix.clearUpdateRanges(); p.im.instanceMatrix.addUpdateRange(0, p.n * 16); p.im.instanceMatrix.needsUpdate = true; p.im.instanceColor.clearUpdateRanges(); p.im.instanceColor.addUpdateRange(0, p.n * 3); p.im.instanceColor.needsUpdate = true; }
  }
  private key = (cx: number, cz: number) => (cx + 200) * 1024 + cz + 200;
  private drop(c: Chunk) { this.group.remove(c.g); for (const g of c.geos) g.dispose(); for (const q of c.base || []) q.geometry.dispose(); c.g.traverse((o: any) => { if (o.isInstancedMesh) o.dispose(); }); }
  reset() { this.abandon(); for (const c of this.chunks.values()) this.drop(c); this.chunks.clear(); this.ccx = 1e9; }
  private abandon() { if (!this.job) return; this.job = null; }
  /** New quality settings or materials. Existing chunks stay visible and are replaced one by one. */
  configure(p: { radius: number; trees: number; density: number; grass: boolean; shadow: number; near: number }, m: Materials) {
    this.radius = p.radius; this.treeRing = p.trees; this.treeDensity = p.density; this.grassOn = p.grass; this.shadows = p.shadow > 0; this.nearDist = p.near; if (m !== this.m) { this.old.push(this.m); this.m = m; this.far.material = m.far; } for (const q of this.pools) { q.im.material = m.tree; q.im.castShadow = this.shadows; } this.gen++; this.abandon(); this.ccx = 1e9;
  }
  /** Chunks still waiting, counting the one in progress. */
  get pending() { return this.queue.length + (this.job ? 1 : 0); }

  private midY(cx: number, cz: number) { const t = this.w.tile(cx, cz); return t[(GRID >> 1) * GRID + (GRID >> 1)]; }
  hidden = 0; private bores: Set<number> | null = null; private turnC = 0; private px = 1e9; private pz = 1e9; occlude = true;
  /** Hides chunks that stand wholly behind hills. Careful by design: every one of nine points above the chunk must be covered, with metres to spare. Hidden chunks are looked at first, so they are back before they can be missed. */
  cull(cam: { x: number; y: number; z: number }) {
    if (!this.bores) { const B = this.bores = new Set<number>(); for (const e of this.w.net.edges) for (let i = 0; i < e.n; i++) if (e.flag[i] === TUNNEL) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) B.add(this.key(Math.floor(e.x[i] / 24) + a, Math.floor(e.z[i] / 24) + b)); }
    const L = [...this.chunks.values()]; if (!this.occlude || Math.hypot(cam.x - this.px, cam.z - this.pz) > 60) for (const c of L) c.g.visible = true; this.px = cam.x; this.pz = cam.z; if (!this.occlude || !L.length) { this.hidden = 0; return; }
    let shut = 8, open = 5; this.hidden = 0; for (let n = 0; n < L.length; n++) { const c = L[(n + this.turnC) % L.length]; if (!c.g.visible) { this.hidden++; if (shut > 0) { shut--; c.g.visible = !this.covered(c, cam); } } else if (open > 0 && c.lod >= 2) { open--; c.g.visible = !this.covered(c, cam); } } this.turnC = (this.turnC + 7) % 9973;
  }
  private covered(c: Chunk, o: { x: number; y: number; z: number }) {
    const w = this.w, y1 = c.top + 3; for (let k = 0; k < 9; k++) { const x = (c.cx + (k % 3) / 2) * CHUNK, z = (c.cz + ((k / 3) | 0) / 2) * CHUNK, dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), n = Math.ceil(d / 22); let shut = false, run = 0; /* two samples in a row, well above the line of sight: distant ridges are drawn a little lower than they are */ for (let i = 2; i < n - 1; i++) { const f = i / n, X = o.x + dx * f, Z = o.z + dz * f, a = Math.floor(X / CHUNK), b = Math.floor(Z / CHUNK); if (!w.hasTile(a, b) || (a === c.cx && b === c.cz)) continue; if (this.bores!.has(this.key(Math.floor(X / 24), Math.floor(Z / 24)))) continue; /* a tunnel lets you see through the rock around it */ if (w.terrainAt(X, Z) > o.y + (y1 - o.y) * f + 7 + d * f * 0.016) { if (++run > 1) { shut = true; break; } } else run = 0; } if (!shut) return false; } return true;
  }

  private lodFor(d: number) { return d <= 1 ? 0 : d; }
  /** Streams chunks around (x, z). Returns how many are still waiting. */
  update(x: number, z: number, budgetMs: number): number {
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK), R = this.radius; let moved = false;
    if (cx !== this.ccx || cz !== this.ccz) {
      moved = true; { const dx = cx - this.ccx, dz = cz - this.ccz, l = Math.hypot(dx, dz); this.hx = l < 3 ? dx / l : 0; this.hz = l < 3 ? dz / l : 0; } this.ccx = cx; this.ccz = cz; this.queue = []; const lim = Math.ceil(HALF / CHUNK) + 1; this.w.prune(cx, cz, R + 3);
      for (const [k, c] of this.chunks) if (Math.max(Math.abs(c.cx - cx), Math.abs(c.cz - cz)) > (c.gen === this.gen ? R + 1 : R)) { this.drop(c); this.chunks.delete(k); }
      const J = this.job?.q; if (J && this.lodFor(Math.max(Math.abs(J.cx - cx), Math.abs(J.cz - cz))) !== J.lod) this.abandon();
      for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const X = cx + a, Z = cz + b, d = Math.max(Math.abs(a), Math.abs(b)); if (Math.abs(X) > lim || Math.abs(Z) > lim || (this.job && this.job.q.cx === X && this.job.q.cz === Z)) continue; const lod = this.lodFor(d), c = this.chunks.get(this.key(X, Z)); if (c && c.gen === this.gen && (c.lod === lod || (c.lod > 3 && lod > 3) || (c.lod >= 2 && c.lod === lod - 1))) continue; /* a step more detail than needed is left alone */ this.queue.push({ cx: X, cz: Z, lod, d: d + (c ? 0.5 : 0) - (d ? ((a * this.hx + b * this.hz) / Math.hypot(a, b)) * 0.45 : 0) }); }
      this.queue.sort((p, q) => p.d - q.d);
    }
    const t0 = performance.now(); let any = false, last = t0;
    while (this.job || this.queue.length) {
      if (!this.job) { const q = this.queue.shift()!; this.job = { q, run: this.build(q.cx, q.cz, q.lod) }; }
      const r = this.job.run.next(); if (r.done) { const c = r.value, k = this.key(c.cx, c.cz), o = this.chunks.get(k); this.job = null; if (c.gen !== this.gen) { this.drop(c); continue; } if (!c.base) { if (!o?.base) { this.drop(c); this.ccx = 1e9; break; } c.base = o.base; o.base = null; for (const q of c.base) c.g.add(q); } if (o) this.drop(o); this.chunks.set(k, c); this.group.add(c.g); any = true; if (budgetMs < 8) break; } // one arrival a frame: each one also costs the graphics driver an upload
      const now = performance.now(); this.worst = Math.max(this.worst, now - last); last = now; if (now - t0 > budgetMs) break;
    }
    if (any || moved || (x - this.sx) ** 2 + (z - this.sz) ** 2 > 20) { this.sx = x; this.sz = z; this.swapTrees(x, z); }
    if (!this.pending && this.old.length) { const used = new Set([...this.chunks.values()].map(c => c.m)); this.old = this.old.filter(m => used.has(m) || (m.dispose(), false)); }
    this.buildMs = performance.now() - t0;
    if (any || moved) { let r = -1; for (let q = 0; q <= R; q++) { let ok = true; for (let a = -q; a <= q && ok; a++) for (let b = -q; b <= q; b++) if (Math.max(Math.abs(a), Math.abs(b)) === q && !this.chunks.has(this.key(cx + a, cz + b)) && Math.abs(cx + a) <= 15 && Math.abs(cz + b) <= 15) { ok = false; break; } if (!ok) break; r = q; } r < 0 ? U.uHole.value.set(0, 0, 0, 0) : U.uHole.value.set((cx - r) * CHUNK, (cx + r + 1) * CHUNK, (cz - r) * CHUNK, (cz + r + 1) * CHUNK); }
    return this.pending;
  }
  heightMap!: any;
  /** One coarse mesh of the whole region, so mountains stay on the horizon beyond the streamed chunks. */
  private buildFar() {
    const n = 112, st = (HALF * 2 + 600) / n, o = -HALF - 300, s = n + 1, p = new Float32Array(s * s * 3), nr = new Int8Array(s * s * 3), mx = new Uint8Array(s * s * 4), H = new Float32Array(s * s), sky = new Uint8Array(s * s);
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) H[j * s + i] = this.w.net.land(o + i * st, o + j * st);
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const k = j * s + i, nx = H[j * s + Math.max(i - 1, 0)] - H[j * s + Math.min(i + 1, n)], nz = H[Math.max(j - 1, 0) * s + i] - H[Math.min(j + 1, n) * s + i], m = 127 / Math.hypot(nx, 2 * st, nz); p[k * 3] = o + i * st; p[k * 3 + 1] = H[k] - 5; p[k * 3 + 2] = o + j * st; nr[k * 3] = nx * m; nr[k * 3 + 1] = 2 * st * m; nr[k * 3 + 2] = nz * m; this.mix(o + i * st, o + j * st, H[k], 99, mx, k * 4); const up = (H[j * s + Math.max(i - 1, 0)] + H[j * s + Math.min(i + 1, n)] + H[Math.max(j - 1, 0) * s + i] + H[Math.min(j + 1, n) * s + i]) / 4 - H[k]; sky[k] = 255 * clamp(1 - Math.max(0, up) / 60 * 0.8, 0.5, 1); }
    const g = new THREE.BufferGeometry(), ix: number[] = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * s + i; ix.push(a, a + s, a + 1, a + 1, a + s, a + s + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3, true)); g.setAttribute('mixw', new THREE.BufferAttribute(mx, 4, true)); g.setAttribute('sky', new THREE.BufferAttribute(sky, 1, true)); g.setIndex(ix); this.far = new THREE.Mesh(g, this.m.far); this.far.frustumCulled = false; this.far.matrixAutoUpdate = false; this.group.add(this.far);
    const q = 256, d = new Uint8Array(q * q); for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) d[j * q + i] = clamp((this.w.net.land(-3400 + (i / (q - 1)) * 1700, -HALF + (j / (q - 1)) * 2 * HALF) + 10) / 14, 0, 1) * 255;
    const t = new THREE.DataTexture(d, q, q, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; this.heightMap = t;
  }
}
