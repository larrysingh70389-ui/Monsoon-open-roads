import { clamp, damp, lerp } from '../core/math';
import { U } from '../rendering/Materials';

export type WeatherId = 'clear' | 'cloudy' | 'drizzle' | 'downpour' | 'storm' | 'fog' | 'mist';
export const WEATHER: Record<WeatherId, { name: string; cloud: number; rain: number; fog: number; wind: number; thunder: boolean }> = {
  clear: { name: 'Clear skies', cloud: 0.12, rain: 0, fog: 1, wind: 0.25, thunder: false },
  cloudy: { name: 'Cloudy', cloud: 0.68, rain: 0, fog: 1.2, wind: 0.4, thunder: false },
  drizzle: { name: 'Light rain', cloud: 0.8, rain: 0.38, fog: 1.7, wind: 0.45, thunder: false },
  downpour: { name: 'Heavy rain', cloud: 0.95, rain: 1, fog: 2.7, wind: 0.8, thunder: false },
  storm: { name: 'Thunderstorm', cloud: 1, rain: 1, fog: 2.5, wind: 1, thunder: true },
  fog: { name: 'Fog', cloud: 0.6, rain: 0, fog: 6.5, wind: 0.1, thunder: false },
  mist: { name: 'Morning mist', cloud: 0.3, rain: 0, fog: 3.2, wind: 0.12, thunder: false },
};
/** Blends between weather states; the road stays wet for a while after rain stops. */
export class WeatherManager {
  id: WeatherId = 'clear'; cloud = 0.12; rain = 0; fog = 1; wind = 0.25; wet = 0; flash = 0; auto = true; private timer = 150; private bolt = 6; onThunder: (near: number) => void = () => 0;
  set(id: WeatherId, now = false) { this.id = id; this.timer = 130 + Math.random() * 130; if (now) { const t = WEATHER[id]; this.cloud = t.cloud; this.rain = t.rain; this.fog = t.fog; this.wind = t.wind; this.wet = t.rain > 0 ? clamp(0.5 + t.rain * 0.5, 0, 1) : 0; } }
  update(dt: number, hour: number) {
    const t = WEATHER[this.id], k = damp(0.22, dt); this.cloud = lerp(this.cloud, t.cloud, k); this.rain = lerp(this.rain, t.rain, k); this.fog = lerp(this.fog, t.fog, k); this.wind = lerp(this.wind, t.wind, k);
    this.wet = clamp(this.wet + dt * (this.rain > 0.06 ? 0.045 * (0.4 + this.rain) : -0.011), 0, this.rain > 0.06 ? 0.45 + 0.55 * this.rain : 1);
    this.flash = Math.max(0, this.flash - dt * 4.5); if (t.thunder && (this.bolt -= dt) < 0) { this.bolt = 5 + Math.random() * 10; this.flash = 1; this.onThunder(Math.random()); }
    if (this.auto && (this.timer -= dt) < 0) { const next: Record<WeatherId, WeatherId[]> = { clear: ['cloudy', 'cloudy', 'drizzle'], cloudy: ['clear', 'drizzle', 'downpour'], drizzle: ['downpour', 'cloudy', 'clear'], downpour: ['storm', 'drizzle', 'cloudy'], storm: ['drizzle', 'downpour'], fog: ['clear', 'cloudy'], mist: ['clear', 'cloudy'] }; const l = next[this.id]; let n = l[Math.floor(Math.random() * l.length)]; if (hour > 4.5 && hour < 7.5 && n === 'clear') n = 'mist'; this.set(n); }
    U.uRain.value = this.rain; U.uWet.value = this.wet; U.uWind.value = this.wind;
  }
}
