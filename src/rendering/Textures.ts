import * as THREE from 'three';
import { fbm, hash2, noise, rng } from '../core/math';

type Ctx = CanvasRenderingContext2D;
export const canvas = (w: number, h = w): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };

/** Paints each layer on a canvas and packs them into one texture array. Alpha below 128 marks glass that lights up at night. */
function arrayTexture(size: number, layers: ((g: Ctx, s: number) => void)[], aniso: number, maskWindows = false) {
  const data = new Uint8Array(size * size * 4 * layers.length);
  layers.forEach((draw, i) => {
    const [, g] = canvas(size); g.translate(0, size); g.scale(1, -1); g.save(); draw(g, size); g.restore();
    const d = g.getImageData(0, 0, size, size).data;
    if (maskWindows) for (let k = 0; k < d.length; k += 4) d[k + 3] = d[k + 2] > d[k] * 1.25 && d[k + 2] > 60 && i !== 0 && i < 10 ? 60 : 255;
    data.set(d, i * size * size * 4);
  });
  const t = new THREE.DataArrayTexture(data, size, size, layers.length);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
function speckle(g: Ctx, s: number, n: number, lo: number, hi: number, a: number, seed = 1) { const r = rng(seed); for (let i = 0; i < n; i++) { const v = lo + r() * (hi - lo); g.fillStyle = `rgba(${v},${v},${v},${a})`; const q = 1 + r() * (s / 200); g.fillRect(r() * s, r() * s, q, q); } }
function grime(g: Ctx, s: number, a = 0.12, seed = 3) { const r = rng(seed); for (let i = 0; i < 26; i++) { const x = r() * s, w = s * (0.02 + r() * 0.05); const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, `rgba(60,50,40,${a})`); gr.addColorStop(1, 'rgba(60,50,40,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, s * (0.3 + r() * 0.7)); } }

const WIN = '#5d7f9c', WIN2 = '#48647e';
export function buildingLayers(size: number, aniso: number) {
  const base = (g: Ctx, s: number, c = '#ececec') => { g.fillStyle = c; g.fillRect(0, 0, s, s); };
  const pane = (g: Ctx, x: number, y: number, w: number, h: number) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, WIN); q.addColorStop(1, WIN2); g.fillStyle = q; g.fillRect(x, y, w, h); };
  const sign = (bg: string, fn: (g: Ctx, s: number) => void) => (g: Ctx, s: number) => { base(g, s, bg); g.textAlign = 'center'; g.textBaseline = 'middle'; fn(g, s); };
  const T = (g: Ctx, t: string, x: number, y: number, px: number, c: string, sx = 1, f = 'Teko') => { g.save(); g.translate(x, y); g.scale(sx, 1); g.fillStyle = c; g.font = `600 ${px}px ${f}, "Arial Narrow", sans-serif`; g.fillText(t, 0, 0); g.restore(); };
  return arrayTexture(size, [
    (g, s) => { base(g, s, '#f4f4f4'); speckle(g, s, 900, 190, 255, 0.35); grime(g, s, 0.07); },
    (g, s) => { base(g, s); grime(g, s, 0.14, 5); g.fillStyle = '#c9c7c2'; g.fillRect(0, s * 0.93, s, s * 0.07); pane(g, s * 0.1, s * 0.16, s * 0.3, s * 0.5); g.fillStyle = '#f8f8f8'; g.fillRect(s * 0.24, s * 0.16, s * 0.025, s * 0.5); g.fillStyle = '#3a3f45'; g.fillRect(s * 0.52, s * 0.1, s * 0.4, s * 0.78); pane(g, s * 0.56, s * 0.14, s * 0.32, s * 0.5); g.fillStyle = '#d8d5cc'; g.fillRect(s * 0.47, s * 0.62, s * 0.5, s * 0.06); g.fillStyle = '#8d8f90'; for (let i = 0; i < 9; i++) g.fillRect(s * (0.48 + i * 0.058), s * 0.66, s * 0.014, s * 0.24); g.fillStyle = '#bdb9ae'; g.fillRect(s * 0.46, s * 0.89, s * 0.52, s * 0.05); g.fillStyle = '#c4453a'; g.fillRect(s * 0.6, s * 0.67, s * 0.07, s * 0.15); g.fillStyle = '#e8d9a0'; g.fillRect(s * 0.7, s * 0.67, s * 0.09, s * 0.12); },
    (g, s) => { base(g, s, '#7d8b94'); pane(g, s * 0.04, s * 0.03, s * 0.92, s * 0.8); g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(s * 0.1, s * 0.8); g.lineTo(s * 0.5, s * 0.05); g.lineTo(s * 0.72, s * 0.05); g.lineTo(s * 0.3, s * 0.8); g.fill(); g.fillStyle = '#c5ccd0'; g.fillRect(0, s * 0.86, s, s * 0.05); },
    (g, s) => { base(g, s); grime(g, s, 0.2, 8); g.fillStyle = '#d6cfc0'; g.fillRect(0, 0, s, s * 0.05); g.fillStyle = '#6d5a48'; g.fillRect(s * 0.24, s * 0.2, s * 0.52, s * 0.62); pane(g, s * 0.29, s * 0.25, s * 0.19, s * 0.5); pane(g, s * 0.52, s * 0.25, s * 0.19, s * 0.5); g.fillStyle = '#4d5558'; for (let i = 0; i < 5; i++) g.fillRect(s * 0.27, s * (0.32 + i * 0.09), s * 0.46, s * 0.012); g.fillStyle = '#cfc6b4'; g.fillRect(s * 0.16, s * 0.12, s * 0.68, s * 0.07); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(s * 0.16, s * 0.19, s * 0.68, s * 0.03); },
    (g, s) => { base(g, s, '#d9d4c8'); g.fillStyle = '#4b5a63'; g.fillRect(s * 0.06, s * 0.16, s * 0.4, s * 0.84); g.fillStyle = '#5b6c76'; for (let i = 0; i < 12; i++) g.fillRect(s * 0.06, s * (0.18 + i * 0.07), s * 0.4, s * 0.03); g.fillStyle = '#2b2622'; g.fillRect(s * 0.54, s * 0.16, s * 0.4, s * 0.84); pane(g, s * 0.57, s * 0.2, s * 0.34, s * 0.46); const c = ['#b8412f', '#d9a02c', '#e6e0cf', '#3f7d57', '#9b3a6a']; for (let i = 0; i < 10; i++) { g.fillStyle = c[i % 5]; g.fillRect(s * (0.57 + (i % 5) * 0.07), s * (0.72 + (i > 4 ? 0.13 : 0)), s * 0.055, s * 0.1); } },
    (g, s) => { base(g, s, '#cfcfcf'); for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) { const v = 175 + hash2(i, j) * 75; g.fillStyle = `rgb(${v},${v * 0.97},${v * 0.94})`; g.fillRect((i + (j % 2) * 0.5 - 0.5) * (s / 8), j * (s / 8), s / 8 - 2, s / 8); g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(0, j * (s / 8) + s / 8 - 3, s, 3); } },
    (g, s) => { for (let i = 0; i < s; i++) { const v = 205 + 42 * Math.sin((i / s) * Math.PI * 24); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i, 0, 1, s); } grime(g, s, 0.1, 12); },
    (g, s) => { for (let i = 0; i < s; i++) { const v = 215 + 26 * Math.sin((i / s) * Math.PI * 32); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i, 0, 1, s); } grime(g, s, 0.16, 15); pane(g, s * 0.2, s * 0.14, s * 0.6, s * 0.16); g.fillStyle = '#777'; g.fillRect(s * 0.495, s * 0.14, s * 0.012, s * 0.16); },
    (g, s) => { base(g, s, '#b9b4ab'); const r = rng(9); for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const v = 180 + r() * 62; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(((i + (j % 2) * 0.5) * s) / 5 - s / 10, (j * s) / 7, s / 5 - 3, s / 7 - 3); } speckle(g, s, 700, 120, 240, 0.25); },
    (g, s) => { base(g, s, '#cdbf9d'); const r = rng(4); for (let i = 0; i < 900; i++) { const v = 150 + r() * 95; g.fillStyle = `rgba(${v},${v * 0.92},${v * 0.75},.7)`; g.fillRect(r() * s, r() * s, 1.6, s * (0.05 + r() * 0.12)); } },
    sign('#5a0f3c', (g, s) => { const c = ['#f0b429', '#e8762c', '#13847b']; for (let i = 0; i < 14; i++) { g.fillStyle = c[i % 3]; g.beginPath(); g.moveTo((i * s) / 14, 0); g.lineTo(((i + 1) * s) / 14, 0); g.lineTo(((i + 0.5) * s) / 14, s * 0.16); g.fill(); } T(g, 'MONSOON', s / 2, s * 0.5, s * 0.46, '#ffe9c2', 0.55); T(g, 'OPEN ROADS FESTIVAL', s / 2, s * 0.83, s * 0.2, '#f0b429', 0.58); }),
    sign('#f3e2b8', (g, s) => { g.fillStyle = '#b3261e'; g.fillRect(0, s * 0.74, s, s * 0.26); T(g, 'Baadal Chai', s / 2, s * 0.32, s * 0.36, '#5b2a12', 0.6); T(g, 'garam. adrak. ghat.', s / 2, s * 0.57, s * 0.16, '#5b2a12', 0.7); T(g, 'बादल चाय', s / 2, s * 0.89, s * 0.24, '#fff3d6', 0.7); }),
    sign('#101417', (g, s) => { g.strokeStyle = '#f0b429'; g.lineWidth = s * 0.05; g.beginPath(); g.arc(s * 0.5, s * 1.02, s * 0.44, Math.PI, 0); g.stroke(); T(g, 'MEGH TYRES', s / 2, s * 0.24, s * 0.34, '#fff', 0.62); T(g, 'Hold the wet', s / 2, s * 0.47, s * 0.2, '#f0b429', 0.7); }),
    sign('#0d6b3f', (g, s) => { g.strokeStyle = '#fff'; g.lineWidth = s * 0.02; g.strokeRect(s * 0.02, s * 0.04, s * 0.96, s * 0.92); T(g, 'Suryanagar  ↑', s / 2, s * 0.24, s * 0.28, '#fff', 0.6); T(g, 'सूर्यनगर', s / 2, s * 0.46, s * 0.22, '#fff', 0.6); T(g, 'Velora Coast  ↓', s / 2, s * 0.74, s * 0.28, '#fff', 0.6); }),
    sign('#f0b429', (g, s) => { g.strokeStyle = '#15171a'; g.lineWidth = s * 0.035; g.strokeRect(s * 0.04, s * 0.05, s * 0.92, s * 0.9); T(g, 'घाट आरंभ', s / 2, s * 0.25, s * 0.24, '#15171a', 0.8); T(g, 'GHAT BEGINS', s / 2, s * 0.5, s * 0.25, '#15171a', 0.8); T(g, 'SOUND HORN', s / 2, s * 0.76, s * 0.25, '#b3261e', 0.8); }),
    sign('#eeeeee', () => 0),
  ], aniso, true);
}

