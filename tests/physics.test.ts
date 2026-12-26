import test from 'node:test';
import assert from 'node:assert/strict';
import { VehiclePhysics } from '../src/physics/VehiclePhysics';
import { Drivetrain } from '../src/physics/Drivetrain';
import { slipCurve, surfaceGrip } from '../src/physics/TireModel';
import { VEHICLES, vehicle, rating } from '../src/vehicles/VehicleDatabase';
import { WorldData } from '../src/world/WorldData';

/** Endless flat tarmac, so results depend only on the car. */
const flat: any = { surf: 0, groundAt(_x: number, _z: number, _y: number, o: any) { o.y = 0; o.nx = 0; o.ny = 1; o.nz = 0; o.surf = this.surf; return o; }, net: { forEachNear() {} }, forSolids() {} };
const on = (surf: number) => Object.assign(Object.create(flat), { surf });
const car = (id: string, w: any = flat) => { const c = new VehiclePhysics(vehicle(id), w); c.place(0, 0, 0, 0); for (let i = 0; i < 120; i++) c.step(1 / 120, idle); return c; };
const idle = { throttle: 0, brake: 0, steer: 0, hand: 0 }, go = { ...idle, throttle: 1 }, stop = { ...idle, brake: 1 };
function sprint(c: VehiclePhysics, kmh: number, dt = 1 / 120) { let t = 0; while (c.speed * 3.6 < kmh && t < 60) { c.step(dt, go); t += dt; } return t; }
function brakeFrom(c: VehiclePhysics, kmh: number) { sprint(c, kmh); const z = c.p.z; let n = 0; while (c.speed > 0.5 && n++ < 3000) c.step(1 / 120, stop); return c.p.z - z; }

