import { clamp } from '../core/math';
/** Any controller with the standard mapping, Bluetooth included. */
export class GamepadControls {
  steer = 0; throttle = 0; brake = 0; hand = 0; nitro = false; connected = false; used = 0; private prev: boolean[] = []; onAction: (a: string) => void = () => 0; name = '';
  poll() { const p = Array.from(navigator.getGamepads?.() || []).find(g => g && g.connected) as Gamepad | undefined; this.connected = !!p; if (!p) return; this.name = p.id; const ax = p.axes[0] || 0, b = p.buttons, v = (i: number) => b[i]?.value || 0; this.steer = Math.abs(ax) < 0.09 ? 0 : clamp((Math.sign(ax) * (Math.abs(ax) - 0.09)) / 0.91, -1, 1); this.steer = Math.sign(this.steer) * Math.abs(this.steer) ** 1.35; this.throttle = v(7); this.brake = v(6); this.hand = v(0); this.nitro = !!b[2]?.pressed; if (Math.abs(this.steer) + this.throttle + this.brake > 0.1) this.used = performance.now();
    const map: Record<number, string> = { 3: 'camera', 5: 'up', 4: 'down', 9: 'pause', 8: 'map', 12: 'nav-up', 13: 'nav-down', 14: 'nav-left', 15: 'nav-right', 1: 'back', 0: 'ok', 11: 'horn', 10: 'reset' }; for (const k in map) { const on = !!b[+k]?.pressed; if (on && !this.prev[+k]) { this.used = performance.now(); this.onAction(map[k]); } this.prev[+k] = on; } }
  rumble(s: number, ms: number) { const p: any = Array.from(navigator.getGamepads?.() || []).find(g => g && g.connected); p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(s, 0, 1), weakMagnitude: clamp(s * 0.6, 0, 1) })?.catch?.(() => 0); }
}
