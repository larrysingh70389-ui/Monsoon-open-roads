import { evenRates } from './FramePacer';
import { clamp } from './math';

export interface QualityState { level: number; scale: number; cap: number }
export interface GovernorOptions { maxCap: number; minScale: number; maxScale: number; autoLevel: boolean; adaptive: boolean }
/**
 * Keeps frame time inside its budget. Under load it gives up, in order: resolution, detail level, then the 60 fps target
 * (a steady 30 beats an uneven 45). It climbs back slowly and remembers what failed, so the picture does not pump.
 * Phone browsers expose no temperature. A hot phone slows down, which looks like load here and is answered the same way.
 */
export class QualityGovernor {
  private sum = 0; private n = 0; private span = 0; private good = 0; private holdFor = 2; private ceiling = 1; private ceilT = 0; private sinceUp = 99; private top: number; private hz = 60; private retryT = 0; private retryWait = 75; private trial = 0; mean = 0; log: string[] = [];
  constructor(public s: QualityState, public o: GovernorOptions) { this.top = Math.min(4, s.level + 1); s.cap = evenRates(this.hz, s.cap)[0]; }
  /** The screen's refresh rate. The target moves to a rate it can show evenly. */
  refresh(hz: number, want = this.o.maxCap) { this.hz = hz; this.s.cap = evenRates(hz, Math.min(want, this.o.maxCap))[0]; this.hold(1); }
  /** Drops to 30 or returns to full speed, for battery saver and the frame rate setting. */
  limit(cap: number) { this.s.cap = evenRates(this.hz, cap)[0]; }
  /** Ignore the next seconds: loading, teleports and returning from another app say nothing about the device. */
  hold(sec: number) { this.holdFor = Math.max(this.holdFor, sec); this.sum = this.n = this.span = 0; }
  options(o: Partial<GovernorOptions>) { Object.assign(this.o, o); this.s.cap = Math.min(this.s.cap, evenRates(this.hz, this.o.maxCap)[0]); this.s.scale = clamp(this.s.scale, this.o.minScale, this.o.maxScale); }
  /** Feed the time between displayed frames. Returns true when something in the state changed. */
  frame(ms: number): boolean {
    const dt = Math.min(ms, 1000) / 1000; if (this.holdFor > 0) { this.holdFor -= dt; return false; } if (ms > 400) return false; this.sum += ms; this.n++; this.span += dt; this.sinceUp += dt; this.ceilT = Math.max(0, this.ceilT - dt); this.retryT += dt; if (this.trial > 0) this.trial -= dt; if (this.span < 1.5 || this.n < 8) return false;
    const mean = (this.mean = this.sum / this.n), win = this.span, budget = 1000 / this.s.cap; this.sum = this.n = this.span = 0; if (mean > budget * 1.16) { this.good = 0; return this.down(mean, budget); } if (mean < budget * 1.06) { this.good += win; return this.up(); } this.good = 0; return false;
  }
  private note(t: string) { this.log.push(t); if (this.log.length > 30) this.log.shift(); this.hold(1.2); return true; }
  private down(mean: number, budget: number) {
    const s = this.s, o = this.o, next = evenRates(this.hz, s.cap)[1];
    // a trial of the higher rate that failed goes straight back, and waits three times as long before the next
    if (this.trial > 0 && next) { this.trial = 0; this.retryWait *= 3; this.retryT = 0; s.cap = next; return this.note(`back to ${Math.round(next)}`); }
    // more than 62 a second is a luxury: give it up before touching the picture
    if (s.cap > 62 && next) { s.cap = next; return this.note(`cap ${Math.round(next)}`); }
    if (this.sinceUp < 8) { this.ceiling = Math.max(o.minScale, s.scale - 0.06); this.ceilT = 90; }
    if (o.adaptive && s.scale > o.minScale + 0.001) { s.scale = Math.max(o.minScale, +(s.scale - (mean > budget * 1.6 ? 0.2 : 0.1)).toFixed(2)); return this.note(`scale ${s.scale}`); }
    if (o.autoLevel && s.level > 1) { s.level--; this.top = s.level; s.scale = clamp(0.85, o.minScale, o.maxScale); return this.note(`level ${s.level}`); }
    if (next && (o.autoLevel || o.adaptive)) { s.cap = next; this.retryT = 0; if (o.adaptive) s.scale = clamp(0.85, o.minScale, o.maxScale); return this.note(`cap ${Math.round(next)}`); }
    if (o.autoLevel && s.level > 0) { s.level--; this.top = s.level; if (o.adaptive) s.scale = clamp(0.85, o.minScale, o.maxScale); return this.note(`level ${s.level}`); } return false;
  }
  private up() {
    const s = this.s, o = this.o, lim = Math.min(o.maxScale, this.ceilT > 0 ? this.ceiling : 1); if (o.adaptive && this.good >= 6 && s.scale < lim - 0.001) { s.scale = Math.min(lim, +(s.scale + 0.08).toFixed(2)); this.good = 0; this.sinceUp = 0; return this.note(`scale ${s.scale}`); }
    if (o.autoLevel && this.good >= 40 && s.level < this.top && s.scale >= o.maxScale - 0.001 && s.cap >= Math.min(60, o.maxCap)) { s.level++; this.good = 0; this.sinceUp = 0; return this.note(`level ${s.level}`); } 
    // a slow spell should not leave the game at 30 for good: once the picture is back to full and steady, try the higher rate again
    const full = evenRates(this.hz, o.maxCap); if (s.cap < full[0] - 1 && this.retryT > this.retryWait && this.good >= 20 && s.scale >= lim - 0.001 && (o.autoLevel || o.adaptive)) { let i = full.findIndex(r => r <= s.cap + 1) - 1; if (i < 0) i = 0; s.cap = full[i]; this.trial = 12; this.good = 0; this.retryT = 0; return this.note(`try ${Math.round(s.cap)}`); } return false;
  }
}
