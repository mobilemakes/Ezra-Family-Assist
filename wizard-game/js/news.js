// What changed, and fetching it. news.json says what is new; with no title nothing is announced. In the iPhone app a newer release can be fetched from the website
// without waiting for a new App Store version: only the files that changed, each checked against its fingerprint first.
// Anything that needs new Swift code still has to go through the App Store; "needs" in news.json is the app version it asks for.
const RELEASE = 2, HOME = 'https://mobilemakes.github.io/christians-world-of-magic/', news = { busy: 0, at: null };
const updater = (m, o = {}) => window.Capacitor.nativePromise('CapacitorUpdater', m, o), canFetch = shop.on && !!window.Capacitor.isPluginAvailable?.('CapacitorUpdater');
const older = (a, b) => { const x = `${a}`.split('.').map(Number), y = `${b}`.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); return false; };
function tellNews(n, btn, act) {
  const lb = $('sagaft'); if (lb && $('news').parentNode !== lb) lb.prepend($('news')); /* the old title screen is never shown now: the notice sits under the chapters of Explore, the screen the game opens on */
  news.at = n; $('newst').textContent = n.title || 'Update ready'; $('newsl').textContent = n.line; const b = $('newsgo'); b.textContent = btn; b.disabled = false; b.hidden = !act; b.onclick = act; $('news').hidden = false;
}
async function fetchNews(n) {
  if (news.busy) return; news.busy = 1; const b = $('newsgo'); b.disabled = true; b.textContent = 'Getting it'; $('newsl').textContent = n.line;
  try { const got = await updater('download', { url: HOME + 'update/latest.json', version: `${n.needs}.${n.release}`, manifest: n.files }); store.set('news', n.release); await updater('set', { id: got.id }); } // set() starts the game again
  catch { $('newsl').textContent = 'That did not work. Check your internet and try again.'; b.disabled = false; b.textContent = 'Try again'; }
  news.busy = 0;
}
$('newsx').onclick = () => { $('news').hidden = true; if (news.at) store.set('news', Math.max(store.get('news', 0), news.at.release)); };
async function lookForNews() {
  if (canFetch) { const t = setInterval(() => { if (!$('load')) { clearInterval(t); updater('notifyAppReady').catch(() => {}); } }, 200); } // said only once the game is on screen. Without it the app goes back to the last release that worked
  const seen = store.get('news', 0), get = async (u, o) => { const r = await fetch(u, o); if (!r.ok) throw 0; return r.json(); };
  try {
    if (canFetch) { const n = await get(HOME + 'update/latest.json', { cache: 'no-store' }); if (n.release > RELEASE && n.release > seen) { const { native } = await updater('current'); if (!older(native, n.needs)) return tellNews(n, 'Update', () => fetchNews(n)); if (n.store) return tellNews(n, 'App Store', () => open(n.store, '_blank')); return; } }
  } catch { } // no internet: play on
  try { // this release is new to someone who has played before
    if (!seen && !store.get('learned', 0) && !store.get('roam', null)) return store.set('news', RELEASE);
    if (seen < RELEASE) { const n = await get('news.json'); if (n.release === RELEASE && n.title) tellNews(n, '', null); }
  } catch { }
}
lookForNews();
/* The Winter Festival (js/shell.js) is ended from the website with no new release, so the answer must come from there: the app asks the website, a browser asks the folder its page came from.
   No answer (no internet, no such file) changes nothing: the last answer kept on the device holds, and before any answer the festival is on. */
async function lookForFest() { let j = null; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000); try { const r = await fetch((window.Capacitor?.isNativePlatform?.() ? HOME : '') + 'festival.json', { cache: 'no-store', signal: stop.signal }); if (r.ok) j = await r.json(); } catch { } clearTimeout(t); FEST.asked = 1; festSet(j); } /* only now, answer or none, may the festival's cloak be won: never on the first guess that it is still on */
lookForFest();
/* Sound from the first moment, where the device allows it. The app does; a browser keeps the mixer asleep until the first touch, and then the touch handler in main.js starts the music as before. */
try { audio(); const sndGo = () => { if (snd.ctx && snd.ctx.state === 'running' && snd.music && !snd.now) song(songFor()); }; if (snd.ctx) { sndGo(); snd.ctx.resume().then(sndGo).catch(() => 0); setTimeout(sndGo, 700); } } catch (e) { }
