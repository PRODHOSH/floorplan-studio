import * as THREE from 'three';
import './shaders.js';
import { U } from './shaders.js';
import * as M from './materials.js';
import { buildShell, shell, roomParts, passes, setCut, movers, setFloor } from './shell.js';
import * as L from './lighting.js';
import { makePost } from './post.js';
import { nav, initNav, tick, start } from './nav.js';
import { ROOMS, ROOM_IDS, roomAt, COLUMNS, OPENINGS, H, HW, HD, SCALE } from './plan.js';

export const app = { state: null, scene: new THREE.Scene(), items: new THREE.Group(), live: 0, frames: 0, onFrame: [], quality: 1 };
export async function init(canvas, state) {
  app.items.name = 'items';
  app.state = state; const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); if (!gl) throw new Error('nogl');
  const r = app.r = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false; r.transmissionResolutionScale = .7; M.setAniso(r.capabilities.getMaxAnisotropy());
  app.clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100); r.clippingPlanes = [app.clip];
  const { scene } = app; app.camera = new THREE.PerspectiveCamera(32, 1, .06, 130 * Math.max(1, SCALE)); app.camera.layers.enable(3); app.camera.layers.enable(4); app.camera.layers.enable(5);
  L.initSky(scene); L.initRoomShadows(); L.initLamps(scene); U.uNoise.value = M.tex('noise'); scene.add(buildShell(state), app.items); app.floors = [...ROOM_IDS.map((id) => roomParts[id].floor), ...passes];
  // soft shadow the model casts on the studio table in overview
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2 + 14, HD * 2 + 14).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 1 }, R: { value: ROOM_IDS.map((id) => new THREE.Vector4(ROOMS[id].cx, ROOMS[id].cz, ROOMS[id].w / 2 + .2, ROOMS[id].d / 2 + .2)) } }, vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec2 p; uniform float a; uniform vec4 R[' + ROOM_IDS.length + ']; float b( vec2 q, vec2 h, float r ){ vec2 d = abs( q ) - h; return 1. - smoothstep( - r * .35, r, length( max( d, 0. ) ) + min( max( d.x, d.y ), 0. ) ); } void main(){ float w = 0., t = 0.; for ( int i = 0; i < ' + ROOM_IDS.length + '; i ++ ) { w = max( w, b( p - R[ i ].xy - vec2( .25, .3 ), R[ i ].zw, 2.6 ) ); t = max( t, b( p - R[ i ].xy, R[ i ].zw, .35 ) ); } float s = w * .34 + t * .3; gl_FragColor = vec4( .10, .07, .045, s * a ); }' })); pad.position.y = -.232; pad.layers.set(5); pad.userData.noPick = true; scene.add(pad); app.pad = pad;
  app.mirror = new L.FloorMirror(); app.bounce = new L.Bounce(r, scene); app.bounce.onDone = () => { L.captureEnvs(r, scene); invalidate(); }; app.post = makePost(r, scene, app.camera);
  initNav(app.camera, canvas, invalidate); L.sky.month = state.month; L.setTime(state.hour); L.buildLamps(state); resize(); start(); return app;
}
export function resize() { const c = app.r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; const cap = app.quality === 0 ? 1 : Math.min(devicePixelRatio, 2) * (w * h > 1.7e6 ? .82 : 1); app.r.setPixelRatio(cap); app.camera.aspect = w / h; app.post.composer.setSize(w, h, false); app.mirror.size(w * cap, h * cap); app.w = w; app.h = h; app.camera.updateProjectionMatrix(); invalidate(); }
let dirty = 60, t0 = 0, raf = 0, shadowsDirty = true;
/** Something changed: redraw, and start averaging again. */
export function invalidate(n = 64) { dirty = Math.max(dirty, n); if (app.post) app.post.acc.n = 0; if (!raf && app.ready) raf = requestAnimationFrame(loop); }
export const shadows = () => { shadowsDirty = true; invalidate(); };
const near = (id) => ROOM_IDS.filter((k) => k !== id && ((ROOMS[k].joins || []).includes(id) || OPENINGS.some((o) => o.sill === 0 && ((o.room === id && o.to === k) || (o.to === id && o.room === k)))));
let relightT; /** Re-solve bounce light once changes calm down: one room and the ones it opens to, or everywhere. */
export function relight(first = null, wait = 220, passes = first ? 2 : 4) { shadows(); clearTimeout(relightT); relightT = setTimeout(() => { app.bounce.request(first ? [first, ...near(first)] : ROOM_IDS, passes, first); invalidate(); }, wait); }
export function relightNow(passes = 1) { drawShadows(); app.bounce.request(ROOM_IDS, passes); }
function drawShadows() { app.r.shadowMap.needsUpdate = true; L.renderRoomShadows(app.r, app.scene); shadowsDirty = false; }
/** Build all shaders at once on the driver's own threads, while the page stays alive. They are built for the off-screen buffer everything is drawn into. */
let warmRT; export function warm(ms = 30000) { const { r } = app; warmRT ??= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); const was = r.getRenderTarget(); r.setRenderTarget(warmRT); const jobs = [r.compileAsync(app.scene, app.camera).catch(() => {})]; r.setRenderTarget(was); return Promise.race([Promise.all(jobs), new Promise((k) => setTimeout(k, ms))]); }
export function begin() { app.ready = true; t0 = performance.now(); invalidate(); }
export function draw(dt = 1 / 60) {
  const { r, camera, post, scene } = app; r.info.reset(); if (shadowsDirty) drawShadows(); const s = L.sky.mat.uniforms; s.studio.value = nav.studio; app.clip.constant = nav.cut > H - .01 ? 100 : nav.cut; setCut(nav.cut); app.pad.visible = nav.studio > .01; app.pad.material.uniforms.a.value = nav.studio; camera.near = nav.mode === 'plan' && !nav.busy ? 6 * Math.min(1, SCALE) : .06; camera.updateProjectionMatrix();
  s.eye.value = 1; const outside = nav.mode === 'walk' && !nav.busy && ROOMS[roomAt(nav.pos.x, nav.pos.z, .1)]?.open; app.iris = (app.iris ?? 1) + ((outside ? .62 : 1) - (app.iris ?? 1)) * Math.min(1, dt * 5); // eyes adjust on a balcony
  s.studioCol.value.set('#d9d2c5').multiplyScalar(.9 * (.45 + .55 * L.sky.day) / L.sky.exposure);
  const si = L.sun.intensity, oc = U.uOutdoor.value.clone(); if (!app.bounce.busy) { L.sun.intensity *= 1 - .66 * nav.studio; } U.uOutdoor.value.multiplyScalar(1 - .2 * nav.studio);
  const n = post.acc.n; U.uJit.value.set((n * 5.588238) % 64, (n * 3.1) % 64); const v = camera.view, jx = halton(n % 32 + 1, 2) - .5, jy = halton(n % 32 + 1, 3) - .5; const keep = v ? { ...v } : null; if (keep) { camera.setViewOffset(keep.fullWidth, keep.fullHeight, keep.offsetX + jx, keep.offsetY + jy, keep.width, keep.height); } else camera.setViewOffset(app.w, app.h, jx, jy, app.w, app.h);
  if (post.ao.enabled) post.ao.configuration.accumulate = false; app.mirror.on = nav.mode === 'walk' || nav.busy || app.mirrorAlways; app.mirror.render(r, scene, camera, app.floors); post.grade.uniforms.get('exposure').value = L.sky.exposure * (app.expo ?? 1) * app.iris; post.haze.strength = app.state.haze * (1 - nav.studio); post.fin.uniforms.get('seed').value = n * .37; post.composer.render(dt); L.sun.intensity = si; U.uOutdoor.value.copy(oc); s.eye.value = 0;
  if (keep) camera.setViewOffset(keep.fullWidth, keep.fullHeight, keep.offsetX, keep.offsetY, keep.width, keep.height); else camera.clearViewOffset();
}
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
let skip = 0; // while light is being solved and nothing moves, spend the time on light instead of redrawing
function loop(t) {
  raf = 0; const dt = Math.min((t - t0) / 1000, .05) || .016; t0 = t; U.uTime.value += dt; const act = tick(dt); if (act) { app.post.acc.n = 0; dirty = Math.max(dirty, 64); } app.moving = act;
  if (app.bounce.busy) { const still = !act && !nav.busy && !app.live && app.post.acc.n > 2; app.bounce.step(act || nav.busy ? 3 : still ? 22 : 10); if (still && app.bounce.busy && ++skip % 12) { raf = requestAnimationFrame(loop); return; } app.post.acc.n = Math.min(app.post.acc.n, 3); dirty = Math.max(dirty, 64); }
  app.post.acc.max = app.live ? 10 : 64; for (const f of app.onFrame) f(dt, act); draw(dt); app.frames++; dirty--; if (dirty > 0 || app.live || act) raf = requestAnimationFrame(loop);
}
/** Things that are built in and stand on the floor inside rooms. */
export const structure = () => COLUMNS;
export { roomParts, movers, setFloor, L, M, nav, ROOMS, shell };
