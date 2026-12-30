// The home as built: walls, floors, ceilings, doors, windows, rails and switches, all drawn from home.json.
import * as THREE from 'three';
import { HOME, PLAN, FT, X, Z, H, OPENINGS, ROOMS, ROOM_IDS, HW, HD } from './plan.js';
import * as M from './materials.js';
import { Quads, tiles, V, rbox, cyl, at, tube, mesh, build, mergeGeometries, uvBox } from './geo.js';

export const shell = new THREE.Group(); shell.name = 'shell';
export const roomParts = {};       // per room: floor, walls, ceiling, tiles that can be restyled
export const movers = [];          // doors and windows that open on click
export const caps = [];            // dark cut faces shown when the walls are sliced in overview
export const passes = [];          // floor strips under wide openings
const add = (o, room) => { if (room) M.assignRoom(o, room); shell.add(o); return o; };
for (const id of ROOM_IDS) roomParts[id] = {};
const FRAME = HOME.windows?.frame || '#4a4640';

export function buildShell(state) {
  walls(state); floors(state); ceilings(); OPENINGS.forEach((o) => opening(o)); rails(); plates();
  shell.traverse((o) => { if (o.isMesh) o.matrixAutoUpdate = true; });
  return shell;
}

/* ---------------- walls ---------------- */
function walls(state) {
  const by = () => Object.fromEntries(ROOM_IDS.map((r) => [r, new Quads()])), paint = by(), skirt = by(), tile = by(), ext = new Quads(), trim = new Quads(), capQ = new Map();
  for (const f of PLAN.faces) {
    // the corner to start from and the way along, so that the face looks out of the wall
    const L = (f.b - f.a) * FT, [o, dir, nx, nz] = { s: [V(X(f.a), 0, Z(f.line)), V(1, 0, 0), 0, 1], n: [V(X(f.b), 0, Z(f.line)), V(-1, 0, 0), 0, -1], e: [V(X(f.line), 0, Z(f.b)), V(0, 0, -1), 1, 0], w: [V(X(f.line), 0, Z(f.a)), V(0, 0, 1), -1, 0] }[f.side];
    const y0 = f.y0 * FT, y1 = f.y1 * FT, u = dir.clone().multiplyScalar(L), r = f.who; o.y = y0; (r === 'out' ? ext : r === 'trim' ? trim : paint[r]).quad(o, u, V(0, y1 - y0, 0)); if (!ROOMS[r]) continue;
    if (ROOMS[r].wet) { const t = .008, p = V(o.x + nx * t, y0, o.z + nz * t); tiles(tile[r], p, dir, V(0, 1, 0), L, y1 - y0, { tile: [.6, 1.2], map: 'marble', seed: o.x * 3 + o.z, oy: y0 % 1.2, gap: .0016 }); if (y0 > 0) tile[r].quad(V(o.x, y0, o.z), u, V(nx * t, 0, nz * t)); if (y1 < H - .01) tile[r].quad(V(o.x + nx * t, y1, o.z + nz * t), u, V(-nx * t, 0, -nz * t)); }
    else if (y0 === 0) { const t = .011, h = .08, p = V(o.x + nx * t, 0, o.z + nz * t), s0 = o.x + o.z, wood = !/marble|slate|granite|terra/.test(ROOMS[r].floor); skirt[r].quad(p, u, V(0, h, 0), [s0, 0, s0 + L, 0, s0 + L, h, s0, h].map((v, i) => wood ? (i % 2 ? .02 + v * 1.1 : v / 1.2) : (i % 2 ? v / 1.8 + .3 : v / 1.2)), .94); skirt[r].quad(p.clone().setY(h), u, V(-nx * t, 0, -nz * t), null, .94); }
  }
  for (const c of PLAN.cells) for (const [a, b] of c.spans) { // sills and lintels, and the dark top of every cut wall
    const [p, q, s, t] = c.r, x0 = X(p), x1 = X(s), z0 = Z(q), z1 = Z(t), y0 = a * FT, y1 = b * FT; if (c.o) { if (y0 === 0) trim.quad(V(x0, y1, z1), V(x1 - x0, 0, 0), V(0, 0, z0 - z1)); else trim.quad(V(x0, y0, z0), V(x1 - x0, 0, 0), V(0, 0, z1 - z0)); }
    const key = `${y0.toFixed(3)}_${y1.toFixed(3)}`; if (!capQ.has(key)) capQ.set(key, { y0, y1, q: new Quads() }); capQ.get(key).q.quad(V(x0, 0, z1), V(x1 - x0, 0, 0), V(0, 0, z0 - z1)); }
  for (const r of ROOM_IDS) {
    const m = M.paint(state.rooms[r].wall, true); roomParts[r].paint = m; if (!paint[r].empty) { const w = mesh(paint[r].geo(), M.forRoom(m, r)); w.userData = { pick: 'wall', room: r }; shell.add(w); roomParts[r].wall = w; }
    if (!skirt[r].empty) { const s = mesh(skirt[r].geo(), M.grout(), { cast: false }); s.userData.skirt = true; roomParts[r].skirt = s; shell.add(s); }
    if (!tile[r].empty) { const t = mesh(tile[r].geo(), M.forRoom(M.wallTile(state.rooms[r].tile), r), { cast: false }); t.userData = { pick: 'wall', room: r }; roomParts[r].tiles = t; shell.add(t); }
  }
  shell.add(mesh(ext.geo(), M.paint(HOME.outside || '#d3ccc0'))); if (!trim.empty) add(mesh(trim.geo(), M.paint('#ece7dc')), ROOM_IDS[0]);
  const capM = new THREE.MeshBasicMaterial({ color: '#6b5a4c', side: THREE.DoubleSide });
  for (const c of capQ.values()) { const k = new THREE.Mesh(c.q.geo(), capM); k.layers.set(5); k.userData.noPick = true; caps.push({ y0: c.y0, y1: c.y1, mesh: k }); shell.add(k); }
}
export function setTile(r, k) { const t = roomParts[r].tiles; if (t) t.material = M.forRoom(M.wallTile(k), r); }
export function setCut(y) { for (const c of caps) { c.mesh.visible = y < H - .001 && y > c.y0 && y < c.y1; c.mesh.position.y = y - .002; } }

