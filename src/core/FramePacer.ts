/**
 * Decides which screen refreshes get a new picture. A frame can only appear on a refresh, so the achievable rates are the
 * refresh rate divided by whole numbers. Asking a 90 Hz screen for 60 gives an uneven mix that averages 45; this picks a rate
 * the screen can show evenly and tells the quality governor what it really is.
 */
export class FramePacer {
  /** Measured refresh rate of the screen. */
  hz = 60; private last = 0; private shown = 0; private d = new Float32Array(48); private n = 0; private sorted = new Float32Array(48); onChange: (hz: number) => void = () => 0;
  private static KNOWN = [50, 60, 72, 75, 90, 100, 120, 144, 165];
  /** Call on every animation frame. Returns the milliseconds since the last shown frame when a new one is due, or 0. */
  tick(t: number, rate: number): number {
    const raw = t - this.last; this.last = t; if (raw > 3 && raw < 60) { this.d[this.n++] = raw; if (this.n === this.d.length) this.measure(); }
    const period = 1000 / this.hz, step = Math.max(1, Math.round(this.hz / rate)) * period, ms = t - this.shown; if (ms < step - period * 0.45) return 0; this.shown = t; return ms;
  }
  reset(t: number) { this.last = this.shown = t; this.n = 0; }
  private measure() {
    const s = this.sorted; s.set(this.d); s.sort(); this.n = 0; const mid = s[24], lo = s[10]; let near = 0; for (const v of s) if (Math.abs(v - mid) < mid * 0.07) near++;
    // A faster cadence than believed is proof. A slower one only counts when it is steady, a rate screens really have, and not simply missed refreshes.
    const p = 1000 / this.hz, ratio = mid / p, multiple = Math.abs(ratio - Math.round(ratio)) < 0.08; if (lo < p * 0.94 && Math.abs(s[16] - lo) < lo * 0.08) this.accept(1000 / lo); else if (near >= 42 && mid > p * 1.06 && !multiple && FramePacer.KNOWN.some(k => Math.abs(k * mid - 1000) < 15)) this.accept(1000 / mid);
  }
  private accept(hz: number) { let b = Math.round(hz); for (const k of FramePacer.KNOWN) if (Math.abs(k - hz) < k * 0.03) b = k; if (b === this.hz || b < 40 || b > 260) return; this.hz = b; this.onChange(b); }
}
/** Even frame rates a screen can show, fastest first, never below about 30. The first is the slowest that still meets the cap. */
export function evenRates(hz: number, cap: number): number[] { const all: number[] = []; for (let n = 1; hz / n >= 28.5; n++) all.push(hz / n); let i = 0; while (i + 1 < all.length && all[i + 1] >= cap * 0.97) i++; return all.slice(i); }
