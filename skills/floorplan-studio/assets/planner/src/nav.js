// Three ways to look at the home, one camera: overview (orbit), plan (straight down), walk (eye height).
import * as THREE from 'three';
import gsap from 'gsap';
import { ROOMS, OPENINGS, DOORWAYS, JOINS, MAIN_ROOM, roomAt, H, HW, HD, SCALE, X, Z, FT, PLAN } from './plan.js';
const { clamp, damp, degToRad: rad } = THREE.MathUtils;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const nav = { mode: 'overview', cut: 2.14, busy: false, yaw: 0, pitch: 0, pos: new THREE.Vector3(), orbit: { t: new THREE.Vector3(0, .4, .2), az: -.52, el: .98, d: 17 }, plan: { x: 0, z: 0, d: 62 }, keys: new Set(), vel: new THREE.Vector3(), solids: () => [], tall: () => [], things: () => [], studio: 1, onMode: () => {}, moved: false, goal: null, side: 0 };
let cam, dom, wake; const tgt = { az: -.52, el: .98, d: 17, t: new THREE.Vector3(0, .4, .2), yaw: 0, pitch: 0, px: 0, pz: 0, pd: 62 };
const FOV = { overview: 32, plan: 13, walk: 52 };
const E = new THREE.Euler(0, 0, 0, 'YXZ');
/** Shift the picture so the home stays centred in the space the side panel leaves free. */
export function setInset(px, w, h) { nav.side = px; cam.setViewOffset(w, h, (px - (w > 900 ? 190 : 0)) / 2, px || w > 900 ? 0 : h * .22, w, h); }
export function initNav(camera, el, wakeFn) {
  cam = camera; dom = el; wake = wakeFn; const ptr = new Map(); let pinch = 0;
  el.addEventListener('pointerdown', (e) => { if (nav.lock) return; ptr.set(e.pointerId, [e.clientX, e.clientY, e.button]); nav.moved = false; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { const p = ptr.get(e.pointerId); if (!p || nav.lock || nav.busy) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (!nav.moved && Math.hypot(dx, dy) < 4) return; nav.moved = true; p[0] = e.clientX; p[1] = e.clientY; const h = el.clientHeight;
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom((pinch - q) * 2.4); pinch = q; pan(dx / 2, dy / 2); wake(); return; }
    if (nav.mode === 'walk') { tgt.yaw += dx / h * 1.9; tgt.pitch = clamp(tgt.pitch + dy / h * 1.6, -1.25, 1.25); } else if (nav.mode === 'plan' || p[2] === 2 || e.shiftKey) pan(dx, dy); else { tgt.az -= dx / h * 3; tgt.el = clamp(tgt.el + dy / h * 2.2, .28, 1.5); } wake(); });
  const up = (e) => { ptr.delete(e.pointerId); pinch = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('wheel', (e) => { e.preventDefault(); if (nav.busy) return; if (nav.mode === 'walk') { if (e.ctrlKey) return; const f = new THREE.Vector3(-Math.sin(tgt.yaw), 0, -Math.cos(tgt.yaw)), s = clamp(-e.deltaY, -60, 60) * .006; move(f.x * s - f.z * clamp(e.deltaX, -40, 40) * .003 * -1, f.z * s); nav.goal = null; } else zoom(e.deltaY * (e.ctrlKey ? 4 : 1)); wake(); }, { passive: false });
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) || nav.lockKeys) return; const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && nav.mode === 'walk') { if (nav.held && k.startsWith('arrow')) return; if (document.activeElement && document.activeElement !== document.body && k.startsWith('arrow') && document.activeElement !== el) return; nav.keys.add(k); nav.goal = null; e.preventDefault(); wake(); } });
  addEventListener('keyup', (e) => nav.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => nav.keys.clear());
}
const zoom = (d) => { if (nav.mode === 'plan') tgt.pd = clamp(tgt.pd * Math.exp(d * .0011), 16 * SCALE, 90 * SCALE); else tgt.d = clamp(tgt.d * Math.exp(d * .0011), 4.5, 34 * SCALE); };
const pan = (dx, dy) => { const h = dom.clientHeight; if (nav.mode === 'plan') { const k = 2 * Math.tan(rad(FOV.plan / 2)) * tgt.pd / h; tgt.px = clamp(tgt.px - dx * k, -HW - .6, HW + .6); tgt.pz = clamp(tgt.pz - dy * k, -HD - .6, HD + .6); } else { const k = 2 * Math.tan(rad(FOV.overview / 2)) * tgt.d / h, c = Math.cos(tgt.az), s = Math.sin(tgt.az); tgt.t.x = clamp(tgt.t.x - dx * k * c - dy * k * s, -HW - .6, HW + .6); tgt.t.z = clamp(tgt.t.z + dx * k * s - dy * k * c, -HD - .6, HD + .6); } };

