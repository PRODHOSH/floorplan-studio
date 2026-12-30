import * as THREE from 'three';
import { LightProbeGridWebGL } from 'three/addons/lighting/LightProbeGridWebGL.js';
import { U, MAX_LIGHTS, ROWS } from './shaders.js';
import { ROOMS, ROOM_IDS, H, HW, HD, NORTH, LAT } from './plan.js';
import * as M from './materials.js';
import { rbox, cyl, at, build, mesh, lathe, tube, V } from './geo.js';

/* ---------------- sky and sun ---------------- */
const SKY = [ // hour, sun colour, sun strength, zenith, horizon, sky strength, exposure
  [6.2, '#ff9a5a', 1.2, '#5f7fa8', '#f3b58a', .55, 1.5], [7.5, '#ffc890', 5, '#6fa0d2', '#f7ddc0', 1.5, 1.12], [10, '#fff0da', 9.5, '#6ea9e2', '#e6eef4', 2.5, .86], [13, '#fff6ea', 10.5, '#69a6e4', '#e4eef6', 2.7, .82], [16, '#ffe6bf', 8.5, '#74a7d8', '#f1ead9', 2.2, .9],
  [17.7, '#ffab5e', 4.2, '#6d86b0', '#f8c08a', 1.1, 1.18], [18.6, '#ff7a3d', .6, '#3a4a78', '#d98468', .38, 1.28], [19.4, '#8fa4d8', .0, '#101a36', '#2b3558', .07, 1.14], [23, '#8fa4d8', .0, '#070c1c', '#131b33', .03, 1.16] ];
