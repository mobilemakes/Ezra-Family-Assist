// Legendary, Elementals and Builder: three spell sets. On the website all are free. In the iPhone app each is bought once, through Apple,
// by the Shop plugin in app/ios/App/App/Shop.swift. Apple keeps the record of who owns them; the copy here only saves a wait at the start.
const WARES = { // palette: the school it opens, its name at Apple, what the shop says
  g1: { sch: 'god', id: 'legendary', ask: 'Lift whole crowds, open craters, flood the land, wake a volcano. Ten Legendary spells, yours to keep.' },
  e1: { sch: 'elem', id: 'elementals', ask: 'Call a hand of water, a phoenix, a serpent of lightning and a legion of ghosts. Ten Elemental spells, yours to keep.' },
  b1: { sch: 'build', id: 'builder', ask: 'Raise towers and cottages, dig, plant, and throw almost anything. Ten Builder spells, yours to keep.' },
};
const shop = { on: !!window.Capacitor?.isNativePlatform?.() && window.Capacitor.getPlatform?.() === 'ios', owned: {}, prices: {}, busy: '', note: '' };
const OPEN_PACKS = { e1: 1 }; /* STAGING: the Elementals are open to everyone until their purchase is set up with Apple. Empty this before a live release. */
if (shop.on) shop.owned = store.get('owned', {});
const wareOf = s => Object.keys(WARES).find(k => WARES[k].sch === s), shut = p => shop.on && !!WARES[p] && !(OPEN_PACKS[p]) && !shop.owned[WARES[p].id];
const locked = s => shut(wareOf(s));
const askShop = (m, item) => window.Capacitor.nativePromise('Shop', m, item ? { item } : {});
function tookStock(r) {
  if (r?.owned) { const fresh = Object.keys(r.owned).some(k => r.owned[k] && !shop.owned[k]); shop.owned = { ...shop.owned, ...r.owned }; store.set('owned', shop.owned); if (fresh) [523, 659, 784, 1047].forEach((f, i) => later(() => tone(f, f, .7, 'triangle', .14, .8), i * 120)); }
  if (r?.prices) Object.assign(shop.prices, r.prices);
}
async function checkShop() { if (!shop.on || shop.busy) return; try { tookStock(await askShop('state')); } catch { /* no shop just now: what was known still holds */ } if (!$('pal').hidden) drawPal(); }
async function useShop(what) { // 'buy' or 'restore'
  const p = palId(), w = WARES[p]; if (shop.busy || !w) return; shop.busy = what; shop.note = ''; drawPal();
  try { const r = await askShop(what, what === 'buy' ? w.id : ''); tookStock(r); if (shut(p)) shop.note = r.pending ? 'Waiting for approval. It unlocks by itself.' : what === 'restore' ? 'Nothing to restore on this Apple Account.' : ''; }
  catch { shop.note = 'The App Store did not answer. Nothing was charged. Please try again later.'; }
  shop.busy = ''; drawPal();
}
function drawShop() { // on the palette screen, in place of the words about the palette
  const p = palId(), w = WARES[p], on = shut(p), b = $('buy'); $('shop').hidden = !on; $('palgo').hidden = palFrom !== 'menu' || on; $('palnew').hidden = on; if (!on) { if (shop.on && (p === 'g1' || p === 'e1')) $('palsay').textContent = 'Yours to keep. In Swarm and Duel these spells cost more mana. Swap any spell and it is saved as your own.'; return; }
  const price = shop.prices[w.id]; $('palsay').textContent = w.ask;
  b.textContent = shop.busy === 'buy' ? 'One moment…' : price ? `Unlock for ${price}` : 'Not on sale yet'; b.disabled = !price || !!shop.busy; $('restore').disabled = !!shop.busy; $('restore').textContent = shop.busy === 'restore' ? 'Checking…' : 'Restore purchase'; $('shopnote').textContent = shop.note; $('shopnote').hidden = !shop.note;
}
let handPal = null; // the palette in hand before a locked one was looked at
function sawPal(p) { if (!shut(palId())) handPal = palId(); if (WARES[p]) { shop.note = ''; checkShop(); } }
function showShop(p) { sawPal(p); if (game.mode === 'play') pause(); const from = game.mode === 'pause' ? 'pause' : 'menu'; keep('choice', { pick: p }); openPal(from); }
function putBack() { if (shut(palId())) { const l = pals().filter(k => !shut(k)); keep('choice', { pick: l.includes(handPal) ? handPal : l[0] }); if (mine) setSchool('mine'); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkShop(); });
