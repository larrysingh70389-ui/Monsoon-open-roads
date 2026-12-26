import * as THREE from 'three';
import { clamp, lerp, smooth } from '../core/math';
import { U } from '../rendering/Materials';
import type { WeatherManager } from './WeatherManager';

const col = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
// linear-light palettes by sun height
const KEY = [
  { e: -0.32, sky: col(0.006, 0.012, 0.035), hor: col(0.018, 0.03, 0.06), sun: col(0.22, 0.3, 0.5), amb: 0.62 },
  { e: -0.08, sky: col(0.03, 0.05, 0.14), hor: col(0.24, 0.13, 0.13), sun: col(0.35, 0.3, 0.42), amb: 0.62 },
  { e: 0.03, sky: col(0.1, 0.19, 0.38), hor: col(0.95, 0.4, 0.14), sun: col(2.1, 0.85, 0.32), amb: 0.8 },
  { e: 0.22, sky: col(0.12, 0.3, 0.62), hor: col(0.78, 0.63, 0.45), sun: col(3, 2.1, 1.3), amb: 1 },
  { e: 0.6, sky: col(0.1, 0.29, 0.66), hor: col(0.5, 0.68, 0.84), sun: col(3.2, 2.9, 2.45), amb: 1.15 },
];
/** Sun, sky colours and night factor for a continuous clock. */
export class TimeManager {
  hour = 7.4; speed = 1; sunDir = new THREE.Vector3(); sky = col(0, 0, 0); hor = col(0, 0, 0); sun = col(1, 1, 1); amb = 1; night = 0; elev = 0;
  /** One day lasts 24 minutes at normal speed. */
  update(dt: number, w: WeatherManager) {
    this.hour = (this.hour + (dt * this.speed) / 60) % 24; const a = ((this.hour - 6) / 12) * Math.PI; this.elev = Math.sin(a) * 0.93;
    this.night = 1 - smooth(-0.12, 0.13, this.elev);
    const E = this.elev; let i = 0; while (i < KEY.length - 2 && E > KEY[i + 1].e) i++; const p = KEY[i], q = KEY[i + 1], t = clamp((E - p.e) / (q.e - p.e), 0, 1);
    this.sky.copy(p.sky).lerp(q.sky, t); this.hor.copy(p.hor).lerp(q.hor, t); this.sun.copy(p.sun).lerp(q.sun, t); this.amb = lerp(p.amb, q.amb, t);
    // by night the light comes from the moon
    const moon = E < -0.06, y = Math.max(moon ? 0.75 : E, 0.07); this.sunDir.set(-Math.cos(a) * (moon ? -0.5 : 0.95), y, 0.36).normalize();
    const c = w.cloud, lum = this.hor.r * 0.3 + this.hor.g * 0.55 + this.hor.b * 0.15, grey = col(lum * 0.78, lum * 0.84, lum * 0.9);
    this.sky.lerp(grey.clone().multiplyScalar(0.62), c * 0.88); this.hor.lerp(grey, c * 0.8); this.sun.multiplyScalar(1 - c * 0.86); this.amb *= 1 + c * 0.12;
    if (w.flash > 0) { this.hor.lerp(col(0.8, 0.85, 1), w.flash * 0.5); this.sky.lerp(col(0.7, 0.75, 1), w.flash * 0.5); this.amb += w.flash * 3; }
    U.uNight.value = clamp(this.night + c * 0.12 * (this.elev < 0.3 ? 1 : 0), 0, 1); U.uSky.value.copy(this.sky); U.uHor.value.copy(this.hor); U.uSunDir.value.copy(this.sunDir); U.uSunCol.value.copy(this.sun).multiplyScalar(moon ? 0.2 : 0.4);
  }
  get label() { const h = this.hour; return h < 5 || h >= 19.4 ? 'Night' : h < 7 ? 'Sunrise' : h < 12 ? 'Morning' : h < 16.6 ? 'Afternoon' : 'Sunset'; }
  get clock() { const h = Math.floor(this.hour), m = Math.floor((this.hour % 1) * 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
}
