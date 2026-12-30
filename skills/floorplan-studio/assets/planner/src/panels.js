// Arched wall panels and floor-to-ceiling brass screens: one set of outlines, frames and fillings for both.
import * as THREE from 'three';
import { finish, caneMat, rbox, cyl, at, build, M } from './parts.js';
import { H } from './plan.js';

/* ---- outlines: counter-clockwise from the front, bottom centre at the origin. Each point is [x, y, offset x, offset y, normal x, normal y] ---- */
const arc = (cx, cy, r, a0, a1, n = 44) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, c = Math.cos(a), s = Math.sin(a); return [cx + c * r, cy + s * r, c, s, c, s]; });
const corner = (x, y, ox, oy, n0, n1) => [[x, y, ox, oy, ...n0], [x, y, ox, oy, ...n1]];
export const capsule = (w, h) => { const r = w / 2; return [...arc(0, r, r, Math.PI, Math.PI * 2), ...arc(0, Math.max(h - r, r), r, 0, Math.PI)]; };
const arch = (w, h) => { const r = w / 2; return [...corner(-r, 0, -1, -1, [-1, 0], [0, -1]), ...corner(r, 0, 1, -1, [0, -1], [1, 0]), ...arc(0, h - r, r, 0, Math.PI)]; };
const box = (w, h) => { const r = w / 2; return [...corner(-r, 0, -1, -1, [-1, 0], [0, -1]), ...corner(r, 0, 1, -1, [0, -1], [1, 0]), ...corner(r, h, 1, 1, [1, 0], [0, 1]), ...corner(-r, h, -1, 1, [0, 1], [-1, 0])]; };
const outline = { arch, capsule, rect: box };

/** Any closed outline, anticlockwise: sharp corners are mitred, curves stay smooth. */
export function bend(p) { const n = p.length, N = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), out = []; p.forEach((q, i) => { const a = N[(i + n - 1) % n], b = N[i], d = a[0] * b[0] + a[1] * b[1], m = [(a[0] + b[0]) / (1 + d), (a[1] + b[1]) / (1 + d)]; if (d > .93) { const l = Math.hypot(...m); out.push([...q, ...m, m[0] / l, m[1] / l]); } else out.push([...q, ...m, ...a], [...q, ...m, ...b]); }); return out; }
/** Run a profile round an outline. Profile points are [outwards, forwards]; sharp profile corners stay sharp. */
export function sweep(path, profile, z = 0) {
  const seg = profile.slice(1).map((b, i) => { const a = profile[i], du = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(du, dz) || 1; return [dz / l, -du / l]; }), closed = Math.hypot(profile[0][0] - profile.at(-1)[0], profile[0][1] - profile.at(-1)[1]) < 1e-6;
  const soft = (a, b) => { if (!b || a[0] * b[0] + a[1] * b[1] < .6) return a; const n = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...n); return [n[0] / l, n[1] / l]; }, p = [], n = [], u = [], ix = [], N = path.length; let run = [0]; for (let i = 0; i < N; i++) { const a = path[i], b = path[(i + 1) % N]; run.push(run[i] + Math.hypot(a[0] - b[0], a[1] - b[1])); } let across = 0;
  seg.forEach((s, k) => { const prev = seg[k - 1] || (closed && seg.at(-1)), next = seg[k + 1] || (closed && seg[0]), na = soft(s, prev), nb = soft(s, next), a = profile[k], b = profile[k + 1], base = p.length / 3, len = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 0; i <= N; i++) { const q = path[i % N]; for (const [c, m, v] of [[a, na, across], [b, nb, across + len]]) { p.push(q[0] + q[2] * c[0], q[1] + q[3] * c[0], z + c[1]); n.push(q[4] * m[0], q[5] * m[0], m[1]); u.push(v, run[i]); } } across += len; for (let i = 0; i < N; i++) { const o = base + i * 2; ix.push(o, o + 2, o + 3, o, o + 3, o + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
const round = (r, deep = 1, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r * deep]; });
/** Picture-frame moulding: square outer edge, a shallow cove, a bead against the picture. */
const moulding = (w, d) => { const b = Math.min(w * .3, .009), P = [[w, 0], [w, d * .72], [w - .002, d * .8], [w * .8, d * .8]]; for (let i = 1; i <= 7; i++) { const t = i / 7; P.push([w * .8 + (b * 2 - w * .8) * t, d * (.8 - .34 * Math.sin(t * Math.PI / 2))]); } for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; P.push([b + b * Math.cos(a), d * .46 + d * .54 * Math.sin(a)]); } P.push([0, 0]); return P; };

