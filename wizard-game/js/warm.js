// Getting ready behind the loading screen, so that nothing has to be built in the middle of play.
// The first time a phone draws any material it must build that material's shader program and send its pictures to the graphics chip, and it does so inside the frame:
// the picture stands still for as long as that takes. Left to chance this happened all through the first minutes of play, at every first spell, creature and place.
// So before the loading screen goes, the game is played through once where nobody can see it, drawn very small: every creature, every spell of every school,
// a duel, the open land, the broom, a monster cave. What that builds is kept for good (see `kept` in js/world.js). Nothing it does is saved, and everything is put back after.
// An arena of its own (the Grand Hall, Tidewater, Cinder River) is made ready when it is first entered, behind a curtain, before the fight begins.
Object.assign(warm, { ms: 0, frames: 0, arenas: {}, part: '', skipped: 0, log: [] }); /* log: [part, ms, frames drawn, shaders built] */
const WARM_MAX = 6000, WARM_SLICE = 14; /* give up after this long and carry on (what is left is built as it is met, as before); work this long, then let the screen draw */
const warmWait = () => new Promise(ok => setTimeout(ok, 0)); /* back to the browser for a moment, so the loading screen can draw and nothing looks stuck */
const warmPrograms = () => renderer.info.programs.length;
// Every picture a material in the scene uses, sent to the graphics chip now. Drawing would send it too, but only once the thing is in view.
function warmTextures(root = scene) {
  const seen = warm.tex ||= new Set(), list = [], take = t => { if (t && t.isTexture && !t.isRenderTargetTexture && !seen.has(t) && (t.image?.data || t.image?.complete && t.image.naturalWidth || t.image?.getContext)) { seen.add(t); list.push(t); } };
  root.traverse(o => { for (const m of [].concat(o.material || [], o.customDepthMaterial || [])) { for (const k in m) take(m[k]); if (m.uniforms) for (const k in m.uniforms) take(m.uniforms[k]?.value); } });
  return list;
}
// Build every shader the scene needs without drawing it, in the background where the phone can, then send the pictures a few at a time.
async function warmScene(breathe) {
  renderer.setRenderTarget(main); const par = renderer.extensions.has('KHR_parallel_shader_compile'), a = par ? renderer.compileAsync(scene, camera) : renderer.compile(scene, camera); renderer.setRenderTarget(null); /* built for the same target the game draws to; off the main thread where the phone can do that */
  if (par) await Promise.race([a, new Promise(ok => setTimeout(ok, 8000))]);
  for (const t of [0, 1, 2, 3].map(skyTex).concat(warmTextures())) { try { renderer.initTexture(t); } catch { } if (breathe) await breathe(); }
}
const shadowSize = n => { if (key.shadow.mapSize.x === n) return; key.shadow.mapSize.set(n, n); key.shadow.map?.dispose(); key.shadow.map = null; };
async function warmUp(say) {
  if (warm.done || warm.on) return; if (navigator.webdriver && !window.WARM_ALL) { warm.skipped = 1; return; } /* automated tests start at once; they ask for it when it is the thing being tested */
  try { await warmRun(say); } catch (e) { console.warn('warm-up: ' + (e?.message || e)); } warm.on = 0; warm.done = 1; /* whatever went wrong, the game starts: what was not made ready is built when it is first met, as it used to be */
}
async function warmRun(say) {
  const t0 = performance.now(), W = warm; let sliceT = t0, steps = 0; const TOTAL = 16, left = () => (window.WARM_ALL > 1 ? window.WARM_ALL : WARM_MAX) - (performance.now() - t0);
  const note = () => { if (say) say.textContent = `Preparing the magic, ${Math.min(99, Math.round(Math.max((steps + W.k) / TOTAL, 1 - left() / (window.WARM_ALL > 1 ? window.WARM_ALL : WARM_MAX)) * 100))}%`; }; W.k = 0;
  const breathe = async () => { if (performance.now() - sliceT > WARM_SLICE) { note(); await warmWait(); sliceT = performance.now(); } };
  // what is switched off or set aside while the rehearsal runs, and given back after it
  const was = { sfx, song, audio, offerBoon, over, set: store.set, shop: shop.on, quality, game: { ...game }, player: { ...player }, pos: player.pos.clone(), yaw, pitch, known: [...known], tips, hourTo, ladder: { ...ladder }, den: { ...den }, raid: { ...raid }, impact: { ...impact }, snap: roam.snap, at: [...roam.at], rtips: roam.tips, mine, school, screens: [...document.querySelectorAll('.screen')].map(s => [s, s.hidden]), hud: $('hud').className, body: document.body.className, lesson: { ...lesson }, sagaAsk: saga.ask, storyAsk: story.ask, stats: roam.stats };
  const alive = () => { player.hp = player.maxHp = 1e6; player.mana = player.maxMana = 1e6; castT = 0; game.slow = 1; if (game.mode !== 'play') game.mode = 'play'; };
  const run = async (n, dt = .05) => { for (let i = 0; i < n && left() > 0; i++) { alive(); tick(dt); render(); W.frames++; W.k = i / n; await breathe(); } };
  const step = async (name, f) => { const t = performance.now(), f0 = W.frames, p0 = warmPrograms(); W.part = name; W.k = 0; if (left() > 0) try { await f(); } catch (e) { console.warn('warm-up: ' + name + ': ' + (e?.message || e)); } steps++; note(); W.log.push([name, Math.round(performance.now() - t), W.frames - f0, warmPrograms() - p0]); };
  const back = (o, w) => { for (const k in o) if (!(k in w)) delete o[k]; Object.assign(o, w); };
  const tough = e => { e.hp = e.max = 1e9; e.born = 2; return e; }, FROM = { score: 0, p: {}, power: 1, mastery: {}, mine: 1, wave: 1 };
  const front = (kinds, d = 7) => kinds.map((k, i) => tough(spawnFoe(k, player.pos.x + (i - (kinds.length - 1) / 2) * 2.4, player.pos.z - d - (i % 2) * 2.5)));
  const aim = e => { target = e && !e.dead ? e : null; if (e) { yaw = Math.atan2(-(e.x - player.pos.x), -(e.z - player.pos.z)); pitch = .02; } };
  const castAll = async (sets, gap = 2) => { for (const s of sets) { setSchool(s, false); for (const g of GEST) { const l = foes.filter(e => !e.dead); alive(); aim(g === 'U' || g === 'D' ? null : l[(Math.random() * l.length) | 0]); if (!target && l[0]) yaw = Math.atan2(-(l[0].x - player.pos.x), -(l[0].z - player.pos.z)); try { cast(g); } catch (e) { console.warn('warm-up: ' + s + g + ': ' + e.message); } await run(gap); } await run(6); } };
  W.on = 1; note();
  try {
    sfx = song = audio = offerBoon = over = () => { }; store.set = () => { }; shop.on = false; /* silent, nothing saved, no shop, no win or loss */
    quality = .05; resize(); shadowSize(64); /* drawn a few dots across: the shaders and pictures are the same ones, and drawing them costs almost nothing */
    await step('the castle', async () => { await warmScene(breathe); await run(2); });
    /* in order of need, because the time allowed is short: the first duel, then the open land with its broom and cave. Whatever time is left goes on the other schools; what is not reached is built once when first met, and kept */
    // ---- a duel in the courtyard: the rival's own wards, bolts, blasts and omens in every school
    await step('duel', async () => {
      begin({ ...FROM, duel: 1 }, 1, 0); await run(6); const e = tough(foes.find(f => f.K.duel) || foes[0]); aim(e);
      for (const s of SCHOOLS) { if (e.dead) break; const q = { x: player.pos.x, z: player.pos.z, me: 1 }; for (const n of ['bolt', 'fan', 'heavy', 'erupt', 'zap']) { try { RIVAL_SPELLS[n][2](e, s, wandOf(e), aimAt(e), q); } catch { } } await run(3); }
      for (const n of ['trio', 'barrage', 'mend', 'conjure', 'hex', 'blink']) { try { RIVAL_SPELLS[n]?.[2](e, pick(e.schools || ['fire']), wandOf(e), aimAt(e), { x: player.pos.x, z: player.pos.z, me: 1 }); } catch { } await run(4); }
      try { ward(e, 1.3); } catch { } setSchool('mine', false); for (const g of GEST) { alive(); aim(e); try { cast(g); } catch { } await run(2); } await run(20);
      for (const m of foes.slice()) if (!m.dead) { try { hurt(m, 1e12, 'fire'); } catch { } } await run(30);
    });
    // ---- the open land: on foot among the townsfolk, on the broom, and a monster cave with what comes out of it
    await step('the land', async () => { begin({ ...FROM, roam: 1 }, 0, 1); raid.next = 1e9; roam.tips = null; await Promise.race([loadFolk(), new Promise(ok => setTimeout(ok, 6000))]); await warmScene(breathe); await run(30); stick.y = -1; await run(14); stick.y = 0; });
    await step('the broom', async () => { mount(true); stick.y = -1; pitch = .25; await run(16); roam.hold = 1; await run(14); roam.hold = 0; pitch = -.1; await run(10); stick.y = 0; mount(false); await run(16); });
    await step('a cave', async () => {
      den.next = 1e9; if (denRise()) { const D = den.list[den.list.length - 1]; goTo(D.x + Math.sin(D.a) * 15, D.z + Math.cos(D.a) * 15); yaw = Math.atan2(-(D.x - player.pos.x), -(D.z - player.pos.z)); pitch = .05; await run(56); D.t = 0; await run(8); for (const k of ['gloom', 'bat', 'hexer', 'wraith', 'brute']) { const e = tough(spawnFoe(k, D.mouth.x + rand(-2, 2), D.mouth.z + rand(-2, 2))); e.den = D; } await run(10); D.sent = D.brood; /* no spells cast out here: what they break in the open land would stay broken */ for (const e of foes.slice()) if (!e.dead) { try { hurt(e, 1e12, 'light'); } catch { } } await run(24); try { denHit(D); denHit(D); denHit(D); } catch { } await run(30); }
      lurkers(); await run(8);
    });
    // ---- the courtyard: every creature, then every spell of every school at them
    await step('creatures', async () => { begin({ ...FROM }, 0, 0); game.queue = []; game.next = 1e9; await run(2); front(['gloom', 'hexer', 'bat', 'wraith', 'brute', 'king']); await run(24); });
    for (const part of [['fire', 'ice', 'storm'], ['water', 'light', 'air'], ['earth', 'shadow'], ['summon', 'alter'], ['god'], ['elem'], ['build']]) await step('spells: ' + part, async () => { game.next = 1e9; game.queue = []; if (foes.filter(e => !e.dead).length < 4) front(['gloom', 'hexer', 'bat', 'wraith', 'brute']); await castAll(part, isGod(part[0]) || part[0] === 'build' ? 2 : 1); await run(part[0] === 'god' || part[0] === 'elem' ? 60 : 16); });
    await step('falls', async () => { await run(30); const l = foes.filter(e => !e.dead); l.forEach((e, i) => { try { hurt(e, 1e12, SCHOOLS[i % SCHOOLS.length]); } catch { } }); try { hurtPlayer(1, null); } catch { } await run(40); });
  } catch (e) { console.warn('warm-up stopped: ' + (e?.message || e)); }
  // ---- the sounds: decoded off to one side since the scripts loaded; wait for the last of them, but not for ever
  W.part = 'sounds'; { const all = Promise.all([loadSfx(), snd.ctx && !store.get('story', 0) ? loadStory('intro') : 0 /* a new player is told the story first: have its voice ready too */]), until = performance.now() + Math.max(2000, Math.min(12000, left())); let over = 0; all.then(() => over = 1); while (!over && performance.now() < until) { W.k = (snd.got || 0) / (snd.want || 1); note(); await new Promise(ok => setTimeout(ok, 80)); } steps++; }
  // ---- put everything back as it was found
  try {
    clearField(); leaveHall(); if (LAND.on) { leaveLand(); } game.roam = 0; clearLesson(); while (den.list.length) denDrop(den.list[0]);
    ({ sfx, song, audio, offerBoon, over } = was); store.set = was.set; shop.on = was.shop;
    back(game, was.game); back(player, was.player); player.pos.copy(was.pos); yaw = was.yaw; pitch = was.pitch; known.clear(); for (const k of was.known) known.add(k); tips = was.tips; hourTo = was.hourTo; setHour(hourTo, 1);
    back(ladder, was.ladder); back(den, was.den); back(raid, was.raid); back(impact, was.impact); trauma = 0; roam.snap = was.snap; roam.at = was.at; roam.tips = was.rtips; roam.stats = was.stats; roam.fly = 0; roam.hold = 0; stick.x = stick.y = 0; back(lesson, was.lesson); saga.ask = was.sagaAsk; story.ask = was.storyAsk;
    setSchool('mine', false); $('say').className = ''; $('banner').className = ''; $('banner').textContent = ''; bannerT = sayT = 0; { const up = was.screens.find(s => !s[1]); if (up) show(up[0].id); /* through the game's own door, so the tabs and the sky behind them come back with it */ } for (const [s, h] of was.screens) s.hidden = h; $('hud').className = was.hud; document.body.className = was.body;
    quality = was.quality; resize(); shadowSize(2048); menuInfo(); tick(.016); await warmScene(breathe); render(); bakeEnv();
  } catch (e) { console.warn('warm-up tidy: ' + (e?.message || e)); quality = was.quality; resize(); shadowSize(2048); }
  W.ms = Math.round(performance.now() - t0); W.on = 0; W.done = 1; W.part = '';
}
// ---- an arena of its own, made ready the first time it is entered: its shaders, its pictures and its sounds, behind a curtain. The fight does not start until it lifts.
function warmArena() {
  const k = !HALL.on ? '' : typeof AQUA === 'object' && AQUA.on ? 'aqua' : typeof CIN === 'object' && CIN.on ? 'cinder' : 'hall'; if (!k) return; loadSfx(k);
  if (warm.arenas[k] || warm.on || navigator.webdriver && !window.WARM_ALL) return; warm.arenas[k] = 1; warm.on = 2;
  const c = document.createElement('div'), n = typeof ladder === 'object' ? ladder.next : 0; c.id = 'arenawait'; c.style.cssText = 'position:fixed;inset:0;z-index:9;display:grid;place-content:center;text-align:center;background:linear-gradient(#070b24,#1a1848 45%,#3a2462 78%,#0c1030);padding:24px';
  c.innerHTML = `<h1 style="font-size:clamp(40px,11vw,90px)">${game.duel && n ? 'Level ' + n : ''}</h1><p style="font-size:20px">Preparing the arena</p>`; document.body.append(c);
  (async () => {
    const t0 = performance.now(); try { await new Promise(ok => { requestAnimationFrame(() => setTimeout(ok, 0)); setTimeout(ok, 120); }); /* the curtain is on the screen before any work starts */ await warmScene(); await Promise.race([loadSfx(k), new Promise(ok => setTimeout(ok, 5000))]); tick(.016); render(); /* one frame drawn where nobody sees it: whatever is built at the first drawing is built now */ } catch (e) { console.warn('arena warm-up: ' + (e?.message || e)); }
    warm.arenaMs = Math.round(performance.now() - t0); warm.on = 0; c.remove();
  })();
}
/* On the owner's own test page only: what the loading screen got through, so a real phone can say how long it takes. */
if (window.LOCAL_TEST) { const warmTell = () => { if (!warm.done) return setTimeout(warmTell, 500); const r = document.querySelector('#set .row'); if (!r) return; const p = document.createElement('p'); p.style.cssText = 'font:12px/1.4 monospace;color:#cfd5f7;margin:8px 0 0;white-space:pre-wrap;text-align:left'; p.textContent = warm.skipped ? 'warm-up skipped' : `warm-up ${(warm.ms / 1000).toFixed(1)} s, ${warm.frames} frames, ${renderer.info.programs.length} shaders\n` + warm.log.map(l => `${l[0]}: ${(l[1] / 1000).toFixed(1)} s, +${l[3]}`).join('\n'); r.parentNode.append(p); }; warmTell(); }
