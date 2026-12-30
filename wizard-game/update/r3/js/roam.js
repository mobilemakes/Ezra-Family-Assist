// Roaming the open world: walking, swimming, the broom, who holds each place, the map, and what is remembered.
const roam = { fly: 0, here: null, last: null, act: null, free: new Set(), queue: [], tick: 0, made: [], grown: [], wander: 45, saveT: 0, trail: [], at: [0, 16], felled: 0 };
const NAMED = PLACES, hid = p => p.ch && !saga.v.palace, big = () => NAMED.filter(p => !p.wild && !hid(p)), onMap = () => big().filter(p => !p.ch || saga.v.queen || saga.v.mode === 'night'), toFree = () => NAMED.filter(p => !p.wild && !p.safe && !p.ch);
const arenaSet = { props: [], bodies: [], solids: [] }, swap = (a, b) => { a.length = 0; for (const x of b) a.push(x); };

function enterLand() {
  if (LAND.on) return; if (!LAND.h) shapeLand();
  restoreWorld(); for (const [k, l] of [['props', props], ['bodies', bodies], ['solids', solids]]) { arenaSet[k] = [...l]; l.length = 0; } fires.length = embers.length = 0;
  if (!lights.map) initLights(); lights.pts.visible = true; landU.uWarmK.value = 1.05; lights.pts.material.uniforms.uK.value = 1;
  LAND.on = 1; for (const m of arenaMeshes) m.visible = false; for (const r of rings) r.m.visible = true; for (const k of roamPools) k.m.visible = true; grassLand.visible = true; lake.scale.setScalar(3.4); scene.fog.near = 85; scene.fog.far = 560; broom.visible = false;
  tileAt.fill(null); MARK.data.fill(0); if (!roam.loaded) loadRoam(); roam.at0 = null;
}
function leaveLand() {
  if (!LAND.on) return; letGo(); saveRoam(); if (LAND.sky) leaveSky(); sagaOff(); clearFolk(); for (let i = 0; i < 256; i++) stowTile(i); tileAt.fill(null); struct.close.length = 0;
  lights.pts.visible = false; landU.uWarmK.value = 0;
  LAND.on = 0; for (const m of arenaMeshes) m.visible = true; for (const r of rings) r.m.visible = false; for (const k of roamPools) k.m.visible = false; for (const k of BM) k.m.visible = false; grassLand.visible = false; lake.scale.setScalar(1); scene.fog.near = 45; scene.fog.far = 430; lake.position.x = lake.position.z = 0; broom.visible = false; roam.fly = 0;
  MARK.x = MARK.z = 0; markU.uMarkC.value.set(0, 0); struct.fall.length = struct.burn.length = 0; struct.dirty.clear();
  swap(props, arenaSet.props); swap(bodies, arenaSet.bodies); swap(solids, arenaSet.solids); restoreWorld(); $('hud').classList.remove('roam');
}

// ---- what is loaded: buildings to 300 m, solid woods to 74 m, marks to 48 m
function stream(force) {
  const { x, z } = player.pos; if (LAND.sky) { moveMarks(x, z, force); return; } moveMarks(x, z, force); slideRings(x, z); lake.position.x = x; lake.position.z = z;
  if (force || !roam.at0 || Math.hypot(x - roam.at0[0], z - roam.at0[1]) > 11) {
    roam.at0 = [x, z]; for (const p of PLACES) if (!p.built && !hid(p) && Math.hypot(p.x - x, p.z - z) < (p.t === 'castle' || p.ch || p.t === 'wall' || p.safe ? 480 : 340)) { const G = steady(() => layOut(p)); if (!p.ch) lightUp(p, G); for (const B of G) if (roam.broken?.[B.id]) wearDown(B, roam.broken[B.id]); if (!force) break; }
    const list = []; for (const B of structs) { const d = Math.max(0, Math.hypot(B.x - x, B.z - z) - B.R); if (d < (B.top - B.y > 14 ? 430 : 290)) list.push([B, d]); } list.sort((a, b) => a[1] - b[1]); packBlocks(list, x, z);
    const near3 = plant(x, z, 1), chips = bodies.filter(b => b.chip), was = new Set(props); swap(props, near3); swap(solids, []); swap(bodies, chips); for (const g of near3) { for (const b of g.parts) if (!b.gone) bodies.push(b); if (g.solid && !g.dead) solids.push(g.solid); for (const l of g.logs || []) solids.push(l); } for (const B of struct.live) for (const b of B.body.values()) if (B.st[b.j] === 1) bodies.push(b); if (held && !bodies.includes(held)) held = null; void was;
    for (const p of PLACES) if (p.pit && Math.hypot(p.x - x, p.z - z) < 90) { if (!p.fire) { const X = p.x + p.pit[0], Z = p.z + p.pit[1]; p.fire = thing('pit', X, Z, { r: .9, block: 1.1, h: .6, hp: 120, lit: 1, parts: [loose3(RP.pit, { x: X, z: Z, y: landH(X, Z), s: 1, r: .9 })] }); } if (!p.fire.dead) { const b = p.fire.parts[0]; b.i = RP.pit.n++; show3(b); RP.pit.m.count = RP.pit.n; props.push(p.fire); bodies.push(b); solids.push(p.fire.solid); } }
  }
  struct.close = struct.live.filter(B => Math.hypot(B.x - x, B.z - z) < B.R + 48);
}

