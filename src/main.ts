import { Game } from './core/Game';
import { Stage } from './ui/Stage';

const w = window as any, bar = document.getElementById('bootbar')!, msg = document.getElementById('bootmsg')!;
async function boot() {
  const stage = document.getElementById('stage')!, canvas = document.getElementById('view') as HTMLCanvasElement; Stage.init(stage);
  const probe = document.createElement('canvas'); let gl: any = null; try { gl = probe.getContext('webgl2'); } catch { /* handled below */ }
  if (!gl) { w.fatal('This browser cannot draw the game', 'Monsoon: Open Roads needs WebGL 2. Update Chrome, and check that hardware acceleration is on in Chrome settings under System.'); return; }
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  const game = new Game(canvas, document.getElementById('ui')!); w.__monsoon = game;
  await game.init(async (f, t) => { bar.style.transform = `scaleX(${f})`; msg.textContent = t; await new Promise(r => setTimeout(r, 0)); });
  game.start(); w.__started = true; const b = document.getElementById('boot')!; b.classList.add('gone'); setTimeout(() => b.remove(), 700);
}
boot().catch(e => { console.error(e); w.fatal('The game could not start', String(e?.message || e) + '. Reload to try again.'); });
