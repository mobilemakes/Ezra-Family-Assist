// Townsfolk: they walk, talk and work in the villages. Monsters keep outside, but now and then a band raids the town.
const folk = [], FOLKN = ['man', 'woman', 'smith', 'wife', 'elder', 'lass', 'guard'], raid = { p: null, t: 0, left: [], next: 70, calm: 0, n: 0, hurt: 0 };
const HAIL = ['Good day to you.', 'Mind the well, it is deep.', 'Lovely wand, that.', 'The goblins keep to the woods. Mostly.', 'Bread is still warm.', 'Is that oak or ash?', 'My gran could fly a broom.', 'Watch the roofs, please.', 'Quiet today. I like quiet.', 'Off to the castle, are you?', 'The bell rings for trouble.', 'A wizard! Here!'];
const YELP = ['Run!', 'They are here!', 'Help us!', 'Wizard, please!', 'Get inside!'], THANK = ['You saved us!', 'Bless your wand!', 'We owe you, wizard.', 'Three cheers!'], GRUMBLE = ['My roof!', 'Mind the houses!', 'I just fixed that!', 'Oi! People live there!'];
const ROADHAIL = ['Safe roads, wizard.', 'Long way to market.', 'We saw goblins back there.', 'Is this the way to town?', 'My feet ache.'], WATCH = ['All quiet on the fence.', 'Move along. Kindly.', 'We hold the gate.', 'Eyes on the woods.'], SELL = ['Fresh apples!', 'Best cloth in the vale!', 'Two for a silver!', 'Hot pies!'];
const COATS = { elder: ['#6c6a78', '#7a5c44', '#4e6470', '#7c7048'], wife: ['#a85a3c', '#5c7c5a', '#8a4a6a', '#c09a4c'], lass: ['#c07a34', '#4c6ea0', '#a0445a', '#5a8a74'], guard: ['#59606e', '#6a5048'],  man: ['#6f8a4e', '#8a4634', '#4a6690', '#a07c42', '#6a5a82'], woman: ['#4c7a86', '#93485a', '#6d8450', '#b08a48', '#6e5a96'], smith: ['#9a5232', '#4a5f7c', '#8c7a4a', '#5a7050'] };
let folkWait = null;
function loadFolk() { // fetched on the first visit to the open world, so the other modes start as fast as before
  return folkWait ||= Promise.all(FOLKN.map(async n => {
    const get = async (f, how) => { const r = await fetch('assets/' + f); if (!r.ok) throw Error('missing ' + f); return r[how](); }, pic = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('missing ' + f)); i.src = 'assets/' + f; });
    const [j, b, c, m] = await Promise.all([get(n + '.json', 'json'), get(n + '.data.json', 'json').then(unpack64), pic(n + '_c.webp'), pic(n + '_n.jpg')]); ASSET.img[n + '_c'] = c; ASSET.img[n + '_n'] = m; ASSET.actorBin[n] = b; ACTORS[n] = n; ACTOR_OPT[n] = { rim: .3, coat: 1 }; ASSET.actor[n] = j;
  })).then(() => { raid.ready = 1; }, e => { console.warn('No townsfolk:', e.message); folkWait = null; });
}
const isTown = p => p.houses && p.t !== 'castle', townAt = (x, z, m = 6) => PLACES.find(p => isTown(p) && Math.hypot(p.x - x, p.z - z) < p.r + m);
const openAt = (x, z) => landH(x, z) > -.6 && !brickAt(v3(x, landH(x, z) + 1, z), .55) && footing(x, z, landH(x, z) + 6) < landH(x, z) + .6;
// Everyone has a place: a town, a farm, or a stronghold you have freed, where people settle again.
const crowdOf = p => isTown(p) ? p.t === 'mill' ? 22 : 42 : p.wild ? p.t === 'farm' ? 4 : p.t === 'hut' ? 2 : 0 : roam.free.has(p.id) && p.r > 12 ? p.t === 'castle' ? 20 : 10 : 0;
function postFor(p, i) { // stallholders behind their counters, then two or three knots of people talking
  const at = (x, z, fx, fz) => openAt(x, z) ? { x, z, face: Math.atan2(fx - x, fz - z) } : null; if (p.t === 'village' && i < 3) { const a = i * 2.1 + 1; return at(p.x + Math.sin(a) * 10.6, p.z + Math.cos(a) * 10.6, p.x, p.z); }
  const k = i - 3; if (k < 0 || k > (isTown(p) ? 18 : 3)) return null; const g = k >> 2, r = seeded(p.x * 7 + p.z * 3 + g * 17 + 900), a = r(0, TAU), d = p.r * r(.16, .46), X = p.x + Math.sin(a) * d, Z = p.z + Math.cos(a) * d, q = (k & 3) / 4 * TAU + r(0, 1); return at(X + Math.sin(q) * 1.05, Z + Math.cos(q) * 1.05, X, Z);
}
function strollTo(f) { if (f.road) { const R = f.road; let n = R.i + R.dir * 5; if (n < 0 || n >= R.pts.length || PLACES.some(p => p.foes && !roam.free.has(p.id) && Math.hypot(p.x - R.pts[n][0], p.z - R.pts[n][1]) < p.r + 24)) { R.dir *= -1; n = clamp(R.i + R.dir * 5, 0, R.pts.length - 1); } R.i = n; f.to = { x: R.pts[n][0] + R.off, z: R.pts[n][1] + R.off * .6 }; f.slow = 0; return; }
  const p = f.p, far = f.kind === 'guard'; if (f.post && !f.left) { if (Math.hypot(f.post.x - f.x, f.post.z - f.z) > .8) { f.to = f.post; f.slow = 0; } else f.wait = 5; return; } if (far) { for (let g = 0; g < 8; g++) { f.beat = (f.beat ?? rand(TAU)) + rand(.25, .5) * (f.i % 2 ? 1 : -1); const r = p.r * rand(.86, 1), x = p.x + Math.sin(f.beat) * r, z = p.z + Math.cos(f.beat) * r; if (openAt(x, z)) { f.to = { x, z }; f.slow = 0; return; } } } for (let g = 0; g < 14; g++) { const a = rand(TAU), r = rand(4, p.r * (Math.random() < .72 ? .42 : .82)), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (openAt(x, z)) { f.to = { x, z }; f.slow = 0; return; } } f.to = null; }