// ---- moving: walk over rubble and up stairs, wade and swim, or take the broom
const broom = (() => { const g = new THREE.Group(), tw = []; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .018 + .05 * Math.sqrt(i / 46); tw.push([geo.cyl, pick(['#8a6a3c', '#745630', '#9a7a48']), { p: [Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4, .62 + (i % 5) * .02], r: [Math.PI / 2 + Math.sin(a) * r * 2.4, 0, -Math.cos(a) * r * 2.4], s: [.0045, .42, .0045], m: 'wood' }]); }
  g.add(new THREE.Mesh(mergeParts([[branch(v3(0, 0, .5), v3(0, .03, -1.15), .021, .015, .05, 3), '#5a3a22', { m: 'wood', rough: .35 }], [geo.torus, '#c9a04a', { p: [0, 0, .46], s: [.032, .032, .1], g: .1 }], [geo.torus, '#c9a04a', { p: [0, .028, -1.05], s: [.017, .017, .06], g: .1 }], ...tw]), creatureMat({ rim: .3, tile: 6 }))); g.position.set(.02, -.52, -.62); g.rotation.x = .06; g.visible = false; camera.add(g); return g; })();
const broomLabel = () => { if (!roam.fly) { unboost(); roam.boost = 0; } $('hud').classList.toggle('fly', !!roam.fly); $('broom').querySelector('b').textContent = roam.fly ? 'Land' : 'Fly'; };
function mount(on = !roam.fly) { if (!game.roam || game.mode !== 'play') { if (roam.air && game.mode === 'play') airDown(); return; } roam.fly = on ? 1 : 0; broom.visible = !!on && !roam.air; /* Skystride flies with no broom */ $('broom').classList.toggle('on', !!on); $('broom').setAttribute('aria-pressed', !!on); broomLabel(); if (on) { player.vy = Math.max(player.vy || 0, 0); roam.soft = 1; sfx('up', .8); store.get('flew', 0) || (say('Away we fly!', 0, 'Look where you want to go'), sayT = 2.4, store.set('flew', 1)); } else { roam.soft = 1; sfx('down', .5); } }
// Boost: hold the button (or Shift) to race ahead. A quick tap still gives a second's burst, and sliding the same finger steers.
Object.assign(roam, { boost: 0, hold: 0, burst: 0 });
function boostHeld(raw) {
  const on = roam.hold || keys.ShiftLeft || keys.ShiftRight || roam.burst > 0; roam.burst -= raw; if (on && !roam.was) { sfx('air', .8); } roam.was = on;
  roam.boost = lerp(roam.boost, on ? 1 : 0, 1 - Math.exp(-raw * (on ? 3.5 : 2))); $('boost').classList.toggle('on', !!on);
  return on;
}
// speed lines rushing out from the middle of the screen
const rush = Array.from({ length: 34 }, () => [Math.random() * TAU, Math.random(), rand(.7, 1.3)]);
function drawRush(c, W, H, raw) {
  const k = roam.fly ? roam.boost : 0; if (k < .08) return; const R = Math.hypot(W, H) / 2; c.save(); c.lineCap = 'round';
  for (const l of rush) { if ((l[1] += raw * 1.5 * l[2] * k) > 1) { l[0] = Math.random() * TAU; l[1] = 0; } const a = R * (.42 + .6 * l[1] * l[1]), b = a + R * (.05 + .2 * l[1]), x = Math.cos(l[0]), y = Math.sin(l[0]); c.strokeStyle = `rgba(226,242,255,${(.42 * k * Math.min(1, l[1] * 2.5)).toFixed(3)})`; c.lineWidth = .8 + 1.6 * l[1]; c.beginPath(); c.moveTo(W / 2 + x * a, H / 2 + y * a); c.lineTo(W / 2 + x * b, H / 2 + y * b); c.stroke(); } c.restore();
}
const unboost = () => { roam.hold = 0; roam.burst = 0; $('boost').classList.remove('on'); };
{ const b = $('boost'); let id = null, x = 0, y = 0, t0 = 0;
  b.addEventListener('pointerdown', e => { if (id !== null || game.mode !== 'play') return; e.preventDefault(); audio(); id = e.pointerId; x = e.clientX; y = e.clientY; t0 = performance.now(); roam.hold = 1; try { b.setPointerCapture(id); } catch { } });
  b.addEventListener('pointermove', e => { if (e.pointerId !== id) return; yaw -= (e.clientX - x) * .0062; pitch = clamp(pitch - (e.clientY - y) * .005, -.9, 1.1); x = e.clientX; y = e.clientY; });
  const up = e => { if (e.pointerId !== id) return; id = null; roam.hold = 0; if (performance.now() - t0 < 350) roam.burst = 1.2; };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up); for (const n of ['touchstart', 'touchmove']) b.addEventListener(n, e => e.preventDefault(), { passive: false }); }
