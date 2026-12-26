// Duel mode: one rival wizard at a time, who strafes, dodges, shields, heals and casts from the same schools as you.
const RIVALS = [ // name, title, schools, cloth tint
  ['Osric Thorne', 'The Hedge Wizard', ['fire', 'earth'], '#ffc8a8'], ['Maren Gale', 'The Storm Caller', ['water', 'storm'], '#a8c8ff'], ['Isolde Frost', 'The Winter Warden', ['ice', 'light'], '#e4f2ff'],
  ['Corvin Ashe', 'The Raven Master', ['shadow', 'fire'], '#c0b0c8'], ['Brannoc Reed', 'The Tide Breaker', ['water', 'ice'], '#a0e0dc'], ['Sable Wren', 'The Curse Weaver', ['shadow', 'storm'], '#d0a8e8'],
  ['Aurel Dawnmere', 'The High Magister', ['light', 'air'], '#fff0c0'], ['Malachar', 'The Hollow Hand', ['shadow', 'fire', 'ice', 'storm'], '#b89890'],
];
KINDS.rival = { ...KINDS.hexer, n: 'Rival', sp: 3.2, dmg: 10, wind: .6, pts: 150, duel: 1, ranged: { sp: 18 } }; ACTORS.rival = 'wizard'; STRIDE.walk.rival = 1.25;
const rivalOf = n => { const [name, ...r] = RIVALS[(n - 1) % RIVALS.length], lap = (n - 1) / RIVALS.length | 0; return [name + (lap ? ' ' + ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][Math.min(8, lap - 1)] : ''), ...r]; };
// A rival of level n. Everything keeps climbing: health and damage without a ceiling, then faster bolts, shorter pauses, better aim, more wards, and from the sixth on two spells at a time.
function rank(e, n, name, tint, schools) {
  e.lv = n; e.size = 1.04; e.K = { ...KINDS.rival, n: name, sp: 3 + Math.min(3, n * .2), dmg: (8 + n * 1.5) * Math.pow(1.05, n - 1) }; e.hp = e.max = (300 + 100 * n) * Math.pow(1.09, n - 1); e.schools = n > 8 ? [...new Set([...schools, 'storm', 'ice', 'fire'])] : schools; e.cd = 2.4; e.side = 1; e.turn = 1.5; e.guard = e.guardCd = e.immune = 0; e.heals = Math.min(4, n / 3 | 0); e.m.mat.color.set(tint);
}
function startDuel(n) {
  game.wave = n; game.rest = 0; hourTo = n - 1; game.queue = []; game.next = 1; const [name, title, schools, tint] = rivalOf(n);
  for (const z of zones) z.t = 999, z.end = null; for (const w of walls) w.t = 999; for (const s of shots) s.life = 0;
  player.pos.set(0, 1.7, 7); yaw = 0; pitch = 0; player.hp = player.maxHp; player.mana = player.maxMana; const e = spawnFoe('rival', 0, -4);
  rank(e, n, name, tint, schools);
  setTarget(e); banner(name, n > 1 ? `${title}. Level ${n}, ${pick(['stronger', 'faster', 'fiercer'])} than the last` : title); tone(196, 196, 1.2, 'triangle', .2, .8); tone(294, 294, 1.4, 'triangle', .15, .8); tips = n === 1 && !known.size ? 0 : 99; guideT = 0;
}
// Tricks that would end a duel outright bite for a moment, then he is wise to them for a while.
function rivalGive(e, s, t) {
  if (['gold', 'confuse', 'shrink', 'fear'].includes(s)) { hurt(e, 12, 'alter', { dot: 1 }); return 0; }
  if (['freeze', 'stun', 'stone', 'float', 'bubble', 'frog', 'root'].includes(s)) { if (e.immune > time.value) { if (e.immune - time.value > 1 && !e.told) { e.told = 1; float('Resisted', mid(e).add(v3(0, .7, 0)), '#fff', 18); } return 0; } t = Math.min(t * .6, 2); t /= 1 + .06 * e.lv; e.immune = time.value + t + 4.5 + Math.min(8, e.lv * .5); e.told = 0; e.guard = 0; return t; }
  return Math.min(t * .6, s === 'blind' ? 2 : 6);
}
function ward(e, t) { e.guard = t; e.guardCd = Math.max(2, 7.5 - e.lv * .5); e.wind = 0; e.m.atkT = 0; const m = fxMesh('dome', fxGeo.dome, '#ffc84a', '#fff6d8'); let f; f = fx(m, t, k => { if (f && (e.dead || e.guard <= 0)) f.dead = 1; m.position.copy(mid(e)); m.scale.setScalar(1.35 * smooth(0, .1, k)); U(m, 0, smooth(1, .8, k) * .9); }); tone(300, 620, .3, 'triangle', .12, .6); }
const wandOf = e => mid(e).add(v3(Math.sin(e.face) * .55 - Math.cos(e.face) * .3, .35, Math.cos(e.face) * .55 + Math.sin(e.face) * .3));
// Magic that lands on a place. It can hurt you and your allies, never its caster.
function blastAt(p, r, sch, dmg, e) {
  const y = groundH(p.x, p.z), q = v3(p.x, Math.max(p.y || y, y), p.z); if (BLAST[sch]) BLAST[sch](q, r); else { shock(q, r, sch); flare(q.clone().add(v3(0, .5, 0)), r * .5, sch); puff(sch, q.clone().add(v3(0, .4, 0)), 20, r * 2.2, { spread: .4 }); } flash(q, SCHOOL[sch].c1, 80, .4); boom(.25); strike(q.clone(), r, sch, dmg, { push: 4 });
  if (Math.hypot(player.pos.x - q.x, player.pos.z - q.z) < r && player.up < 1.2) { if (player.fx.dome) puff('light', player.pos, 8, 2); else sting(sch, dmg, e); }
  for (const a of allies) if (!a.fly && Math.hypot(a.x - q.x, a.z - q.z) < r) a.hp -= dmg;
}
function sting(sch, dmg, e) { hurtPlayer(dmg, e); if (sch === 'ice') player.fx.cold = { t: 2, max: 2 }; }
function omen(x, z, r, sch, dmg, wait, e) { rune({ x, z }, r, sch, wait + .25); later(() => { if (e.dead || game.mode !== 'play') return; const q = v3(x, groundH(x, z), z); if (sch === 'water') pillar(q, r * .7, 6, 'water', .9); if (sch === 'ice' || sch === 'earth') for (let i = 0; i < 6; i++) { const m = solid(sch === 'ice' ? 'spikeI' : 'spikeE'), a = i * 2.4, d = Math.sqrt(i / 6) * r * .8; m.position.set(x + Math.cos(a) * d, groundH(x + Math.cos(a) * d, z + Math.sin(a) * d) - .1, z + Math.sin(a) * d); m.rotation.y = rand(TAU); const h = rand(1.1, 1.9); fx(m, 1.3, k => m.scale.set(1.2, h * smooth(0, .08, k) * smooth(1, .75, k) + .01, 1.2)); } if (sch === 'storm') lightning(v3(x + 2, 26, z), q, sch, .13, .35); blastAt(q, r, sch, dmg, e); }, wait * 1000); }
const RIVAL_SPELLS = { // [wind-up, cooldown scale, what happens]
  bolt: [.42, .75, (e, s, from, aim) => volley(e, s, from, aim, 1)], trio: [.6, 1.1, (e, s, from, aim) => { for (let i = 0; i < 3; i++) later(() => !e.dead && !helpless(e.st) && volley(e, s, wandOf(e), aimAt(e), 1, .7), i * 190); }],
  fan: [.7, 1.2, (e, s, from, aim) => volley(e, s, from, aim, 5, .8)],
  heavy: [1, 1.5, (e, s, from, aim) => shoot({ pos: from, dir: aim.sub(from), speed: 13, dmg: e.K.dmg * 1.9, sch: s, r: .5, foe: 1, by: e, life: 4, body: s === 'earth' ? 'stone' : s === 'ice' ? 'shard' : undefined, onEnd: q => { if (!e.dead && player.pos.distanceTo(q.pos) > .8) blastAt(q.pos, 2.4, s, e.K.dmg * .8, e); } })],
  erupt: [.55, 1.2, (e, s, from, aim, q) => omen(q.x + (q.me ? (player.vx || 0) * Math.min(.8, .2 + .1 * e.lv) : 0), q.z + (q.me ? (player.vz || 0) * Math.min(.8, .2 + .1 * e.lv) : 0), 2.3, s, e.K.dmg * 1.5, 1, e)],
  barrage: [.9, 1.9, (e, s, from, aim, q) => { for (let i = 0; i < 6; i++) { const a = rand(TAU), r = i ? rand(1.5, 5) : 0; later(() => !e.dead && omen(player.pos.x + Math.cos(a) * r, player.pos.z + Math.sin(a) * r, 1.9, s, e.K.dmg * 1.1, .95, e), i * 230); } }],
  zap: [1, 1.4, (e, s, from) => { const A = e.mark || aimAt(e), d = A.clone().sub(from).normalize(), end = propAlong(from, d, 34) || from.clone().addScaledVector(d, 34); lightning(from, end, s, .11, .35); flash(end, SCHOOL[s].c1, 80, .3); strike(end, 1, s, 24); const v = player.pos.clone().add(v3(0, -.4, 0)).sub(from), u = v.dot(d); if (u > 0 && u < from.distanceTo(end) + .6 && v.addScaledVector(d, -u).length() < .75 && !player.fx.dome) sting(s, e.K.dmg * 1.5, e); }],
  mend: [1.7, .6, e => { const n = e.max * .22; e.hp = Math.min(e.max, e.hp + n); pillar(foot(e), 1.2, 4, 'light', .9); float('+' + Math.round(n), mid(e), '#9dffb0', 24); }],
};
const boltV = e => 17 + Math.min(17, e.lv * .9);
const aimAt = e => { const q = quarry(e); if (q && !q.me) return v3(q.x, groundH(q.x, q.z) + 1, q.z); const lead = Math.min(1, .7 + .06 * e.lv) * rand(Math.min(.95, .7 + .025 * e.lv), Math.max(1.05, 1.2 - .015 * e.lv)) * mid(e).distanceTo(player.pos) / boltV(e); return player.pos.clone().add(v3((player.vx || 0) * lead, -.35, (player.vz || 0) * lead)); };
function volley(e, s, from, aim, n, k = 1) { const d = aim.clone().sub(from).normalize(); for (let i = 0; i < n; i++) shoot({ pos: from.clone(), dir: d.clone().applyAxisAngle(v3(0, 1, 0), (i - (n - 1) / 2) * .13), speed: boltV(e), dmg: e.K.dmg * k, sch: s, r: .22, foe: 1, by: e, life: 3, body: s === 'ice' ? 'shard' : s === 'earth' ? 'stone' : undefined }); flash(from, SCHOOL[s].c1, 40, .25); castSound[s](); }
function chooseSpell(e) {
  if (e.heals && e.hp < e.max * .35) { e.heals--; return ['mend', 'light']; } const s = pick(e.schools), L = e.lv, bag = ['bolt', 'bolt', 'trio', 'erupt', ...(L > 1 ? ['fan', 'heavy'] : ['heavy']), ...(L > 2 ? ['barrage', 'trio'] : []), ...(s === 'storm' || s === 'light' ? ['zap', 'zap'] : [])]; return [pick(bag), s];
}
function duelist(e, dt, q) { // returns how fast he means to walk
  const away = e.st.frog || e.st.fear; e.guard -= dt; e.guardCd -= dt; e.dodge = (e.dodge || 0) - dt;
  if (!q || away) { e.wind = 0; return 0; }
  const dx = q.x - e.x, dz = q.z - e.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d; e.face += angDiff(Math.atan2(dx, dz), e.face) * Math.min(1, dt * 8);
  // sees your spell coming: ward it, or slip aside
  for (const s of shots) if (!s.foe && !(s.seenBy === e)) { const v = mid(e).sub(s.pos), L = v.length(); if (L < 8 && v.dot(s.vel) / L / s.vel.length() > .85) { s.seenBy = e; if (Math.random() > .22 + Math.min(.68, e.lv * .06)) continue; if (e.guardCd < 0 && (s.home || Math.random() < .5)) ward(e, 1.3); else if (e.dodge < 0 && !e.st.root) { const w = Math.random() < .5 ? 1 : -1; e.kx += -nz * w * 11; e.kz += nx * w * 11; s.home *= .15; e.dodge = 1.4; e.side = w; puff('air', foot(e).add(v3(0, .5, 0)), 5, 1.5); } } }
  const pace = e.K.sp * (e.st.chill ? .6 : 1) * (e.st.slow ? .5 : 1) * (e.st.root ? 0 : 1) * (e.wind > 0 ? .3 : e.guard > 0 ? .4 : 1);
  if (e.wind > 0) {
    e.wind -= dt; const k = 1 - e.wind / e.K.wind; if (Math.random() < dt * 40) puff(e.spell[1], wandOf(e), 1, .5, { size: .1 + .2 * k, spread: .05, v: v3(0, .4, 0) }); if (e.spell[0] === 'zap') { if (e.wind > .32) e.mark = aimAt(e); else if (!e.warned) { e.warned = 1; flash(wandOf(e), '#ffffff', 60, .3); tone(1400, 1900, .2, 'sine', .08); } }
    if (e.wind <= 0) { const [n, s] = e.spell; e.warned = 0; RIVAL_SPELLS[n][2](e, s, wandOf(e), aimAt(e), q); if (n !== 'mend' && Math.random() < Math.min(.75, (e.lv - 5) * .1)) later(() => { if (!e.dead && !helpless(e.st) && game.mode === 'play') { const s2 = pick(e.schools); RIVAL_SPELLS[pick(['bolt', 'trio', 'fan', 'erupt'])][2](e, s2, wandOf(e), aimAt(e), q); } }, 320); e.cd = Math.max(.22, 1.65 / (1 + .09 * (e.lv - 1))) * RIVAL_SPELLS[n][1] * rand(.8, 1.25); e.lunge = .25; }
  } else if (e.guard <= 0 && (e.cd -= dt) < 0) { if (d > 22 && Math.random() < .5) e.cd = .3; else { e.spell = chooseSpell(e); e.wind = e.K.wind = RIVAL_SPELLS[e.spell[0]][0] * Math.max(.45, 1.1 - e.lv * .04); e.m.atkT = 0; if (e.spell[0] === 'mend') banner('', 'Your rival is healing. Stun them!'); } }
  if ((e.turn -= dt) < 0) { e.turn = rand(.9, 2.6); if (Math.random() < .65) e.side *= -1; }
  const back = clamp((d - 8.5) * .4, -1, 1), sx = -nz * e.side * .85 + nx * back, sz = nx * e.side * .85 + nz * back, l = Math.hypot(sx, sz) || 1, u = Math.min(1, l) / l; e.x += sx * u * pace * dt; e.z += sz * u * pace * dt; if (!LAND.on && Math.hypot(e.x, e.z) > 24) { e.x *= .995; e.z *= .995; } if (e.home && Math.hypot(e.x - e.home.x, e.z - e.home.z) > e.home.r) { e.x += (e.home.x - e.x) * dt * .3; e.z += (e.home.z - e.z) * dt * .3; }
  return pace;
}
// Two spells that meet in the air burst against each other.
function clash(s) { if (!s.foe || !s.by?.K.duel) return false; for (const o of shots) if (!o.foe && !o.roll && o.pos.distanceTo(s.pos) < .55 + o.r + s.r) { if (!o.pierce) o.life = 0; flash(s.pos, '#ffffff', 90, .35); shake(.15); tone(700, 1500, .25, 'triangle', .14, .8); sparks(s.pos, 26, 7); puff(s.sch, s.pos, 10, 5); puff(o.sch, s.pos, 10, 5); float('Clash!', s.pos.clone(), '#fff', 22); game.combos++; return true; } return false; }
