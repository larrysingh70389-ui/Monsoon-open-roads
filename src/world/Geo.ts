import * as THREE from 'three';

/** Texture-array layers used by every static building and prop (see rendering/Textures.ts). */
export const L = { plain: 0, flats: 1, glass: 2, old: 3, shop: 4, tile: 5, metal: 6, depot: 7, stone: 8, thatch: 9, sign0: 10, signs: 6 };
/** Metres covered by one repeat of each layer. */
const TILE: Record<number, [number, number]> = { 0: [6, 6], 1: [4, 3.4], 2: [3, 3.6], 3: [3.6, 3.5], 4: [4, 3.4], 5: [3, 3], 6: [3, 3], 7: [6, 5], 8: [3, 3], 9: [2, 2] };
export type RGB = [number, number, number];
export const rgb = (hex: number): RGB => { const f = (v: number) => { v /= 255; return v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return [f((hex >> 16) & 255), f((hex >> 8) & 255), f(hex & 255)]; };

/** Accumulates merged static geometry, so a whole chunk of scenery is one draw call. */
export class Geo {
  p: number[] = []; n: number[] = []; c: number[] = []; u: number[] = []; l: number[] = []; ix: number[] = [];
  // local frame
  ox = 0; oy = 0; oz = 0; cs = 1; sn = 0;
  at(x: number, y: number, z: number, rot = 0) { this.ox = x; this.oy = y; this.oz = z; this.cs = Math.cos(rot); this.sn = Math.sin(rot); return this; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, c: RGB, l: number) {
    const { cs, sn } = this;
    this.p.push(this.ox + x * cs + z * sn, this.oy + y, this.oz - x * sn + z * cs); this.n.push(nx * cs + nz * sn, ny, -nx * sn + nz * cs);
    this.c.push(c[0], c[1], c[2]); this.u.push(u, v); this.l.push(l); return this.l.length - 1;
  }
  quad(a: number[], b: number[], c: number[], d: number[], col: RGB, layer = 0, uw = 1, uh = 1) {
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], X = d[0] - a[0], Y = d[1] - a[1], Z = d[2] - a[2];
    let nx = y * Z - z * Y, ny = z * X - x * Z, nz = x * Y - y * X; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
    const i = this.v(a[0], a[1], a[2], nx, ny, nz, 0, 0, col, layer); this.v(b[0], b[1], b[2], nx, ny, nz, uw, 0, col, layer); this.v(c[0], c[1], c[2], nx, ny, nz, uw, uh, col, layer); this.v(d[0], d[1], d[2], nx, ny, nz, 0, uh, col, layer);
    this.ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** Box standing on y0 with whole windows on every side. */
  box(x: number, y0: number, z: number, w: number, h: number, d: number, col: RGB, layer = 0, top: RGB = col, topLayer = 0) {
    const t = TILE[layer] || [1, 1], f = layer === 0 || layer >= 10 ? (v: number) => v : (v: number) => Math.max(1, Math.round(v));
    const a = w / 2, b = d / 2, uw = f(w / t[0]), ud = f(d / t[0]), uh = f(h / t[1]), y1 = y0 + h;
    this.quad([x - a, y0, z + b], [x + a, y0, z + b], [x + a, y1, z + b], [x - a, y1, z + b], col, layer, uw, uh);
    this.quad([x + a, y0, z - b], [x - a, y0, z - b], [x - a, y1, z - b], [x + a, y1, z - b], col, layer, uw, uh);
    this.quad([x + a, y0, z + b], [x + a, y0, z - b], [x + a, y1, z - b], [x + a, y1, z + b], col, layer, ud, uh);
    this.quad([x - a, y0, z - b], [x - a, y0, z + b], [x - a, y1, z + b], [x - a, y1, z - b], col, layer, ud, uh);
    const tt = TILE[topLayer]; this.quad([x - a, y1, z + b], [x + a, y1, z + b], [x + a, y1, z - b], [x - a, y1, z - b], top, topLayer, w / tt[0], d / tt[1]);
  }
  /** Pitched roof, ridge along x. */
  gable(x: number, y0: number, z: number, w: number, h: number, d: number, col: RGB, layer: number, wall: RGB, eave = 0.7) {
    const a = w / 2 + eave, b = d / 2 + eave, y = y0 - (h / (d / 2)) * eave, y1 = y0 + h, t = TILE[layer], uw = (2 * a) / t[0], uh = Math.hypot(b, h) / t[1];
    this.quad([x - a, y, z + b], [x + a, y, z + b], [x + a, y1, z], [x - a, y1, z], col, layer, uw, uh);
    this.quad([x + a, y, z - b], [x - a, y, z - b], [x - a, y1, z], [x + a, y1, z], col, layer, uw, uh);
    const q = w / 2; this.quad([x + q, y0, z + d / 2], [x + q, y0, z - d / 2], [x + q, y1, z], [x + q, y1, z], wall); this.quad([x - q, y0, z - d / 2], [x - q, y0, z + d / 2], [x - q, y1, z], [x - q, y1, z], wall);
  }
  cyl(x: number, y0: number, z: number, r0: number, r1: number, h: number, col: RGB, seg = 8, layer = 0, cap = true) {
    const s = this.l.length, sl = (r0 - r1) / h;
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); this.v(x + c * r0, y0, z + q * r0, c, sl, q, i, 0, col, layer); this.v(x + c * r1, y0 + h, z + q * r1, c, sl, q, i, h / 3, col, layer); }
    for (let i = 0; i < seg; i++) { const k = s + i * 2; this.ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    if (cap && r1 > 0.02) { const k = this.l.length; for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; this.v(x + Math.cos(a) * r1, y0 + h, z + Math.sin(a) * r1, 0, 1, 0, 0, 0, col, layer); } for (let i = 1; i < seg - 1; i++) this.ix.push(k, k + i + 1, k + i); }
  }
  /** Thin bar between two points. */
  bar(a: number[], b: number[], r: number, col: RGB) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], m = Math.hypot(dx, dy, dz) || 1; let ux = -dz / m, uz = dx / m; const ul = Math.hypot(ux, uz); if (ul < 0.05) { ux = 1; uz = 0; } else { ux /= ul; uz /= ul; }
    const wx = (dy * uz) / m, wy = (dz * ux - dx * uz) / m, wz = (-dy * ux) / m;
    const P = (q: number[], i: number) => { const s = i === 0 || i === 3 ? -r : r, t = i < 2 ? -r : r; return [q[0] + ux * s + wx * t, q[1] + wy * t, q[2] + uz * s + wz * t]; };
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(P(a, i), P(b, i), P(b, j), P(a, j), col); }
  }
  get empty() { return !this.ix.length; }
  build(): any {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    const n = new Int8Array(this.n.length); for (let i = 0; i < n.length; i++) n[i] = Math.round(this.n[i] * 127);
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true));
    const c = new Uint8Array(this.c.length); for (let i = 0; i < c.length; i++) c[i] = Math.min(255, Math.sqrt(this.c[i]) * 255);
    g.setAttribute('tint', new THREE.BufferAttribute(c, 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('layer', new THREE.BufferAttribute(new Uint8Array(this.l), 1));
    g.setIndex(this.l.length > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.ix), 1) : new THREE.BufferAttribute(new Uint16Array(this.ix), 1));
    g.computeBoundingSphere(); return g;
  }
}
