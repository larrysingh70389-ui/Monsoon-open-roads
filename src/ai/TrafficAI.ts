import * as THREE from 'three';
import { clamp, wrapAngle } from '../core/math';
import type { Effects } from '../rendering/Effects';
import { Body, Box, IMMOVABLE, box, boxBox, boxCollider, contact, respond } from '../physics/Collision';
import type { VehiclePhysics } from '../physics/VehiclePhysics';
import { VEHICLES } from '../vehicles/VehicleDatabase';
import { bus, lorry, mergedCar, rickshaw } from '../vehicles/VehicleFactory';
import { Edge, ROAD } from '../world/RoadGenerator';
import { type WorldData, newGround } from '../world/WorldData';

interface Kind { name: string; L: number; W: number; mass: number; v: number; weight: number; colors: number[]; lamp: [number, number, number]; tail: number }
const KINDS: Kind[] = [
  { name: 'hatch', L: 3.9, W: 1.72, mass: 1050, v: 1, weight: 4, colors: [0xf2f2ee, 0xb7bcc0, 0x8b1c1c, 0x1e4f8a, 0xd8a13a, 0x4b5257], lamp: [0.6, 0.72, 1.95], tail: -2 },
  { name: 'suv', L: 4.75, W: 1.98, mass: 1900, v: 1.05, weight: 2.4, colors: [0xf2f2ee, 0x22262a, 0x6f7a80, 0x7a5a32, 0x243b2c], lamp: [0.7, 0.9, 2.3], tail: -2.4 },
  { name: 'coupe', L: 4.4, W: 1.8, mass: 1300, v: 1.12, weight: 1.2, colors: [0xffffff, 0xb3261e, 0x20262c, 0x3d6fb6], lamp: [0.6, 0.66, 2.1], tail: -2.2 },
  { name: 'rickshaw', L: 2.6, W: 1.3, mass: 420, v: 0.62, weight: 3.4, colors: [0xffffff], lamp: [0, 0.88, 1.3], tail: -1.25 },
  { name: 'lorry', L: 7.9, W: 2.4, mass: 9000, v: 0.72, weight: 1.6, colors: [0xffffff, 0xffe6d0, 0xd0f0ff], lamp: [0.85, 1.12, 3.85], tail: -4 },
  { name: 'bus', L: 9.6, W: 2.5, mass: 9500, v: 0.78, weight: 1.2, colors: [0xffffff, 0xbfe6ff, 0xffd9a8], lamp: [0.95, 0.95, 4.85], tail: -4.85 },
];
interface Car { on: boolean; k: number; slot: number; e: Edge; f: boolean; s: number; lane: number; v: number; cruise: number; x: number; y: number; z: number; yaw: number; pitch: number; turn: [number, number][] | null; ti: number; tp: number; ty: number; next: { e: Edge; f: boolean } | null; hit: number; vx: number; vz: number; w: number; brake: boolean; near: boolean; c: number }

