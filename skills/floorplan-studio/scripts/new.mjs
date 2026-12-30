#!/usr/bin/env node
// Starts a planner project: node new.mjs <folder>. Copies the planner, installs it, and leaves home.json for you to write.
import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const dir = process.argv[2], src = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/planner'); if (!dir) { console.error('Say where: node new.mjs <folder>'); process.exit(1); } if (+process.versions.node.split('.')[0] < 20) { console.error(`Node 20 or newer is needed. This is ${process.version}.`); process.exit(1); }
const to = path.resolve(dir); if (fs.existsSync(to) && fs.readdirSync(to).some((f) => !['.git', '.DS_Store'].includes(f) && !/\.(pdf|png|jpe?g|webp|heic)$/i.test(f))) { console.error(`${to} already has files in it. Pick an empty folder; pictures of the plan may stay.`); process.exit(1); }
fs.cpSync(src, to, { recursive: true, filter: (f) => !/node_modules|[\\/]dist$|[\\/]shots$|\.DS_Store/.test(path.relative(src, f)) }); fs.writeFileSync(path.join(to, '.gitignore'), 'node_modules\ndist\nshots\n');
console.log('Installing'); execSync('npm install --no-fund --no-audit --loglevel=error', { cwd: to, stdio: 'inherit' });
console.log(`Ready: ${to}\nhome.json holds a sample home. Replace it with the real one, then run check.mjs.`);