function addFolk(p, i, road) {
  const kind = isTown(p) && i % 7 === 6 || p.r > 20 && !isTown(p) && i % 5 === 4 ? 'guard' : FOLKN[(i * 5 + (p.x | 0) + 600) % 6], m = makeModel(kind), f = { folk: 1, p, i, kind, m, x: p.x, z: p.z, y: 0, hp: 45, face: rand(TAU), size: rand(.95, 1.05), wait: rand(0, 6), mood: 'idle', sp: 0, hail: rand(2, 6), w: {} };
  f.road = road; f.site = road ? 'road' : p.id; if (kind === 'guard') f.hp = f.full = 130; else f.full = 45; if (!road && kind !== 'guard') f.post = postFor(p, i);
  m.mat.u.uDyeR.value.set(...ASSET.actor[kind].dye[0]); m.mat.u.uDye.value.set(COATS[kind][(i / 2 | 0) % COATS[kind].length]).lerp(new Col('#6a645a'), .3).multiplyScalar(1.75);
  if (road) { f.x = p.x; f.z = p.z; } else { if (f.post) f.to = f.post; else strollTo(f); if (f.to) { f.x = f.to.x; f.z = f.to.z; } } if (f.post) f.face = f.post.face; f.to = null; scene.add(m.root); folk.push(f);
}
function dropFolk(f) { scene.remove(f.m.root); f.m.mat.dispose(); f.m.parts.mesh.customDepthMaterial.dispose(); f.m.parts.mesh.skeleton.dispose(); folk.splice(folk.indexOf(f), 1); }
function clearFolk() { while (folk.length) dropFolk(folk[0]); raid.p = null; raid.left.length = 0; }
let hush = 0; // one voice at a time
const speak = (f, list, col = '#fff1da') => { hush = 2.6; float(pick(list), v3(f.x, groundH(f.x, f.z) + 2.15, f.z), col, 18); f.hail = rand(12, 22); f.said = 1.8; };