/** Left-hand traffic on fixed lanes. Cars are pooled and drawn with one instanced mesh per type. */
export class TrafficAI {
  cars: Car[] = []; group = new THREE.Group(); private mesh: any[] = []; active = 0; density = 1; enabled = true; private clock = 0; onNearMiss: () => void = () => 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private eu = new THREE.Euler(0, 0, 0, 'YXZ'); private ps = new THREE.Vector3(); private one = new THREE.Vector3(1, 1, 1); private col = new THREE.Color();
  constructor(private w: WorldData, private max: number) {
    const cfg = (i: string) => VEHICLES.find(v => v.id === i)!, geo = [mergedCar(cfg('sprint')), mergedCar(cfg('nomad')), mergedCar(cfg('kaze')), rickshaw(), lorry(), bus()], mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    for (const g of geo) { const im = new THREE.InstancedMesh(g, mat, max); im.count = 0; im.frustumCulled = false; im.castShadow = true; im.setColorAt(0, new THREE.Color(1, 1, 1)); this.mesh.push(im); this.group.add(im); } for (let i = 0; i < max; i++) this.cars.push({ on: false } as Car);
  }
  /** Signal colour for traffic arriving along x (0) or z (1): 0 green, 1 amber, 2 red. */
  signal(id: string, axis: number) { const t = (this.clock + (id.charCodeAt(1) * 7 + id.charCodeAt(2) * 5)) % 26, a = axis ? (t + 13) % 26 : t; return a < 10 ? 0 : a < 12.4 ? 1 : 2; }
  private spot = { x: 0, y: 0, z: 0, dx: 0, dz: 0, sl: 0 }; private counts = KINDS.map(() => 0);
  /** Writes into `o`; the per-frame path reuses one object. */
  private lane(e: Edge, f: boolean, s: number, lane: number, o = { x: 0, y: 0, z: 0, dx: 0, dz: 0, sl: 0 }) { const u = clamp((f ? s : e.len - s) / e.len, 0, 1) * (e.n - 1), i = Math.min(u | 0, e.n - 2), t = u - i, d = f ? 1 : -1, tx = (e.tx[i] + (e.tx[i + 1] - e.tx[i]) * t) * d, tz = (e.tz[i] + (e.tz[i + 1] - e.tz[i]) * t) * d; o.x = e.x[i] + (e.x[i + 1] - e.x[i]) * t + tz * lane; o.y = e.y[i] + (e.y[i + 1] - e.y[i]) * t; o.z = e.z[i] + (e.z[i + 1] - e.z[i]) * t - tx * lane; o.dx = tx; o.dz = tz; o.sl = ((e.y[i + 1] - e.y[i]) / (e.s[i + 1] - e.s[i])) * d; return o; }
  private spawn(c: Car, px: number, pz: number, vx: number, vz: number, first: boolean) {
    for (let tries = 0; tries < 14; tries++) {
      const e = this.w.net.edges[(Math.random() * this.w.net.edges.length) | 0]; if (e.type === 'dirt' || e.type === 'strip') continue; const i = 3 + ((Math.random() * (e.n - 6)) | 0), dx = e.x[i] - px, dz = e.z[i] - pz, d = Math.hypot(dx, dz); if (d > 430 || d < (first ? 40 : 170)) { if (tries > 9) return; continue; } if (!first && dx * vx + dz * vz < 0 && Math.random() < 0.7) continue;
      let r = Math.random() * KINDS.reduce((a, k) => a + k.weight, 0), k = 0; while ((r -= KINDS[k].weight) > 0) k++; if (e.type === 'ghat' && k === 5) k = 0; if (e.type === 'exp' && k === 3) k = 0;
      const f = Math.random() < 0.5, s = f ? e.s[i] : e.len - e.s[i], R = ROAD[e.type], lane = R.lanes > 1 ? (Math.random() < 0.6 ? 6 : 2.4) : R.lane; const p = this.lane(e, f, s, lane); if (this.cars.some(o => o.on && Math.hypot(o.x - p.x, o.z - p.z) < 16)) continue; const cr = R.speed * KINDS[k].v * (0.85 + Math.random() * 0.3);
      Object.assign(c, { on: true, k, e, f, s, lane, v: cr * 0.8, cruise: cr, x: p.x, y: p.y, z: p.z, yaw: Math.atan2(p.dx, p.dz), pitch: 0, turn: null, ti: 0, tp: 0, ty: 0, next: null, hit: 0, vx: 0, vz: 0, w: 0, brake: false, near: false, c: KINDS[k].colors[(Math.random() * KINDS[k].colors.length) | 0] }); return;
    }
  }
  private choose(c: Car) { const n = this.w.net.nodes[c.f ? c.e.b : c.e.a], o = n.edges.filter(i => i !== c.e.i && this.w.net.edges[i].type !== 'dirt' && this.w.net.edges[i].type !== 'strip'), i = o.length ? o[(Math.random() * o.length) | 0] : c.e.i, e = this.w.net.edges[i]; c.next = { e, f: e.a === n.id && !(i === c.e.i && c.f) }; }
  update(dt: number, player: VehiclePhysics, solids: VehiclePhysics[], fx: Effects, night: number, scale: number) {
    this.clock += dt; const P = player.p, want = this.enabled ? Math.round(this.max * this.density * scale) : 0; this.active = 0; const counts = this.counts.fill(0); let n = 0;
    for (const c of this.cars) {
      n++; if (c.on) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d > 480 || (n > want && d > 60) || (c.hit > 5 && d > 40) || c.hit > 8) c.on = false; } if (!c.on) { if (n <= want && Math.random() < 0.12) this.spawn(c, P.x, P.z, player.v.x, player.v.z, this.clock < 2); if (!c.on) continue; } this.active++; const K = KINDS[c.k];
      if (c.hit > 0) { c.hit += dt; const f = Math.exp(-1.5 * dt); c.x += c.vx * dt; c.z += c.vz * dt; c.vx *= f; c.vz *= f; c.yaw += c.w * dt; c.w *= f; c.brake = true; this.wreck(c, K, dt); }
      else {
        let gap = 999; const fx0 = Math.sin(c.yaw), fz0 = Math.cos(c.yaw); const see = (x: number, y: number, z: number, L: number) => { const dx = x - c.x, dz = z - c.z, a = dx * fx0 + dz * fz0, b = dx * fz0 - dz * fx0; if (a > 0 && a < 46 && Math.abs(b) < 1.9 && Math.abs(y - c.y) < 3) gap = Math.min(gap, a - (K.L + L) / 2); };
        for (const o of this.cars) if (o.on && o !== c) see(o.x, o.y, o.z, KINDS[o.k].L); for (const s of solids) see(s.p.x, s.p.y - 0.5, s.p.z, s.c.L);
        const nd = this.w.net.nodes[c.f ? c.e.b : c.e.a], left = c.e.len - c.s; let v = c.cruise; if (!c.turn && left < 45) { if (!c.next) this.choose(c); v = Math.min(v, nd.edges.length > 2 ? 9 : c.cruise); if (nd.lights) { const ax = Math.abs(fx0) > 0.7 ? 0 : 1, st = this.signal(nd.id, ax), stop = left - nd.r - 2.5 - K.L / 2; if (st && stop > -1) gap = Math.min(gap, stop + 3.4); } } if (c.turn) v = Math.min(v, 7.5);
        if (gap < 40) v = Math.min(v, Math.max(0, (gap - 3.6) * 0.62)); const dv = clamp(v - c.v, -8 * dt, 2.6 * dt); c.brake = dv < -0.5 * dt || c.v < 0.3; c.v = Math.max(0, c.v + dv); let step = c.v * dt;
        if (c.turn) { while (step > 0 && c.turn) { const a = c.turn[c.ti], b = c.turn[c.ti + 1]; if (!b) { c.turn = null; c.e = c.next!.e; c.f = c.next!.f; c.next = null; const R = ROAD[c.e.type]; c.lane = R.lanes > 1 ? 6 : R.lane; c.s = this.w.net.nodes[c.f ? c.e.a : c.e.b].r + 3; break; } const l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = l - c.tp; if (step < r) { c.tp += step; step = 0; } else { step -= r; c.ti++; c.tp = 0; continue; } const t = c.tp / l; c.x = a[0] + (b[0] - a[0]) * t; c.z = a[1] + (b[1] - a[1]) * t; c.y = c.ty; c.yaw += wrapAngle(Math.atan2(b[0] - a[0], b[1] - a[1]) - c.yaw) * Math.min(1, dt * 7); c.pitch *= 0.9; } }
        else { c.s += step; if (c.s > c.e.len - nd.r - 3) { if (!c.next) this.choose(c); const nx = c.next!, R = ROAD[nx.e.type], nl = R.lanes > 1 ? 6 : R.lane, a = this.lane(c.e, c.f, c.s, c.lane), b = this.lane(nx.e, nx.f, nd.r + 3, nl); c.turn = [[a.x, a.z], ...this.w.net.junction(nd, a.x, a.z, a.dx, a.dz, b.x, b.z, b.dx, b.dz), [b.x, b.z]]; c.ti = 0; c.tp = 0; c.ty = nd.y; } else { const p = this.lane(c.e, c.f, c.s, c.lane, this.spot); c.x = p.x; c.y = p.y; c.z = p.z; c.yaw += wrapAngle(Math.atan2(p.dx, p.dz) - c.yaw) * Math.min(1, dt * 8); c.pitch = -Math.atan(p.sl); } }
      }
      // contact with physics cars
      for (const s of solids) { const dx = s.p.x - c.x, dz = s.p.z - c.z, far = (K.L + s.c.L) / 2 + 1; if (dx * dx + dz * dz > far * far || Math.abs(s.p.y - s.c.cg - c.y) > 2) continue; if (!boxBox(s.outline(), this.outline(c, K, this.bA), (s.v.x - (c.hit ? c.vx : Math.sin(c.yaw) * c.v)) * dt, (s.v.z - (c.hit ? c.vz : Math.cos(c.yaw) * c.v)) * dt, s.contact)) continue;
        const o = this.body(c, K, this.oA), k = K.mass / (K.mass + s.c.mass), J = s.settle(o, 0.15, 0.22, k), C = s.contact; c.x -= C.nx * C.depth * (1 - k); c.z -= C.nz * C.depth * (1 - k); if (J / K.mass > 1 || c.hit) { c.vx = o.vx; c.vz = o.vz; c.w = clamp(o.w, -5, 5); c.hit = Math.max(c.hit, 0.001); } else c.v = Math.max(0, Math.min(c.v, o.vx * Math.sin(c.yaw) + o.vz * Math.cos(c.yaw))); }
      if (!c.hit && !c.near) { const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz); if (d < K.W / 2 + 2.3 && player.speed > 22 && Math.abs(P.y - c.y) < 2) { c.near = true; this.onNearMiss(); } } else if (c.near && Math.hypot(P.x - c.x, P.z - c.z) > 20) c.near = false;
      const im = this.mesh[c.k], ix = counts[c.k]++; this.q.setFromEuler(this.eu.set(c.pitch, c.yaw, 0)); this.m.compose(this.ps.set(c.x, c.y, c.z), this.q, this.one); im.setMatrixAt(ix, this.m); im.setColorAt(ix, this.col.setHex(c.c));
      if (Math.hypot(c.x - P.x, c.z - P.z) < 130) fx.blob(c.x, c.y, c.z, c.yaw, c.pitch, K.W, K.L); const fxx = Math.sin(c.yaw), fzz = Math.cos(c.yaw), [lx, ly, lz] = K.lamp; if (night > 0.25) for (const s of lx ? [-1, 1] : [0]) fx.halo(c.x + fxx * lz + fzz * lx * s, c.y + ly, c.z + fzz * lz - fxx * lx * s, 0.9 * night, 0.8 * night, 0.55 * night, 1.1); if (c.brake || night > 0.25) { const b = c.brake ? 0.8 : 0.3; for (const s of [-1, 1]) fx.halo(c.x + fxx * K.tail + fzz * lx * s, c.y + ly + 0.1, c.z + fzz * K.tail - fxx * lx * s, b, b * 0.06, 0.02, c.brake ? 0.8 : 0.5); }
    }
    this.mesh.forEach((im, i) => { im.count = counts[i]; im.visible = counts[i] > 0; if (counts[i]) { for (const [a, k] of [[im.instanceMatrix, 16], [im.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, counts[i] * k); a.needsUpdate = true; } } });
  }
  private bA = box(); private bB = box(); private oA: Body = { x: 0, z: 0, vx: 0, vz: 0, w: 0, im: 0, iI: 0 }; private oB: Body = { x: 0, z: 0, vx: 0, vz: 0, w: 0, im: 0, iI: 0 }; private con = contact(); private g = newGround();
  private outline(c: Car, K: Kind, o: Box) { const s = Math.sin(c.yaw), q = Math.cos(c.yaw); o.x = c.x; o.z = c.z; o.fx = s; o.fz = q; o.lx = q; o.lz = -s; o.hw = K.W / 2; o.hl = K.L / 2; return o; }
  private body(c: Car, K: Kind, o: Body) { o.x = c.x; o.z = c.z; o.vx = c.hit ? c.vx : Math.sin(c.yaw) * c.v; o.vz = c.hit ? c.vz : Math.cos(c.yaw) * c.v; o.w = c.hit ? c.w : 0; o.im = 1 / K.mass; o.iI = 12 / (K.mass * (K.L * K.L + K.W * K.W)); return o; }
  /** A vehicle knocked off its lane slides on the real ground, and stops at walls, posts and other traffic instead of passing through them. */
  private wreck(c: Car, K: Kind, dt: number) {
    const g = this.w.groundAt(c.x, c.z, c.y + 0.4, this.g); c.y += (g.y - c.y) * Math.min(1, dt * 12); c.pitch += (-Math.asin(clamp(g.nx * Math.sin(c.yaw) + g.nz * Math.cos(c.yaw), -0.5, 0.5)) * -1 - c.pitch) * Math.min(1, dt * 6); if (Math.abs(c.vx) + Math.abs(c.vz) + Math.abs(c.w) < 0.05) return;
    const A = this.outline(c, K, this.bA), C = this.con, r = Math.hypot(A.hw, A.hl), done = (o: Body) => { c.vx = o.vx; c.vz = o.vz; c.w = clamp(o.w, -5, 5); };
    this.w.forSolids(c.x, c.z, r, s => { if (c.y > s.y1 || c.y + 1.5 < s.y0 || !boxCollider(A, s, c.vx * dt, c.vz * dt, C)) return; const o = this.body(c, K, this.oA); IMMOVABLE.x = s.x; IMMOVABLE.z = s.z; respond(o, IMMOVABLE, C, 0.15, 0.3); done(o); A.x = c.x += C.nx * C.depth; A.z = c.z += C.nz * C.depth; });
    for (const n of this.cars) { if (!n.on || n === c) continue; const N = KINDS[n.k], far = r + N.L / 2 + 1; if (Math.abs(n.x - c.x) > far || Math.abs(n.z - c.z) > far || Math.abs(n.y - c.y) > 2 || !boxBox(A, this.outline(n, N, this.bB), c.vx * dt, c.vz * dt, C)) continue; const o = this.body(c, K, this.oA), q = this.body(n, N, this.oB), J = respond(o, q, C, 0.15, 0.25), k = N.mass / (N.mass + K.mass); done(o); A.x = c.x += C.nx * C.depth * k; A.z = c.z += C.nz * C.depth * k; n.x -= C.nx * C.depth * (1 - k); n.z -= C.nz * C.depth * (1 - k); if (J / N.mass > 0.8 || n.hit) { n.vx = q.vx; n.vz = q.vz; n.w = clamp(q.w, -5, 5); n.hit = Math.max(n.hit, 0.001); } }
  }
  clear() { for (const c of this.cars) c.on = false; this.clock = 0; }
}
