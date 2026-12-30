import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect, SMAAEffect, Effect, BlendFunction, Pass } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { U } from './shaders.js';
import { sun } from './lighting.js';

/* Sun shafts: march from the eye to each surface and ask the sun shadow map which air is lit. */
class HazePass extends Pass {
  constructor(camera) {
    super('Haze'); this.needsSwap = true; this.needsDepthTexture = true; this.cam = camera; this.strength = .5;
    this.fullscreenMaterial = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tIn: { value: null }, tDepth: { value: null }, tSun: { value: null }, invP: { value: new THREE.Matrix4() }, camW: { value: new THREE.Matrix4() }, sunM: { value: new THREE.Matrix4() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() }, k: { value: 0 }, uJit: U.uJit, uTime: U.uTime, lo: { value: new THREE.Vector3(-5.35, 0, -5.7) }, hi: { value: new THREE.Vector3(5.35, 2.9, 5.7) } },
      vertexShader: 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4( position.xy, 1., 1. ); }',
      fragmentShader: `precision highp float; precision highp sampler2DShadow; varying vec2 v; uniform sampler2D tIn, tDepth; uniform sampler2DShadow tSun; uniform mat4 invP, camW, sunM; uniform vec3 sunC, sunD, lo, hi; uniform float k, uTime; uniform vec2 uJit;
        float n3( vec3 p ) { return sin( p.x * 2.1 + sin( p.y * 3.3 + uTime * .1 ) ) * sin( p.z * 1.9 + p.y * 2.3 - uTime * .07 ); }
        void main(){ vec4 c = texture2D( tIn, v ); if ( k > .001 ) { float d = texture2D( tDepth, v ).r; vec4 q = invP * vec4( v * 2. - 1., d * 2. - 1., 1. ); vec3 e = ( camW * vec4( 0., 0., 0., 1. ) ).xyz, p = ( camW * vec4( q.xyz / q.w, 1. ) ).xyz, r = p - e; float L = length( r ); r /= L;
          vec3 a = ( lo - e ) / r, b = ( hi - e ) / r, mn = min( a, b ), mx = max( a, b ); float t0 = max( max( max( mn.x, mn.y ), mn.z ), 0. ), t1 = min( min( min( mx.x, mx.y ), mx.z ), L ); if ( t1 > t0 ) {
          float s = ( t1 - t0 ) / 26., j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy + uJit, vec2( .06711056, .00583715 ) ) ) ), acc = 0.; for ( int i = 0; i < 26; i ++ ) { vec3 w = e + r * ( t0 + ( float( i ) + j ) * s ); vec4 m = sunM * vec4( w, 1. ); acc += texture( tSun, vec3( m.xy, m.z - .0008 ) ) * ( 1. + .35 * n3( w * 1.6 ) ); }
          float g = .55, mu = dot( r, sunD ), ph = ( 1. - g * g ) / pow( 1. + g * g - 2. * g * mu, 1.5 ) * .35 + .3; c.rgb += sunC * acc * s * ph * k; } } gl_FragColor = c; }` });
  }
  setDepthTexture(t) { this.fullscreenMaterial.uniforms.tDepth.value = t; }
  render(r, inp, out) { const u = this.fullscreenMaterial.uniforms, sm = sun.shadow.map; u.tIn.value = inp.texture; u.k.value = sm && sun.intensity > .05 ? this.strength * .011 : 0; if (sm) u.tSun.value = sm.depthTexture; u.invP.value.copy(this.cam.projectionMatrixInverse); u.camW.value.copy(this.cam.matrixWorld); u.sunM.value.copy(sun.shadow.matrix); u.sunC.value.copy(sun.color).multiplyScalar(sun.intensity); u.sunD.value.copy(sun.position).normalize(); r.setRenderTarget(this.renderToScreen ? null : out); r.render(this.scene, this.camera); }
}
/* When the camera rests, average many slightly shifted frames: soft shadows, haze and edges settle to a clean photo. */
class AccumPass extends Pass {
  constructor() { super('Accum'); this.needsSwap = true; this.n = 0; const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.a = new THREE.WebGLRenderTarget(4, 4, o); this.b = this.a.clone(); this.max = 48;
    this.fullscreenMaterial = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tNew: { value: null }, tOld: { value: null }, w: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4( position.xy, 1., 1. ); }', fragmentShader: 'varying vec2 v; uniform sampler2D tNew, tOld; uniform float w; void main(){ vec3 a = min( max( texture2D( tNew, v ).rgb, 0. ), vec3( 60. ) ); if ( w > .999 ) gl_FragColor = vec4( a, 1. ); else gl_FragColor = vec4( mix( texture2D( tOld, v ).rgb, a, w ), 1. ); }' }); }
  setSize(w, h) { this.a.setSize(w, h); this.b.setSize(w, h); this.n = 0; }
  render(r, inp, out) { const u = this.fullscreenMaterial.uniforms; u.tNew.value = inp.texture; u.tOld.value = this.a.texture; u.w.value = 1 / Math.min(this.n + 1, this.max); this.n++; r.setRenderTarget(this.b); r.render(this.scene, this.camera); u.tNew.value = this.b.texture; u.w.value = 1; r.setRenderTarget(this.renderToScreen ? null : out); r.render(this.scene, this.camera); [this.a, this.b] = [this.b, this.a]; }
}
class GradeEffect extends Effect { constructor() { super('Grade', `uniform float exposure; void mainImage( const in vec4 c, const in vec2 uv, out vec4 o ) { o = vec4( c.rgb * exposure, c.a ); }`, { blendFunction: BlendFunction.NORMAL, uniforms: new Map([['exposure', new THREE.Uniform(1)]]) }); } }
class FinishEffect extends Effect { constructor() { super('Finish', `uniform float seed; void mainImage( const in vec4 c, const in vec2 uv, out vec4 o ) { vec3 k = c.rgb; float l = dot( k, vec3( .2126, .7152, .0722 ) ); k = mix( vec3( l ), k, .94 ); float g = fract( sin( dot( uv * resolution + seed, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5; o = vec4( k + g * .010, c.a ); }`, { blendFunction: BlendFunction.NORMAL, uniforms: new Map([['seed', new THREE.Uniform(0)]]) }); } }

export function makePost(renderer, scene, camera) {
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 }); composer.addPass(new RenderPass(scene, camera));
  const ao = new N8AOPostPass(scene, camera, 100, 100); Object.assign(ao.configuration, { aoRadius: .55, distanceFalloff: .6, intensity: 2.1, color: new THREE.Color('#1a120b'), gammaCorrection: false, halfRes: false, aoSamples: 16, denoiseSamples: 6, denoiseRadius: 8, transparencyAware: false, accumulate: false }); composer.addPass(ao);
  const haze = new HazePass(camera); composer.addPass(haze); const acc = new AccumPass(); composer.addPass(acc);
  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.15, luminanceSmoothing: .35, intensity: .55, radius: .72 }), grade = new GradeEffect(), tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }), vig = new VignetteEffect({ offset: .32, darkness: .32 }), fin = new FinishEffect();
  composer.addPass(new EffectPass(camera, bloom, grade, tone, vig, fin)); composer.addPass(new EffectPass(camera, new SMAAEffect())); return { composer, ao, haze, acc, bloom, grade, vig, fin };
}
