// Writes ../update/: the list of files an iPhone app needs for the release in news.json, each with its SHA-256.
// The app fetches only the ones that differ from its own. Run "npm run release" last, then push: the website serves the result.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), game = join(here, '..'), www = join(here, 'www'), up = join(game, 'update');
const site = 'https://mobilemakes.github.io/christians-world-of-magic/', news = JSON.parse(readFileSync(join(game, 'news.json'), 'utf8'));
const inGame = +readFileSync(join(game, 'js/news.js'), 'utf8').match(/const RELEASE = (\d+)/)[1]; if (inGame !== news.release) throw Error(`news.json says release ${news.release}, js/news.js says ${inGame}`);
rmSync(up, { recursive: true, force: true }); mkdirSync(up);
const files = readdirSync(www, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(www.length + 1)).sort().map(f => {
  const own = f === 'index.html' || f.startsWith('vendor/'); if (own) cpSync(join(www, f), join(up, f), { recursive: true }); // the rest is already on the website
  return { file_name: f, file_hash: createHash('sha256').update(readFileSync(join(www, f))).digest('hex'), download_url: site + (own ? 'update/' : '') + f.split('/').map(encodeURIComponent).join('/') };
});
writeFileSync(join(up, 'latest.json'), JSON.stringify({ ...news, files }, null, 1) + '\n');
console.log(`Release ${news.release}: ${files.length} files`);