/* walking: inside a room or a doorway, not inside furniture */
const PAD = .22; const inside = (b, x, z, p) => x > b.x0 + p && x < b.x1 - p && z > b.z0 + p && z < b.z1 - p;
export function free(x, z) {
  const ok = Object.values(ROOMS).some((R) => inside(R.box, x, z, PAD)) || JOINS.some((j) => x > j.x0 - PAD - .02 && x < j.x1 + PAD + .02 && z > j.z0 - PAD - .02 && z < j.z1 + PAD + .02 && (j.x1 - j.x0 > j.z1 - j.z0 ? x > j.x0 + PAD && x < j.x1 - PAD : z > j.z0 + PAD && z < j.z1 - PAD)) || DOORWAYS.some((d) => { const ax = (d.x1 - d.x0) > (d.z1 - d.z0); if (d.o.kind === 'main') return false; return ax ? x > d.x0 + .16 && x < d.x1 - .16 && z > d.z0 - PAD - .02 && z < d.z1 + PAD + .02 : z > d.z0 + .16 && z < d.z1 - .16 && x > d.x0 - PAD - .02 && x < d.x1 + PAD + .02; }); if (!ok) return false;
  for (const s of nav.solids()) if (s.c !== undefined) { const dx = x - s.x, dz = z - s.z, u = Math.abs(dx * s.c - dz * s.s), v = Math.abs(dx * s.s + dz * s.c); if (u < s.w / 2 + .14 && v < s.d / 2 + .14) return false; } else if (x > s.x0 - .14 && x < s.x1 + .14 && z > s.z0 - .14 && z < s.z1 + .14) return false; return true;
}
function move(dx, dz) { const p = nav.pos, n = Math.ceil(Math.hypot(dx, dz) / .05); const stuck = !free(p.x, p.z); for (let i = 0; i < n; i++) { if (stuck || free(p.x + dx / n, p.z)) p.x += dx / n; if (stuck || free(p.x, p.z + dz / n)) p.z += dz / n; } }
/* shortest walkable route on a 12 cm grid, so a click in another room goes through the doors */
export function route(x1, z1) {
  const s = .12, W = Math.ceil(HW * 2 / s) + 4, D = Math.ceil(HD * 2 / s) + 4, ox = -W * s / 2, oz = -D * s / 2, id = (x, z) => Math.round((z - oz) / s) * W + Math.round((x - ox) / s), px = (i) => [ox + (i % W) * s, oz + Math.floor(i / W) * s]; const grid = new Int8Array(W * D); const F = (i) => grid[i] || (grid[i] = free(...px(i)) ? 1 : -1); let a = id(nav.pos.x, nav.pos.z), b = id(x1, z1);
  if (F(b) < 0) { let best = 1e9, bi = -1; for (let dz = -7; dz <= 7; dz++) for (let dx = -7; dx <= 7; dx++) { const j = b + dz * W + dx; if (j >= 0 && j < W * D && F(j) > 0 && dx * dx + dz * dz < best) { best = dx * dx + dz * dz; bi = j; } } if (bi < 0) return null; b = bi; } grid[a] = 1;
  const g = new Float32Array(W * D).fill(1e9), from = new Int32Array(W * D).fill(-1), open = [[0, a]]; g[a] = 0; const [bx, bz] = px(b); const push = (n) => { let i = open.length; open.push(n); while (i) { const p = (i - 1) >> 1; if (open[p][0] <= n[0]) break; open[i] = open[p]; i = p; } open[i] = n; }, pop = () => { const r = open[0], l = open.pop(); if (open.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[c][0] >= l[0]) break; open[i] = open[c]; i = c; } open[i] = l; } return r; };
  while (open.length) { const [, i] = pop(); if (i === b) break; for (const [dx, dz, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]]) { const j = i + dz * W + dx; if (j < 0 || j >= W * D || F(j) < 0) continue; const n = g[i] + c; if (n < g[j]) { g[j] = n; from[j] = i; const [qx, qz] = px(j); push([n + Math.hypot(qx - bx, qz - bz) / s, j]); } } } if (g[b] > 1e8) return null;
  const path = []; for (let i = b; i !== a && i >= 0; i = from[i]) path.unshift(px(i)); const line = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(L / .06); for (let i = 1; i < n; i++) if (!free(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n)) return false; return true; };
  const out = []; let cur = [nav.pos.x, nav.pos.z], i = 0; while (i < path.length) { let k = path.length - 1; while (k > i && !line(cur, path[k])) k--; out.push(path[k]); cur = path[k]; i = k + 1; } return out;
}
export function walkTo(x, z) { const r = route(x, z); if (!r || !r.length) return false; nav.goal = r; wake(); return true; }

