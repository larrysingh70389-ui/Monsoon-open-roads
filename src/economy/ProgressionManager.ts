/** XP curve and rewards. Pure functions, so balance can be tested without the game. */
export const xpFor = (level: number) => Math.round(600 * Math.pow(level - 1, 1.55));
export function levelOf(xp: number) { let l = 1; while (l < 60 && xp >= xpFor(l + 1)) l++; return l; }
export const levelProgress = (xp: number) => { const l = levelOf(xp), a = xpFor(l), b = xpFor(l + 1); return { level: l, at: xp - a, need: b - a, f: Math.min(1, (xp - a) / (b - a)) }; };
export const PLACE = [1, 0.7, 0.5, 0.32, 0.24, 0.18];
export const LEVEL_BONUS = (l: number) => 1500 + l * 500;
export interface Reward { credits: number; xp: number }
/** place is 1-based; first wins of an event pay half as much again, repeats pay less. */
export function raceReward(pay: number, place: number, difficulty: number, wonBefore: number): Reward { const p = PLACE[Math.min(place, 6) - 1], d = [0.85, 1, 1.2, 1.45][difficulty], n = place === 1 ? (wonBefore ? Math.max(0.55, 0.9 - wonBefore * 0.08) : 1.5) : 1; return { credits: Math.round((pay * p * d * n) / 50) * 50, xp: Math.round(pay * 0.16 * (0.55 + p * 0.6) * d) }; }
export const medalPlace = (value: number, gold: number, silver: number, bronze: number, less = true) => { const ok = (t: number) => (less ? value <= t : value >= t); return ok(gold) ? 1 : ok(silver) ? 2 : ok(bronze) ? 3 : 5; };
