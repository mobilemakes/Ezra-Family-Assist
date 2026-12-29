// Spell palettes: ten slots, one per gesture, each holding any of the hundred spells.
// A spell's key is its school and its own gesture, e.g. 'fireUR'. Slots are gestures too, so {U: 'fireUR'} puts Phoenix on "swipe up".
const spellPic = (s, g) => SPELLS[s][g][5] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SPELLS[s][g][5]}"/></svg>` : icon(s);
const STARTERS = [
  ['s1', 'All-rounder', { T: 'fireT', G: 'iceG', U: 'fireU', UR: 'summonUR', R: 'stormR', DR: 'waterDR', D: 'lightD', DL: 'lightDL', L: 'airL', UL: 'fireUL' }],
  ['s2', 'Duelist', { T: 'stormT', G: 'stormG', U: 'iceU', UR: 'fireUR', R: 'lightR', DR: 'airDR', D: 'earthD', DL: 'earthDL', L: 'airL', UL: 'summonUL' }],
  ['s3', 'Swarm breaker', { T: 'airT', G: 'fireG', U: 'waterU', UR: 'airUR', R: 'stormR', DR: 'shadowDR', D: 'lightDR', DL: 'shadowDL', L: 'iceL', UL: 'stormUL' }],
  ['g1', 'Legendary', Object.fromEntries(GEST.map(g => [g, 'god' + g]))], // to choose, never the default
  ['e1', 'Elementals', Object.fromEntries(GEST.map(g => [g, 'elem' + g]))],
  ['b1', 'Builder', Object.fromEntries(GEST.map(g => [g, 'build' + g]))],
];
const GIFTS = { g1: .5, e1: .55, b1: .6 }, GIFTSAY = { e1: 'Ten great spells, one for each school: a hand of water, a phoenix, a legion of ghosts. Free to use in Roam. In a duel they cost more. Swap any spell and it is saved as your own.', g1: 'A gift for you: ten spells that change the world. Free to use in Roam. In a duel they cost more. Swap any spell and it is saved as your own.', b1: 'Quick press picks things up, and the next press throws them. Slide to build, dig and plant in Roam. What you build stays there. Swap any spell and it is saved as your own.' };
const PAL_MAX = 15, keyOf = k => { const m = /^([a-z]+)([A-Z]+)$/.exec(k || ''); return m && SPELLS[m[1]]?.[m[2]] ? [m[1], m[2]] : null; };
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Every saved thing is a record with the time it last changed; the newer one wins when phone and account disagree. A deleted palette stays as {gone: true}.
let recs = {}, mine = true, palFrom = 'menu', slot = 'T', pickS = 'fire', armed = 0;
function cleanRec(id, r) {
  if (!r || typeof r !== 'object' || !/^[\w-]{1,40}$/.test(id) || !(r.at >= 0)) return null; const at = +r.at;
  if (id === 'choice') return { pick: String(r.pick), at }; if (r.gone) return { gone: true, at };
  const s = {}; for (const g of GEST) s[g] = keyOf(r.s?.[g]) ? r.s[g] : STARTERS[0][2][g];
  return { name: id === 'g1' ? 'Legendary' : id === 'e1' ? 'Elementals' : String(r.name || 'Palette').slice(0, 18), s, at, made: GIFTS[id] || +r.made || 0 };
}
STARTERS.forEach(([id, name, s], i) => { recs[id] = { name, s: { ...s }, at: 0, made: GIFTS[id] || i }; });
{ const d = store.get('palettes', {}); for (const id in d) { const r = cleanRec(id, d[id]); if (r) recs[id] = r; } }
const pals = () => { const l = Object.keys(recs).filter(id => recs[id].s).sort((a, b) => recs[a].made - recs[b].made); if (!l.length) { recs.s1 = { name: STARTERS[0][1], s: { ...STARTERS[0][2] }, at: 0, made: 0 }; return ['s1']; } return l; };
// Legendary used to be in hand from the start. Once, put the All-rounder there instead; whatever is chosen after that stands.
if (!store.get('allround', 0)) { store.set('allround', 1); if (recs.choice?.pick === 'g1') { recs.choice = { pick: pals()[0], at: Date.now() }; store.set('palettes', Object.fromEntries(Object.entries(recs).filter(e => e[1].at))); } }
const palId = () => { const l = pals(), p = recs.choice?.pick; return l.includes(p) ? p : l[0]; }, pal = () => recs[palId()];
// What a gesture casts right now: [school, the spell's own gesture].
// The first lesson is always taught with the All-rounder, whatever is chosen for the game itself.
const BASIC = { name: STARTERS[0][1], s: STARTERS[0][2] }, inHand = () => game.learn === 1 ? BASIC : pal();
const spellAt = g => mine ? keyOf(inHand().s[g]) : [school, g];

