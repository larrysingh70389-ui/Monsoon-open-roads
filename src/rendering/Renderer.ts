import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { TimeManager } from '../environment/TimeManager';
import type { WeatherManager } from '../environment/WeatherManager';
import { U } from './Materials';

/** One row per preset, Very low to Ultra. */
export const PRESET = [
  { ratio: 0.6, radius: 3, shadow: 0, trees: 1, density: 0.55, grass: false, env: 0, rain: 700, traffic: 8, hq: false, aniso: 1 },
  { ratio: 0.8, radius: 4, shadow: 0, trees: 2, density: 0.8, grass: false, env: 64, rain: 1100, traffic: 12, hq: false, aniso: 2 },
  { ratio: 1, radius: 5, shadow: 1024, trees: 3, density: 1, grass: true, env: 64, rain: 1600, traffic: 16, hq: false, aniso: 4 },
  { ratio: 1.35, radius: 6, shadow: 2048, trees: 4, density: 1, grass: true, env: 128, rain: 2400, traffic: 22, hq: true, aniso: 8 },
  { ratio: 2, radius: 8, shadow: 2048, trees: 5, density: 1, grass: true, env: 256, rain: 3200, traffic: 28, hq: true, aniso: 16 },
];
const SKYF = `uniform vec3 uSky,uHor,uSunDir,uSunCol; uniform float uTime,uNight,uCloud,uFlash; uniform sampler2D uNoise; varying vec3 vD;
void main(){ vec3 d=normalize(vD); float y=d.y; vec3 c=mix(uHor,uSky,pow(clamp(y*1.25,0.,1.),.52)); float sd=max(dot(d,uSunDir),0.);
 c+=uSunCol*(pow(sd,9.)*.16+pow(sd,90.)*.35)*(1.-uCloud*.85); c+=uSunCol*smoothstep(.99955,.9998,sd)*(uNight>.6?5.:26.)*(1.-uCloud);
 if(y>.005){ if(uNight>.3){ vec2 g=vec2(atan(d.x,d.z)*70.,y*90.); vec2 i=floor(g); float h=fract(sin(dot(i,vec2(12.9,78.2)))*43758.5); float s=smoothstep(.32,.0,length(fract(g)-.5))*step(.955,h); c+=s*(h-.95)*14.*(uNight-.3)*(1.-uCloud)*smoothstep(.02,.25,y); }
  vec2 p=d.xz/(y+.13); float n=texture2D(uNoise,p*.045+uTime*.0009).r*.62+texture2D(uNoise,p*.13+uTime*.0016).g*.3+texture2D(uNoise,p*.41).b*.12; float cv=mix(.68,.32,uCloud); float a=smoothstep(cv,cv+.2,n)*smoothstep(.0,.16,y); float lit=smoothstep(cv+.32,cv,n)*.6+.4; vec3 cc=mix(uHor*.72+uSunCol*(1.6*lit)*(1.-uCloud*.8),uHor*(.5+.6*lit),uCloud*.8)+uSunCol*pow(sd,5.)*.6*lit*(1.-uCloud); cc+=uFlash*vec3(.6,.7,1.)*n; c=mix(c,cc,a*.88); }
 else c=mix(uHor,uHor*.42,smoothstep(0.,-.25,y)); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export class Renderer {
  gl: any; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(62, 2, 0.25, 9000); sun = new THREE.DirectionalLight(0xffffff, 3); hemi = new THREE.HemisphereLight(0xffffff, 0x445533, 1); fog = new THREE.FogExp2(0x99aabb, 0.0006);
  level = 1; scale = 1; w = 1; h = 1; skyU: any; fogU: any; lost = false; private sky: any; private envScene = new THREE.Scene(); private pmrem: any = null; private envRT: any = null; private envT = 0; private envKey = new THREE.Vector3(9, 9, 9); private composer: any = null; private bloom: any; private target = new THREE.Vector3(); private ft = 16; private adT = 0; private grey = new THREE.Color(); gpu = '';
  constructor(canvas: HTMLCanvasElement, antialias: boolean) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias, powerPreference: 'high-performance', stencil: false }); this.gl.toneMapping = THREE.ACESFilmicToneMapping; this.gl.toneMappingExposure = 1.08; this.gl.shadowMap.type = THREE.PCFShadowMap; this.gl.info.autoReset = false;
    try { const g = this.gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); this.gpu = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); } catch { /* hidden by the browser */ }
    this.skyU = { ...U, uCloud: { value: 0 }, uFlash: { value: 0 } }; this.fogU = { uFog: { value: 0.0006 }, uFogCol: { value: new THREE.Color() }, uCloud: this.skyU.uCloud };
    const mat = new THREE.ShaderMaterial({ uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: SKYF });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), mat); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: SKYF })));
    this.scene.add(this.sky, this.sun, this.sun.target, this.hemi); this.scene.fog = this.fog;
  }
  configure(level: number, bloom: boolean) {
    this.level = level; const p = PRESET[level]; this.gl.shadowMap.enabled = p.shadow > 0; this.sun.castShadow = p.shadow > 0; if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    if (p.shadow) { this.sun.shadow.mapSize.set(p.shadow, p.shadow); const c = this.sun.shadow.camera, r = level > 2 ? 62 : 42; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 420; c.updateProjectionMatrix(); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.06; }
    this.composer?.dispose(); this.composer = null; if (bloom && level >= 2) { this.composer = new EffectComposer(this.gl); this.composer.addPass(new RenderPass(this.scene, this.camera)); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.5, 0.92); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass()); }
    this.scale = 1; this.envKey.set(9, 9, 9); this.resize(this.w, this.h);
  }
  resize(w: number, h: number) { this.w = w; this.h = h; const r = Math.min(window.devicePixelRatio || 1, 3), cap = PRESET[this.level].ratio, ratio = Math.min(r, cap * (r > 1.5 ? 1.12 : 1)) * this.scale; this.gl.setPixelRatio(ratio); this.gl.setSize(w, h, false); this.composer?.setPixelRatio(ratio); this.composer?.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  /** Trades resolution for frame time, slowly, so the picture never pumps. */
  adapt(ms: number, targetMs: number, on: boolean) { this.ft += (Math.min(ms, 100) - this.ft) * 0.04; if (!on) return; if (performance.now() - this.adT < 1500) return; const s = this.scale; if (this.ft > targetMs * 1.18 && s > 0.55) this.scale = Math.max(0.55, s - 0.08); else if (this.ft < targetMs * 1.03 && s < 1) this.scale = Math.min(1, s + 0.04); if (this.scale !== s) { this.adT = performance.now(); this.resize(this.w, this.h); } }
  get frameMs() { return this.ft; }
  environment(dt: number, t: TimeManager, w: WeatherManager, focus: { x: number; y: number; z: number }, inTunnel: number) {
    this.skyU.uCloud.value = w.cloud; this.skyU.uFlash.value = w.flash; const k = 1 - inTunnel * 0.94;
    const base = [0.0011, 0.00085, 0.00068, 0.00056, 0.00042][this.level]; this.fog.density = base * w.fog; this.fog.color.copy(t.hor).lerp(t.sky, 0.12); if (inTunnel > 0.5) { this.fog.color.lerp(new THREE.Color(0.05, 0.035, 0.02), (inTunnel - 0.5) * 1.4); } this.fogU.uFog.value = this.fog.density; this.fogU.uFogCol.value.copy(this.fog.color);
    this.sun.color.copy(t.sun); this.sun.intensity = 1.05 * k; const d = 180; if (this.gl.shadowMap.enabled) { const s = this.sun.shadow, tx = (s.camera.right * 2) / s.mapSize.x; this.target.set(Math.round(focus.x / tx / 8) * tx * 8, focus.y, Math.round(focus.z / tx / 8) * tx * 8); } else this.target.set(focus.x, focus.y, focus.z); this.sun.target.position.copy(this.target); this.sun.position.copy(this.target).addScaledVector(t.sunDir, d);
    this.hemi.color.copy(t.sky).lerp(t.hor, 0.6); { const h = this.hemi.color, l = h.r * 0.3 + h.g * 0.55 + h.b * 0.15; h.lerp(this.grey.setScalar(l * 1.12), 0.5); h.r += 0.016 * t.night; h.g += 0.021 * t.night; h.b += 0.034 * t.night; } this.hemi.groundColor.copy(t.hor).multiplyScalar(0.3).lerp(new THREE.Color(0.05, 0.07, 0.03), 0.3); this.hemi.intensity = 1.75 * t.amb * (1 - inTunnel * 0.72); if (inTunnel > 0.02) { this.hemi.color.lerp(new THREE.Color(0.9, 0.62, 0.34), inTunnel * 0.8); }
    this.scene.environmentIntensity = 0.85 * (1 - inTunnel * 0.85); this.envT -= dt; const q = PRESET[this.level].env, key = this.envKey; if ((q || !this.envRT) && this.envT < 0 && (Math.abs(key.x - t.hour) > 0.35 || Math.abs(key.y - w.cloud) > 0.12)) { this.envT = q ? 9 : 1e9; key.set(t.hour, w.cloud, 0); if (!this.pmrem) this.pmrem = new THREE.PMREMGenerator(this.gl); const o = this.envRT; this.envRT = this.pmrem.fromScene(this.envScene, 0.02, 0.1, 100, { size: Math.max(q, 32) }); this.scene.environment = this.envRT.texture; o?.dispose(); }
  }
  rebuildEnv() { this.envKey.set(9, 9, 9); this.envT = 0; }
  contextRestored() { this.pmrem = null; this.envRT = null; this.rebuildEnv(); }
  render() { this.gl.info.reset(); if (this.composer) this.composer.render(); else this.gl.render(this.scene, this.camera); }
}
