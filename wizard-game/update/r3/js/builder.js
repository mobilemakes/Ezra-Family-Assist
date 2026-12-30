// The Builder: ten spells for moving, digging, raising and putting up. The quick one lifts whatever you look at, and the next press throws it.
// What you build is made of the same blocks as the towns, so it stands, breaks and mends like them. It is remembered in roam.made, and trees you plant in roam.grown.
SCHOOL.build = { n: 'Builder', c1: '#1c8a4c', c2: '#a8f0b4', p: { type: 3, grav: -1, life: .9, size: .4, drag: 1.4, b: 2 } };

const MADE_MAX = 60, GROWN_MAX = 150, troop = [], hurled = [], melting = [], sprouts = [];
let haul = null; // a foe {e} or a whole tree {g} in the air before you; loose pieces use `held`, with more waiting in `troop`
const handsFull = () => !!(held || haul || troop.length);
const wild3 = () => LAND.on && !LAND.sky; // where the land itself can be worked

// ---- lifting and throwing
const inFront = d => player.pos.clone().addScaledVector(fwd(), d);
const tooHeavy = e => e.K.boss || e.K.duel || e.K.h * e.size > 3.7;
function sightLine(dir, reach) { // the first thing worth lifting along a line of sight
  const o = player.pos, p = o.clone(), loose = bodies.filter(b => !b.fixed && !b.gone && b.r > .13 && b.r < 2.7 && b.p.distanceTo(o) < reach + 2);
  for (let s = .8; s < reach; s += .3) {
    p.copy(o).addScaledVector(dir, s); const wide = .12 + s * .02;
    for (const e of foes) if (!e.dead && e.born > .3 && !tooHeavy(e) && mid(e).distanceTo(p) < e.K.h * .5 * e.size + wide) return { e };
    for (const b of loose) if (b.p.distanceTo(p) < b.r + wide) return { b };
    const g = propAt(p, wide * .5); if (g) return g.type === 'block' ? { B: g.B, i: g.i } : { g };
    if (p.y < groundH(p.x, p.z)) return { at: p };
  } return {};
}
function digStone(p) { // nothing there to lift: a stone comes up out of the ground
  p = p.clone(); const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (d > 9) p.lerp(player.pos, 1 - 9 / d); p.y = groundH(p.x, p.z); if (p.y < player.pos.y - 30) p.copy(inFront(3)); const s = rand(.44, .6);
  const b = body(pick(CH.stone), { x: p.x, y: p.y + .1, z: p.z, rx: rand(TAU), ry: rand(TAU), s, r: s * .62, c: pick(STONE), chip: 1 }); smoke(p, 2, DUST, .8); chunks(p, 2, .16, 'stone', STONE, null, 3); return b;
}
function lift3(c) {
  if (c.tgt && !tooHeavy(c.tgt)) { haulFoe(c.tgt); return; } const dir = (aimPt ? aimPt.clone().sub(player.pos) : fwd()).normalize(), h = c.tgt ? {} : sightLine(dir, 26);
  if (h.e) { haulFoe(h.e); return; } if (h.b) { grab(h.b); return; }
  if (h.B) { const { B, i } = h; drop1(B, i, null, 0, v3()); const b = B.body.get(i); unsettle(B); if (b && !b.gone) { smoke(b.p, 1, BV[B.K[i]][7][0], .7); grab(b); return; } }
  if (h.g) { const g = h.g; if (g.type === 'tree') { if (airs.length < 16) { uprootTree(g, 3); haul = { g }; g.air.s = .22; lifted('A whole tree! Now throw it'); return; } } else if (g.type === 'rock' && g.parts[0].r < 2.7) { grab(g.parts[0]); return; } else if (g.type !== 'pit' && g.type !== 'rock') { const b = g.parts.filter(q => q.r < 1.3).at(-1); wreck(g, player.pos, 'alter'); if (b && !b.gone) { grab(b); return; } } }
  grab(digStone(h.at || c.pt));
}
function lifted(t) { say('Leviter Surge', 0, t); sayT = 2.6; sfx('alter', .5); game.lifts = (game.lifts || 0) + 1; }
function haulFoe(e) { haul = { e, t: 0 }; if (target === e) setTarget(null); e.wind = 0; puff('build', mid(e), 18, 2.4); lifted('Now throw it with the spell button'); }
function gather(c) { // a ring of stones to throw one by one
  const p = c.pt, l = bodies.filter(b => !b.fixed && !b.gone && b.r > .2 && b.r < .52 && Math.min(Math.hypot(b.p.x - p.x, b.p.z - p.z), Math.hypot(b.p.x - c.feet.x, b.p.z - c.feet.z)) < 13).sort((a, b) => b.r - a.r).slice(0, 8);
  while (l.length < 6) { const a = rand(TAU), r = rand(1.5, 4); l.push(digStone(v3(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r))); } for (const b of l) { unsolid(b); if (b.pile) unpile(b); b.awake = 0; b.v.set(0, 0, 0); puff('build', b.p, 6, 2); }
  grab(l.shift()); troop.push(...l); shake(.15); say('Saxa Colligo', 0, 'Press to throw one, hold to throw them all'); sayT = 3;
}
function throwAny(g) {
  if (haul) { hurlHaul(g); return; } if (!held) held = troop.shift() || null;
  if (g === 'D') { throwHeld(g); for (const b of troop) { b.awake = 1; b.still = 0; } troop.length = 0; return; }
  throwHeld(g); if (g === 'G') { const n = troop.length; for (let i = 1; i <= n; i++) later(() => { held ||= troop.shift() || null; if (held) throwHeld('T'); }, i * 75); } else held = troop.shift() || null;
}
function hurlHaul(g) {
  const h = haul; haul = null; swing = 1; const down = g === 'D', t = target && !target.dead && target !== h.e ? mid(target) : null; say(down ? 'Depono' : 'Iacto', 1); if (!down) { sfx('down', .75); camera.userData.kick = 5; }
  if (h.g) { const A = h.g.air; if (!A) return; const d = (t ? t.sub(A.p) : fwd()).normalize(); if (down) A.v.set(0, -1, 0); else { A.v.copy(d).multiplyScalar(24).y += 4; A.s = 1.5; hurled.push({ g: h.g, t: 3, hit: new Set() }); } return; }
  const e = h.e; delete e.st.float; e.loft = 0; if (down) return; const d = (t ? t.sub(mid(e)) : fwd()).normalize(); e.kx = d.x * 34; e.kz = d.z * 34; e.vy = 4 + clamp(d.y, -.3, .9) * 13; e.st.stun = Math.max(e.st.stun || 0, 1.3); puff('build', mid(e), 16, 4); hurled.push({ e, t: 1.5, hit: new Set([e]) });
}
function carryTree(g, dt) { const A = g.air, q = inFront(4.5 + g.h * .55); q.y = Math.max(groundH(q.x, q.z) + .4, q.y - g.h * .4); A.p.lerp(q, 1 - Math.exp(-dt * 4)); A.v.set(0, 0, 0); if (Math.random() < dt * 24) puff('build', A.p.clone().setY(A.p.y + g.h * .35), 1, .8, { spread: g.h * .2, size: .14 }); }
function stepBuilder(dt, raw) {
  stepTrace(raw);
  for (let i = troop.length - 1; i >= 0; i--) if (troop[i].gone || !bodies.includes(troop[i])) troop.splice(i, 1);
  troop.forEach((b, i) => { const a = time.value * 1.1 + i / troop.length * TAU, q = player.pos.clone().add(v3(Math.cos(a) * 3, -.95 + Math.sin(a * 2) * .12, Math.sin(a) * 3)); b.awake = 0; b.p.lerp(q, 1 - Math.exp(-raw * 5)); b.q.multiply(tmpQ.setFromEuler(be.set(raw * .7, raw * .9, 0))); show3(b); if (Math.random() < raw * 9) puff('build', b.p, 1, .5, { size: .1, spread: b.r }); });
  if (haul?.e) {
    const e = haul.e; if (e.dead || !foes.includes(e)) haul = null;
    else if (slips(e, dt)) { haul = null; e.loft = 0; }
    else { const q = inFront(3.6 + e.K.r), k = 1 - Math.exp(-raw * 6); e.x = lerp(e.x, q.x, k); e.z = lerp(e.z, q.z, k); e.kx = e.kz = 0; e.st.float = Math.max(e.st.float || 0, .3); e.loft = clamp(q.y - baseH(e) - e.K.h * .4, .5, 60); if (Math.random() < raw * 40) puff('build', mid(e), 1, .8, { spread: .6, size: .12 }); }
  } else if (haul?.g && (!haul.g.air || !airs.includes(haul.g))) haul = null;
  for (let i = hurled.length - 1; i >= 0; i--) { // what flies, hits
    const h = hurled[i], e = h.e, p = e ? mid(e) : h.g.air?.p; h.t -= dt; if (h.t <= 0 || !p || e && e.dead) { hurled.splice(i, 1); continue; }
    for (const f of near(p, e ? 1.2 : 2.6)) if (!h.hit.has(f)) { h.hit.add(f); hurt(f, e ? 26 : 42, 'earth', { push: 9, lift: 4, st: ['stun', 1], from: { x: f.x - (e ? e.kx : h.g.air.v.x), z: f.z - (e ? e.kz : h.g.air.v.z) } }); if (e) hurt(e, 14, 'earth'); }
    if (e) { const L = Math.hypot(e.kx, e.kz), q = L > 6 && LAND.on && v3(e.x + e.kx / L * (e.K.r + .5), p.y, e.z + e.kz / L * (e.K.r + .5)); if (q && brickAt(q, .3)) { strike(q, 1.3, 'earth', 34, { clean: 1 }); e.kx *= -.25; e.kz *= -.25; hurt(e, 34, 'earth'); boom(.3); h.t = 0; } else if (h.t < 1.2 && e.y <= 0) { hurt(e, 24, 'earth'); smoke(foot(e), 3, DUST, .9); h.t = 0; } }
  }
  for (let i = melting.length - 1; i >= 0; i--) { const M = melting[i], B = M.B; for (let n = Math.ceil(B.n * dt * 1.2); n-- > 0 && M.l.length;) { const j = M.l.pop(); if (B.st[j] === 1) { const b = B.body.get(j); if (b) { if (b.pile) unpile(b); unsolid(b); swallow(b); } } else { B.st[j] = 2; writeBlock(B, j); } if (n % 3 === 0) P(v3(B.P[j * 3], B.P[j * 3 + 1], B.P[j * 3 + 2]), v3(rand(-1, 1), rand(1, 3), rand(-1, 1)), { type: 3, col: '#a8f0b4', size: .45, life: .9, b: 2 }); } if (!M.l.length) { melting.splice(i, 1); dropMade(B); } }
  for (let i = sprouts.length - 1; i >= 0; i--) { const s = sprouts[i], g = s.g; s.t += dt; const k = Math.min(1, s.t / 1.1), q = g.dead ? 1 : 1 - Math.pow(1 - k, 3) * Math.cos(k * 7); for (const b of g.parts) { b.s.setScalar(s.s * Math.max(.02, q)); if (roam.tick > -9) show3(b); } if (k >= 1 || g.dead) { for (const b of g.parts) { b.s.setScalar(s.s); show3(b); } sprouts.splice(i, 1); } }
}
function letGo() { haul = null; troop.length = hurled.length = sprouts.length = 0; while (melting.length) dropMade(melting.pop().B); }