/** Road layers: 0 highway, 1 expressway, 2 ghat, 3 city, 4 dirt, 5 plain asphalt, 6 strip. One repeat is 12 m of road. */
export function roadLayers(size: number, aniso: number) {
  const asphalt = (g: Ctx, s: number, v = 74, seed = 1) => { g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect(0, 0, s, s); speckle(g, s, 9000, v - 34, v + 38, 0.5, seed); const r = rng(seed + 50); g.strokeStyle = 'rgba(28,28,30,.55)'; g.lineWidth = Math.max(1, s / 300); for (let i = 0; i < 3; i++) { let x = r() * s, y = 0; g.beginPath(); g.moveTo(x, y); while (y < s) { y += s * 0.05; x += (r() - 0.5) * s * 0.05; g.lineTo(x, y); } g.stroke(); } };
  const tracks = (g: Ctx, s: number, at: number[]) => { for (const u of at) { const w = s * 0.075, q = g.createLinearGradient((u * s) - w, 0, u * s + w, 0); q.addColorStop(0, 'rgba(20,20,22,0)'); q.addColorStop(0.5, 'rgba(20,20,22,.30)'); q.addColorStop(1, 'rgba(20,20,22,0)'); g.fillStyle = q; g.fillRect(u * s - w, 0, w * 2, s); } };
  const line = (g: Ctx, s: number, u: number, w: number, c: string, a = 0, b = 1) => { g.fillStyle = c; g.fillRect((u - w / 2) * s, a * s, w * s, (b - a) * s); };
  const W = 'rgba(236,234,226,.92)', Y = 'rgba(238,178,40,.92)';
  return arrayTexture(size, [
    (g, s) => { asphalt(g, s, 78, 1); tracks(g, s, [0.18, 0.34, 0.66, 0.82]); line(g, s, 0.5, 0.013, W, 0.1, 0.45); line(g, s, 0.5, 0.013, W, 0.6, 0.95); line(g, s, 0.045, 0.013, W); line(g, s, 0.955, 0.013, W); },
    (g, s) => { asphalt(g, s, 70, 2); tracks(g, s, [0.1, 0.2, 0.33, 0.43, 0.57, 0.67, 0.8, 0.9]); line(g, s, 0.488, 0.009, Y); line(g, s, 0.512, 0.009, Y); for (const u of [0.265, 0.735]) line(g, s, u, 0.009, W, 0.2, 0.55); line(g, s, 0.03, 0.01, W); line(g, s, 0.97, 0.01, W); },
    (g, s) => { asphalt(g, s, 86, 3); tracks(g, s, [0.2, 0.38, 0.62, 0.8]); line(g, s, 0.5, 0.015, Y); line(g, s, 0.05, 0.014, W); line(g, s, 0.95, 0.014, W); const r = rng(3); g.fillStyle = 'rgba(50,50,52,.5)'; for (let i = 0; i < 4; i++) g.fillRect(r() * s, r() * s, s * 0.12, s * 0.08); },
    (g, s) => { asphalt(g, s, 82, 4); tracks(g, s, [0.18, 0.32, 0.68, 0.82]); line(g, s, 0.5, 0.012, W, 0.05, 0.3); line(g, s, 0.5, 0.012, W, 0.55, 0.8); line(g, s, 0.04, 0.011, Y); line(g, s, 0.96, 0.011, Y); },
    (g, s) => { const im = g.getImageData(0, 0, s, s), d = im.data; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const u = x / s, rut = Math.exp(-((Math.abs(u - 0.5) - 0.2) ** 2) / 0.006), n = fbm(x / 22, y / 22, 3) * 16 + hash2(x, y) * 16, e = Math.min(1, Math.min(u, 1 - u) * 9), k = (y * s + x) * 4; d[k] = 142 + n - rut * 26; d[k + 1] = 96 + n * 0.85 - rut * 20; d[k + 2] = 62 + n * 0.6 - rut * 15; const sc = 256 / s, tuft = Math.max(0, Math.min(1, (0.115 - Math.abs(u - 0.5)) * 14)) * Math.max(0, Math.min(1, 0.45 + fbm((x * sc) / 7, (y * sc) / 11, 3) * 2.2)) * (0.6 + 0.4 * hash2(x, y >> 2)); d[k] += (92 + n - d[k]) * tuft; d[k + 1] += (100 + n - d[k + 1]) * tuft; d[k + 2] += (46 + n * 0.5 - d[k + 2]) * tuft; d[k + 3] = 255 * e; } g.putImageData(im, 0, 0); },
    (g, s) => asphalt(g, s, 78, 6),
    (g, s) => { asphalt(g, s, 62, 7); tracks(g, s, [0.2, 0.33, 0.67, 0.8]); tracks(g, s, [0.2, 0.33, 0.67, 0.8]); line(g, s, 0.5, 0.012, Y); line(g, s, 0.03, 0.01, W); line(g, s, 0.97, 0.01, W); },
  ], aniso);
}