// ---- saving: at once on this device, then to the player's own private space in their account
let cloud = null, pushing = false; const sent = {};
function keep(id, r) { recs[id] = { ...r, at: Math.max(Date.now(), (recs[id]?.at || 0) + 1) }; store.set('palettes', Object.fromEntries(Object.entries(recs).filter(e => e[1].at))); push(); }
async function push() {
  if (!cloud || pushing) return; pushing = true;
  try { for (let id; (id = Object.keys(recs).find(k => recs[k].at > (sent[k] || 0)));) { const r = recs[id]; await cloud.doc(id).set(JSON.parse(JSON.stringify(r))); sent[id] = r.at; } } catch (e) { console.info('Palettes are saved on this device only for now:', e?.code || e); }
  pushing = false;
}
async function linkCloud() {
  if (!window.claude?.use) return;
  try {
    const [user, db] = await Promise.all([claude.use('user'), claude.use('db')]), id = await user?.id(); if (!db || !id) return;
    const col = db.collection('data/users/' + id);
    col.onSnapshot(q => {
      if (q.metadata.fromCache) return; let news = 0;
      for (const d of q.docs) { const r = cleanRec(d.id, d.data()); if (!r) continue; sent[d.id] = Math.max(sent[d.id] || 0, r.at); if (r.at > (recs[d.id]?.at || 0)) { recs[d.id] = r; news = 1; } }
      cloud = col; if (news) { store.set('palettes', Object.fromEntries(Object.entries(recs).filter(e => e[1].at))); refreshPal(); } push();
    }, () => { cloud = null; });
  } catch { /* the copy on this device still works */ }
}
function refreshPal() { menuPal(); if (mine) setSchool('mine', false); if (!$('pal').hidden && document.activeElement !== $('palname')) drawPal(); }

