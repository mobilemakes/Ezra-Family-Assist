// Packs the web game into www/ for the app. The page is the same one the website serves, except that the
// 3D engine and the font come from this folder instead of the internet, so the app plays offline.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), game = join(here, '..'), out = join(here, 'www'), lib = join(here, 'node_modules');
rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, 'vendor'), { recursive: true });
for (const d of ['js', 'assets']) cpSync(join(game, d), join(out, d), { recursive: true });
cpSync(join(game, 'news.json'), join(out, 'news.json'));
cpSync(join(lib, 'three/build/three.min.js'), join(out, 'vendor/three.min.js'));
let css = '';
for (const w of [400, 700]) {
  const f = `mountains-of-christmas-latin-${w}-normal.woff2`; cpSync(join(lib, '@fontsource/mountains-of-christmas/files', f), join(out, 'vendor', f));
  css += `@font-face{font-family:"Mountains of Christmas";font-weight:${w};font-display:block;src:url(${f}) format("woff2")}\n`;
}
writeFileSync(join(out, 'vendor/font.css'), css);

let page = readFileSync(join(game, 'index.html'), 'utf8');
const swap = (from, to) => { const n = page.match(new RegExp(from, 'g'))?.length; if (n !== 1) throw Error(`index.html changed: found ${n || 0} of ${from}`); page = page.replace(new RegExp(from), to); };
swap('https://cdn\\.jsdelivr\\.net/npm/three@0\\.160\\.0/build/three\\.min\\.js', 'vendor/three.min.js');
swap('https://fonts\\.googleapis\\.com/css2\\?family=Mountains[^"]*', 'vendor/font.css');
page = page.replace(/<script[^>]*src="vendor\/three\.min\.js"[^>]*>/, '<script src="vendor/three.min.js">').replace(/<meta name="claude:search"[^>]*>\n?/, '').replace(/<link rel="(?:artifact-thumbnail|preconnect)"[^>]*>\n?/g, '');
const left = page.match(/(?:src|href)="https?:[^"]*"/g)?.filter(s => !s.includes('creativecommons.org')); if (left?.length) throw Error('still needs the internet: ' + left);
writeFileSync(join(out, 'index.html'), page);

const size = d => readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(join(d, e.name)) : statSync(join(d, e.name)).size), 0);
console.log(`Packed the game: ${(size(out) / 1e6).toFixed(1)} MB`);
