import * as THREE from 'three';
import { boxPost, contact } from '../physics/Collision';
import type { VehiclePhysics } from '../physics/VehiclePhysics';
import { Collider, Ground, SURF, WorldData } from '../world/WorldData';

/** Development only: a flat test pad beside the runway. Left out of the normal build. Positions are metres on the pad. */
export type P2 = [a: number, b: number];
export interface Station { id: string; name: string; what: string; start: [a: number, b: number, yawDeg: number]; kmh: number; path: P2[]; /** How far any corner of the car may stray from the path. */ room?: number }
const PAD = { x: 1500, z: -2850, y: 60, a: 185, b: 135 };
const arc = (a: number, b: number, r: number, from: number, to: number, n = 40): P2[] => Array.from({ length: n + 1 }, (_, i) => { const t = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [a + Math.sin(t) * r, b + Math.cos(t) * r]; });
const line = (p: P2, q: P2, step = 3): P2[] => { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n + 1 }, (_, i) => [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n]); };
export const CONES: P2[] = [[62, -20], [62, -2], [62, 16], [62, 34], [62, 52], [62, 70], [62, 88]];
/** Walls of the narrow street: centre, half size. 5.5 m between them. */
const WALLS: [number, number, number, number][] = [[96.75, -95, 0.4, 35], [103.05, -101.1, 0.4, 28.9], [118.5, -60.4, 22.15, 0.4], [123.4, -72.6, 20.75, 0.4], [140.25, -45.4, 0.4, 15.4], [143.75 + 2.8, -51, 0.4, 22]];
const POSTS: P2[] = [[172, 100], [172, 121]];
export const STATIONS: Station[] = /* @__PURE__ */ ((): Station[] => [
  { id: 'wide', name: 'Wide circle, 45 m', what: 'Hold about 50 km/h on the white line', start: [-70, -60, 0], kmh: 50, path: arc(-115, -60, 45, 90, -270, 90), room: 3 },
  { id: 'tight', name: 'Tight circle, 8 m', what: 'Walking pace, one lap on the line', start: [-27, -95, 0], kmh: 14, path: arc(-35, -95, 8, 90, -270, 50), room: 3 },
  { id: 'uturn', name: 'U-turn, 14 m road', what: 'Turn round without crossing a line or reversing', start: [22.2, -128, 0], kmh: 14, path: [...line([22.2, -128], [22.2, -106]), ...arc(17, -104, 5.2, 90, -90, 16), ...line([11.8, -106], [11.8, -128])] },
  { id: 'slalom', name: 'Slalom, 18 m', what: 'Weave between seven cones at 40 km/h', start: [62, -50, 0], kmh: 40, path: Array.from({ length: 62 }, (_, i): P2 => { const b = -50 + i * 2.6; return [62 + (b < -29 || b > 97 ? 0 : 2.5 * Math.cos(((b + 20) / 18) * Math.PI)), b]; }) },
  { id: 'street', name: 'Narrow street, 5.5 m', what: 'Two blind corners between walls', start: [99.9, -128, 0], kmh: 17, path: [...line([99.9, -128], [99.9, -73]), ...arc(106.4, -73, 6.5, -90, 0, 8), ...line([106.4, -66.5], [136.9, -66.5]).slice(1), ...arc(136.9, -60, 6.5, 180, 90, 8), ...line([143.4, -60], [143.4, -28])] },
  { id: 'junction', name: 'Right-angle junction', what: 'Left turn from lane to lane at 25 km/h', start: [61.8, -130, 0], kmh: 24, path: [...line([61.8, -130], [61.8, -106]), ...arc(69.8, -106, 8, -90, 0, 10), ...line([69.8, -98], [90, -98])] },
  { id: 'nose', name: 'Parking, nose first', what: 'Between the lines, 2.8 m bay', start: [172, 8, -90], kmh: 8, path: [] },
  { id: 'reverse', name: 'Parking, in reverse', what: 'Back into the same bay', start: [126, 8, 90], kmh: 8, path: [] },
  { id: 'wet', name: 'Wet corner, 28 m', what: '45 km/h on standing water', start: [-87, 40, 0], kmh: 45, path: [...line([-87, 40], [-87, 72]), ...arc(-115, 75, 28, 90, -90, 40), ...line([-143, 72], [-143, 30])], room: 3.4 },
  { id: 'gravel', name: 'Gravel circle, 20 m', what: '30 km/h on loose stone', start: [25, 88, 0], kmh: 30, path: arc(5, 90, 20, 90, -270, 60), room: 3.6 },
  { id: 'crash', name: 'Crash lane', what: 'Lamp posts at the end, wall on the right', start: [92, 100, 90], kmh: 60, path: line([92, 100], [170, 100]) },
])();
const solid = (a: number, b: number, hw: number, hd: number, r = 0): Collider => ({ x: PAD.x + a, z: PAD.z + b, r, hw, hd, c: 1, s: 0, y0: PAD.y - 1, y1: PAD.y + 6 });

