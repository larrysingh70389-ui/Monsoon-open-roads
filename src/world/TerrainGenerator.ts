import { clamp, fbm, lerp, noise, smooth } from '../core/math';

/** World is a square of 2*HALF metres. x grows east, z grows south, y is up, the sea is y = 0 in the west. */
export const HALF = 3600;
export const LAKE = { x: 850, z: 1760, r: 175, level: 31 };
export const CREEKS = [{ z: -1750, x1: -2050 }, { z: 1650, x1: -2000 }];

export type RegionId = 'coast' | 'ghats' | 'city' | 'industrial' | 'plains';
export const REGIONS: Record<RegionId, { name: string; hi: string; line: string }> = {
  coast: { name: 'Velora Coast', hi: 'वेलोरा तट', line: 'Konkan sands and palm villages' },
  ghats: { name: 'Meghraj Ghats', hi: 'मेघराज घाट', line: 'Hairpins, tunnels and waterfalls' },
  city: { name: 'Suryanagar', hi: 'सूर्यनगर', line: 'The metropolis' },
  industrial: { name: 'Lohapur Estate', hi: 'लोहापुर', line: 'Warehouses and the drag strip' },
  plains: { name: 'Dhanvari Plains', hi: 'धनवारी', line: 'Paddy fields and dirt tracks' },
};

export const coastX = (z: number) => -2620 + 130 * Math.sin(z / 760 + 0.6) + 70 * noise(z / 240, 3.7);
export const ghatX = (z: number) => -1150 + 140 * Math.sin(z / 850);

function boxMask(x: number, z: number, cx: number, cz: number, hx: number, hz: number, f: number) {
  const dx = Math.max(Math.abs(x - cx) - hx, 0), dz = Math.max(Math.abs(z - cz) - hz, 0);
  return 1 - smooth(0, f, Math.sqrt(dx * dx + dz * dz));
}
export const cityMask = (x: number, z: number) => boxMask(x, z, 1700, 0, 620, 620, 260);
export const industrialMask = (x: number, z: number) => boxMask(x, z, 1500, -2260, 860, 460, 240);

export function regionAt(x: number, z: number): RegionId {
  if (cityMask(x, z) > 0.45) return 'city';
  if (industrialMask(x, z) > 0.4) return 'industrial';
  const g = (x - ghatX(z)) / 620;
  if (g < -1.15) return 'coast';
  return g < 1.2 ? 'ghats' : 'plains';
}

/** Natural landform before roads are cut into it. */
export function baseHeight(x: number, z: number): number {
  const inland = 36 + 9 * fbm(x / 520, z / 520, 3) + 2 * fbm(x / 95, z / 95, 2);
  const coastal = 13 + 10 * noise(x / 420, z / 330) + 2 * noise(x / 110, z / 110);
  let h = lerp(inland, coastal, smooth(-1350, -2000, x) || (x < -2000 ? 1 : 0));
  const d = (x - ghatX(z)) / 610, g = Math.exp(-d * d);
  if (g > 0.012) {
    const ridge = 1 - Math.abs(fbm(x / 520 + 9, z / 520, 4)) * 2.1;
    h += (g - 0.012) * (190 + 135 * ridge + 24 * fbm(x / 120, z / 120, 3));
  }
  h = lerp(h, 40, cityMask(x, z));
  h = lerp(h, 44, industrialMask(x, z));
  // beach and sea floor
  const t = x - coastX(z);
  if (t < 220) { const b = t < 0 ? Math.max(t * 0.07, -16) : 0.02 * t + 0.00012 * t * t; h = lerp(Math.min(b, h), h, smooth(24, 150, t)); }
  for (const c of CREEKS) if (x < c.x1 + 160) {
    const w = 46 + 10 * noise(x / 90, c.z), q = Math.abs(z - c.z - 28 * Math.sin(x / 95));
    h = lerp(h, Math.min(h, -5), (1 - smooth(w, w + 55, q)) * (1 - smooth(c.x1, c.x1 + 160, x)));
  }
  const lx = x - LAKE.x, lz = z - LAKE.z, ld = Math.sqrt(lx * lx + lz * lz) + 24 * noise(x / 70, z / 70);
  if (ld < LAKE.r + 110) h = lerp(LAKE.level - 5.5, Math.max(h, LAKE.level + 1.5), smooth(LAKE.r - 45, LAKE.r + 30, ld));
  // hills close off the land edges
  const e = clamp(Math.max(Math.abs(z) - 3080, x - 3080) / 480, 0, 1);
  if (e > 0) h += e * e * 190 * (0.75 + 0.45 * noise(x / 260, z / 260)) * smooth(0, 300, t);
  return h;
}