/* ---------------- floors, ceilings ---------------- */
export function floorGeo(r, kind) {
  const R = ROOMS[r], b = R.box, f = M.FLOORS[kind], q = new Quads(); const long = f.map === 'planks';
  tiles(q, V(b.x0, 0, b.z1), V(1, 0, 0), V(0, 0, -1), R.w, R.d, { tile: f.tile, map: f.map, seed: r.length + R.r[0], stagger: long ? .37 : 0, ox: f.tile[0] >= 1.2 ? .4 : 0, oy: 0, gap: f.gap || (long ? .0016 : .0022) });
  return q.geo();
}
const around = (R, p) => [X(R.r[0] - p), Z(R.r[1] - p), X(R.r[2] + p), Z(R.r[3] + p)];
function floors(state) {
  for (const r of ROOM_IDS) {
    const R = ROOMS[r], k = state.rooms[r].floor, g = mesh(new THREE.PlaneGeometry(R.w, R.d).rotateX(-Math.PI / 2), M.forRoom(M.grout(M.FLOORS[k].map === 'slate' ? '#b9b2a5' : undefined), r), { cast: false }); g.position.set(R.cx, -.0022, R.cz); shell.add(g);
    const m = mesh(floorGeo(r, k), M.forRoom(M.floorMat(k), r), { cast: false }); m.userData = { pick: 'floor', room: r }; roomParts[r].floor = m; shell.add(m); restyleSkirt(r, k);
  }
  const th = []; for (const o of OPENINGS) { if (o.sill > 0) continue; const [a, b, c, d] = o.rect, x0 = X(a), x1 = X(c), z0 = Z(b), z1 = Z(d);
    if (o.kind === 'open') { const q = new Quads(), k = state.rooms[o.room].floor, f = M.FLOORS[k]; tiles(q, V(x0, 0, z1), V(1, 0, 0), V(0, 0, -1), x1 - x0, z1 - z0, { tile: f.tile, map: f.map, seed: 4 }); const p = mesh(q.geo(), M.forRoom(M.floorMat(k), o.room), { cast: false }); p.userData = { pick: 'floor', room: o.room }; (roomParts[o.room].pass ||= []).push({ m: p, q: [x0, x1, z0, z1] }); passes.push(p); shell.add(p); } else th.push(at(rbox(x1 - x0, .012, z1 - z0, .003), (x0 + x1) / 2, -.004, (z0 + z1) / 2)); }
  if (th.length) add(mesh(mergeGeometries(th), M.stone('#6f6a63', .3), { cast: false }), ROOM_IDS[0]);
  const s = mesh(mergeGeometries(ROOM_IDS.map((id) => { const [x0, z0, x1, z1] = around(ROOMS[id], ROOMS[id].open ? .15 : PLAN.outer); return at(rbox(x1 - x0, .22, z1 - z0, .001, 1), (x0 + x1) / 2, -.226, (z0 + z1) / 2); })), M.paint('#b9ad9a')); shell.add(s); // slab under everything so no light leaks from below
}
function restyleSkirt(r, k) { const s = roomParts[r].skirt; if (!s) return; const f = M.FLOORS[k], base = M.floorMat(k); s.material = M.forRoom(f.map === 'planks' ? M.M('skirtw' + k, () => M.std({ map: M.tex('planks', [1, 1], true), normalMap: M.tex('planks_n', 1), roughness: .55, color: f.tint })) : M.M('skirtm' + k, () => M.std({ map: base.map, color: base.color, roughness: .25, vertexColors: true })), r); }
export function setFloor(r, k) { const f = roomParts[r].floor; f.geometry.dispose(); f.geometry = floorGeo(r, k); f.material = M.forRoom(M.floorMat(k), r); const F = M.FLOORS[k]; for (const { m, q: [x0, x1, z0, z1] } of roomParts[r].pass || []) { const q = new Quads(); tiles(q, V(x0, 0, z1), V(1, 0, 0), V(0, 0, -1), x1 - x0, z1 - z0, { tile: F.tile, map: F.map, seed: 4 }); m.geometry.dispose(); m.geometry = q.geo(); m.material = f.material; } restyleSkirt(r, k); }
function ceilings() {
  const m = M.std({ color: '#f4f1ea', roughness: .9, normalMap: M.tex('wall_n', 1.4), normalScale: M.nv(.25), shadowSide: THREE.DoubleSide }), roofM = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  for (const r of ROOM_IDS) { const R = ROOMS[r]; const c = mesh(uvBox(new THREE.PlaneGeometry(R.w, R.d).rotateX(Math.PI / 2)), M.forRoom(m, r)); c.position.set(R.cx, R.h, R.cz); c.userData = { noPick: true }; roomParts[r].ceiling = c; shell.add(c);
    const [x0, z0, x1, z1] = around(R, PLAN.outer), roof = mesh(new THREE.BoxGeometry(x1 - x0, .12, z1 - z0), roofM); roof.position.set((x0 + x1) / 2, H + .07, (z0 + z1) / 2); roof.userData.noPick = true; shell.add(roof); } // keeps the sun out, never drawn
}

