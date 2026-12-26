import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

/**
 * Contact shading from the depth buffer in one pass: eight samples on a rotated spiral, no blur pass, no extra scene render.
 * Only used where post-processing already runs, so phones on the lower presets never pay for it.
 */
export class AmbientOcclusionPass extends Pass {
  private mat: any; private q: any;
  constructor(private cam: any) {
    super(); this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, pr: { value: new THREE.Vector4() }, nf: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D tC,tD; uniform vec2 px,nf; uniform vec4 pr;
      float vz(vec2 p){ float d=texture2D(tD,p).r; return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); }
      vec3 pos(vec2 p){ float z=vz(p); return vec3((p*2.-1.)*pr.xy*z,-z); }
      void main(){ vec4 c=texture2D(tC,u); vec3 P=pos(u); float z=-P.z; if(z>140.){ gl_FragColor=c; return; }
        vec3 N=normalize(cross(dFdx(P),dFdy(P))); float r=.75; float R=min(r/(z*pr.y*2.),.09); float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, o=0.;
        for(int i=0;i<8;i++){ float t=(float(i)+.5)/8.; vec2 q=u+vec2(cos(a),sin(a)*pr.w)*R*t; a+=2.399963; vec3 v=pos(q)-P; float l=dot(v,v); o+=max(dot(v,N)-.018*z*.12-.012,0.)/(l+.02)*smoothstep(r*r*3.,0.,l); }
        float ao=clamp(1.-o*.26,.32,1.); ao=mix(ao,1.,smoothstep(60.,140.,z)); float lum=dot(c.rgb,vec3(.3,.55,.15)); ao=mix(ao,1.,smoothstep(1.2,3.,lum)); gl_FragColor=vec4(c.rgb*ao,c.a); }` }); this.q = new FullScreenQuad(this.mat); this.needsSwap = true;
  }
  render(gl: any, write: any, read: any) { const m = this.mat.uniforms, c = this.cam; m.tC.value = read.texture; m.tD.value = read.depthTexture; const t = Math.tan((c.fov * Math.PI) / 360); m.pr.value.set(t * c.aspect, t, 0, c.aspect); m.nf.value.set(c.near, c.far); gl.setRenderTarget(this.renderToScreen ? null : write); this.q.render(gl); }
  dispose() { this.mat.dispose(); this.q.dispose(); }
}
