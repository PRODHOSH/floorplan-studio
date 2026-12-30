// Reads a home.json and works out everything the drawing implies: walls, openings, rails and mistakes.
// Plain JavaScript with no browser parts, so the planner and scripts/check.mjs share one truth.
// Inside, lengths are feet: x to the right, y down the page. home.json may be in metres ("units": "m") or feet ("ft").
export const FT = 0.3048;
export const KINDS = { main: 'front door', door: 'door', open: 'opening', slider: 'sliding door', window: 'window', casement: 'window', vent: 'vent' };
export const TYPES = ['living', 'dining', 'kitchen', 'bedroom', 'study', 'bathroom', 'hall', 'balcony', 'utility', 'pooja', 'store'];
const DEF = { main: [0, 2.13, 1.05], door: [0, 2.1, .9], open: [0, 2.2, 1.2], slider: [0, 2.2, 2.1], window: [.95, 2.13, 1.5], casement: [.95, 2.13, 1.2], vent: [1.6, 2.13, .6] }; // sill, head, width in metres
const FLOOR = { living: 'oak', dining: 'oak', kitchen: 'marbleS', bedroom: 'oak', study: 'oak', bathroom: 'slate', hall: 'oak', balcony: 'terracotta', utility: 'slate', pooja: 'marble', store: 'slate' };
const uniq = (l) => { const s = [...l].sort((a, b) => a - b), o = []; for (const v of s) if (!o.length || v - o.at(-1) > 1e-4) o.push(v); return o; };
const within = (r, x, y) => x > r[0] && x < r[2] && y > r[1] && y < r[3];
const num = (v) => typeof v === 'number' && Number.isFinite(v);

