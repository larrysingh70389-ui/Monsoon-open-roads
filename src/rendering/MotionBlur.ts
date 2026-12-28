import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/** Streaks towards the edges of the screen at speed. The road ahead and the car stay sharp; below 70 km/h the pass is skipped altogether. */
export function motionBlurPass() {
  const pass = new ShaderPass({ name: 'MotionBlur', uniforms: { tDiffuse: { value: null }, uK: { value: 0 }, uF: { value: new THREE.Vector2(0.5, 0.56) }, uA: { value: 2 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uK,uA; uniform vec2 uF; void main(){ vec2 d=vUv-uF; vec2 q=d*vec2(uA*.62,1.); float r=length(q); float k=uK*smoothstep(.26,.95,r); vec2 car=(vUv-vec2(.5,.28))*vec2(uA*2.,2.6); k*=smoothstep(.55,1.1,length(car)); vec4 c=texture2D(tDiffuse,vUv); if(k>.0005){ vec2 s=d*k; float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5; for(int i=1;i<6;i++) c+=texture2D(tDiffuse,vUv-s*(float(i)+j)/5.); c/=6.; } gl_FragColor=c; }` });
  pass.enabled = false; return pass;
}
/** 0 below 70 km/h, 1 at 250. */
export const blurAmount = (kmh: number) => Math.min(1, Math.max(0, (kmh - 70) / 180));
