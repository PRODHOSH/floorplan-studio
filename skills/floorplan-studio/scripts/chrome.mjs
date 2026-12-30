// Shared by look.mjs, test.mjs and check.mjs: finds a browser and starts the planner when it is not running yet.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const w = (v) => process.env[v] || '';
const LIST = {
  darwin: ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium'].map((n) => `/Applications/${n}.app/Contents/MacOS/${n}`),
  linux: ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].map((n) => `/usr/bin/${n}`).concat('/snap/bin/chromium'),
  win32: ['ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'].flatMap((v) => [`${w(v)}\\Google\\Chrome\\Application\\chrome.exe`, `${w(v)}\\Microsoft\\Edge\\Application\\msedge.exe`]),
}[os.platform()] || [];
/** Reads "--name value" and "--name" from the command line. */
export const args = (bools = []) => { const A = process.argv.slice(2), o = { _: [] }; for (let i = 0; i < A.length; i++) if (A[i].startsWith('--')) { const k = A[i].slice(2); o[k] = bools.includes(k) ? true : A[++i]; } else o._.push(A[i]); return o; };
export async function launch(project, size = [1440, 900], scale = 1) {
  const exe = [process.env.CHROME, ...LIST].find((p) => p && fs.existsSync(p)); if (!exe) { console.error('No Chrome, Edge or Chromium found. Install one, or set CHROME=/path/to/browser.'); process.exit(2); }
  let pp; try { pp = createRequire(path.join(path.resolve(project), 'package.json'))('puppeteer-core'); } catch { console.error(`Run "npm install" in ${path.resolve(project)} first.`); process.exit(2); }
  const gl = os.platform() === 'darwin' ? ['--use-angle=metal'] : os.platform() === 'win32' ? ['--use-angle=d3d11'] : ['--use-angle=vulkan', '--enable-features=Vulkan'];
  return (pp.default || pp).launch({ executablePath: exe, headless: true, args: [...gl, '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--hide-scrollbars', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])], defaultViewport: { width: size[0], height: size[1], deviceScaleFactor: scale }, protocolTimeout: 180000 });
}
/** The address of the planner. Uses the one already running for this project, or starts one and returns how to stop it. */
export async function serve(project, url, env = {}) {
  if (url) return { url, stop() {} }; const dir = path.resolve(project), bin = path.join(dir, 'node_modules/vite/bin/vite.js'); if (!fs.existsSync(bin)) { console.error(`Run "npm install" in ${dir} first.`); process.exit(2); }
  const p = spawn(process.execPath, [bin, '--port', String(5200 + process.pid % 700)], { cwd: dir, env: { ...process.env, NO_COLOR: '1', ...env } }), stop = () => p.kill(); process.on('exit', stop); let said = '';
  return new Promise((ok) => { const on = (d) => { said += d; const m = said.match(/http:\/\/(?:localhost|127\.0\.0\.1):\d+\//); if (m) ok({ url: m[0], stop }); }; p.stdout.on('data', on); p.stderr.on('data', on); p.on('exit', () => { const own = said.match(/for this project at (http:\/\/[^\s/]+)/); if (own) return ok({ url: own[1] + '/', stop() {} }); console.error('The planner did not start.\n' + said.slice(-1500)); process.exit(2); }); });
}
/** Opens the planner in a page and waits until it is lit. Everything the page complains about lands in log. */
export async function open(b, url, log, { fresh = true } = {}) {
  const page = await b.newPage(); page.on('console', (m) => { if (['error', 'warn'].includes(m.type()) && !/GPU stall|GL Driver|SwiftShader|software WebGL/i.test(m.text())) log.add(m.text().split('\n').slice(0, 3).join(' ').slice(0, 500)); }); page.on('pageerror', (e) => log.add('error: ' + e.message.slice(0, 800)));
  if (fresh) await page.evaluateOnNewDocument(() => { if (!sessionStorage.opened) { localStorage.clear(); sessionStorage.opened = 1; } }); await page.goto(url);
  await page.waitForFunction(`document.querySelector('.fail') || document.querySelector('vite-error-overlay') || (window.A && !document.querySelector('#load') && A.app.ready)`, { timeout: 120000, polling: 100 }).catch(() => log.add('The planner did not finish loading in two minutes.'));
  return { page, ok: await page.evaluate('!!(window.A && A.app.ready)'), settle: (n = 24, ms = 60000) => page.waitForFunction(`!A.app.bounce.busy && !A.nav.busy && A.app.post.acc.n >= ${n}`, { timeout: ms, polling: 80 }) };
}
