import type { VehicleConfig } from '../vehicles/VehicleDatabase';

export type UpgradeId = 'engine' | 'turbo' | 'gearbox' | 'suspension' | 'tyres' | 'brakes' | 'diff' | 'weight';
export const UPGRADES: Record<UpgradeId, { name: string; about: string; cost: number }> = {
  engine: { name: 'Engine', about: 'Cams, intake and exhaust. More power across the range.', cost: 0.07 },
  turbo: { name: 'Turbo', about: 'More boost. Adds most of its torque in the middle of the rev range.', cost: 0.08 },
  gearbox: { name: 'Transmission', about: 'Quicker shifts and stronger ratios.', cost: 0.04 },
  suspension: { name: 'Suspension', about: 'Stiffer springs, better body control.', cost: 0.04 },
  tyres: { name: 'Tyres', about: 'Softer compound. The biggest gain in corners and braking.', cost: 0.06 },
  brakes: { name: 'Brakes', about: 'Shorter stopping distances.', cost: 0.035 },
  diff: { name: 'Differential', about: 'Locks harder for cleaner exits.', cost: 0.035 },
  weight: { name: 'Weight reduction', about: 'Less mass helps everything.', cost: 0.07 },
};
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];
export const MAX_STAGE = 3;
export interface Tune { spring: number; final: number; diff: number; bias: number; pressure: number }
export const STOCK_TUNE: Tune = { spring: 0, final: 0, diff: 0, bias: 0, pressure: 0 }; // each -1..1
export interface Look { color: number; finish: number; rim: number; rimColor: number; spoiler: number; decal: number; tint: number; glow: number; kit: number }
export interface OwnedCar { id: string; up: Partial<Record<UpgradeId, number>>; tune: Tune; look: Look }
export const newCar = (c: VehicleConfig): OwnedCar => ({ id: c.id, up: {}, tune: { ...STOCK_TUNE }, look: { color: c.color, finish: 0, rim: 0, rimColor: 0, spoiler: 0, decal: 0, tint: 1, glow: 0, kit: 0 } });
export const upgradeCost = (c: VehicleConfig, id: UpgradeId, stage: number) => Math.round((Math.max(c.price, 14000) * UPGRADES[id].cost * [1, 1.8, 3][stage - 1]) / 100) * 100;

/** Returns the configuration the physics actually drives: base car + parts + tuning. */
export function applyUpgrades(c: VehicleConfig, o: OwnedCar): VehicleConfig {
  const s = (k: UpgradeId) => Math.min(MAX_STAGE, o.up[k] || 0), t = o.tune, p = 1 + s('engine') * 0.07 + s('turbo') * 0.06;
  return { ...c, kw: c.kw * p, nm: c.nm * (1 + s('engine') * 0.05 + s('turbo') * 0.1), peak: c.peak - s('turbo') * 0.015, redline: c.redline * (1 + s('engine') * 0.012),
    vmax: c.vmax * Math.pow(p, 0.33) * (1 - t.final * 0.14), mass: c.mass * (1 - s('weight') * 0.05), grip: c.grip * (1 + s('tyres') * 0.05) * (1 - Math.abs(t.pressure) * 0.02), dirt: c.dirt * (1 - t.pressure * 0.07), steer: c.steer * (1 + t.pressure * 0.05 + s('suspension') * 0.02),
    hz: c.hz * (1 + s('suspension') * 0.07) * (1 + t.spring * 0.22), damp: c.damp * (1 + s('suspension') * 0.06), cg: c.cg * (1 - s('suspension') * 0.03), brake: c.brake * (1 + s('brakes') * 0.09), lsd: Math.max(0, Math.min(1.2, c.lsd + s('diff') * 0.12 + t.diff * 0.35)), shift: 0.26 - s('gearbox') * 0.055, bias: 0.6 + t.bias * 0.12 } as VehicleConfig & { shift: number; bias: number };
}
