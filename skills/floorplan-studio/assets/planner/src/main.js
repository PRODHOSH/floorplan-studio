import './style.css';
import * as THREE from 'three';
import gsap from 'gsap';
import * as A from './app.js';
import * as PL from './planner.js';
import * as UI from './ui.js';
import { load, fresh } from './state.js';
import { go, fitView } from './nav.js';
import { waiting } from './furniture.js';
import { NAME, BOUNDS } from './plan.js';

const $ = (s) => document.querySelector(s), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.title = `${NAME}, 3D planner`; $('#name').textContent = NAME;
// the drawing itself is the loading screen
$('#load .draw').innerHTML = `<svg viewBox="${UI.box(BOUNDS)}" role="img" aria-label="Floor plan"><path pathLength="1" d="${UI.planPath()}"/></svg>`; const path = $('#load path'); if (!reduced) gsap.fromTo(path, { strokeDasharray: '0 1' }, { strokeDasharray: '1 0', duration: 2.2, ease: 'power1.inOut' });
const fail = (t) => { $('#load').innerHTML = `<p class="fail">${t}</p>`; };
if (import.meta.env.DEV || location.hash === '#test') Object.assign(window, { A, PL, UI, go }); // for scripts/look.mjs
try {
  const saved = load(), first = !saved, state = saved ? PL.fillIn(saved) : PL.starter(fresh()); await A.init($('#view'), state); PL.firstMark(); for (const id in state.rooms) PL.applyRoom(id, false); PL.sync(); A.L.primeEnvs(A.app.r, A.app.scene); const early = A.warm();
  const ready = new Promise((res) => { let done = false; const f = () => { if (!done) { done = true; res(); } }; THREE.DefaultLoadingManager.onLoad = () => setTimeout(() => waiting.size ? null : f(), 30); setTimeout(f, 15000); });
  $('#loadmsg').textContent = 'Laying the tiles'; await ready; await Promise.race([Promise.all([...waiting]), new Promise((r) => setTimeout(r, 12000))]); await new Promise((r) => requestAnimationFrame(r));
  $('#loadmsg').textContent = 'Mixing the paint'; await early; await A.warm(); UI.mount(); UI.fitSide(); fitView(); A.nav.cut = reduced ? 2.14 : .03; A.relightNow(3); $('#loadmsg').textContent = 'Letting the light in'; await new Promise((r) => setTimeout(r, 30));
  setTimeout(() => { const m = $('#loadmsg'); if (m) m.textContent = 'Letting the light in. The first visit takes a little longer.'; }, 3500);
  const t = performance.now(); while (A.app.bounce.busy && performance.now() - t < 9000) { A.app.bounce.step(40); await new Promise((r) => setTimeout(r, 0)); }
  await A.warm(4000); A.draw(); A.begin(); A.relight(null, reduced ? 0 : 3300); gsap.to('#load', { opacity: 0, duration: reduced ? 0 : .6, onComplete: () => $('#load').remove() }); if (!reduced) rise();
  watch(); if (first) setTimeout(() => UI.hint('Click any piece to change it. Drag to move it. Double-click a room to walk in.', 7000), reduced ? 300 : 3200);
} catch (e) { console.error(e); fail(e.message === 'nogl' ? 'This planner needs WebGL 2, which this browser has switched off. Try a recent Chrome, Edge, Safari or Firefox.' : 'The planner could not start. Reload the page, and if it still fails, try another browser.'); }
/** The walls grow out of the plan. */
function rise() { const n = A.nav; n.busy = true; const o = { ...n.orbit }; n.busy = false; const k = { c: .03, el: 1.5, d: o.d * 1.06, az: 0 }; const set = () => { n.cut = k.c; n.orbit.el = k.el; n.orbit.d = k.d; n.orbit.az = k.az; go.set?.(k); A.invalidate(); }; set(); const skip = () => { tl.progress(1); off(); }, ev = ['pointerdown', 'keydown', 'wheel'], off = () => ev.forEach((e) => removeEventListener(e, skip, true)); ev.forEach((e) => addEventListener(e, skip, true)); const tl = gsap.timeline({ onUpdate: set, onComplete: off }).to(k, { el: o.el, az: o.az, d: o.d, duration: 2.8, ease: 'power3.inOut' }, .3).to(k, { c: 2.14, duration: 2.1, ease: 'power2.out' }, .9); }
/** If this laptop struggles while moving, draw fewer pixels. */
function watch() { let n = 0, s = 0, last = 0; A.app.onFrame.push((dt, act) => { const now = performance.now(), d = now - last; last = now; if (!act || d > 250) return; s += d; if (++n === 50) { if (s / n > 30 && A.app.quality) { A.app.quality = 0; A.resize(); UI.fitSide(); } n = s = 0; } }); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) A.invalidate(); });
