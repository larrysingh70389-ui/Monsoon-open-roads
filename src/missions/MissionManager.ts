import * as THREE from 'three';
import { clamp, wrapAngle } from '../core/math';
import { Box, IMMOVABLE, box, boxBox, boxPost, contact } from '../physics/Collision';
import type { VehiclePhysics } from '../physics/VehiclePhysics';
import { Route } from '../racing/Route';
import { VEHICLES, vehicle } from '../vehicles/VehicleDatabase';
import { mergedCar } from '../vehicles/VehicleFactory';
import type { Edge } from '../world/RoadGenerator';
import { type WorldData, newGround } from '../world/WorldData';
import { MISSION_CATS, Mission, Spot, Step } from './MissionDatabase';

export interface Pose { x: number; y: number; z: number; yaw: number }
export interface MissionResult { m: Mission; stars: number; time: number; touches: number; damage: number; failed: string }
interface Cone { x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number; down: boolean }
interface Parked { b: Box; y: number; touched: number }
export type MissionPhase = 'none' | 'run' | 'done';

/** Runs one mission: where to go next, whether it has been done, and what it cost. Knows nothing about screens. */
export class MissionManager {
  phase: MissionPhase = 'none'; m: Mission | null = null; step = 0; t = 0; touches = 0; damage = 0; route: Route | null = null; idx = 0; limit = 0; stars: [number, number] = [0, 0]; group = new THREE.Group(); moving = false; hold = 0; private homePose: Pose = { x: 0, y: 0, z: 0, yaw: 0 };
  onStep: (text: string) => void = () => 0; onTouch: (what: string) => void = () => 0; onEnd: (r: MissionResult) => void = () => 0;
  cones: Cone[] = []; parked: Parked[] = []; private edge!: Edge; private fwd = true; private bay: Box = box(); private aim: Pose = { x: 0, y: 0, z: 0, yaw: 0 }; private g = newGround(); private con = contact(); private hitT = 0;
  private coneMesh: any; private pillar: any; private frame: any; private carMesh: any[] = []; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private v = new THREE.Vector3(); private one = new THREE.Vector3(1, 1, 1); private static carGeo: any[] | null = null;
  constructor(private w: WorldData) {
    const cg = new THREE.ConeGeometry(0.2, 0.62, 10).translate(0, 0.33, 0); this.coneMesh = new THREE.InstancedMesh(cg, new THREE.MeshLambertMaterial({ color: 0xff6a1a, emissive: 0x4a1600 }), 24); this.coneMesh.count = 0; this.coneMesh.frustumCulled = false;
    this.pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(1, 0.6, 0.1) } }, vertexShader: 'varying float h; void main(){ h=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform vec3 c; void main(){ gl_FragColor=vec4(c*(pow(1.-h,2.2)*.8+step(h,.012)*.6),1.); }' }));
    const mat = new THREE.MeshBasicMaterial({ color: 0xf5a623, fog: false }); this.frame = new THREE.Group(); for (let i = 0; i < 5; i++) this.frame.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, 1), mat)); this.group.add(this.coneMesh, this.pillar, this.frame); this.clear();
  }
  get active() { return this.phase !== 'none'; }
  get current(): Step | null { return this.phase === 'run' ? this.m!.steps[this.step] : null; }
  /** Seconds that count towards stars: the clock plus penalties. */
  get score() { return this.t + this.touches * 5; }
  get left() { return Math.max(0, this.limit - this.score); }
  private pose(s: Spot): Pose { const e = this.edge, L = this.fwd ? s[0] : e.len - s[0], u = clamp(L / e.len, 0, 1) * (e.n - 1), i = Math.min(u | 0, e.n - 2), f = u - i, d = this.fwd ? 1 : -1, tx = e.tx[i] * d, tz = e.tz[i] * d, x = e.x[i] + (e.x[i + 1] - e.x[i]) * f - tz * s[1], z = e.z[i] + (e.z[i + 1] - e.z[i]) * f + tx * s[1], y = e.y[i] + (e.y[i + 1] - e.y[i]) * f; return { x, y: this.w.groundAt(x, z, y + 0.6, this.g).y, z, yaw: Math.atan2(tx, tz) + ((s[2] || 0) * Math.PI) / 180 }; }
  /** Metres along the base road, for lines that must be crossed. */
  private along(x: number, z: number) { const e = this.edge, a = this.fwd ? 0 : e.n - 1, d = this.fwd ? 1 : -1; return (x - e.x[a]) * e.tx[a] * d + (z - e.z[a]) * e.tz[a] * d; }
  start(m: Mission, car: VehiclePhysics) {
    this.stop(); this.m = m; const e = this.w.net.edgeBetween(m.base[0], m.base[1])!; this.edge = e; this.fwd = e.a === m.base[0]; this.phase = 'run'; this.step = 0; this.t = 0; this.touches = 0; this.damage = 0; this.moving = false; this.hold = 0; this.idx = 0; this.hitT = 0;
    if (m.route) { this.route = new Route(this.w, m.route); const T = this.route.estimate(vehicle('sprint')); this.stars = [T * 1.5 + 10, T * 1.95 + 15]; this.limit = T * 2.7 + 35; } else { this.stars = m.stars!; this.limit = m.limit!; }
    for (const c of m.cones || []) { const p = this.pose(c); this.cones.push({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, a: 0, down: false }); }
    const G = (MissionManager.carGeo ||= ['kaze', 'sprint', 'raiden'].map(i => mergedCar(VEHICLES.find(v => v.id === i)!))); (m.cars || []).forEach((c, i) => { const p = this.pose(c), id = ['kaze', 'sprint', 'raiden'][i % 3], v = vehicle(id), b = box(); b.x = p.x; b.z = p.z; b.fx = Math.sin(p.yaw); b.fz = Math.cos(p.yaw); b.lx = b.fz; b.lz = -b.fx; b.hw = v.W / 2; b.hl = v.L / 2; this.parked.push({ b, y: p.y, touched: 0 }); const q = new THREE.Mesh(G[i % 3], new THREE.MeshLambertMaterial({ vertexColors: true, color: [0xd9e4ea, 0x9fc7e8, 0xf0d9a8][i % 3], side: THREE.DoubleSide })); q.position.set(p.x, p.y, p.z); q.rotation.y = p.yaw; this.carMesh.push(q); this.group.add(q); });
    this.homePose = this.pose(m.start); this.home(car); this.drawCones(); this.show();
  }
  /** Back to the start line, or to the route if there is one. */
  home(car: VehiclePhysics) { let p = this.homePose; if (this.route && this.idx > 6) { const R = this.route, d = R.dir(this.idx); p = { x: R.x[this.idx], y: R.y[this.idx], z: R.z[this.idx], yaw: Math.atan2(d.x, d.z) }; } car.place(p.x, p.y, p.z, p.yaw); this.hold = 0; }
  stop() { this.phase = 'none'; this.m = null; this.route = null; this.cones = []; this.parked = []; for (const q of this.carMesh) { this.group.remove(q); q.material.dispose(); } this.carMesh = []; this.clear(); }
  private clear() { this.coneMesh.count = 0; this.pillar.visible = this.frame.visible = false; }
  /** Where the arrow and the map marker point. */
  get target(): Pose { return this.aim; }
  private show() {
    const s = this.current; this.clear(); this.coneMesh.count = this.cones.length; if (!s) return; const col = MISSION_CATS[this.m!.cat].color; this.pillar.material.uniforms.c.value.set(col); const pil = (p: Pose, r: number, h: number) => { this.aim = p; this.pillar.visible = true; this.pillar.position.set(p.x, p.y, p.z); this.pillar.scale.set(r, h, r); }, rect = (p: Pose, W: number, L: number) => { const f = this.frame; f.visible = true; f.position.set(p.x, p.y + 0.05, p.z); f.rotation.y = p.yaw; const k = f.children, set = (i: number, x: number, z: number, w: number, l: number) => { k[i].position.set(x, 0, z); k[i].scale.set(w, 1, l); }; set(0, -W / 2, 0, 0.14, L); set(1, W / 2, 0, 0.14, L); set(2, 0, -L / 2, W, 0.14); set(3, 0, L / 2, W, 0.14); set(4, 0, L / 2 - 0.7, W * 0.4, 0.14); /* the bar marks the nose end */ const b = this.bay; b.x = p.x; b.z = p.z; b.fx = Math.sin(p.yaw); b.fz = Math.cos(p.yaw); b.lx = b.fz; b.lz = -b.fx; b.hw = W / 2; b.hl = L / 2; };
    if (s.kind === 'speed') { this.aim = this.pose([s.by, this.m!.start[1]]); rect(this.aim, 9, 0.4); } if (s.kind === 'stop') { const p = this.pose(s.at); rect(p, 6, s.long); pil(p, 1.2, 14); } if (s.kind === 'gate') pil(this.pose(s.at), 1, 5); if (s.kind === 'park') { const p = this.pose(s.at); rect(p, s.wide, s.long); this.aim = p; } if (s.kind === 'visit') { const n = this.w.net.nodes[s.node]; pil({ x: n.x, y: n.y, z: n.z, yaw: 0 }, 9, 9); } if (s.kind === 'arrive') { const R = this.route!, i = R.n - 1; pil({ x: R.x[i], y: R.y[i], z: R.z[i], yaw: 0 }, 6, 16); }
  }
  private next() { this.step++; this.hold = 0; if (this.step >= this.m!.steps.length) { this.finish(''); return; } this.show(); this.onStep(this.m!.steps[this.step].text); }
  private finish(failed: string) { this.phase = 'done'; const s = this.score, stars = failed ? 0 : s <= this.stars[0] ? 3 : s <= this.stars[1] ? 2 : 1; this.pillar.visible = this.frame.visible = false; this.onEnd({ m: this.m!, stars, time: this.t, touches: this.touches, damage: Math.round(this.damage), failed }); }
  private touch(what: string) { if (this.phase !== 'run') return; this.touches++; this.onTouch(what); }
  /** Fixed-rate part: solid parked cars and loose cones. */
  collide(car: VehiclePhysics, dt: number) {
    if (!this.active) return; for (const k of this.parked) { k.touched = Math.max(0, k.touched - dt); if (Math.hypot(k.b.x - car.p.x, k.b.z - car.p.z) > 9 || Math.abs(car.p.y - car.c.cg - k.y) > 1.5) continue; if (!boxBox(car.outline(), k.b, car.v.x * dt, car.v.z * dt, car.contact)) continue; IMMOVABLE.x = k.b.x; IMMOVABLE.z = k.b.z; car.settle(IMMOVABLE, 0.1, 0.3); if (!k.touched) this.touch('Touched a parked car'); k.touched = 1.5; }
    for (const c of this.cones) { if (!c.down) { if (Math.abs(c.x - car.p.x) > 6 || Math.abs(c.z - car.p.z) > 6 || !boxPost(car.outline(), c.x, c.z, 0.17, 0, 0, this.con)) continue; c.down = true; const n = this.con, k = Math.max(1.2, car.speed * 0.55); c.vx = car.v.x * 0.6 - n.nx * k * 0.5; c.vz = car.v.z * 0.6 - n.nz * k * 0.5; c.vy = 1.5 + car.speed * 0.1; this.touch('Hit a cone'); } else if (c.vx || c.vz || c.vy) { c.vy -= 9.8 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; c.a = Math.min(1.45, c.a + dt * 7); const y = this.w.groundAt(c.x, c.z, c.y + 0.5, this.g).y; if (c.y <= y) { c.y = y; c.vy = c.vy < -2 ? -c.vy * 0.3 : 0; const f = Math.exp(-5 * dt); c.vx *= f; c.vz *= f; if (Math.abs(c.vx) + Math.abs(c.vz) < 0.1 && !c.vy) c.vx = c.vz = 0; } } }
  }
  private drawCones() { this.cones.forEach((c, i) => { this.q.setFromEuler(this.e.set(c.a, 0, c.a * 0.4)); this.m4.compose(this.v.set(c.x, c.y + (c.a ? 0.18 : 0), c.z), this.q, this.one); this.coneMesh.setMatrixAt(i, this.m4); }); if (this.cones.length) this.coneMesh.instanceMatrix.needsUpdate = true; }
  /** How well the car sits in the marked bay: every corner inside, and the nose the right way round. */
  inBay(car: VehiclePhysics) { const o = car.outline(), b = this.bay; for (let i = 0; i < 4; i++) { const u = i & 1 ? o.hw : -o.hw, v = i & 2 ? o.hl : -o.hl, x = o.x + o.lx * u + o.fx * v - b.x, z = o.z + o.lz * u + o.fz * v - b.z; if (Math.abs(x * b.lx + z * b.lz) > b.hw + 0.12 || Math.abs(x * b.fx + z * b.fz) > b.hl + 0.12) return 0; } return o.fx * b.fx + o.fz * b.fz > 0.95 ? 1 : -1; }
  /** hit is the hardest knock since the last call, in metres a second. */
  update(dt: number, car: VehiclePhysics, hit: number) {
    if (!this.active) return; this.drawCones(); if (this.phase === 'done') return; const m = this.m!, s = m.steps[this.step], still = car.speed < 0.35; if (!this.moving) { this.moving = car.speed > 0.6; if (!this.moving) return; } // the clock waits for the driver
    this.t += dt; this.hitT -= dt; if (this.route) { const q = this.route.nearest(car.p.x, car.p.z, this.idx, 14); if (q.d < 40) this.idx = q.i; }
    if (hit > 1.6 && this.hitT < 0) { this.hitT = 0.5; if (m.fragile) { this.damage = Math.min(100, this.damage + Math.pow(hit - 1, 1.25) * 3.2); if (this.damage >= m.fragile) return this.finish('The cargo is ruined'); this.onTouch(`Cargo ${Math.round(100 - (this.damage / m.fragile) * 100)}%`); } } if (this.left <= 0) return this.finish('Out of time');
    const p = car.p, d = Math.hypot(p.x - this.aim.x, p.z - this.aim.z);
    switch (s.kind) {
      case 'speed': if (car.fwdSpeed * 3.6 >= s.kmh) this.next(); else if (this.along(p.x, p.z) > s.by + 4) this.finish('Too slow at the line'); break;
      case 'gate': { const over = this.along(p.x, p.z) - s.at[0]; if (over > 0) { const e = this.edge, c = this.pose(s.at), side = Math.abs((p.x - c.x) * Math.cos(c.yaw) - (p.z - c.z) * Math.sin(c.yaw)); void e; if (side > s.wide / 2 + 0.2) this.touch('Missed a gate'); this.next(); } break; }
      case 'stop': { const a = this.along(p.x, p.z) - s.at[0]; if (a > s.long / 2 + 5) { this.finish('Stopped too late'); break; } this.hold = still && Math.abs(a) < s.long / 2 && d < s.long ? this.hold + dt : 0; if (this.hold > 0.6) this.next(); break; }
      case 'park': this.hold = still && this.inBay(car) === 1 ? this.hold + dt : 0; if (this.hold > 1) this.next(); break;
      case 'visit': if (d < 19 && Math.abs(p.y - this.aim.y) < 6) this.next(); break;
      case 'arrive': this.hold = still && d < 9 ? this.hold + dt : 0; if (this.hold > 0.5) this.next(); break;
    }
  }
  /** One short line for the driver. */
  hint(car: VehiclePhysics): string { const s = this.current; if (!s) return ''; const d = Math.hypot(car.p.x - this.aim.x, car.p.z - this.aim.z); if (!this.moving) return s.text; if (s.kind === 'park') { const b = this.inBay(car); return b === 1 ? (car.speed < 0.35 ? 'Hold it there' : 'Now stop') : b === -1 ? 'Wrong way round' : s.text; } if (s.kind === 'arrive' && d < 14) return 'Stop at the marker'; if (s.kind === 'speed') return `${s.text}, now ${Math.round(car.fwdSpeed * 3.6)}`; void wrapAngle; return s.text; }
}
