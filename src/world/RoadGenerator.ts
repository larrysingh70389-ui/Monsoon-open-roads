import { clamp, lerp, smooth } from '../core/math';
import { HALF, baseHeight, coastX } from './TerrainGenerator';

export type RoadType = 'exp' | 'hwy' | 'ghat' | 'city' | 'dirt' | 'strip' | 'ind';
export const ROAD: Record<RoadType, { hw: number; lane: number; grade: number; win: number; speed: number; lit: boolean; lanes: number }> = {
  exp: { hw: 8, lane: 4.2, grade: 0.055, win: 90, speed: 27, lit: true, lanes: 2 },
  hwy: { hw: 5.6, lane: 2.7, grade: 0.075, win: 60, speed: 21, lit: false, lanes: 1 },
  ghat: { hw: 4.8, lane: 2.3, grade: 0.13, win: 34, speed: 13, lit: false, lanes: 1 },
  city: { hw: 7, lane: 3.4, grade: 0.06, win: 40, speed: 13, lit: true, lanes: 1 },
  ind: { hw: 7, lane: 3.4, grade: 0.06, win: 40, speed: 15, lit: true, lanes: 1 },
  dirt: { hw: 4.2, lane: 1.9, grade: 0.16, win: 22, speed: 12, lit: false, lanes: 1 },
  strip: { hw: 11, lane: 5, grade: 0.02, win: 120, speed: 20, lit: true, lanes: 1 },
};
export interface Node { id: string; x: number; z: number; y: number; edges: number[]; r: number; lights: boolean; round: boolean }
export const GROUND = 0, BRIDGE = 1, TUNNEL = 2;
export interface Edge {
  i: number; a: string; b: string; type: RoadType; name: string; hw: number; n: number; len: number;
  x: Float32Array; y: Float32Array; z: Float32Array; tx: Float32Array; tz: Float32Array; s: Float32Array;
  flag: Uint8Array; railL: Uint8Array; railR: Uint8Array;
}
type Def = [string, string, RoadType, string, [number, number][], { fly?: boolean }?];

const STEP = 6;
const beach = (z: number, off = 78): [number, number] => [coastX(z) + off, z];

export class RoadNetwork {
  nodes: Record<string, Node> = {};
  edges: Edge[] = [];
  private fine = new Map<number, number[]>();
  private wide = new Map<number, number[]>();
  totalLength = 0;

  constructor() {
    const N = (id: string, x: number, z: number, o: Partial<Node> = {}) => { this.nodes[id] = { id, x, z, y: 0, edges: [], r: 0, lights: false, round: false, ...o }; };
    const B = (id: string, z: number) => N(id, ...beach(z));
    B('C1', -2750); B('C2', -1000); B('C3', 650); B('C4', 2600);
    N('H', -1120, 330); N('V', -1180, -380); N('N1', -1000, -2050);
    N('W', 820, -100); N('E', 2600, -100); N('E2', 2760, -1050);
    N('J', 80, 900, { round: true }); N('S1', 250, 2250); N('S2', 1500, 1450); N('S3', 2650, 1500);
    N('D1', 1150, 2780); N('D2', -350, -1250);
    N('I1', 850, -2250); N('I2', 1500, -2250); N('I3', 2150, -2250); N('I6', 850, -1900); N('I4', 1500, -1900); N('I5', 2150, -1900);
    N('X1', 780, -2570); N('X2', 2230, -2570);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++)
      N(`g${i}${j}`, 1200 + i * 200, -500 + j * 200, { lights: i > 0 && i < 5 && j > 0 && j < 5 && !(i === 2 && j === 3), round: i === 2 && j === 3 });