test('tyre curve peaks at unit slip and falls when sliding', () => { assert.ok(Math.abs(slipCurve(1) - 1) < 1e-6); assert.ok(slipCurve(0.5) < 1 && slipCurve(4) < 0.9 && slipCurve(4) > 0.7); });
test('rain and loose surfaces reduce grip; off-road tyres win some back', () => { assert.ok(surfaceGrip(0, 1) < surfaceGrip(0, 0)); assert.ok(surfaceGrip(3, 0) < surfaceGrip(0, 0)); assert.ok(surfaceGrip(1, 0, 1.3) > surfaceGrip(1, 0, 1)); });
test('all fifteen cars settle at ride height and stay still', () => { assert.equal(VEHICLES.length, 15); for (const v of VEHICLES) { const c = car(v.id); assert.ok(Math.abs(c.p.y - v.cg) < 0.06, `${v.id} rides at ${c.p.y.toFixed(3)} (want ${v.cg})`); assert.ok(c.speed < 0.05, v.id + ' creeps ' + c.speed); assert.ok(c.R[4] > 0.999); } });
test('0-100 km/h is plausible and ordered by class', () => { const out: string[] = []; const T: Record<string, number> = {}; for (const v of VEHICLES) { T[v.id] = sprint(car(v.id), 100); out.push(`${v.id}:${T[v.id].toFixed(1)}s r${rating(v)}`); } console.log(out.join('  ')); for (const k in T) assert.ok(T[k] > 1.9 && T[k] < 11, k + ' ' + T[k]); assert.ok(T.indra < T.raiden && T.raiden < T.sprint); });
test('top speed approaches the stated figure', () => { for (const id of ['sprint', 'raiden', 'indra']) { const c = car(id); for (let i = 0; i < 120 * 90; i++) c.step(1 / 120, go); const k = c.speed * 3.6, v = vehicle(id).vmax; console.log(id, k.toFixed(0), 'of', v); assert.ok(k > v * 0.86 && k < v * 1.06, `${id} ${k}`); } });
test('braking: 100-0 in a sane distance, longer in the wet', () => { const d = brakeFrom(car('raiden'), 100), c = car('raiden'); c.wet = 1; const w = brakeFrom(c, 100); console.log('dry', d.toFixed(1), 'm wet', w.toFixed(1), 'm'); assert.ok(d > 22 && d < 48); assert.ok(w > d * 1.12); });
test('steering turns the right way and lateral grip is bounded', () => { for (const id of ['sprint', 'g440', 'megha', 'trekker', 'driftspec']) { const c = car(id); sprint(c, 80); const z0 = c.yaw; let g = 0; for (let i = 0; i < 240; i++) { c.step(1 / 120, { ...idle, throttle: 0.3, steer: 1 }); g = Math.max(g, Math.abs(c.ay) / 9.81); } console.log(id, 'yaw', (c.yaw - z0).toFixed(2), 'peak g', g.toFixed(2), 'drift', c.drift.toFixed(2), 'up', c.R[4].toFixed(2)); assert.ok(c.p.x < -1, 'steer right goes to -x'); assert.ok(g > 0.5 && g < 2.4); assert.ok(c.R[4] > 0.9, id + ' stays upright'); } });
test('handbrake breaks the rear loose', () => { const c = car('driftspec'); sprint(c, 90); let m = 0; for (let i = 0; i < 180; i++) { c.step(1 / 120, { ...idle, steer: 0.8, hand: i < 60 ? 1 : 0, throttle: i < 60 ? 0 : 0.6 }); m = Math.max(m, c.drift); } assert.ok(m > 0.3, 'drift ' + m); });
test('weight moves forward under braking', () => { const c = car('vajras'); sprint(c, 100); for (let i = 0; i < 40; i++) c.step(1 / 120, stop); assert.ok(c.wheels[0].load > c.wheels[2].load * 1.2); });
test('step size barely changes the result (frame-rate independence)', () => { const a = sprint(car('raiden'), 150, 1 / 120), b = sprint(car('raiden'), 150, 1 / 60); assert.ok(Math.abs(a - b) / a < 0.06, `${a} vs ${b}`); });
test('reverse works from rest', () => { const c = car('sprint'); for (let i = 0; i < 300; i++) c.step(1 / 120, stop); assert.ok(c.fwdSpeed < -3); assert.equal(c.drive.gear, -1); });
test('gear ratios fall and torque curve delivers rated power', () => { for (const v of VEHICLES) { const d = new Drivetrain(v); for (let i = 1; i < d.ratios.length; i++) assert.ok(d.ratios[i] < d.ratios[i - 1]); let kw = 0; for (let r = 1000; r <= v.redline; r += 50) kw = Math.max(kw, (d.torqueAt(r) * r * Math.PI) / 30000); assert.ok(kw > v.kw * 0.85 && kw < v.kw * 1.05, `${v.id} ${kw.toFixed(0)} of ${v.kw}`); } });
test('grass is slower than tarmac', () => { assert.ok(sprint(car('sprint', on(3)), 80) > sprint(car('sprint'), 80) * 1.1); });
test('real world: car driven along a road stays on it, parapets hold it on a bridge', () => {
  const w = new WorldData(), e = w.net.edges.find(q => q.name.includes('Flyover') && q.type === 'exp')!, i = e.n >> 1, c = new VehiclePhysics(vehicle('raiden'), w);
  c.place(e.x[i], e.y[i], e.z[i], Math.atan2(e.tx[i], e.tz[i])); for (let k = 0; k < 600; k++) c.step(1 / 120, { ...idle, throttle: 0.6, steer: 0.5 }); assert.ok(c.p.y > e.y[i] - 1, 'fell off the flyover: ' + c.p.y);
});

test('tunnel walls and parapets do not touch a car in the middle of the road', () => { const w = new WorldData(), e = w.net.edgeBetween('C2', 'W')!, c = new VehiclePhysics(vehicle('sprint'), w), i0 = e.flag.indexOf(2) - 20, f = e.a === 'C2' ? 1 : -1; c.place(e.x[i0], e.y[i0], e.z[i0], Math.atan2(e.tx[i0] * f, e.tz[i0] * f)); let hit = 0; for (let k = 0; k < 120 * 9; k++) { const g = { e: 1e9, i: 0 }; w.net.forEachNear(c.p.x, c.p.z, false, h => { const d = Math.abs(h.d); if (h.e === e && d < g.e) { g.e = d; g.i = h.i; } }); const j = Math.min(e.n - 1, g.i + 4), a = Math.atan2(e.x[j] - c.p.x, e.z[j] - c.p.z) - c.yaw; c.step(1 / 120, { ...idle, throttle: 1, steer: Math.max(-1, Math.min(1, -4 * Math.atan2(Math.sin(a), Math.cos(a)))) }); hit = Math.max(hit, c.impact); } assert.ok(c.speed > 20, 'only reached ' + c.speed.toFixed(1)); assert.ok(hit < 0.5, 'touched something: ' + hit.toFixed(2)); });