// ---- the shape of the ground, gently. mode 1: level it at height h. mode 2: a round hill
function mould(x, z, r, h, mode, part = 1) {
  const { N, S, R, h: H, dirt: D } = LAND; LAND.h0 ||= H.slice(); LAND.d0 ||= D.slice(); const i0 = Math.max(1, Math.floor((x - r + R) / S)), i1 = Math.min(N - 2, Math.ceil((x + r + R) / S)), j0 = Math.max(1, Math.floor((z - r + R) / S)), j1 = Math.min(N - 2, Math.ceil((z + r + R) / S));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i * S - R - x, j * S - R - z) / r, k = j * N + i; if (d > 1) continue; H[k] = mode === 1 ? lerp(H[k], h, 1 - smooth(.62, 1, d)) : clamp(H[k] + h * (1 - smooth(.08, 1, d)) * part, LAND.h0[k] - 24, LAND.h0[k] + 36); } return [i0, i1, j0, j1];
}
const noteDig = d => { digs.push(d); if (digs.length > 300) { const i = digs.findIndex(q => q[4] !== 1); digs.splice(i < 0 ? 0 : i, 1); } }, tenth = v => Math.round(v * 10) / 10;
function siteAt(lo, hi, def) { // how far ahead: where you are looking on the ground, within reason
  const f = fwd(), p = player.pos.clone(); let d = def; for (let i = 0; i < 140 && f.y < -.03; i++) { p.addScaledVector(f, .4); if (p.y < groundH(p.x, p.z)) { d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); break; } } return clamp(d, lo, hi);
}
const spotAt = d => { const x = clamp(tenth(player.pos.x - Math.sin(yaw) * d), -690, 690), z = clamp(tenth(player.pos.z - Math.cos(yaw) * d), -690, 690); return v3(x, landH(x, z), z); };
function raiseHill() {
  const p = spotAt(siteAt(5, 24, 11)), r = 9, h = 4.5; noteDig([p.x, p.z, r, h, 2]); boom(.35); rumble(1.8, .6);
  every(8, 90, i => { relight(...mould(p.x, p.z, r, h, 2, 1 / 8)); restand(p.x, p.z, r); shake(.1); const a = rand(TAU), q = v3(p.x + Math.cos(a) * r * .8, 0, p.z + Math.sin(a) * r * .8); q.y = groundH(q.x, q.z); smoke(q, 2, '#e8eef4', 1.6, 1.4); if (i === 7) { settleLand(); saveRoam(); } }); near(p, r * .7).forEach(e => hurt(e, 18, 'earth', { lift: 9, push: 5, from: p, st: ['stun', 1] }));
}
function digHole() {
  const p = spotAt(siteAt(3, 20, 6)), r = 4.6, h = -2.8; reshape(p.x, p.z, r, h, 5); boom(.3); chunks(p.clone().setY(p.y + .4), 6, .5, 'stone', ['#6b5a4c', '#5a4a3e', '#837f78'], null, 6);
  every(5, 90, i => { heave(p.x, p.z, r, h, 1 / 5); shake(.12); smoke(p, 3, '#7a6a5a', 1.5, 1.2); if (i === 4) { settleLand(); saveRoam(); } }); near(p, r).forEach(e => hurt(e, 20, 'earth', { lift: 6, st: ['stun', 1.4] }));
}

