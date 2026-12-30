import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export { mergeGeometries };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Collects quads into one geometry, with uv in metres unless given. */
export class Quads {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(o, u, v, uv = null, tone = 1) { // o corner, u and v edge vectors, normal = u x v
    const k = this.p.length / 3, n = u.clone().cross(v).normalize(), U = u.length(), W = v.length();
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.p.push(o.x + u.x * a + v.x * b, o.y + u.y * a + v.y * b, o.z + u.z * a + v.z * b); this.n.push(n.x, n.y, n.z); this.c.push(tone, tone, tone); }
    if (uv) this.u.push(...uv); else { const s = Math.abs(n.y) > .5 ? [o.x, -o.z] : [Math.abs(n.x) > .5 ? -o.z * Math.sign(n.x) : o.x * Math.sign(n.z), o.y]; this.u.push(s[0], s[1], s[0] + U, s[1], s[0] + U, s[1] + W, s[0], s[1] + W); }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this;
  }
  box(x0, y0, z0, x1, y1, z1, skip = '') { const dx = V(x1 - x0, 0, 0), dy = V(0, y1 - y0, 0), dz = V(0, 0, z1 - z0);
    if (!skip.includes('t')) this.quad(V(x0, y1, z1), dx, V(0, 0, z0 - z1)); if (!skip.includes('b')) this.quad(V(x0, y0, z0), dx, dz);
    if (!skip.includes('s')) this.quad(V(x0, y0, z1), dx, dy); if (!skip.includes('n')) this.quad(V(x1, y0, z0), V(x0 - x1, 0, 0), dy);
    if (!skip.includes('e')) this.quad(V(x1, y0, z1), V(0, 0, z0 - z1), dy); if (!skip.includes('w')) this.quad(V(x0, y0, z0), dz, dy); return this; }
  get empty() { return !this.i.length; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const rnd = (s) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
export { rnd };

/** Lay real tiles over a rectangle: every tile is its own piece of the scan, flipped or turned so none repeat next to each other. */
export function tiles(q, o, uDir, vDir, w, h, { tile, map, gap = .0018, seed = 1, stagger = 0, ox = 0, oy = 0 }) {
  const [tw, th] = tile; let col = 0;
  for (let x = -ox; x < w - 1e-4; x += tw, col++) {
    const shift = stagger ? ((col * stagger) % 1) * th : 0; let row = 0;
    for (let y = -oy - shift; y < h - 1e-4; y += th, row++) {
      const x0 = Math.max(x + gap / 2, 0), x1 = Math.min(x + tw - gap / 2, w), y0 = Math.max(y + gap / 2, 0), y1 = Math.min(y + th - gap / 2, h); if (x1 - x0 < .004 || y1 - y0 < .004) continue;
      const s = seed * 13.7 + col * 7.13 + row * 3.71, fx = rnd(s) > .5, fy = rnd(s + 1) > .5; let a0 = (x0 - x) / tw, a1 = (x1 - x) / tw, b0 = (y0 - y) / th, b1 = (y1 - y) / th; if (fx) { a0 = 1 - a0; a1 = 1 - a1; } if (fy) { b0 = 1 - b0; b1 = 1 - b1; }
      let uv;
      if (map === 'planks') { const k = Math.floor(rnd(s + 2) * 4), v = (a) => 1 - (k + .04 + a * .92) / 4; uv = [b0, v(a0), b0, v(a1), b1, v(a1), b1, v(a0)]; }
      else { const sx = tw / 1.2, sy = th / 1.8, cx = Math.floor(rnd(s + 3) / sx * .999) * sx * (sx < 1 ? 1 : 0), cy = sy < 1 ? rnd(s + 4) * (1 - sy) : 0; const A = (a) => cx % 1 + a * Math.min(sx, 1), B = (b) => cy + b * Math.min(sy, 1); uv = [A(a0), B(b0), A(a1), B(b0), A(a1), B(b1), A(a0), B(b1)]; }
      q.quad(o.clone().addScaledVector(uDir, x0).addScaledVector(vDir, y0), uDir.clone().multiplyScalar(x1 - x0), vDir.clone().multiplyScalar(y1 - y0), uv, .955 + rnd(s + 5) * .09);
    }
  }
}

/* ---- furniture helpers: all put their origin at the bottom centre ---- */
const uvBox = (g, s = 1) => { // metre based box projection
  const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let a, b; if (ay >= ax && ay >= az) { a = p.getX(i); b = p.getZ(i); } else if (ax >= az) { a = p.getZ(i); b = p.getY(i); } else { a = p.getX(i); b = p.getY(i); } u[i * 2] = a * s; u[i * 2 + 1] = b * s; }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };
