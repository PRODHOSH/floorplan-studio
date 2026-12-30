import * as THREE from 'three';
import { patch, U } from './shaders.js';
import { ROOMS, ROOM_IDS } from './plan.js';

const loader = new THREE.TextureLoader(); const cache = new Map();
export const manager = loader.manager;
export let maxAniso = 8; let onTexture = null; export const whenTexture = (f) => { onTexture = f; };
export const setAniso = (n) => { maxAniso = n; };
/** size: how many metres one repeat covers (number or [u,v]) */
export function tex(name, size = 1, srgb = false, rot = 0) {
  const k = [name, size, srgb, rot].join('|'); if (cache.has(k)) return cache.get(k);
  let base = cache.get('img:' + name);
  if (!base) { base = loader.load(`tex/${name}.webp`, () => { base.userData.ready = true; for (const c of base.userData.kids) c.needsUpdate = true; onTexture && onTexture(); }); base.userData.kids = []; cache.set('img:' + name, base); }
  const T = base.clone(); T.version = 0; base.userData.kids.push(T); if (base.userData.ready) T.needsUpdate = true;
  T.wrapS = T.wrapT = THREE.RepeatWrapping; T.anisotropy = maxAniso;
  const [a, b] = Array.isArray(size) ? size : [size, size]; T.repeat.set(1 / a, 1 / b); T.rotation = rot;
  T.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; cache.set(k, T); return T;
}

/* ---- room variants: same material, but reflecting the room it stands in ---- */
const variants = new Map(); export const roomEnv = {};
for (const id of ROOM_IDS) { const b = ROOMS[id].box; roomEnv[id] = { tex: null, mats: new Set(), box: { uBoxMin: { value: new THREE.Vector3(b.x0, 0, b.z0) }, uBoxMax: { value: new THREE.Vector3(b.x1, ROOMS[id].h, b.z1) }, uBoxPos: { value: new THREE.Vector3(ROOMS[id].cx, 1.45, ROOMS[id].cz) } } }; }
export function forRoom(m, id) {
  if (!m || !m.isMeshStandardMaterial || !id) return m;
  const base = m.userData.base || m; const k = base.uuid + id; if (variants.has(k)) return variants.get(k);
  const c = base.clone(); const o = { ...(base.userData.planner || {}), room: id, box: roomEnv[id].box }; c.userData = { ...base.userData };
  patch(c, o); c.userData.base = base; c.envMap = roomEnv[id].tex; c.userData.planner = o; roomEnv[id].mats.add(c); variants.set(k, c); return c;
}
export function setRoomEnv(id, t) { const e = roomEnv[id]; e.tex = t; for (const m of e.mats) { const first = !m.envMap; m.envMap = t; if (first) m.needsUpdate = true; } }
export function assignRoom(obj, id) { obj.traverse((o) => { if (o.isMesh && o.material && !o.userData.keepMat) o.material = Array.isArray(o.material) ? o.material.map((m) => forRoom(m, id)) : forRoom(o.material, id); }); }
/** Change a live material and every room copy of it. */
export function tweak(m, fn) { const b = m.userData.base || m; fn(b); for (const id of ROOM_IDS) { const v = variants.get(b.uuid + id); if (v) fn(v); } }

const std = (p, o) => patch(new THREE.MeshStandardMaterial(p), o);
const phys = (p, o) => patch(new THREE.MeshPhysicalMaterial(p), o);
const memo = new Map(); const M = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const nv = (s) => new THREE.Vector2(s, s);

/* Break up big painted walls with a very low frequency noise in colour and gloss: no two metres look the same. */
const drift = (amt) => (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = ( modelMatrix * vec4( transformed, 1. ) ).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform sampler2D uNoise;')
    .replace('#include <map_fragment>', `#include <map_fragment>\nfloat dn = texture2D( uNoise, vWp.xz * .11 + vWp.y * vec2( .13, .07 ) ).r + texture2D( uNoise, vWp.zx * .43 + vWp.y * .37 ).r * .5 - .75; diffuseColor.rgb *= 1. + dn * ${amt.toFixed(3)};`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor + dn * .10, .04, 1. );');
};
export const paint = (color, live = false) => { const mk = () => std({ color, roughness: .78, normalMap: tex('wall_n', 1.1), normalScale: nv(.12) }, { fragment: drift(.045), key: 'paint' }); return live ? mk() : M('paint' + color, mk); };

