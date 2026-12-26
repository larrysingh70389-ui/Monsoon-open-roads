import { clamp, lerp, smooth } from '../core/math';
import type { VehicleConfig } from '../vehicles/VehicleDatabase';
import { Collider, SURFACE, WorldData, newGround } from '../world/WorldData';
import { Body, Box, IMMOVABLE, box, boxBox, boxCollider, contact, last, respond } from './Collision';
import { Drivetrain } from './Drivetrain';
import { reverseThrottle, steerLock, steerRate } from './Steering';
import { CURVE_SLOPE, PEAK_ALPHA, PEAK_KAPPA, loadFactor, slipCurve, surfaceGrip } from './TireModel';

export interface Controls { throttle: number; brake: number; steer: number; hand: number; /** Multiplies the steering rate: the sensitivity setting. */ quick?: number }
export interface Assists { abs: boolean; tc: number; esc: number; steer: number; manual: boolean }
export const DEFAULT_ASSISTS: Assists = { abs: true, tc: 0.7, esc: 0.55, steer: 0.6, manual: false };
export interface Wheel { x: number; z: number; w: number; spin: number; comp: number; load: number; slip: number; kappa: number; alpha: number; steer: number; surf: number; hit: boolean; cx: number; cy: number; cz: number }
const G = 9.81;
/** Seconds a held brake keeps the car still before reverse engages. */
const REVERSE_DWELL = 0.45;

/**
 * Six-degree-of-freedom car body on four raycast struts. Local axes: +z forward, +y up, +x left.
 * Runs at a fixed step chosen by the caller; nothing here depends on frame rate.
 */
