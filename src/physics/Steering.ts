import { clamp, lerp, smooth } from '../core/math';
import type { VehicleConfig } from '../vehicles/VehicleDatabase';
import { PEAK_ALPHA } from './TireModel';

/** One place for the feel of the wheel. Angles are radians, speeds metres per second. */
export const STEER = {
  /** Lock when parking comes from the car (35 degrees for an ordinary one); this is what is left on the motorway. */
  highLock: 12 * Math.PI / 180, fadeFrom: 4, fadeTo: 34,
  /** How fast the front wheels turn towards the driver's request, and back to straight. */
  rate: 3, centre: 3.8,
  /** Share of those rates left at motorway speed. */
  calm: 0.3, calmFrom: 9, calmTo: 38,
  /** Bends analogue input so small movements stay small. Buttons are all or nothing and are not affected. */
  curve: 1.35,
};
/** Stick, wheel or tilt position to steering request. */
export const steerCurve = (x: number) => Math.sign(x) * Math.abs(x) ** STEER.curve;
/** Largest front wheel angle at this speed: a smooth fall from parking lock, and never far past what the tyres can use. */
export function steerLock(c: VehicleConfig, v: number, mu: number, helped: boolean) {
  const low = c.lock * Math.PI / 180, high = STEER.highLock * Math.sqrt(c.lock / 35), curve = lerp(low, high, smooth(STEER.fadeFrom, STEER.fadeTo, v)), grip = Math.atan((c.wb * mu * 9.81) / Math.max(v * v, 1)) + PEAK_ALPHA * lerp(0.95, 0.62, smooth(12, 60, v)); const both = Math.pow(curve ** -5 + grip ** -5, -0.2); return helped ? both : lerp(curve, both, 0.5); // a rounded minimum: no kink where one limit takes over from the other
}
/** Turning rate of the wheels at this speed. Going back to straight, or across to the other side, uses the quicker one. */
export function steerRate(v: number, returning: boolean) { return (returning ? STEER.centre : STEER.rate) * lerp(1, returning ? Math.min(1, STEER.calm * 1.7) : STEER.calm, smooth(STEER.calmFrom, STEER.calmTo, v)); }
export const reverseLimit = 8.5;
/** Eases the engine off as reverse approaches its limit. */
export const reverseThrottle = (vf: number) => 0.75 * clamp((reverseLimit + vf) / 1.5, 0, 1);
