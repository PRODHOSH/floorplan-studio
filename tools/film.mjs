// node tools/film.mjs <folder> [stills|film]   takes the README pictures of Banyan House. tools/film.py turns the frames into docs/tour.gif.
import fs from 'node:fs'; import { launch, open, serve } from '../skills/floorplan-studio/scripts/chrome.mjs';
const [out, what] = process.argv.slice(2), dir = 'skills/floorplan-studio/assets/planner', film = what === 'film'; fs.mkdirSync(out, { recursive: true });
const s = await serve(dir), b = await launch(dir, film ? [840, 525] : [1600, 1000], film ? 1 : 1.25), log = new Set(), { page: g, settle } = await open(b, s.url, log);
const hide = await g.addStyleTag({ content: '#panel,#head,#views,#sun,#hint,#over,#show,#labels,#bar{display:none!important}' }), bare = (on) => g.evaluate((el, on) => { el.disabled = !on; UI.wide(on); if (on) A.app.camera.setViewOffset(A.app.w, A.app.h, 0, 0, A.app.w, A.app.h); }, hide, on);
let n = 0; const snap = async (name, wait = 40) => { await settle(wait); await g.screenshot({ path: `${out}/${name ?? String(n++).padStart(3, '0')}.png` }); }, ease = (t) => t * t * (3 - 2 * t);
const at = (r) => g.evaluate((r) => go('walk', { room: r, dur: .05 }), r), set = (k) => g.evaluate((k) => { const v = A.nav; if (k.o) { go.set({ az: k.o[0], el: k.o[1], d: k.o[2] }); Object.assign(v.orbit, { az: k.o[0], el: k.o[1], d: k.o[2] }); } if (k.w) { v.pos.x = k.w[0]; v.pos.z = k.w[1]; v.yaw = k.w[2]; v.pitch = k.w[3] ?? v.pitch; } A.app.post.acc.n = 0; A.invalidate(); }, k), here = () => g.evaluate(() => [A.nav.pos.x, A.nav.pos.z, A.nav.yaw, A.nav.pitch]);
const opt = (type, o) => g.evaluate((t, o) => { const i = A.app.state.items.find((i) => i.type === t); for (const [k, v] of Object.entries(o)) PL.setOpt(i.id, k, v); }, type, o), hour = async (h) => { await g.evaluate((h) => { A.app.state.hour = h; A.L.setTime(h); A.relight(null, 0); }, h); await new Promise((r) => setTimeout(r, 300)); };
if (film) {
  await bare(true); await g.evaluate(() => go('overview', { dur: .05 })); await settle(); for (let i = 0; i < 20; i++) { const t = ease(i / 19); await set({ o: [-.95 + t * .5, .98 - t * .08, 25 - t * 4] }); await snap(null, 8); }
  await at('living'); await settle(); let p = await here(); for (let i = 0; i < 20; i++) { const t = ease(i / 19); await set({ w: [p[0], p[1], p[2] + .3 - t * .42, p[3]] }); await snap(null, 10); }
  for (const c of ['#38513f', '#22435c', '#b5653f']) { await opt('sofa', { c }); await new Promise((r) => setTimeout(r, 250)); await snap(null, 24); }
  await hour(19.6); await snap(null, 30); await hour(15.5); await opt('sofa', { c: '#e9e1d2' });
  for (const r of ['kitchen', 'second_bed']) { await at(r); await settle(); p = await here(); for (let i = 0; i < 16; i++) { const t = ease(i / 15); await set({ w: [p[0] - Math.sin(p[2]) * t * .22, p[1] - Math.cos(p[2]) * t * .22, p[2] + .12 - t * .24, p[3]] }); await snap(null, 10); } }
} else {
  await g.evaluate(() => go('overview', { dur: .05 })); await new Promise((r) => setTimeout(r, 500)); await bare(false); await g.addStyleTag({ content: '#hint{visibility:hidden}' }); await snap('planner', 60);
  const id = await g.evaluate(() => { const i = A.app.state.items.find((i) => i.type === 'run'); go('walk', { room: i.room, dur: .05 }); PL.select(i.id); return i.id; }); await new Promise((r) => setTimeout(r, 900)); await snap('edit', 60); await g.evaluate(() => PL.select(null));
  await bare(true); for (const r of ['living', 'kitchen', 'dining', 'main_bed', 'second_bed', 'ensuite']) { await at(r); await snap(r, 60); } await hour(19.6); await at('living'); await snap('evening', 60);
}
console.log([...log].join('\n') || 'done'); await b.close(); s.stop(); process.exit(0);
