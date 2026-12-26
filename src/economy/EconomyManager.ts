import { applyUpgrades, MAX_STAGE, newCar, OwnedCar, STOCK_TUNE, UPGRADE_IDS, UpgradeId, upgradeCost } from '../garage/Upgrades';
import { VEHICLES, vehicle } from '../vehicles/VehicleDatabase';
import { LEVEL_BONUS, levelOf } from './ProgressionManager';

export const SAVE_VERSION = 3;
export interface Stats { races: number; wins: number; km: number; top: number; drift: number; near: number; time: number; crashes: number; jumps: number }
export interface SaveData { v: number; name: string; credits: number; xp: number; cars: OwnedCar[]; current: string; wins: Record<string, number>; best: Record<string, number>; traps: Record<string, number>; seen: string[]; roads: string[]; cups: string[]; /** Best stars per mission. */ missions: Record<string, number>; stats: Stats; pos: [number, number, number] | null; hour: number; meetDay: number; t: number }
export const freshSave = (): SaveData => ({ v: SAVE_VERSION, name: 'Driver', credits: 12000, xp: 0, cars: [newCar(VEHICLES[0])], current: 'sprint', wins: {}, best: {}, traps: {}, seen: [], roads: [], cups: [], missions: {}, stats: { races: 0, wins: 0, km: 0, top: 0, drift: 0, near: 0, time: 0, crashes: 0, jumps: 0 }, pos: null, hour: 7.2, meetDay: -1, t: 0 });

const num = (v: any, d: number, lo = 0, hi = 1e12) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
/** Upgrades old saves and repairs damaged ones. Returns null when there is nothing worth keeping. */
export function migrate(raw: any): SaveData | null {
  if (!raw || typeof raw !== 'object' || typeof raw.v !== 'number' || raw.v > SAVE_VERSION || !Array.isArray(raw.cars)) return null; const f = freshSave(), o: SaveData = { ...f };
  if (raw.v < 2 && raw.money !== undefined) raw.credits = raw.money; // v1 called credits "money"
  o.name = typeof raw.name === 'string' ? raw.name.slice(0, 16) : f.name; o.credits = Math.round(num(raw.credits, f.credits)); o.xp = Math.round(num(raw.xp, 0)); o.hour = num(raw.hour, 7.2, 0, 24); o.t = num(raw.t, 0, 0, 1e15); o.meetDay = num(raw.meetDay, -1, -1);
  const ids = new Set<string>(); o.cars = raw.cars.filter((c: any) => c && VEHICLES.some(v => v.id === c.id) && !ids.has(c.id) && ids.add(c.id)).map((c: any) => { const n = newCar(vehicle(c.id)); for (const u of UPGRADE_IDS) if (c.up?.[u]) n.up[u] = Math.round(num(c.up[u], 0, 0, MAX_STAGE)); for (const k of Object.keys(STOCK_TUNE) as (keyof typeof STOCK_TUNE)[]) n.tune[k] = num(c.tune?.[k], 0, -1, 1); for (const k of Object.keys(n.look) as (keyof typeof n.look)[]) n.look[k] = Math.round(num(c.look?.[k], n.look[k], 0, 0xffffff)); return n; });
  if (!o.cars.length) o.cars = f.cars; o.current = o.cars.some(c => c.id === raw.current) ? raw.current : o.cars[0].id; const map = (m: any) => { const r: Record<string, number> = {}; if (m && typeof m === 'object') for (const k of Object.keys(m)) if (typeof m[k] === 'number' && isFinite(m[k])) r[k] = m[k]; return r; }; o.wins = map(raw.wins); o.best = map(raw.best); o.traps = map(raw.traps); o.missions = map(raw.missions); for (const k in o.missions) o.missions[k] = Math.min(3, Math.max(1, Math.round(o.missions[k]))); for (const k of ['seen', 'roads', 'cups'] as const) o[k] = Array.isArray(raw[k]) ? raw[k].filter((s: any) => typeof s === 'string') : []; for (const k of Object.keys(f.stats) as (keyof Stats)[]) o.stats[k] = num(raw.stats?.[k], 0); o.pos = Array.isArray(raw.pos) && raw.pos.length === 3 && raw.pos.every((n: any) => typeof n === 'number' && isFinite(n)) ? raw.pos : null; o.v = SAVE_VERSION; return o;
}
export class EconomyManager {
  constructor(public d: SaveData) {}
  get level() { return levelOf(this.d.xp); }
  owned(id: string) { return this.d.cars.find(c => c.id === id); }
  get car() { return this.owned(this.d.current)!; }
  config() { return applyUpgrades(vehicle(this.d.current), this.car); }
  /** Adds a reward; returns the new level if one was gained. */
  earn(credits: number, xp: number) { const a = this.level; this.d.credits += Math.max(0, Math.round(credits)); this.d.xp += Math.max(0, Math.round(xp)); const b = this.level; for (let l = a + 1; l <= b; l++) this.d.credits += LEVEL_BONUS(l); return b > a ? b : 0; }
  buyCar(id: string): string | null { const c = vehicle(id); if (c.id !== id) return 'Unknown car'; if (this.owned(id)) return 'Already in your garage'; if (this.d.credits < c.price) return 'Not enough credits'; this.d.credits -= c.price; this.d.cars.push(newCar(c)); return null; }
  /** Half the price back. The last car and the free starter cannot be sold. */
  sellCar(id: string): string | null { const c = vehicle(id); if (!this.owned(id)) return 'Not yours'; if (this.d.cars.length < 2) return 'Keep at least one car'; if (!c.price) return 'The Sprint stays. Sentimental value.'; this.d.credits += Math.round(c.price / 2); this.d.cars = this.d.cars.filter(q => q.id !== id); if (this.d.current === id) this.d.current = this.d.cars[0].id; return null; }
  buyUpgrade(u: UpgradeId): string | null { const o = this.car, s = (o.up[u] || 0) + 1; if (s > MAX_STAGE) return 'Fully upgraded'; const c = upgradeCost(vehicle(o.id), u, s); if (this.d.credits < c) return 'Not enough credits'; this.d.credits -= c; o.up[u] = s; return null; }
}