// ---- the palette screen
const spellIcon = k => { const [s, g] = keyOf(k); return `<i style="--k:${SPELLS[s][g][6] || SCHOOL[s].c2}">${spellPic(s, g)}</i>`; }, spellOf = k => { const [s, g] = keyOf(k); return SPELLS[s][g]; };
function menuPal() {}
function openPal(from) { palFrom = from; $('palgo').hidden = from !== 'menu'; drawPal(); show('pal'); $('chips').querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
function drawPal() {
  const id = palId(), l = pals(), p = pal(); armed = 0;
  $('chips').innerHTML = l.map(k => `<button data-id="${k}" aria-pressed="${k === id}">${GIFTS[k] ? '★ ' : ''}${esc(recs[k].name)}</button>`).join('');
  const gift = !!GIFTS[id]; $('palsay').textContent = gift ? GIFTSAY[id] : 'Tap any spell to swap it.'; $('palname').hidden = $('shuffle').hidden = $('paldel').hidden = gift; $('palacts').classList.toggle('gift', gift); $('palnew').textContent = gift ? 'Make my own' : 'Copy';
  const cell = g => `<button data-g="${g}" style="--k:${SCHOOL[keyOf(p.s[g])[0]].c2}" aria-label="${GNAME[g]}: ${esc(spellOf(p.s[g])[0])}"><em>${gestIcon(g)}${{ T: 'Quick press', G: 'Hold' }[g] || ''}</em>${spellIcon(p.s[g])}<b>${spellOf(p.s[g])[0]}</b></button>`;
  $('taps').innerHTML = cell('T') + cell('G');
  $('rose').innerHTML = ['UL', 'U', 'UR', 'L', '', 'R', 'DL', 'D', 'DR'].map(g => g ? cell(g) : '<div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17C7 8 10 7 10 12s3 6 5 1 3-5 5-3"/></svg>Slide</div>').join('');
  $('palname').value = p.name; $('paldel').textContent = 'Delete'; $('paldel').disabled = l.length < 2; $('palnew').disabled = l.length >= PAL_MAX; drawShop(); if (!$('pal').hidden) $('chips').querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); /* the chosen palette stays in sight when the row of them is longer than the screen */
}
function choosePal(id) { keep('choice', { pick: id }); drawPal(); menuPal(); }
function saveName() { const v = $('palname').value.trim().slice(0, 18), p = pal(); if (v && v !== p.name) { keep(palId(), { ...p, name: v }); drawPal(); menuPal(); } else $('palname').value = p.name; }
function newPal() { const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), names = pals().map(k => recs[k].name); let n = 1; while (names.includes('My magic' + (n > 1 ? ' ' + n : ''))) n++; keep(id, { name: 'My magic' + (n > 1 ? ' ' + n : ''), s: { ...pal().s }, made: Date.now() }); choosePal(id); $('chips').scrollLeft = 1e5; }
function shufflePal() { const bag = SCHOOLS.flatMap(s => GEST.map(g => s + g)), s = {}; for (const g of GEST) s[g] = bag.splice(Math.random() * bag.length | 0, 1)[0]; const p = pal(); keep(palId(), { ...p, s }); drawPal(); menuPal(); }
function deletePal() { if (!armed) { armed = 1; $('paldel').textContent = 'Tap again to delete'; return; } const id = palId(), l = pals(), i = l.indexOf(id); keep(id, { gone: true }); choosePal(l[i + 1] || l[i - 1]); }
$('chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; sawPal(b.dataset.id); choosePal(b.dataset.id); };
$('buy').onclick = () => useShop('buy'); $('restore').onclick = () => useShop('restore');
$('palbody').onclick = e => { const b = e.target.closest('[data-g]'); if (b && !shut(palId())) { slot = b.dataset.g; pickS = keyOf(pal().s[slot])[0]; drawPick(); show('pick'); } };
$('palname').addEventListener('change', saveName); $('palname').addEventListener('blur', () => scrollTo(0, 0)); $('palname').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });

// ---- choosing a spell for one slot
function drawPick() {
  const s = pal().s; $('pickname').textContent = GNAME[slot];
  $('ptabs').innerHTML = [...SCHOOLS, 'god', 'elem', 'build'].map(k => `<button data-k="${k}" aria-pressed="${k === pickS}" style="--k:${SCHOOL[k].c2}">${icon(k)}<span>${SCHOOL[k].n}</span></button>`).join('');
  $('plist').innerHTML = GEST.map(g => { const k = pickS + g, p = SPELLS[pickS][g], at = GEST.find(x => s[x] === k); return `<li class="${at === slot ? 'got' : ''}" style="--k:${SCHOOL[pickS].c2}"><button data-p="${k}"><i>${at ? gestIcon(at) : spellPic(pickS, g)}</i><div><b>${p[0]}</b><p>${p[1]}</p><small>${p[2]} mana${at === slot ? '. Here now' : at ? `. On “${GNAME[at].toLowerCase()}”, they will swap` : ''}</small></div></button></li>`; }).join(''); $('plist').scrollTop = 0;
}
$('ptabs').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { pickS = b.dataset.k; drawPick(); } };
$('plist').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; if (b.dataset.p === pal().s[slot]) { show('pal'); return; } if (locked(pickS)) { showShop(wareOf(pickS)); return; } if (GIFTS[palId()] && pals().length < PAL_MAX) newPal(); const p = pal(), s = { ...p.s }, k = b.dataset.p, was = GEST.find(g => s[g] === k); if (was) s[was] = s[slot]; s[slot] = k; keep(palId(), { ...p, s }); drawPal(); menuPal(); show('pal'); };
