// Legendary: ten spells that change the place itself. They live outside the ten schools and fill the first palette.
// Each entry is [name, what it does, mana, cast, incantation, icon path, colour].
SCHOOL.god = { n: 'Legendary', c1: '#c81e2e', c2: '#ffd873', p: { type: 3, grav: -1, life: .9, size: .45, drag: 1.4, b: 2 } };
castSound.god = () => { tone(65, 40, 1.4, 'sawtooth', .22, .9); tone(262, 523, .9, 'triangle', .16, .9); hiss(200, 1600, .9, .35); sfx('god', .9); };
const isGod = k => k === 'god', fields = [], airs = [], digs = [], sea = { on: 0, t: 0, to: WATER_Y }, quake = { t: 0, max: 1 };
const divine = t => { if (game.duel || !game.roam && !game.learn) { if (t > 1.2 && time.value < (player.shy || 0)) return; if (t > 1.2) player.shy = time.value + 9; t = Math.min(t, 1.5); } // in a contest you are only safe for a breath
  if (!(player.fx.divine?.t > t)) player.fx.divine = { t, max: t }; };
const calmOver = () => game.mode === 'menu';

// ---- the shape of the land: craters and mountains, on the same height map everything else stands on
function relight(i0, i1, j0, j1) { // heights and slopes, back to the graphics card
  const { N, S, h: H, dirt: D, map: L } = LAND, hf = landU.uHgt.value.image.data; i0 = Math.max(0, i0 - 1); j0 = Math.max(0, j0 - 1); i1 = Math.min(N - 1, i1 + 1); j1 = Math.min(N - 1, j1 + 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * N + i, nx = (H[k - (i > 0)] - H[k + (i < N - 1)]) / (2 * S), nz = (H[k - (j > 0 ? N : 0)] - H[k + (j < N - 1 ? N : 0)]) / (2 * S), q = 1 / Math.sqrt(1 + nx * nx + nz * nz); hf[k] = THREE.DataUtils.toHalfFloat(H[k]); L[k * 4] = (nx * q * .5 + .5) * 255; L[k * 4 + 1] = (nz * q * .5 + .5) * 255; L[k * 4 + 2] = D[k]; }
  landU.uHgt.value.needsUpdate = landU.uLnd.value.needsUpdate = true; mapBase = null;
}
function carve(x, z, r, h, part = 1) { // h below zero digs a bowl with a raised lip, above zero lifts a mountain with a hollow top
  const { N, S, R, h: H, dirt: D } = LAND; LAND.h0 ||= H.slice(); LAND.d0 ||= D.slice(); const o = r * 1.75, i0 = Math.max(1, Math.floor((x - o + R) / S)), i1 = Math.min(N - 2, Math.ceil((x + o + R) / S)), j0 = Math.max(1, Math.floor((z - o + R) / S)), j1 = Math.min(N - 2, Math.ceil((z + o + R) / S));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const X = i * S - R, Z = j * S - R, d = Math.hypot(X - x, Z - z) / r * (1 + (tn(X * .16 + 9, Z * .16) - .5) * .22), k = j * N + i; if (d > 1.7) continue;
    const f = h < 0 ? h * (1 - smooth(.12, 1, d)) - h * .2 * Math.exp(-Math.pow((d - 1.13) / .2, 2)) : Math.min(h * Math.pow(Math.max(0, 1 - d / 1.6), 1.35), h * .74) - h * .24 * (1 - smooth(.05, .27, d));
    H[k] = clamp(H[k] + f * part, LAND.h0[k] - 24, LAND.h0[k] + 36); D[k] = Math.max(D[k], 255 * (1 - smooth(.95, 1.5, d)));
  }
  return [i0, i1, j0, j1];
}
function heave(x, z, r, h, part) { if (LAND.sky) return; relight(...carve(x, z, r, h, part)); restand(x, z, r * 1.75); }
function restand(x, z, r) { // trees and rocks keep their feet on the ground
  for (const g of props) if (!g.dead && Math.hypot(g.x - x, g.z - z) < r + 2) { const y = landH(g.x, g.z), d = y - g.y; if (Math.abs(d) < .01) continue; g.y = y; for (const b of g.parts) { b.p.y += d; b.home.p.y += d; show3(b); } }
  for (const b of bodies) if (!b.fixed && !b.awake && Math.hypot(b.p.x - x, b.p.z - z) < r) wake(b, 0, .5, 0);
}
const steady = f => { const h = LAND.h; if (LAND.h0) LAND.h = LAND.h0; try { return f(); } finally { LAND.h = h; } }; // buildings are always laid out on the land as it first was
function rebase(B) { if (B.base && LAND.h0) for (let i = 0; i < B.n; i++) if (B.base[i] && B.P[i * 3 + 1] - B.L[i * 6 + 4] - landH(B.P[i * 3], B.P[i * 3 + 2]) > .9) B.base[i] = 0; }
const vanish = b => { b.gone = 1; b.awake = 0; if (held === b) held = null; unsolid(b); show3(b); };
// Clear a circle right down to the earth: what stands there is thrown out or gone.
function uprootAll(x, z, r, pow) {
  let n = 0; const room = awakeCap * .75; for (const B of struct.close) {
    if (Math.hypot(B.x - x, B.z - z) > B.R + r) continue; let any = 0;
    for (let i = 0; i < B.n; i++) { if (B.st[i]) continue; const dx = B.P[i * 3] - x, dz = B.P[i * 3 + 2] - z, d = Math.hypot(dx, dz); if (d > r) continue; any = 1; if (d > r * .25 && n < room && Math.random() < .5) { n++; const v = pow * rand(.5, 1) * (1.3 - d / r); drop1(B, i, null, 0, v3(dx / d * v, v * rand(.7, 1.3), dz / d * v)); } else { B.st[i] = 2; writeBlock(B, i); if (Math.random() < .06) smoke(v3(B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]), 1, DUST, 1.8, 3); } }
    if (any) { B.fresh = 0; unsettle(B); }
  }
  for (const g of [...props]) { const d = Math.hypot(g.x - x, g.z - z); if (g.dead || g.flat || d > r * 1.35) continue; if (d < r * .85 && g.type === 'tree') { g.dead = 1; dropSolid(g.solid); g.parts.forEach(vanish); chunks(v3(g.x, g.y + 2, g.z), 3, .5, 'wood', ['#6b5238', '#4d3a28'], { x, z }, pow); } else if (d < r || Math.random() < .5) wreck(g, { x, z, y: g.y }, 'fire'); }
  for (const b of bodies) if (!b.fixed && b !== held) { const dx = b.p.x - x, dz = b.p.z - z, d = Math.hypot(dx, dz) || 1; if (d < r * 1.6) wake(b, dx / d * pow * .7, pow * rand(.3, .8), dz / d * pow * .7); } else if (b.chip && Math.hypot(b.p.x - x, b.p.z - z) < r) vanish(b);
}
const dropSolid = s => { const i = solids.indexOf(s); if (i >= 0) solids.splice(i, 1); };
function reshape(x, z, r, h, pow) { // a true crater or mountain, remembered with the rest of the land
  if (LAND.sky) return;
  noteDig([Math.round(x * 10) / 10, Math.round(z * 10) / 10, r, h]); uprootAll(x, z, r, pow);
  const W = LAND.R * 2; for (let j = -r | 0; j <= r; j++) for (let i = -r | 0; i <= r; i++) if (i * i + j * j < r * r) { const u = x + LAND.R + i | 0, v = z + LAND.R + j | 0; if (u > 0 && v > 0 && u < W && v < W) LAND.heap[v * W + u] = 0; }
  for (const q of squares.values()) if (Math.abs(q.x - x) < SQ + r && Math.abs(q.z - z) < SQ + r) { q.trees = q.trees.filter(t => Math.hypot(t.x - x, t.z - z) > r); q.flora = q.flora.filter(t => Math.hypot(t.x - x, t.z - z) > r * 1.3); q.rocks = q.rocks.filter(t => Math.hypot(t.x - x, t.z - z) > r); }
}
const settleLand = () => { for (const B of struct.close) { rebase(B); if (!B.fresh) unsettle(B); } stream(1); };
function redig(list) { digs.length = 0; for (const d of list || []) if (Array.isArray(d) && (d.length === 4 || d.length === 5) && d.every(Number.isFinite)) { digs.push(d); d.length === 5 ? mould(...d) : carve(...d); } if (digs.length) relight(0, LAND.N - 1, 0, LAND.N - 1); }
function undig(keep) { if (!LAND.h0) return; const l = digs.filter(keep); LAND.h.set(LAND.h0); LAND.dirt.set(LAND.d0); redig(l); for (const B of structs) if (B.mine && B.floor) bareFloor(B); relight(0, LAND.N - 1, 0, LAND.N - 1); }

