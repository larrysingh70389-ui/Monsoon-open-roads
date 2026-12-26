import { clamp } from '../core/math';
import type { VehicleConfig } from '../vehicles/VehicleDatabase';

export class Drivetrain {
  rpm = 900; gear = 1; shiftT = 0; ratios: number[] = []; idle = 900; load = 0; shiftTime: number; justShifted = 0; /** Counts real gear changes, and the direction of the last one. Sound listens to this, not to the buttons. */ changes = 0; lastDir = 0; private hold = 0;
  constructor(public c: VehicleConfig) {
    this.shiftTime = (c as any).shift ?? 0.26;
    // geometric spread between a launch gear and a top gear that reaches vmax at the red line
    const top = (c.redline * 0.985 * Math.PI) / 30 / (c.vmax / 3.6 / c.wheelR), v1 = 48 + c.vmax * 0.075, first = (c.redline * Math.PI) / 30 / (v1 / 3.6 / c.wheelR);
    for (let i = 0; i < c.gears; i++) { const t = i / (c.gears - 1); this.ratios.push(first * Math.pow(top / first, Math.pow(t, 0.86))); }
  }
  ratio(g = this.gear) { return g < 0 ? -this.ratios[0] * 1.05 : g === 0 ? 0 : this.ratios[g - 1]; }
  /** Full-throttle crank torque: rises to the peak, holds, then falls so that power matches the brochure. */
  torqueAt(rpm: number) {
    const c = this.c, x = clamp(rpm / c.redline, 0, 1.1), pk = c.peak, a = x < pk ? 1 - 0.95 * (pk - x) ** 1.6 : 1 - 0.55 * ((x - pk) / (1 - pk)) ** 2 * 0.5;
    const t = c.nm * Math.max(a, 0.3), w = (rpm * Math.PI) / 30, cap = w > 20 ? (c.kw * 1000 * 1.02) / w : t; return x > 1.03 ? 0 : Math.min(t, cap);
  }
  /** Returns torque at the driven axle(s). */
  update(dt: number, wheelW: number, throttle: number, slip: number, manual: boolean): number {
    const c = this.c, r = this.ratio(), wr = Math.abs((wheelW * r * 30) / Math.PI);
    const free = this.idle + throttle * (c.redline * 0.5 - this.idle), target = clamp(Math.max(wr, wr < free ? free * (Math.abs(this.gear) === 1 ? 1 : 0) : 0, this.idle), this.idle, c.redline * 1.04);
    this.rpm += (target - this.rpm) * Math.min(1, dt * 18); this.justShifted = Math.max(0, this.justShifted - dt); this.hold = Math.max(0, this.hold - dt);
    if (this.shiftT > 0) { this.shiftT -= dt; this.load = 0; return 0; }
    if (!manual && this.gear > 0 && this.hold <= 0) {
      const x = wr / c.redline, up = 0.56 + 0.4 * Math.max(throttle, 0.0);
      if (this.gear < c.gears && x > up && slip < 0.5) this.shift(1); else if (this.gear > 1 && (wr * this.ratios[this.gear - 2]) / r < c.redline * (0.5 + 0.3 * throttle)) this.shift(-1);
    }
    this.load = throttle; const over = wr > c.redline * 1.01;
    const drive = over ? 0 : this.torqueAt(this.rpm) * throttle, brake = (1 - throttle) * (12 + c.nm * 0.13 * (this.rpm / c.redline)) * Math.min(1, wr / 1400);
    return (drive * 0.9 - brake) * r;
  }
  /** Automatic selection of forward or reverse, at walking pace. */
  select(g: number) { if (g === this.gear) return; this.gear = g; this.changes++; this.lastDir = 0; this.shiftT = 0.12; this.hold = 0.3; }
  shift(d: number) { const g = clamp(this.gear + d, -1, this.c.gears); if (g === this.gear || (g === 0 && false)) return false; this.gear = g; this.changes++; this.lastDir = d; this.shiftT = this.shiftTime * (d > 0 ? 1 : 0.7); this.hold = this.shiftT + 0.28; this.justShifted = 0.2; return true; }
}