/* ---------------- doors and windows ---------------- */
export const doorFinish = { mats: [] };
function opening(o) {
  const w = o.wall, [a, b, c, d] = w.r, ax = w.axis === 'x', L = (o.b - o.a) * FT, sill = o.sill * FT, h = (o.head - o.sill) * FT, th = (ax ? d - b : c - a) * FT;
  const room = o.into || o.room, R = ROOMS[room]; const cx = ax ? X((o.a + o.b) / 2) : X((a + c) / 2), cz = ax ? Z((b + d) / 2) : Z((o.a + o.b) / 2);
  const g = new THREE.Group(); g.position.set(cx, sill, cz); g.rotation.y = ax ? (R.cz > cz ? 0 : Math.PI) : (R.cx > cx ? Math.PI / 2 : -Math.PI / 2); // local +z looks into the room
  if (o.kind === 'open') return; shell.add(g);
  const upvc = M.M('upvc', () => M.std({ color: FRAME, roughness: .38, normalMap: M.tex('walnut_n', .5), normalScale: M.nv(.25) })), blk = M.metal('black');
  const pane = (w, h, st, tint, hd) => { // one glazed leaf, origin bottom centre
    const p = new THREE.Group(); p.add(build([[at(rbox(st, h, .042, .006), -w / 2 + st / 2, 0, 0), upvc], [at(rbox(st, h, .042, .006), w / 2 - st / 2, 0, 0), upvc], [at(rbox(w - st * 2, st, .04, .006), 0, 0, 0), upvc], [at(rbox(w - st * 2, st, .04, .006), 0, h - st, 0), upvc],
      ...(hd ? [[at(rbox(.022, .19, .02, .006), hd * (w / 2 - st / 2), h * .45, .03), blk], [at(rbox(.018, .10, .03, .008), hd * (w / 2 - st / 2), h * .45 + .05, .05), blk]] : [])]));
    const gg = new THREE.PlaneGeometry(w - st * 2, h - st * 2).translate(0, h / 2, 0); const t = mesh(gg, M.glassTint(tint), { cast: false, receive: false }), s = mesh(gg, M.glassShine(), { cast: false, receive: false }); t.renderOrder = 4; s.renderOrder = 5; s.position.z = .002; t.userData.glass = s.userData.glass = true; p.add(t, s); return p; };
  const frame = (f, dep, z) => build([[at(rbox(f, h, dep, .005), -L / 2 + f / 2, 0, z), upvc], [at(rbox(f, h, dep, .005), L / 2 - f / 2, 0, z), upvc], [at(rbox(L - f * 2, f, dep, .005), 0, h - f, z), upvc], [at(rbox(L - f * 2, f, dep, .005), 0, 0, z), upvc]]);
  const BLUE = HOME.windows?.glass || '#e3ecec';
  if (o.kind === 'win' || o.kind === 'slider') {
    const f = .055, z = o.kind === 'slider' ? -.02 : -.035, pw = (L - f * 2) / 2 + .03, ph = h - f * 2 + .012, st = o.kind === 'slider' ? .075 : .06; g.add(frame(f, .11, z));
    const A = pane(pw, ph, st, BLUE, 0), B = pane(pw, ph, st, BLUE, o.kind === 'slider' ? -1 : 1); const e = o.kind === 'slider' ? -1 : 1, xb = e * (L / 2 - f - pw / 2 + .006); A.position.set(-xb, f - .006, z - .024); B.position.set(xb, f - .006, z + .024); g.add(A, B);
    const open0 = o.kind === 'slider' ? .9 : 0; const mv = { id: o.id, o, group: B, t: open0, label: o.kind === 'slider' ? 'sliding door' : 'window', set(t) { this.t = t; B.position.x = xb - e * t * (pw - .07); } }; mv.set(open0); movers.push(mv); B.traverse((k) => { k.userData.mover = mv; });
  } else if (o.kind === 'sash') {
    const f = .055, z = -.035, pw = (L - f * 2) / 2, ph = h - f * 2; g.add(frame(f, .07, z)); [-1, 1].forEach((s) => { const P = pane(pw, ph, .06, BLUE, -s), piv = new THREE.Group(); piv.position.set(s * (L / 2 - f), f, z - .01); P.position.x = -s * pw / 2; piv.add(P); g.add(piv); const mv = { id: o.id + s, o, group: piv, t: 0, label: 'window', set(t) { this.t = t; piv.rotation.y = -s * t * 1.25; } }; movers.push(mv); P.traverse((k) => { k.userData.mover = mv; }); });
  } else if (o.kind === 'vent') {
    g.add(frame(.05, .07, -.03)); const p = mesh(new THREE.PlaneGeometry(L - .1, h - .1).translate(0, h / 2, -.03), M.clearGlass('#e9f1f2', .72), { cast: false }); p.renderOrder = 4; g.add(p);
  }
  if (HOME.windows?.grill && (o.kind === 'win' || o.kind === 'sash')) g.add(grill(L, h, th / 2 - .03));
  if (o.kind === 'door' || o.kind === 'main') {
    const f = .065, fd = th + .024, main = o.kind === 'main', bath = ROOMS[room].wet; const white = M.M('doorwhite', () => M.std({ color: '#e9e5da', roughness: .45 })), m = main ? M.M('doorwood', () => M.std({ map: M.tex('teak', [.9, .9], true, 0), normalMap: M.tex('teak_n', .9), normalScale: M.nv(.4), roughness: .5, color: '#a9978a' })) : white, fm = main ? M.M('doorframe', () => M.std({ map: M.tex('teak', .9, true, 0), normalMap: M.tex('teak_n', .9), roughness: .5, color: '#87766a' })) : bath ? upvc : white; if (main) doorFinish.mats = [m, fm];
    g.add(build([[at(rbox(f, h, fd, .004), -L / 2 + f / 2, 0, 0), fm], [at(rbox(f, h, fd, .004), L / 2 - f / 2, 0, 0), fm], [at(rbox(L - f * 2, f, fd, .004), 0, h - f, 0), fm]]));
    // which local side is the hinge on? local x runs along +axis when rotation is 0 or -90 degrees
    const flip = Math.abs(g.rotation.y - Math.PI) < .01 || Math.abs(g.rotation.y - Math.PI / 2) < .01 ? -1 : 1, hs0 = (o.hinge === 'a' ? -1 : 1) * flip; { const hs = hs0; const lw = L - f * 2 - .006, lh = h - f - .01, lt = main ? .045 : .036;
    const leaf = new THREE.Group(), P = [], mx = -hs * lw / 2, hx = -hs * (lw - .065), lever = (x, y, s) => tube([[x, y, s * (lt / 2)], [x, y, s * (lt / 2 + .042)], [x + hs * .03, y, s * (lt / 2 + .05)], [x + hs * .125, y - .004, s * (lt / 2 + .05)]], .0085, 24);
    if (main) { P.push([at(rbox(lw, lh, lt, .003), mx, .006, 0), m]); for (const s of [1, -1]) { for (let i = 0; i < 9; i++) P.push([at(rbox(lw * .072, lh * .9, .012, .005), -hs * (lw * .5) + (i - 4) * lw * .092, lh * .05, s * (lt / 2 + .003)), m]); const met = M.metal('brass'); P.push([at(rbox(.045, .3, .008, .004), hx, .92, s * (lt / 2 + .004)), met], [tube([[hx, .95, s * (lt / 2)], [hx, .95, s * (lt / 2 + .05)], [hx, 1.2, s * (lt / 2 + .05)], [hx, 1.2, s * (lt / 2)]], .009, 32), met]); } }
    else if (bath) { const st = .085; for (const e of [-1, 1]) P.push([at(rbox(st, lh, lt + .012, .006), mx + e * (lw - st) / 2, .006, 0), upvc]); for (const y of [.006, lh + .006 - st]) P.push([at(rbox(lw - st * 2, st, lt + .01, .006), mx, y, 0), upvc]); P.push([at(rbox(lw - st * 2 + .01, lh - st * 2 + .01, .008, .001), mx, st, 0), M.M('frost', () => M.std({ color: '#93a5a6', roughness: .38, envMapIntensity: .8 }))]); for (const s of [1, -1]) P.push([at(rbox(.03, .2, .01, .004), -hs * (lw - st / 2), .95, s * (lt / 2 + .009)), blk], [lever(-hs * (lw - st / 2), 1.06, s), blk]); }
    else { const n = 6, gp = .0035, ph = (lh - gp * (n - 1)) / n; P.push([at(rbox(lw - .006, lh - .004, lt - .008, .001), mx, .008, 0), M.lacquer('#9b948a', .7)]); for (let i = 0; i < n; i++) P.push([at(rbox(lw, ph, lt, .0015), mx, .006 + i * (ph + gp), 0), m]); for (const s of [1, -1]) P.push([at(rbox(.052, .052, .008, .003), hx, 1.034, s * (lt / 2 + .004)), blk], [at(rbox(.05, .05, .008, .003), hx, .95, s * (lt / 2 + .004)), blk], [at(cyl(.008, .003), hx, .975, s * (lt / 2 + .008), 0, s * Math.PI / 2), M.metal('steel')], [lever(hx, 1.06, s), blk]); }
    leaf.add(build(P)); leaf.position.set(hs * (L / 2 - f - .003), 0, th / 2 - lt / 2 - .004); g.add(leaf); const max = 1.48, t0 = main ? 0 : bath ? .22 : 1;
    const mv = { id: o.id, o, group: leaf, t: t0, door: true, label: main ? 'main door' : 'door', set(t) { this.t = t; leaf.rotation.y = hs * t * max; } }; mv.set(t0); movers.push(mv); leaf.traverse((k) => { k.userData.mover = mv; k.layers.enable(2); }); }
  }
  M.assignRoom(g, room);
}
/* window grill (home.json: "windows": {"grill": true}): long bars from the top, a second offset set from below, four rails */
function grill(L, h, z) {
  const m = M.metal('black'), P = [], w = L - .02, r = .0055, n = Math.max(4, Math.round(w / .115)), s = w / n, rails = [.985, .80, .53, .44, .22, .015].map((k) => k * h);
  for (const y of rails) P.push([at(rbox(w, .011, .011, .002, 1), 0, y, z), m]); const bar = (x, y0, y1) => P.push([at(cyl(r, y1 - y0, r, 8), x, y0, z), m]);
  for (let i = 0; i <= n; i++) { const x = -w / 2 + i * s; if (i === 0 || i === n) { bar(x, 0, h); continue; } bar(x, rails[2], rails[0]); } for (let i = 0; i < n; i++) bar(-w / 2 + (i + .5) * s, rails[5], rails[3]);
  for (const y of [.2, .8]) for (const e of [-1, 1]) P.push([at(cyl(.009, .03, .009, 10), e * (w / 2), y * h, z, 0, 0, Math.PI / 2), m]); return build(P, 'grill');
}

