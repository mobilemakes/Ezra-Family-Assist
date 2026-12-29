// Loads the scanned surfaces, models and skies (all CC0, from polyhaven.com), then starts the game's other scripts.
// Model bytes are kept as base64 inside .data.json files, a type every host serves.
const unpack64 = d => { const s = atob(d.base64), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
const ASSET = { img: {}, geo: {}, actor: {}, actorBin: {} }, LAYERS = 16, CAST = ['goblin', 'wizard', 'wraith', 'king', 'troll', 'pixie', 'hand'];
(async () => {
  const msg = document.getElementById('loadmsg'), pics = [...Array.from({ length: LAYERS }, (_, i) => [`t${i}c.jpg`, `t${i}n.jpg`]).flat(), 'sky0.jpg', 'sky1.jpg', 'sky2.jpg', 'sky3.jpg', 'leaf.webp', 'fir.webp', 'fern.webp', 'burst.jpg', 'flame.jpg', 'splash.jpg', ...CAST.flatMap(c => [c + '_c.webp', c + '_n.jpg'])]; let done = 0;
  const app = !!window.Capacitor?.isNativePlatform?.(); if (app) msg.textContent = ''; // the iPhone app reads its files from the phone, so it only shows the title
  const tick = () => { done++; if (app) return; done--; msg.textContent = `Raising the castle, ${Math.round(++done / (pics.length + 2 + CAST.length * 2) * 100)}%`; };
  const pic = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { tick(); ok(ASSET.img[n.split('.')[0]] = i); }; i.onerror = () => no(Error('missing ' + n)); i.src = 'assets/' + n; });
  const get = async (n, how) => { const r = await fetch('assets/' + n); if (!r.ok) throw Error('missing ' + n); const d = await r[how](); tick(); return d; };
  try {
    const [index, bin] = await Promise.all([get('models.json', 'json'), get('models.data.json', 'json').then(unpack64), ...pics.map(pic), ...CAST.flatMap(c => [get(c + '.json', 'json').then(d => ASSET.actor[c] = d), get(c + '.data.json', 'json').then(d => ASSET.actorBin[c] = unpack64(d))])]);
    for (const k in index) { // [byte offset, vertex count, index count, scale]
      const [o, n, m, s] = index[k], q = new Int16Array(bin, o, n * 4), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = q[i * 4 + j] / 32767 * s;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, o + n * 8, m).slice(), 1)); g.computeVertexNormals(); ASSET.geo[k] = g;
    }
    for (const f of ['util', 'world', 'fx', 'elements', 'wind', 'actors', 'ragdoll', 'creatures', 'spells', 'breakables', 'land', 'build', 'god', 'elemental', 'duel', 'hall', 'aqua', 'cinder', 'builder', 'shop', 'palettes', 'folk', 'roam', 'story', 'chapters', 'trials', 'dens', 'main', 'shell', 'ladder', 'wands', 'cloaks', 'news', 'warm']) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `js/${f}.js`; s.onload = ok; s.onerror = () => no(Error('missing ' + f)); document.body.append(s); });
    msg.textContent = 'Preparing the magic'; await warmUp(msg).catch(() => 0); /* js/warm.js: every shader built, every picture and sound ready, before play can begin */
    document.getElementById('load')?.remove(); /* only now: until every script has run, the world would show for a moment with no menu over it */
  } catch (e) { console.error(e); msg.textContent = location.protocol === 'file:' ? 'Open this folder through a local web server: python3 -m http.server' : 'The game could not load. Check your connection and try again.'; }
})();
