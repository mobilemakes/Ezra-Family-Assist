// Writes ../update/: the list of files an iPhone app needs for the release in news.json, each with its SHA-256, and a frozen copy of them.
// The app fetches only the ones that differ from its own. Run "npm run release" ONLY to send a release to the App Store app (going live).
// Putting the game on the website (staging) does not need it and must not run it.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), game = join(here, '..'), www = join(here, 'www'), up = join(game, 'update');
const site = 'https://mobilemakes.github.io/christians-world-of-magic/', news = JSON.parse(readFileSync(join(game, 'news.json'), 'utf8'));
const inGame = +readFileSync(join(game, 'js/news.js'), 'utf8').match(/const RELEASE = (\d+)/)[1]; if (inGame !== news.release) throw Error(`news.json says release ${news.release}, js/news.js says ${inGame}`);
// Each release is frozen in its own folder, update/r<release>/, and the app is pointed there. The website itself is the staging copy and may
// change at any time, so a live release must never point at the website's own files. Older folders are left alone: an app part-way through
// fetching one still finds every file it was promised.
const dir = `r${news.release}`, to = join(up, dir); mkdirSync(up, { recursive: true }); rmSync(to, { recursive: true, force: true }); mkdirSync(to);
const files = readdirSync(www, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(www.length + 1)).sort().map(f => {
  cpSync(join(www, f), join(to, f), { recursive: true });
  return { file_name: f, file_hash: createHash('sha256').update(readFileSync(join(www, f))).digest('hex'), download_url: site + 'update/' + dir + '/' + f.split('/').map(encodeURIComponent).join('/') };
});
writeFileSync(join(up, 'latest.json'), JSON.stringify({ ...news, files }, null, 1) + '\n');
console.log(`Release ${news.release}: ${files.length} files`);
