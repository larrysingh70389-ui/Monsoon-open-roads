import * as THREE from 'three';
import { U } from '../rendering/Materials';
import { HALF, LAKE } from '../world/TerrainGenerator';
import type { WorldData } from '../world/WorldData';

/** Sea, lake and the ghat waterfalls. */
export class WaterSystem {
  group = new THREE.Group(); falls: { x: number; y: number; z: number }[] = [];
  constructor(world: WorldData, heightMap: any, fogUniforms: any) {
    const water = (lake: boolean) => new THREE.ShaderMaterial({
      uniforms: { ...U, ...fogUniforms, uH: { value: heightMap }, uCloud: fogUniforms.uCloud }, transparent: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float uTime,uNight,uRain,uWind,uFog; uniform vec3 uSky,uHor,uSunDir,uSunCol,uFogCol; uniform sampler2D uNoise,uH; varying vec3 vW;
        void main(){ vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW); vec2 p=vW.xz; float t=uTime;
          vec2 a=texture2D(uNoise,p*.011+t*vec2(.006,.004)).rg-.5, b=texture2D(uNoise,p*.031-t*vec2(.009,.012)).gb-.5, c=texture2D(uNoise,p*.13+t*vec2(.03,-.02)).bg-.5;
          float f=1./(1.+dist*.004); vec2 s=(a*1.1+b*.8+c*.55*f)*(.3+uWind*.4+uRain*.3)*${lake ? '.45' : '1.'}; vec3 N=normalize(vec3(s.x,1.,s.y));
          float depth=${lake ? '4.' : `(vW.x>-3400.? texture2D(uH,vec2((p.x+3400.)/1700.,(p.y+${HALF}.)/${2 * HALF}.)).r*14.-10. : -10.)*-1.`};
          float fr=.03+.97*pow(1.-max(dot(N,V),0.),4.5); vec3 R=reflect(-V,N); vec3 sky=mix(uHor,uSky,clamp(R.y*1.5,0.,1.)); float day=1.-uNight*.9;
          vec3 deep=${lake ? 'vec3(.03,.085,.06)' : 'vec3(.008,.07,.1)'}, shal=vec3(.09,.32,.29); vec3 col=mix(shal,deep,smoothstep(.0,5.,depth))*day*(.5+.5*uSunCol.g);
          col=mix(col,sky,fr*.85); col+=uSunCol*pow(max(dot(R,uSunDir),0.),260.)*3.; 
          float w=sin(depth*2.6+t*.9+a.x*9.)*.5+.5; float foam=smoothstep(1.5,.1,depth)*smoothstep(.35,.95,w+b.x)+smoothstep(.4,.0,depth)*.7; col=mix(col,vec3(.85,.9,.9)*(day*.9+.1),clamp(foam,0.,1.)*${lake ? '0.' : '.85'});
          float fg=1.-exp(-uFog*uFog*dist*dist); gl_FragColor=vec4(mix(col,uFogCol,fg),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 22000).rotateX(-Math.PI / 2), water(false)); sea.position.set(-1750 - 4500, 0, 0); this.group.add(sea);
    const lake = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 60, 40).rotateX(-Math.PI / 2), water(true)); lake.position.set(LAKE.x, LAKE.level, LAKE.z); this.group.add(lake);
    this.buildFalls(world, fogUniforms); this.group.traverse((o: any) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  }
  private buildFalls(w: WorldData, fogU: any) {
    const p: number[] = [], u: number[] = [], ix: number[] = [];
    for (const e of w.net.edges) if (e.type === 'ghat' || e.name === 'Northern Pass') for (let i = 10; i < e.n - 10; i += 3) { if (e.flag[i]) continue; for (const side of [-1, 1]) {
      const at = (o: number) => { const x = e.x[i] - e.tz[i] * o * side, z = e.z[i] + e.tx[i] * o * side; return [x, w.terrainAt(x, z) + 0.7, z]; };
      const lo = at(e.hw + 9), hi = at(e.hw + 46); if (hi[1] - lo[1] < 25 || lo[1] < e.y[i] - 2) continue; if (this.falls.some(f => Math.hypot(f.x - lo[0], f.z - lo[2]) < 210) || this.falls.length > 8) continue;
      this.falls.push({ x: lo[0], y: lo[1], z: lo[2] }); const s = p.length / 3, n = 12; for (let k = 0; k <= n; k++) { const q = at(e.hw + 46 - (37 * k) / n), W = 2.4 + k * 0.22 + Math.sin(k * 2.3) * 0.3; q[1] += Math.sin((k / n) * 3.14) * 1.4; for (const a of [-1, 1]) { p.push(q[0] + e.tx[i] * W * a, q[1], q[2] + e.tz[i] * W * a); u.push(a, k * 0.34); } if (k) { const j = s + k * 2; ix.push(j - 2, j - 1, j, j - 1, j + 1, j); } } } }
    if (!ix.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    this.group.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...fogU }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uTime,uNight,uFog; uniform vec3 uFogCol,uHor; uniform sampler2D uNoise; varying vec2 vU; varying vec3 vW; void main(){ float n=texture2D(uNoise,vec2(vU.x*.32,vU.y*.13-uTime*.34)).b, m=texture2D(uNoise,vec2(vU.x*.7,vU.y*.3-uTime*.6)).g; float e=1.-smoothstep(.5,1.,abs(vU.x)+n*.35); float d=length(cameraPosition-vW); float fg=1.-exp(-uFog*uFog*d*d); vec3 c=mix(vec3(.5,.62,.66),vec3(1.),n*.6+m*.5)*mix(vec3(1.),uHor,.4)*(1.-.8*uNight); gl_FragColor=vec4(mix(c,uFogCol,fg),e*(.45+.6*m));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })));
  }
}
