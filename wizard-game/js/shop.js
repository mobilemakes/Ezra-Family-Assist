// Legendary: ten world-changing spells. On the website they are free. In the iPhone app they are bought once, through Apple,
// by the Shop plugin in app/ios/App/App/Shop.swift. Apple keeps the record of who owns them; the copy here only saves a wait at the start.
const shop = { on: !!window.Capacitor?.isNativePlatform?.() && window.Capacitor.getPlatform?.() === 'ios', owned: false, price: '', busy: '', note: '' };
if (shop.on) shop.owned = !!store.get('legendary', 0);
const locked = s => s === 'god' && shop.on && !shop.owned;
const askShop = m => window.Capacitor.nativePromise('Shop', m, {});
function tookStock(r) { if (typeof r?.owned === 'boolean') { const fresh = r.owned && !shop.owned; shop.owned = r.owned; store.set('legendary', r.owned ? 1 : 0); if (fresh) [523, 659, 784, 1047].forEach((f, i) => later(() => tone(f, f, .7, 'triangle', .14, .8), i * 120)); } if (r?.price) shop.price = r.price; }
async function checkShop() { if (!shop.on || shop.busy) return; try { tookStock(await askShop('state')); } catch { /* no shop just now: what was known still holds */ } if (!$('pal').hidden) drawPal(); }
async function useShop(what) { // 'buy' or 'restore'
  if (shop.busy) return; shop.busy = what; shop.note = ''; drawPal();
  try { const r = await askShop(what); tookStock(r); if (!shop.owned) shop.note = r.pending ? 'Waiting for approval. It unlocks by itself.' : what === 'restore' ? 'Nothing to restore on this Apple Account.' : ''; }
  catch { shop.note = 'The App Store did not answer. Nothing was charged. Please try again later.'; }
  shop.busy = ''; drawPal();
}
function drawShop() { // on the palette screen, in place of the words about the palette
  const on = palId() === 'g1' && locked('god'), b = $('buy'); $('shop').hidden = !on; $('palgo').hidden = palFrom !== 'menu' || on; $('palnew').hidden = on; if (shop.owned && palId() === 'g1') $('palsay').textContent = 'Yours to keep. In Swarm and Duel these spells cost more mana. Swap any spell and it is saved as your own.'; if (!on) return;
  $('palsay').textContent = 'Lift whole crowds, open craters, flood the land, wake a volcano. Ten Legendary spells, yours to keep.';
  b.textContent = shop.busy === 'buy' ? 'One moment…' : shop.price ? `Unlock for ${shop.price}` : 'Not on sale yet'; b.disabled = !shop.price || !!shop.busy; $('restore').disabled = !!shop.busy; $('restore').textContent = shop.busy === 'restore' ? 'Checking…' : 'Restore purchase'; $('shopnote').textContent = shop.note; $('shopnote').hidden = !shop.note;
}
let handPal = null; // the palette in hand before a locked one was looked at
function showLegend() { if (palId() !== 'g1') handPal = palId(); if (game.mode === 'play') pause(); const from = game.mode === 'pause' ? 'pause' : 'menu'; keep('choice', { pick: 'g1' }); openPal(from); checkShop(); }
function putBack() { if (palId() === 'g1' && locked('god')) { const l = pals(); keep('choice', { pick: l.includes(handPal) ? handPal : l.find(k => k !== 'g1') }); if (mine) setSchool('mine'); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkShop(); });