// ---- putting things up
const MAKES = {
  wall(c, m) { wallRun(c, -4.5, 4.5, 0, m.on ? 3 : 3.2, { t: .9, l: 1.5 }); for (let i = 0; i < 6; i++) c.add('slab', -3.75 + i * 1.5, m.on ? 3.09 : 4.09, 0, 1.5, .18, 1.06, { c: '#c8bea6' }); },
  tower(c) { c.B.floor = [3, 3]; roundTower(c, 3.2, 9.1, { ch: 1.3, door: 1, stairs: 1, cap: 'crenel' }); },
  house(c, m) { house(c, 7.6, 5.4, { fl: m.fl }); },
  bridge(c, m) { // a gently arched deck with low walls, on piers that go down to whatever is below
    const n = Math.max(4, Math.round(m.L / 1.5)), s = m.L / n, A = Math.min(1.5, m.L * .045), at = t => m.dy * t + A * 4 * t * (1 - t), P = Math.floor(m.L / 8);
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y = (at(t0) + at(t1)) / 2, r = Math.atan2(at(t1) - at(t0), s), l = s / Math.cos(r) + .06; for (const q of [-.8, .8]) c.add('slab', (i + .5) * s, y - .16, q, l, .36, 1.6, { r, c: hue(c, ['#a49c8e', '#9a9284', '#b0a898']) }); for (const q of [-1.45, 1.45]) c.add('wall', (i + .5) * s, y + .3, q, l, .62, .3, { r, c: hue(c, WST) }); }
    for (let i = 1; i <= P; i++) { const t = i / (P + 1), y = at(t) - .34; for (let j = 0; j < 5; j++) c.add('wall', t * m.L, y - 1.25 - j * 2.5, 0, 1.3 + j * .08, 2.54, 2.3, { c: hue(c, WST) }); }
  },
}, FLAT = { wall: -2.2, tower: -1.4, house: 0, bridge: 0 }, PADS = { house: 9, tower: 8 };
const cleanMade = m => m && MAKES[m.k] && /^[\w-]{1,24}$/.test(m.id) && [m.x, m.y, m.z, m.a].every(Number.isFinite) && (m.k !== 'bridge' || m.L > 3 && m.L < 80 && Number.isFinite(m.dy)) ? m : null;
function groundOf(m) { // circles nothing wild may grow in
  if (m.k === 'house') return [[m.x, m.z, 6.2]]; if (m.k === 'tower') return [[m.x, m.z, 5.2]]; const o = [], ca = Math.cos(m.a), sa = Math.sin(m.a), [a, b] = m.k === 'wall' ? [-4.5, 4.5] : [0, m.L]; for (let u = a; u <= b + .1; u += 2.2) o.push([m.x + u * ca, m.z - u * sa, m.k === 'wall' ? 1.5 : 2.6]); return o;
}
function trimSquare(q) { // no trees through the roof
  if (!roam.made?.length) return; for (const m of roam.made) { if (Math.hypot(m.x - q.x, m.z - q.z) > 110) continue; const G = groundOf(m), ok = t => !G.some(g => Math.hypot(g[0] - t.x, g[1] - t.z) < g[2] + (t.big ? t.s : 0)); q.trees = q.trees.filter(ok); q.rocks = q.rocks.filter(ok); q.flora = q.flora.filter(ok); if (q.props) q.props = q.props.filter(g => ok({ x: g.x, z: g.z, s: g.r, big: g.big }) || (g.parts.forEach(vanish), false)); }
}
function raise(m, rise) {
  const B = build('my:' + m.id, m.x, m.z, m.a, c => MAKES[m.k](c, m), { y: m.y, flat: FLAT[m.k], tall: m.k === 'tower' ? 1 : 0 }); B.mine = m; const under = m.on && structs.find(q => q.mine?.id === m.on); if (under) { B.hang = [under]; under.over = B; } lean(B);
  if (B.floor) bareFloor(B); lightUp(null, [B]); lights.dirty = 1; if (roam.broken?.[B.id]) wearDown(B, roam.broken[B.id]); for (const q of squares.values()) trimSquare(q);
  if (rise) { B.st.fill(2); B.mend = Array.from({ length: B.n }, (_, i) => i).sort((a, b) => B.P[a * 3 + 1] - B.P[b * 3 + 1]); mending.push(B); } return B;
}
function raiseAll() { for (let i = structs.length - 1; i >= 0; i--) if (structs[i].mine) structs.splice(i, 1); for (const m of roam.made) raise(m); }
function bareFloor(B) { // no grass or snow indoors
  const [hw, hd] = B.floor, ca = Math.cos(B.a), sa = Math.sin(B.a), N = LAND.N, r = Math.hypot(hw, hd); for (let j = Math.ceil((B.z0 - r + LAND.R) / 2); j <= (B.z0 + r + LAND.R) / 2; j++) for (let i = Math.ceil((B.x0 - r + LAND.R) / 2); i <= (B.x0 + r + LAND.R) / 2; i++) { const dx = i * 2 - LAND.R - B.x0, dz = j * 2 - LAND.R - B.z0; if (Math.abs(dx * ca - dz * sa) > hw || Math.abs(dx * sa + dz * ca) > hd) continue; const k = j * N + i; LAND.map[k * 4 + 2] = Math.max(LAND.map[k * 4 + 2], 190); LAND.dirt[k] = Math.max(LAND.dirt[k], 190); } landU.uLnd.value.needsUpdate = true;
}
function noRoom(t, sub) { say(t, 1, sub); sayT = 2.4; sfx('nope', .6); player.mana = Math.min(player.maxMana, player.mana + game.lastCost); return null; }
const wetAt = p => p.y < WATER_Y + .25;
function unevenAt(p, r) { let lo = p.y, hi = p.y; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, y = landH(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r); lo = Math.min(lo, y); hi = Math.max(hi, y); } return hi - lo > 5 || Math.abs(p.y - (player.pos.y - 1.7 - (player.up || 0))) > 9; }
function busyGround(p, r) { // is something already standing here?
  for (let z = -r; z <= r; z += 1.4) for (let x = -r; x <= r; x += 1.4) if (x * x + z * z <= r * r) { const X = p.x + x, Z = p.z + z, y = landH(X, Z); if (brickAt(v3(X, Math.max(y, p.y) + .7, Z), .6) || brickAt(v3(X, Math.max(y, p.y) + 2.6, Z), .6)) return 1; }
  return props.some(g => g.type === 'pit' && Math.hypot(g.x - p.x, g.z - p.z) < r + 1.5) || TRIALS.some(t => t.isle === undefined && !saga.v.stars.includes(t.id) && Math.hypot(t.x - p.x, t.z - p.z) < r + 6);
}
function putUp(m) {
  m.id = Date.now().toString(36) + (Math.random() * 1296 | 0).toString(36); for (const k of ['x', 'y', 'z', 'L', 'dy']) if (m[k] !== undefined) m[k] = Math.round(m[k] * 100) / 100; m.a = Math.round(m.a * 1e4) / 1e4; const pad3 = PADS[m.k]; if (pad3) { noteDig([tenth(m.x), tenth(m.z), pad3, m.y, 1]); relight(...mould(m.x, m.z, pad3, m.y, 1)); restand(m.x, m.z, pad3); }
  roam.made.push(m); const B = raise(m, 1); stream(1); saveRoam(); game.built = (game.built || 0) + 1; boom(.3); shake(.2); [262, 330, 392, 523].forEach((f, i) => later(() => tone(f, f, .5, 'triangle', .1, .7), i * 130)); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = B.R * .8, q = v3(B.x + Math.cos(a) * r, 0, B.z + Math.sin(a) * r); q.y = groundH(q.x, q.z); smoke(q, 1, '#e8eef4', 1.3, 1.4); } near(v3(m.x, 0, m.z), 4).forEach(e => hurt(e, 12, 'earth', { push: 12, lift: 4, from: { x: m.x, z: m.z } })); return B;
}
const FULL = ['That is a lot of building', 'Unmake something first'];
function planSpot(k, r, lo, hi, def, extra) { // a dry, empty place ahead for it: {m} to put up, or {no} with the reason and {m} where it was tried
  if (roam.made.length >= MADE_MAX) return { no: FULL }; const d0 = siteAt(lo, hi, def); let wet = 0, steep = 0, p0 = null;
  for (let d = d0; d <= d0 + 12; d += 2) { const p = spotAt(d); p0 ||= p; if (wetAt(p)) { wet = 1; continue; } if (unevenAt(p, r)) { steep = 1; continue; } if (!busyGround(p, r)) return { m: { k, x: p.x, y: p.y, z: p.z, a: yaw, ...extra } }; }
  return { m: { k, x: p0.x, y: p0.y, z: p0.z, a: yaw }, no: [wet ? 'Too wet to build here' : steep ? 'Too steep to build here' : 'No room just here', 'Look at an open spot'] };
}
function build3(k, r, lo, hi, def, extra) { const P = planSpot(k, r, lo, hi, def, extra); return P.no ? noRoom(...P.no) : putUp(P.m); }
function planWall() { // aim at one of your walls to make it taller; near the end of one, the new wall joins on, square to it if you are nearly square
  if (roam.made.length >= MADE_MAX) return { no: FULL }; const hit = sightLine(fwd(), 18);
  if (hit.B?.mine?.k === 'wall') { let B = hit.B, n = 1; for (let q = B; q.over?.mine && !q.over.gone3; q = q.over) B = q.over; for (let m = B.mine; m?.on; m = roam.made.find(o => o.id === m.on)) n++; const m = { k: 'wall', x: B.mine.x, z: B.mine.z, a: B.mine.a, y: B.mine.y + (B.mine.on ? 3.18 : 4.18), on: B.mine.id }; return n > 4 ? { m, no: ['That is as tall as it goes', 'Start another beside it'] } : { m }; }
  const p = spotAt(siteAt(4, 16, 6)), m = { k: 'wall', x: p.x, y: p.y, z: p.z, a: yaw }, ends = q => [-4.5, 4.5].map(u => [q.x + u * Math.cos(q.a), q.z - u * Math.sin(q.a)]); if (wetAt(p)) return { m, no: ['Too wet to build here', 'Look at dry ground'] };
  const nearest = () => { let best = null, bd = 5; for (const q of roam.made) if (q.k === 'wall' && !q.on) for (const e of ends(q)) for (const f of ends(m)) { const d = Math.hypot(e[0] - f[0], e[1] - f[1]); if (d < bd) { bd = d; best = [e, f, q]; } } return best; };
  let best = nearest(); if (best) { const rel = angDiff(m.a, best[2].a), sq = Math.round(rel / (Math.PI / 2)) * Math.PI / 2, di = Math.round(rel / (Math.PI / 4)) * Math.PI / 4; m.a = best[2].a + (Math.abs(rel - sq) < .45 ? sq : di); best = nearest() || best; m.x += best[0][0] - best[1][0]; m.z += best[0][1] - best[1][1]; m.join = 1; if (Math.abs(best[2].y - landH(m.x, m.z)) < 1.4) m.y = best[2].y; }
  if (Math.hypot(m.x - player.pos.x, m.z - player.pos.z) < 1.6) return { m, no: ['No room just here', 'Step back a little'] }; return { m };
}
function buildWall() { const P = planWall(); if (P.no) return noRoom(...P.no); delete P.m.join; return putUp(P.m); }
function planBridge() { // from your feet to the far bank, if there is one
  if (roam.made.length >= MADE_MAX) return { no: FULL }; const o = spotAt(1.4), feet = player.up < .3 && !roam.fly ? player.pos.y - 1.7 : o.y, y0 = Math.max(feet, WATER_Y + .5); let low = 0, L = 0, y1 = y0;
  for (let d = 4; d < 62; d += 1) { const h = spotAt(1.4 + d).y; if (h < y0 - 1.6 || h < WATER_Y + .2) low = 1; else if (low) { L = d + 1.5; y1 = Math.max(spotAt(1.4 + L).y, WATER_Y + .4); break; } }
  if (!L) { L = low ? 32 : siteAt(10, 26, 16); y1 = low ? y0 : Math.max(spotAt(1.4 + L).y, WATER_Y + .4); } const dy = clamp(y1 - y0, -L * .45, L * .45) + .06; return { m: { k: 'bridge', x: o.x, y: y0, z: o.z, a: yaw + Math.PI / 2, L, dy } };
}
function buildBridge() { const P = planBridge(); return P.no ? noRoom(...P.no) : putUp(P.m); }
// ---- the outline: while you hold the spell button on something to build, its shape stands where it would go. Green will build; red will not.
const trace = { g: null, k: '', tick: 0, P: null, plans: { L: planWall, R: planBridge, UR: () => planSpot('tower', 4.6, 9, 24, 12), UL: () => planSpot('house', 5.4, 9, 24, 12) } };
function traceShape(k, m) {
  const g = new THREE.Group(), fill = new THREE.MeshBasicMaterial({ color: '#7dffb0', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, fog: false }), line = new THREE.LineBasicMaterial({ color: '#b8ffd6', transparent: true, opacity: .95, fog: false }), put = (geo, x = 0, y = 0, z = 0, rz = 0) => { const a = new THREE.Mesh(geo, fill), b = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), line); for (const o of [a, b]) { o.position.set(x, y, z); o.rotation.z = rz; o.renderOrder = 14; g.add(o); } };
  if (k === 'wall') put(new THREE.BoxGeometry(9, m.on ? 3.2 : 4.2, .95), 0, m.on ? 1.6 : 2.1);
  else if (k === 'tower') { put(new THREE.CylinderGeometry(3.4, 3.4, 10.4, 20), 0, 5.2); }
  else if (k === 'house') { put(new THREE.BoxGeometry(7.6, 3.4, 5.4), 0, 1.7); const s = new THREE.Shape(); s.moveTo(-2.9, 0); s.lineTo(2.9, 0); s.lineTo(0, 2.4); s.closePath(); put(new THREE.ExtrudeGeometry(s, { depth: 8, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-4, 3.4, 0)); }
  else { const L = m.L, r = Math.atan2(m.dy, L); put(new THREE.BoxGeometry(Math.hypot(L, m.dy), .9, 3.2), L / 2, m.dy / 2 + .2, 0, r); }
  g.userData = { fill, line }; return g;
}
function stepTrace(raw) {
  const on = game.roam && game.mode === 'play' && wand.id !== null && wand.t > .22 && !handsFull(), sp = on ? spellAt(wand.g) : null, plan = sp && sp[0] === 'build' && !standIn(sp[1]) && trace.plans[sp[1]];
  if (!plan) { if (trace.g) trace.g.visible = false; trace.tick = 0; return; } if ((trace.tick -= raw) <= 0) { trace.tick = .05; trace.P = plan(); }
  const P = trace.P, m = P?.m; if (!m) { if (trace.g) trace.g.visible = false; return; } const key = m.k + (m.on ? 'o' : '') + (m.k === 'bridge' ? Math.round(m.L) + ':' + Math.round(m.dy * 2) : '');
  if (trace.k !== key) { if (trace.g) { scene.remove(trace.g); trace.g.traverse(o => o.geometry?.dispose()); } trace.g = traceShape(m.k, m); trace.k = key; scene.add(trace.g); }
  const g = trace.g, U = g.userData, bad = !!P.no, pulse = .75 + .25 * Math.sin(performance.now() / 160); g.visible = true; g.position.set(m.x, m.y, m.z); g.rotation.y = m.a; U.fill.color.set(bad ? '#ff6a5a' : m.join ? '#ffe28a' : '#7dffb0'); U.line.color.set(bad ? '#ffb0a0' : m.join ? '#fff3c4' : '#b8ffd6'); U.fill.opacity = .16 * pulse + .06;
}
function growGrove() {
  const d = siteAt(6, 24, 11), c = spotAt(d), id = Date.now().toString(36); let n = 0; for (let i = 0; i < 40 && n < 5; i++) { const a = rand(TAU), r = i ? rand(2.5, 7) : 0, x = tenth(c.x + Math.cos(a) * r), z = tenth(c.z + Math.sin(a) * r); if (landH(x, z) < WATER_Y + .3 || Math.hypot(x - player.pos.x, z - player.pos.z) < 3 || busyGround(v3(x, landH(x, z), z), 1.4) || props.some(g => !g.dead && Math.hypot(g.x - x, g.z - z) < 2.6)) continue;
    const pine = Math.random() < .7, t = { x, z, s: tenth(pine ? rand(1.1, 1.9) : rand(1.1, 1.7)), a: tenth(rand(TAU)), c: pick(LEAFC[pine ? 'pine' : 'oak']), pine, lit: pine && n % 2 === 0, id: `my,${id}${n}` }; n++; roam.grown.push(t); const q = square(Math.floor(x / SQ), Math.floor(z / SQ)); if (!q.trees.includes(t)) q.trees.push(t); if (q.props) { const g = growTree(t); q.props.push(g); props.push(g); sprouts.push({ g, s: t.s, t: -n * .14 }); } smoke(v3(x, landH(x, z), z), 1, '#e8eef4', 1); later(() => puff('build', v3(x, landH(x, z) + 1, z), 14, 2, { spread: 1.2 }), n * 140); }
  if (!n) return noRoom('Nothing will grow just here', 'Look at open ground'); while (roam.grown.length > GROWN_MAX) roam.grown.shift(); stream(1); for (const s of sprouts) for (const b of s.g.parts) { b.s.setScalar(.02); show3(b); } saveRoam(); [523, 659, 784].forEach((f, i) => later(() => tone(f, f, .6, 'sine', .1, .8), i * 140));
}
const dugByYou = d => d[4] === 2 || d.length === 4 && d[2] === 4.6 && d[3] === -2.8; // hills and holes from this palette, not the craters of others
const madeCount = () => roam.made.length + roam.grown.length + digs.filter(dugByYou).length;
function pullTrees(l) { // back into the ground they came from
  if (!l.length) return; const ids = new Set(l.map(t => t.id)), out = g => ids.has(g.id); roam.grown = roam.grown.filter(t => !ids.has(t.id)); for (const id of ids) wild.felled.delete(id); if (haul?.g && out(haul.g)) haul = null;
  for (const g of props) if (out(g)) { puff('build', v3(g.x, g.y + g.h * .4, g.z), 18, 2.4, { spread: g.h * .25 }); g.gone3 = 1; g.solid = null; g.parts.forEach(vanish); } for (const L of [airs, sprouts, hurled]) for (let i = L.length - 1; i >= 0; i--) if (out(L[i].g || L[i])) L.splice(i, 1);
  for (const q of squares.values()) { q.trees = q.trees.filter(t => !ids.has(t.id)); if (q.props) q.props = q.props.filter(g => !out(g)); } stream(1);
}
function fillIn(d) { const [x, z, r] = d; undig(q => q !== d); restand(x, z, r + 2); settleLand(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = v3(x + Math.cos(a) * r * .6, 0, z + Math.sin(a) * r * .6); q.y = groundH(q.x, q.z); smoke(q, 2, '#e8eef4', 1.4, 1.2); } onLand(); }
const onLand = () => { const p = player.pos; p.y = Math.max(p.y, groundH(p.x, p.z) + 1.7); player.up = Math.max(player.up, .1); };
const goneSay = () => { sfx('alter', .7); saveRoam(); };
function clearMade() { // everything you built, planted, raised or dug, all at once. The towns are left alone
  letGo(); const trees = roam.grown; roam.made = []; for (const B of structs.filter(q => q.mine)) { const i = mending.indexOf(B); if (i >= 0) { mending.splice(i, 1); B.mend = null; } if (roam.broken) delete roam.broken[B.id]; dropMade(B); }
  pullTrees(trees); if (digs.some(d => d[4] === 1 || dugByYou(d))) undig(d => d[4] !== 1 && !dugByYou(d)); squares.clear(); stream(1); settleLand(); onLand(); goneSay();
}
function unmake() { // yours goes back into the ground; any other rubble is swept away
  const p = player.pos.clone(), f = fwd(); let B = null, T = null; for (let s = .5; s < 44 && !B; s += .4) { p.copy(player.pos).addScaledVector(f, s); const h = brickAt(p, .25); if (h) { B = h.B.mine ? h.B : null; if (!B) break; } else { const g = propAt(p, .3); if (g?.type === 'tree' && /^my,/.test(g.id)) { T = roam.grown.find(t => t.id === g.id); if (T) break; } } if (p.y < groundH(p.x, p.z)) break; }
  if (T) { pullTrees([T]); goneSay(); return; }
  if (!B) { const q = spotAt(siteAt(3, 24, 6)); B = structs.filter(o => o.mine && !melting.some(m => m.B === o) && Math.hypot(o.x - q.x, o.z - q.z) < Math.min(o.R, 5) + 1.5).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; if (!B) {
    const t = roam.grown.filter(o => Math.hypot(o.x - q.x, o.z - q.z) < 4).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; if (t) { pullTrees([t]); goneSay(); return; }
    const d = digs.filter(o => dugByYou(o) && Math.hypot(o[0] - q.x, o[1] - q.z) < o[2]).at(-1); if (d) { fillIn(d); goneSay(); return; } let n = 0; for (const b of [...bodies]) if (!b.fixed && b !== held && Math.min(Math.hypot(b.p.x - q.x, b.p.z - q.z), Math.hypot(b.p.x - player.pos.x, b.p.z - player.pos.z)) < 11) { n++; puff('build', b.p, 2, 1.5); if (b.pile) unpile(b); unsolid(b); swallow(b); } if (!n) return noRoom('Nothing of yours here', 'Look at something you made'); sfx('up', .5); return; } }
  for (let q = B; q && !melting.some(m => m.B === q); q = q.over?.mine ? q.over : null) takeDown(q); sfx('alter', .7);
}
function takeDown(B) {
  const i = mending.indexOf(B); if (i >= 0) { mending.splice(i, 1); B.mend = null; } melting.push({ B, l: Array.from({ length: B.n }, (_, j) => j).sort((a, b) => B.P[a * 3 + 1] - B.P[b * 3 + 1]) }); roam.made = roam.made.filter(m => m !== B.mine); B.gone3 = 1; if (roam.broken) delete roam.broken[B.id];
}
function dropMade(B) {
  B.st.fill(2); for (const b of B.body.values()) { const j = bodies.indexOf(b); if (j >= 0) bodies.splice(j, 1); if (b.pile) unpile(b); unsolid(b); if (held === b) held = null; } B.body.clear(); for (const l of [structs, struct.live, struct.close]) { const j = l.indexOf(B); if (j >= 0) l.splice(j, 1); } struct.fall = struct.fall.filter(f => f.B !== B); struct.burn = struct.burn.filter(f => f.B !== B); struct.dirty.delete(B); if (B.over && structs.includes(B.over)) unsettle(B.over); for (const H of B.hang || []) if (H.over === B) H.over = null; for (let i = lights.list.length - 1; i >= 0; i--) if (lights.list[i].B === B) lights.list[i].k0 = 1; lights.dirty = 1; if (LAND.on) { for (let i = 0; i < B.n; i++) writeBlock(B, i); saveRoam(); }
  const m = B.mine, d = PADS[m.k] && !roam.made.includes(m) && digs.find(q => q[4] === 1 && q[0] === tenth(m.x) && q[1] === tenth(m.z)); if (d && LAND.on) { undig(q => q !== d); restand(m.x, m.z, d[2] + 2); onLand(); saveRoam(); }
}

