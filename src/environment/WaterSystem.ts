import * as THREE from 'three';
import { SCATTER, U } from '../rendering/Materials';
import { HALF, LAKE } from '../world/TerrainGenerator';
import type { WorldData } from '../world/WorldData';

/** Sea, lake and the ghat waterfalls. */
export class WaterSystem {
  group = new THREE.Group(); falls: { x: number; y: number; z: number }[] = [];
  constructor(world: WorldData, heightMap: any, fogUniforms: any) {
    const water = (lake: boolean) => new THREE.ShaderMaterial({
      uniforms: { ...U, ...fogUniforms, uH: { value: heightMap }, uCloud: fogUniforms.uCloud }, transparent: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float uTime,uNight,uRain,uWind,uFog,uCloud; uniform vec3 uSky,uHor,uSunDir,uSunCol,uFogCol; uniform sampler2D uNoise,uH; varying vec3 vW;
        ${SCATTER}
        void main(){ vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW); vec2 p=vW.xz; float t=uTime;
          vec4 a4=texture2D(uNoise,p*.011+t*vec2(.006,.004)), b4=texture2D(uNoise,p*.031-t*vec2(.009,.012)); vec2 a=a4.rg-.5, b=b4.gb-.5, c=texture2D(uNoise,p*.13+t*vec2(.03,-.02)).bg-.5;
          float f=1./(1.+dist*.004); vec2 s=(a*1.1+b*.8+c*.75*f)*(.3+uWind*.45+uRain*.35)*${lake ? '.45' : '1.'}; vec3 N=normalize(vec3(s.x,1.,s.y));
          float depth=${lake ? '4.' : `(vW.x>-3400.? texture2D(uH,vec2((p.x+3400.)/1700.,(p.y+${HALF}.)/${2 * HALF}.)).r*14.-10. : -10.)*-1.`};
          float fr=.025+.975*pow(1.-max(dot(N,V),0.),4.6); vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 sky=mix(uHor,uSky,clamp(R.y*1.6,0.,1.)); float cl=smoothstep(.45,.62,texture2D(uNoise,R.xz/(R.y+.2)*.045+t*.0009).r); sky=mix(sky,uHor*.8+uSunCol*.35*(1.-uCloud),cl*.5*(1.-uNight)); float day=1.-uNight*.92;
          vec3 deep=${lake ? 'vec3(.028,.075,.05)' : 'vec3(.004,.05,.085)'}, mid=${lake ? 'vec3(.05,.12,.075)' : 'vec3(.01,.16,.19)'}, shal=vec3(.12,.36,.31); vec3 lit=(uHor*.55+uSunCol*.6)*day; vec3 col=mix(mix(shal,mid,smoothstep(0.,2.6,depth)),deep,smoothstep(2.,8.,depth))*lit;
          float crest=clamp((a4.r+b4.g-.86)*2.4,0.,1.); col+=vec3(.02,.16,.14)*crest*uSunCol*pow(clamp(dot(-V,uSunDir)*.5+.5,0.,1.),2.)*day; col=mix(col,sky,fr);
          vec3 Ng=normalize(vec3(s.x*1.5,1.,s.y*1.5)); float sp=max(dot(reflect(-V,Ng),uSunDir),0.); col+=uSunCol*(pow(sp,420.)*7.+pow(sp,60.)*.35)*(1.-uCloud*.85);
          float w=sin(depth*2.4+t*.85+a.x*10.)*.5+.5; float lace=smoothstep(.42,.66,b4.g*.6+a4.g*.5); float foam=smoothstep(1.9,.1,depth)*smoothstep(.45,1.,w+b.x*.8)*(.45+.55*lace)+smoothstep(.45,.0,depth)*.75; float caps=smoothstep(.62,.78,b4.b*.55+a4.r*.5)*uWind*smoothstep(3.,7.,depth)*.55; col=mix(col,vec3(.86,.91,.92)*(lit*.75+.04),clamp(foam+caps,0.,1.)*${lake ? '0.' : '.88'});
          float fg=1.-exp(-uFog*uFog*dist*dist*1.3); gl_FragColor=vec4(mix(col,uFogCol+scatter(-V)*.8,fg),1.);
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
      fragmentShader: `uniform float uTime,uNight,uFog; uniform vec3 uFogCol,uHor,uSunCol; uniform sampler2D uNoise; varying vec2 vU; varying vec3 vW; void main(){ float y=vU.y; float n=texture2D(uNoise,vec2(vU.x*.34,y*.10-uTime*.30)).b, m=texture2D(uNoise,vec2(vU.x*.9+.3,y*.22-uTime*.55)).g, st=texture2D(uNoise,vec2(vU.x*1.7,y*.05-uTime*.42)).b; float e=1.-smoothstep(.42,1.,abs(vU.x)+n*.42); float base=smoothstep(3.2,4.1,y); float d=length(cameraPosition-vW); float fg=1.-exp(-uFog*uFog*d*d); float br=n*.35+m*.35+st*.55; vec3 c=mix(vec3(.34,.47,.52),vec3(1.02),smoothstep(.3,.85,br+base*.35))*(uHor*.75+uSunCol*.45+.04); gl_FragColor=vec4(mix(c,uFogCol,fg),e*clamp(.3+.75*br+base*.4,0.,1.)*(1.-smoothstep(3.72,4.08,y))*smoothstep(0.,.35,y));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })));
  }
}