const pose = (mode) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(); if (mode === 'walk') { p.copy(nav.pos); q.setFromEuler(E.set(nav.pitch, nav.yaw, 0)); } else if (mode === 'plan') { p.set(nav.plan.x, nav.plan.d, nav.plan.z); q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); } else { const o = nav.orbit; p.set(Math.sin(o.az) * Math.cos(o.el), Math.sin(o.el), Math.cos(o.az) * Math.cos(o.el)).multiplyScalar(o.d).add(o.t); q.setFromRotationMatrix(m.lookAt(p, o.t, new THREE.Vector3(0, 1, 0))); } return { p, q, fov: FOV[mode] * (mode === 'walk' && cam.aspect < 1 ? 1.15 : 1) }; };
const apply = (o) => { cam.position.copy(o.p); cam.quaternion.copy(o.q); if (Math.abs(cam.fov - o.fov) > .001) { cam.fov = o.fov; cam.updateProjectionMatrix(); } };
const settle = () => { nav.orbit.az = tgt.az; nav.orbit.el = tgt.el; nav.orbit.d = tgt.d; nav.orbit.t.copy(tgt.t); nav.plan.x = tgt.px; nav.plan.z = tgt.pz; nav.plan.d = tgt.pd; nav.yaw = tgt.yaw; nav.pitch = tgt.pitch; };
export function go(mode, { room, dur = 1.7, spot } = {}) {
  const from = pose(nav.mode); from.p.copy(cam.position); from.q.copy(cam.quaternion); from.fov = cam.fov; const was = nav.mode; nav.goal = null; nav.keys.clear();
  if (mode === 'walk') { const v = spot || viewOf(room || nav.room || MAIN_ROOM); let [x, z, yaw, pitch = -.08] = v; if (!free(x, z)) { let best = 1e9, bx = x, bz = z; for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) { const qx = x + i * .15, qz = z + j * .15, d = i * i + j * j; if (d < best && free(qx, qz) && roomAt(qx, qz) === roomAt(x, z)) { best = d; bx = qx; bz = qz; } } x = bx; z = bz; } nav.pos.set(x, 1.6, z); tgt.yaw = yaw; tgt.pitch = pitch; }
  else if (room) { const R = ROOMS[room], s = Math.max(R.w, R.d); tgt.t.set(R.cx, .3, R.cz); tgt.d = 5 + s * 1.35; tgt.px = R.cx; tgt.pz = R.cz; tgt.pd = 14 + s * 4.6; tgt.el = 1.12; } else { tgt.t.set(0, .4, .2); tgt.d = fit(28.5 * SCALE); tgt.el = .98; tgt.px = 0; tgt.pz = 0; tgt.pd = fit(66 * SCALE); }
  settle(); nav.mode = mode; const to = pose(mode), c0 = nav.cut, c1 = mode === 'walk' ? H + 1 : mode === 'plan' ? 1.25 : 2.14, s0 = nav.studio, s1 = mode === 'walk' ? 0 : 1; nav.busy = true; nav.onMode(mode, was);
  // dropping into a room swings over the walls, never through them
  const lift = (was === 'walk') !== (mode === 'walk') ? 0 : was === 'walk' && mode === 'walk' ? 2.2 : 0; const k = { t: 0 }; nav.tw?.kill(); const D = reduced.matches ? .01 : was === mode && mode !== 'walk' ? dur * .65 : dur;
  return new Promise((res) => { nav.tw = gsap.to(k, { t: 1, duration: D, ease: 'power3.inOut', onUpdate: () => { const t = k.t, tc = mode === 'walk' ? clamp((t - .62) / .38, 0, 1) : clamp(t / .38, 0, 1); const p = from.p.clone().lerp(to.p, t); if (lift) p.y += Math.sin(t * Math.PI) * lift; if (was !== mode && (mode === 'walk' || was === 'walk')) { const h = Math.max(from.p.y, to.p.y); const e = mode === 'walk' ? Math.pow(t, 1.7) : 1 - Math.pow(1 - t, 1.7); p.y = from.p.y + (to.p.y - from.p.y) * e; p.y = Math.min(p.y, h); } apply({ p, q: from.q.clone().slerp(to.q, t), fov: from.fov + (to.fov - from.fov) * t }); nav.cut = c0 + (c1 - c0) * (lift ? 1 : tc); nav.studio = s0 + (s1 - s0) * tc; if (lift) nav.cut = t < .12 || t > .88 ? H + 1 : 2.14; wake(); }, onComplete: () => { nav.busy = false; nav.cut = c1; nav.studio = s1; wake(); res(); } }); });
}
const fit = (d) => d * Math.max(1, 1.02 / Math.max(.35, (dom.clientWidth - nav.side - (dom.clientWidth > 900 ? 200 : 0)) / dom.clientHeight));
/** Where you stand when you enter a room, [x, z, yaw, pitch]: the free spot that sees most of the furniture, with open floor in front. "view" in home.json overrides it. */
export function viewOf(id) {
  const R = ROOMS[id], v = R.src.view; if (v) return [X(v.x * PLAN.k), Z(v.y * PLAN.k), -(v.turn || 0) * Math.PI / 180, (v.tilt ?? -7) * Math.PI / 180];
  const T = [...nav.tall(), ...OPENINGS.filter((o) => o.kind === 'door' && o.into === id && !R.wet).map((o) => { const ax = o.wall.axis === 'x', L = (o.b - o.a) * FT, h = o.hinge === 'a' ? o.a : o.b; return ax ? { x0: X(h) - .08, x1: X(h) + .08, z0: Z(o.rect[1]) - L, z1: Z(o.rect[3]) + L } : { z0: Z(h) - .08, z1: Z(h) + .08, x0: X(o.rect[0]) - L, x1: X(o.rect[2]) + L }; })]; // doors stand open
  const b = R.box, near = (x, z) => { const q = roomAt(x, z, .05); return q === id || (q && JOINS.some((j) => (j.a === id && j.b === q) || (j.b === id && j.a === q))); }, hit = (x, z) => T.some((s) => { if (s.c === undefined) return x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1; const dx = x - s.x, dz = z - s.z; return Math.abs(dx * s.c - dz * s.s) < s.w / 2 && Math.abs(dx * s.s + dz * s.c) < s.d / 2; }), run = (x, z, a, m = 6) => { let t = 0; while (t < m) { const p = x - Math.sin(a) * t, q = z - Math.cos(a) * t; if (!near(p, q) || hit(p, q)) break; t += .16; } return t; };
  const seen = [...nav.things(id), ...OPENINGS.filter((o) => ['win', 'sash', 'slider'].includes(o.kind) && o.room === id).map((o) => ({ x: X((o.rect[0] + o.rect[2]) / 2), z: Z((o.rect[1] + o.rect[3]) / 2), k: .5 }))]; let best = [R.cx, R.cz, 0], bs = -1e9; const st = Math.max(.28, Math.min(R.w, R.d) / 9);
  for (let x = b.x0 + .3; x < b.x1 - .2; x += st) for (let z = b.z0 + .3; z < b.z1 - .2; z += st) { if (!free(x, z)) continue; const mid = Math.atan2(x - R.cx, z - R.cz);
    for (const turn of [-.7, -.35, 0, .35, .7]) { const a = mid + turn; let s = 0; for (const t of seen) { const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz), c = Math.cos(Math.atan2(dx, dz) - a); if (c > .72 && d > .7) s += t.k * (c - .5) * Math.min(1, d / 2.2); } const l = [-.5, -.25, 0, .25, .5].map((k) => run(x, z, a + k)); s += l.reduce((p, q) => p + q, 0) / 5 * .35 + Math.min(...l, 2) * .7; if (s > bs) { bs = s; best = [x, z, a]; } } }
  return [...best, Math.min(R.w, R.d) < 2 ? -.26 : -.13];
}
export function tick(dt) {
  if (nav.busy) return true; let act = false; const L = (a, b, k = 11) => { const v = damp(a, b, k, dt); if (Math.abs(v - b) > 2e-4) { act = true; return v; } return b; };
  if (nav.mode === 'walk') {
    nav.yaw = L(nav.yaw, tgt.yaw, 14); nav.pitch = L(nav.pitch, tgt.pitch, 14); const k = nav.keys, f = (k.has('w') || k.has('arrowup')) - (k.has('s') || k.has('arrowdown')), r = k.has('d') - k.has('a'), turn = k.has('arrowleft') - k.has('arrowright'); if (turn) { tgt.yaw += turn * dt * 1.7; act = true; }
    let vx = 0, vz = 0; if (f || r) { const n = Math.hypot(f, r), sp = 1.9; vx = (-Math.sin(nav.yaw) * f + Math.cos(nav.yaw) * r) / n * sp; vz = (-Math.cos(nav.yaw) * f - Math.sin(nav.yaw) * r) / n * sp; }
    else if (nav.goal) { const [gx, gz] = nav.goal[0], dx = gx - nav.pos.x, dz = gz - nav.pos.z, d = Math.hypot(dx, dz); if (d < .07) { nav.goal.shift(); if (!nav.goal.length) nav.goal = null; act = true; } else { const sp = Math.min(2.4, .5 + d * 3.2 + (nav.goal.length > 1 ? 1.5 : 0)); vx = dx / d * sp; vz = dz / d * sp; if (nav.goal.length > 1 || d > 1.1) { const want = Math.atan2(-dx, -dz); let e = want - tgt.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) > .9 || nav.goal.length > 1) tgt.yaw += e * Math.min(1, dt * 2.4); } } }
    nav.vel.x = damp(nav.vel.x, vx, 10, dt); nav.vel.z = damp(nav.vel.z, vz, 10, dt); if (nav.vel.lengthSq() > 1e-5) { const bx = nav.pos.x, bz = nav.pos.z; move(nav.vel.x * dt, nav.vel.z * dt); if (nav.goal && Math.hypot(nav.pos.x - bx, nav.pos.z - bz) < .0004) { nav.stuck = (nav.stuck || 0) + 1; if (nav.stuck > 20) { nav.goal = null; nav.stuck = 0; } } else nav.stuck = 0; act = true; }
  } else if (nav.mode === 'plan') { nav.plan.x = L(nav.plan.x, tgt.px); nav.plan.z = L(nav.plan.z, tgt.pz); nav.plan.d = L(nav.plan.d, tgt.pd); }
  else { const o = nav.orbit; o.az = L(o.az, tgt.az); o.el = L(o.el, tgt.el); o.d = L(o.d, tgt.d); o.t.x = L(o.t.x, tgt.t.x); o.t.z = L(o.t.z, tgt.t.z); }
  apply(pose(nav.mode)); const at = nav.mode === 'walk' ? roomAt(nav.pos.x, nav.pos.z, .15) : null; if (at) nav.room = at; return act;
}
/** Put the orbit exactly here, used by the opening move. */
go.set = (k) => { tgt.az = k.az; tgt.el = k.el; tgt.d = k.d; };
export const look = (yaw, pitch) => { tgt.yaw = yaw; tgt.pitch = pitch; }; export const start = () => { tgt.d = fit(28.5 * SCALE); tgt.pd = fit(66 * SCALE); settle(); apply(pose(nav.mode)); };

/** Frame the whole home again for the space that is free now. */
export const fitView = () => { if (nav.mode !== 'walk') { tgt.d = fit(28.5 * SCALE); tgt.pd = fit(66 * SCALE); nav.orbit.d = tgt.d; nav.plan.d = tgt.pd; wake(); } };
