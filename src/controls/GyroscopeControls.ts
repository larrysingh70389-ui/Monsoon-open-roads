import { clamp } from '../core/math';
import { Stage } from '../ui/Stage';

/**
 * Roll of the held phone in radians, positive when its right-hand side dips. ax, ay: accelerationIncludingGravity in device axes.
 * angle: how far the picture is turned from the device's natural position (0, 90, 180, 270). iOS reports the opposite sign.
 */
export function tiltFromGravity(ax: number, ay: number, az: number, angle: number, ios = false): number {
  const g = Math.hypot(ax, ay, az) || 9.81, right = angle === 90 ? -ay : angle === 270 ? ay : angle === 180 ? -ax : ax; return Math.asin(clamp((-right * (ios ? -1 : 1)) / g, -1, 1));
}
/** The same roll from deviceorientation angles in degrees, for browsers that offer only that event. */
export function tiltFromOrientation(beta: number, gamma: number, angle: number): number {
  const b = (beta * Math.PI) / 180, g = (gamma * Math.PI) / 180; return tiltFromGravity(-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g), angle);
}
/** Dead zone, then full lock at about 24 degrees at normal sensitivity. */
export function tiltToSteer(t: number, zero: number, sens: number) { const d = 0.02, v = t - zero; return clamp(((Math.abs(v) < d ? 0 : v - Math.sign(v) * d) / 0.42) * sens, -1, 1); }

/** Tilt steering from gravity, so it cannot drift the way a compass heading would. */
export class GyroscopeControls {
  raw = 0; active = false; zero = 0; source = ''; private n = 0; private starting: Promise<boolean> | null = null;
  private angle() { return Stage.rotated ? 90 : ((screen.orientation?.angle ?? (window as any).orientation ?? 90) + 360) % 360; }
  private push(t: number, src: string) { this.raw = this.n++ ? this.raw + (t - this.raw) * 0.35 : t; this.source = src; }
  private motion = (e: DeviceMotionEvent) => { const a = e.accelerationIncludingGravity; if (a && a.x !== null && a.y !== null && a.z !== null) this.push(tiltFromGravity(a.x, a.y, a.z, this.angle(), /iPhone|iPad/.test(navigator.userAgent)), 'motion'); };
  private orient = (e: DeviceOrientationEvent) => { if (this.source !== 'motion' && e.beta !== null && e.gamma !== null) this.push(tiltFromOrientation(e.beta, e.gamma, this.angle()), 'orientation'); };
  /** Call from a tap (iOS insists). Resolves false when no reading arrives within 1.2 s; reason() then says why. */
  start(): Promise<boolean> { if (this.active) return Promise.resolve(true); return (this.starting ||= this.run().finally(() => { this.starting = null; })); }
  private async run() {
    for (const E of [(window as any).DeviceMotionEvent, (window as any).DeviceOrientationEvent]) try { if (E?.requestPermission && (await E.requestPermission()) !== 'granted') return false; } catch { return false; }
    this.n = 0; this.source = ''; addEventListener('devicemotion', this.motion); addEventListener('deviceorientation', this.orient); for (let i = 0; i < 24 && this.n < 3; i++) await new Promise(r => setTimeout(r, 50)); this.active = this.n > 0; if (!this.active) this.stop(); return this.active;
  }
  stop() { removeEventListener('devicemotion', this.motion); removeEventListener('deviceorientation', this.orient); this.active = false; }
  reason() { if (!window.isSecureContext) return 'Tilt needs an https address.'; if (window.self !== window.top) return 'Tilt is blocked while the game is embedded in another page. Open it on its own site.'; return 'No motion sensor data. In Chrome allow Motion sensors under Site settings.'; }
  calibrate() { this.zero = this.raw; return this.zero; }
  read(sens: number) { return tiltToSteer(this.raw, this.zero, sens); }
}