/* ---- floors ---- (uv already laid out tile by tile, so no repeat here) */
const own = (n, srgb) => tex(n, 1, srgb);
export const FLOORS = {
  marble:  { name: 'White marble', note: '1200 × 1800, polished', tile: [1.2, 1.8], map: 'marble', tint: '#ffffff', gloss: 1, mirror: 2.6 },
  marbleS: { name: 'White marble, matte', note: '600 × 600, anti-skid', tile: [.6, .6], map: 'marble', tint: '#fbf7ee', gloss: 3.1, mirror: 5.5 },
  cream:   { name: 'Cream marble', note: '1200 × 1800, polished', tile: [1.2, 1.8], map: 'marble', tint: '#efdfc2', gloss: 1, mirror: 2.6 },
  oak:     { name: 'Oak plank', note: '200 × 1200, matt', tile: [.2, 1.2], map: 'planks', tint: '#ffffff', gloss: 1, mirror: 5.6 },
  walnut:  { name: 'Walnut plank', note: '200 × 1200, matt', tile: [.2, 1.2], map: 'planks', tint: '#9a6d4c', gloss: .9, mirror: 5.4 },
  grey:    { name: 'Grey plank', note: '200 × 1200, matt', tile: [.2, 1.2], map: 'planks', tint: '#bdbfc2', gloss: 1, mirror: 5.6 },
  slate:   { name: 'Grey stone', note: '300 × 300, anti-skid', tile: [.3, .3], map: 'slate', tint: '#a3a19b', gloss: 1, mirror: 6, gap: .0045 },
  terracotta: { name: 'Terracotta', note: '300 × 300, matt', tile: [.3, .3], map: 'slate', tint: '#c47d58', gloss: 1, mirror: 6, gap: .0045 },
  granite: { name: 'Speckled granite', note: '800 × 800, satin', tile: [.8, .8], map: 'granite', tint: '#8d8880', gloss: 1.6, mirror: 3.8 },
};
export function floorMat(k) {
  return M('floor' + k, () => { const f = FLOORS[k]; const wood = f.map === 'planks', gr = ['granite', 'slate'].includes(f.map);
    return std({ color: f.tint, map: own(f.map, true), normalMap: gr ? null : own(f.map + '_n'), normalScale: nv(wood ? .8 : .25), roughnessMap: gr ? null : own(f.map + '_r'), roughness: f.map === 'slate' ? .5 : gr ? .3 : Math.min(f.gloss, 1), vertexColors: true },
      { mirror: f.mirror, key: 'floor' + f.gloss, fragment: (s) => {
        s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${f.gloss > 1 ? `roughnessFactor = clamp( roughnessFactor * ${f.gloss.toFixed(2)}, 0., 1. );` : ''}`); } }); });
}
/** Tiles on bathroom walls. */
export const WALLTILES = { marble: ['White marble', '#fffdf8'], cream: ['Cream marble', '#efdfc2'], sage: ['Sage', '#a9b49b'], blue: ['Mist blue', '#a9bcc6'], clay: ['Clay', '#e0c0ae'] };
export const wallTile = (k = 'marble') => M('wtile' + k, () => std({ map: own('marble', true), roughnessMap: own('marble_r'), roughness: 1, normalMap: own('marble_n'), normalScale: nv(.2), vertexColors: true, color: (WALLTILES[k] || WALLTILES.marble)[1] }));
export const PAPERS = { flower: ['Flowers and stones', .96], cross: ['Small crosses', [.22, .208]], star: ['Red stars', [.38, .532]], leaf: ['Golden leaves', .8], bloom: ['Block print', .8] };
export const paper = (k = 'bloom') => M('paper' + k, () => std({ map: tex('paper-' + (PAPERS[k] ? k : 'bloom'), (PAPERS[k] || PAPERS.bloom)[1], true), normalMap: tex('linen_n', .12), normalScale: nv(.12), roughness: k === 'flower' ? .5 : .82 }));
export const splash = (c = '#ebe6da') => M('splash' + c, () => WOODS[c] ? wood(c) : std({ color: c, map: tex('marble', [1.2, 1.8], true), roughness: .14 }));
export const grout = (c = '#8d7f69') => M('grout' + c, () => std({ color: c, roughness: .95 }));

/* ---- woods, laminates, fabrics, metals, stone ---- */
export const WOODS = { teak: 'Teak', oak: 'Oak', walnut: 'Walnut', ash: 'Ash' };
export const wood = (n = 'teak', gloss = .52, rot = 0) => M(`w${n}${gloss}${rot}`, () => std({ color: n === 'walnut' ? '#cfdcc6' : '#ffffff', map: tex(n, [.9, .9], true, rot), normalMap: tex(n + '_n', [.9, .9], false, rot), normalScale: nv(.5), roughness: gloss }));
export const lacquer = (c, gloss = .42) => M(`l${c}${gloss}`, () => std({ color: c, roughness: gloss, normalMap: tex('wall_n', .5), normalScale: nv(.05) }));
export const highGloss = (c) => M('hg' + c, () => phys({ color: c, roughness: .35, clearcoat: 1, clearcoatRoughness: .04 }));
export const FABRICS = { linen: 'Linen', velvet: 'Velvet', boucle: 'Bouclé', leather: 'Leather' };
export const fabric = (kind, c) => M(`f${kind}${c}`, () => {
  if (kind === 'velvet') return phys({ color: c, map: tex('velvet', .5, true), normalMap: tex('velvet_n', .5), normalScale: nv(.5), roughness: .82, sheen: 1, sheenRoughness: .32, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), .45) });
  if (kind === 'leather') return phys({ color: c, map: tex('leather', .6, true), normalMap: tex('leather_n', .6), normalScale: nv(.8), roughness: .46, clearcoat: .15, clearcoatRoughness: .4 });
  if (kind === 'boucle') return phys({ color: c, map: tex('boucle', .3, true), normalMap: tex('boucle_n', .3), normalScale: nv(1.6), roughness: .96, sheen: .5, sheenRoughness: .7, sheenColor: new THREE.Color(c) });
  return phys({ color: c, map: tex('linen', .42, true), normalMap: tex('linen_n', .42), normalScale: nv(.9), roughness: .92, sheen: .35, sheenRoughness: .6, sheenColor: new THREE.Color(c) });
});
export const jute = (c = '#c9ad82') => M('j' + c, () => std({ color: c, map: tex('jute', .45, true), normalMap: tex('jute_n', .45), normalScale: nv(1.4), roughness: .97 }));
export const METALS = { gold: ['#e8c07a', .17], brass: ['#b98a3e', .26], steel: ['#c9c9c7', .24], black: ['#1b1a19', .42], bronze: ['#5b4130', .36] };
export const metal = (k = 'steel') => M('m' + k, () => std({ color: METALS[k][0], metalness: k === 'black' ? .55 : 1, roughness: METALS[k][1], roughnessMap: null }));
export const chrome = () => M('chrome', () => std({ color: '#e9eaeb', metalness: 1, roughness: .07 }));
export const stone = (c = '#a8957a', gloss = .24) => M(`s${c}${gloss}`, () => std({ color: c, map: tex('granite', .8, true), roughness: gloss }));
export const marbleTop = (c = '#ffffff') => M('mt' + c, () => std({ color: c, map: tex('marble', [1.2, 1.8], true), roughness: .16 }));
export const ceramic = (c = '#f6f5f1') => M('ceramic' + c, () => phys({ color: c, roughness: .16, clearcoat: .6, clearcoatRoughness: .05 }));
export const plastic = (c, r = .5) => M(`p${c}${r}`, () => std({ color: c, roughness: r }));
export const blackMirror = () => M('bmirror', () => std({ color: '#4a4846', metalness: 1, roughness: .035 }));
export const mirrorMat = () => M('mirror', () => std({ color: '#eef1f0', metalness: 1, roughness: .02 }));
export const emissive = (c, i = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), toneMapped: false });
/** Thin cloth that glows when lit from behind. */
export const sheer = (c, open = .16) => M('sh' + c + open, () => std({ color: c, map: tex('linen', .35, true), normalMap: tex('linen_n', .35), normalScale: nv(.7), roughness: .95, side: THREE.DoubleSide, transparent: open > 0, opacity: 1 - open }, { sss: open > .1 ? '#fff4e2' : '#8f8474', sssPow: 5 }));
export const shade = (c) => M('shade' + c, () => std({ color: c, map: tex('linen', .3, true), roughness: .95, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0 }, { sss: '#ffdcae' }));

/* window glass: tints what is behind it, then adds the reflection */
export const glassTint = (c) => M('gt' + c, () => new THREE.MeshBasicMaterial({ color: c, blending: THREE.MultiplyBlending, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide }));
export const glassShine = () => M('gs', () => std({ color: '#000000', roughness: .03, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }));
export const clearGlass = (c = '#dfeae8', o = .16) => M('cg' + c + o, () => std({ color: c, roughness: .04, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 }));
export { std, phys, M, nv };
