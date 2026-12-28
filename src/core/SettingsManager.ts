export type SteerMode = 'buttons' | 'wheel' | 'tilt';
export interface Settings {
  quality: number; adaptive: boolean; fps: number; saver: boolean; tuned: number; tunedCap: number; bloom: boolean; ao: boolean; /** Motion blur: 0 off, 1 subtle, 2 full. */ blur: number; shake: boolean; fov: number; diag: boolean;
  steer: SteerMode; sens: number; size: number; opacity: number; lefty: boolean; haptics: boolean; autoGas: boolean; layout: Record<string, [number, number]>; tiltZero: number;
  master: number; engine: number; fx: number; amb: number; music: number; mute: boolean;
  abs: boolean; tc: number; esc: number; steerHelp: number; manual: boolean; nitro: boolean; line: boolean;
  difficulty: number; traffic: number; mph: boolean; daySpeed: number; weather: string;
}
export const QUALITY = ['Very low', 'Low', 'Medium', 'High', 'Ultra'];
/** Quality choices below zero: -1 is automatic, -2 is the Performance preset (lowest detail plus fewer cars, particles and pixels). */
export const PERFORMANCE = -2;
/** The detail level a choice fixes, or -1 when it is automatic. */
export const fixedLevel = (q: number) => (q === PERFORMANCE ? 0 : q);
export const DEFAULTS: Settings = {
  quality: -1, adaptive: true, fps: 60, saver: false, tuned: -1, tunedCap: 60, bloom: false, ao: false, blur: 0, shake: true, fov: 0, diag: false,
  steer: 'buttons', sens: 1, size: 1, opacity: 0.75, lefty: false, haptics: true, autoGas: false, layout: {}, tiltZero: 0,
  master: 0.8, engine: 0.75, fx: 0.8, amb: 0.8, music: 0.35, mute: false,
  abs: true, tc: 0.7, esc: 0.55, steerHelp: 0.6, manual: false, nitro: false, line: true,
  difficulty: 1, traffic: 1, mph: false, daySpeed: 1, weather: 'auto',
};
/** Merges stored values over the defaults, dropping anything unknown or of the wrong type. */
export function sanitizeSettings(raw: any): Settings {
  const o: any = { ...DEFAULTS, layout: {} }; if (raw && typeof raw === 'object') for (const k of Object.keys(DEFAULTS)) if (typeof raw[k] === typeof (DEFAULTS as any)[k] && raw[k] !== null) o[k] = raw[k];
  const num = (k: string, a: number, b: number) => { o[k] = Number.isFinite(o[k]) ? Math.min(b, Math.max(a, o[k])) : (DEFAULTS as any)[k]; };
  num('quality', -2, 4); num('tuned', -1, 4); num('tunedCap', 30, 60); o.quality = Math.round(o.quality); o.tuned = Math.round(o.tuned); num('sens', 0.4, 2); num('size', 0.7, 1.5); num('opacity', 0.25, 1); num('fps', 30, 120); for (const k of ['master', 'engine', 'fx', 'amb', 'music', 'tc', 'esc', 'steerHelp']) num(k, 0, 1); num('difficulty', 0, 3); num('traffic', 0, 2); num('daySpeed', 0, 8); num('fov', -10, 15); if (!['buttons', 'wheel', 'tilt'].includes(o.steer)) o.steer = 'buttons'; return o;
}
/** First-run guess from what the browser reveals about the device. */
export function guessQuality(renderer: string, mobile: boolean): number {
  const cores = navigator.hardwareConcurrency || 4, mem = (navigator as any).deviceMemory || 4;
  if (/swiftshader|llvmpipe|software/i.test(renderer)) return 0;
  if (!mobile) return /intel/i.test(renderer) ? 2 : 3;
  const ad = /Adreno[^0-9]*(\d)(\d\d)/i.exec(renderer), mali = /Mali-G(\d+)/i.exec(renderer);
  if (ad) return +ad[1] >= 8 ? 3 : +ad[1] === 7 ? (+ad[2] >= 30 ? 3 : 2) : +ad[1] === 6 && +ad[2] >= 40 ? 2 : 1; if (mali) { const m = +mali[1]; return m >= 700 ? 3 : m >= 76 && m < 100 || m >= 600 ? 2 : 1; }
  return cores >= 8 && mem >= 6 ? 2 : 1;
}
