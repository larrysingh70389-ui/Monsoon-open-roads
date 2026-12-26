import * as THREE from 'three';
import { RacingAI, DIFFICULTY, RIVALS } from '../ai/RacingAI';
import { clamp, rng } from '../core/math';
import { VehiclePhysics } from '../physics/VehiclePhysics';
import { CarModel, FINISHES, RIM_NAMES } from '../vehicles/VehicleFactory';
import { newCar } from '../garage/Upgrades';
import { VEHICLES, VehicleConfig, rating } from '../vehicles/VehicleDatabase';
import type { WorldData } from '../world/WorldData';
import { medalPlace } from '../economy/ProgressionManager';
import { RaceEvent } from './EventDatabase';
import { Route } from './Route';

export interface Rival { ai: RacingAI; model: CarModel; name: string; time: number }
export interface Outcome { ev: RaceEvent; place: number; time: number; score: number; targets: [number, number, number] | null; rows: { name: string; car: string; time: string; you: boolean }[]; failed: string }
export type Phase = 'none' | 'grid' | 'run' | 'done';
export const fmt = (t: number) => { const m = Math.floor(t / 60), s = t % 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; };

/** Runs one event from grid to flag. */
export class RaceManager {
  phase: Phase = 'none'; ev: RaceEvent | null = null; route: Route | null = null; rivals: Rival[] = []; t = 0; count = 3; lap = 0; idx = 0; gates: number[] = []; gate = 0; score = 0; targets: [number, number, number] | null = null; place = 1; offT = 0; wrong = false; bust = 0; group = new THREE.Group(); private gateMesh: any[] = []; private last = 0; private tick = 0; onEnd: (o: Outcome) => void = () => 0; onGate: (last: boolean) => void = () => 0; onCount: (n: number) => void = () => 0; private lastCount = 9; doneT = 0; limit = 0;
  constructor(private w: WorldData) { for (let i = 0; i < 2; i++) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: i ? 0x19b5a5 : 0xf5a623, transparent: true, opacity: i ? 0.35 : 0.85, fog: false }), s = new THREE.MeshBasicMaterial({ color: i ? 0x19b5a5 : 0xf5a623, transparent: true, opacity: i ? 0.05 : 0.12, side: THREE.DoubleSide, depthWrite: false, fog: false }); for (const x of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 7, 8), m); p.position.set(x, 3.5, 0); g.add(p); } const b = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 0.1), m); b.position.y = 7; g.add(b); const c = new THREE.Mesh(new THREE.PlaneGeometry(2, 7), s); c.position.y = 3.5; g.add(c); g.visible = false; this.gateMesh.push(g); this.group.add(g); } }
  get active() { return this.phase !== 'none'; }
  get laps() { return this.ev?.laps || 1; }
  private pick(pr: number, n: number, seed: number): VehicleConfig[] { const l = VEHICLES.map(c => ({ c, d: Math.abs(rating(c) - pr) })).sort((a, b) => a.d - b.d).slice(0, Math.max(5, n)), r = rng(seed); return Array.from({ length: n }, (_, i) => l[(i + Math.floor(r() * 2)) % l.length].c); }
  start(ev: RaceEvent, car: VehiclePhysics, diff: number, hq: boolean, shadows: boolean) {
    this.stop(); this.ev = ev; const loop = ev.nodes[0] === ev.nodes[ev.nodes.length - 1]; const R = (this.route = new Route(this.w, ev.nodes, loop, ev.free)); this.phase = 'grid'; this.t = 0; this.count = 3.6; this.lastCount = 9; this.lap = 0; this.score = 0; this.gate = 0; this.offT = 0; this.wrong = false; this.bust = 0; this.last = 0; this.doneT = 0;
    const est = R.estimate(car.c) * ev.laps; this.targets = ev.type === 'trial' ? [est * 1.04, est * 1.17, est * 1.36] : ev.type === 'drift' ? [ev.target! * 1.5, ev.target!, ev.target! * 0.6] : ev.type === 'cross' ? [R.len / 23 + 4, R.len / 18 + 5, R.len / 13 + 6] : null; this.limit = ev.type === 'cross' ? this.targets![2] : 0;
    const G = Math.max(2, Math.round(R.len / 260)); this.gates = []; for (let i = 1; i <= G; i++) this.gates.push(loop && i === G ? R.n - 1 : Math.round((i / G) * (R.n - 1) - (i === G ? 1 : 0)));
    const pr = rating(car.c), drag = ev.type === 'drag', chase = ev.type === 'pursuit', cfgs = this.pick(pr, ev.rivals, ev.id.length * 31 + ev.level), pace = DIFFICULTY[diff].pace, names = RIVALS.slice(), r = rng(Date.now() & 0xffff), gridBase = chase ? 16 : 3 + (loop ? 0 : 0);
    const slot = (k: number) => ({ i: gridBase + (ev.rivals - k) * (drag ? 0 : 1.6), side: k % 2 ? 1 : -1 });
    cfgs.forEach((c, k) => { const p = clamp((pr / Math.max(rating(c), 200)) ** 1.4, 0.72, 1.5), ai = new RacingAI(c, this.w, R, chase ? 1.02 * pace + 0.06 : pace * (1 + (k - 2) * -0.012), k + ev.level * 7, chase ? Math.max(p, 1) : p); const o = newCar(c), L = o.look; L.color = chase ? 0x111418 : [0xb3261e, 0x1e5aa8, 0xf0b429, 0x13847b, 0xe9e4d8, 0x53318c, 0xe8762c, 0x2f7d4f][Math.floor(r() * 8)]; L.decal = chase ? 0 : Math.floor(r() * 6); L.rim = Math.floor(r() * RIM_NAMES.length); L.finish = Math.floor(r() * (FINISHES.length - 2)); const model = new CarModel(c, L, hq, shadows); this.group.add(model.root);
      const s = drag ? { i: 2, side: 1 } : chase ? { i: 1 + k * 2, side: k % 2 ? 2 : -2 } : slot(k); ai.place(Math.round(s.i), drag ? 5 : s.side * Math.min(2.5, R.hw[0] * 0.45)); if (chase) ai.chase = car; const name = chase ? `Unit ${k + 1}` : names.splice(Math.floor(r() * names.length), 1)[0]; this.rivals.push({ ai, model, name, time: 0 }); });
    const me = drag ? { i: 2, side: -5 } : chase ? { i: 16, side: 0 } : ev.rivals ? { i: gridBase - 1.6, side: -Math.min(2.5, R.hw[0] * 0.45) } : { i: 1, side: 0 }, i = Math.max(0, Math.round(me.i)), d = R.dir(i); this.idx = i; car.place(R.x[i] - d.z * me.side, R.y[i], R.z[i] + d.x * me.side, Math.atan2(d.x, d.z)); this.place = ev.rivals && !chase ? ev.rivals + 1 : 1; this.showGates();
  }
  stop() { for (const r of this.rivals) r.model.dispose(); this.rivals = []; this.phase = 'none'; this.ev = null; this.route = null; for (const g of this.gateMesh) g.visible = false; }
  private showGates() { const R = this.route!; this.gateMesh.forEach((g, k) => { const q = this.gate + k, n = this.gates.length, on = this.phase !== 'done' && (R.loop ? q < n * (this.laps - this.lap) : q < n); g.visible = on; if (!on) return; const i = this.gates[q % n], d = R.dir(R.loop ? i : Math.min(i, R.n - 2)), w = R.hw[R.i(i)] + 1; g.position.set(R.x[R.i(i)], R.y[R.i(i)], R.z[R.i(i)]); g.rotation.y = Math.atan2(d.x, d.z); g.children[0].position.x = -w; g.children[1].position.x = w; g.children[2].scale.x = w; g.children[3].scale.x = w; }); }
  /** Position of the next gate, for the HUD arrow. */
  next() { const R = this.route!, i = R.i(this.gates[this.gate % this.gates.length]); return { x: R.x[i], y: R.y[i], z: R.z[i] }; }
  distance() { return this.lap * this.route!.len + this.route!.s[this.idx]; }
  /** Fixed-rate update for rivals. */
  physics(dt: number, car: VehiclePhysics) { if (!this.active) return; const all = [car, ...this.rivals.map(r => r.ai.car)], go = this.phase !== 'grid', d = this.distance(); for (const r of this.rivals) { r.ai.car.wet = car.wet; r.ai.update(dt, all, go, d); } for (let i = 1; i < all.length; i++) for (let j = i + 1; j < all.length; j++) VehiclePhysics.pair(all[i], all[j]); }
  update(dt: number, car: VehiclePhysics, drift: number) {
    if (!this.active) return; const R = this.route!, ev = this.ev!; if (this.phase === 'done') { this.doneT += dt; return; }
    if (this.phase === 'grid') { this.count -= dt; const c = Math.ceil(this.count) + 0; if (c !== this.lastCount && c <= 3 && c >= 0) { this.lastCount = c; this.onCount(c); } if (this.count <= 0) { this.phase = 'run'; } return; }
    this.t += dt; const o = this.idx, q = R.nearest(car.p.x, car.p.z, this.idx, 16); if (q.d < 60) this.idx = q.i; if (R.loop) { if (o > R.n * 0.85 && this.idx < R.n * 0.15 && this.gate >= this.gates.length - 1) { this.lap++; this.gate = 0; this.onGate(this.lap >= this.laps); this.showGates(); if (this.lap >= this.laps) { this.idx = 0; this.finish(car, ''); return; } } else if (o < R.n * 0.15 && this.idx > R.n * 0.85) this.idx = o; }
    const d = R.dir(this.idx); this.wrong = car.speed > 6 && car.v.x * d.x + car.v.z * d.z < -4; this.offT = q.d > Math.max(R.hw[this.idx] + 16, 26) ? this.offT + dt : 0;
    const gi = this.gates[this.gate], near = ev.type === 'cross' ? 17 : R.hw[this.idx] + 13, last = this.gate === this.gates.length - 1; if (!(R.loop && last) && gi !== undefined && this.idx >= gi - (last ? 2 : 0) && this.idx < gi + 14 && q.d < near) { this.gate++; this.onGate(last); if (last) { this.finish(car, ''); return; } this.showGates(); }
    this.score = drift; const me = this.distance(); let ahead = 0; for (const r of this.rivals) { const goal = R.loop ? R.len * this.laps : R.len - 14; if (!r.time && r.ai.distance >= goal) { r.time = this.t; r.ai.finished = this.t; } if (r.time || r.ai.distance > me) ahead++; } if (ev.type !== 'pursuit') this.place = ahead + 1;
    if (ev.type === 'pursuit') { let c = 0; for (const r of this.rivals) if (Math.hypot(r.ai.car.p.x - car.p.x, r.ai.car.p.z - car.p.z) < 11) c++; this.bust = c && car.speed < 5 ? this.bust + dt : Math.max(0, this.bust - dt * 0.7); if (this.bust > 3) this.finish(car, 'Boxed in'); } if (this.limit && this.t > this.limit) this.finish(car, 'Out of time'); void this.last; void this.tick;
  }
  private finish(car: VehiclePhysics, failed: string) {
    const ev = this.ev!, R = this.route!, T = this.targets; this.phase = 'done'; for (const g of this.gateMesh) g.visible = false; let place = this.place; if (T) place = medalPlace(ev.type === 'drift' ? this.score : this.t, T[0], T[1], T[2], ev.type !== 'drift'); if (ev.type === 'pursuit') place = 1; if (failed) place = 6;
    const goal = R.loop ? R.len * this.laps : R.len, rows = ev.rivals && ev.type !== 'pursuit' ? [...this.rivals.map(r => ({ name: r.name, car: `${r.ai.cfg.brand} ${r.ai.cfg.name}`, n: r.time || this.t + Math.max(0.4, (goal - r.ai.distance) / Math.max(18, r.ai.car.speed)), you: false })), { name: 'You', car: `${car.c.brand} ${car.c.name}`, n: this.t, you: true }].sort((a, b) => a.n - b.n).map(r => ({ name: r.name, car: r.car, time: fmt(r.n), you: r.you })) : []; if (rows.length) place = rows.findIndex(r => r.you) + 1;
    this.onEnd({ ev, place, time: this.t, score: Math.round(this.score), targets: T, rows, failed });
  }
  /** Puts the player back on the line, facing the right way. */
  reset(car: VehiclePhysics) { const R = this.route!, i = R.i(this.idx), d = R.dir(i); car.place(R.x[i], R.y[i], R.z[i], Math.atan2(d.x, d.z)); this.offT = 0; }
}

/** Points for sustained slides. Hitting something throws the chain away. */
export class DriftScorer { chain = 0; mult = 1; total = 0; private rest = 0; banked = 0; lost = false; update(dt: number, car: VehiclePhysics) { this.banked = 0; this.lost = false; if (car.impact > 4 && this.chain > 0) { this.chain = 0; this.mult = 1; this.lost = true; return; } const a = car.drift; if (a > 0.17 && car.speed > 8 && car.airborne === 0) { this.chain += dt * Math.min(a, 1.1) * car.speed * 14; this.mult = Math.min(5, this.mult + dt * 0.22); this.rest = 0; } else if (this.chain > 0 && (this.rest += dt) > 1) { const p = Math.round(this.chain * this.mult); if (p > 60) { this.total += p; this.banked = p; } this.chain = 0; this.mult = 1; } } get live() { return Math.round(this.total + this.chain * this.mult); } reset() { this.chain = this.total = 0; this.mult = 1; } }