/* ---- flat fillings ---- */
const cut = (P, y, up) => { const out = [], ok = (q) => up ? q[1] >= y : q[1] <= y; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) { const t = (y - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, y]); } }); return out; };
export const sheet = (P, uv) => { const g = new THREE.ShapeGeometry(new THREE.Shape(P.filter((q, i) => !i || Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) > 1e-6).map((q) => new THREE.Vector2(q[0], q[1])))); if (uv) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, ...uv(p.getX(i), p.getY(i))); } return g; };
const print = (name, tone) => M.M('print' + name + tone, () => M.std({ color: tone, map: M.tex(name, 1, true), normalMap: M.tex('linen_n', [.12, .12]), normalScale: M.nv(.18), roughness: .86 }));

export const TONES = { '#ffffff': ['As painted', '#f2e4c9'], '#fbf4ee': ['Ivory', '#efe3d2'], '#f6dfd6': ['Blush', '#ecc9b9'], '#dfe8d6': ['Pale sage', '#cdd3b4'], '#dbe6ee': ['Pale blue', '#c3cfd2'] };
export const PICTURES = ['Krishna', 'Cow', 'Camel', 'Elephant', 'Peacock', 'Kadamba tree'];
export const pictureThumb = (i) => `background:url(thumbs/pic-${i}.webp) center/cover`;
/** One of the six figures. Above the painting the small sprig pattern carries on for as far as the panel goes. */
function pichwai(P, w, h, i, tone) { const k = 2, top = w * k, uv = (x, y) => [x / w + .5, y / top], out = [[sheet(h > top ? cut(P, top, false) : P, uv), print('pichwai' + i, tone)]]; if (h > top + .002) out.push([sheet(cut(P, top, true), (x, y) => [x / w + .5, (y - top) / w]), print('sprig', tone)]); return out; }
/** A third of a wide mural, always filling the panel and standing on its bottom edge. */
function mural(P, w, h, name, i, tone) { const a = Math.min(w / h, 1 / 3), v = Math.min(1, h / w / 3), c = (i % 3 + .5) / 3; return [[sheet(P, (x, y) => [c + x / w * a, y / h * v]), print(name, tone)]]; }

/* ribbed glass: each rib is a small lens */
let ribs; function ribMaps() { if (ribs) return ribs; const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1, nx = x * .75, nz = Math.sqrt(1 - nx * nx); d.set([(nx * .5 + .5) * 255, 128, (nz * .5 + .5) * 255, 255], i * 4); } const t = new THREE.DataTexture(d, n, 1); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / .0125, 1); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso; t.needsUpdate = true; return (ribs = t); }
/** Really bends what is behind it: every rib shows its own shifted slice of the room. */
export const ribbed = (c = '#eef4f1') => M.M('rib' + c, () => { const m = ribMaps(); return M.phys({ color: c, normalMap: m, roughness: .16, transmission: 1, thickness: .09, ior: 1.45, side: THREE.DoubleSide, envMapIntensity: 1.1 }); });
const smoke = () => M.M('smoke', () => M.std({ color: '#4a382b', roughness: .05, transparent: true, opacity: .72, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }));
/** Everything that can fill an outline. Solid fillings get a face on both sides when seen from both. */
function fill(kind, P, w, h, { pic = 0, i = 0, tone = '#ffffff', both = false, paint }) {
  if (kind === 'glass') return [[sheet(P), ribbed()]]; if (kind === 'smoke') return [[sheet(P), smoke()]];
  const F = M.PAPERS[kind] ? [[sheet(P), M.paper(kind)]] : kind === 'print' ? pichwai(P, w, h, (pic + i) % 6, tone) : kind === 'peacock' || kind === 'pond' ? mural(P, w, h, 'mural-' + kind, pic + i, tone) : kind === 'cane' ? [[sheet(P), caneMat()]] : kind === 'mirror' ? [[sheet(P), M.mirrorMat()]] : [[sheet(P), M.paint(paint || '#e9e1d2')]];
  return both ? F.flatMap(([g, m]) => [[at(g, 0, 0, .003), m], [at(g, 0, 0, -.003, Math.PI), m]]) : F;
}

