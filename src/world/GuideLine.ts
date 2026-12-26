import * as THREE from 'three';
import type { Route } from '../racing/Route';
/** Chevrons painted on the road ahead. Teal means go, marigold ease off, pink brake. */
export class GuideLine {
  mesh: any; private n = 26; private p = new Float32Array(26 * 18); private c = new Float32Array(26 * 18); private prof: Float32Array | null = null; private r: Route | null = null;
  constructor() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2; }
  set(r: Route | null, car?: { grip: number; vmax: number; down: number; mass: number }) { this.r = r; this.prof = r && car ? r.profile(car.grip * 0.86, car.vmax / 3.6, car.down, car.mass) : null; }
  update(i: number, speed: number, on: boolean) {
    const r = this.r; this.mesh.visible = on && !!r; if (!this.mesh.visible) return; let k = 0; for (let q = 0; q < this.n; q++) { const a = r!.i(i + 2 + q), b = r!.i(a + 1); if (!r!.loop && i + 2 + q >= r!.n - 1) { this.p.fill(0, k * 3); break; } const dx = r!.x[b] - r!.x[a], dz = r!.z[b] - r!.z[a], l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, sx = -fz * 0.62, sz = fx * 0.62, y = r!.y[a] + 0.09, X = r!.x[a], Z = r!.z[a], y1 = r!.y[a] + ((r!.y[b] - r!.y[a]) / l) * 1.6 + 0.09; const v = this.prof ? this.prof[a] : 99, d = q * 5 + 5, allow = Math.sqrt(v * v + 2 * 7 * d), t = Math.min(1, Math.max(0, (speed - allow * 0.9) / (allow * 0.16 + 1))), R = t < 0.5 ? 0.08 + t * 1.7 : 0.93, G = t < 0.5 ? 0.62 - t * 0.35 : 0.44 - (t - 0.5) * 0.8, B = t < 0.5 ? 0.5 - t * 0.9 : 0.05 + (t - 0.5) * 0.36, fade = 1 - q / this.n; const V = (px: number, py: number, pz: number) => { this.p[k * 3] = px; this.p[k * 3 + 1] = py; this.p[k * 3 + 2] = pz; this.c[k * 3] = R * fade + 0.02; this.c[k * 3 + 1] = G * fade + 0.02; this.c[k * 3 + 2] = B * fade + 0.02; k++; };
      V(X - sx, y, Z - sz); V(X + fx * 1.6, y1, Z + fz * 1.6); V(X + fx * 0.7, y + (y1 - y) * 0.44, Z + fz * 0.7); V(X + sx, y, Z + sz); V(X + fx * 0.7, y + (y1 - y) * 0.44, Z + fz * 0.7); V(X + fx * 1.6, y1, Z + fz * 1.6); }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  }
}