roam.sink = roam.sinkV = 0; // how far the eye still trails a sudden lift, eased away on a spring
function roamMove(dt, raw, m, sp) {
  roam.sinkV += (-64 * roam.sink - 16 * roam.sinkV) * dt; roam.sink += roam.sinkV * dt; if (!roam.fly && Math.abs(roam.sink) < .002) roam.sink = roam.sinkV = 0;
  const p = player, sy = Math.sin(yaw), cy = Math.cos(yaw), P = p.pos; let feet = P.y - 1.7;
  if (roam.fly) {
    const f = fwd(), go = boostHeld(raw), a = go ? 1 : -m[1], V = 17 * (p.fx.haste ? 1.4 : 1) * (1 + 1.3 * roam.boost), k = 1 - Math.exp(-dt * 2.2); p.vx = lerp(p.vx || 0, (f.x * a + cy * m[0] * .55) * V, k); p.vz = lerp(p.vz || 0, (f.z * a - sy * m[0] * .55) * V, k); p.vy = lerp(p.vy, f.y * a * V, k * 1.3);
    for (let n = Math.ceil(Math.hypot(p.vx, p.vz) * dt / .5) || 1, i = 0; i < n; i++) { P.x += p.vx * dt / n; P.z += p.vz * dt / n; landKeep(P, .6); } const base = Math.max(treadY(P.x, P.z, feet), seaY, footing(P.x, P.z, feet)); feet += p.vy * dt + Math.sin(time.value * 1.7) * .08 * dt; let top = base; for (const s of [.15, .3, .45, .6]) { const X = P.x + p.vx * s, Z = P.z + p.vz * s; top = Math.max(top, treadY(X, Z, feet), footing(X, Z, feet)); } const low = top + (roam.air ? 2.8 : 1.3), high = skyCap(P); if (feet < low) { /* eased up over whatever is below, never popped */ p.vy = lerp(p.vy, Math.max(p.vy, (low - feet) * 5), 1 - Math.exp(-dt * 8)); if (feet < base + .1) { const up = (base + .1 - feet) * (1 - Math.exp(-dt * 10)); feet += up; roam.sink -= up; } } if (feet > high) { feet = high; p.vy = Math.min(p.vy, 0); } P.y = feet + 1.7; p.up = Math.max(0, feet - base); camera.userData.kick = Math.max(camera.userData.kick || 0, Math.min(14, Math.hypot(p.vx, p.vz) * .42)); return;
  }
  const g0 = groundH(P.x, P.z), wet = g0 < seaY - .9 && feet < seaY - .5; if (wet) sp *= .6; else if (g0 < seaY - .2 && feet < seaY) sp *= .75;
  const k = Math.min(1, dt * (p.up > .3 ? 4 : 11)); p.vx = lerp(p.vx || 0, (m[0] * cy + m[1] * sy) * sp, k); p.vz = lerp(p.vz || 0, (-m[0] * sy + m[1] * cy) * sp, k); P.x += p.vx * dt; P.z += p.vz * dt;
  if (p.fx.dash) { const n = 4; for (let i = 0; i < n; i++) { P.x += p.fx.dash.v.x * dt / n; P.z += p.fx.dash.v.z * dt / n; landKeep(P, .45); } puff('air', P.clone().add(v3(0, -.8, 0)), 2, 1); } landKeep(P, .45);
  const base = Math.max(treadY(P.x, P.z, feet), seaY - 1.02, footing(P.x, P.z, feet)), gap = feet - base;
  if (p.vy > 0 || gap > .5 || p.up > 0 && gap > .02) { p.vy -= 17 * dt; if (roam.soft) p.vy = Math.max(p.vy, -7, -.8 - gap * 3.5); feet += p.vy * dt; if (feet <= base) { const v = -p.vy; feet = base; p.vy = 0; roam.soft = 0; if (v > 9) { shake(.2); sfx('thud', .6); smoke(v3(P.x, base, P.z), 3, DUST, .8); } if (p.fx.slam) { delete p.fx.slam; burst(v3(P.x, 0, P.z), { sch: 'air', r: 5.5, dmg: 26, push: 14, lift: 6 }); } } }
  else { feet = lerp(feet, base, 1 - Math.exp(-dt * 16)); p.vy = 0; roam.soft = 0; }
  P.y = feet + 1.7; p.up = Math.max(0, feet - base); if (p.up < .06) p.up = 0; if (wet && Math.random() < dt * 12 * Math.hypot(p.vx, p.vz)) puff('water', v3(P.x, seaY, P.z), 2, 1.4);
}