export class ProvingGround {
  group = new THREE.Group(); at = 0; down = new Set<number>(); private con = contact(); private cones: any; private m = new THREE.Matrix4(); private solids = [...WALLS.map(w => solid(...w)), ...POSTS.map(p => solid(p[0], p[1], 0, 0, 0.12)), solid(150, 80, 28, 0.5)];
  constructor(world: WorldData, draw = true) {
    world.overlay = (x, z, y, o) => { const a = x - PAD.x, b = z - PAD.z; if (Math.abs(a) > PAD.a || Math.abs(b) > PAD.b || y < PAD.y - 8) return false; o.edge = null; o.d = 99; o.y = PAD.y; o.nx = o.nz = 0; o.ny = 1; o.surf = a > -28 && a < 38 && b > 57 && b < 123 ? SURF.gravel : SURF.road; return true; };
    world.extra = this.solids; if (draw) this.build();
  }
  static world(p: P2) { return { x: PAD.x + p[0], z: PAD.z + p[1] }; } static pad(x: number, z: number): P2 { return [x - PAD.x, z - PAD.z]; }
  /** Wetness under the car: only the wet corner has any. */
  wet(car: VehiclePhysics) { const [a, b] = ProvingGround.pad(car.p.x, car.p.z), r = Math.hypot(a + 115, b - 75); return b > 60 && r > 20 && r < 36 ? 1 : 0; }
  place(car: VehiclePhysics, i = this.at) { this.at = (i + STATIONS.length) % STATIONS.length; const s = STATIONS[this.at].start; car.place(PAD.x + s[0], PAD.y, PAD.z + s[1], (s[2] * Math.PI) / 180); this.down.clear(); this.drawCones(); }
  update(car: VehiclePhysics) { CONES.forEach((c, i) => { if (!this.down.has(i) && boxPost(car.outline(), PAD.x + c[0], PAD.z + c[1], 0.17, 0, 0, this.con)) { this.down.add(i); this.drawCones(); } }); }
  /** What the front wheels, body and path are doing, for the readout and for tests. */
  static read(car: VehiclePhysics, steer: number) { const D = 57.2958, yaw = car.w.x * car.R[3] + car.w.y * car.R[4] + car.w.z * car.R[5], lat = car.v.x * car.R[0] + car.v.y * car.R[1] + car.v.z * car.R[2], r = Math.abs(yaw) > 0.02 && car.speed > 0.4 ? car.speed / Math.abs(yaw) : Infinity; return { kmh: car.speed * 3.6, input: steer, angle: -car.steerPos * D, left: -car.wheels[0].steer * D, right: -car.wheels[1].steer * D, yaw: -yaw * D, radius: r, lat: -lat }; }
  private drawCones() { if (!this.cones) return; CONES.forEach((c, i) => { this.m.makeRotationX(this.down.has(i) ? 1.45 : 0).setPosition(PAD.x + c[0], PAD.y + (this.down.has(i) ? 0.18 : 0), PAD.z + c[1]); this.cones.setMatrixAt(i, this.m); }); this.cones.instanceMatrix.needsUpdate = true; }
  private build() {
    const W = PAD.a * 2, H = PAD.b * 2, S = 6, c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const g = c.getContext('2d')!, X = (a: number) => (a + PAD.a) * S, Y = (b: number) => (b + PAD.b) * S; g.fillStyle = '#565b60'; g.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 26000; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; g.fillRect(Math.random() * c.width, Math.random() * c.height, 5, 5); }
    g.fillStyle = '#8a7759'; g.fillRect(X(-28), Y(57), 66 * S, 66 * S); g.fillStyle = '#2c3a47'; g.beginPath(); g.rect(X(-152), Y(60), 74 * S, 60 * S); g.save(); g.clip(); g.beginPath(); g.arc(X(-115), Y(75), 28 * S, 0, 7); g.strokeStyle = '#2c3a47'; g.lineWidth = 16 * S; g.stroke(); g.restore();
    const poly = (p: P2[], col: string, w: number, dash: number[] = []) => { g.strokeStyle = col; g.lineWidth = w * S; g.setLineDash(dash.map(d => d * S)); g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1])))); g.stroke(); g.setLineDash([]); }; for (const s of STATIONS) if (s.path.length) poly(s.path, 'rgba(255,255,255,.75)', 0.16, s.room ? [] : [1.2, 1.2]);
    for (const a of [10, 24]) poly([[a, -132], [a, -84]], '#f5a623', 0.18); poly([[60, -132], [60, -106]], '#f5a623', 0.18); poly([[67, -132], [67, -106]], '#f5a623', 0.18); poly([[60, -92.9], [90, -92.9]], '#f5a623', 0.18); poly([[67, -106], [90, -106]].map(q => [q[0], -99.9 - 6.1]) as P2[], '#f5a623', 0.18); for (let i = 0; i < 7; i++) poly([[138.4 + i * 2.8, 13], [138.4 + i * 2.8, 18.4]], '#fff', 0.12); g.strokeStyle = '#34c3e0'; g.lineWidth = 0.3 * S; g.strokeRect(X(BAY[0] - 1.4), Y(BAY[1] - 2.7), 2.8 * S, 5.4 * S);
    g.fillStyle = '#fff'; g.font = `600 ${3.2 * S}px Teko, sans-serif`; for (const s of STATIONS) { g.save(); g.translate(X(s.start[0]), Y(s.start[1])); g.rotate(((180 - s.start[2]) * Math.PI) / 180); g.textAlign = 'center'; g.fillText(s.name, 0, 3 * S); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; const top = new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); const f = new THREE.Mesh(top, new THREE.MeshLambertMaterial({ map: t })); f.position.set(PAD.x, PAD.y, PAD.z); f.receiveShadow = true; const skirt = new THREE.Mesh(new THREE.BoxGeometry(W, 34, H), new THREE.MeshLambertMaterial({ color: 0x3a3f44 })); skirt.position.set(PAD.x, PAD.y - 17.05, PAD.z); this.group.add(f, skirt);
    const wm = new THREE.MeshLambertMaterial({ color: 0xb9a27c }), pm = new THREE.MeshLambertMaterial({ color: 0x9aa4aa }); for (const s of this.solids) { const h = s.r ? 6 : 2.2, m = new THREE.Mesh(s.r ? new THREE.CylinderGeometry(0.1, 0.12, h, 10) : new THREE.BoxGeometry(s.hw * 2, h, s.hd * 2), s.r ? pm : wm); m.position.set(s.x, PAD.y + h / 2, s.z); m.castShadow = true; this.group.add(m); }
    this.cones = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.62, 10).translate(0, 0.33, 0), new THREE.MeshLambertMaterial({ color: 0xff6a1a, emissive: 0x4a1600 }), CONES.length); this.cones.frustumCulled = false; this.group.add(this.cones); this.drawCones();
  }
}
export const BAY: P2 = [148.2, 15.7];
