import * as THREE from 'three';
import { buildingLayers, grassTexture, leafTexture, noiseTexture, puffTexture, roadLayers } from './Textures';

/** Uniforms shared by reference across every world material. */
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uWind: { value: 0.3 },
  uSky: { value: new THREE.Color(0x88bbdd) }, uHor: { value: new THREE.Color(0xccddee) }, uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.2) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uNoise: { value: null as any }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) },
};
const COMMON = `uniform float uTime,uNight,uWet,uRain,uWind; uniform vec3 uSky,uHor,uSunDir,uSunCol; uniform sampler2D uNoise;\n`;
type Patch = { vHead?: string; vBody?: string; vNormal?: string; fHead?: string; color?: string; rough?: string; emissive?: string; normal?: string; uniforms?: any; key: string };
function patch(m: any, p: Patch) {
  m.onBeforeCompile = (s: any) => {
    Object.assign(s.uniforms, U, p.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + COMMON + (p.vHead || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (p.vBody || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON + (p.fHead || ''))
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + (p.color || ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (p.rough || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (p.normal || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (p.emissive || ''));
  };
  m.customProgramCacheKey = () => p.key; return m;
}

/** Small textures that do not depend on the quality level: made once, never freed. */
let SHARED: { noise: any; leaf: any; grass: any; puff: any } | null = null;
export class Materials {
  terrain: any; far: any; road: any; building: any; tree: any; treeFar: any; grass: any; water: any; puff: any; leaf: any;
  private own: any[] = [];
  constructor(level: number, aniso: number) {
    SHARED ||= { noise: noiseTexture(256), leaf: leafTexture(), grass: grassTexture(), puff: puffTexture() }; U.uNoise.value = SHARED.noise; const low = level < 2;
    const pbr = level >= 2, tex = level < 2 ? 256 : 512;

    const terrain = (far: boolean) => patch(new THREE.MeshLambertMaterial({}), {
      key: 'terrain' + far + low, uniforms: far ? { uHole: U.uHole } : {},
      vHead: 'attribute vec4 mixw; varying vec4 vMix; varying vec3 vW; varying vec3 vN;', vBody: 'vMix=mixw; vW=position+(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vN=normal;',
      fHead: `varying vec4 vMix; varying vec3 vW; varying vec3 vN; ${far ? 'uniform vec4 uHole;' : ''} float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}`,
      color: `${far ? 'if(vW.x>uHole.x&&vW.x<uHole.y&&vW.z>uHole.z&&vW.z<uHole.w) discard;' : ''}
        vec4 nA=texture2D(uNoise,vW.xz*.0021), nB=texture2D(uNoise,vW.xz*.021), nC=${low ? 'nB.brga' : 'texture2D(uNoise,vW.xz*.17)'};
        float up=vN.y; vec3 g=mix(vec3(.052,.125,.018),vec3(.135,.215,.032),smoothstep(.3,.7,nA.r));
        g=mix(g,vec3(.2,.2,.055),smoothstep(.52,.78,nA.g)*.45*(1.-vMix.a)); g=mix(g,vec3(.024,.082,.016),vMix.a*.72); g*=.42+.62*nB.g+.62*nC.b; g=mix(g,vec3(dot(g,vec3(.33))),.12);
        if(vMix.r>.02){ vec2 p=mat2(.94,.34,-.34,.94)*vW.xz/vec2(64.,46.); vec2 c=floor(p),f=fract(p); float q=h21(c+7.); vec3 fc=q<.42?vec3(.15,.33,.035):q<.6?vec3(.36,.29,.075):q<.78?vec3(.075,.21,.03):vec3(.17,.095,.05);
          float rows=.82+.26*sin((q>.5?f.x:f.y)*(q>.5?92.:70.)); vec2 e=min(f,1.-f)*vec2(64.,46.); float bund=smoothstep(.9,2.1,min(e.x,e.y)); fc*=rows*(.75+.5*nB.g); g=mix(g,mix(vec3(.13,.15,.045),fc,bund),vMix.r); }
        vec3 rock=mix(vec3(.12,.075,.05),vec3(.2,.105,.06),nB.r)*(.5+.9*${low ? 'nA.b' : 'texture2D(uNoise,vec2(vW.x+vW.z,vW.y*1.7)*.03).g'});
        float s=smoothstep(.84,.66,up+(nB.g-.5)*.16); g=mix(g,rock,s);
        vec3 sand=mix(vec3(.52,.4,.24),vec3(.62,.5,.32),nB.g)*(.86+.2*nC.b); float sd=(1.-smoothstep(2.6,4.6,vW.y+(nB.g-.5)*2.2))*step(vW.x,-1900.); sand*=mix(.5,1.,smoothstep(.1,1.3,vW.y)); g=mix(g,sand,sd);
        vec3 dirt=mix(vec3(.2,.115,.062),vec3(.27,.17,.1),nC.b)*(.7+.5*nB.g); g=mix(g,dirt,vMix.b*smoothstep(.2,.55,nB.g+vMix.b*.4)*(1.-sd));
        vec2 t=abs(fract(vW.xz*.42)-.5); vec3 pave=vec3(.23,.205,.17)*(.62+.42*nB.g+.2*nC.b)*(1.-.1*smoothstep(.465,.49,max(t.x,t.y))); g=mix(g,pave,vMix.g);
        g*=1.-.28*uWet; diffuseColor.rgb=g;`,
    });
    this.terrain = terrain(false); this.far = terrain(true);

    const roads = { uRoad: { value: roadLayers(tex, aniso) } }, R = pbr ? new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, transparent: false, envMapIntensity: 0.9 }) : new THREE.MeshLambertMaterial({});
    R.alphaTest = 0.4; R.polygonOffset = true; R.polygonOffsetFactor = -1; R.polygonOffsetUnits = -1;
    this.road = patch(R, {
      key: 'road' + pbr, uniforms: roads, vHead: 'attribute vec3 rd; varying vec3 vR; varying vec3 vW;', vBody: 'vR=rd; vW=position;',
      fHead: 'uniform mediump sampler2DArray uRoad; varying vec3 vR; varying vec3 vW; float wetK=0.; float pud=0.;',
      color: `float ly=floor(vR.z); vec4 rt=texture(uRoad,vec3(vR.x,vR.y/12.,ly)); vec4 n1=texture2D(uNoise,vW.xz*.013),n2=texture2D(uNoise,vW.xz*.09);
        diffuseColor=vec4(rt.rgb*(.72+.42*n1.g+.12*n2.b),rt.a); float tar=step(.5,abs(ly-4.));
        pud=uWet*tar*smoothstep(.56,.66,n1.r+uWet*.09)*step(.5,1.); wetK=uWet*(tar*.75+.25); diffuseColor.rgb*=1.-.45*wetK-.2*pud;`,
      rough: 'roughnessFactor=mix(roughnessFactor,.34,wetK); roughnessFactor=mix(roughnessFactor,.04,pud);',
      normal: pbr ? 'if(uRain>.05){ vec2 rp=vW.xz*.55; float rr=texture2D(uNoise,rp+uTime*vec2(.31,.17)).b-texture2D(uNoise,rp-uTime*vec2(.21,.27)).b; normal=normalize(normal+vec3(rr,0.,-rr)*.16*pud*uRain); }' : '',
      emissive: `float lit=fract(vR.z)*2.; if(lit>1.&&uNight>.02){ float m=mod(vR.y-30.,72.); float a=min(abs(m),72.-abs(m)); float b=abs(m-36.); vec2 q1=vec2((vR.x-.93)*14.,a),q2=vec2((vR.x-.07)*14.,b); float pool=exp(-dot(q1,q1)/110.)+exp(-dot(q2,q2)/110.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.34)*pool*3.2*uNight; }`
        + (pbr ? '' : 'vec3 vd=normalize(vViewPosition); totalEmissiveRadiance+=uHor*wetK*(.05+pud*.3)*pow(1.-max(dot(vd,normal),0.),3.);'),
    });

    const arr = { uArr: { value: buildingLayers(level < 1 ? 128 : 256, aniso) } };
    this.building = patch(new THREE.MeshLambertMaterial({}), {
      key: 'building', uniforms: arr, vHead: 'attribute vec3 tint; attribute float layer; varying vec3 vT; varying float vL; varying vec2 vQ; varying vec3 vN; varying vec3 vW;', vBody: 'vT=tint*tint; vL=layer; vQ=uv; vN=normal; vW=position;',
      fHead: 'uniform mediump sampler2DArray uArr; varying vec3 vT; varying float vL; varying vec2 vQ; varying vec3 vN; varying vec3 vW; float win=0.; float lamp=0.; float hq=0.;',
      color: `float ly=floor(vL+.5); if(ly>30.5){ lamp=1.; diffuseColor.rgb=vec3(.7); } else { vec4 t=texture(uArr,vec3(vQ,ly)); float vary=texture2D(uNoise,vW.xz*.011+vW.y*.013).g; diffuseColor.rgb=vT*t.rgb*(.82+.36*vary); win=1.-smoothstep(.3,.7,t.a); vec2 c=floor(vQ)+floor(vW.xz*.06); hq=fract(sin(dot(c,vec2(12.98,78.23)))*43758.5);
        if(win>.01){ vec3 r=reflect(normalize(vW-cameraPosition),normalize(vN+.001)); vec3 sk=mix(uHor,uSky,clamp(r.y*1.6+.2,0.,1.)); float sp=pow(max(dot(r,uSunDir),0.),60.); diffuseColor.rgb=mix(diffuseColor.rgb*.45,vec3(0.),.2); totalWin=(sk*(.32+.3*vT)+uSunCol*sp*1.5)*win*(1.-.6*uNight); } diffuseColor.rgb*=1.-.2*uWet; }`,
      emissive: 'totalEmissiveRadiance+=totalWin; float on=step(.52,hq)*win; totalEmissiveRadiance+=on*uNight*mix(vec3(1.,.66,.3),vec3(.6,.8,1.),step(.86,hq))*(.25+.45*fract(hq*7.)); totalEmissiveRadiance+=lamp*vT*(.25+uNight*4.); if(vL>9.5&&vL<30.) totalEmissiveRadiance+=diffuseColor.rgb*uNight*.8;',
    });
    const ob = this.building.onBeforeCompile; this.building.onBeforeCompile = (s: any) => { ob(s); s.fragmentShader = s.fragmentShader.replace('float hq=0.;', 'float hq=0.; vec3 totalWin=vec3(0.);'); };

    this.leaf = SHARED.leaf;
    const sway = 'float sw=max(transformed.y-1.5,0.)*.012*(.4+uWind*1.6); vec3 ip=instanceMatrix[3].xyz; transformed.x+=sin(uTime*1.5+ip.x*.3+transformed.y*.4)*sw; transformed.z+=cos(uTime*1.2+ip.z*.3)*sw;';
    const tree = (far: boolean) => patch(new THREE.MeshLambertMaterial({ map: this.leaf, vertexColors: true, alphaTest: far ? 0 : 0.42, side: far ? THREE.FrontSide : THREE.DoubleSide }), { key: 'tree' + far, vBody: far ? '' : sway, color: 'diffuseColor.rgb*=1.55*(1.-.18*uWet);' });
    this.tree = tree(false); this.treeFar = tree(true);
    this.grass = patch(new THREE.MeshLambertMaterial({ map: SHARED.grass, alphaTest: 0.4, side: THREE.DoubleSide }), { key: 'grass', vBody: 'vec3 ip=instanceMatrix[3].xyz; transformed.x+=sin(uTime*2.1+ip.x)*.09*uv.y*(.5+uWind*2.);' });
    this.puff = SHARED.puff; this.own = [this.terrain, this.far, this.road, this.building, this.tree, this.treeFar, this.grass, roads.uRoad.value, arr.uArr.value];
  }
  /** Frees programs and the large texture arrays. Call only when no chunk still uses this set. */
  dispose() { for (const o of this.own) o.dispose(); }
}