function poseFolk(f, dt) {
  const m = f.m, A = m.act, W = f.w, down = f.mood === 'down', v = f.sp; if (down && !m.dying) { m.dying = 1; A.die.reset().play(); A.die.timeScale = 1.2; }
  const run = clamp((v - 1.9) / 1.6, 0, 1), go = clamp(v / .8, 0, 1), want = down ? { die: 1 } : f.swing > 0 && A.slash ? { slash: 1 } : f.ouch > 0 ? { hit: 1 } : { run: go * run, walk: go * (1 - run), cower: (1 - go) * (f.mood === 'cower' ? 1 : 0), atk: (1 - go) * (f.mood === 'talk' ? 1 : 0), idle: (1 - go) * (f.mood === 'cower' || f.mood === 'talk' ? 0 : 1) };
  let s = 0; for (const k in A) { W[k] = (W[k] || 0) + ((want[k] || 0) - (W[k] || 0)) * (1 - Math.exp(-dt * (down ? 14 : 8))); s += W[k]; } for (const k in A) A[k].setEffectiveWeight(W[k] / (s || 1));
  A.walk.timeScale = clamp(v / 1.35, .5, 1.6); A.run.timeScale = clamp(v / 3.6, .6, 1.4); swayCloth(m, dt); m.mix.update(dt);
}
function stepFolk(dt, raw) {
  const P = player.pos; hush -= dt;
  if (raid.ready && (raid.look = (raid.look || 0) - raw) < 0) { // people come and go a few at a time, out of sight
    raid.look = .12; let made = 0; for (let i = folk.length; i--;) { const f = folk[i]; if (Math.hypot(f.p.x - P.x, f.p.z - P.z) > (f.road ? 115 : f.p.r + 95)) dropFolk(f); }
    for (const p of PLACES) { const d = Math.hypot(p.x - P.x, p.z - P.z) - p.r; if (d > (p.wild ? 50 : 68) || !p.built) continue; const n = crowdOf(p); if (!n) continue; const have = new Set(); for (const f of folk) if (f.p === p) have.add(f.i); for (let i = 0; i < n && made < 3 && folk.length < 60; i++) if (!have.has(i)) { addFolk(p, i); made++; } }
    if (!made && folk.length < 56 && !townAt(P.x, P.z, 0) && folk.filter(f => f.road).length < 8) { const pts = pick(tracks), i = Math.random() * pts.length | 0, [x, z] = pts[i], d = Math.hypot(x - P.x, z - P.z); let best = d > 38 && d < 100 ? [pts, i] : null; if (!best) for (let g = 0; g < 40 && !best; g++) { const t = pick(tracks), k = Math.random() * t.length | 0, q = Math.hypot(t[k][0] - P.x, t[k][1] - P.z); if (q > 38 && q < 100) best = [t, k]; }
      if (best && openAt(...best[0][best[1]]) && !PLACES.some(p => p.foes && !roam.free.has(p.id) && Math.hypot(p.x - best[0][best[1]][0], p.z - best[0][best[1]][1]) < p.r + 30)) { const dir = Math.random() < .5 ? 1 : -1, n = 1 + (Math.random() * 3 | 0), s = Math.random() * 60 | 0; for (let j = 0; j < n; j++) { const q = best[0][clamp(best[1] - dir * j, 0, best[0].length - 1)]; addFolk({ x: q[0], z: q[1] + j * .3, r: 4, road: 1 }, s + j, { pts: best[0], i: best[1], dir, off: j % 2 ? 1 : -.4 }); } } }
  }
  const f3 = fwd(), broke = (game.broken || 0) - (raid.seen ?? (game.broken || 0)); raid.seen = game.broken || 0; raid.fr = (raid.fr || 0) + 1; let talked = 0;
  for (const f of folk) {
    const mx = P.x - f.x, mz = P.z - f.z, md = Math.hypot(mx, mz); f.ouch = (f.ouch || 0) - dt; f.hail -= dt; f.said = (f.said || 0) - dt;
    if (f.hp <= 0 && f.mood !== 'down') { f.mood = 'down'; f.sp = 0; raid.hurt++; }
    if (f.road) { f.p.x = f.x; f.p.z = f.z; } f.swing = (f.swing || 0) - dt;
    let foe = null, fd = 17; for (const e of foes) if (!e.dead && (!e.lair || e.raid || f.road)) { const d = Math.hypot(e.x - f.x, e.z - f.z); if (d < fd) { fd = d; foe = e; } }
    let dx = 0, dz = 0, sp = 0;
    if (f.mood === 'down') { if (raid.p !== f.p) { f.up = (f.up || 0) + dt; if (f.up > 1.5) { f.up = 0; f.hp = f.full; f.mood = 'idle'; f.m.dying = 0; f.m.act.die.stop().play(); f.m.act.die.setEffectiveWeight(0); f.w.die = 0; puff('light', v3(f.x, groundH(f.x, f.z) + 1, f.z), 14, 2); } } }
    else {
      if (broke > 0 && md < 38 && !foe && Math.random() < .5) { f.scare = rand(2.5, 4.5); if (f.hail < 8 && md < 22 && !talked && hush < 0) { talked = 1; speak(f, GRUMBLE); } }
      f.scare = (f.scare || 0) - dt;
      if (foe && f.kind === 'guard' && !f.road) { // the watch stands and fights
        dx = foe.x - f.x; dz = foe.z - f.z; f.to = null; f.mood = 'idle'; f.look = Math.atan2(dx, dz); const reach = 1.5 + foe.K.r; if (fd > reach) sp = 3.6; else { dx = dz = 0; if (f.swing < -.5) { f.swing = .8; f.m.act.slash.reset().play(); f.m.act.slash.timeScale = 1.4; f.hitAt = foe; } } if (f.hitAt && f.swing < .4) { const t = f.hitAt; f.hitAt = null; if (!t.dead && Math.hypot(t.x - f.x, t.z - f.z) < reach + 1) hurt(t, t.siege ? 1.5 : 7, 'earth', { from: f, push: 2 }); }
      } else if (foe) { // away from it, bending toward you if you are near enough to help, and never out of the gate
        dx = (f.x - foe.x) / fd; dz = (f.z - foe.z) / fd; if (md < 30 && md > 4) { dx += mx / md * .7; dz += mz / md * .7; } const cx = f.p.x - f.x, cz = f.p.z - f.z, cd = Math.hypot(cx, cz) || 1, k = clamp(cd / f.p.r - .55, 0, 1) * 3; dx += cx / cd * k; dz += cz / cd * k; sp = fd < 9 ? 2.9 : 3.5; f.to = null; f.mood = 'cower'; if (fd < 12 && f.hail < 8 && !talked && hush < 0) { talked = 1; speak(f, YELP, '#ffd0a8'); }
      } else if (raid.p === f.p && f.kind !== 'guard' || f.scare > 0) { f.mood = 'cower'; f.to = null; }
      else if (md < 4.2 && !roam.fly) { f.mood = f.said > 0 || f.hail > 9 ? 'talk' : 'idle'; f.look = Math.atan2(mx, mz); f.to = null; f.wait = 2; if (f.hail < 0 && !talked && hush < 0) { talked = 1; speak(f, raid.calm > 0 && !f.road ? THANK : f.road ? ROADHAIL : f.kind === 'guard' ? WATCH : f.post && f.i < 3 && f.p.t === 'village' ? SELL : HAIL); } }
      else if (f.to) { f.mood = 'walk'; dx = f.to.x - f.x; dz = f.to.z - f.z; const d = Math.hypot(dx, dz); sp = 1.35; if (d < .8) { f.wait = f.to === f.post ? 9 : f.road ? 0 : f.kind === 'guard' ? rand(1, 4) : rand(2, 9); if (f.to === f.post) f.look = f.post.face; f.to = null; } else if (f.sp < .35 && (f.slow += dt) > 1.2) strollTo(f); }
      else if ((f.wait -= dt) < 0) strollTo(f);
      else if (f.post && !f.left) { f.look = f.post.face; f.chat = (f.chat || 0) - dt; if (f.chat < 0) { f.chat = rand(3, 8); f.talks = Math.random() < .55; } f.mood = f.talks ? 'talk' : 'idle'; if (f.i > 2 && (f.stay = (f.stay ?? rand(60, 200)) - dt) < 0) f.left = 1; }
      else { const o = folk.find(o => o !== f && o.mood !== 'down' && !o.to && Math.hypot(o.x - f.x, o.z - f.z) < 3.4); f.mood = o ? 'talk' : 'idle'; f.look = o ? Math.atan2(o.x - f.x, o.z - f.z) : null; }
    }
    const L = Math.hypot(dx, dz); if (sp && L > .01) { dx /= L; dz /= L; f.x += dx * sp * dt; f.z += dz * sp * dt; f.face += angDiff(Math.atan2(dx, dz), f.face) * Math.min(1, dt * 7); } else if (f.look != null && f.mood !== 'down') f.face += angDiff(f.look, f.face) * Math.min(1, dt * 4);
    if (f.mood !== 'down') { for (const o of folk) if (o !== f) { const ax = f.x - o.x, az = f.z - o.z, d = Math.hypot(ax, az) || .1; if (d < .9) { f.x += ax / d * (.9 - d) * .3; f.z += az / d * (.9 - d) * .3; } } if (md < 1.3 && P.y - 1.7 - groundH(f.x, f.z) < 2) { f.x -= mx / (md || 1) * (1.3 - md); f.z -= mz / (md || 1) * (1.3 - md); } if (md < 12 || (raid.fr + f.i) % (md < 32 ? 2 : 4) === 0) landKeep(f, .4); if (landH(f.x, f.z) < -.8) { f.x = f.px ?? f.x; f.z = f.pz ?? f.z; strollTo(f); } }
    const mv = Math.hypot(f.x - (f.px ?? f.x), f.z - (f.pz ?? f.z)) / Math.max(dt, .001); f.sp = lerp(f.sp, Math.min(mv, 5), .18); f.px = f.x; f.pz = f.z;
    const y = Math.max(groundH(f.x, f.z), md < 40 ? footing(f.x, f.z, groundH(f.x, f.z) + .1) : -99), r = f.m.root; f.y = lerp(f.y || y, y, Math.min(1, dt * 12)); f.air = lerp(f.air || 0, folkAir(f), Math.min(1, dt * 2)); if (f.air > .4) f.scare = 2; r.position.set(f.x, f.y + f.air, f.z); r.rotation.y = f.face; r.scale.setScalar(f.size); f.m.mat.u.uFlash.value *= .85;
    r.visible = md < 5 || (-mx * f3.x - mz * f3.z) / md > .1 && md < 105; f.m.parts.mesh.castShadow = md < 20; f.lag = (f.lag || 0) + dt; if (r.visible && (md < 16 || (raid.fr + f.i) % (md < 34 ? 2 : 4) === 0)) { poseFolk(f, Math.min(f.lag, .14)); f.lag = 0; }
  }
  stepRaid(dt, raw);
}
// ---- raids. One town at a time, only now and then, and only while you are near enough to answer.
const BAND = [['gloom', 'gloom', 'gloom', 'gloom'], ['gloom', 'gloom', 'gloom', 'bat', 'bat'], ['gloom', 'gloom', 'hexer', 'bat', 'bat'], ['wraith', 'gloom', 'gloom', 'hexer', 'gloom'], ['brute', 'gloom', 'gloom', 'gloom', 'hexer']];
function startRaid(p) {
  raid.p = p; raid.t = 0; raid.hurt = 0; raid.a = Math.atan2(player.pos.x - p.x, player.pos.z - p.z) + rand(-1.3, 1.3); const k = Math.min(BAND.length - 1, roam.free.size >> 1); raid.left = [...pick(BAND.slice(Math.max(0, k - 1), k + 1))]; if (roam.free.size > 5) raid.left.push('gloom', 'hexer'); raid.left.push('gloom', 'gloom', 'gloom'); raid.n = raid.left.length; game.wave = 1 + (roam.free.size >> 1);
  banner(p.n + ' is under attack', 'Drive them off'); for (let i = 0; i < 4; i++) later(() => { tone(392, 388, 1.6, 'triangle', .22, .8); tone(987, 980, 1.1, 'sine', .08, .6); }, i * 850); // the church bell
}
const raiders = () => foes.filter(e => e.raid && !e.dead);
function endRaid(won) {
  if (raid.siege) return won ? keptFire(raid.siege) : leftFire(raid.siege);
  const p = raid.p; raid.p = null; raid.left.length = 0; raid.next = rand(150, 320); for (const e of raiders()) e.dead = 5; if (!won) return;
  raid.calm = 40; const all = folk.filter(f => f.p === p), ok = all.length - raid.hurt; game.score += 60 * raid.n + 10 * Math.max(0, ok); heal(30 + 2 * Math.max(0, ok)); player.mana = player.maxMana; banner(p.n + ' is safe', raid.hurt < 1 ? 'Nobody was hurt. The town cheers.' : `${ok} of ${all.length} unhurt. The rest will be on their feet soon.`); tone(523, 784, .7, 'triangle', .2, .8); for (const f of all) f.hail = rand(.5, 4); saveRoam();
}
function stepRaid(dt, raw) {
  const { x, z } = player.pos; raid.calm -= dt;
  if (!raid.p) { if (saga.v.mode) return; const p = PLACES.find(p => isTown(p) && Math.hypot(p.x - x, p.z - z) < p.r + 45); if (p && raid.ready && !roam.act && !foes.some(e => !e.dead && !e.lair)) { if ((raid.next -= dt) < 0) startRaid(p); } return; }
  const p = raid.p, d = Math.hypot(p.x - x, p.z - z); raid.t += dt; if (d > p.r + 170) { const s = raid.siege; endRaid(0); if (!s) banner(p.n, 'The raiders took what they wanted and left'); return; }
  if (raid.left.length && raid.t > 2.5 && raiders().length < 7 && (raid.gap = (raid.gap || 0) - dt) < 0) { raid.gap = rand(.4, 1.1); let X, Z, g = 0; do { const a = raid.a + rand(-.5, .5), r = p.r + rand(6, 18); X = p.x + Math.sin(a) * r; Z = p.z + Math.cos(a) * r; if (g > 12) raid.a += .4; } while (g++ < 40 && (landH(X, Z) < -.5 || Math.hypot(X - x, Z - z) < 9 || brickAt(v3(X, landH(X, Z) + 1, Z), .8))); const e = spawnFoe(raid.left.shift(), X, Z); e.raid = 1; if (raid.siege) { frost(e); e.siege = Math.random() < .6 ? 2 : 1; } }
  if (!raid.left.length && !raiders().length && (!raid.siege || raid.siege.lit)) endRaid(1);
}
// ---- what a roaming foe may chase. Returns undefined to leave the choice as it is.
function roamPrey(e) {
  const P = player.pos, d = Math.hypot(P.x - e.x, P.z - e.z);
  if (e.siege && raid.siege) { const F = raid.siege; if (d < 8 || e.siege === 1 && d < 45) return; return { x: F.x, z: F.z, ally: F }; }
  if (e.raid) { let b = null, m = d < 9 || !folk.length ? d : d + 9; for (const f of folk) if (f.mood !== 'down') { const q = Math.hypot(f.x - e.x, f.z - e.z); if (q < m) { m = q; b = f; } } if (b) return { x: b.x, z: b.z, ally: b }; if (d > 60) return { x: raid.p?.x ?? P.x, z: raid.p?.z ?? P.z, ally: { hp: 1 } }; return; }
  if (!e.lair) return;
  if (townAt(P.x, P.z, 8)) return null; e.mad = e.hp < e.max || d < 17 ? 9 : (e.mad || 0) - .016; return e.mad > 0 ? undefined : null; // left alone, they leave you alone
}
// Outside a raid, a foe with a lair wanders near it and turns back at the edge of a town.
function lairStep(e, dt) { const p = townAt(e.x, e.z, 9); if (p) { const ax = e.x - p.x, az = e.z - p.z, L = Math.hypot(ax, az) || 1, R = p.r + 9; e.x += ax / L * Math.min(R - L, 6 * dt); e.z += az / L * Math.min(R - L, 6 * dt); e.wa = Math.atan2(ax, az); } else if (Math.hypot(e.x - e.lair.x, e.z - e.lair.z) > e.lair.r) e.wa = Math.atan2(e.lair.x - e.x, e.lair.z - e.z); }
function lurkers() { // a small band in the country outside the nearest town or beside the road
  const { x, z } = player.pos, p = townAt(x, z, 60); for (let g = 0; g < 30; g++) { const a = p ? Math.atan2(x - p.x, z - p.z) + rand(-1.2, 1.2) : rand(TAU), r = p ? p.r + rand(28, 48) : rand(34, 52), X = (p ? p.x : x) + Math.sin(a) * r, Z = (p ? p.z : z) + Math.cos(a) * r; if (landH(X, Z) < -.4 || Math.hypot(X - x, Z - z) < 26 || Math.hypot(X - x, Z - z) > 85 || townAt(X, Z, 20) || !openAt(X, Z)) continue;
    game.wave = 1 + (roam.free.size >> 1); const n = 2 + Math.min(3, roam.free.size >> 1), l = pick([['gloom'], ['gloom', 'bat'], ['gloom', 'gloom', 'hexer'], ['wraith', 'bat'], ...(roam.free.size > 3 ? [['brute', 'gloom']] : [])]); for (let i = 0; i < n; i++) { const e = spawnFoe(l[i % l.length], X + rand(-4, 4), Z + rand(-4, 4)); e.lair = { x: X, z: Z, r: 13 }; } return 1; }
}
