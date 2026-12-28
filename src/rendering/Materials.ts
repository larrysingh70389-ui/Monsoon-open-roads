import * as THREE from 'three';
import { treeAtlas } from '../world/Trees';
import { buildingLayers, glowTexture, grassTexture, leafTexture, noiseTexture, puffTexture, roadLayers } from './Textures';

/** How many lamps can streak across a wet road at once. */
export const STREAKS = 10;
/** Uniforms shared by reference across every world material. */
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uWind: { value: 0.3 }, uCloud: { value: 0 },
  uSky: { value: new THREE.Color(0x88bbdd) }, uHor: { value: new THREE.Color(0xccddee) }, uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.2) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uNoise: { value: null as any }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) },
  uLP: { value: Array.from({ length: STREAKS }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: STREAKS }, () => new THREE.Color(0, 0, 0)) }, uLN: { value: 0 },
};
const COMMON = 'uniform float uTime,uNight,uWet,uRain,uWind,uCloud; uniform vec3 uSky,uHor,uSunDir,uSunCol; uniform sampler2D uNoise;\n';
/** Sunlight scattered into the haze; the sky and water use the same curve so the horizon has no seam. */
export const SCATTER = 'vec3 scatter(vec3 d){ float s=max(dot(d,uSunDir),0.); s*=s; float a=s*s*s; s=a*a; s*=s; return uSunCol*(a*.2+s*s*.22)*(1.-uCloud*.85); }\n';
/** The two lowest presets go without cloud shadows and leaf mottling. */
let cheap = false;
/** Cloud shadows are hundreds of metres wide, so once per vertex is plenty. */
const CLOUD_V = `varying float vCs; float cloudShade(vec2 p){ float c=texture2D(uNoise,p*.00052+uTime*vec2(.0012,.0007)).r; return 1.-.42*smoothstep(.5,.64,c)*(1.-uNight)*smoothstep(.02,.2,uCloud)*(1.-smoothstep(.55,.9,uCloud)); }\n`;
const frag = () => COMMON + SCATTER + `
vec3 viewToWorld(vec3 v){ return (vec4(v,0.)*viewMatrix).xyz; }
varying float vCs;
`;
/** Exponential haze that thickens in valleys and glows towards the sun. */
const FOG = `#ifdef USE_FOG
 vec3 fd=viewToWorld(-vViewPosition); float fl=max(length(fd),.01); fd/=fl; float fy=cameraPosition.y+fd.y*fl; float den=fogDensity*mix(1.22,.62,smoothstep(8.,210.,fy)); float ff=1.-exp(-den*den*fl*fl); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+scatter(fd)*.8,ff);
#endif`;
type Patch = { vHead?: string; vBody?: string; vEnd?: string; fHead?: string; color?: string; rough?: string; emissive?: string; normal?: string; uniforms?: any; key: string; fog?: boolean };
/** Adds to a stock Three.js material instead of replacing it, so lights, shadows and fog keep working. */
export function patch(m: any, p: Patch) {
  const lib = frag(), cloud = !cheap && p.fog !== false, tag = cheap ? '-cheap' : '';
  m.onBeforeCompile = (s: any) => {
    Object.assign(s.uniforms, U, p.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + COMMON + CLOUD_V + (p.vHead || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (p.vBody || '') + (cloud ? '\n#ifdef USE_INSTANCING\n vCs=cloudShade((modelMatrix*instanceMatrix[3]).xz);\n#else\n vCs=cloudShade((modelMatrix*vec4(transformed,1.)).xz);\n#endif\n' : '\nvCs=1.;\n') + (p.vEnd || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + lib + (p.fHead || ''))
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + (p.color || ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (p.rough || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (p.normal || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (p.emissive || ''));
    if (p.fog !== false) s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', FOG);
  };
  m.customProgramCacheKey = () => p.key + tag; return m;
}

/** Car paint: metallic flakes, a lacquer that picks up the live sky, and road film along the sills when it is wet. */
export function paintMaterial(o: { color: any; finish: number; hq: boolean }) {
  const F = [{ m: 0.0, r: 0.3, c: 1, k: 0 }, { m: 0.62, r: 0.36, c: 1, k: 1 }, { m: 0.1, r: 0.66, c: 0, k: 0 }, { m: 1, r: 0.07, c: 0, k: 0 }, { m: 0.55, r: 0.3, c: 1, k: 1.4 }][o.finish] || { m: 0, r: 0.3, c: 1, k: 0 }, coat = F.c > 0, pearl = o.finish === 4;
  const mat = o.hq ? new THREE.MeshPhysicalMaterial({ color: o.color, metalness: F.m, roughness: F.r, clearcoat: F.c, clearcoatRoughness: 0.035, iridescence: pearl ? 0.8 : 0, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: o.color, metalness: F.m * 0.8, roughness: Math.max(0.12, F.r * 0.85), side: THREE.DoubleSide });
  return patch(mat, { key: `paint${o.hq}${F.k}${coat}${pearl}`, fog: false, vHead: 'varying vec3 vP;', vBody: 'vP=position;', fHead: 'varying vec3 vP; float flk=0.;',
    color: `diffuseColor.rgb*=mix(.6,1.,smoothstep(.08,.5,vP.y)); float film=uWet*smoothstep(.62,.16,vP.y)*(.55+.45*texture2D(uNoise,vP.zy*.7).g); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.075,.055),film*.45);`,
    rough: 'roughnessFactor=mix(roughnessFactor,.75,film*.5);',
    normal: F.k ? `{ vec3 f=texture2D(uNoise,vP.zy*7.3+vP.xz*5.1).abr-.5; float far=smoothstep(14.,4.,length(vViewPosition)); normal=normalize(normal+f*${(0.16 * F.k).toFixed(2)}*far); }` : '',
    emissive: `{ vec3 vd=normalize(vViewPosition); float nv=max(dot(vd,normal),0.); vec3 r=viewToWorld(reflect(-vd,normal)); float fr=pow(1.-nv,5.);
      ${coat && !o.hq ? 'vec3 sk=mix(uHor*.35,mix(uHor,uSky,clamp(r.y*1.7,0.,1.)),smoothstep(-.08,.06,r.y)); totalEmissiveRadiance+=sk*(.035+.6*fr); totalEmissiveRadiance+=uSunCol*pow(max(dot(r,uSunDir),0.),220.)*2.2;' : ''}
      ${pearl ? 'totalEmissiveRadiance+=vec3(.05,.16,.2)*pow(1.-nv,2.2)*(uHor*1.2+.05);' : ''} }` });
}
/** Moulded lamp lens: ribs, a bright bulb area and a darker edge, all from the car's own coordinates. */
export function lens(m: any) { return patch(m, { key: 'lens', fog: false, vHead: 'varying vec3 vP;', vBody: 'vP=position;', fHead: 'varying vec3 vP;', emissive: '{ vec2 q=vP.xy*vec2(46.,60.); float near=smoothstep(16.,3.,length(vViewPosition)); vec2 c=abs(fract(q)-.5); float rib=mix(1.,.55+.9*smoothstep(.5,.1,max(c.x,c.y)),near); totalEmissiveRadiance*=rib; diffuseColor.rgb*=mix(1.,rib,.6); }' }); }
/** Near-black tinted glass that still shows sky, sun and rain. */
export function glassMaterial(tint: number) {
  return patch(new THREE.MeshStandardMaterial({ color: [0x3c5560, 0x0a0d10, 0x020203][tint] ?? 0x0a0d10, metalness: 0.4, roughness: 0.05, side: THREE.DoubleSide, envMapIntensity: 1.5 }), { key: 'glass', fog: false, vHead: 'varying vec3 vP;', vBody: 'vP=position;', fHead: 'varying vec3 vP;',
    normal: 'if(uRain>.05){ vec2 q=vP.zy*2.1+vec2(0.,uTime*.1); vec4 d=texture2D(uNoise,q); float s=smoothstep(.6,.74,d.b); normal=normalize(normal+vec3(d.g-.5,d.r-.5,0.)*s*.9*uRain); }',
    emissive: '{ vec3 vd=normalize(vViewPosition); vec3 r=viewToWorld(reflect(-vd,normal)); float fr=.05+.8*pow(1.-max(dot(vd,normal),0.),4.); totalEmissiveRadiance+=mix(uHor*.3,mix(uHor,uSky,clamp(r.y*1.5,0.,1.)),smoothstep(-.1,.05,r.y))*fr*.5+uSunCol*pow(max(dot(r,uSunDir),0.),380.)*3.; }' });
}

/** Small textures that do not depend on the quality level: made once, never freed. */
let SHARED: { noise: any; leaf: any; grass: any; puff: any; glow: any; cards: any } | null = null;
export class Materials {
  terrain: any; far: any; road: any; building: any; tree: any; treeFar: any; treeCard: any; grass: any; puff: any; glow: any; leaf: any;
  private own: any[] = [];
  constructor(level: number, aniso: number) {
    SHARED ||= { noise: noiseTexture(256), leaf: leafTexture(), grass: grassTexture(), puff: puffTexture(), glow: glowTexture(), cards: treeAtlas() }; U.uNoise.value = SHARED.noise; const low = level < 2; cheap = low; const hi = level >= 3;
    const pbr = level >= 2, tex = level < 2 ? 256 : 512;

    const terrain = (far: boolean) => patch(new THREE.MeshLambertMaterial({}), {
      key: 'terrain' + far + low + hi, uniforms: far ? { uHole: U.uHole } : {},
      vEnd: 'vCs*=sky;\n', vHead: 'attribute float sky; attribute vec4 mixw; varying vec4 vMix; varying vec3 vW; varying vec3 vN;', vBody: 'vMix=mixw; vW=position+(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vN=normal;',
      fHead: `varying vec4 vMix; varying vec3 vW; varying vec3 vN; float bump=0.; float flood=0.; ${far ? 'uniform vec4 uHole;' : ''} float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}`,
      color: `${far ? 'if(vW.x>uHole.x&&vW.x<uHole.y&&vW.z>uHole.z&&vW.z<uHole.w) discard;' : ''}
        vec4 nA=texture2D(uNoise,vW.xz*.0021), nB=texture2D(uNoise,vW.xz*.021), nC=${low ? 'nB.brga' : 'texture2D(uNoise,vW.xz*.17)'};
        float up=vN.y; vec3 g=mix(vec3(.05,.115,.02),vec3(.125,.19,.036),smoothstep(.3,.7,nA.r));
        g=mix(g,vec3(.19,.18,.06),smoothstep(.5,.78,nA.g)*.55*(1.-vMix.a)); g=mix(g,vec3(.07,.13,.02),smoothstep(.55,.8,nB.r)*.5); g=mix(g,vec3(.022,.072,.017),vMix.a*.7); g*=.4+.62*nB.g+.66*nC.b; g=mix(g,vec3(dot(g,vec3(.33))),.12); bump=1.;
        if(vMix.r>.02){ vec2 p=mat2(.94,.34,-.34,.94)*vW.xz/vec2(64.,46.); vec2 c=floor(p),f=fract(p); float q=h21(c+7.); vec3 fc=q<.42?vec3(.14,.3,.035):q<.6?vec3(.36,.29,.075):q<.78?vec3(.07,.19,.03):vec3(.17,.095,.05);
          float ln=(q>.5?f.x:f.y)*(q>.5?92.:70.); float fade=1.-smoothstep(.6,2.4,fwidth(ln)); float rows=.86+.26*sin(ln)*fade; vec2 e=min(f,1.-f)*vec2(64.,46.); float bund=smoothstep(.9,2.1,min(e.x,e.y)); fc*=rows*(.72+.56*nB.g); flood=vMix.r*bund*step(q,.42)*smoothstep(.3,.62,nB.g+uWet*.25)*.8; g=mix(g,mix(vec3(.13,.15,.045),fc,bund),vMix.r); }
        float strata=${low ? '.5' : 'texture2D(uNoise,vec2((vW.x+vW.z)*.006,vW.y*.06)).g'}; vec3 rock=mix(vec3(.1,.07,.052),vec3(.21,.125,.075),strata)*(.45+.95*${low ? 'nA.b' : 'texture2D(uNoise,vec2(vW.x+vW.z,vW.y*1.7)*.03).g'}); rock=mix(rock,vec3(.05,.1,.03),smoothstep(.52,.7,nB.b)*.5);
        float s=smoothstep(.84,.66,up+(nB.g-.5)*.2); g=mix(g,rock,s);
        vec3 sand=mix(vec3(.5,.39,.24),vec3(.62,.5,.33),nB.g)*(.84+.22*nC.b); float sd=(1.-smoothstep(2.6,4.6,vW.y+(nB.g-.5)*2.2))*step(vW.x,-1900.); float damp=1.-smoothstep(.2,1.5,vW.y+(nB.r-.5)*.8); sand*=mix(1.,.46,damp); g=mix(g,sand,sd);
        vec3 dirt=mix(vec3(.19,.11,.062),vec3(.27,.17,.1),nC.b)*(.68+.55*nB.g); g=mix(g,dirt,vMix.b*smoothstep(.2,.55,nB.g+vMix.b*.4)*(1.-sd));
        vec2 t=abs(fract(vW.xz*.42)-.5); float tl=smoothstep(.465,.49,max(t.x,t.y)); vec3 pave=vec3(.23,.205,.17)*(.6+.44*nB.g+.22*nC.b)*(1.-.13*tl); g=mix(g,pave,vMix.g); flood*=1.-s; float pw=uWet*vMix.g*.6;
        g*=1.-.3*uWet*(1.-sd*.5); g*=vCs; diffuseColor.rgb=g; flood=max(flood,max(pw*smoothstep(.45,.7,nB.g),sd*damp*.55)); bump*=1.-flood;`,
      normal: hi && !far ? '{ vec2 b=(vec2(nC.g,nB.b)-.5)*bump*smoothstep(90.,10.,length(vViewPosition)); normal=normalize(normal+(viewMatrix*vec4(b.x,0.,b.y,0.)).xyz*.75); }' : '',
      emissive: 'if(flood>.02){ vec3 vd=viewToWorld(-normalize(vViewPosition)); float fr=.03+.8*pow(1.-max(-vd.y,0.),4.); vec3 r=vec3(vd.x,-vd.y,vd.z); totalEmissiveRadiance+=(mix(uHor,uSky,clamp(r.y*1.6,0.,1.))+uSunCol*pow(max(dot(r,uSunDir),0.),90.)*2.)*fr*flood; }',
    });
    this.terrain = terrain(false); this.far = terrain(true);

    const roads = { uRoad: { value: roadLayers(tex, aniso) } }, R = pbr ? new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, transparent: false, envMapIntensity: 0.9 }) : new THREE.MeshLambertMaterial({});
    R.alphaTest = 0.4; R.polygonOffset = true; R.polygonOffsetFactor = -1; R.polygonOffsetUnits = -1;
    this.road = patch(R, {
      key: 'road' + pbr + hi + level, uniforms: roads, vHead: 'attribute vec3 rd; varying vec3 vR; varying vec3 vW;', vBody: 'vR=rd; vW=position;',
      fHead: `uniform mediump sampler2DArray uRoad; varying vec3 vR; varying vec3 vW; float wetK=0.; float pud=0.; float agg=1.; ${level ? `uniform vec4 uLP[${STREAKS}]; uniform vec3 uLC[${STREAKS}]; uniform int uLN;` : ''}`,
      color: `float ly=floor(vR.z); vec4 rt=texture(uRoad,vec3(vR.x,vR.y/12.,ly)); vec4 n1=texture2D(uNoise,vW.xz*.013),n2=texture2D(uNoise,vW.xz*.09); float tar=step(.5,abs(ly-4.));
        float mk=smoothstep(.34,.6,rt.r)*tar; vec3 rc=rt.rgb; rc=mix(rc,rc*.42+vec3(.012),mk*smoothstep(.5,.72,n2.g)*.75);
        rc*=.66+.46*n1.g+.16*n2.b; rc*=mix(vec3(1.),vec3(1.09,1.02,.93),n1.b*tar); ${hi ? 'float patchy=smoothstep(.66,.675,texture2D(uNoise,vec2(vR.x*.13,floor(vR.y/7.)*.171)).g)*tar*(1.-mk); rc*=1.-.26*patchy;' : ''}
        float edge=smoothstep(.09,.0,min(vR.x,1.-vR.x))*tar*step(ly,2.5)*smoothstep(.35,.6,n2.g); rc=mix(rc,vec3(.2,.135,.08)*(.6+.6*n2.b),edge*.7);
        diffuseColor=vec4(rc,rt.a);
        pud=uWet*tar*smoothstep(.55,.66,n1.r+uWet*.1); wetK=uWet*(tar*.75+.25); diffuseColor.rgb*=1.-.48*wetK-.2*pud; diffuseColor.rgb*=vCs; agg=(1.-mk*.6)*(1.-wetK*.65)*(1.-pud);`,
      rough: 'roughnessFactor=mix(roughnessFactor-.16*mk,.3,wetK); roughnessFactor=mix(roughnessFactor,.035,pud);',
      normal: pbr ? `{ float near=smoothstep(46.,6.,length(vViewPosition)); vec3 wn=vec3(0.); ${hi ? 'vec4 n3=texture2D(uNoise,vW.xz*.83); wn+=vec3(n3.b-.5,0.,n3.g-.5)*.34*agg*near;' : 'wn+=vec3(n2.g-.5,0.,n2.b-.5)*.14*agg*near;'}
        if(uRain>.05){ vec2 rp=vW.xz*.55; float rr=texture2D(uNoise,rp+uTime*vec2(.31,.17)).b-texture2D(uNoise,rp-uTime*vec2(.21,.27)).b; wn+=vec3(rr,0.,-rr)*.2*max(pud,wetK*.3)*uRain; } normal=normalize(normal+(viewMatrix*vec4(wn,0.)).xyz); }` : '',
      emissive: `float lit=fract(vR.z)*2.; if(lit>1.&&uNight>.02){ float m=mod(vR.y-30.,72.); float a=min(abs(m),72.-abs(m)); float b=abs(m-36.); vec2 q1=vec2((vR.x-.93)*14.,a),q2=vec2((vR.x-.07)*14.,b); float pool=exp(-dot(q1,q1)/110.)+exp(-dot(q2,q2)/110.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.34)*pool*3.4*uNight; }
        if(wetK>.04){ vec3 vd=viewToWorld(-normalize(vViewPosition)); vec3 rr=normalize(vec3(vd.x+(n2.g-.5)*.05,-vd.y,vd.z+(n2.b-.5)*.05));
        ${pbr ? '' : 'float fr=pow(1.-max(-vd.y,0.),3.5); totalEmissiveRadiance+=mix(uHor,uSky,clamp(rr.y*1.4,0.,1.))*wetK*(.1+pud*.55)*fr; totalEmissiveRadiance+=uSunCol*pow(max(dot(rr,uSunDir),0.),50.)*wetK*.8;'}
        ${level ? `for(int i=0;i<${STREAKS};i++){ if(i>=uLN) break; vec3 L=uLP[i].xyz-vW; float d=length(L); L/=d; float az=rr.x*L.z-rr.z*L.x, el=rr.y-L.y; float fw=step(0.,dot(rr.xz,L.xz)); totalEmissiveRadiance+=uLC[i]*uLP[i].w*fw*exp(-az*az*mix(420.,1500.,pud)-el*el*mix(9.,40.,pud))*wetK*(.32+pud*.9)/(1.+d*.035); }` : ''} }`,
    });

    const arr = { uArr: { value: buildingLayers(level < 1 ? 128 : 256, aniso) } };
    this.building = patch(new THREE.MeshLambertMaterial({}), {
      key: 'building' + hi + low, uniforms: arr, vHead: 'attribute vec3 tint; attribute float layer; varying vec3 vT; varying float vL; varying vec2 vQ; varying vec3 vN; varying vec3 vW;', vBody: 'vT=tint*tint; vL=layer; vQ=uv; vN=normal; vW=position;',
      fHead: 'uniform mediump sampler2DArray uArr; varying vec3 vT; varying float vL; varying vec2 vQ; varying vec3 vN; varying vec3 vW; float win=0.; float lamp=0.; float hq=0.; float room=1.; vec3 totalWin=vec3(0.);',
      color: `float ly=floor(vL+.5); if(ly>30.5){ lamp=1.; diffuseColor.rgb=vec3(.7); } else { vec4 t=texture(uArr,vec3(vQ,ly)); vec4 vary=texture2D(uNoise,vW.xz*.011+vW.y*.013); diffuseColor.rgb=vT*t.rgb*(.76+.44*vary.g); float side=1.-abs(vN.y); float face=step(.5,ly)*step(ly,9.5)*side; diffuseColor.rgb*=1.-.42*face*smoothstep(1.1,.0,vQ.y); ${low ? '' : 'diffuseColor.rgb*=1.-.2*side*smoothstep(.5,.75,texture2D(uNoise,vec2((vW.x+vW.z)*.06,vW.y*.008)).g);'}
        win=1.-smoothstep(.3,.7,t.a); vec2 c=floor(vQ)+floor(vW.xz*.06); hq=fract(sin(dot(c,vec2(12.98,78.23)))*43758.5);
        if(win>.01){ vec3 V=normalize(vW-cameraPosition), N=normalize(vN+.001); vec3 r=reflect(V,N); r.xz+=(vary.rb-.5)*.06; vec3 sk=mix(uHor,uSky,clamp(r.y*1.6+.2,0.,1.)); sk=mix(sk,uHor*1.15,smoothstep(.45,.65,texture2D(uNoise,r.xz/(abs(r.y)+.35)*.09).r)*.6); sk=mix(diffuseColor.rgb*.3+uHor*.12,sk,smoothstep(-.12,.04,r.y)); float fr=.3+.7*pow(1.-abs(dot(V,N)),3.); float sp=pow(max(dot(r,uSunDir),0.),90.);
          ${hi ? 'vec3 tg=normalize(vec3(N.z,0.,-N.x)+1e-4); vec2 f=fract(vQ)-.5; vec2 bw=f+vec2(dot(V,tg),V.y)/max(-dot(V,N),.22)*.34; float ins=step(max(abs(bw.x),abs(bw.y)),.5); room=mix(.4,1.,ins)*(.75+.5*step(.1,bw.x*(hq-.5)));' : ''}
          float cur=step(.72,fract(hq*13.)); diffuseColor.rgb=mix(diffuseColor.rgb*.45,mix(vec3(.02),vec3(.3,.25,.2),cur*.8)*room,.6); totalWin=(sk*(.3+.32*vT)*fr*1.25+uSunCol*sp*2.2)*win*(1.-.6*uNight); }
        diffuseColor.rgb*=1.-.22*uWet; } diffuseColor.rgb*=vCs;`,
      emissive: 'totalEmissiveRadiance+=totalWin; float on=step(.5,hq)*win; totalEmissiveRadiance+=on*uNight*mix(vec3(1.,.62,.28),vec3(.6,.8,1.),step(.86,hq))*(.22+.5*fract(hq*7.))*room; totalEmissiveRadiance+=lamp*vT*(.25+uNight*4.); if(vL<30.) totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.3)*uNight*.5*(1.-abs(vN.y))*exp(-max(vQ.y,0.)*.55); if(vL>9.5&&vL<30.) totalEmissiveRadiance+=diffuseColor.rgb*uNight*.8;',
    });

    this.leaf = SHARED.leaf;
    const sway = 'float sw=max(transformed.y-1.5,0.)*.012*(.4+uWind*1.6); vec3 ip=instanceMatrix[3].xyz; transformed.x+=sin(uTime*1.5+ip.x*.3+transformed.y*.4)*sw; transformed.z+=cos(uTime*1.2+ip.z*.3)*sw; transformed.y+=sin(uTime*3.1+ip.x+transformed.x*2.)*sw*.18;';
    const through = 'vec3 vd=viewToWorld(-normalize(vViewPosition)); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.25,1.1,.5)*uSunCol*pow(max(dot(vd,uSunDir),0.),3.)*.5*(1.-uCloud*.8)*(1.-uNight);';
    const tree = (far: boolean) => patch(new THREE.MeshLambertMaterial({ map: this.leaf, vertexColors: true, alphaTest: far ? 0 : 0.42, side: far ? THREE.FrontSide : THREE.DoubleSide }), { key: 'tree' + far + low, vHead: 'varying vec3 vI;', vBody: 'vI=instanceMatrix[3].xyz;' + (far ? '' : sway), fHead: 'varying vec3 vI;', color: `float tv=fract(vI.x*.37+vI.z*.21); diffuseColor.rgb*=mix(vec3(2.9,2.6,2.3),vec3(3.7,2.8,1.7),tv*tv)${low ? '' : '*(.72+.56*texture2D(uNoise,vI.xz*.13+vMapUv*2.).g)'}*(1.-.2*uWet)*vCs;`, emissive: through });
    this.tree = tree(false); this.treeFar = tree(true);
    // far trees: one upright picture each, turned to the camera. The instance colour carries brightness and which of the five kinds it is
    this.treeCard = patch(new THREE.MeshLambertMaterial({ map: SHARED.cards, alphaTest: 0.4 }), { key: 'card' + low, vHead: 'varying vec3 vI;', vBody: 'vI=instanceMatrix[3].xyz; vec2 side=normalize(vec2(cameraPosition.z-vI.z,vI.x-cameraPosition.x)); transformed=vec3(position.x*side.x,position.y,position.x*side.y); vMapUv.x=(vMapUv.x+floor(instanceColor.g*5.+.5))*.2; vColor.rgb=instanceColor.r*vec3(1.02,1.,.9);', fHead: 'varying vec3 vI;', color: 'float tv=fract(vI.x*.37+vI.z*.21); diffuseColor.rgb*=mix(vec3(2.9,2.6,2.3),vec3(3.7,2.8,1.7),tv*tv)*(1.-.2*uWet)*vCs;', emissive: through });
    this.grass = patch(new THREE.MeshLambertMaterial({ map: SHARED.grass, alphaTest: 0.4, side: THREE.DoubleSide }), { key: 'grass', vHead: 'varying float vH;', vBody: 'vH=uv.y; vec3 ip=instanceMatrix[3].xyz; float gu=texture2D(uNoise,ip.xz*.006+uTime*vec2(.03,.02)*(.4+uWind)).r-.5; transformed.x+=(sin(uTime*2.1+ip.x)*.07+gu*.5)*uv.y*(.4+uWind*2.);', fHead: 'varying float vH;', color: 'diffuseColor.rgb*=mix(vec3(.42,.36,.4),vec3(1.12,1.,1.3),vH);', emissive: through });
    this.puff = SHARED.puff; this.glow = SHARED.glow; this.own = [this.terrain, this.far, this.road, this.building, this.tree, this.treeFar, this.treeCard, this.grass, roads.uRoad.value, arr.uArr.value];
  }
  /** Frees programs and the large texture arrays. Call only when no chunk still uses this set. */
  dispose() { for (const o of this.own) o.dispose(); }
}
