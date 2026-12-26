import { clamp } from '../core/math';
import { Stage } from '../ui/Stage';
/** Tilt steering from the gravity vector, so it does not drift the way a compass heading would. */
export class GyroscopeControls {
  value = 0; raw = 0; active = false; seen = false; zero = 0; private fn = (e: DeviceMotionEvent) => { const a = e.accelerationIncludingGravity; if (!a || a.x === null || a.y === null) return; this.seen = true; const ang = Stage.rotated ? 90 : ((screen.orientation?.angle ?? (window as any).orientation ?? 90) + 360) % 360, s = /iPhone|iPad/.test(navigator.userAgent) ? -1 : 1, right = ang === 90 ? -a.y! : ang === 270 ? a.y! : ang === 180 ? -a.x! : a.x!; const t = Math.asin(clamp((-right * s) / 9.81, -1, 1)); this.raw += (t - this.raw) * 0.35; };
  /** Must run inside a tap on iOS. Resolves false when the device or page offers no motion data. */
  async start() { if (this.active) return this.seen; const D: any = window.DeviceMotionEvent; if (!D) return false; try { if (D.requestPermission && (await D.requestPermission()) !== 'granted') return false; } catch { return false; } addEventListener('devicemotion', this.fn); this.active = true; await new Promise(r => setTimeout(r, 900)); if (!this.seen) this.stop(); return this.seen; }
  stop() { removeEventListener('devicemotion', this.fn); this.active = false; }
  calibrate() { this.zero = this.raw; return this.zero; }
  read(sens: number) { const t = this.raw - this.zero, d = 0.02; return clamp(((Math.abs(t) < d ? 0 : t - Math.sign(t) * d) / 0.42) * sens, -1, 1); }
}
