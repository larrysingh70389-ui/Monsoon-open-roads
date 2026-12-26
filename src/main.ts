import { Game } from './core/Game';
import { Stage } from './ui/Stage';

const w = window as any, bar = document.getElementById('bootbar')!, msg = document.getElementById('bootmsg')!;
async function boot() {
  const stage = document.getElementById('stage')!, canvas = document.getElementById('view') as HTMLCanvasElement; Stage.init(stage);
  const probe = document.createElement('canvas'); let gl: any = null; try { gl = probe.getContext('webgl2'); } catch { /* handled below */ }
  if (!gl) { w.fatal('This browser cannot draw the game', 'Monsoon: Open Roads needs WebGL 2. Update Chrome, and check that hardware acceleration is on in Chrome settings under System.'); return; }
  let gpu = ''; try { const x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* hidden */ }
  if (gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS) < 16 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) { w.fatal('This graphics chip is too limited', 'The game needs WebGL 2 with 2048 pixel textures. A newer phone or browser is required.'); return; }
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  const game = new Game(canvas, document.getElementById('ui')!, gpu); w.__monsoon = game;
  await game.init(async (f, t) => { bar.style.transform = `scaleX(${f})`; msg.textContent = t; await new Promise(r => setTimeout(r, 0)); });
  game.start(); w.__started = true; const b = document.getElementById('boot')!; b.classList.add('gone'); setTimeout(() => b.remove(), 700);
}
boot().catch(e => { console.error(e); w.fatal('The game could not start', String(e?.message || e) + '. Reload to try again.'); });
