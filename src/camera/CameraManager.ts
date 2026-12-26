import * as THREE from 'three';
import { clamp, damp, lerp, wrapAngle } from '../core/math';
import { TUNNEL } from '../world/RoadGenerator';
import { WorldData, newGround } from '../world/WorldData';
import type { CarModel } from '../vehicles/VehicleFactory';
import type { VehiclePhysics } from '../physics/VehiclePhysics';

export const CAMERAS = ['Chase', 'Close', 'Bonnet', 'Cockpit', 'Cinematic'];
export class CameraManager {
  mode = 0; shake = true; fovBias = 0; private yaw = 0; private pos = new THREE.Vector3(); private look = new THREE.Vector3(); private g = newGround(); private t = 0; private cine = 0; private cinePos = new THREE.Vector3(); private dist = 6; private kick = 0; private dip = 0; private dipV = 0; orbit = 0; private f = new THREE.Vector3(); private u = new THREE.Vector3(); private e = new THREE.Vector3(); private snapNext = true; lookBack = false;
  constructor(public cam: any, private w: WorldData) {}
  next(m: CarModel) { this.mode = (this.mode + 1) % CAMERAS.length; this.apply(m); this.snapNext = true; return CAMERAS[this.mode]; }
  apply(m: CarModel) { m.interior(this.mode === 3); m.shell.visible = true; }
  snap() { this.snapNext = true; }
  /** p, q: interpolated pose for this frame. */
  update(dt: number, car: VehiclePhysics, m: CarModel, p: any, q: any) {
    const cam = this.cam, c = car.c, f = this.f.set(0, 0, 1).applyQuaternion(q), u = this.u.set(0, 1, 0).applyQuaternion(q), sp = car.speed, k = clamp(sp / 70, 0, 1); this.t += dt; this.kick = Math.max(this.kick * Math.exp(-7 * dt), Math.min(car.impact * 0.03, 0.4)); let fov = 62 + this.fovBias;
    const heading = Math.atan2(f.x, f.z), vyaw = sp > 5 && car.fwdSpeed > 0 ? Math.atan2(car.v.x, car.v.z) : heading;
    if (this.mode <= 1) {
      const close = this.mode === 1, D = (close ? 3.9 : 5.6) + c.L * 0.22, H = (close ? 1.42 : 2.15) + c.body.roof * 0.22, want = heading + clamp(wrapAngle(vyaw - heading), -0.7, 0.7) * 0.55 + (this.lookBack ? Math.PI : 0) + (car.reversing && car.fwdSpeed < -2 ? 0 : 0);
      if (this.snapNext) { this.yaw = want; this.dist = D; } this.yaw += wrapAngle(want - this.yaw) * (this.lookBack ? 1 : damp(4.6 + k * 3.4, dt)); this.dist = lerp(this.dist, D + k * 1.1 + clamp(car.ax * 0.045, -0.5, 0.75), damp(5, dt));
      const e = this.e.set(p.x - Math.sin(this.yaw) * this.dist, p.y - c.cg + H - f.y * this.dist * 0.55, p.z - Math.cos(this.yaw) * this.dist); this.clear(p, e, 0.55);
      const L = this.look; const lx = p.x + Math.sin(this.yaw) * 4, ly = p.y - c.cg + 0.62 + c.body.roof * 0.2 + f.y * 3, lz = p.z + Math.cos(this.yaw) * 4; if (this.snapNext) { this.pos.copy(e); L.set(lx, ly, lz); } this.pos.x = e.x; this.pos.z = e.z; this.pos.y = lerp(this.pos.y, e.y, damp(9, dt)); L.x = lx; L.z = lz; L.y = lerp(L.y, ly, damp(11, dt)); cam.up.set(0, 1, 0); cam.position.copy(this.pos); { let q = 0; for (const w of car.wheels) q += w.comp; q = clamp(q / 4 - 0.11, -0.05, 0.14) * (this.shake ? 1 : 0); this.dipV += ((q - this.dip) * 90 - this.dipV * 14) * Math.min(dt, 0.033); this.dip += this.dipV * Math.min(dt, 0.033); cam.position.y -= this.dip * 0.55; } cam.lookAt(L); cam.rotateZ(clamp(car.ay * -0.0016, -0.03, 0.03)); fov += k * 15;
    } else if (this.mode === 2) { const a = c.wb * (1 - c.front), z = a - 0.35; cam.up.copy(u); cam.position.set(p.x, p.y, p.z).addScaledVector(f, z).addScaledVector(u, c.body.hood - c.cg + 0.28); this.look.copy(cam.position).addScaledVector(f, this.lookBack ? -10 : 10).addScaledVector(u, -0.45); cam.lookAt(this.look); fov += 6 + k * 12; }
    else if (this.mode === 3) { const a = c.wb * (1 - c.front), z = a + (c.L - c.wb) * 0.47 - (c.body.cab[0] + 0.035) * c.L - 1.12; const s = this.e.set(1, 0, 0).applyQuaternion(q); cam.up.copy(u); cam.position.set(p.x, p.y, p.z).addScaledVector(f, z).addScaledVector(u, c.body.roof - 0.2 - c.cg).addScaledVector(s, -c.W * 0.19 + clamp(car.ay * 0.004, -0.05, 0.05)); this.look.copy(cam.position).addScaledVector(f, this.lookBack ? -10 : 10).addScaledVector(u, -0.95).addScaledVector(s, clamp(car.steerPos * 2.4, -2, 2)); cam.lookAt(this.look); fov += 10 + k * 8; }
    else { this.cine -= dt; const d = Math.hypot(this.cinePos.x - p.x, this.cinePos.z - p.z); if (this.cine < 0 || d > 75 || this.snapNext) { this.cine = 5 + Math.random() * 3; const a = Math.max(sp * 1.6, 9), s = (Math.random() < 0.5 ? -1 : 1) * (4.5 + Math.random() * 5); const e = this.cinePos.set(p.x + f.x * a + f.z * s, p.y, p.z + f.z * a - f.x * s); e.y = this.w.groundAt(e.x, e.z, p.y + 1, this.g).y + 0.7 + Math.random() * 3; } cam.up.set(0, 1, 0); cam.position.copy(this.cinePos); this.look.set(p.x, p.y + 0.3, p.z); cam.lookAt(this.look); fov = clamp(70 - d * 0.65, 22, 64); }
    if (this.shake && this.mode < 4) { const s = (sp > 45 ? (sp - 45) * 0.00006 : 0) + (car.onRoad ? 0 : Math.min(sp, 30) * 0.00022) + this.kick * 0.05; cam.rotateX(Math.sin(this.t * 61) * s); cam.rotateY(Math.sin(this.t * 53 + 1) * s); }
    fov = clamp(fov, 20, 100); cam.fov = this.snapNext ? fov : lerp(cam.fov, fov, damp(5, dt)); cam.updateProjectionMatrix(); this.snapNext = false;
  }
  /** Pulls the camera in front of walls, above ground and below tunnel ceilings. */
  private clear(p: any, e: any, r: number) {
    let t = 1; const dx = e.x - p.x, dz = e.z - p.z; this.w.forSolids((p.x + e.x) / 2, (p.z + e.z) / 2, 5, s => { if (s.r && s.r < 1) return; if (e.y > s.y1) return; for (let i = 3; i <= 10; i++) { const f = i / 10, x = p.x + dx * f - s.x, z = p.z + dz * f - s.z; const inside = s.r ? x * x + z * z < (s.r + r) ** 2 : Math.abs(x * s.c - z * s.s) < s.hw + r && Math.abs(x * s.s + z * s.c) < s.hd + r; if (inside) { t = Math.min(t, Math.max(0.22, f - 0.1)); break; } } }); if (t < 1) { e.x = p.x + dx * t; e.z = p.z + dz * t; }
    const g = this.w.groundAt(e.x, e.z, p.y + 0.8, this.g); e.y = Math.max(e.y, g.y + 0.55); if (g.edge && g.edge.flag[g.i] === TUNNEL) e.y = Math.min(e.y, g.y + 3.6);
  }
  /** Slow turntable used by the menu and garage. */
  showroom(dt: number, x: number, y: number, z: number, side: number, dist = 7.2, spin = true) { if (spin) this.orbit += dt * 0.12; const a = this.orbit, cam = this.cam; cam.up.set(0, 1, 0); cam.fov = lerp(cam.fov, 36, damp(6, dt)); cam.position.set(x + Math.sin(a) * dist, y + 1.45, z + Math.cos(a) * dist); const rx = Math.cos(a), rz = -Math.sin(a); this.look.set(x + rx * side, y + 0.62, z + rz * side); cam.lookAt(this.look); cam.updateProjectionMatrix(); this.snapNext = true; }
}
