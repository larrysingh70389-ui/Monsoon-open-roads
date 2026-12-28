import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { TimeManager } from '../environment/TimeManager';
import type { WeatherManager } from '../environment/WeatherManager';
import { AmbientOcclusionPass } from './AmbientOcclusion';
import { motionBlurPass } from './MotionBlur';
import { SCATTER, U } from './Materials';

/** One row per preset, Very low to Ultra. */
export const PRESET = [
  { ratio: 0.6, radius: 3, shadow: 0, trees: 1, density: 0.55, grass: false, near: 40, env: 0, rain: 700, traffic: 8, hq: false, aniso: 1 },
  { ratio: 0.8, radius: 4, shadow: 0, trees: 2, density: 0.8, grass: false, near: 60, env: 64, rain: 1100, traffic: 12, hq: false, aniso: 2 },
  { ratio: 1, radius: 5, shadow: 1024, trees: 3, density: 1, grass: true, near: 85, env: 64, rain: 1600, traffic: 16, hq: false, aniso: 4 },
  { ratio: 1.35, radius: 6, shadow: 2048, trees: 4, density: 1, grass: true, near: 120, env: 128, rain: 2400, traffic: 22, hq: true, aniso: 8 },
  { ratio: 2, radius: 8, shadow: 2048, trees: 5, density: 1, grass: true, near: 170, env: 256, rain: 3200, traffic: 28, hq: true, aniso: 16 },
];
/** Filmic response with a little more colour than plain ACES: cool shadows, warm highlights. Works without any post-processing. */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) { color=max(color*toneMappingExposure,0.); float pk=max(max(color.r,color.g),max(color.b,1e-4)); vec3 c=mix(color,vec3(pk),smoothstep(3.,14.,pk)*.4); c=(c*(2.43*c+.03))/(c*(2.35*c+.59)+.13); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.15); c*=mix(vec3(.94,1.,1.07),vec3(1.035,1.005,.955),smoothstep(.04,.6,l)); return clamp(c,0.,1.); }`);
const skyShader = (rich: boolean) => `uniform vec3 uSky,uHor,uSunDir,uSunCol; uniform float uTime,uNight,uCloud,uFlash,uWind; uniform sampler2D uNoise; varying vec3 vD;
${SCATTER}
float dens(vec2 p){ return texture2D(uNoise,p*.042+uTime*.0009).r*.6+texture2D(uNoise,p*.12+uTime*.0015).g*.27${rich ? '+texture2D(uNoise,p*.37+uTime*.002).g*.13' : '+.065'}; }
void main(){ vec3 d=normalize(vD); float y=d.y; float sd=max(dot(d,uSunDir),0.); vec3 c=mix(uHor,uSky,pow(clamp(y*1.2,0.,1.),.5)); float low=1.-smoothstep(.0,.42,uSunDir.y); float day=1.-uNight;
 c+=vec3(.55,.2,.1)*uSunCol*low*day*pow(clamp(1.-abs(y-.03)*4.,0.,1.),2.)*(.35+.65*sd)*(1.-uCloud)*.55; c+=scatter(d);
 c+=uSunCol*smoothstep(.99955,.9998,sd)*(1.-uNight)*24.*(1.-uCloud);
 if(uNight>.35){ float m=smoothstep(.99935,.9995,sd); vec3 mo=vec3(.85,.88,.95)*(.72+.4*texture2D(uNoise,d.xz*7.).g); c+=mo*m*2.6*(1.-uCloud)*uNight; c+=vec3(.12,.15,.22)*pow(sd,60.)*uNight*(1.-uCloud); }
 if(y>.004){ if(uNight>.3){ vec2 g=vec2(atan(d.x,d.z)*70.,y*90.); vec2 i=floor(g); float h=fract(sin(dot(i,vec2(12.9,78.2)))*43758.5); float s=smoothstep(.3,.0,length(fract(g)-.5))*step(.952,h); float tw=.75+.25*sin(uTime*(2.+h*5.)+h*90.); c+=mix(vec3(.8,.88,1.),vec3(1.,.86,.7),fract(h*37.))*s*(h-.945)*13.*tw*(uNight-.3)*(1.-uCloud)*smoothstep(.02,.25,y);
   ${rich ? 'float mw=exp(-pow(dot(d,normalize(vec3(.6,.35,-.7)))*3.6,2.)); c+=vec3(.05,.055,.085)*mw*(.3+texture2D(uNoise,d.xz*.9).g)*(uNight-.3)*(1.-uCloud)*smoothstep(.05,.4,y);' : ''} }
  vec2 p=d.xz/(y+.13); float n=dens(p); float cv=mix(.66,.3,uCloud); float a=smoothstep(cv,cv+.17,n)*smoothstep(.0,.15,y);
  ${rich ? 'float n2=dens(p+uSunDir.xz*.55); float lit=clamp(.62+(n-n2)*4.2,.12,1.25);' : 'float lit=smoothstep(cv+.32,cv,n)*.6+.4;'}
  vec3 shade=mix(uHor*.55+uSky*.22,uHor*.42,uCloud); vec3 bright=uHor*.6+uSunCol*1.75*(1.-uCloud*.82); vec3 cc=mix(shade,bright,lit*(1.-uCloud*.45)); cc+=uSunCol*pow(sd,8.)*(1.-smoothstep(cv,cv+.24,n))*1.1*(1.-uCloud); cc+=uFlash*vec3(.6,.7,1.)*n*1.2; c=mix(c,cc,a*.92);
  float ci=smoothstep(.5,.8,texture2D(uNoise,vec2(p.x*.03+p.y*.012,p.y*.11)+uTime*.0004).g)*smoothstep(.1,.4,y)*(1.-a)*.3*(1.-uCloud); c+=(uHor*.35+uSunCol*.35)*ci; }
 else c=mix(uHor+scatter(d),uHor*.42,smoothstep(0.,-.25,y)); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

const GROUND = new THREE.Color(0.05, 0.07, 0.03), TUBE = new THREE.Color(0.05, 0.035, 0.02), LAMP = new THREE.Color(0.9, 0.62, 0.34);
export class Renderer {
  gl: any; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(62, 2, 0.25, 9000); sun = new THREE.DirectionalLight(0xffffff, 3); hemi = new THREE.HemisphereLight(0xffffff, 0x445533, 1); fog = new THREE.FogExp2(0x99aabb, 0.0006);
  level = 1; scale = 1; w = 1; h = 1; skyU: any; fogU: any; lost = false; private sky: any; private envScene = new THREE.Scene(); private pmrem: any = null; private envRT: any = null; private envT = 0; private envKey = new THREE.Vector3(9, 9, 9); private composer: any = null; /** 0..1: light thrown up by the city around the car. */ glow = 0; private bloom: any; private ao: any; private rich = false; private blur: any = null; /** Speed streaks: 0 is off. Only High and Ultra have them. */ streak(k: number) { const b = this.blur; if (!b) return; b.enabled = k > 0.02; b.uniforms.uK.value = k * 0.085; b.uniforms.uA.value = this.w / this.h; } get post() { return this.composer ? this.composer.passes.length : 0; } private target = new THREE.Vector3(); private grey = new THREE.Color(); gpu = '';
  private aa: boolean; private ratio = 0; private rw = 0; private rh = 0;
  constructor(canvas: HTMLCanvasElement, antialias: boolean) {
    this.aa = antialias;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias, powerPreference: 'high-performance', stencil: false }); this.gl.toneMapping = THREE.CustomToneMapping; this.gl.toneMappingExposure = 1.0; this.gl.shadowMap.type = THREE.PCFShadowMap; this.gl.info.autoReset = false;
    try { const g = this.gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); this.gpu = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); } catch { /* hidden by the browser */ }
    this.skyU = { ...U, uFlash: { value: 0 } }; this.fogU = { uFog: { value: 0.0006 }, uFogCol: { value: new THREE.Color() }, uCloud: U.uCloud };
    const mat = new THREE.ShaderMaterial({ uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: skyShader(false) });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), mat); this.sky.frustumCulled = false; this.sky.renderOrder = 90; /* last of the solid things: only visible sky is shaded */ this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: skyShader(false) })));
    this.scene.add(this.sky, this.sun, this.sun.target, this.hemi); this.scene.fog = this.fog;
  }
  configure(level: number, bloom: boolean, ao = false, blur = false) {
    this.level = level; ao &&= level >= 2; if (this.rich !== level >= 3) { this.rich = level >= 3; this.sky.material.fragmentShader = skyShader(this.rich); this.sky.material.needsUpdate = true; } const p = PRESET[level]; this.gl.shadowMap.enabled = p.shadow > 0; this.sun.castShadow = p.shadow > 0; if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    if (p.shadow) { this.sun.shadow.mapSize.set(p.shadow, p.shadow); const c = this.sun.shadow.camera, r = level > 2 ? 62 : 42; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 420; c.updateProjectionMatrix(); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.06; }
    if (this.composer) { for (const p of this.composer.passes) p.dispose?.(); this.composer.dispose(); this.composer = null; } this.blur = null; blur &&= level >= 3; if ((bloom || ao || blur) && level >= 2) { const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); rt.depthTexture = new THREE.DepthTexture(4, 4); this.composer = new EffectComposer(this.gl, rt); this.composer.addPass(new RenderPass(this.scene, this.camera)); if (ao) { this.ao = new AmbientOcclusionPass(this.camera); this.composer.addPass(this.ao); } if (bloom) { this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.26, 0.55, 1.0); this.composer.addPass(this.bloom); } if (blur) { this.blur = motionBlurPass(); this.composer.addPass(this.blur); } this.composer.addPass(new OutputPass()); }
    this.envKey.set(9, 9, 9); this.ratio = 0; this.resize(this.w, this.h);
  }
  resize(w: number, h: number) { this.w = w; this.h = h; const r = Math.min(window.devicePixelRatio || 1, 3), cap = PRESET[this.level].ratio, ratio = Math.min(r, cap * (r > 1.5 ? 1.12 : 1)) * (this.level === 2 && !this.aa ? 1.15 : 1) * this.scale; if (Math.abs(ratio - this.ratio) < 0.004 && w === this.rw && h === this.rh) return; this.ratio = ratio; this.rw = w; this.rh = h; this.gl.setPixelRatio(ratio); this.gl.setSize(w, h, false); this.composer?.setPixelRatio(ratio); this.composer?.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  setScale(s: number) { if (s !== this.scale) { this.scale = s; this.resize(this.w, this.h); } }
  environment(dt: number, t: TimeManager, w: WeatherManager, focus: { x: number; y: number; z: number }, inTunnel: number) {
    U.uCloud.value = w.cloud; this.skyU.uFlash.value = w.flash; const k = 1 - inTunnel * 0.94;
    const base = [0.0011, 0.00085, 0.00068, 0.00056, 0.00042][this.level]; this.fog.density = base * w.fog; this.fog.color.copy(t.hor).lerp(t.sky, 0.12); if (inTunnel > 0.5) { this.fog.color.lerp(TUBE, (inTunnel - 0.5) * 1.4); } this.fogU.uFog.value = this.fog.density; this.fogU.uFogCol.value.copy(this.fog.color);
    this.sun.color.copy(t.sun); this.sun.intensity = 1.25 * k; const d = 180; if (this.gl.shadowMap.enabled) { const s = this.sun.shadow, tx = (s.camera.right * 2) / s.mapSize.x; this.target.set(Math.round(focus.x / tx / 8) * tx * 8, focus.y, Math.round(focus.z / tx / 8) * tx * 8); } else this.target.set(focus.x, focus.y, focus.z); this.sun.target.position.copy(this.target); this.sun.position.copy(this.target).addScaledVector(t.sunDir, d);
    this.hemi.color.copy(t.sky).lerp(t.hor, 0.6); { const h = this.hemi.color, l = h.r * 0.3 + h.g * 0.55 + h.b * 0.15; h.lerp(this.grey.setScalar(l * 1.12), 0.5); h.r += 0.016 * t.night; h.g += 0.021 * t.night; h.b += 0.034 * t.night; const c = this.glow * U.uNight.value; h.r += 0.15 * c; h.g += 0.105 * c; h.b += 0.07 * c; } this.hemi.groundColor.copy(t.hor).multiplyScalar(0.3).lerp(GROUND, 0.3); { const c = this.glow * U.uNight.value; this.hemi.groundColor.r += 0.2 * c; this.hemi.groundColor.g += 0.12 * c; this.hemi.groundColor.b += 0.05 * c; } this.hemi.intensity = 1.5 * t.amb * (1 - inTunnel * 0.1); if (inTunnel > 0.02) { this.hemi.color.lerp(LAMP, inTunnel * 0.8); }
    this.scene.environmentIntensity = 0.85 * (1 - inTunnel * 0.85); this.envT -= dt; const q = PRESET[this.level].env, key = this.envKey; if ((q || !this.envRT) && this.envT < 0 && (Math.abs(key.x - t.hour) > (Math.abs(t.elev) < 0.3 ? 0.5 : 1.2) || Math.abs(key.y - w.cloud) > 0.3)) { this.envT = q ? 24 : 1e9; key.set(t.hour, w.cloud, 0); if (!this.pmrem) this.pmrem = new THREE.PMREMGenerator(this.gl); const o = this.envRT; this.envRT = this.pmrem.fromScene(this.envScene, 0.02, 0.1, 100, { size: Math.max(q, 32) }); this.scene.environment = this.envRT.texture; o?.dispose(); }
  }
  rebuildEnv() { this.envKey.set(9, 9, 9); this.envT = 0; }
  contextRestored() { this.pmrem = null; this.envRT = null; this.rebuildEnv(); }
  /** Main-thread time spent handing the picture to the graphics chip, smoothed. */
  ms = 0;
  render() { const t = performance.now(); this.gl.info.reset(); if (this.composer) this.composer.render(); else this.gl.render(this.scene, this.camera); this.ms += (performance.now() - t - this.ms) * 0.08; }
}
