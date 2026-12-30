// The home, in the shape the 3D code uses. Everything comes from home.json through plan-core.js.
import HOME from '#home';
import { readHome, FT, ftin as fi, spotOf } from './plan-core.js';
export { HOME, FT };
export const PLAN = readHome(HOME); if (PLAN.errors.length) throw new Error('home.json: ' + PLAN.errors.join(' '));
const [bx0, by0, bx1, by1] = PLAN.bounds;
export const BOUNDS = PLAN.bounds, CX = (bx0 + bx1) / 2, CY = (by0 + by1) / 2;   // this plan point sits at the world origin
export const X = (x) => (x - CX) * FT, Z = (y) => (y - CY) * FT;                 // plan feet to world metres
export const HW = (bx1 - bx0) * FT / 2, HD = (by1 - by0) * FT / 2;               // half the width and depth of the home
export const SCALE = Math.max(HD / 5.9, HW / 5.55, .55);                         // how far cameras stand back
export const H = PLAN.H, TALL = H - .04, NAME = HOME.name || 'My home', SLUG = NAME.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'home';
export const NORTH = (HOME.north || 0) * Math.PI / 180, LAT = HOME.lat ?? 13;
export const metric = PLAN.units === 'm';
export const ftin = (m) => metric ? `${m.toFixed(2)} m` : fi(m);
export const area = (R) => metric ? `${(R.w * R.d).toFixed(1)} m²` : `${Math.round(R.w * R.d / FT / FT)} sq ft`;
export const ROOMS = PLAN.rooms, ROOM_IDS = PLAN.ids, OPENINGS = PLAN.openings, START = PLAN.start;
export const MAIN_ROOM = ROOM_IDS.find((id) => ROOMS[id].type === 'living') || START;
for (const id of ROOM_IDS) { const R = ROOMS[id], [a, b, c, d] = R.r; Object.assign(R, { h: H, w: (c - a) * FT, d: (d - b) * FT, cx: X((a + c) / 2), cz: Z((b + d) / 2), box: { x0: X(a), z0: Z(b), x1: X(c), z1: Z(d) }, wall: R.src.paint || '#f3f1eb' }); R.dim = metric ? `${R.w.toFixed(2)} × ${R.d.toFixed(2)} m` : `${fi(R.w)} × ${fi(R.d)}`; }
export const COLUMNS = PLAN.columns.map(([a, b, c, d]) => ({ x0: X(a), z0: Z(b), x1: X(c), z1: Z(d) }));
export const roomAt = (x, z, pad = 0) => ROOM_IDS.find((id) => { const b = ROOMS[id].box; return x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad; });
// Ways through, as world rectangles, for walking and for keeping doors clear.
export const DOORWAYS = OPENINGS.filter((o) => ['door', 'main', 'slider', 'open'].includes(o.kind)).map((o) => { const [a, b, c, d] = o.rect; return { o, x0: X(a), x1: X(c), z0: Z(b), z1: Z(d) }; });
// Rooms that touch: the shared edge is a wide way through with no wall.
export const JOINS = []; for (const a of Object.values(ROOMS)) for (const id of a.joins || []) if (a.id < id) { const p = a.box, q = ROOMS[id].box, x0 = Math.max(p.x0, q.x0), x1 = Math.min(p.x1, q.x1), z0 = Math.max(p.z0, q.z0), z1 = Math.min(p.z1, q.z1); JOINS.push({ a: a.id, b: id, x0, x1, z0, z1 }); }
/** World position of a piece listed in home.json. */
export const placeOf = (f, size) => { const s = spotOf(f, PLAN, size); return s && { x: s.x - CX * FT, z: s.y - CY * FT, r: s.r }; };
