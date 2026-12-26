import { SURFACE } from '../world/WorldData';
/** Slip at which grip peaks. */
export const PEAK_KAPPA = 0.12, PEAK_ALPHA = 0.15;
/** Shape: 1.5 let go to 71% of peak grip when sliding; this holds 79%, so a slide is milder and easier to catch. */
const C = 1.42, B = Math.tan(Math.PI / 2 / C); // puts the peak of sin(C atan(B s)) at s = 1
/** Initial slope of the curve below, used to keep the wheel-speed solver stable. */
export const CURVE_SLOPE = C * B;
/** Normalised friction curve: rises to 1 at s = 1, then falls away towards about 0.79 when sliding. */
export const slipCurve = (s: number) => Math.sin(C * Math.atan(B * s));
/** Friction multiplier for a surface; wet is 0..1. Cars with off-road tyres pass dirt > 1. */
export function surfaceGrip(surf: number, wet: number, dirt = 1) { const s = SURFACE[surf]; return s.grip * (1 + (s.wet - 1) * wet) * (surf ? Math.min(dirt, 1.02 / s.grip) : 1); }
/** Peak friction coefficient falls slightly as a tyre is loaded beyond its share. */
export const loadFactor = (N: number, N0: number) => 1.06 - 0.06 * Math.min(N / N0, 3);