// ---- forces in the air. A field acts on everything loose inside it: {kind: 'loft' | 'hole' | 'spin', x, z, y, r, h, t}
const inField = (f, p) => Math.hypot(f.x - p.x, f.z - p.z) < f.r;
function bodyForce(b, dt) { // 0: fall as usual. 1: this moved it. 2: it is gone
  for (const f of fields) if (inField(f, b.p)) {
    if (f.kind === 'loft') { const y = groundH(f.x, f.z) + f.h * (b.lv ||= rand(.35, 1.15)); b.v.y += ((y + Math.sin(time.value + b.lv * 30) * .4 - b.p.y) * 2 - b.v.y * 2.2) * dt; b.v.x *= 1 - dt; b.v.z *= 1 - dt; b.still = 0; if (b.w.length() < .6) b.w.set(rand(-.6, .6), rand(-.6, .6), rand(-.6, .6)); return 1; }
    if (f.kind === 'spin') { const dx = f.x - b.p.x, dz = f.z - b.p.z, L = Math.hypot(dx, dz) || 1, up = b.p.y - groundH(f.x, f.z), w = 10 + up * .3; b.v.x += ((dx / L * 2.6 * (L - 2.5 - up * .16) - dz / L * w) - b.v.x) * dt * 2.4; b.v.z += ((dz / L * 2.6 * (L - 2.5 - up * .16) + dx / L * w) - b.v.z) * dt * 2.4; b.v.y += ((up < f.h * (b.lv ||= rand(.35, 1.15)) ? 7 : -1) - b.v.y) * dt * 2; b.still = 0; return 1; }
    const dx = f.x - b.p.x, dy = f.y - b.p.y, dz = f.z - b.p.z, L = Math.hypot(dx, dy, dz) || 1; if (L < 2) { swallow(b); return 2; } const a = (9 + 90 / L) * dt; b.v.x += (dx / L * a + dz / L * a * .7); b.v.y += dy / L * a; b.v.z += (dz / L * a - dx / L * a * .7); b.v.multiplyScalar(1 - .6 * dt); b.still = 0; return 1;
  }
  if (sea.on && b.p.y < seaY) { if (b.wood) b.v.y += ((seaY - .05 - b.p.y) * 9 - b.v.y * 3) * dt; else b.v.y += (-5 - b.v.y * 1.6) * dt; b.v.x *= 1 - dt; b.v.z *= 1 - dt; if (b.wood) b.still = 0; return 1; }
  return 0;
}
function swallow(b) { if (b.box) { b.B.st[b.j] = 2; b.B.body.delete(b.j); writeBlock(b.B, b.j); const i = bodies.indexOf(b); if (i >= 0) bodies.splice(i, 1); } else vanish(b); }
function loosen3(x, z, r, n, vel) { // pull blocks out of standing buildings, no more than the device can carry
  n = Math.min(n, awakeCap - awakeN - 8); const near3 = struct.close.filter(B => Math.hypot(B.x - x, B.z - z) < B.R + r); if (!near3.length) return; const hit = new Set();
  for (let g = 0; g < n * 9 && n > 0; g++) { const B = pick(near3), i = Math.random() * B.n | 0; if (B.st[i] || Math.hypot(B.P[i * 3] - x, B.P[i * 3 + 2] - z) > r) continue; n--; drop1(B, i, null, 0, vel(B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2])); hit.add(B); } for (const B of hit) unsettle(B);
}
function uprootTree(g, vy = 5) { if (g.dead || g.type !== 'tree') return; g.dead = 1; dropSolid(g.solid); const a = rand(TAU); g.air = { p: v3(g.x, g.y, g.z), v: v3(rand(-.6, .6), vy, rand(-.6, .6)), w: v3(), ax: v3(Math.cos(a), 0, Math.sin(a)), a: 0, s: rand(.25, .7), r: 1, lv: rand(.2, .8), x0: g.x, z0: g.z, y0: g.y }; airs.push(g); chunks(v3(g.x, g.y + .3, g.z), 3, .3, 'stone', ['#6b5238', '#5a4430'], null, 4); smoke(v3(g.x, g.y, g.z), 2, '#7a6248', 1.4); stamp(g.x, g.z, 1.6, (d, i, k) => { d[i + 3] = Math.min(165, d[i + 3] + k * 60); }); }
function stepAirs(dt) {
  for (let n = airs.length - 1; n >= 0; n--) {
    const g = airs[n], A = g.air; let was = 0; for (const f of fields) if (f.kind === 'hole' && Math.hypot(f.x - A.p.x, f.y - A.p.y - 2, f.z - A.p.z) < 3) was = 1; if (was) { g.parts.forEach(vanish); airs.splice(n, 1); continue; }
    if (haul?.g === g) carryTree(g, dt); else if (!bodyForce(A, dt)) A.v.y -= 17 * dt; A.p.addScaledVector(A.v, dt); A.a += A.s * dt * (A.v.y < -3 ? 1.6 : 1); const y = groundH(A.p.x, A.p.z);
    tmpQ.setFromAxisAngle(A.ax, A.a); const piv = v3(0, g.h * .35, 0), off = piv.clone().sub(piv.clone().applyQuaternion(tmpQ)); for (const b of g.parts) { b.q.copy(b.home.q).premultiply(tmpQ); b.p.set(A.p.x, A.p.y + b.home.p.y - A.y0, A.p.z).add(off); show3(b); } if (Math.random() < dt * 6) leaf({ ...g, x: A.p.x, y: A.p.y, z: A.p.z });
    if (A.p.y < y && A.v.y < 0) { airs.splice(n, 1); g.x = A.p.x; g.z = A.p.z; g.y = y; for (const b of g.parts) { b.home1 ||= { p: b.home.p.clone(), q: b.home.q.clone() }; b.home.p.set(g.x, y, g.z); } const t = clamp(((A.a + Math.PI) % TAU + TAU) % TAU - Math.PI, -1.2, 1.2), s = t < 0 ? -1 : 1, ax = A.ax.clone().multiplyScalar(s); g.fall = { t: Math.abs(t) + .1, v: 1, ax, dx: -ax.z, dz: ax.x }; boom(.35); shake(.2); smoke(v3(g.x, y, g.z), 3, DUST, 1.4, 1.5); for (const e of near(g, 2.5)) hurt(e, 40, 'earth', { st: ['stun', 1.5] }); }
  }
}
function rootsBack() { airs.length = 0; for (const g of props) if (g.air) { g.x = g.air.x0; g.z = g.air.z0; g.y = g.air.y0; g.air = null; for (const b of g.parts) if (b.home1) { b.home = b.home1; b.home1 = null; } } }
function folkAir(f) { let y = 0; for (const l of fields) if (l.kind !== 'hole' && inField(l, f)) y = Math.max(y, l.h * (f.lv ||= rand(.3, .7)) + Math.sin(time.value * 1.6 + f.lv * 20) * .3); if (sea.on) y = Math.max(y, seaY - groundH(f.x, f.z) - 1.15); return y; }