/* ---------------- pieces shared with the bathroom furniture ---------------- */
/** Skin through a stack of superellipses: [y, cx, cz, rx, rz, squareness] */
export function skin(sec, n = 48, capTop = true, capBot = false) {
  const p = [], ix = []; for (const [y, cx, cz, rx, rz, e = 2] of sec) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), k = Math.pow(q, -1 / e); p.push(cx + rx * c * k, y, cz + rz * s * k); }
  for (let j = 0; j < sec.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); }
  const cap = (j, up) => { const [y, cx, cz] = sec[j], k = p.length / 3; p.push(cx, y, cz); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; up ? ix.push(k, b, a) : ix.push(k, a, b); } }; if (capTop) cap(sec.length - 1, true); if (capBot) cap(0, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return uvBox(g);
}
export function wcGeo() { return [skin([[0, 0, .33, .115, .22, 2.6], [.05, 0, .33, .112, .215, 2.6], [.2, 0, .36, .125, .23, 2.4], [.33, 0, .4, .175, .27, 2.3], [.385, 0, .41, .188, .285, 2.3], [.40, 0, .41, .186, .283, 2.3]]), skin([[.402, 0, .40, .185, .27, 2.4], [.418, 0, .40, .19, .28, 2.4], [.432, 0, .40, .186, .275, 2.4], [.437, 0, .40, .165, .25, 2.4]]), at(rbox(.30, .10, .15, .03, 4), 0, .33, .09)]; }
export function basinGeo(w = .5, d = .42) { return skin([[-.13, 0, d * .42, w * .2, d * .22, 2.4], [-.09, 0, d * .46, w * .34, d * .36, 2.6], [-.02, 0, d * .5, w * .485, d * .485, 3.4], [0, 0, d * .5, w * .5, d * .5, 3.6], [.004, 0, d * .5, w * .49, d * .49, 3.6], [.002, 0, d * .52, w * .42, d * .38, 2.8], [-.03, 0, d * .52, w * .38, d * .34, 2.6], [-.085, 0, d * .52, w * .24, d * .2, 2.4], [-.095, 0, d * .52, w * .05, d * .05, 2]], 56); }

