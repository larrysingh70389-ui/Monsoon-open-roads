import { clamp, hash2, wrapAngle } from '../core/math';
import { VehiclePhysics } from '../physics/VehiclePhysics';
import type { Route } from '../racing/Route';
import type { VehicleConfig } from '../vehicles/VehicleDatabase';
import type { WorldData } from '../world/WorldData';

export const DIFFICULTY = [{ name: 'Relaxed', pace: 0.83 }, { name: 'Balanced', pace: 0.94 }, { name: 'Hard', pace: 1.02 }, { name: 'Expert', pace: 1.1 }];
export const RIVALS = ['Aarav', 'Zoya', 'Kabir', 'Meenakshi', 'Dev', 'Ira', 'Rohan', 'Tara', 'Vikram', 'Noor', 'Arjun', 'Leela'];

/** Drives a full physics car along a route with the same pedals and wheel the player has. */
export class RacingAI {
  car: VehiclePhysics; i = 0; lap = 0; prog = 0; finished = 0; name = ''; inp = { throttle: 0, brake: 0, steer: 0, hand: 0 }; private v: Float32Array; private off = 0; private want = 0; private stuck = 0; private back = 0; resets = 0; chase: VehiclePhysics | null = null;
  constructor(public cfg: VehicleConfig, w: WorldData, public route: Route, public pace: number, private seed: number, power: number) {
    this.car = new VehiclePhysics(cfg, w); this.car.powerScale = power; this.car.gripScale = clamp(0.94 + (power - 1) * 0.35, 0.86, 1.25) * (pace > 1 ? 1.05 : 1); this.car.assists = { abs: true, tc: 0.95, esc: 0.8, steer: 0.5, manual: false }; this.v = this.makeProfile(0);
  }
  private wetKey = 0; private makeProfile(wet: number) { const c = this.cfg, dirt = this.route.nodes.some(n => /^D/.test(n)) ? 0.74 * Math.min(c.dirt, 1.35) : 1; return this.route.profile(c.grip * this.car.gripScale * dirt * (1 - 0.24 * wet) * 0.8 * this.pace, (c.vmax / 3.6) * 0.98, c.down * 0.7, c.mass); }
  place(idx: number, side: number) { const r = this.route, i = r.i(idx), d = r.dir(i); this.i = i; this.lap = 0; this.off = this.want = side; this.car.place(r.x[i] - d.z * side, r.y[i], r.z[i] + d.x * side, Math.atan2(d.x, d.z)); }
  /** Distance driven along the route, counting laps. */
  get distance() { return this.lap * this.route.len + this.route.s[this.i]; }
  update(dt: number, others: VehiclePhysics[], go: boolean, playerDist: number) {
    const c = this.car, r = this.route, p = c.p; if (Math.abs(c.wet - this.wetKey) > 0.2) { this.wetKey = c.wet; this.v = this.makeProfile(c.wet); }
    const o = this.i, q = r.nearest(p.x, p.z, this.i, 12); this.i = q.i; if (r.loop && o > r.n * 0.8 && q.i < r.n * 0.2) this.lap++; else if (r.loop && o < r.n * 0.2 && q.i > r.n * 0.8) this.lap--;
    const inp = this.inp; if (!go) { inp.throttle = 0; inp.brake = 0; inp.steer = 0; inp.hand = 1; c.step(dt, inp); return; } inp.hand = 0;
    const sp = Math.max(c.fwdSpeed, 0), d0 = r.dir(this.i), w = r.hw[this.i]; this.want += (((hash2(this.seed, this.i >> 5) - 0.5) * w * 0.7) - this.want) * dt * 0.6; let brake = 0; const room = Math.max(0.4, w - 1.5);
    for (const t of others) { if (t === c) continue; const dx = t.p.x - p.x, dz = t.p.z - p.z, a = dx * d0.x + dz * d0.z, b = dx * -d0.z + dz * d0.x; if (a < -3 || a > 8 + sp * 0.9 || Math.abs(b) > 2.6 || Math.abs(t.p.y - p.y) > 3) continue; const clos = sp - (t.v.x * d0.x + t.v.z * d0.z); if (a < 3) { this.want -= Math.sign(b || 1) * dt * 3; continue; } if (this.chase === t) { continue; } if (clos > -1) { const lat = -(r.x[this.i] - t.p.x) * -d0.z - (r.z[this.i] - t.p.z) * d0.x; const go2 = lat > 0 ? lat - 2.7 : lat + 2.7; this.want += (clamp(go2, -room, room) - this.want) * dt * 3; if (a < 6 + clos * 0.9 && Math.abs(b) < 1.7) brake = clamp(clos * 0.14, 0, 0.8); } }
    this.want = clamp(this.want, -room, room); this.off += clamp(this.want - this.off, -dt * 2.6, dt * 2.6);
    let tx, tz; const near = this.chase && Math.hypot(this.chase.p.x - p.x, this.chase.p.z - p.z) < 26; if (near) { tx = this.chase!.p.x + this.chase!.v.x * 0.3; tz = this.chase!.p.z + this.chase!.v.z * 0.3; } else { const la = r.i(this.i + Math.max(1, Math.round((5 + sp * 0.42) / 5))), d = r.dir(la); tx = r.x[la] - d.z * this.off; tz = r.z[la] + d.x * this.off; }
    const dx = tx - p.x, dz = tz - p.z, L = Math.hypot(dx, dz) || 1, err = wrapAngle(Math.atan2(dx, dz) - c.yaw), slip = sp > 4 ? wrapAngle(Math.atan2(c.v.x, c.v.z) - c.yaw) : 0; const ang = Math.atan((2 * this.cfg.wb * Math.sin(err)) / L) + err * 0.12, lock = Math.min((this.cfg.lock * Math.PI) / 180, Math.atan((this.cfg.wb * this.cfg.grip * 10.3) / Math.max(sp * sp, 1)) + 0.142); inp.steer = clamp(-(ang + slip * 0.25) / lock, -1, 1);
    const ahead = r.i(this.i + 1 + Math.round(sp * 0.055)), gap = playerDist - this.distance, band = this.chase ? clamp(1.02 + gap * 0.0012, 0.9, 1.3) : clamp(1 + gap * 0.00022, 0.93, 1.07); let vt = Math.min(this.v[this.i], this.v[ahead]) * band; if (near) vt = Math.min(vt * 1.1, this.chase!.speed + 5); const e = vt - sp; if (this.finished) { inp.throttle = 0; inp.brake = sp > 14 ? 0.35 : 0; if (!r.loop && this.i >= r.n - 3) { inp.brake = 0.6; inp.steer *= 0.3; } } else { inp.throttle = clamp(e * 0.45, 0, 1) * (Math.abs(err) > 0.9 ? 0.4 : 1) * (brake > 0.2 ? 0 : 1); inp.brake = Math.max(brake, e < -1 ? clamp(-e * 0.16, 0, 1) : 0); if (sp < 2.5) { inp.hand = inp.brake > 0.2 ? 1 : 0; inp.brake = 0; } }
    if (!this.finished) { if (sp < 1.6 && !near) this.stuck += dt; else this.stuck = Math.max(0, this.stuck - dt * 2); if (this.stuck > 1.6 && this.back <= 0) { this.back = 1.3; this.stuck = 0.8; this.resets++; } }
    if (this.back > 0) { this.back -= dt; inp.throttle = 0; inp.brake = 0.8; inp.steer = -Math.sign(inp.steer || 1) * 0.8; if (this.back <= 0) { c.drive.gear = 1; if (this.resets > 2) this.recover(); } }
    if (q.d > w + 16 || c.upsideT > 1.2 || c.p.y < r.y[this.i] - 14) this.recover(); c.step(dt, inp);
  }
  recover() { const j = this.i, d = this.route.dir(j); this.car.place(this.route.x[j], this.route.y[j], this.route.z[j], Math.atan2(d.x, d.z)); this.car.v.x = d.x * 6; this.car.v.z = d.z * 6; this.resets = 0; this.stuck = 0; this.off = this.want = 0; }
}