// ---- in Swarm, Duel and above the clouds there is no land to work, so each of these becomes a quick spell of the same spirit
const INSTEAD = { U: ['earth', 'G'], D: ['earth', 'DR'], L: ['earth', 'DL'], R: ['earth', 'U'], UR: ['summon', 'D'], UL: ['light', 'DL'], DR: ['summon', 'DR'], DL: ['air', 'U'] };
const standIn = own => !wild3() && INSTEAD[own] ? SPELLS[INSTEAD[own][0]][INSTEAD[own][1]] : null;
const works = (own, f) => c => { const s = standIn(own); s ? s[3]({ ...c, s: INSTEAD[own][0] }) : f(c); };
SPELLS.build = {
  T: ['Lift and Throw', 'Picks up what you look at: a rock, a foe, a whole tree, a stone out of a wall. Press again to throw it, slide down to set it down.', 3, lift3, 'Leviter Surge', 'M8 21l2-5h4l2 5M7 9l5-4 5 4-2 5H9zM3 13v-3M21 13v-3M12 2v1', '#a8f0b4'],
  G: ['Stone Ring', 'Loose stones rise and circle you. Press to throw one, hold to throw them all.', 9, gather, 'Saxa Colligo', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', '#d8e8c0'],
  U: ['Raise Hill', 'The ground swells up into a hill.', 9, works('U', raiseHill), 'Collis Surge', 'M2 20c5 0 5-9 10-9s5 9 10 9M12 7V2M9 5l3-3 3 3', '#c8e88a'],
  D: ['Dig', 'Scoops a hole. Dig low enough and it fills with water.', 7, works('D', digHole), 'Terram Fodio', 'M2 9h5c1 7 9 7 10 0h5M12 2v8M9 7l3 3 3-3', '#d0a878'],
  L: ['Wall', 'A stone wall ahead of you. Aim at your own wall to make it taller.', 7, works('L', buildWall), 'Murum Pono', 'M3 6h18v13H3zM3 10.300h18M3 14.700h18M9 6v4.300M15 10.300v4.400M9 14.700V19', '#e0d4b8'],
  R: ['Bridge', 'A stone bridge from your feet to the far bank.', 10, works('R', buildBridge), 'Pontem Iungo', 'M2 10c6-5 14-5 20 0M2 14h20M6 14v6M18 14v6M12 6.300V14M7 8v6M17 8v6', '#b8d8f0'],
  UR: ['Tower', 'A round tower with stairs to the top.', 14, works('UR', () => build3('tower', 4.6, 9, 24, 12)), 'Turrim Erigo', 'M7 21V8H5V3h3v2h2.500V3h3v2H16V3h3v5h-2v13zM10.500 21v-4h3v4', '#f0d8a0'],
  UL: ['Cottage', 'A timber cottage with lamps in the windows.', 14, works('UL', () => build3('house', 5.4, 9, 24, 12, { fl: 1 + (roam.made.filter(m => m.k === 'house').length & 1) })), 'Domum Facio', 'M3 12l9-8 9 8M5.500 10v10h13V10M10 20v-6h4v6', '#ffcf8a'],
  DR: ['Grow Trees', 'Five trees spring up, some with Christmas lights.', 7, works('DR', growGrove), 'Silva Cresce', 'M12 3l5 6h-3l4 5h-4.500v6h-3v-6H6l4-5H7z', '#8ae0a0'],
  DL: ['Unmake', 'Takes back what you look at: a building, tree, hill or hole you made. Pause has a button to clear them all.', 2, works('DL', unmake), 'Opus Solvo', 'M4 8h9v9H4zM16 5h2M20 9h1M17 11h3M16 16h2M20 15h1M15 20h1', '#ffb0a0'],
};