export { uvBox };
export const rbox = (w, h, d, r = .006, seg = 2) => uvBox(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)).translate(0, h / 2, 0));
export const cyl = (r, h, r2 = r, s = 32) => { const g = new THREE.CylinderGeometry(r2, r, h, s).translate(0, h / 2, 0); return g; };
export const at = (g, x, y, z, ry = 0, rx = 0, rz = 0) => { const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)); return g.clone().applyMatrix4(m); };
// profiles may be written top-down or bottom-up; the winding is put right here so the outside always faces out
export const lathe = (pts, s = 48) => { let a = 0; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; a += x0 * y1 - x1 * y0; } return new THREE.LatheGeometry(a < 0 ? [...pts].reverse().map(([x, y]) => new THREE.Vector2(x, y)) : pts.map(([x, y]) => new THREE.Vector2(x, y)), s); };
export const tube = (pts, r, s = 48, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), closed, 'centripetal'), s, r, 10, closed);
const vnoise = (x, y, z) => Math.sin(x * 1.7 + 3.1 * Math.sin(y * 1.3 + z)) * .5 + Math.sin(y * 2.9 + 1.7 * Math.sin(z * 2.1 - x)) * .3 + Math.sin(z * 4.3 + x * 3.7) * .2;
/** Stuffed cushion: puffed faces, soft seams, a few wrinkles running out of the corners. */
export function cushion(w, h, d, { puff = .25, r = .05, seed = 1, wrinkle = .006, seg = 14 } = {}) {
  let g = new THREE.BoxGeometry(w, h, d, seg, Math.max(5, Math.round(seg * .45)), seg); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) / w * 2, y = p.getY(i) / h * 2, z = p.getZ(i) / d * 2;
    const rr = [Math.min(r / w * 2, .9), Math.min(r / h * 2, .98), Math.min(r / d * 2, .9)], q = [x, y, z], e = q.map((v, k) => Math.max(Math.abs(v) - (1 - rr[k]), 0) / rr[k]), l = Math.hypot(...e);
    if (l > 1e-5) for (let k = 0; k < 3; k++) if (e[k] > 0) q[k] = Math.sign(q[k]) * ((1 - rr[k]) + rr[k] * (e[k] / l) * Math.min(Math.max(...e), 1) * Math.min(1, l));
    [x, y, z] = q; const fx = 1 - x * x, fz = 1 - z * z, fy = 1 - y * y;
    const bulge = 1 + puff * Math.pow(Math.max(fx, 0), .55) * Math.pow(Math.max(fz, 0), .55); const side = 1 + puff * .10 * Math.max(fy, 0);
    let X = x * w / 2 * side, Y = y * h / 2 * bulge, Z = z * d / 2 * side; const n = vnoise(X * 14 + seed * 5, Y * 9 + seed, Z * 14 - seed * 3); Y += n * wrinkle * (y > 0 ? 1 : .3); X += n * wrinkle * .5; p.setXYZ(i, X, Y, Z);
  }
  g.deleteAttribute('normal'); const uv = g.attributes.uv; g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4); g.computeVertexNormals(); return uvBox(g).translate(0, h / 2, 0);
}
export const mesh = (g, m, o = {}) => { const k = new THREE.Mesh(g, m); k.castShadow = o.cast !== false; k.receiveShadow = o.receive !== false; if (o.name) k.name = o.name; return k; };
/** Group parts by material and merge each group: a sofa is 3 draw calls, not 30. */
export function build(parts, name = '') {
  const g = new THREE.Group(); g.name = name; const by = new Map(); for (const [geo, mat] of parts) { if (!by.has(mat)) by.set(mat, []); let x = geo.index ? geo.toNonIndexed() : geo; x = x.clone(); for (const a of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(a)) x.deleteAttribute(a); by.get(mat).push(x); }
  for (const [mat, l] of by) g.add(mesh(l.length > 1 ? mergeGeometries(l) : l[0], mat)); return g;
}
