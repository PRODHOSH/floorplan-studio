import { defineConfig } from 'vite';
import path from 'node:path';
// The home to show. HOME_FILE=path/to/other.json opens another one.
const home = path.resolve(process.env.HOME_FILE || 'home.json');
export default defineConfig({
  base: './', resolve: { alias: { '#home': home } }, cacheDir: process.env.CACHE_DIR || 'node_modules/.vite',
  server: { hmr: false, fs: { strict: false }, watch: { ignored: ['**/public/**'] } },
  build: { target: 'es2022', chunkSizeWarningLimit: 1600, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules\/three/ }] } } } },
});
