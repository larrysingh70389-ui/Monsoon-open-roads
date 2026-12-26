import { clamp } from './math';

export interface QualityState { level: number; scale: number; cap: number }
export interface GovernorOptions { maxCap: number; minScale: number; maxScale: number; autoLevel: boolean; adaptive: boolean }
/**
 * Keeps frame time inside its budget. Under load it gives up, in order: resolution, detail level, then the 60 fps target
 * (a steady 30 beats an uneven 45). It climbs back slowly and remembers what failed, so the picture does not pump.
 * Phone browsers expose no temperature. A hot phone slows down, which looks like load here and is answered the same way.
 */
export class QualityGovernor {
  private sum = 0; private n = 0; private span = 0; private good = 0; private holdFor = 2; private ceiling = 1; private ceilT = 0; private sinceUp = 99; private top: number; mean = 0; log: string[] = [];
  constructor(public s: QualityState, public o: GovernorOptions) { this.top = Math.min(4, s.level + 1); }
  /** Ignore the next seconds: loading, teleports and returning from another app say nothing about the device. */
  hold(sec: number) { this.holdFor = Math.max(this.holdFor, sec); this.sum = this.n = this.span = 0; }
  options(o: Partial<GovernorOptions>) { Object.assign(this.o, o); this.s.cap = Math.min(this.s.cap, this.o.maxCap); this.s.scale = clamp(this.s.scale, this.o.minScale, this.o.maxScale); }
  /** Feed the time between displayed frames. Returns true when something in the state changed. */
  frame(ms: number): boolean {
    const dt = Math.min(ms, 1000) / 1000; if (this.holdFor > 0) { this.holdFor -= dt; return false; } if (ms > 400) return false; this.sum += ms; this.n++; this.span += dt; this.sinceUp += dt; this.ceilT = Math.max(0, this.ceilT - dt); if (this.span < 1.5 || this.n < 8) return false;
    const mean = (this.mean = this.sum / this.n), win = this.span, budget = 1000 / this.s.cap; this.sum = this.n = this.span = 0; if (mean > budget * 1.16) { this.good = 0; return this.down(mean, budget); } if (mean < budget * 1.06) { this.good += win; return this.up(); } this.good = 0; return false;
  }
  private note(t: string) { this.log.push(t); if (this.log.length > 30) this.log.shift(); this.hold(1.2); return true; }
  private down(mean: number, budget: number) {
    const s = this.s, o = this.o; if (this.sinceUp < 8) { this.ceiling = Math.max(o.minScale, s.scale - 0.06); this.ceilT = 90; }
    if (o.adaptive && s.scale > o.minScale + 0.001) { s.scale = Math.max(o.minScale, +(s.scale - (mean > budget * 1.6 ? 0.2 : 0.1)).toFixed(2)); return this.note(`scale ${s.scale}`); }
    if (o.autoLevel && s.level > 1) { s.level--; this.top = s.level; s.scale = clamp(0.85, o.minScale, o.maxScale); return this.note(`level ${s.level}`); }
    if (s.cap > 60) { s.cap = 60; return this.note('cap 60'); } if (s.cap > 30 && (o.autoLevel || o.adaptive)) { s.cap = 30; if (o.adaptive) s.scale = clamp(0.85, o.minScale, o.maxScale); return this.note('cap 30'); }
    if (o.autoLevel && s.level > 0) { s.level--; this.top = s.level; if (o.adaptive) s.scale = clamp(0.85, o.minScale, o.maxScale); return this.note(`level ${s.level}`); } return false;
  }
  private up() {
    const s = this.s, o = this.o, lim = Math.min(o.maxScale, this.ceilT > 0 ? this.ceiling : 1); if (o.adaptive && this.good >= 6 && s.scale < lim - 0.001) { s.scale = Math.min(lim, +(s.scale + 0.06).toFixed(2)); this.good = 0; this.sinceUp = 0; return this.note(`scale ${s.scale}`); }
    if (o.autoLevel && this.good >= 40 && s.level < this.top && s.scale >= o.maxScale - 0.001 && s.cap >= Math.min(60, o.maxCap)) { s.level++; this.good = 0; this.sinceUp = 0; return this.note(`level ${s.level}`); } return false;
  }
}