// ---- who holds what
// Knocking a place down counts too. fallen: 0 to 1, where 1 is enough of it gone to be done with it
const fallen = p => { let n = 0, g = 0; for (const B of p.built || []) { n += B.n; for (let i = 0; i < B.n; i++) if (B.st[i]) g++; } return n ? Math.min(1, g / n / (n > 1500 ? .35 : .5)) : 0; };
const struck = p => p.built?.some(B => time.value - (B.hitT ?? -9) < 3);
const held4 = p => !p.wild && !p.safe && (!p.ch || saga.v.mode === 'night' && saga.v.palace && !saga.v.queen) && !roam.free.has(p.id);
function stepWreck(dist) {
  if (raid.siege || trial.on) return; for (const p of PLACES) { if (!held4(p) || dist(p) > p.r + 95 || roam.act && roam.act !== p) continue; p.down = fallen(p); if (p.down < 1 || p.ch && saga.v.gate) continue;
    for (const e of foes) if (e.home === p && !e.dead) { puff('shadow', mid(e), 20, 3); e.dead = 5; } target = null; if (p.ch) { if (roam.act !== p || roam.queue.length !== 1) { roam.act = p; game.wave = p.lv; roam.queue = ['queen']; roam.next = 1.5; } } else { roam.queue.length = 0; freed(p, 1); } return; }
}
const guards = p => p.foes ? [...p.foes] : [];
const projK = () => .5 / Math.tan(camera.fov * Math.PI / 360);
function stepRoam(dt, raw) {
  if (LAND.sky) return stepSky2(dt, raw);
  const { x, z } = player.pos; stepBlocks(dt); if ((roam.tick -= raw) < 0) { roam.tick = .2; stream(); stepWreck(p => Math.hypot(p.x - x, p.z - z)); let h = null, hd = 1e9; for (const p of PLACES) { if (hid(p)) continue; const d = Math.hypot(p.x - x, p.z - z) - p.r * (p.t === 'bridge' || p.t === 'wall' ? 8 : 1); if (d < (p.wild ? 4 : 22) && d < hd) { hd = d; h = p; } } if (h !== roam.here) { roam.here = h; if (h && !h.wild && roam.last !== h) { roam.last = h; if (!raid.siege && !trial.on) banner(h.n, h.ch ? saga.v.queen ? 'Quiet at last' : 'Her army is waiting' : h.safe ? raid.p === h ? 'Under attack' : 'Friendly ground' : roam.free.has(h.id) ? 'You saved this town' : h.rival ? 'A rival keeps this tower' : 'Defeat every enemy or knock it down'); sfx('win', .5); if (h.safe || roam.free.has(h.id)) roam.at = [x, z]; } } }
  const dist = p => Math.hypot(p.x - x, p.z - z), alive = foes.filter(f => !f.dead).length; let A = roam.act;
  if (A && dist(A) > A.r + 95) { for (const e of foes) if (e.home === A) e.dead ||= 5; roam.act = A = null; roam.queue.length = 0; target = null; }
  if (!A && !raid.siege && !trial.on) for (const p of PLACES) if (held4(p) && (dist(p) < p.r + 20 && player.pos.y - landH(x, z) < 26 || dist(p) < p.r + 90 && struck(p))) { roam.act = A = p; game.wave = p.lv; roam.queue = p.rival ? ['rival'] : p.ch && saga.v.gate ? ['queen'] : guards(p); roam.next = .4; break; }
  if (A) { roam.next -= dt; if (roam.queue[0] === 'queen' && !ASSET.actor.lass) { loadFolk(); roam.next = .3; } if (roam.queue.length && roam.next < 0 && alive < 6 && !(roam.queue[0] === 'queen' && alive)) { const k = roam.queue.shift(); if (k === 'rival') callRival(A); else { const [X, Z] = openSpot(A); const e = spawnFoe(k, X, Z); e.home = A; if (A.ch) k === 'queen' ? queenly(e) : frost(e); } roam.next = rand(.5, 1.6); } if (!roam.queue.length && !foes.some(f => f.home === A)) freed(A); }
  else if (!raid.p && !saga.v.mode && !foes.length && (roam.wander -= dt) < 0) { roam.wander = rand(20, 55); lurkers(); }
  stepFolk(dt, raw);
  // a guard or raider who has lost you, or cannot get at you, steps through the air and tries again
  for (const e of foes) if (!e.dead && (e.home && e.home === A || e.raid && raid.p)) { const d = dist(e), blocked = d > 5 && e.px !== undefined && !lineTo(e); const F = e.siege && raid.siege; e.lost = F ? Math.hypot(e.x - F.x, e.z - F.z) > 14 && d > 12 && (e.gait || 0) < .6 ? (e.lost || 0) + dt : 0 : d > 32 || blocked ? (e.lost || 0) + dt : 0; if (e.lost > (d > 32 ? 5 : 14)) { e.lost = 0; const [X, Z] = openSpot(e.home || raid.p); puff('shadow', mid(e), 20, 3); e.x = e.sx = X; e.z = e.sz = Z; e.y = 0; puff('shadow', mid(e), 20, 3); rune({ x: X, z: Z }, 1.8, 'shadow', 1); } }
  for (const e of foes) if (!e.dead) { if (!e.home && !e.raid && dist(e) > 105) e.dead = 5; if (landH(e.x, e.z) < WATER_Y + .2 && !e.K.fly) { e.x = e.sx ?? e.x; e.z = e.sz ?? e.z; } else { e.sx = e.x; e.sz = e.z; } }
  for (const B of struct.close) if (B.chimney && Math.random() < dt * 1.6) { const [u, y, w] = B.chimney, X = B.x0 + u * Math.cos(B.a) + w * Math.sin(B.a), Z = B.z0 - u * Math.sin(B.a) + w * Math.cos(B.a); if (!B.fresh && footing(X, Z, B.y + y) < B.y + y - 2.5) B.chimney = null; else smoke(v3(X, B.y + y, Z), 1, '#a8a4a0', .7, .5); }
  stepLights(raw); lights.pts.material.uniforms.uPx.value = innerHeight * renderer.getPixelRatio() * projK(); if ((roam.saveT += raw) > 25) { roam.saveT = 0; saveRoam(); }
}
// Can this foe and you see each other? Checked in turn, a few times a second.
function lineTo(e) { if (e.eyeT > time.value) return e.eye; e.eyeT = time.value + rand(.4, .7); const a = mid(e), b = player.pos, n = Math.min(24, Math.ceil(a.distanceTo(b) / 1.3)); e.eye = 1; for (let i = 1; i < n; i++) if (brickAt(a.clone().lerp(b, i / n), .1)) { e.eye = 0; break; } return e.eye; }
function openSpot(p) { const { x, z } = player.pos; let X, Z, g = 0; do { const a = rand(TAU), r = rand(9, 22), o = g > 25 ? { x, z } : { x: lerp(p.x, x, .45), z: lerp(p.z, z, .45) }; X = o.x + Math.sin(a) * r; Z = o.z + Math.cos(a) * r; } while (g++ < 50 && (landH(X, Z) < -1 || Math.hypot(X - x, Z - z) < 8 || footing(X, Z, landH(X, Z) + 9) > landH(X, Z) + .5 || brickAt(v3(X, landH(X, Z) + 1, Z), .8))); return [X, Z]; }
function callRival(p) { const n = p.rival + (roam.free.size >> 2), [X, Z] = openSpot(p), e = spawnFoe('rival', X, Z), [name, title, schools, tint] = rivalOf(n); rank(e, n, name, tint, schools); e.home = p; banner(name, title); setTarget(e); }
function freed(p, fell) { if (p.ch) return queenDown(p); roam.won = p.n; roam.free.add(p.id); roam.act = null; roam.at = [player.pos.x, player.pos.z]; game.score += 250 * p.lv; heal(60); player.mana = player.maxMana; saveRoam(); const all = toFree().every(q => roam.free.has(q.id)); banner(p.n + (fell ? ' has fallen' : ' is saved'), all ? 'That was the last of them' : `${fell ? 'The enemy has fled.' : 'Civility is restored.'} ${savedLine()}`); sfx('win', .8); if (all && snd.ctx) loadStory('end'); $('left').classList.remove('up'); void $('left').offsetWidth; $('left').classList.add('up'); later(() => { if (game.mode === 'play' && game.roam) all ? startStory('end') : offerBoon(); }, 2600); }