/* ================= arched panels on the wall ================= */
export const archW = (o) => o.n * (o.w + .002) + (o.n - 1) * o.gap + o.fw * 2;
export function arches(o) {
  const P = [], f = M.METALS[o.frame] ? M.metal(o.frame) : finish(o.frame), step = o.w + o.gap, path = outline[o.shape](o.w, o.h), pts = path.map((q) => [q[0], q[1]]), fr = sweep(path, moulding(o.fw, .024), -.018), start = o.fill === 'print' ? o.pic : o.n === 3 ? 0 : 1;
  for (let i = 0; i < o.n; i++) { const x = (i - (o.n - 1) / 2) * step; P.push([at(fr, x, o.fw, 0), f]); for (const [g, m] of fill(o.fill, pts, o.w, o.h, { pic: start, i, tone: o.tone, paint: o.plain })) P.push([at(g, x, o.fw, -.012), m]); }
  const wall = -.0215, y0 = -o.y, y1 = H - o.y, h = o.h + o.fw * 2; if (o.lines) for (let i = 0; i < o.n; i++) { const x = (i - (o.n - 1) / 2) * step, m = M.lacquer('#b9b3a8', .7); if (y1 - h > .02) P.push([at(cyl(.0022, y1 - h, .0022, 8), x, h - .004, wall), m]); if (o.y > .1) P.push([at(cyl(.0022, o.y - .09, .0022, 8), x, y0 + .09, wall), m]); }
  if (o.drops && o.n > 1) { const gold = M.metal('gold'), sh = new THREE.Shape(), a = .052, b = .078; sh.moveTo(0, -b); sh.bezierCurveTo(.008, -b * .62, a, -b * .5, a, 0); sh.bezierCurveTo(a, b * .5, .008, b * .62, 0, b); sh.bezierCurveTo(-.008, b * .62, -a, b * .5, -a, 0); sh.bezierCurveTo(-a, -b * .5, -.008, -b * .62, 0, -b); const g = new THREE.ExtrudeGeometry(sh, { depth: .004, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 4, curveSegments: 20 }), glass = [['#dfe4e4', .05], ['#dcb49c', .07], ['#5a4a42', .06]].map(([c, r]) => M.M('drop' + c, () => M.std({ color: c, metalness: 1, roughness: r }))); for (let i = 0; i < o.n - 1; i++) { const x = (i + 1 - (o.n - 1) / 2) * step - step / 2; P.push([at(rbox(.016, y1 - y0 - .09, .005, .001), x, y0 + .09, wall), gold]); [.79, .53, .25].forEach((k, j) => P.push([at(g, x, o.h * k, wall + .004), glass[j]])); } }
  return build(P);
}

/* ================= brass screen, floor to ceiling ================= */
const T = .0125; export const screenW = (o) => o.n * o.pw + (o.n - 1) * o.gap + T * 2;
export function screen(o) {
  const P = [], m = M.metal(o.met), w = o.pw, y0 = o.rod + T, y1 = H - o.rod - T, weld = T * 1.9, L = y1 - y0 - w - weld, long = capsule(w, L), ring = capsule(w, w), tl = sweep(long, round(T, 1.15)), tr = sweep(ring, round(T, 1.15)), pl = long.map((q) => [q[0], q[1]]), pr = ring.map((q) => [q[0], q[1]]); let k = 0;
  const pole = cyl(.0095, o.rod + .004, .0095, 20), foot = cyl(.034, .007, .032, 36), collar = cyl(.0145, .022, .0145, 20), bead = new THREE.SphereGeometry(T * .8, 16, 12);
  for (let i = 0; i < o.n; i++) {
    const x = (i - (o.n - 1) / 2) * (w + o.gap), up = (i % 2 === 0) !== o.swap, yl = up ? y0 : y0 + w + weld, yr = up ? y0 + L + weld : y0; // up: the circle sits on top
    const lk = o.long === 'mix' ? (up !== o.swap ? 'print' : 'glass') : o.long, rk = o.ring !== 'match' ? o.ring : lk === 'glass' ? 'glass' : 'cane';
    P.push([at(tl, x, yl, 0), m], [at(tr, x, yr, 0), m], [at(bead, x, up ? yr - weld / 2 : yl - weld / 2, 0), m]); const by = { both: true, tone: o.tone };
    for (const [g, q] of fill(lk, pl, w, L, { ...by, pic: o.pic, i: lk === 'print' ? k++ : 0 })) P.push([at(g, x, yl, 0), q]); for (const [g, q] of fill(rk, pr, w, w, by)) P.push([at(g, x, yr, 0), q]);
    P.push([at(pole, x, 0, 0), m], [at(foot, x, 0, 0), m], [at(collar, x, o.rod - .014, 0), m], [at(pole, x, H - o.rod - .004, 0), m], [at(foot, x, H, 0, 0, Math.PI), m], [at(collar, x, H - o.rod - .008, 0), m]);
  }
  return build(P);
}