// In Swarm and Duel nobody can be held up in the air for ever: a foe tears loose, sooner the higher you climb, and then stands firm a while.
function slips(e, dt) {
  if (game.roam || game.learn) return false; if ((e.firm || 0) > time.value) return true;
  if ((e.aloft = (e.aloft || 0) + dt) > (e.K.duel ? 1.6 : 4) / (1 + .1 * game.wave)) { e.aloft = 0; e.firm = time.value + 5 + Math.min(6, game.wave * .4); delete e.st.float; if (e.K.duel) float('Broke free', mid(e).add(v3(0, .7, 0)), '#fff', 18); return true; } return false;
}
// ---- every frame
function stepGod(dt, raw) {
  for (let i = fields.length - 1; i >= 0; i--) {
    const f = fields[i]; f.t -= dt; f.k = (f.k || 0) - dt; if (f.follow) { f.x = f.follow.x; f.z = f.follow.z; } const go = f.k < 0; if (go) f.k = .25; f.step?.(dt, go);
    if (go) for (const b of bodies) if (!b.fixed && !b.awake && b !== held && !b.gone && inField(f, b.p)) wake(b, 0, 1, 0);
    for (const e of foes) if (!e.dead && inField(f, e)) {
      if (slips(e, dt)) { if (go && f.dmg) hurt(e, f.dmg, f.sch, { dot: 1 }); continue; } e.st.float = Math.max(e.st.float || 0, .3); e.loft = f.kind === 'hole' ? Math.max(1, f.y - baseH(e) - 1) : f.h * (e.lv3 ||= rand(.45, 1)); const dx = f.x - e.x, dz = f.z - e.z, L = Math.hypot(dx, dz) || 1, sp = f.kind === 'hole' ? 3 + 26 / (L + 2) : f.kind === 'spin' ? 5 : 0; if (L > .7 && sp) { e.x += (dx / L * sp + dz / L * sp * .8) * dt; e.z += (dz / L * sp - dx / L * sp * .8) * dt; } if (go && f.dmg) hurt(e, f.kind === 'hole' && L < 2.5 ? f.dmg * 3 : f.dmg, f.sch, { dot: 1 });
    }
    if (f.t <= 0) { fields.splice(i, 1); f.end?.(); }
  }
  stepAirs(dt); for (const e of foes) if (!e.st.float) e.loft = 0;
  // the flood rises, stands, and drains away
  if (sea.on) {
    sea.t += dt; const k = smooth(0, 5, sea.t) * (1 - smooth(21, 28, sea.t)); seaY = lerp(WATER_Y, sea.to, k); lake.position.y = seaY; const P = player.pos;
    if (Math.random() < dt * 14 && k > .3) { const a = rand(TAU), r = rand(4, 24), q = v3(P.x + Math.cos(a) * r, seaY, P.z + Math.sin(a) * r); if (groundH(q.x, q.z) < seaY) spr('splash', q, { size: rand(.5, 1.5), life: .7, a: .8 }); }
    if ((sea.k = (sea.k || 0) - dt) < 0) {
      sea.k = .35; for (const f of struct.burn) if (f.B.P[f.i * 3 + 1] < seaY + .5) f.out = 1; for (const g of props) if (g.y < seaY && (g.fire || g.lit)) { g.fire = 0; g.lit = 0; smoke(v3(g.x, seaY, g.z), 4, '#dfe9ee', 1.4); }
      for (const e of foes) if (!e.dead && !e.K.fly && baseH(e) < seaY - .8) { e.st.wet = 4; hurt(e, 9, 'water', { dot: 1 }); }
      if (sea.t < 9 && LAND.on) { const a = rand(TAU), r = rand(6, 30), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; hitBlocks(v3(x, groundH(x, z) + rand(.5, 3), z), 2.6, 'water', 26); for (const b of bodies) if (b.wood && !b.fixed && !b.awake && b.p.y < seaY) wake(b, sea.x * 2, 1, sea.z * 2); }
    }
    for (const e of foes) if (!e.dead && !e.K.fly) { const d = seaY - baseH(e); if (d > .8 && !slips(e, dt)) { e.st.float = Math.max(e.st.float || 0, .3); e.loft = Math.max(e.loft || 0, d - .5); e.x += sea.x * dt * 1.4; e.z += sea.z * dt * 1.4; } }
    for (const b of bodies) if (b.awake && b.wood && b.p.y < seaY + .3) { b.v.x += sea.x * dt * 1.2; b.v.z += sea.z * dt * 1.2; }
    if (sea.t > 28) { sea.on = 0; seaY = WATER_Y; lake.position.y = seaY; stamp(P.x, P.z, 40, (d, i, a) => up8(d, i + 2, Math.min(1, a * 2) * 215)); }
  }
  // the ground rolls while an earthquake lasts
  const Q = markU.uQuake.value; if (quake.t > 0) { quake.t -= dt; Q.z = .42 * smooth(0, .8, quake.t) * smooth(quake.max, quake.max - .6, quake.t); Q.w += dt; if (Q.z > .05) shake(raw * 2.6); quake.step?.(dt); } else Q.z = 0;
}
function calmGod() { fields.length = 0; airs.length = 0; for (const g of props) if (g.air) g.parts.forEach(vanish); sea.on = 0; seaY = WATER_Y; lake.position.y = WATER_Y; quake.t = 0; markU.uQuake.value.z = 0; }