// ---- remembering
const pack64 = a => { let s = ''; for (let i = 0; i < a.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) if (a[i + j]) b |= 1 << j; s += String.fromCharCode(b); } return btoa(s); };
function wearDown(B, s) { const t = atob(s); for (let i = 0; i < B.n; i++) if (t.charCodeAt(i >> 3) >> (i & 7) & 1) scatterRubble(B, i); B.fresh = 0; }
function saveRoam() { if (!LAND.on || story.on) return; const broken = { ...(roam.broken || {}) }; for (const B of structs) if (!B.fresh) broken[B.id] = pack64(B.st); for (const q of squares.values()) if (q.props) for (const g of q.props) if (g.id && g.dead) wild.felled.add(g.id); roam.broken = broken; store.set('roam', roam.snap = { v: 1, free: [...roam.free], at: roam.at, felled: [...wild.felled].slice(-1500), broken, digs: [...digs], made: [...roam.made], grown: [...roam.grown], score: game.score, kills: game.kills, saga: saga.v, power: game.power, mastery: game.mastery, p: { maxHp: player.maxHp, maxMana: player.maxMana, regen: player.regen, speed: player.speed, leech: player.leech } }); }
function loadRoam(s = store.get('roam', null)) { roam.loaded = 1; if (!s || s.v !== 1) return; if (s.saga && !story.on) saga.v = { ...saga.v, ...s.saga }; roam.free = new Set(s.free); roam.at = s.at; roam.broken = s.broken; wild.felled = new Set(s.felled); redig(s.digs); roam.made = (s.made || []).filter(cleanMade); roam.grown = (s.grown || []).filter(t => t && Number.isFinite(t.x + t.z + t.s)); raiseAll(); roam.stats = s; }
function freshLand(keep) { // every place as it was first built. keep: what you have built and planted stays
  const own = keep ? [roam.made, roam.grown] : [[], []]; letGo(); calmGod(); [roam.made, roam.grown] = own; for (let i = structs.length - 1; i >= 0; i--) if (structs[i].mine) structs.splice(i, 1); undig(d => keep && d[4] === 1); mending.length = 0; roam.broken = null; wild.felled.clear(); squares.clear(); tiles.clear(); tileAt.fill(null); MARK.data.fill(0); LAND.heap.fill(0); structs.length = struct.live.length = struct.close.length = struct.fall.length = struct.burn.length = 0; struct.dirty.clear(); for (const p of PLACES) { p.built = null; p.fire = null; } for (const b of bodies) if (b.chip) { b.gone = 1; show3(b); } bodies.length = fires.length = embers.length = 0; for (const k of [...CH.stone, ...CH.wood, RP.stump]) { k.n = 0; k.use.length = 0; } held = null; lights.list.length = 0; lights.n = -1; lights.dirty = 1; if (lights.map) { lights.map.fill(0); lights.warm.image.data.fill(0); }
  raiseAll();
}
function healLand() { freshLand(1); stream(1); player.pos.y = Math.max(groundH(player.pos.x, player.pos.z), footing(player.pos.x, player.pos.z, player.pos.y)) + 1.7; saveRoam();
}
function goTo(x, z) { if (LAND.sky) leaveSky(); roam.sink = roam.sinkV = 0; player.pos.set(x, landH(x, z) + 1.7, z); player.vx = player.vz = player.vy = player.up = 0; stream(1); const p = player.pos; landKeep(p, .5); for (let i = 0; i < 30 && brickAt(v3(p.x, p.y - .8, p.z), .5); i++) p.x += 1; p.y = Math.max(landH(p.x, p.z) + heapAt(p.x, p.z), WATER_Y - 1) + 1.7; }
function startRoam() { const s = roam.stats; if (s) { game.score = s.score; game.power = s.power; game.mastery = s.mastery; Object.assign(player, s.p); player.hp = player.maxHp; player.mana = player.maxMana; } roam.act = roam.here = roam.last = null; roam.queue.length = 0; clearFolk(); loadFolk(); raid.next = rand(75, 130); raid.calm = 0; raid.seen = undefined; roam.wander = 8; roam.fly = 0; broom.visible = false; $('broom').classList.remove('on'); game.queue = []; game.wave = 1; broomLabel(); $('hud').classList.add('roam'); goTo(...roam.at); yaw = roam.free.size || roam.at[1] !== 16 ? yaw : 0; hourTo = NIGHT; setHour(NIGHT, 1); tips = 99; sagaStart(); if (!store.get('roamed', 0)) { roam.tips = [...ROAMTIPS]; store.set('roamed', 1); } }
const ROAMTIPS = ['Everything here breaks. Aim at a wall and cast.', 'The broom button takes you up. Look where you want to fly.', 'Monsters keep outside the towns, but some days they raid. Listen for the bell.', 'Marks along the top point to towns to save. Pause for the map.'];