    const coast = (z0: number, z1: number) => { const v: [number, number][] = []; const n = Math.round(Math.abs(z1 - z0) / 230); for (let i = 1; i < n; i++) v.push(beach(lerp(z0, z1, i / n))); return v; };
    const defs: Def[] = [
      ['C1', 'C2', 'hwy', 'Sagar Highway', coast(-2750, -1000)],
      ['C2', 'C3', 'hwy', 'Sagar Highway', coast(-1000, 650)],
      ['C3', 'C4', 'hwy', 'Sagar Highway', coast(650, 2600)],
      ['C2', 'W', 'exp', 'Varsha Expressway', [[-2150, -930], [-1800, -800], [-1400, -640], [-900, -430], [-200, -250], [400, -130]]],
      ['C3', 'H', 'ghat', 'Old Meghraj Ghat', [[-2150, 660], [-1960, 670], [-1865, 570], [-1862, 335], [-1810, 265], [-1758, 335], [-1762, 715], [-1712, 788], [-1660, 715], [-1655, 365], [-1605, 292], [-1553, 365], [-1558, 695], [-1505, 770], [-1452, 695], [-1405, 520], [-1290, 415]]],
      ['H', 'J', 'ghat', 'Tea Garden Road', [[-1000, 500], [-820, 540], [-690, 720], [-500, 720], [-260, 880]]],
      ['H', 'V', 'ghat', 'Ridge Road', [[-1185, 180], [-1100, 20], [-1200, -180]]],
      ['V', 'N1', 'ghat', 'Ridge Road', [[-1110, -560], [-1240, -800], [-1080, -1030], [-1220, -1310], [-1080, -1650]]],
      ['C1', 'N1', 'hwy', 'Northern Pass', [[-2150, -2700], [-1850, -2450], [-1450, -2200]]],
      ['N1', 'I1', 'hwy', 'Lohapur Road', [[-600, -2120], [-100, -2330], [400, -2230]]],
      ['N1', 'D2', 'dirt', 'Forest Trail', [[-760, -1840], [-820, -1580], [-560, -1430]]],
      ['D2', 'W', 'dirt', 'Forest Trail', [[-80, -1290], [150, -980], [80, -700], [380, -480], [600, -330]]],
      ['I1', 'I2', 'ind', 'Karkhana Road', []], ['I2', 'I3', 'ind', 'Karkhana Road', []], ['I6', 'I4', 'ind', 'Godown Street', []], ['I4', 'I5', 'ind', 'Godown Street', []],
      ['I1', 'I6', 'ind', 'Gate 1', []], ['I2', 'I4', 'ind', 'Gate 2', []], ['I3', 'I5', 'ind', 'Gate 3', []],
      ['X1', 'X2', 'strip', 'Lohapur Strip', []], ['I1', 'X1', 'ind', 'Strip Access', []], ['I3', 'X2', 'ind', 'Strip Access', []],
      ['I4', 'g20', 'hwy', 'Udyog Marg', [[1480, -1560], [1660, -1150], [1590, -800]]],
      ['I6', 'W', 'hwy', 'Western Link', [[720, -1450], [880, -900], [800, -450]]],
      ['I5', 'E2', 'exp', 'Outer Ring', [[2380, -1700], [2690, -1420]]],
      ['E2', 'E', 'exp', 'Outer Ring', [[2760, -650]]],
      ['E', 'S3', 'exp', 'Outer Ring', [[2660, 280], [2760, 700], [2580, 1120]]],
      ['W', 'g01', 'city', 'Suryanagar West', [[960, -190], [1080, -290]]], ['W', 'g03', 'city', 'Suryanagar West', [[950, 0], [1080, 92]]],
      ['E', 'g51', 'city', 'Suryanagar East', [[2450, -200], [2320, -292]]], ['E', 'g53', 'city', 'Suryanagar East', [[2450, 0], [2320, 92]]],
      ['W', 'E', 'exp', 'Suryanagar Flyover', [[960, -100], [1200, -100], [1700, -100], [2200, -100], [2460, -100]], { fly: true }],
      ['J', 'W', 'hwy', 'Suryanagar Road', [[280, 620], [420, 330], [690, 130]]],
      ['g25', 'S2', 'hwy', 'Dakshin Marg', [[1610, 740], [1690, 1000], [1530, 1220]]],
      ['J', 'S1', 'hwy', 'Dhanvari Road', [[210, 1200], [110, 1600], [330, 1950]]],
      ['S1', 'C4', 'hwy', 'Southern Pass', [[-250, 2380], [-700, 2180], [-1150, 2330], [-1650, 2480], [-2150, 2560]]],
      ['S1', 'S2', 'hwy', 'Talao Road', [[560, 2230], [900, 2120], [1220, 1960], [1330, 1640]]],
      ['J', 'S2', 'hwy', 'Paddy Road', [[430, 1080], [760, 1300], [1130, 1310]]],
      ['S2', 'S3', 'hwy', 'Mandir Road', [[1850, 1350], [2250, 1560]]],
      ['S1', 'D1', 'dirt', 'Baingan Track', [[420, 2520], [660, 2470], [860, 2700]]],
      ['D1', 'S3', 'dirt', 'Bullock Track', [[1480, 2880], [1800, 2640], [1960, 2320], [2280, 2230], [2420, 1830]]],
      ['S2', 'D1', 'dirt', 'Well Track', [[1620, 1760], [1460, 2080], [1590, 2360], [1320, 2540]]],
    ];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      if (i < 5) defs.push([`g${i}${j}`, `g${i + 1}${j}`, 'city', ['Megh Marg', 'Surya Road', 'Flyover Road', 'Bazaar Street', 'Station Road', 'Rajpath'][j], []]);
      if (j < 5) defs.push([`g${i}${j}`, `g${i}${j + 1}`, 'city', ['Pashchim Ave', 'Neem Avenue', 'Central Avenue', 'Gulmohar Ave', 'Film Road', 'Purva Ave'][i], []]);
    }
    for (const n of Object.values(this.nodes)) n.y = Math.max(baseHeight(n.x, n.z), 6);
    // pull node heights together until every road can climb between them
    for (let pass = 0; pass < 60; pass++) for (const [a, b, t, , via] of defs) {
      const A = this.nodes[a], B2 = this.nodes[b], pts = [[A.x, A.z], ...via, [B2.x, B2.z]]; let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const m = len * ROAD[t].grade * 0.8, d = A.y - B2.y; if (Math.abs(d) > m) { const k = (Math.abs(d) - m) * Math.sign(d), free = (n: string) => (/^(H|V|N1|D2)$/.test(n) ? 1 : 0), t2 = free(a) + free(b); if (t2) { A.y -= k * free(a) / t2; B2.y += k * free(b) / t2; } }
    }
    for (const d of defs) this.addEdge(d);
    for (const n of Object.values(this.nodes)) n.r = n.round ? 25 : Math.max(...n.edges.map(e => this.edges[e].hw)) * 1.28 + 1;
    this.buildWarp(); for (const e of this.edges) this.classify(e);
    this.index();
    for (const e of this.edges) this.rails(e);
  }

  private addEdge([a, b, type, name, via, opt]: Def) {
    const A = this.nodes[a], C = this.nodes[b], cfg = ROAD[type];
    const cp: [number, number][] = [[A.x, A.z], ...via, [C.x, C.z]];
    const pts: [number, number][] = [];
    const P = (i: number): [number, number] => i < 0 ? [2 * cp[0][0] - cp[1][0], 2 * cp[0][1] - cp[1][1]] : i >= cp.length ? [2 * cp[i - 1][0] - cp[i - 2][0], 2 * cp[i - 1][1] - cp[i - 2][1]] : cp[i];
    for (let i = 0; i < cp.length - 1; i++) { // centripetal Catmull-Rom
      const p = [P(i - 1), P(i), P(i + 1), P(i + 2)];
      const t = [0, 0, 0, 0]; for (let k = 1; k < 4; k++) t[k] = t[k - 1] + Math.sqrt(Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])) + 1e-6;
      const m = 40;
      for (let k = 0; k < m; k++) {
        const u = lerp(t[1], t[2], k / m), o: number[] = [];
        for (let c = 0; c < 2; c++) {
          const L = (i0: number, i1: number, v0: number, v1: number) => ((t[i1] - u) * v0 + (u - t[i0]) * v1) / (t[i1] - t[i0]);
          const a1 = L(0, 1, p[0][c], p[1][c]), a2 = L(1, 2, p[1][c], p[2][c]), a3 = L(2, 3, p[2][c], p[3][c]);
          o.push(L(1, 2, L(0, 2, a1, a2), L(1, 3, a2, a3)));
        }
        pts.push([o[0], o[1]]);
      }
    }
    pts.push(cp[cp.length - 1]);
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = cum[cum.length - 1], n = Math.max(3, Math.round(len / STEP) + 1), ds = len / (n - 1);
    const F = () => new Float32Array(n);
    const e: Edge = { i: this.edges.length, a, b, type, name, hw: cfg.hw, n, len, x: F(), y: F(), z: F(), tx: F(), tz: F(), s: F(), flag: new Uint8Array(n), railL: new Uint8Array(n), railR: new Uint8Array(n) };
    for (let i = 0, k = 0; i < n; i++) {
      const s = i * ds; while (k < cum.length - 2 && cum[k + 1] < s) k++;
      const f = clamp((s - cum[k]) / (cum[k + 1] - cum[k] || 1), 0, 1);
      e.x[i] = lerp(pts[k][0], pts[k + 1][0], f); e.z[i] = lerp(pts[k][1], pts[k + 1][1], f); e.s[i] = s;
    }
    for (let i = 0; i < n; i++) { const p = Math.max(i - 1, 0), q = Math.min(i + 1, n - 1), dx = e.x[q] - e.x[p], dz = e.z[q] - e.z[p], l = Math.hypot(dx, dz) || 1; e.tx[i] = dx / l; e.tz[i] = dz / l; }
    // height profile: cut through ridges, bridge the valleys, keep to a maximum grade
    const base = new Float32Array(n); for (let i = 0; i < n; i++) base[i] = Math.max(baseHeight(e.x[i], e.z[i]), 6);
    const g = cfg.grade * ds, w = Math.max(1, Math.round(cfg.win / ds / 2));
    const blur = (h: Float32Array, k: number) => { for (let pass = 0; pass < 3; pass++) { const o = Float32Array.from(h); for (let i = 0; i < n; i++) { let s = 0; for (let j = -k; j <= k; j++) s += o[clamp(i + j, 0, n - 1)]; h[i] = s / (2 * k + 1); } } };
    const soft = Float32Array.from(base); blur(soft, Math.max(w, 7));
    const lo = Float32Array.from(soft), up = Float32Array.from(soft); lo[0] = up[0] = A.y; lo[n - 1] = up[n - 1] = C.y;
    for (let i = 1; i < n; i++) { lo[i] = Math.min(lo[i], lo[i - 1] + g); up[i] = Math.max(up[i], up[i - 1] - g); }
    for (let i = n - 2; i >= 0; i--) { lo[i] = Math.min(lo[i], lo[i + 1] + g); up[i] = Math.max(up[i], up[i + 1] - g); }
    const mix = type === 'exp' ? 0 : 0.5, h = new Float32Array(n); for (let i = 0; i < n; i++) h[i] = lerp(lo[i], up[i], mix);
    for (let i = 0; i < n; i++) h[i] = clamp(h[i], Math.max(A.y - g * i, C.y - g * (n - 1 - i)), Math.min(A.y + g * i, C.y + g * (n - 1 - i)));
    blur(h, w);
    if (opt?.fly) for (let i = 0; i < n; i++) { const s = e.s[i]; h[i] += 9 * smooth(110, 330, s) * (1 - smooth(len - 330, len - 110, s)); }
    const da = A.y - h[0], db = C.y - h[n - 1], R = Math.min(220, len * 0.45), pin = Math.max(1, Math.ceil(15 / ds));
    for (let i = 0; i < n; i++) { const s = e.s[i]; h[i] += da * (1 - smooth(0, R, s)) + db * (1 - smooth(0, R, len - s)); }
    // level pads at both junctions, then share out any grade that is too steep, then round off the kinks
    const level = () => { for (let i = 0; i <= pin; i++) { h[i] = A.y; h[n - 1 - i] = C.y; } }, gm = g * (opt?.fly ? 1.5 : 1.08); level();
    for (let it = 0; it < 500; it++) { let bad = false; for (let i = pin; i < n - 1 - pin; i++) { const d = h[i + 1] - h[i]; if (Math.abs(d) > gm) { const k = (Math.abs(d) - gm) * Math.sign(d) * 0.5; h[i] += k; h[i + 1] -= k; bad = true; } } level(); if (!bad) break; }
    for (let q = 0; q < 6; q++) { const o = Float32Array.from(h); for (let i = 2; i < n - 2; i++) h[i] = (o[i - 2] + 2 * o[i - 1] + 2 * o[i] + 2 * o[i + 1] + o[i + 2]) / 8; }
    e.y.set(h);
    A.edges.push(e.i); C.edges.push(e.i); this.edges.push(e); this.totalLength += len;
  }

  private classify(e: Edge) {
    const n = e.n, ds = e.len / (n - 1), fly = e.name.includes('Flyover') && e.type === 'exp';
    for (let i = 0; i < n; i++) { const d = e.y[i] - this.land(e.x[i], e.z[i]), near = Math.min(e.s[i], e.len - e.s[i]) < 45; e.flag[i] = near ? GROUND : fly ? (d > 3 ? BRIDGE : GROUND) : d > 5.5 ? BRIDGE : d < (e.type === 'exp' ? -17 : -24) ? TUNNEL : GROUND; }
    // drop very short bridges, tunnels and gaps between them
    const clean = (keep: number, min: number) => { let i = 0; while (i < n) { let j = i; while (j < n && e.flag[j] === e.flag[i]) j++; if (e.flag[i] === keep && (j - i) * ds < min && i > 0 && j < n) for (let k = i; k < j; k++) e.flag[k] = keep === GROUND ? e.flag[i - 1] : GROUND; i = j; } };
    clean(GROUND, 40); clean(BRIDGE, 30); clean(TUNNEL, 60);
  }

  /** Coarse correction that swells the landform up or down so mountain roads sit on the slopes instead of floating or burrowing. */
  private static G = 151; private static C = (2 * HALF) / 150;
  private warp = new Float32Array(151 * 151);
  private buildWarp() {
    const G = RoadNetwork.G, C = RoadNetwork.C, sum = new Float32Array(G * G), cnt = new Float32Array(G * G);
    for (const e of this.edges) {
      if (e.type === 'exp' || e.type === 'city' || e.type === 'ind') continue;
      for (let i = 0; i < e.n; i++) {
        const b = baseHeight(e.x[i], e.z[i]); if (b < 4) continue;
        const d = clamp(e.y[i] - b, -70, 70), gx = (e.x[i] + HALF) / C, gz = (e.z[i] + HALF) / C, ix = Math.floor(gx), iz = Math.floor(gz);
        for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) { const w = (a ? gx - ix : 1 - gx + ix) * (c ? gz - iz : 1 - gz + iz) + 0.02, k = (iz + c) * G + ix + a; sum[k] += w * d; cnt[k] += w; }
      }
    }
    const v = this.warp; for (let k = 0; k < v.length; k++) if (cnt[k]) v[k] = sum[k] / cnt[k];
    for (let it = 0; it < 90; it++) for (let z = 1; z < G - 1; z++) for (let x = 1; x < G - 1; x++) { const k = z * G + x, a = (v[k - 1] + v[k + 1] + v[k - G] + v[k + G]) * 0.25; v[k] = cnt[k] ? lerp(sum[k] / cnt[k], a, 0.12) : a * 0.985; }
  }
  /** Landform before local road cuts. */
  land(x: number, z: number) {
    const b = baseHeight(x, z); if (b < 3) return b;
    const C = RoadNetwork.C, G = RoadNetwork.G, gx = clamp((x + HALF) / C, 0, G - 1.001), gz = clamp((z + HALF) / C, 0, G - 1.001), ix = gx | 0, iz = gz | 0, fx = gx - ix, fz = gz - iz, k = iz * G + ix, v = this.warp;
    return b + lerp(lerp(v[k], v[k + 1], fx), lerp(v[k + G], v[k + G + 1], fx), fz) * smooth(3, 9, b);
  }

  private rails(e: Edge) {
    for (let i = 0; i < e.n; i++) {
      const near = Math.min(e.s[i], e.len - e.s[i]);
      if (e.flag[i] !== GROUND) { e.railL[i] = e.railR[i] = 1; continue; }
      if (near < 40 || e.type === 'dirt' || e.type === 'city' || e.type === 'ind' || e.type === 'strip') continue;
      for (const side of [-1, 1]) {
        const o = e.hw + 11, x = e.x[i] - e.tz[i] * side * o, z = e.z[i] + e.tx[i] * side * o;
        if (e.y[i] - this.terrainHeight(x, z) > 2.6) (side < 0 ? e.railL : e.railR)[i] = 1;
      }
    }
    for (const r of [e.railL, e.railR]) for (let i = 2; i < e.n - 2; i++) if (!r[i] && (r[i - 1] || r[i - 2]) && (r[i + 1] || r[i + 2])) r[i] = 1;
  }

  private static key = (cx: number, cz: number) => (cx + 2000) * 4096 + cz + 2000;
  private index() {
    const put = (m: Map<number, number[]>, c: number, pad: number, e: Edge, i: number) => {
      const x0 = Math.floor((Math.min(e.x[i], e.x[i + 1]) - pad) / c), x1 = Math.floor((Math.max(e.x[i], e.x[i + 1]) + pad) / c), z0 = Math.floor((Math.min(e.z[i], e.z[i + 1]) - pad) / c), z1 = Math.floor((Math.max(e.z[i], e.z[i + 1]) + pad) / c);
      for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const k = RoadNetwork.key(a, b); let l = m.get(k); if (!l) m.set(k, l = []); l.push(e.i * 4096 + i); }
    };
    for (const e of this.edges) for (let i = 0; i < e.n - 1; i++) { put(this.fine, 16, e.hw + 3, e, i); put(this.wide, 64, 62, e, i); }
  }
  /** Every road strip within (at least) 3 m of its edge at this point. The hit object is reused. */
  private hit = { e: null as unknown as Edge, i: 0, f: 0, d: 0, y: 0 };
  forEachNear(x: number, z: number, wide: boolean, fn: (h: { e: Edge; i: number; f: number; d: number; y: number }) => void) {
    const c = wide ? 64 : 16, l = (wide ? this.wide : this.fine).get(RoadNetwork.key(Math.floor(x / c), Math.floor(z / c))); if (!l) return;
    const h = this.hit;
    for (let q = 0; q < l.length; q++) {
      const v = l[q], e = this.edges[(v / 4096) | 0], i = v % 4096;
      const ax = e.x[i], az = e.z[i], bx = e.x[i + 1] - ax, bz = e.z[i + 1] - az, L = bx * bx + bz * bz;
      const t = ((x - ax) * bx + (z - az) * bz) / L, f = t < 0 ? 0 : t > 1 ? 1 : t, dx = x - ax - bx * f, dz = z - az - bz * f;
      h.e = e; h.i = i; h.f = f; h.y = e.y[i] + (e.y[i + 1] - e.y[i]) * f;
      const m = Math.sqrt(L); h.d = (dz * bx - dx * bz) / m; // + is right of travel
      if (t < 0 || t > 1) { const r = Math.hypot(dx, dz); h.d = h.d < 0 ? -r : r; }
      fn(h);
    }
  }
  /** Landform with every at-grade road cut or filled into it. */
  terrainHeight(x: number, z: number, wantDist?: { d: number }): number {
    const b = this.land(x, z); let sw = 0, sh = 0, m = 0, near = 99;
    this.forEachNear(x, z, true, h => {
      if (h.e.flag[h.i] !== GROUND && h.e.flag[h.i + 1] !== GROUND) return;
      let d = Math.abs(h.d) - h.e.hw; if (d < near) near = d;
      // hold the cut open only in front of a tunnel mouth, not over it
      if ((h.f === 0 && h.i > 0 && h.e.flag[h.i - 1] === TUNNEL) || (h.f === 1 && h.i + 2 < h.e.n && h.e.flag[h.i + 2] === TUNNEL)) d = Math.max(d, 0) * 5 + Math.hypot(x - h.e.x[h.f ? h.i + 1 : h.i], z - h.e.z[h.f ? h.i + 1 : h.i]) * 4;
      const y = h.y - 0.2, inner = h.e.type === 'dirt' ? 7 : 8.5;
      const w = 1 - smooth(inner, Math.min(inner + 10 + Math.abs(b - y) * 1.5, 58), d); if (w <= 0) return;
      const k = w * w * w * w / (0.4 + Math.max(d, 0)); sw += k; sh += k * y; if (w > m) m = w;
    });
    if (wantDist) wantDist.d = near;
    return sw > 0 ? lerp(b, sh / sw, m) : b;
  }
  nearestDistance(x: number, z: number) { let m = 99; this.forEachNear(x, z, true, h => { const d = Math.abs(h.d) - h.e.hw; if (d < m) m = d; }); return m; }

  edgeBetween(a: string, b: string) { return this.nodes[a].edges.map(i => this.edges[i]).find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a)); }

  /** Shortest path between nodes, by length. */
  path(a: string, b: string, avoidDirt = false): string[] {
    const dist: Record<string, number> = { [a]: 0 }, prev: Record<string, string> = {}, open = new Set([a]), done = new Set<string>();
    while (open.size) {
      let u = '', m = Infinity; for (const k of open) if (dist[k] < m) { m = dist[k]; u = k; }
      open.delete(u); done.add(u); if (u === b) break;
      for (const ei of this.nodes[u].edges) { const e = this.edges[ei], v = e.a === u ? e.b : e.a; if (done.has(v)) continue; const d = m + e.len * (avoidDirt && e.type === 'dirt' ? 4 : 1); if (d < (dist[v] ?? Infinity)) { dist[v] = d; prev[v] = u; open.add(v); } }
    }
    const out = [b]; while (out[0] !== a) { const p = prev[out[0]]; if (!p) return []; out.unshift(p); } return out;
  }

  /** Points through a junction from one lane end to another; roundabouts are driven clockwise (left-hand traffic). */
  junction(n: Node, x0: number, z0: number, dx0: number, dz0: number, x1: number, z1: number, dx1: number, dz1: number): [number, number][] {
    const out: [number, number][] = [];
    if (n.round) {
      const r = 15; let a0 = Math.atan2(z0 - n.z, x0 - n.x), a1 = Math.atan2(z1 - n.z, x1 - n.x);
      while (a1 <= a0 + 0.25) a1 += Math.PI * 2; // clockwise seen from above with z down = increasing angle
      const m = Math.max(2, Math.round((a1 - a0) * 4)); for (let i = 1; i < m; i++) { const a = lerp(a0, a1, i / m); out.push([n.x + Math.cos(a) * r, n.z + Math.sin(a) * r]); }
      return out;
    }
    const k = Math.hypot(x1 - x0, z1 - z0) * 0.42;
    for (let i = 1; i < 6; i++) { const t = i / 6, u = 1 - t; const q = (p0: number, d0: number, p1: number, d1: number) => u * u * u * p0 + 3 * u * u * t * (p0 + d0 * k) + 3 * u * t * t * (p1 - d1 * k) + t * t * t * p1; out.push([q(x0, dx0, x1, dx1), q(z0, dz0, z1, dz1)]); }
    return out;
  }
  inside(x: number, z: number) { return Math.abs(z) < HALF - 60 && x < HALF - 60 && x > -HALF; }
}