// ---- helpers for the big shows
const skyAim = (c, d) => { if (c.tgt) return foot(c.tgt); const a = c.dir, p = v3(c.feet.x + c.flat.x * d, 0, c.feet.z + c.flat.z * d); if (a.y < -.02) { const q = c.o.clone(); for (let i = 0; i < 90 && q.y > groundH(q.x, q.z); i++) q.addScaledVector(a, .7); if (Math.hypot(q.x - c.feet.x, q.z - c.feet.z) > 12) p.copy(q); } if (!LAND.on) { const R = Math.hypot(p.x, p.z), m = 30; if (R > m) { p.x *= m / R; p.z *= m / R; } } else { p.x = clamp(p.x, -690, 690); p.z = clamp(p.z, -690, 690); } p.y = groundH(p.x, p.z); return p; };
const every = (n, ms, f) => { for (let i = 0; i < n; i++) later(() => { if (!calmOver()) f(i); }, i * ms); };
function worldbreaker(c) {
  const p = skyAim(c, 34), from = p.clone().add(v3(-c.flat.x * 26 + c.flat.z * 34, 92, -c.flat.z * 26 - c.flat.x * 34)), m = new THREE.Group(), rock = solid('stone', 4.4); m.add(rock); const halo2 = fxMesh('orb', fxGeo.orb, '#ff4a10', '#ffe08a'); halo2.scale.setScalar(6.4); m.add(halo2); divine(6); rune(p, 13, 'fire', 2.2); hiss(80, 900, 2, .7); tone(40, 90, 2, 'sawtooth', .25, .9);
  fx(m, 1.9, (k, dt) => { const e = Math.pow(k, 1.6); m.position.lerpVectors(from, p, e); rock.rotation.set(k * 5, k * 7, 0); U(halo2, k, .9); if (!dt) return; for (let i = 0; i < 3; i++) spr('burst', at(m.position, 2.5), { size: rand(3.5, 6), grow: 1.5, life: rand(.5, .9), rot: rand(TAU), v: from.clone().sub(p).normalize().multiplyScalar(16) }); if (Math.random() < .6) smoke(m.position, 1, '#3a302c', 5, 3); flash(m.position, '#ff7a2a', 90, .2); shake(.05 + k * .12); }, () => {
    if (calmOver()) return; const r = LAND.on ? 14 : 9; p.y = groundH(p.x, p.z); game.wash('#fff0d0'); boom(1); later(() => boom(.9), 220); shake(1); divine(4); const top = p.clone().add(v3(0, 1, 0));
    for (const e of near(p, r * 2.2)) hurt(e, 320 * (1 - .6 * Math.hypot(e.x - p.x, e.z - p.z) / (r * 2.2)), 'fire', { push: 24, lift: 13, st: ['burn', 6], from: p }); if (LAND.on) reshape(p.x, p.z, r, -8.5, 17); strike(p.clone(), r * 1.5, 'fire', 90, { push: 20, lift: 14, clean: 1 }); if (LAND.on) { heave(p.x, p.z, r, -8.5, 1); settleLand(); } else for (let i = 0; i < 3; i++) crater(p.x, p.z, r, 1.4);
    mark('fire', p.x, p.z, r * 1.1); embers.push({ x: p.x, z: p.z, r: r * .8, t: 22 }); shock(top, r * 2.6, 'light', 1.1); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, d = v3(Math.cos(a), .25, Math.sin(a)); spr('burst', top.clone().addScaledVector(d, r * .3), { v: d.clone().multiplyScalar(r * rand(1.1, 1.8)), size: rand(4, 7), grow: 1.8, life: rand(.8, 1.5), rot: rand(TAU), drag: 2 }); smoke(top.clone().addScaledVector(d, r * .7), 1, '#5a4a40', 6, 5); } chunks(top, 16, 1.3, 'stone', ['#4a3a34', '#6b5a4c', '#3a302c'], null, 19);
    for (let i = 0; i < 9; i++) later(() => smoke(v3(p.x, groundH(p.x, p.z) + 2 + i * 2.6, p.z), 3, i < 4 ? '#7a4a30' : '#4a403c', 6, 2.6), i * 150); every(24, 190, () => { const a = rand(TAU), q = v3(p.x + Math.cos(a) * r * rand(.7), 0, p.z + Math.sin(a) * r * rand(.7)); q.y = groundH(q.x, q.z); puff('fire', q, 9, 2, { size: 1.5, v: v3(0, 3, 0) }); });
  });
}
function rapture(c) {
  const p = c.feet.clone(), r = 30, h = 10; divine(9); rune(p, 15, 'alter', 3); shock(p.clone().setY(p.y + .3), r, 'alter', 1.2); tone(110, 440, 2.4, 'sine', .25, .9); tone(165, 660, 2.6, 'triangle', .14, .9); const T = 7.5;
  fields.push({ kind: 'loft', x: p.x, z: p.z, r, h, t: T, end() { boom(.9); shake(.8); hiss(900, 60, .8, .6, 1, 'lowpass'); for (const e of foes) if (!e.dead && inField(this, e)) { delete e.st.float; e.vy = -17; hurt(e, 45, 'alter', { dot: 1 }); } for (const b of bodies) if (b.awake && inField(this, b.p)) b.v.y -= 12; for (const g of airs) if (inField(this, g.air.p)) g.air.v.y -= 9; } });
  for (const g of [...props]) { const d = Math.hypot(g.x - p.x, g.z - p.z); if (d > r || g.dead) continue; if (g.type === 'tree' && airs.length < 16 && Math.random() < .55) later(() => uprootTree(g), d * 45); else if (g.type === 'rock') { g.dead = 1; dropSolid(g.solid); for (const b of g.parts) { b.fixed = 0; wake(b, 0, 3, 0); } } else if ((g.type === 'pillar' || g.type === 'statue') && Math.random() < .6) wreck(g, p, 'alter'); }
  every(4, 420, i => loosen3(p.x, p.z, r, awakeCap * .2 | 0, () => v3(0, rand(2, 6), 0))); every(34, 200, () => { const a = rand(TAU), e = rand(3, r); P(v3(p.x + Math.cos(a) * e, groundH(p.x + Math.cos(a) * e, p.z + Math.sin(a) * e) + .2, p.z + Math.sin(a) * e), v3(0, rand(2, 5), 0), { type: 3, col: pick(['#ff9adf', '#9af0ff', '#ffe9a8']), size: .5, life: 2.4, b: 2, turb: .4 }); });
}
function cataclysm(c) {
  const p = c.feet.clone(), T = 6.5; divine(8); quake.t = quake.max = T; markU.uQuake.value.set(p.x, p.z, 0, 0); boom(1); tone(46, 28, T, 'sawtooth', .32, .8); hiss(90, 50, T, .8, 1, 'lowpass'); let k = 0;
  // cracks run out from where you stand, glowing at the bottom
  const main = Math.atan2(c.flat.x, c.flat.z); for (let n = 0; n < 6; n++) { let a = main + n / 6 * TAU + (n ? rand(-.3, .3) : 0), x = p.x + Math.sin(a) * 4, z = p.z + Math.cos(a) * 4; for (let i = 0; i < 24; i++) { a += rand(-.32, .32); x += Math.sin(a) * 1.35; z += Math.cos(a) * 1.35; const X = x, Z = z; later(() => { if (calmOver()) return; stamp(X, Z, 1.25, (d, j, s, u, w) => { const e = LAND.on ? 1 : smooth(8.6, 10.2, Math.hypot(u, w)); d[j + 3] = Math.min(165, d[j + 3] + s * s * 150 * e); if (s > .55) up8(d, j, 255 * e); }); embers.push({ x: X, z: Z, r: 1.1, t: 16 }); if (i % 3 === 0) { const q = v3(X, groundH(X, Z) + .3, Z); smoke(q, 1, DUST, 1.4, 2); chunks(q, 1, .35, 'stone', STONE, null, 6); puff('fire', q, 3, 2.4, { size: .5 }); } }, 250 + n * 60 + i * 60); } }
  quake.step = dt => { if ((k -= dt) > 0) return; k = .3; boom(.3); const P = player.pos;
    for (const B of struct.close) { const d = Math.hypot(B.x - p.x, B.z - p.z) - B.R; if (d > 48) continue; let hit = 0; for (let n = Math.ceil(B.n * .035); n--;) { const i = Math.random() * B.n | 0; if (B.st[i] || B.P[i * 3 + 1] - B.y > 4.5 && Math.random() < .5) continue; B.hp[i] -= 34; if (B.hp[i] <= 0) { hit = 1; bust(B, i, { x: B.P[i * 3] + rand(-1, 1), z: B.P[i * 3 + 2] + rand(-1, 1) }, 3, 12); } } if (hit) unsettle(B); }
    for (const g of props) if (!g.dead && !g.flat && Math.random() < (g.type === 'rock' ? .03 : .07) && Math.hypot(g.x - p.x, g.z - p.z) < 42) wreck(g, { x: g.x + rand(-1, 1), z: g.z + rand(-1, 1), y: g.y }, 'earth');
    for (const b of bodies) if (!b.fixed && b !== held && Math.random() < .3 && Math.hypot(b.p.x - P.x, b.p.z - P.z) < 34) wake(b, rand(-2, 2), rand(1.5, 4), rand(-2, 2));
    everyone(e => { if (!e.K.fly && Math.hypot(e.x - p.x, e.z - p.z) < 45) hurt(e, 17, 'earth', { st: ['stun', .7], lift: Math.random() < .4 ? 6 : 0 }); }); };
}
function greatFlood(c) {
  const g = groundH(c.feet.x, c.feet.z); sea.to = LAND.on ? Math.max(g + 2.8, sea.on ? sea.to : -99) : 1.9; sea.t = sea.on ? Math.min(sea.t, 5) : 0; sea.on = 1; sea.x = c.flat.x; sea.z = c.flat.z; divine(6); for (const a of [0, .55, -.55]) { const f = c.flat.clone().applyAxisAngle(UP, a); tide({ ...c, flat: f, feet: c.feet.clone().addScaledVector(f, -8) }); } hiss(200, 700, 6, .7, .7); tone(70, 50, 5, 'sine', .25, .8); shake(.4);
  every(16, 260, () => { const a = rand(TAU), r = rand(8, 22), q = v3(c.feet.x + Math.cos(a) * r, 0, c.feet.z + Math.sin(a) * r); q.y = Math.max(seaY, groundH(q.x, q.z)); pillar(q, 1.6, rand(6, 11), 'water', 1); });
}
function volcano(c) {
  const p = skyAim(c, 36), r = LAND.on ? 17 : 6, H = 17; divine(9); boom(.8); tone(50, 34, 4, 'sawtooth', .3, .8); quake.step = null; quake.t = quake.max = 3.4; markU.uQuake.value.set(p.x, p.z, 0, 0); if (LAND.on) reshape(p.x, p.z, r * 1.25, H, 9); else for (const e of near(p, 7)) hurt(e, 60, 'fire', { lift: 11, push: 10, from: p });
  const n = 12; every(n, 230, i => { if (LAND.on) { if (i < n) { heave(p.x, p.z, r * 1.25, H, 1 / n); for (const e of near(p, r)) hurt(e, 14, 'fire', { push: 9, from: p }); } if (i === n - 1) settleLand(); } else crater(p.x, p.z, r, .4); shake(.3); const a = rand(TAU); for (let j = 0; j < 3; j++) smoke(v3(p.x + Math.cos(a + j * 2) * r * .8, groundH(p.x + Math.cos(a + j * 2) * r * .8, p.z + Math.sin(a + j * 2) * r * .8) + .5, p.z + Math.sin(a + j * 2) * r * .8), 2, DUST, 3, 3); });
  const runs = Array.from({ length: 7 }, (_, i) => ({ a: i / 7 * TAU + rand(-.3, .3), d: 1 }));
  later(() => { if (calmOver()) return; const y = groundH(p.x, p.z); zone(v3(p.x, y, p.z), { sch: 'fire', r: 3.4, time: 13, dmg: 16, st: ['burn', 3], fxr: 26 }); boom(1); shake(.8); game.wash('#ff9a4a');
    every(44, 260, i => { const o = v3(p.x, groundH(p.x, p.z) + 2.4, p.z), e = i % 3 === 0 && foes.find(f => !f.dead && Math.hypot(f.x - p.x, f.z - p.z) < 44), a = rand(TAU), v = v3(Math.cos(a), rand(1.5, 2.6), Math.sin(a)); if (e) { const T = 2.2; v.set((e.x - o.x) / T, 14 * T / 2 + (baseH(e) - o.y) / T, (e.z - o.z) / T); } shoot({ pos: o, dir: v, speed: e ? v.length() : rand(15, 23), grav: 14, life: 6, sch: 'fire', dmg: 42, r: rand(.35, .8), aoe: 3.2, body: 'stone', push: 8, st: ['burn', 4] }); for (let j = 0; j < 4; j++) spr('burst', at(o, 1.4), { v: v3(rand(-3, 3), rand(9, 19), rand(-3, 3)), size: rand(1.5, 3.2), grow: 1.6, life: rand(.6, 1.1), rot: rand(TAU), grav: 7 }); if (i % 2) smoke(o.clone().add(v3(0, 4, 0)), 2, '#3a302e', 5, 4); if (i % 5 === 0) boom(.4); flash(o, '#ff6a1a', 90, .4);
      for (const s of runs) if (s.d < r * 1.75) { s.a += rand(-.09, .09); s.d += .62; const X = p.x + Math.cos(s.a) * s.d, Z = p.z + Math.sin(s.a) * s.d; mark('fire', X, Z, 1.5); embers.at(-1).t = 24; puff('fire', v3(X, groundH(X, Z) + .1, Z), 4, 1.2, { size: .7 }); for (const e of near({ x: X, z: Z }, 1.8)) hurt(e, 14, 'fire', { st: ['burn', 3] }); } });
  }, LAND.on ? n * 230 + 100 : 900);
}
function blackHole(c) {
  const p = skyAim(c, 20); p.y = groundH(p.x, p.z) + 7; const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(1.7, 40, 28), new THREE.MeshBasicMaterial({ color: 0 })), disc = [2.5, 3.1, 3.9].map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .05 + i * .03, 8, 90).scale(1, 1, .4), new THREE.MeshBasicMaterial({ color: new Col(['#fff0d0', '#ff9a4a', '#b03aff'][i]).multiplyScalar(3 - i * .6), transparent: true, opacity: .95 - i * .2, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI / 2 - .32 - i * .05; return m; }); core.material.userData.own = true; g.add(core, ...disc); g.position.copy(p); divine(9); tone(38, 60, 6, 'sawtooth', .3, .9); hiss(60, 500, 6, .5, 1, 'lowpass');
  fx(g, 6.4, (k, dt) => { g.scale.setScalar(smooth(0, .1, k) * (1 - smooth(.94, 1, k)) * (1 + .06 * Math.sin(time.value * 9)) + .001); disc.forEach((m, i) => { m.rotation.z += (dt || 0) * (5 - i); }); if (!dt) return; shake(.05); for (let i = 0; i < 5; i++) { const a = rand(TAU), r = rand(5, 13), q = p.clone().add(v3(Math.cos(a) * r, rand(-6, 5), Math.sin(a) * r)), d = p.clone().sub(q).normalize(); P(q, d.multiplyScalar(r * 1.5).add(v3(-Math.sin(a) * 6, 0, Math.cos(a) * 6)), { type: 0, col: pick(['#ff9a4a', '#c07aff', '#ffe0b0']), size: .16, end: .2, life: .65, b: 2.2 }); } }, () => { core.geometry.dispose(); disc.forEach(m => m.geometry.dispose()); if (calmOver()) return; game.wash('#c08aff'); boom(1); shake(1); shock(p.clone().setY(p.y - 5), 22, 'shadow', .9); for (let i = 0; i < 20; i++) spr('burst', at(p, 1), { v: rndDir(16), size: rand(2, 4), life: .7, grow: 1.8, rot: rand(TAU) }); for (const e of near(p, 16)) { delete e.st.float; e.vy = 6; hurt(e, 160, 'shadow', { push: 22, from: p }); } strike(p.clone().setY(p.y - 6), 7, 'shadow', 40, { push: 14 }); });
  const f = { kind: 'hole', x: p.x, y: p.y, z: p.z, r: 21, t: 6.2, dmg: 13, sch: 'shadow', step(dt, go) { if (!go) return; loosen3(p.x, p.z, 17, 11, (x, y, z) => v3(p.x - x, p.y - y + 3, p.z - z).multiplyScalar(.35)); for (const q of props) if (!q.dead && !q.flat && Math.hypot(q.x - p.x, q.z - p.z) < 19 && Math.random() < .09) { if (q.type === 'tree') uprootTree(q, 3); else wreck(q, p, 'shadow'); } } }; fields.push(f);
}
function iceAge(c) {
  const p = c.feet.clone(); divine(5); game.wash('#dff4ff'); hiss(7000, 1500, 2, .4); [1500, 2100, 2800, 3500].forEach((f, i) => later(() => tone(f, f * .7, .9, 'sine', .07, .9), i * 110)); shake(.4);
  every(9, 110, i => { const r = 5 + i * 4.6; shock(p.clone().setY(p.y + .3), r, 'ice', .5); stamp(p.x, p.z, r, (d, j, a) => { up8(d, j + 1, Math.min(1, a * 2.2) * 245); if (d[j] > 180) d[j] = 180; }); for (const e of foes) { const D = Math.hypot(e.x - p.x, e.z - p.z); if (!e.dead && D < r && !(e.iced > time.value)) { e.iced = time.value + 4; hurt(e, 70, 'ice', { st: ['freeze', 8, 'chill', 14] }); } } for (let j = 0; j < 14; j++) { const a = j / 14 * TAU + i, q = v3(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r); q.y = groundH(q.x, q.z) + .4; vapour(q, 1, 1.6, .4, { v: v3(Math.cos(a) * 6, .6, Math.sin(a) * 6), col: '#e8f6fc' }); } });
  for (const f of struct.burn) f.out = 1; for (const g of props) if (g.fire || g.lit) { g.fire = 0; g.lit = 0; } spikes(p, { sch: 'ice', n: 26, r: 26, dmg: 30 }); every(60, 60, () => { for (let i = 0; i < 6; i++) { const a = rand(TAU), r = rand(2, 22); P(v3(player.pos.x + Math.cos(a) * r, player.pos.y + rand(2, 9), player.pos.z + Math.sin(a) * r), v3(rand(-5, 5), -3, rand(-5, 5)), { type: 0, mode: 1, col: '#fff', size: .12, end: 1, life: 2, turb: 1.5 }); } });
}
function titan(c) {
  const p = c.ahead(13), z = zone(v3(p.x, groundH(p.x, p.z), p.z), { sch: 'air', r: 8, time: 13, twist: 27, pull: 0, dmg: 10, fxr: 30, dark: .5, vel: v3(c.flat.x * 2.6, 0, c.flat.z * 2.6) }); divine(8); hiss(150, 600, 12, .7, .8); tone(60, 48, 11, 'sawtooth', .14, .8);
  fields.push({ kind: 'spin', follow: z, x: p.x, z: p.z, r: 13, h: 24, t: 12.6, dmg: 9, sch: 'air', step(dt, go) { shake(.035); if (Math.random() < dt * 30) { const a = rand(TAU); smoke(v3(this.x + Math.cos(a) * 6, groundH(this.x, this.z) + 1, this.z + Math.sin(a) * 6), 1, DUST, 3, 4); } if (!go) return; const { x, z } = this; loosen3(x, z, 9.5, 9, (X, Y, Z) => v3(-(Z - z), 7, X - x)); for (const g of props) if (!g.dead && !g.flat && Math.hypot(g.x - x, g.z - z) < 9) { if (g.type === 'tree' && airs.length < 16) uprootTree(g, 7); else if (Math.random() < .3) wreck(g, this, 'air'); } } });
}
function smite(c) {
  const p = c.tgt ? foot(c.tgt) : c.pt.clone(); p.y = groundH(p.x, p.z); divine(1.5); game.wash('#e8f0ff'); for (let i = 0; i < 4; i++) lightning(v3(p.x + rand(-7, 7), p.y + 60, p.z + rand(-7, 7)), p, 'storm', rand(.16, .34), .5); burst(p, { sch: 'storm', r: 5, dmg: 120, push: 12, lift: 7, st: ['stun', 2] }); crater(p.x, p.z, 3.4, .9); boom(.9); shake(.6);
  const l = near(p, 24).slice(0, 7); for (let i = 0; i < 7; i++) later(() => { if (calmOver()) return; const e = l[i], a = rand(TAU), r = rand(5, 14); sky2ground(e && !e.dead ? e : { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }, 'storm', 55, ['stun', 1.2]); }, 140 + i * 90);
}
function mendAll(c) { // everything near is whole again, and so are you
  const p = c.feet; player.hp = player.maxHp; player.mana = player.maxMana; divine(16); game.wash('#fff2c0'); rune(p, 9, 'light', 3); pillar(p, 3, 16, 'light', 1.6); shock(p.clone().setY(p.y + .3), 34, 'light', 1.4); [392, 523, 659, 784, 1047].forEach((f, i) => later(() => tone(f, f, 1.6, 'triangle', .12, .9), i * 130)); everyone(e => { if (Math.hypot(e.x - p.x, e.z - p.z) < 26) hurt(e, 60, 'light', { push: 18, from: p, st: ['blind', 4] }); }); for (const f of folk) { f.hp = f.full; f.scare = 0; }
  if (!LAND.on) { restoreWorld(); return; } const R = 62; rootsBack(); if (digs.some(d => Math.hypot(d[0] - p.x, d[1] - p.z) < R)) undig(d => d[4] === 1 || Math.hypot(d[0] - p.x, d[1] - p.z) >= R); for (const t of roam.grown) if (Math.hypot(t.x - p.x, t.z - p.z) < R + 20) wild.felled.delete(t.id);
  stamp(p.x, p.z, 46, (d, i) => { d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 0; }); embers.length = fires.length = 0; for (const [k, q] of squares) if (Math.hypot(q.x - p.x, q.z - p.z) < R + 20) { for (let n = 0; n < 24; n++) wild.felled.delete(`${k},${n}`); wild.felled.delete('xmas,' + k); squares.delete(k); }
  for (const b of bodies) if (b.chip) vanish(b); for (const B of struct.close) { if (B.fresh || Math.hypot(B.x - p.x, B.z - p.z) > R + B.R) continue; B.toppled = 0; B.mend = []; for (let i = 0; i < B.n; i++) { B.hp[i] = B.hp0[i]; if (B.char?.[i] && !B.st[i]) tintBlock(B, i, 1); if (B.st[i]) B.mend.push(i); } B.char = null; struct.burn = struct.burn.filter(f => f.B !== B); struct.fall = struct.fall.filter(f => f.B !== B); struct.dirty.delete(B); B.mend.sort((a, b) => B.P[a * 3 + 1] - B.P[b * 3 + 1]); mending.push(B); B.nb = null; }
  stream(1); player.pos.y = Math.max(player.pos.y, groundH(p.x, p.z) + 1.7); player.up = Math.max(player.up, .1);
}
const mending = [];
function stepMend(dt) { for (let n = mending.length - 1; n >= 0; n--) { const B = mending[n]; for (let k = Math.ceil(B.n * dt * .55); k-- > 0 && B.mend.length;) { const i = B.mend.shift(), b = B.body.get(i), q = v3(B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]); if (b) { if (b.pile) unpile(b); unsolid(b); if (held === b) held = null; const j = bodies.indexOf(b); if (j >= 0) bodies.splice(j, 1); B.body.delete(i); } B.st[i] = 0; writeBlock(B, i); if (B.mesh) { tintBlock(B, i, 1); B.mesh.m.geometry.attributes.aB.setZ(B.s0 + i, BV[B.K[i]][2]); B.mesh.m.geometry.attributes.aB.needsUpdate = true; } if (k % 3 === 0) P(q, v3(0, 1, 0), { type: 3, col: '#ffe08a', size: .5, life: .8, b: 2 }); } if (!B.mend.length) { mending.splice(n, 1); B.mend = null; B.fresh = 1; if (roam.broken) delete roam.broken[B.id]; } } }