export const sky = { mat: null, mesh: null, exposure: 1, day: 1, month: 2, el: 0, az: 0 };
const REACH = Math.hypot(HW, HD, H / 2) + .5; // the sun's shadow covers the whole home
export const sun = new THREE.DirectionalLight('#fff', 8);
export function initSky(scene) {
  sky.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, k: { value: 1 }, sunDir: { value: V(0, 1, 0) }, sunCol: { value: new THREE.Color() }, studio: { value: 0 }, eye: { value: 0 }, studioCol: { value: new THREE.Color('#d9d2c5') } },
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1. ); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 zen, hor, sunDir, sunCol, studioCol; uniform float k, studio, eye;
      float hash( vec2 p ){ return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
      float soft( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( hash( i ), hash( i + vec2( 1, 0 ) ), f.x ), mix( hash( i + vec2( 0, 1 ) ), hash( i + 1. ), f.x ), f.y ); }
      float fbm( vec2 p ){ return soft( p ) * .5 + soft( p * 2.1 + 7. ) * .27 + soft( p * 4.3 + 3. ) * .15 + soft( p * 9.1 ) * .08; }
      // what the eye sees through a window: a calmer sky with thin clouds and hazy trees far away. The light in the rooms still comes from the plain sky above
      vec3 view( vec3 n, float h ){ vec3 c = mix( hor * vec3( .74, .84, .94 ), zen * vec3( .62, .8, 1. ), pow( clamp( h * 1.7 + .04, 0., 1. ), .6 ) ); float cl = smoothstep( .46, .78, fbm( n.xz / ( abs( h ) + .16 ) * 1.3 + 4. ) ) * smoothstep( .02, .22, h ); c = mix( c, hor * 1.12, cl * .6 );
        vec2 a = normalize( n.xz ); float far = .01 + .05 * fbm( a * 3.2 + 11. ) + .003 * fbm( a * 90. ), nearer = -.09 + .07 * fbm( a * 6. + 2. ) + .024 * fbm( a * 34. ); vec3 leaf = vec3( .19, .235, .12 ) * ( .35 + 1.3 * fbm( vec2( atan( a.y, a.x ) * 26., h * 60. ) ) );
        c = mix( c, mix( hor * vec3( .62, .74, .8 ), leaf, .3 ), smoothstep( .004, -.004, h - far ) ); c = mix( c, mix( hor * vec3( .6, .66, .6 ), leaf, .74 - .3 * smoothstep( -.3, -.04, h ) ), smoothstep( .004, -.004, h - nearer ) ); return c * .5; }
      void main(){ vec3 n = normalize( d ); float h = n.y; vec3 c = mix( hor, zen, pow( clamp( h * 1.25 + .06, 0., 1. ), .62 ) ); c = mix( c, hor * .82, smoothstep( .02, -.35, h ) ); if ( eye > .5 ) c = view( n, h ); float s = max( dot( n, sunDir ), 0. ); c += sunCol * ( pow( s, 24. ) * .10 + pow( s, 500. ) * .5 );
      vec3 st = studioCol * ( .92 + .10 * smoothstep( -.9, .5, h ) ); gl_FragColor = vec4( mix( c * k, st, studio ), 1. ); }` });
  sky.mesh = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), sky.mat); sky.mesh.frustumCulled = false; sky.mesh.renderOrder = -10; sky.mesh.userData.noPick = true; scene.add(sky.mesh);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const c = sun.shadow.camera; c.left = c.bottom = -REACH; c.right = c.top = REACH; c.near = 1; c.far = REACH * 4; c.layers.enable(1); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
}
const A = new THREE.Color(), B = new THREE.Color(); const mixc = (a, b, t, o) => o.copy(A.set(a)).lerp(B.set(b), t);
export function setTime(clock) {
  // where the sun really is for this latitude, month and hour. "north" in home.json turns the compass; with 0, north is up the page
  const lat = LAT * Math.PI / 180, dec = -23.44 * Math.PI / 180 * Math.cos(2 * Math.PI * ((sky.month - 1) * 30.4 + 25) / 365), ha = (clock - 12.1) * Math.PI / 12, se = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha), e = Math.cos(dec) * -Math.sin(ha), n = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(ha); sky.el = Math.asin(se) * 180 / Math.PI; sky.az = (Math.atan2(e, n) * 180 / Math.PI + 360) % 360;
  // colours follow the height of the sun, so long summer evenings and short winter days look right anywhere
  const up = Math.min(Math.max(sky.el, 0) / 50, 1), h = sky.el > 0 ? (clock < 12.1 ? 6.2 + up * 5.6 : 18.4 - up * 5.4) : 18.4 + Math.min(-sky.el / 8, 1) + Math.min(Math.max(-sky.el - 8, 0) / 8, 3.6);
  let i = 0; while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], t = THREE.MathUtils.clamp((h - a[0]) / (b[0] - a[0]), 0, 1), L = (k) => a[k] + (b[k] - a[k]) * t, u = sky.mat.uniforms;
  mixc(a[1], b[1], t, sun.color); sun.intensity = L(2); mixc(a[3], b[3], t, u.zen.value); mixc(a[4], b[4], t, u.hor.value); u.k.value = L(5); sky.exposure = L(6); sky.day = THREE.MathUtils.clamp(L(5) / 2.4, 0, 1);
  sun.position.set(n * Math.sin(NORTH) + e * Math.cos(NORTH), Math.max(se, .04), e * Math.sin(NORTH) - n * Math.cos(NORTH)).normalize(); u.sunDir.value.copy(sun.position); u.sunCol.value.copy(sun.color).multiplyScalar(sun.intensity * .4); sun.position.multiplyScalar(REACH * 2);
  U.uOutdoor.value.copy(u.hor.value).lerp(u.zen.value, .35).multiplyScalar(Math.max(u.k.value, .12) * 1.1);
}

/* ---------------- ceiling lights: everything hangs from the ceiling, nothing on the walls ---------------- */
export const FITTINGS = {
  surface: { name: 'Round surface light', note: 'simple and even', lm: 1 }, spots: { name: 'Surface spots', note: 'small cylinders, focused pools', lm: .62 }, linear: { name: 'Linear profile', note: 'long slim lines', lm: 1.15 }, serial: { name: 'Serial lights', note: 'festive string', lm: .14 },
};
const KELVIN = { 2700: '#ffca98', 3000: '#ffd5ab', 4000: '#ffe9d3', 5000: '#fff5ea', 6500: '#edf2ff' }; export const kelvin = (k) => KELVIN[k] || '#fff5ea';
export const lampGroup = {}; const lampRoot = new THREE.Group(); lampRoot.name = 'lamps';
export const initLamps = (scene) => { scene.add(lampRoot); };
export let extraLights = () => []; export const setExtraLights = (f) => { extraLights = f; };
export function buildLamps(state) {
  while (lampRoot.children.length) { const c = lampRoot.children[0]; lampRoot.remove(c); c.traverse((o) => o.geometry && o.geometry.dispose()); }
  const list = [];
  ROOM_IDS.forEach((id, ri) => {
    const R = ROOMS[id], H = R.h, L = state.rooms[id].light, g = new THREE.Group(), small = R.w * R.d < 5, on = L.on; const start = list.length; const col = new THREE.Color(kelvin(L.k)), area = R.w * R.d;
    const total = Math.sqrt(area) * 4.5 * L.level * FITTINGS[L.fit].lm * (small ? .9 : 1); const face = M.emissive(L.on ? '#' + col.getHexString() : '#8f8c86', on ? 5 * Math.pow(L.level, .5) + .4 : .55); const white = M.plastic('#f1efea', .4); const pts = [];
    const grid = (sx, sz) => { const nx = Math.max(1, Math.round(R.w / sx)), nz = Math.max(1, Math.round(R.d / sz)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) pts.push([R.cx + ((i + .5) / nx - .5) * R.w, R.cz + ((j + .5) / nz - .5) * R.d]); };
    const disc = (r, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(Math.PI / 2), face); m.position.y = y; return m; };
    if (L.fit === 'surface') { grid(small ? 4 : 1.95, small ? 4 : 2.35); for (const [x, z] of pts) { const k = new THREE.Group(); k.add(mesh(at(lathe([[.0, 0], [.098, 0], [.1, .004], [.1, .034], [.092, .04], [0, .04]]), 0, -.04, 0), white, { cast: false })); const glow = new THREE.Mesh(lathe([[0, -.043], [.07, -.0425], [.088, -.038], [.093, -.028]], 40), face); face.side = THREE.DoubleSide; k.add(glow); k.position.set(x, H, z); g.add(k); list.push([x, H - .09, z, ri, col, total / pts.length, 0]); } }
    if (L.fit === 'spots') { grid(small ? 1.1 : 1.05, small ? 1.3 : 1.3); for (const [x, z] of pts) { const k = new THREE.Group(); k.add(mesh(at(cyl(.042, .095, .042, 32), 0, -.095, 0), white, { cast: false }), disc(.034, -.0955)); k.position.set(x, H, z); g.add(k); } const n = Math.min(pts.length, 9), st = pts.length / n; for (let i = 0; i < n; i++) { const [x, z] = pts[Math.floor(i * st)]; list.push([x, H - .12, z, ri, col, total / n * 1.7, 2]); } }
    if (L.fit === 'linear') { const long = R.d > R.w, len = Math.max(R.w, R.d) * .74, n = small || Math.min(R.w, R.d) < 2.2 ? 1 : 2, off = Math.min(R.w, R.d) * .25; for (let i = 0; i < n; i++) { const o = n === 1 ? 0 : (i ? off : -off); const k = new THREE.Group(); k.add(mesh(at(rbox(.045, .03, len, .003), 0, -.03, 0), M.metal('black'), { cast: false })); const s = new THREE.Mesh(new THREE.PlaneGeometry(.032, len - .01).rotateX(Math.PI / 2), face); s.position.y = -.0315; k.add(s); k.position.set(R.cx + (long ? o : 0), H, R.cz + (long ? 0 : o)); k.rotation.y = long ? 0 : Math.PI / 2; g.add(k); const m = Math.max(2, Math.round(len / 1.4)); for (let j = 0; j < m; j++) { const q = ((j + .5) / m - .5) * len; list.push([k.position.x + (long ? 0 : q), H - .07, k.position.z + (long ? q : 0), ri, col, total / (n * m), 0]); } } }
    if (L.fit === 'serial') { const bulbs = [], inset = .07, per = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]; const wire = []; for (let s = 0; s < 4; s++) { const p = per[s], q = per[s + 1], x0 = R.cx + p[0] * (R.w / 2 - inset), z0 = R.cz + p[1] * (R.d / 2 - inset), x1 = R.cx + q[0] * (R.w / 2 - inset), z1 = R.cz + q[1] * (R.d / 2 - inset), len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / .13), sw = Math.max(1, Math.round(len / 1)); for (let i = 0; i < n; i++) { const t = i / n, sag = Math.sin((t * sw % 1) * Math.PI) * .13; const P = [x0 + (x1 - x0) * t, H - .05 - sag, z0 + (z1 - z0) * t]; bulbs.push(P); wire.push(P); } }
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.011, 10, 8), face, bulbs.length), m4 = new THREE.Matrix4(); bulbs.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(p[0], p[1] - .012, p[2]))); g.add(im, mesh(tube(wire, .0022, bulbs.length * 2, true), M.metal('black'), { cast: false })); for (const [a, b] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) list.push([R.cx + a * R.w * .32, H - .22, R.cz + b * R.d * .36, ri, col, total / 4, 1]); }
    if (!on) list.length = start; for (const e of extraLights(id)) list.push([...e.pos, ri, new THREE.Color(kelvin(e.k || 2700)), e.i, e.cone ?? 1]);
    U.uRLRange.value[ri].set(start, Math.min(list.length, MAX_LIGHTS)); g.traverse((o) => { o.layers.set(3); o.userData.pick = 'lamp'; o.userData.room = id; o.castShadow = false; }); lampGroup[id] = g; lampRoot.add(g);
    const mine = list.slice(start), c = mine.length ? mine.reduce((a, l) => [a[0] + l[0], a[1] + l[2]], [0, 0]).map((v) => v / mine.length) : [R.cx, R.cz];
    const spread = mine.length > 1 ? .55 : .24; U.uRSOrg.value[ri].set(c[0], H - .06, c[1], L.fit === 'spots' ? .3 : spread); const hx = Math.max(R.box.x1 - c[0], c[0] - R.box.x0) + .1, hz = Math.max(R.box.z1 - c[1], c[1] - R.box.z0) + .1; U.uRSExt.value[ri].set(hx / 2.6, hz / 2.6);
  });
  for (let i = 0; i < MAX_LIGHTS; i++) { const l = list[i]; if (l) { U.uRLPos.value[i].set(l[0], l[1], l[2], l[3]); U.uRLCol.value[i].set(l[4].r * l[5], l[4].g * l[5], l[4].b * l[5], l[6]); } else U.uRLPos.value[i].w = -1; }
  return list.length;
}

/* ---------------- one downward shadow map per room, packed four to a row ---------------- */
const TILE = 1024; let rsRT, rsMat, rsCam;
export function initRoomShadows() {
  rsRT = new THREE.WebGLRenderTarget(TILE * 4, TILE * ROWS, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); U.uRSMap.value = rsRT.texture;
  rsMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float vh; void main(){ vec4 p = vec4( position, 1. );\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n p = modelViewMatrix * p; vh = - p.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vh; void main(){ gl_FragColor = vec4( vh, 0., 0., 1. ); }' });
  rsCam = new THREE.PerspectiveCamera(); rsCam.matrixAutoUpdate = false; rsCam.matrixWorldAutoUpdate = false; rsCam.layers.set(2);
}
export function renderRoomShadows(r, scene) {
  const old = r.getRenderTarget(), ac = r.autoClear, bg = scene.background; scene.overrideMaterial = rsMat; r.autoClear = false; const cc = new THREE.Color(); r.getClearColor(cc); const ca = r.getClearAlpha(); r.setClearColor(new THREE.Color(60, 60, 60), 1); r.setRenderTarget(rsRT); r.clear();
  const sh = r.shadowMap.needsUpdate, clip = r.clippingPlanes; const saved = clip.map((p) => p.constant); clip.forEach((p) => { p.constant = 100; });
  ROOM_IDS.forEach((id, i) => { const o = U.uRSOrg.value[i], e = U.uRSExt.value[i], n = .1, f = 4; rsRT.viewport.set((i % 4) * TILE, Math.floor(i / 4) * TILE, TILE, TILE); rsRT.scissor.copy(rsRT.viewport); rsRT.scissorTest = true; r.setRenderTarget(rsRT);
    rsCam.projectionMatrix.set(1 / e.x, 0, 0, 0, 0, 1 / e.y, 0, 0, 0, 0, -(f + n) / (f - n), -2 * f * n / (f - n), 0, 0, -1, 0); rsCam.projectionMatrixInverse.copy(rsCam.projectionMatrix).invert(); rsCam.matrixWorldInverse.set(1, 0, 0, -o.x, 0, 0, 1, -o.z, 0, 1, 0, -o.y, 0, 0, 0, 1); rsCam.matrixWorld.copy(rsCam.matrixWorldInverse).invert(); r.render(scene, rsCam); });
  clip.forEach((p, i) => { p.constant = saved[i]; }); r.shadowMap.needsUpdate = sh; rsRT.scissorTest = false; scene.overrideMaterial = null; r.setClearColor(cc, ca); r.autoClear = ac; r.setRenderTarget(old);
}

/* ---------------- baked bounce light: probe grids per room in one 3D atlas ---------------- */
export class Bounce {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene; this.grids = ROOM_IDS.map((id) => { const R = ROOMS[id], g = new LightProbeGridWebGL(R.w, H, R.d, Math.max(2, Math.round(R.w / .85)), 4, Math.max(2, Math.round(R.d / .85))); g.position.set(R.cx, H / 2, R.cz); g.updateBoundingBox(); return g; });
    let w = 0, h = 0, d = 0; this.grids.forEach((g, i) => { U.uGIRes.value[i].set(g.resolution.x, g.resolution.y, g.resolution.z, w); U.uGIMin.value[i].copy(g.boundingBox.min); U.uGIMax.value[i].copy(g.boundingBox.max); g.off = w; w += g.resolution.x; h = Math.max(h, g.resolution.y); d = Math.max(d, 7 * (g.resolution.z + 2)); });
    this.atlas = new THREE.WebGL3DRenderTarget(w, h, d, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); U.uGI.value = this.atlas.texture; U.uGIDim.value.set(w, h, d); renderer.initRenderTarget(this.atlas);
    this.queue = []; this.total = 1; this.onDone = null; this.region = new THREE.Box3(); this.dst = V(0, 0, 0);
  }
  /** Ask for a fresh solution. rooms: which rooms to redo first. */
  request(rooms = ROOM_IDS, passes = 2, first = null) { const ids = first ? [first, ...rooms.filter((r) => r !== first)] : rooms; this.queue = []; for (let p = 0; p < passes; p++) for (const id of ids) { const i = ROOM_IDS.indexOf(id), g = this.grids[i], n = g.resolution.x * g.resolution.y * g.resolution.z, step = 12; for (let s = 0; s < n; s += step) this.queue.push({ i, s, c: Math.min(step, n - s), last: s + step >= n }); } this.total = this.queue.length; }
  get busy() { return this.queue.length > 0; }
  step(budgetMs = 9) {
    if (!this.queue.length) return; const t0 = performance.now(), clip = this.r.clippingPlanes, saved = clip.map((p) => p.constant), st = sky.mat.uniforms.studio.value, mo = U.uMirrorOn.value; clip.forEach((p) => { p.constant = 100; }); sky.mat.uniforms.studio.value = 0; U.uMirrorOn.value = 0; const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping;
    const furn = this.scene.getObjectByName('items')?.children || [];
    do { const q = this.queue.shift(), g = this.grids[q.i], id = ROOM_IDS[q.i]; for (const f of furn) f.visible = !f.userData.room || f.userData.room === id; g.bake(this.r, this.scene, { cubemapSize: 16, near: .04, far: 60, start: q.s, count: q.c, pass: 0 });
      if (q.last) { this.region.min.set(0, 0, 0); this.region.max.set(g._renderTarget.width, g._renderTarget.height, g._renderTarget.depth); this.dst.set(g.off, 0, 0); this.r.copyTextureToTexture(g._renderTarget.texture, this.atlas.texture, this.region, this.dst); U.uGIOn.value = 1; }
    } while (this.queue.length && performance.now() - t0 < budgetMs);
    for (const f of furn) f.visible = true; clip.forEach((p, i) => { p.constant = saved[i]; }); sky.mat.uniforms.studio.value = st; U.uMirrorOn.value = mo; this.r.toneMapping = tm; this.r.shadowMap.needsUpdate = true; if (!this.queue.length && this.onDone) this.onDone();
  }
}
/* ---------------- a reflection cube per room ---------------- */
let cubeRT, cubeCam, pmrem; const envRT = {};
const envTools = (r, scene) => { if (!cubeCam) { cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); cubeCam = new THREE.CubeCamera(.05, 60, cubeRT); cubeCam.layers.enable(3); cubeCam.children.forEach((c) => { c.layers.mask = cubeCam.layers.mask; }); pmrem = new THREE.PMREMGenerator(r); scene.add(cubeCam); } };
/** Plain stand-in reflections, so every shader is built once in its final form instead of again when the real ones arrive. */
export function primeEnvs(r, scene) { envTools(r, scene); for (const id of ROOM_IDS) { envRT[id] = pmrem.fromCubemap(cubeRT.texture); M.setRoomEnv(id, envRT[id].texture); } }
export function captureEnvs(r, scene, ids = ROOM_IDS) {
  envTools(r, scene);
  const clip = r.clippingPlanes, saved = clip.map((p) => p.constant), st = sky.mat.uniforms.studio.value, mo = U.uMirrorOn.value; clip.forEach((p) => { p.constant = 100; }); sky.mat.uniforms.studio.value = 0; U.uMirrorOn.value = 0; const tm = r.toneMapping, ac = r.autoClear; r.toneMapping = THREE.NoToneMapping; r.autoClear = true; // the effects chain switches clearing off
  for (const id of ids) { cubeCam.position.copy(M.roomEnv[id].box.uBoxPos.value); cubeCam.update(r, scene); const t = pmrem.fromCubemap(cubeRT.texture), old = envRT[id]; envRT[id] = t; M.setRoomEnv(id, t.texture); if (old) old.dispose(); }
  clip.forEach((p, i) => { p.constant = saved[i]; }); sky.mat.uniforms.studio.value = st; U.uMirrorOn.value = mo; r.toneMapping = tm; r.autoClear = ac;
}

/* ---------------- live floor mirror ---------------- */
export class FloorMirror {
  constructor() { this.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 }); this.cam = new THREE.PerspectiveCamera(); this.cam.layers.enable(3); U.uMirror.value = this.rt.texture; this.on = true; this.q = new THREE.Vector4(); this.pl = new THREE.Plane(); }
  size(w, h) { this.rt.setSize(Math.max(8, w >> 1), Math.max(8, h >> 1)); }
  render(r, scene, camera, floors) {
    if (!this.on || camera.position.y < .05) { U.uMirrorOn.value = 0; return; } const c = this.cam; camera.updateMatrixWorld(); const e = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), look = V(0, 0, -1).applyQuaternion(camera.quaternion).add(e), up = V(0, 1, 0).applyQuaternion(camera.quaternion);
    e.y *= -1; look.y *= -1; up.y *= -1; c.position.copy(e); c.up.copy(up).negate(); c.up.set(up.x, up.y, up.z); c.lookAt(look); c.near = camera.near; c.far = camera.far; c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix);
    U.uMirrorMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // oblique near plane so nothing below the floor shows
    this.pl.setFromNormalAndCoplanarPoint(V(0, 1, 0), V(0, .003, 0)).applyMatrix4(c.matrixWorldInverse); const p = this.pl, P = c.projectionMatrix.elements, q = this.q; const k = new THREE.Vector4(p.normal.x, p.normal.y, p.normal.z, p.constant); q.x = (Math.sign(k.x) + P[8]) / P[0]; q.y = (Math.sign(k.y) + P[9]) / P[5]; q.z = -1; q.w = (1 + P[10]) / P[14]; k.multiplyScalar(2 / k.dot(q)); P[2] = k.x; P[6] = k.y; P[10] = k.z + 1; P[14] = k.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const vis = floors.map((f) => f.visible); floors.forEach((f) => { f.visible = false; }); const old = r.getRenderTarget(), tm = r.toneMapping, sh = r.shadowMap.needsUpdate; r.toneMapping = THREE.NoToneMapping; r.shadowMap.needsUpdate = false; U.uMirrorOn.value = 0; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(old); r.toneMapping = tm; r.shadowMap.needsUpdate = sh; floors.forEach((f, i) => { f.visible = vis[i]; }); U.uMirrorOn.value = 1;
  }
}
