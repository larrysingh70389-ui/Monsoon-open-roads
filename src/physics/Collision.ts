import type { Collider } from '../world/WorldData';

/**
 * Collision shapes and response, seen from above. Cars are boxes; the world is boxes and posts. These shapes are separate from what is drawn.
 * Left is (lx, lz), forward is (fx, fz); both are unit vectors on the ground plane.
 */
export interface Box { x: number; z: number; lx: number; lz: number; fx: number; fz: number; hw: number; hl: number }
/** Anything that can be pushed. im and iI are one over mass and one over yaw inertia; zero means it cannot move. */
export interface Body { x: number; z: number; vx: number; vz: number; w: number; im: number; iI: number }
/** nx, nz points out of the other thing, towards the first. */
export interface Contact { nx: number; nz: number; depth: number; x: number; z: number }
export const contact = (): Contact => ({ nx: 0, nz: 0, depth: 0, x: 0, z: 0 });
export const box = (): Box => ({ x: 0, z: 0, lx: 1, lz: 0, fx: 0, fz: 1, hw: 1, hl: 1 });
export const IMMOVABLE: Body = { x: 0, z: 0, vx: 0, vz: 0, w: 0, im: 0, iI: 0 };

/** Box against a round post. (mx, mz) is how far the box moved this step: a fast car is stopped by the face it hit with, not squeezed out sideways. */
export function boxPost(b: Box, px: number, pz: number, r: number, mx: number, mz: number, o: Contact): boolean {
  const dx = px - b.x, dz = pz - b.z, u = dx * b.lx + dz * b.lz, v = dx * b.fx + dz * b.fz, cu = Math.max(-b.hw, Math.min(b.hw, u)), cv = Math.max(-b.hl, Math.min(b.hl, v)); let a = u - cu, c = v - cv; const d = Math.hypot(a, c); if (d >= r) return false; let hu = cu, hv = cv;
  if (d > 1e-5) { a /= d; c /= d; o.depth = r - d; } else {
    const pu = u + mx * b.lx + mz * b.lz, pv = v + mx * b.fx + mz * b.fz, du = b.hw - Math.abs(u), dv = b.hl - Math.abs(v), endOn = Math.abs(pv) > b.hl && Math.abs(pu) <= b.hw + r, sideOn = Math.abs(pu) > b.hw && Math.abs(pv) <= b.hl + r;
    if (endOn !== sideOn ? endOn : dv < du) { a = 0; c = Math.sign(endOn ? pv : v) || 1; hv = c * b.hl; o.depth = b.hl - c * v + r; } else { c = 0; a = Math.sign(sideOn ? pu : u) || 1; hu = a * b.hw; o.depth = b.hw - a * u + r; }
  }
  o.nx = -(a * b.lx + c * b.fx); o.nz = -(a * b.lz + c * b.fz); o.x = b.x + hu * b.lx + hv * b.fx; o.z = b.z + hu * b.lz + hv * b.fz; return true;
}
const AX = new Float64Array(8);
/** Box against box: the direction of least overlap, and the middle of the corners that are inside. (mx, mz) as above, relative to b. */
export function boxBox(a: Box, b: Box, mx: number, mz: number, o: Contact): boolean {
  const dx = a.x - b.x, dz = a.z - b.z; AX[0] = a.lx; AX[1] = a.lz; AX[2] = a.fx; AX[3] = a.fz; AX[4] = b.lx; AX[5] = b.lz; AX[6] = b.fx; AX[7] = b.fz; let best = 1e9;
  for (let i = 0; i < 8; i += 2) {
    const x = AX[i], z = AX[i + 1], R = Math.abs(x * a.lx + z * a.lz) * a.hw + Math.abs(x * a.fx + z * a.fz) * a.hl + Math.abs(x * b.lx + z * b.lz) * b.hw + Math.abs(x * b.fx + z * b.fz) * b.hl, s = dx * x + dz * z, ov = R - Math.abs(s); if (ov <= 0) return false;
    // an axis the two were still apart on a moment ago is the one they met on
    const was = s - (mx * x + mz * z), fresh = Math.abs(was) >= R - 0.02 ? 0.25 : 1, sg = (fresh < 1 ? was : s) < 0 ? -1 : 1, depth = R - s * sg; if (depth * fresh < best) { best = depth * fresh; o.nx = x * sg; o.nz = z * sg; o.depth = depth; }
  }
  let n = 0, X = 0, Z = 0; for (let p = 0; p < 2; p++) { const q = p ? b : a, h = p ? a : b; for (let i = 0; i < 4; i++) { const su = i & 1 ? 1 : -1, sv = i & 2 ? 1 : -1, x = q.x + q.lx * q.hw * su + q.fx * q.hl * sv, z = q.z + q.lz * q.hw * su + q.fz * q.hl * sv, ex = x - h.x, ez = z - h.z; if (Math.abs(ex * h.lx + ez * h.lz) <= h.hw + 0.01 && Math.abs(ex * h.fx + ez * h.fz) <= h.hl + 0.01) { n++; X += x; Z += z; } } }
  if (n) { o.x = X / n; o.z = Z / n; } else { const k = o.depth * 0.5; o.x = (a.x + b.x) / 2 + o.nx * k; o.z = (a.z + b.z) / 2 + o.nz * k; } return true;
}
const SB = box();
export function boxCollider(b: Box, s: Collider, mx: number, mz: number, o: Contact) { if (s.r) return boxPost(b, s.x, s.z, s.r, mx, mz, o); SB.x = s.x; SB.z = s.z; SB.lx = s.c; SB.lz = -s.s; SB.fx = s.s; SB.fz = s.c; SB.hw = s.hw; SB.hl = s.hd; return boxBox(b, SB, mx, mz, o); }

/** What the last call to respond() did, for sound and sparks. */
export const last = { closing: 0, sliding: 0, impulse: 0 };
/** Equal and opposite impulses at the contact: bounce, then friction. Slow contacts do not bounce, which is what keeps resting cars still. */
export function respond(a: Body, b: Body, c: Contact, bounce: number, mu: number): number {
  const ax = c.x - a.x, az = c.z - a.z, bx = c.x - b.x, bz = c.z - b.z, rvx = a.vx + a.w * az - b.vx - b.w * bz, rvz = a.vz - a.w * ax - b.vz + b.w * bx, vn = rvx * c.nx + rvz * c.nz; last.closing = Math.max(0, -vn); last.sliding = 0; last.impulse = 0; if (vn >= 0) return 0;
  const eff = (x: number, z: number) => { const p = az * x - ax * z, q = bz * x - bx * z; return a.im + b.im + p * p * a.iI + q * q * b.iI; }, hit = (x: number, z: number, j: number) => { a.vx += x * j * a.im; a.vz += z * j * a.im; a.w += (az * x - ax * z) * j * a.iI; b.vx -= x * j * b.im; b.vz -= z * j * b.im; b.w -= (bz * x - bx * z) * j * b.iI; };
  const e = vn > -1.2 ? 0 : bounce, j = (-(1 + e) * vn) / eff(c.nx, c.nz); hit(c.nx, c.nz, j); const tx = -c.nz, tz = c.nx, vt = rvx * tx + rvz * tz; last.sliding = Math.abs(vt); if (last.sliding > 0.03) hit(tx, tz, -Math.sign(vt) * Math.min(mu * j, last.sliding / eff(tx, tz))); last.impulse = j; return j;
}