// ---- the strip along the top, and the map behind the pause button
function compass(H) {
  if (!$('boss').hidden) return; const W = innerWidth, port = H > W, w = port ? W - 64 : Math.min(330, W * .4), cx = W / 2, top = (parseFloat(getComputedStyle($('pausebtn')).top) || 12), y = port ? top + 74 : top + 16, face = Math.atan2(-Math.sin(yaw), -Math.cos(yaw)), S = w / 2 / 1.25;
  ox.save(); ox.beginPath(); ox.rect(cx - w / 2 - 20, y - 20, w + 40, 60); ox.clip(); ox.lineWidth = 2; ox.font = '600 15px "Mountains of Christmas",Georgia,serif'; ox.shadowColor = 'rgba(4,18,28,.9)'; ox.shadowBlur = 5;
  for (const [n, a] of [['N', Math.PI], ['E', Math.PI / 2], ['S', 0], ['W', -Math.PI / 2]]) { const d = angDiff(face, a); if (Math.abs(d) < 1.25) { ox.globalAlpha = .75 * (1 - Math.abs(d) / 1.4); ox.fillStyle = '#fff'; ox.fillText(n, cx + d * S, y + 5); } }
  let best = null, bd = .22; const call = sagaMarks(), list = [...LAND.sky || saga.v.mode ? [] : big().filter(p => !p.ch), ...call].map(p => ({ p, d: Math.hypot(p.x - player.pos.x, p.z - player.pos.z) })).filter(o => o.p.col ? o.d > 8 : o.d > o.p.r * .7 && (o.d < 520 || o.p === nextPlace())).sort((a, b) => b.d - a.d);
  for (const o of list) { const { p, d } = o, a = angDiff(face, Math.atan2(p.x - player.pos.x, p.z - player.pos.z)); if (Math.abs(a) > 1.25) continue; const X = cx + a * S, r = clamp(9 - d / 90, 4, 8), ok = (p.safe || roam.free.has(p.id)) && raid.p !== p; ox.globalAlpha = 1 - Math.abs(a) / 1.5; ox.fillStyle = p.col || (ok ? '#ffe3c2' : p.rival ? '#c79aff' : '#ff8a6a'); ox.beginPath(); ox.moveTo(X, y - r); ox.lineTo(X + r, y); ox.lineTo(X, y + r); ox.lineTo(X - r, y); ox.fill(); if (Math.abs(a) < bd) { bd = Math.abs(a); best = o; } }
  ox.restore(); if (best) { ox.font = '600 16px "Mountains of Christmas",Georgia,serif'; ox.fillStyle = '#fff'; ox.shadowColor = 'rgba(4,18,28,.9)'; ox.shadowBlur = 5; ox.fillText(`${best.p.n}, ${Math.round(best.d / 5) * 5} m`, cx, y + 27); ox.shadowBlur = 0; }
}
function nextPlace() { let b = null, m = 1e9; for (const p of toFree()) if (!roam.free.has(p.id)) { const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z) + p.lv * 60; if (d < m) { m = d; b = p; } } return b; }
let mapBase = null;
function drawMap() {
  const c = $('map'), S = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1)) || 600; c.width = c.height = S; const x = c.getContext('2d'), N = LAND.N;
  if (!mapBase) { mapBase = document.createElement('canvas'); mapBase.width = mapBase.height = N; const g = mapBase.getContext('2d'), im = g.createImageData(N, N), d = im.data, L = LAND.map, H = LAND.h; for (let k = 0; k < N * N; k++) { const h = H[k], sh = clamp(1 + (L[k * 4] / 255 - .5) * 2.2 + (L[k * 4 + 1] / 255 - .5) * 2.2, .45, 1.5), w = WOODS[k] / 255, r = LAND.dirt[k] / 255, line = Math.floor(h / 6) !== Math.floor(H[Math.max(0, k - 1)] / 6) || Math.floor(h / 6) !== Math.floor(H[Math.max(0, k - N)] / 6) ? .9 : 1; let q = h < WATER_Y ? [96, 138, 158] : [lerp(236, 104, w), lerp(240, 140, w), lerp(238, 108, w)]; if (h >= WATER_Y) { q = [lerp(q[0], 122, r * .8), lerp(q[1], 84, r * .8), lerp(q[2], 54, r * .8)]; q = q.map(v => v * sh * line); } d[k * 4] = q[0]; d[k * 4 + 1] = q[1]; d[k * 4 + 2] = q[2]; d[k * 4 + 3] = 255; } g.putImageData(im, 0, 0); }
  const at = (X, Z) => [(X + 740) / 1480 * S, (Z + 740) / 1480 * S], k = S / c.clientWidth || 1; x.drawImage(mapBase, 14, 14, N - 28, N - 28, 0, 0, S, S); x.textAlign = 'center'; x.lineJoin = 'round';
  x.fillStyle = 'rgba(60,40,26,.7)'; for (const p of PLACES) if (p.wild) { const [X, Y] = at(p.x, p.z); x.fillRect(X - 1.5 * k, Y - 1.5 * k, 3 * k, 3 * k); }
  for (const p of onMap()) { const [X, Y] = at(p.x, p.z), ok = p.safe || roam.free.has(p.id) || p.ch && saga.v.queen, r = 6 * k; x.fillStyle = sagaMarks().find(q => q.n === p.n)?.col || (ok ? '#fff1da' : p.rival ? '#a86aff' : '#d8402e'); x.strokeStyle = '#2a1a12'; x.lineWidth = 2 * k; x.beginPath(); x.moveTo(X, Y - r); x.lineTo(X + r, Y); x.lineTo(X, Y + r); x.lineTo(X - r, Y); x.closePath(); x.stroke(); x.fill(); x.font = `700 ${14 * k}px "Mountains of Christmas",Georgia,serif`; x.lineWidth = 3.500 * k; x.strokeStyle = 'rgba(250,236,208,.85)'; const tw = x.measureText(p.n).width / 2 + 4 * k, tx = clamp(X, tw, S - tw), ty = Y > S - 24 * k ? Y - 11 * k : Y + 19 * k; x.strokeText(p.n, tx, ty); x.fillStyle = '#2a1a12'; x.fillText(p.n, tx, ty); }
  if (!saga.v.mode || saga.v.mode === 'stars') for (const t of TRIALS) if (t.isle === undefined && !saga.v.stars.includes(t.id)) { const [X, Y] = at(t.x, t.z); x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = (i % 2 ? 3.4 : 8) * k; x[i ? 'lineTo' : 'moveTo'](X + Math.sin(a) * r, Y - Math.cos(a) * r); } x.closePath(); x.fillStyle = '#ffc53a'; x.strokeStyle = '#5a3208'; x.lineWidth = 2 * k; x.stroke(); x.fill(); }
  const [X, Y] = at(player.pos.x, player.pos.z); x.save(); x.translate(X, Y); x.rotate(-yaw); x.fillStyle = '#1c6fd0'; x.strokeStyle = '#fff'; x.lineWidth = 2 * k; x.beginPath(); x.moveTo(0, -11 * k); x.lineTo(8 * k, 9 * k); x.lineTo(0, 4 * k); x.lineTo(-8 * k, 9 * k); x.closePath(); x.stroke(); x.fill(); x.restore();
  $('mapsay').textContent = `${chapterLine()}. Tap a friendly or saved town to travel there.`;
}
$('map').addEventListener('click', e => { const r = $('map').getBoundingClientRect(), X = (e.clientX - r.left) / r.width * 1480 - 740, Z = (e.clientY - r.top) / r.height * 1480 - 740; let b = null, m = 75; for (const p of onMap()) { const d = Math.hypot(p.x - X, p.z - Z); if (d < m) { m = d; b = p; } } if (!b) return; if (!(b.safe || roam.free.has(b.id) || b.ch && saga.v.queen)) { $('mapsay').textContent = `${b.n} is not saved yet. Fly there and defeat every enemy, or knock it down.`; return; } if (roam.act || raid.siege) { $('mapsay').textContent = 'Not in the middle of a fight.'; return; } mount(false); roam.fly = 0; broomLabel(); broom.visible = false; $('broom').classList.remove('on'); clearField(); clearFolk(); goTo(b.x + b.r * .3, b.z + b.r * .5); roam.last = null; resume(); });
$('broom').addEventListener('click', () => { audio(); mount(); });
let clearAsk = 0; function askClear(on) { clearTimeout(clearAsk); clearAsk = 0; const b = $('clearmade'), n = game.roam && !LAND.sky ? madeCount() : 0; b.hidden = !n; b.textContent = on ? `Tap again: clear ${n}` : 'Clear my builds'; if (on) clearAsk = setTimeout(askClear, 3500, 0); }
$('clearmade').addEventListener('click', () => { if (!clearAsk) { askClear(1); return; } askClear(0); clearMade(); resume(); say('Opus Solvo', 0, 'Everything you built is gone'); sayT = 2.6; });
let healAsk = 0; $('healland').addEventListener('click', () => { if (!healAsk) { healAsk = 1; $('healland').textContent = 'Tap again to rebuild it all'; setTimeout(() => { healAsk = 0; $('healland').textContent = 'Rebuild the land'; }, 3500); return; } healAsk = 0; $('healland').textContent = 'Rebuild the land'; clearField(); healLand(); resume(); say('Omnia Sano', 0, 'Every stone is back in place'); sayT = 2.4; });