/* ---------------- balcony rails ---------------- */
function rails() {
  const st = M.metal('black'), glass = HOME.rail === 'glass';
  for (const r of PLAN.rails) { const L = (r.b - r.a) * FT, mid = (r.a + r.b) / 2, ax = 'ns'.includes(r.side), P = [], n = Math.max(1, Math.round(L / 1.2)), g = new THREE.Group(); P.push([at(rbox(L, .04, .05, .006), 0, 1.06, 0), st]); for (let i = 0; i <= n; i++) P.push([at(rbox(.03, 1.06, .03, .004), -L / 2 + .015 + i * (L - .03) / n, 0, 0), st]);
    if (glass) { const p = mesh(at(rbox(L - .04, .92, .012, .002), 0, .1, 0), M.clearGlass('#dcebe8', .2), { cast: false }); p.renderOrder = 4; g.add(p); } else { P.push([at(rbox(L, .02, .03, .004), 0, .09, 0), st]); const b = Math.round(L / .11); for (let i = 1; i < b; i++) P.push([at(cyl(.006, .96, .006, 8), -L / 2 + i * L / b, .1, 0), st]); }
    g.add(build(P)); g.position.set(ax ? X(mid) : X(r.line), 0, ax ? Z(r.line) : Z(mid)); g.rotation.y = ax ? 0 : Math.PI / 2; const k = { n: [0, .04], s: [0, -.04], w: [.04, 0], e: [-.04, 0] }[r.side]; g.position.x += k[0]; g.position.z += k[1]; g.traverse((o) => o.layers.enable(2)); add(g, r.room); }
}

