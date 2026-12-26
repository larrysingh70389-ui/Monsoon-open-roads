import { clamp } from '../core/math';
import type { Settings } from '../core/SettingsManager';
import type { Controls } from '../physics/VehiclePhysics';
import { steerCurve } from '../physics/Steering';
import { GamepadControls } from './GamepadControls';
import { GyroscopeControls } from './GyroscopeControls';
import { TouchControls } from './TouchControls';

/** Merges touch, tilt, gamepad and keyboard into one set of pedals and a wheel. */
export class InputManager {
  out: Controls = { throttle: 0, brake: 0, steer: 0, hand: 0 }; nitro = false; keys = new Set<string>(); pad = new GamepadControls(); tilt = new GyroscopeControls(); touch: TouchControls; usesTouch: boolean; onAction: (a: string) => void = () => 0; private steer = 0; lookBack = false;
  constructor(hud: HTMLElement) {
    this.touch = new TouchControls(hud); this.usesTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0; const act = (a: string) => this.onAction(a); this.touch.onAction = act; this.pad.onAction = act;
    const map: Record<string, string> = { KeyC: 'camera', KeyR: 'reset', KeyM: 'map', Escape: 'pause', KeyP: 'pause', KeyE: 'up', KeyQ: 'down', KeyH: 'horn', Enter: 'ok', F3: 'diag' };
    addEventListener('keydown', e => { if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return; if (!e.repeat && map[e.code]) act(map[e.code]); if (/^Arrow|Space|F3/.test(e.code)) e.preventDefault(); this.keys.add(e.code); }); addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => document.hidden && this.clear()); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.usesTouch = true; }, true);
  }
  clear() { this.keys.clear(); this.touch.release(); this.steer = 0; }
  update(dt: number, s: Settings): Controls {
    this.pad.poll(); this.touch.update(dt); const k = (...c: string[]) => (c.some(q => this.keys.has(q)) ? 1 : 0), key = k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'), t = this.touch, p = this.pad, live = p.connected && performance.now() - p.used < 4000;
    let want = key, digital = true; if (live && Math.abs(p.steer) > 0.02) { want = p.steer; digital = false; } else if (!key) { if (s.steer === 'tilt' && this.tilt.active) { want = steerCurve(this.tilt.read(s.sens)); digital = false; } else if (s.steer === 'wheel') { want = steerCurve(clamp(t.steer * s.sens, -1, 1)); digital = false; } else want = t.steer; }
    // buttons and keys go straight through: the car itself turns its wheels at a set rate, so nothing here adds a second delay
    this.steer = want; const o = this.out; o.steer = clamp(this.steer, -1, 1); o.quick = digital ? s.sens : 1.6; o.brake = Math.max(k('ArrowDown', 'KeyS'), t.brake, live ? p.brake : 0); o.throttle = Math.max(k('ArrowUp', 'KeyW'), t.throttle, live ? p.throttle : 0, s.autoGas && !o.brake && this.usesTouch ? 1 : 0); o.hand = Math.max(k('Space'), t.hand, live ? p.hand : 0); this.nitro = !!k('ShiftLeft', 'ShiftRight') || t.nitro || (live && p.nitro); this.lookBack = !!k('KeyB'); return o;
  }
}