export class VehiclePhysics {
  p = { x: 0, y: 0, z: 0 }; q = { x: 0, y: 0, z: 0, w: 1 }; v = { x: 0, y: 0, z: 0 }; w = { x: 0, y: 0, z: 0 };
  prev = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };
  R = new Float64Array(9); // columns: left, up, forward
  wheels: Wheel[] = []; drive: Drivetrain; steerPos = 0; speed = 0; fwdSpeed = 0; airborne = 0; impact = 0; scrape = 0; onRoad = true; drift = 0; ax = 0; ay = 0; braking = false; /** Brake pressure actually applied, 0 to 1, and whether anti-lock is working. */ brakeP = 0; absOn = false; reversing = false;
  private brk0 = 0; private still = 0; assists: Assists = { ...DEFAULT_ASSISTS }; wet = 0; gripScale = 1; powerScale = 1; upsideT = 0;
  private I = { x: 0, y: 0, z: 0 }; private k: number[] = []; private d: number[] = []; private rest: number; private hy: number; private g = newGround(); private pv = 0; private pl = 0;

  constructor(public c: VehicleConfig, public world: WorldData) {
    this.drive = new Drivetrain(c); const m = c.mass, H = 1.2;
    this.I = { x: (m * (c.L * c.L + H * H)) / 12.5, y: (m * (c.L * c.L + c.W * c.W)) / 12.5, z: (m * (c.W * c.W + H * H)) / 11 };
    const a = c.wb * (1 - c.front), b = c.wb * c.front; // CG to front and rear axle
    for (const [x, z] of [[1, a], [-1, a], [1, -b], [-1, -b]]) this.wheels.push({ x: (x * c.track) / 2, z, w: 0, spin: 0, comp: 0, load: 0, slip: 0, kappa: 0, alpha: 0, steer: 0, surf: 0, hit: false, cx: 0, cy: 0, cz: 0 });
    const sag = G / (2 * Math.PI * c.hz) ** 2;
    for (let i = 0; i < 4; i++) { const ms = (m / 2) * (i < 2 ? c.front : 1 - c.front), k = ms * (2 * Math.PI * c.hz) ** 2; this.k.push(k); this.d.push(2 * c.damp * Math.sqrt(k * ms)); }
    // strut top sits so that the static ride height puts the CG at c.cg
    this.rest = c.travel; this.hy = c.wheelR + this.rest - sag - c.cg;
  }
  place(x: number, y: number, z: number, yaw: number) {
    this.p = { x, y: y + this.c.cg + 0.05, z }; this.q = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }; this.v = { x: 0, y: 0, z: 0 }; this.w = { x: 0, y: 0, z: 0 }; this.steerPos = 0; this.brk0 = 1; this.still = 0; this.upsideT = 0; this.stuckT = 0; this.nx = 1e9; this.drive.gear = 1; this.drive.shiftT = 0; this.drive.rpm = 900;
    // lie along the slope
    this.rot(); const g = this.world.groundAt(x, z, y, this.g), f = this.R, pitch = -Math.asin(clamp(-(g.nx * f[6] + g.nz * f[8]) / 1, -0.5, 0.5)); const s = Math.sin(pitch / 2), c = Math.cos(pitch / 2), q = this.q; this.q = { x: q.w * s, y: q.y * c, z: -q.y * s, w: q.w * c };
    for (const w of this.wheels) { w.w = 0; w.comp = 0; } this.rot(); this.save(); this.speed = this.fwdSpeed = 0; this.pv = this.pl = 0;
  }
  save() { const { p, q, prev } = this; prev.x = p.x; prev.y = p.y; prev.z = p.z; prev.qx = q.x; prev.qy = q.y; prev.qz = q.z; prev.qw = q.w; }
  rot() { const { x, y, z, w } = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y + z * w); R[2] = 2 * (x * z - y * w); R[3] = 2 * (x * y - z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z + x * w); R[6] = 2 * (x * z + y * w); R[7] = 2 * (y * z - x * w); R[8] = 1 - 2 * (x * x + y * y); }
  get yaw() { return Math.atan2(this.R[6], this.R[8]); }

  step(dt: number, inp: Controls) {
    this.save(); this.rot(); const { p, v, w, R, c, wheels, drive, assists: as } = this, m = c.mass;
    const lx = R[0], ly = R[1], lz = R[2], ux = R[3], uy = R[4], uz = R[5], fx = R[6], fy = R[7], fz = R[8];
    const vf = v.x * fx + v.y * fy + v.z * fz, vl = v.x * lx + v.y * ly + v.z * lz, av = Math.abs(vf); this.fwdSpeed = vf; this.speed = Math.hypot(v.x, v.y, v.z);

    // pedals: holding the brake at rest selects reverse in automatic
    let thr = clamp(inp.throttle, 0, 1), brk = clamp(inp.brake, 0, 1);
    if (!as.manual) { 
      // a brake held from speed stops the car and holds it a moment; pressing it again at rest selects reverse at once
      const fresh = this.brk0 <= 0.1; this.brk0 = brk; this.still = brk > 0.1 && Math.abs(vf) < 0.5 ? this.still + dt : 0;
      if (drive.gear > 0 && brk > 0.1 && vf < 0.8 && thr < 0.1 && (fresh || this.still > REVERSE_DWELL)) drive.select(-1); else if (drive.gear < 0 && thr > 0.1 && vf > -0.8) drive.select(1);
      if (drive.gear < 0) { const t = thr; thr = brk * reverseThrottle(vf); brk = t; }
    } else if (drive.gear < 0) { if (vf > 2) drive.gear = 1; thr *= reverseThrottle(vf); }
    this.reversing = drive.gear < 0; this.braking = brk > 0.05; this.brakeP = brk; this.absOn = false;

    // steering: lock shrinks with speed so full input asks for roughly the grip available
    const want = -clamp(inp.steer, -1, 1), slipA = av > 4 ? Math.atan2(vl, av) : 0, drifting = clamp((Math.abs(slipA) - 0.12) / 0.2, 0, 1), mu = c.grip * (1 - 0.22 * this.wet) * this.gripScale;
    const lock = steerLock(c, av, mu, as.steer > 0.01), maxL = (c.lock * Math.PI) / 180;
    let tgt = want * lock * c.steer; if (as.steer > 0 && vf > 0) { // wheels ease into a slide; less so when the driver is already turning that way
      const help = clamp(slipA * as.steer * (0.35 + 0.65 * drifting), -0.6, 0.6); tgt += Math.sign(help) === Math.sign(want) ? help * (1 - 0.5 * Math.abs(want)) : help; }
    const back = want === 0 || Math.sign(tgt) !== Math.sign(this.steerPos), rate = steerRate(av, back) * (inp.quick || 1) * dt; this.steerPos = clamp(this.steerPos + clamp(tgt - this.steerPos, -rate, rate), -maxL, maxL);

    // powertrain
    const F = c.drive === 'FWD' ? 1 : c.drive === 'RWD' ? 0 : c.split, dw = F * (wheels[0].w + wheels[1].w) * 0.5 + (1 - F) * (wheels[2].w + wheels[3].w) * 0.5;
    let ds = 0; for (let i = 0; i < 4; i++) if (i < 2 ? F > 0 : F < 1) ds = Math.max(ds, wheels[i].hit ? wheels[i].kappa * Math.sign(vf || 1) : 0.0);
    if (as.tc > 0 && drive.gear > 0) thr *= 1 - as.tc * clamp((ds - PEAK_KAPPA * (1.15 + drifting * 1.5)) / 0.16, 0, 0.94);
    const T = drive.update(dt, dw, thr, ds, as.manual) * this.powerScale;

    let Fx = 0, Fy = -m * G, Fz = 0, Tx = 0, Ty = 0, Tz = 0, ground = 0, load = 0; const N0 = (m * G) / 4; let road = 0;
    const biasF = (c as any).bias ?? 0.6, Bmax = m * G * c.brake * c.wheelR * 1.25;
    for (let i = 0; i < 4; i++) {
      const W = wheels[i], hx = lx * W.x + ux * this.hy + fx * W.z, hyy = ly * W.x + uy * this.hy + fy * W.z, hz = lz * W.x + uz * this.hy + fz * W.z, ox = p.x + hx, oy = p.y + hyy, oz = p.z + hz, reach = this.rest + c.wheelR;
      const sx = ox - ux * reach, sz = oz - uz * reach, g = this.world.groundAt(sx, sz, oy - uy * reach * 0.6, this.g), un = ux * g.nx + uy * g.ny + uz * g.nz; const S = SURFACE[g.surf];
      let gy = g.y; if (S.rough) gy += S.rough * (Math.sin(sx * 2.1 + sz * 0.7) * Math.sin(sz * 1.7 - sx * 0.5) + 0.6 * Math.sin(sx * 5.3) * Math.sin(sz * 4.9));
      const t = un > 0.2 ? ((ox - sx) * g.nx + (oy - gy) * g.ny + (oz - sz) * g.nz) / un : 99, comp = reach - t;
      W.steer = i < 2 ? this.steerPos * (1 + 0.1 * Math.sign(this.steerPos) * (i ? -1 : 1)) : 0; W.surf = g.surf;
      const wt = T * (i < 2 ? F : 1 - F) * 0.5; W.hit = comp > 0;
      const other = wheels[i ^ 1], lsd = (i < 2 ? F > 0 : F < 1) ? clamp((other.w - W.w) * c.lsd * 60, -Math.abs(wt) * 0.7 - 60, Math.abs(wt) * 0.7 + 60) : 0;
      let bt = brk * Bmax * (i < 2 ? biasF : 1 - biasF) * 0.5; if (i > 1) bt += inp.hand * m * G * 0.55 * c.wheelR;
      if (!W.hit) { W.comp = Math.max(0, W.comp - dt * 2); W.load = 0; W.slip = 0; W.kappa = 0; W.w += (dt * (wt + lsd)) / 1.6; W.w -= clamp(W.w, -(bt * dt) / 1.6, (bt * dt) / 1.6); W.w = clamp(W.w, -400, 400); W.spin += W.w * dt; W.cx = ox - ux * reach; W.cy = oy - uy * reach; W.cz = oz - uz * reach; continue; }
      ground++; if (g.surf === 0) road++;
      const ccx = ox - ux * t, ccy = oy - uy * t, ccz = oz - uz * t, rx = ccx - p.x, ry = ccy - p.y, rz = ccz - p.z; W.cx = ccx; W.cy = ccy; W.cz = ccz;
      const vx = v.x + w.y * rz - w.z * ry, vy = v.y + w.z * rx - w.x * rz, vz = v.z + w.x * ry - w.y * rx, vn = vx * g.nx + vy * g.ny + vz * g.nz;
      const cc = Math.min(comp, this.rest), roll = (Math.max(W.comp, 0) - Math.max(other.comp, 0)) * this.k[i] * 0.35; W.comp = cc;
      let N = this.k[i] * cc + roll - this.d[i] * vn * (vn > 0 ? 1.15 : 0.9); if (comp > this.rest) N += this.k[i] * 5 * (comp - this.rest); N = clamp(N, 0, N0 * 7);
      // tyre frame on the contact plane
      const cs = Math.cos(W.steer), sn = Math.sin(W.steer); let ax = fx * cs + lx * sn, ay = fy * cs + ly * sn, az = fz * cs + lz * sn; const an = ax * g.nx + ay * g.ny + az * g.nz; ax -= an * g.nx; ay -= an * g.ny; az -= an * g.nz; const al = 1 / Math.hypot(ax, ay, az); ax *= al; ay *= al; az *= al;
      const bx = g.ny * az - g.nz * ay, by = g.nz * ax - g.nx * az, bz = g.nx * ay - g.ny * ax; // left
      const vlon = vx * ax + vy * ay + vz * az, vlat = vx * bx + vy * by + vz * bz, ref = Math.max(Math.abs(vlon), 3.2);
      const muW = c.grip * (i > 1 ? c.gripR * (1 - 0.42 * inp.hand) : 1) * surfaceGrip(g.surf, this.wet, c.dirt) * loadFactor(N, N0) * this.gripScale, D = muW * N;
      const alpha = Math.atan(vlat / ref); let kap = (W.w * c.wheelR - vlon) / ref; W.alpha = alpha;
      if (as.abs && inp.hand < 0.1 && bt > 0 && av > 3) { const cut = clamp((-kap * Math.sign(vlon) - PEAK_KAPPA * 0.85) / 0.05, 0, 0.93); if (cut > 0.25) this.absOn = true; bt *= 1 - cut; }
      // implicit wheel-speed update: stable for any stiffness and step size
      const Iw = 1.25 + (i < 2 ? F : 1 - F) * 0.9, sA = alpha / PEAK_ALPHA, stiff = (D * CURVE_SLOPE) / PEAK_KAPPA / ref, sk0 = kap / PEAK_KAPPA, s0 = Math.sqrt(sk0 * sk0 + sA * sA), lon = s0 < 1e-4 ? 0 : (D * slipCurve(s0) * sk0) / s0;
      const den = Iw + dt * c.wheelR * c.wheelR * stiff; let nw = W.w + (dt * (wt + lsd - lon * c.wheelR)) / den; const bd = (dt * bt) / den; const still = 0; nw = Math.abs(nw - still) <= bd ? still : nw - Math.sign(nw) * bd; W.w = clamp(nw, -400, 400); W.spin += W.w * dt;
      kap = clamp((W.w * c.wheelR - vlon) / ref, -4, 4); W.kappa = kap; const sk = kap / PEAK_KAPPA, s = Math.hypot(sk, sA); W.slip = s;
      const k2 = s < 1e-4 ? 0 : (D * slipCurve(s)) / s; let fl = k2 * sk, fs = -k2 * sA; const msh = m * 0.25, ls = (Math.abs(vlat) * msh) / dt * 0.5; fs = clamp(fs, -ls, ls); if (Math.abs(vlon) < 1.2) { const q = (Math.abs(vlon) * msh) / dt * 0.6 + Math.abs(wt) / c.wheelR + (bt > 0 ? 0 : 40); fl = clamp(fl, -q, q); }
      fl -= Math.sign(vlon) * Math.min(N * S.drag * (g.surf ? 1 / c.dirt : 1), (Math.abs(vlon) * msh) / dt * 0.3);
      const X = g.nx * N + ax * fl + bx * fs, Y = g.ny * N + ay * fl + by * fs, Z = g.nz * N + az * fl + bz * fs; Fx += X; Fy += Y; Fz += Z;
      // apply slightly above the contact patch: tames roll without hiding weight transfer
      const lift = c.cg * 0.3, qx = rx + ux * lift, qy = ry + uy * lift, qz = rz + uz * lift; Tx += qy * Z - qz * Y; Ty += qz * X - qx * Z; Tz += qx * Y - qy * X; W.load = N; load += N;
    }
    this.airborne = ground ? 0 : this.airborne + dt; this.onRoad = road > 1;

    // aerodynamics
    const s2 = this.speed * this.speed, drag = 0.61 * c.cda * this.speed * (1); Fx -= v.x * drag; Fy -= v.y * drag; Fz -= v.z * drag; const df = Math.min(c.down * s2, m * G * 1.6) * (ground ? 1 : 0.2); Fx -= ux * df; Fy -= uy * df; Fz -= uz * df;

    // stability control nudges yaw rate towards what the front wheels ask for
    const yr = w.x * ux + w.y * uy + w.z * uz; if (ground > 1 && as.esc > 0 && av > 5) { const cap = (mu * G) / av, des = clamp((vf * Math.tan(this.steerPos)) / (c.wb * (1 + 0.0022 * vf * vf)), -cap, cap), esc = clamp(as.esc + c.calm, 0, 1), relax = inp.hand > 0.1 ? 0 : 1 - drifting * 0.55 * (1 - esc) * Math.abs(want); const t = (des - yr) * this.I.y * lerp(3.4, 7.5, smooth(12, 34, av)) * esc * relax - (yr - this.ay / Math.max(av, 5)) * this.I.y * 5.5 * esc * relax * (1 - drifting) * smooth(8, 24, av); /* second part: settles the nose as the car takes its set */ Tx += ux * t; Ty += uy * t; Tz += uz * t; }
    if (!ground) { const k = this.I.x * 1.4; Tx -= w.x * k; Tz -= w.z * k; Ty -= w.y * this.I.y * 0.5; }

    // integrate
    v.x += (Fx / m) * dt; v.y += (Fy / m) * dt; v.z += (Fz / m) * dt;
    const I = this.I; let wl = w.x * lx + w.y * ly + w.z * lz, wu = w.x * ux + w.y * uy + w.z * uz, wf = w.x * fx + w.y * fy + w.z * fz; const tl = Tx * lx + Ty * ly + Tz * lz, tu = Tx * ux + Ty * uy + Tz * uz, tf = Tx * fx + Ty * fy + Tz * fz;
    const a0 = (tl - (I.z - I.y) * wu * wf) / I.x, a1 = (tu - (I.x - I.z) * wl * wf) / I.y, a2 = (tf - (I.y - I.x) * wl * wu) / I.z, dp = 1 - 0.25 * dt; wl = clamp((wl + a0 * dt) * dp, -9, 9); wu = clamp((wu + a1 * dt) * dp, -7, 7); wf = clamp((wf + a2 * dt) * dp, -9, 9);
    if (ground > 2 && this.speed < 0.6 && thr < 0.05 && (brk > 0 || inp.throttle < 0.05)) { const k = Math.exp(-14 * dt); v.x *= k; v.z *= k; wu *= k; }
    w.x = wl * lx + wu * ux + wf * fx; w.y = wl * ly + wu * uy + wf * fy; w.z = wl * lz + wu * uz + wf * fz;
    p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; const q = this.q, h = dt * 0.5, qx = q.x + h * (w.x * q.w + w.y * q.z - w.z * q.y), qy = q.y + h * (w.y * q.w + w.z * q.x - w.x * q.z), qz = q.z + h * (w.z * q.w + w.x * q.y - w.y * q.x), qw = q.w - h * (w.x * q.x + w.y * q.y + w.z * q.z), n = 1 / Math.hypot(qx, qy, qz, qw); q.x = qx * n; q.y = qy * n; q.z = qz * n; q.w = qw * n;
    this.rot(); this.drift = ground > 2 && av > 6 ? Math.abs(Math.atan2(vl, av)) : 0;
    const e = Math.min(1, dt * 9); this.ax += ((vf - this.pv) / dt - this.ax) * e; this.ay += ((vl - this.pl) / dt + yr * vf - this.ay) * e; this.pv = vf; this.pl = vl;
    this.upsideT = R[4] < 0.35 ? this.upsideT + dt : 0; this.impact *= Math.exp(-6 * dt); this.scrape = 0;
    this.hull(); this.collide(dt);
    if (!isFinite(p.x + p.y + p.z + v.x + q.w)) { const s = this.prev; this.place(s.x || 0, (s.y || 40) + 1, s.z || 0, 0); }
  }

  private con = contact(); private bx = box(); private bd: Body = { x: 0, z: 0, vx: 0, vz: 0, w: 0, im: 0, iI: 0 }; private near: Collider[] = []; private nx = 1e9; private nz = 1e9; private turn = 0; /** Seconds spent pushing against something without moving. */ stuckT = 0; touching = false;
  /** The car's outline on the ground. Built from the live configuration, so upgrades and swaps cannot leave a stale one behind. */
  outline(o: Box = this.bx): Box { const { R, p, c } = this; let a = Math.hypot(R[6], R[8]), fx = R[6], fz = R[8]; if (a < 0.3) { fx = R[2]; fz = -R[0]; a = Math.hypot(fx, fz) || 1; } o.x = p.x; o.z = p.z; o.fx = fx / a; o.fz = fz / a; o.lx = o.fz; o.lz = -o.fx; o.hw = c.W * 0.5; o.hl = c.L * 0.5; return o; }
  body(o: Body = this.bd): Body { o.x = this.p.x; o.z = this.p.z; o.vx = this.v.x; o.vz = this.v.z; o.w = this.w.y; o.im = 1 / this.c.mass; o.iI = 1 / (this.I.y * 1.3); return o; }
  /** Applies one contact against something else and moves the car clear of it. share is how much of the overlap this car gives up. */
  settle(o: Body, bounce: number, mu: number, share = 1) { const c = this.con, b = this.body(), j = respond(b, o, c, bounce, mu); this.v.x = b.vx; this.v.z = b.vz; this.w.y = b.w; this.impact = Math.max(this.impact, last.closing); this.scrape = Math.max(this.scrape, last.sliding); this.p.x += c.nx * c.depth * share; this.p.z += c.nz * c.depth * share; this.bx.x = this.p.x; this.bx.z = this.p.z; this.touching = true; return j; }
  get contact() { return this.con; }

  /** Underbody and roof corners against the ground. Upright cars check two of the four lower corners a step, enough for banks and kerbs. */
  private hull() {
    const { p, c, R } = this, tipped = R[4] < 0.75 || this.airborne > 0; this.turn ^= 1; for (let i = 0; i < 8; i++) { const up = i & 2; if (!tipped && (up || (i & 1) !== this.turn)) continue; const a = (i & 1 ? 0.5 : -0.5) * c.W * 0.92, b = up ? 0.75 : -c.cg + c.clear, d = (i & 4 ? 0.46 : -0.46) * c.L, rx = R[0] * a + R[3] * b + R[6] * d, ry = R[1] * a + R[4] * b + R[7] * d, rz = R[2] * a + R[5] * b + R[8] * d, g = this.world.groundAt(p.x + rx, p.z + rz, p.y + ry + 0.4, this.g), pen = (g.y - (p.y + ry)) * g.ny; if (pen <= 0.015) continue;
      this.push(rx, ry, rz, g.nx, g.ny, g.nz, 0.08, 0.4); p.y += Math.min(pen, 0.4) * 0.5; }
    // last resort: a car that has somehow got under the surface is lifted back onto it
    const g = this.world.groundAt(p.x, p.z, p.y, this.g); if (!g.edge && p.y < g.y - 0.15) { p.y = g.y + c.cg; if (this.v.y < 0) this.v.y = 0; }
  }
  /** Resolves one contact with the ground: normal impulse with restitution e, then Coulomb friction. */
  push(rx: number, ry: number, rz: number, nx: number, ny: number, nz: number, e: number, mu: number) {
    const { v, w, c } = this, vx = v.x + w.y * rz - w.z * ry, vy = v.y + w.z * rx - w.x * rz, vz = v.z + w.x * ry - w.y * rx, vn = vx * nx + vy * ny + vz * nz; if (vn >= 0) return 0;
    const im = 1 / c.mass, iy = 1 / (this.I.y * 1.3), eff = (ax: number, ay: number, az: number) => { const cx = ry * az - rz * ay, cy = rz * ax - rx * az, cz = rx * ay - ry * ax; return im + (cx * cx) / this.I.x + cy * cy * iy + (cz * cz) / this.I.z; };
    const ap = (ax: number, ay: number, az: number, j: number) => { v.x += ax * j * im; v.y += ay * j * im; v.z += az * j * im; w.x += ((ry * az - rz * ay) * j) / this.I.x; w.y += (rz * ax - rx * az) * j * iy; w.z += ((rx * ay - ry * ax) * j) / this.I.z; };
    const j = (-(1 + e) * vn) / eff(nx, ny, nz); ap(nx, ny, nz, j); let tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz; const tl = Math.hypot(tx, ty, tz); if (tl > 0.05) { tx /= tl; ty /= tl; tz /= tl; ap(tx, ty, tz, -Math.min(mu * j, tl / eff(tx, ty, tz))); }
    if (vn < -1.5) this.impact = Math.max(this.impact, -vn); this.scrape = Math.max(this.scrape, tl); return j;
  }
  /** The car's box against buildings, trees, posts, parapets and tunnel walls. */
  private collide(dt: number) {
    const { p, c, v } = this, B = this.outline(), C = this.con, reach = Math.hypot(B.hw, B.hl), lo = p.y - c.cg + c.clear + 0.05, hi = p.y - c.cg + c.body.roof; this.touching = false;
    // broad phase: a short list of nearby things, gathered again only after the car has moved on
    if ((p.x - this.nx) ** 2 + (p.z - this.nz) ** 2 > 16) { this.nx = p.x; this.nz = p.z; this.near.length = 0; this.world.forSolids(p.x, p.z, reach + 4.6, s => { this.near.push(s); }); }
    for (let n = 0; n < this.near.length; n++) { const s = this.near[n]; if (lo > s.y1 || hi < s.y0) continue; if (boxCollider(B, s, v.x * dt, v.z * dt, C)) { IMMOVABLE.x = s.x; IMMOVABLE.z = s.z; this.settle(IMMOVABLE, 0.18, 0.25); } }
    let railed = false; this.world.net.forEachNear(p.x, p.z, false, h => { const e = h.e; if ((e.railL[h.i] || e.railR[h.i] || e.railL[h.i + 1] || e.railR[h.i + 1]) && Math.abs(h.y - p.y) < 3) railed = true; });
    if (railed) for (let i = 0; i < 6; i++) this.rail(i & 1 ? 1 : -1, i < 2 ? 1 : i < 4 ? -1 : 0);
    // pinned: trying to go, touching something, getting nowhere
    this.stuckT = this.touching && this.speed < 0.7 && this.drive.load > 0.3 ? this.stuckT + dt : Math.max(0, this.stuckT - dt * 3);
  }
  /** One point of the outline against a parapet or guard rail. Which side of it the middle of the car is on decides the way out. */
  private rail(u: number, w: number) {
    const B = this.bx, C = this.con; let px = B.x + B.lx * B.hw * u + B.fx * B.hl * w, pz = B.z + B.lz * B.hw * u + B.fz * B.hl * w; this.world.net.forEachNear(px, pz, false, h => { if (h.f === 0 || h.f === 1 || this.p.y - this.c.cg > h.y + 1 || h.y - this.p.y > 2) return; const e = h.e, side = h.d < 0 ? e.railL : e.railR; if (!(side[h.i] && side[h.i + 1])) return;
      const tx = e.tx[h.i], tz = e.tz[h.i], mid = (this.p.z - e.z[h.i]) * tx - (this.p.x - e.x[h.i]) * tz, s = h.d < 0 ? 1 : -1, out = Math.abs(mid) > e.hw + 0.7 && mid * h.d > 0, ov = out ? e.hw + 0.95 - Math.abs(h.d) : Math.abs(h.d) - (e.hw + 0.45); if (ov <= 0 || ov > 2.6) return; const q = out ? -s : s; C.nx = -tz * q; C.nz = tx * q; C.depth = ov; C.x = px; C.z = pz; IMMOVABLE.x = px; IMMOVABLE.z = pz; this.settle(IMMOVABLE, 0.12, 0.12); px += C.nx * ov; pz += C.nz * ov; });
  }
  private static B = box(); private static bb: Body = { x: 0, z: 0, vx: 0, vz: 0, w: 0, im: 0, iI: 0 };
  /** Car against car. Both get equal and opposite pushes. */
  static pair(a: VehiclePhysics, b: VehiclePhysics) {
    const dx = a.p.x - b.p.x, dz = a.p.z - b.p.z, m = (a.c.L + b.c.L) * 0.5 + 0.6; if (dx * dx + dz * dz > m * m || Math.abs(a.p.y - b.p.y) > 1.5) return 0;
    const A = a.outline(), B = b.outline(VehiclePhysics.B); if (!boxBox(A, B, (a.v.x - b.v.x) / 60, (a.v.z - b.v.z) / 60, a.con)) return 0; const o = b.body(VehiclePhysics.bb), k = b.c.mass / (a.c.mass + b.c.mass), j = a.settle(o, 0.15, 0.2, k), C = a.con; b.v.x = o.vx; b.v.z = o.vz; b.w.y = o.w; b.p.x -= C.nx * C.depth * (1 - k); b.p.z -= C.nz * C.depth * (1 - k); b.impact = Math.max(b.impact, last.closing); b.scrape = Math.max(b.scrape, last.sliding); return j;
  }
}