/* ---------------- a switch plate beside every door, on the handle side ---------------- */
function plates() {
  const wh = M.plastic('#ecebe7', .35), rim = M.plastic('#2b2a29', .5);
  for (const o of OPENINGS) { if (!['door', 'main'].includes(o.kind)) continue; const R = ROOMS[o.into], ax = o.wall.axis === 'x', n = R.wet ? 2 : 3, w = .045 * n + .02, end = o.hinge === 'a' ? [o.b, 1] : [o.a, -1], s = end[0] + end[1] * .2 / FT, lim = ax ? [R.r[0], R.r[2]] : [R.r[1], R.r[3]]; if (s < lim[0] + .4 || s > lim[1] - .4 || OPENINGS.some((q) => q !== o && q.wall.axis === o.wall.axis && Math.abs((ax ? q.rect[1] - o.rect[1] : q.rect[0] - o.rect[0])) < 1 && s > q.a - .4 && s < q.b + .4)) continue;
    const P = [[at(rbox(w + .012, .098, .006, .004), 0, -.05, .003), rim]]; for (let i = 0; i < n; i++) P.push([at(rbox(.040, .076, .008, .003), (i - (n - 1) / 2) * .045, -.038, .006), wh]); const g = build(P), [a, b, c, d] = o.rect, lo = ax ? b : a, hi = ax ? d : c, c0 = ax ? R.r[1] : R.r[0], far = Math.abs(hi - c0) < .02; const line = far ? hi : lo, t = R.wet ? .009 : 0;
    if (ax) { g.position.set(X(s), 1.2, Z(line) + (far ? t : -t)); g.rotation.y = far ? 0 : Math.PI; } else { g.position.set(X(line) + (far ? t : -t), 1.2, Z(s)); g.rotation.y = far ? Math.PI / 2 : -Math.PI / 2; } add(g, o.into); }
}