SPELLS.god = {
  T: ['Smite', 'A pillar of lightning on one foe, then bolts for everything around it.', 4, smite, 'Fulgur Dei', 'M13 2L5 13h6l-2 9 9-12h-6z', '#dfe9ff'],
  G: ['Worldbreaker', 'Calls down a burning mountain and leaves a crater the size of a village square.', 14, worldbreaker, 'Mundus Fractus', 'M14 10a5 5 0 1 1-5 5 5 5 0 0 1 5-5zM3 2l6 8M9 2l4 6M2 8l5 5', '#ff9a4a'],
  U: ['Rapture', 'Foes, trees, stones and roofs all float into the sky. Then you drop them.', 10, rapture, 'Omnia Sursum', 'M12 14V3M8 7l4-4 4 4M5 14v-4M19 14v-4M4 20c5-3 11-3 16 0', '#ff9adf'],
  UR: ['Titan Tornado', 'A tornado as tall as a tower. It walks ahead of you and tears up what it meets.', 12, titan, 'Turbo Titanis', 'M3 4h18M5 8h14M8 12h9M10 16h6M12 20h2', '#bff5e6'],
  R: ['Great Flood', 'The water rises until the whole land is a sea, then drains away.', 12, greatFlood, 'Diluvium', 'M2 9c3-4 6-4 9 0s6 4 11-1M2 15c3-4 6-4 9 0s6 4 11-1M2 21c3-4 6-4 9 0s6 4 11-1', '#7ad4ff'],
  DR: ['Volcano', 'Raises a mountain out of the ground and sets it off.', 14, volcano, 'Vulcanus', 'M3 21L9 9h6l6 12zM10 5L9 2M14 5l1-3M12 6V2', '#ff6a3a'],
  D: ['Cataclysm', 'An earthquake that splits the ground and shakes whole streets down.', 12, cataclysm, 'Terra Motus Maxima', 'M2 8h7l3 5-3 4 3 5M22 8h-6l-2 4 4 4-2 6', '#e0b06a'],
  DL: ['Black Hole', 'It swallows foes, trees and buildings, then bursts.', 12, blackHole, 'Vorago Magna', 'M12 8a4 4 0 1 1-4 4 4 4 0 0 1 4-4zM2 14c3 6 14 8 20 0M22 10C19 4 8 2 2 10', '#c08aff'],
  L: ['Ice Age', 'Everything in sight freezes solid.', 10, iceAge, 'Glacies Aeterna', 'M12 2v20M3.500 7l17 10M20.500 7l-17 10M9 3.500l3 3 3-3M9 20.500l3-3 3 3', '#c8f0ff'],
  UL: ['Miracle', 'Heals you, guards you, and puts every wall and tree nearby back as it was.', 6, mendAll, 'Miraculum', 'M12 2l2.600 6.800L22 9.500l-5.600 4.800L18 21.500l-6-4-6 4 1.600-7.200L2 9.500l7.400-.7z', '#ffe9a8'],
};
