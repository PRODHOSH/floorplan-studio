// Bathroom pieces. All stand with their back to a wall, origin at the bottom centre.
import { rbox, cyl, at, tube, build, mesh, finish, M } from './parts.js';
import { wcGeo, basinGeo, skin } from './shell.js';
import { cabinet } from './cupboards.js';
import { H } from './plan.js';
const q2 = Math.PI / 2;
/** Toilet with a cistern, or with the cistern hidden behind a panel. */
export function wc(o) {
  const cer = M.ceramic(), ch = M.chrome(), P = [], d = .62, zb = -d / 2, hung = o.kind === 'hung';
  const bowl = wcGeo().slice(0, 2); if (hung) { for (const k of bowl) P.push([at(k, 0, 0, zb + .02), cer]); P.push([at(rbox(.62, 1.05, .12, .004), 0, 0, zb + .06), M.splash(o.c)], [at(rbox(.62, .02, .13, .003), 0, 1.05, zb + .065), M.stone('#6f6a63', .3)], [at(rbox(.22, .15, .008, .004), 0, .86, zb + .124), ch]); }
  else { for (const k of bowl) P.push([at(k, 0, 0, zb + .1), cer]); P.push([skin([[.40, 0, .1, .16, .078, 5], [.44, 0, .1, .172, .085, 6], [.62, 0, .1, .186, .09, 7], [.75, 0, .1, .192, .092, 7], [.775, 0, .1, .196, .096, 7], [.788, 0, .1, .186, .09, 6]]).translate(0, 0, zb), cer], [at(cyl(.022, .006), 0, .788, zb + .1), ch], [at(rbox(.3, .06, .2, .025, 4), 0, .36, zb + .12), cer]); }
  P.push([at(rbox(.03, .13, .026, .009), -.36, .62, zb + .035), ch], [tube([[-.36, .62, zb + .035], [-.38, .45, zb + .05], [-.36, .3, zb + .05], [-.33, .4, zb + .03]], .0075, 40), M.metal('steel')]); return build(P);
}
/** Basin on a cabinet, with a mirror above. */
export function basin(o) {
  const g = cabinet(o.w, .8, .46, o, [['d', .5], ['d', .5]], { leg: 0, cols: o.w > .9 ? 2 : 1 }), P = [], zb = -.23, ch = o.met === 'steel' ? M.chrome() : M.metal(o.met), xs = o.w > 1.25 ? [-o.w / 4, o.w / 4] : [0]; g.position.y = .0; P.push([at(rbox(o.w + .01, .025, .48, .004), 0, .8, 0), M.stone('#efece5', .2)]);
  for (const x of xs) P.push([at(basinGeo(Math.min(.5, o.w * .8), .36).translate(0, .93, 0), x, 0, zb + .07), M.ceramic()], [at(cyl(.018, .2), x, .825, zb + .055), ch], [tube([[x, 1.02, zb + .055], [x, 1.04, zb + .09], [x, 1.035, zb + .18], [x, 1.01, zb + .2]], .010, 30), ch], [at(rbox(.012, .05, .012, .004), x, 1.03, zb + .05, 0, -.5), ch]);
  if (o.mirror) { const h = .85, y = 1.12; P.push([at(rbox(o.w * .92, h, .02, .004), 0, y, zb + .012), M.metal(o.met === 'steel' ? 'black' : o.met)]); const m = mesh(at(rbox(o.w * .92 - .02, h - .02, .004, .002), 0, y + .01, zb + .024), M.mirrorMat()); g.add(m); if (o.lit) P.push([at(rbox(o.w * .8, .025, .05, .004), 0, y + h + .05, zb + .04), M.metal('black')], [at(rbox(o.w * .78, .004, .04, .002), 0, y + h + .046, zb + .042), M.M('bathled', () => M.emissive('#ffe2bd', 4))]); }
  P.push([at(cyl(.02, .1, .024, 24), -o.w / 2 + .09, .825, zb + .12), M.ceramic('#d9cbb6')], [at(rbox(.07, .02, .05, .008), -o.w / 2 + .1, .825, zb + .24), M.ceramic('#c9d2c4')]); const k = build(P); g.add(k); return g;
}
/** Shower corner: tray, glass and a rain head. */
export function shower(o) {
  const w = o.w, d = o.d, zb = -d / 2, ch = o.met === 'steel' ? M.chrome() : M.metal(o.met), P = [], g = M.metal(o.met === 'steel' ? 'black' : o.met); P.push([at(rbox(w, .015, d, .003), 0, .001, 0), M.stone('#8e8a83', .5)], [at(rbox(w * .5, .004, .07, .001), 0, .016, zb + .09), M.metal('steel')]);
  P.push([at(cyl(.011, 1.18, .011, 16), 0, .98, zb + .05), ch], [tube([[0, 2.14, zb + .05], [0, 2.2, zb + .08], [0, 2.2, zb + .34]], .011, 30), ch], [at(cyl(.12, .012, .12, 40), 0, 2.17, zb + .34), ch], [at(rbox(.2, .05, .04, .012), 0, 1.0, zb + .05), ch], [at(cyl(.022, .035), -.1, 1.025, zb + .06, 0, 0, q2), ch], [at(cyl(.022, .035), .135, 1.025, zb + .06, 0, 0, q2), ch], [at(rbox(.028, .2, .024, .01), .08, 1.5, zb + .09, 0, .25), ch], [tube([[.08, 1.5, zb + .08], [.16, 1.2, zb + .1], [.12, .8, zb + .08], [.03, .98, zb + .06]], .006, 40), M.metal('steel')], [at(rbox(.3, .012, .1, .003), -w / 2 + .2, 1.25, zb + .055), M.stone('#efece5', .25)], [at(cyl(.026, .16, .026, 24), -w / 2 + .13, 1.262, zb + .055), M.ceramic('#7d8a72')], [at(cyl(.026, .13, .026, 24), -w / 2 + .22, 1.262, zb + .055), M.ceramic('#d9cbb6')]);
  const top = Math.min(2.05, H - .3), G = build(P); if (o.glass !== 'none') { const pane = (pw, x, z, r) => { const m = mesh(at(rbox(pw, top - .03, .008, .001), 0, .03, 0), M.clearGlass('#e4efec', .16), { cast: false }); m.position.set(x, 0, z); m.rotation.y = r; m.renderOrder = 4; G.add(m, ...build([[at(rbox(pw, .02, .02, .003), 0, top - .01, 0), g], [at(rbox(pw, .02, .02, .003), 0, .012, 0), g]]).children.map((c) => { c.position.set(x, 0, z); c.rotation.y = r; return c; })); }; pane(o.glass === 'front' ? w * .58 : w, o.glass === 'front' ? -w * .21 : 0, d / 2 - .012, 0); if (o.glass === 'left') pane(d, -w / 2 + .012, 0, q2); if (o.glass === 'right') pane(d, w / 2 - .012, 0, q2); if (o.glass !== 'front') { const x = w * .2; G.add(build([[at(rbox(.02, .4, .03, .006), x, .95, d / 2 + .01), g]])); } } return G;
}