export function readHome(h) {
  const errors = [], notes = [], bad = (t) => errors.push(t), note = (t) => notes.push(t), units = h.units === 'ft' ? 'ft' : 'm', k = units === 'ft' ? 1 : 1 / FT, m = 1 / FT;
  if (h.units && !['m', 'ft'].includes(h.units)) bad(`"units" must be "m" or "ft", not "${h.units}".`);
  const show = (ft) => units === 'ft' ? ftin(ft * FT) : `${(ft * FT).toFixed(2)} m`;
  const H = num(h.height) ? h.height * k * FT : 2.8, outer = (h.walls?.outer ?? .23 / FT / k) * k, inner = (h.walls?.inner ?? .115 / FT / k) * k; if (H < 2.4 || H > 3.6) bad(`The ceiling height comes out at ${H.toFixed(2)} m. 2.4 to 3.6 m is supported.`);
  /* rooms */
  const rooms = {}; for (const [id, r] of Object.entries(h.rooms || {})) {
    if (!/^[a-z][a-z0-9_]*$/.test(id)) bad(`Room id "${id}": use small letters, digits and _.`);
    if (!Array.isArray(r.rect) || r.rect.length !== 4 || !r.rect.every(num)) { bad(`${id}: "rect" must be [left, top, right, bottom].`); continue; }
    const q = r.rect.map((v) => v * k), w = q[2] - q[0], d = q[3] - q[1]; if (w <= 0 || d <= 0) { bad(`${id}: "rect" has no size. It is [left, top, right, bottom], with y going down.`); continue; }
    if (r.type && !TYPES.includes(r.type)) bad(`${id}: type "${r.type}" is not one of ${TYPES.join(', ')}.`);
    const type = r.type || 'living'; rooms[id] = { id, name: r.name || id, type, r: q, wet: type === 'bathroom', open: type === 'balcony', floor: r.floor || FLOOR[type], src: r };
    if (Math.min(w, d) * FT < .6) note(`${r.name || id} is only ${show(Math.min(w, d))} wide. Check the reading.`);
    if (r.printed) { const [a, b] = r.printed.map((v) => v * k), tol = .06 * m; if (Math.abs(a - w) > tol || Math.abs(b - d) > tol) bad(`${r.name || id}: printed ${show(a)} × ${show(b)}, drawn ${show(w)} × ${show(d)}.`); }
  }
  const ids = Object.keys(rooms), list = Object.values(rooms); if (!ids.length) { bad('No rooms.'); return { errors, notes, rooms, openings: [], cells: [], ids, H, units }; }
  if (ids.length > 16) bad(`${ids.length} rooms. 16 is the most one planner holds: make a second floor its own home.json.`);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i].r, b = list[j].r, w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), d = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (w > .01 && d > .01) bad(`${list[i].name} and ${list[j].name} overlap by ${show(Math.min(w, d))}.`);
    // two rooms side by side: is the strip between them a wall?
    for (const [over, gap] of [[w, -d], [d, -w]]) if (over > 1 && gap > .01) { if (gap < .06 * m) note(`Only ${show(gap)} between ${list[i].name} and ${list[j].name}. Walls are usually 0.1 m or more. For no wall at all, let the rooms touch.`); else if (gap < outer * 2 - .02 && gap > outer * 1.35) note(`The wall between ${list[i].name} and ${list[j].name} is ${show(gap)} thick. Is something missing there?`); } }
  const roomAt = (x, y, p = 0) => ids.find((id) => { const r = rooms[id].r; return x > r[0] - p && x < r[2] + p && y > r[1] - p && y < r[3] + p; });
  const columns = (h.columns || []).map((c) => c.map((v) => v * k)), wide = list.filter((r) => !r.open).map((r) => [r.r[0] - outer, r.r[1] - outer, r.r[2] + outer, r.r[3] + outer]);
  for (const r of list.filter((r) => r.open)) for (const s of r.src.walls || []) { const [a, b, c, d] = r.r, t = inner; const w = { n: [a - t, b - t, c + t, b], s: [a - t, d, c + t, d + t], w: [a - t, b - t, a, d + t], e: [c, b - t, c + t, d + t] }[s]; if (w) wide.push(w); else bad(`${r.id}: "walls" takes n, e, s and w.`); }
  const solidAt = (x, y) => columns.some((c) => within(c, x, y)) || (!roomAt(x, y) && wide.some((w) => within(w, x, y)));
  /* openings: placed on a side of a room, measured from its left or top corner */
  const openings = []; const names = new Set(); (h.openings || []).forEach((o, i) => {
    const at = `Opening ${i + 1} (${o.kind || '?'} of ${o.room || '?'})`, R = rooms[o.room]; if (!KINDS[o.kind]) return bad(`${at}: kind must be one of ${Object.keys(KINDS).join(', ')}.`); if (!R) return bad(`${at}: there is no room "${o.room}".`); if (!['n', 'e', 's', 'w'].includes(o.wall)) return bad(`${at}: "wall" must be n, e, s or w, as on the page.`); if (!num(o.at)) return bad(`${at}: "at" is missing, the distance from the ${'ns'.includes(o.wall) ? 'left' : 'top'} corner of the room.`);
    const D = DEF[o.kind], ax = 'ns'.includes(o.wall), [x0, y0, x1, y1] = R.r, L = ax ? x1 - x0 : y1 - y0, a0 = o.at * k, w = num(o.width) ? o.width * k : D[2] * m; if (a0 < -.01 || a0 + w > L + .01) return bad(`${at}: runs from ${show(a0)} to ${show(a0 + w)}, but that wall is ${show(L)} long.`);
    const a = (ax ? x0 : y0) + a0, b = a + w, mid = (a + b) / 2, line = { n: y0, s: y1, w: x0, e: x1 }[o.wall], out = 'nw'.includes(o.wall) ? -1 : 1; let t = 0; while (t < 2.2 && (ax ? solidAt(mid, line + out * (t + .01)) : solidAt(line + out * (t + .01), mid))) t += .02; if (t < .02) return bad(`${at}: there is no wall there. Rooms that touch are already open to each other.`); if (t > 2.1) return bad(`${at}: the wall is more than ${show(2.1)} thick. A room is probably missing behind it.`);
    const deep = [a + .05, mid, b - .05].map((s) => { let q = 0; while (q < 2.2 && (ax ? solidAt(s, line + out * (q + .01)) : solidAt(line + out * (q + .01), s))) q += .02; return q; }); if (Math.max(...deep) - Math.min(...deep) > .1) return bad(`${at}: part of it runs into another wall. Move it or make it narrower.`);
    // snap to the exact far face
    const faces = uniq([...list.flatMap((r) => ax ? [r.r[1], r.r[3]] : [r.r[0], r.r[2]]), ...wide.flatMap((r) => ax ? [r[1], r[3]] : [r[0], r[2]])]), far = faces.reduce((p, f) => Math.abs(f - (line + out * t)) < Math.abs(p - (line + out * t)) ? f : p, 1e9), lo = Math.min(line, far), hi = Math.max(line, far), to = roomAt(ax ? mid : far + out * .1, ax ? far + out * .1 : mid) || null;
    if (o.to && o.to !== to && !(o.to === 'outside' && !to)) bad(`${at}: should lead to ${o.to}, but behind it is ${to ? rooms[to].name : 'outside'}.`); if (['door', 'open'].includes(o.kind) && !to) note(`${at}: leads outside. Use "main" for the front door.`); if (['window', 'casement'].includes(o.kind) && to && !rooms[to].open) note(`${at}: this window looks into ${rooms[to].name}.`);
    const into = o.into || (['door', 'main'].includes(o.kind) ? o.room : undefined); if (into && !rooms[into]) return bad(`${at}: "into" names no room.`);
    let id = o.id || `${o.kind}-${o.room}-${o.wall}`; while (names.has(id)) id += '2'; names.add(id); const sill = num(o.sill) ? o.sill * k : D[0] * m, head = Math.min(num(o.head) ? o.head * k : D[1] * m, H / FT); if (head - sill < 1) bad(`${at}: only ${show(head - sill)} high.`);
    openings.push({ id, kind: { window: 'win', casement: 'sash' }[o.kind] || o.kind, says: KINDS[o.kind], a, b, sill, head, hinge: o.hinge === 'end' ? 'b' : 'a', into, room: o.room, to, side: o.wall, wall: { r: ax ? [a, lo, b, hi] : [lo, a, hi, b], axis: ax ? 'x' : 'y' }, rect: ax ? [a, lo, b, hi] : [lo, a, hi, b] });
  });
  for (let i = 0; i < openings.length; i++) for (let j = i + 1; j < openings.length; j++) { const a = openings[i].rect, b = openings[j].rect; if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > .01 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > .01) bad(`${openings[i].id} and ${openings[j].id} overlap. List a door once, from one of its two rooms.`); }
  /* the plan cut into cells, each solid, room, opening or outside */
  const all = [...list.map((r) => r.r), ...wide, ...columns, ...openings.map((o) => o.rect)], xs = uniq(all.flatMap((r) => [r[0], r[2]])), ys = uniq(all.flatMap((r) => [r[1], r[3]])), nx = xs.length - 1, ny = ys.length - 1, HF = H / FT, cells = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2, o = openings.find((o) => within(o.rect, x, y)), solid = solidAt(x, y); cells.push({ i, j, r: [xs[i], ys[j], xs[i + 1], ys[j + 1]], room: solid ? null : roomAt(x, y) || null, o: solid ? o || null : null, spans: !solid ? [] : o ? [[0, o.sill], [o.head, HF]].filter(([p, q]) => q - p > .03) : [[0, HF]] }); }
  const cell = (i, j) => i < 0 || j < 0 || i >= nx || j >= ny ? null : cells[j * nx + i];
  /* wall faces, joined into long pieces */
  const runs = new Map(); for (const c of cells) for (const [side, di, dj] of [['s', 0, 1], ['n', 0, -1], ['e', 1, 0], ['w', -1, 0]]) { const n = cell(c.i + di, c.j + dj); for (const span of c.spans) { let left = [span]; for (const [p, q] of n?.spans || []) left = left.flatMap(([a, b]) => [[a, Math.min(b, p)], [Math.max(a, q), b]].filter(([u, v]) => v - u > .001)); for (const [p, q] of left) { const ax = dj !== 0, line = { s: c.r[3], n: c.r[1], e: c.r[2], w: c.r[0] }[side], who = n?.room || (n?.o ? 'trim' : 'out'), key = [side, line.toFixed(4), who, p.toFixed(3), q.toFixed(3)].join('|'); if (!runs.has(key)) runs.set(key, { side, line, who, y0: p, y1: q, s: [] }); runs.get(key).s.push(ax ? [c.r[0], c.r[2]] : [c.r[1], c.r[3]]); } } }
  const faces = []; for (const f of runs.values()) { f.s.sort((a, b) => a[0] - b[0]); let cur = null; for (const [a, b] of f.s) { if (cur && Math.abs(cur.b - a) < 1e-4) cur.b = b; else faces.push(cur = { side: f.side, line: f.line, who: f.who, y0: f.y0, y1: f.y1, a, b }); } }
  /* open edges of balconies get a rail */
  const rails = []; for (const r of list.filter((r) => r.open)) { const [a, b, c, d] = r.r; for (const [s, ax, line, p, q] of [['n', 1, b, a, c], ['s', 1, d, a, c], ['w', 0, a, b, d], ['e', 0, c, b, d]]) { const out = 'nw'.includes(s) ? -.02 : .02, cuts = uniq([p, q, ...(ax ? xs : ys).filter((v) => v > p && v < q)]); let cur = null; for (let i = 0; i < cuts.length - 1; i++) { const m2 = (cuts[i] + cuts[i + 1]) / 2, x = ax ? m2 : line + out, y = ax ? line + out : m2; if (!solidAt(x, y) && !roomAt(x, y)) { if (cur) cur.b = cuts[i + 1]; else rails.push(cur = { room: r.id, side: s, line, a: cuts[i], b: cuts[i + 1] }); } else cur = null; } } }
  /* can you walk everywhere from the front door? */
  const next = Object.fromEntries(ids.map((id) => [id, new Set()])), join = (a, b) => { if (a && b) { next[a].add(b); next[b].add(a); } }; for (const o of openings) if (['door', 'open', 'slider', 'main'].includes(o.kind)) join(o.room, o.to);
  for (const p of list) for (const q of list) if (p !== q) { const a = p.r, b = q.r, w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), d = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if ((Math.abs(w) < 1e-3 && d > 1.6) || (Math.abs(d) < 1e-3 && w > 1.6)) { join(p.id, q.id); (p.joins ||= []).push(q.id); } }
  const door = openings.find((o) => o.kind === 'main'); if (!door) bad('No front door. Add one opening with kind "main".'); const start = door ? door.into : ids[0], seen = new Set([start]), go = [start]; while (go.length) for (const n of next[go.pop()]) if (!seen.has(n)) { seen.add(n); go.push(n); } for (const id of ids) if (!seen.has(id)) bad(`You cannot walk to ${rooms[id].name}. A door is missing.`);
  for (const r of list) if (!r.open && !['bathroom', 'hall', 'store', 'pooja', 'utility'].includes(r.type) && !openings.some((o) => ['win', 'sash', 'slider'].includes(o.kind) && (o.room === r.id || o.to === r.id)) && !(r.joins || []).length) note(`${r.name} has no window. Check the drawing.`);
  const bounds = [Math.min(xs[0], ...list.map((r) => r.r[0])), Math.min(ys[0], ...list.map((r) => r.r[1])), Math.max(xs.at(-1), ...list.map((r) => r.r[2])), Math.max(ys.at(-1), ...list.map((r) => r.r[3]))];
  return { errors, notes, rooms, ids, openings, cells, faces, rails, columns, xs, ys, bounds, outer, inner, H, units, k, start, show, path: outline(cells, cell) };
}
/** The walls as one SVG path, traced round the outside of every solid part. */
function outline(cells, cell) {
  const full = (c) => c && c.spans.length === 1 && !c.o, E = new Map(), put = (a, b) => { const k = a.map((v) => v.toFixed(3)).join(); if (!E.has(k)) E.set(k, []); E.get(k).push([a, b]); };
  for (const c of cells) if (full(c)) { const [x0, y0, x1, y1] = c.r; if (!full(cell(c.i, c.j - 1))) put([x0, y0], [x1, y0]); if (!full(cell(c.i + 1, c.j))) put([x1, y0], [x1, y1]); if (!full(cell(c.i, c.j + 1))) put([x1, y1], [x0, y1]); if (!full(cell(c.i - 1, c.j))) put([x0, y1], [x0, y0]); }
  let d = ''; const f = (v) => +v.toFixed(3); while (E.size) { const k0 = E.keys().next().value; let e = E.get(k0).pop(); if (!E.get(k0).length) E.delete(k0); const P = [e[0]]; for (let n = 0; n < 9999; n++) { const k = e[1].map((v) => v.toFixed(3)).join(), l = E.get(k); if (!l) break; P.push(e[1]); e = l.pop(); if (!l.length) E.delete(k); } const Q = P.filter((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6; }); if (Q.length > 2) d += 'M' + Q.map((p) => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z'; } return d;
}
export const ftin = (m) => { let i = Math.round(m / .0254); const f = Math.floor(i / 12); i -= f * 12; return `${f}'${i}"`; };
/** Where a piece from "furniture" stands: against a wall, at a point on the plan, or wherever the planner finds best (null). Metres from the plan origin. */
export function spotOf(f, plan, size) {
  const R = plan.rooms[f.room], k = plan.k * FT; if (!R) return null; const [x0, y0, x1, y1] = R.r.map((v) => v * FT), [w, , d] = size;
  if (num(f.x) && num(f.y)) return { x: f.x * k, y: f.y * k, r: -(f.turn || 0) * Math.PI / 180 };
  if (!f.wall) return null; const ax = 'ns'.includes(f.wall), L = ax ? x1 - x0 : y1 - y0, s = f.at === 'middle' || f.at == null ? L / 2 : f.at === 'end' ? L - w / 2 : f.at * k + w / 2, g = .004 + d / 2;
  return { n: { x: x0 + s, y: y0 + g, r: 0 }, s: { x: x0 + s, y: y1 - g, r: Math.PI }, w: { x: x0 + g, y: y0 + s, r: Math.PI / 2 }, e: { x: x1 - g, y: y0 + s, r: -Math.PI / 2 } }[f.wall] || null;
}
