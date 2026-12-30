// node tools/thumbs.mjs [type,type]   photographs the catalogue into public/thumbs. The planner must be running (npm run dev).
import fs from 'node:fs'; import { launch } from '../skills/floorplan-studio/scripts/chrome.mjs';
const dir = 'skills/floorplan-studio/assets/planner', only = process.argv[2]?.split(','), log = new Set(), SH = 3, FR = ['flat', 'shaker', 'fluted', 'arch', 'cane', 'louvre', 'glass', 'mirror', 'paper', 'lines', 'smoke', 'chevron']; fs.mkdirSync(dir + '/public/thumbs', { recursive: true });
await Promise.all([0, 1, 2].map(async (k) => {
  const b = await launch(dir), g = await b.newPage(); g.on('pageerror', (e) => log.add('page: ' + e.message)); g.on('console', (m) => m.type() === 'error' && log.add(m.text().slice(0, 300))); await g.goto((process.env.URL || 'http://localhost:5173/') + 'thumbs.html'); await g.waitForFunction('window.ready', { timeout: 20000 });
  const save = (n, d) => d && fs.writeFileSync(`${dir}/public/thumbs/${n}.webp`, Buffer.from(d.split(',')[1], 'base64')), all = (await g.evaluate('window.types')).filter((t) => !only || only.includes(t));
  for (const t of all.filter((_, i) => i % SH === k)) try { save(t, await g.evaluate((t) => window.shoot(t), t)); } catch (e) { log.add(t + ': ' + e.message.split('\n')[0]); }
  if (!only || only.includes('fronts')) for (const s of FR.filter((_, i) => i % SH === k)) save('front-' + s, await g.evaluate((s) => window.shootFront(s), s)); await b.close();
})); console.log([...log].join('\n') || 'done'); process.exit(0);