/** Tiling noise: r large, g medium, b fine, a speckle. */
export function noiseTexture(size = 256) {
  const d = new Uint8Array(size * size * 4), T = (x: number, y: number, f: number, o: number) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { const p = f << i, X = (x / size) * p, Y = (y / size) * p, xi = Math.floor(X), yi = Math.floor(Y), u = X - xi, v = Y - yi, q = (t: number) => t * t * (3 - 2 * t), h = (a2: number, b: number) => hash2(((a2 % p) + p) % p + i * 71 + f * 13, ((b % p) + p) % p + f * 7); s += a * ((h(xi, yi) * (1 - q(u)) + h(xi + 1, yi) * q(u)) * (1 - q(v)) + (h(xi, yi + 1) * (1 - q(u)) + h(xi + 1, yi + 1) * q(u)) * q(v)); n += a; a *= 0.55; } return s / n; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const k = (y * size + x) * 4; d[k] = T(x, y, 4, 5) * 255; d[k + 1] = T(x, y, 11, 4) * 255; d[k + 2] = T(x, y, 37, 2) * 255; d[k + 3] = hash2(x, y) * 255; }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/** Leaf atlas: left half solid canopy, right half a leaf cluster with transparent gaps. */
export function leafTexture() {
  const [c, g] = canvas(1024, 512), r = rng(21); g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, 512, 512);
  const leaf = (x: number, y: number, q: number, a: number, v: number) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-q, 0); g.quadraticCurveTo(0, -q * 0.62, q, 0); g.quadraticCurveTo(0, q * 0.62, -q, 0); g.fill(); g.restore(); };
  // canopy: leaves gathered into tufts, lit from above, with dark gaps between the tufts
  g.save(); g.beginPath(); g.rect(0, 0, 508, 512); g.clip(); for (let i = 0; i < 1500; i++) leaf(r() * 512, r() * 512, 5 + r() * 5, r() * 6.3, 45 + r() * 50); for (let k = 0; k < 120; k++) { const x = r() * 512, y = r() * 512, R = 22 + r() * 24; for (let i = 0; i < 34; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * R, dy = Math.sin(a) * d; leaf(x + Math.cos(a) * d, y + dy, 5 + r() * 6, a + r() - 0.5, 118 - (dy / R) * 62 + r() * 62); } } g.restore();
  // spray: twigs with leaves on both sides, so silhouettes read as foliage
  for (let k = 0; k < 15; k++) { const a = (k / 15) * 6.283 + r() * 0.4, L = 130 + r() * 90; for (let i = 0; i < 26; i++) { const t = 0.08 + (i / 26) * 0.92, bend = Math.sin(t * 2 + k) * 14, x = 768 + Math.cos(a) * L * t - Math.sin(a) * bend, y = 256 + Math.sin(a) * L * t + Math.cos(a) * bend, w = (i % 2 ? 1 : -1) * (0.7 + r() * 0.4), q = 15 - t * 5 + r() * 4; leaf(x + Math.cos(a + w) * q, y + Math.sin(a + w) * q, q, a + w, 105 + r() * 110 - Math.sin(a) * 25); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function grassTexture() {
  const [c, g] = canvas(128, 128), r = rng(5); for (let i = 0; i < 46; i++) { const x = 10 + r() * 108, l = 45 + r() * 75, b = (r() - 0.5) * 46, v = 120 + r() * 120; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2 + r() * 2.4; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 128 - l * 0.6, x + b, 128 - l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Billowing smoke: soft edge, uneven body. */
export function puffTexture() { const n = 128, [c, g] = canvas(n), im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x / n) * 2 - 1, v = (y / n) * 2 - 1, d = Math.hypot(u, v), w = 0.5 + 0.5 * fbm(x / 26, y / 26, 4), e = Math.max(0, 1 - d - (1 - w) * 0.42), k = (y * n + x) * 4, s = 200 + 55 * fbm(x / 14 + 9, y / 14, 3); im.data[k] = im.data[k + 1] = im.data[k + 2] = s; im.data[k + 3] = 255 * Math.min(1, e * 1.9) * (0.55 + 0.45 * w); } g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); }
/** Lamp flare: tight core, wide halo and a faint horizontal streak. */
export function glowTexture() { const n = 128, [c, g] = canvas(n), im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x / (n - 1)) * 2 - 1, v = (y / (n - 1)) * 2 - 1, d = Math.hypot(u, v), f = Math.max(0, 1 - d), a = 0.75 * Math.exp(-d * d * 60) + 0.3 * f * f * f + 0.22 * Math.exp(-v * v * 900) * f * f, k = (y * n + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = 255 * Math.min(1, a); } g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); }
