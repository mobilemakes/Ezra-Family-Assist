// The spell engine (projectiles, zones, walls, summons...) and the hundred spells built on it.
const shots = [], zones = [], walls = [], allies = [], orbs = [];

// ---- projectiles, yours and theirs
const solidGeo = { rock: geo.rock, stone: mergeParts([[geo.rock, '#8a7458', { flat: 1 }]]), spikeE: mergeParts([[geo.spike, '#86705a', { s: [.36, 1, .36], flat: 1 }], [geo.spike, '#a08a6c', { p: [.28, 0, .1], r: [0, 0, -.35], s: [.22, .6, .22], flat: 1 }], [geo.spike, '#6f5c4a', { p: [-.25, 0, -.1], r: [.2, 0, .4], s: [.2, .55, .2], flat: 1 }]]),
  crow: mergeParts([[geo.blob, '#1c1030', { s: [.13, .13, .32] }], [tri([0, .05, .1, .6, .25, 0, 0, .05, -.2]), '#3a1f60', { g: .3 }], [tri([0, .05, .1, 0, .05, -.2, -.6, .25, 0]), '#3a1f60', { g: .3 }], [geo.ball, '#ff3f9a', { p: [0, .06, .28], s: .06, g: 5 }]]),
  phoenix: mergeParts([[geo.blob, '#ff8a2a', { s: [.24, .24, .6], g: 1.6 }], [geo.ball, '#ffe08a', { p: [0, .15, .55], s: .17, g: 2 }], [tri([0, .05, .35, 1.7, .6, -.3, 0, .05, -.4]), '#ff5a1a', { g: 1.8 }], [tri([0, .05, .35, 0, .05, -.4, -1.7, .6, -.3]), '#ff5a1a', { g: 1.8 }], [tri([.1, 0, -.4, .5, 0, -1.9, -.1, 0, -.4]), '#ffc23a', { g: 2 }], [tri([.1, 0, -.4, -.5, 0, -1.9, -.1, 0, -.4]), '#ffc23a', { g: 2 }]]) };
const solidMat = creatureMat({ rim: .5, tile: .9, bump: 1.2, side: THREE.DoubleSide });
const solid = (g, s = 1) => { if (iceGeo[g]) { const m = iceMesh(g); m.scale.setScalar(s); return m; } const m = new THREE.Mesh(solidGeo[g], solidMat); m.scale.setScalar(s); m.castShadow = true; return m; };
// {pos, dir, speed, dmg, sch, r, foe, life, home, pierce, aoe, st, push, lift, grav, body, onHit}
function shoot(o) {
  const s = { life: 3, r: .25, t: 0, seen: new Set(), ...o }; s.vel = o.dir.clone().normalize().multiplyScalar(o.speed);
  s.mesh = o.body ? solid(o.body, o.r * (o.bs || 1.4)) : boltMesh(s); if (!o.body) s.mesh.scale.setScalar(s.r * (s.mesh.userData.k || 1));
  s.mesh.position.copy(s.pos); scene.add(s.mesh); shots.push(s); return s;
}
const killMesh = m => { m.parent?.remove(m); if (m.material.userData.own) m.material.dispose(); };
function stepShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.t += dt; let end = s.t > s.life;
    if (s.home && !s.foe) { if (!s.to || s.to.dead || s.seen.has(s.to)) s.to = near(s.pos, 24).filter(f => !s.seen.has(f)).sort((a, b) => a.hp - b.hp)[0]; if (s.to && s.t > .12) { const d = mid(s.to).sub(s.pos).normalize().multiplyScalar(s.speed); s.vel.lerp(d, Math.min(1, dt * s.home)).setLength(s.speed); } }
    if (s.grav) s.vel.y -= s.grav * dt;
    s.pos.addScaledVector(s.vel, dt); s.mesh.position.copy(s.pos);
    if (s.body && s.roll) s.mesh.rotation.x += dt * 9; else s.mesh.lookAt(s.pos.clone().add(s.vel));
    if (Math.random() < dt * 60) puff(s.sch, s.pos, s.r > .5 ? 2 : 1, .8, { spread: s.r * .6, size: s.foe ? .28 : undefined });
    const g = groundH(s.pos.x, s.pos.z); if (HALL.on && hallOut(s.pos)) end = 1;
    if (s.roll) { s.pos.y = g + s.r; if (!LAND.on && Math.hypot(s.pos.x, s.pos.z) > 42) end = 1; } else if (s.pos.y < g + .05) { s.pos.y = g + .05; end = 1; }
    if (s.foe) {
      const d = player.pos.clone().add(v3(0, -.5, 0)).distanceTo(s.pos);
      if (player.fx.dome && d < 3.2) { if (player.fx.dome.reflect && s.by && !s.by.dead) { s.foe = 0; s.vel = mid(s.by).sub(s.pos).setLength(s.speed * 1.5); s.dmg *= 2; s.t = 0; s.speed *= 1.5; s.home = 6; s.to = s.by; } else end = 1; puff('light', s.pos, 8, 3); }
      else if (d < .75) { if (s.by?.K.duel) sting(s.sch, s.dmg, s.by); else hurtPlayer(s.dmg, s.by, s.sch); end = 1; }
      else for (const a of LAND.on ? [...allies, ...folk] : allies) if (!a.fly && Math.hypot(a.x - s.pos.x, a.z - s.pos.z) < .9 && s.pos.y < g + 3) { a.hp -= s.dmg; if (a.folk) a.ouch = .35; end = 1; break; }
      for (const w of walls) if (inWall(w, s.pos, .5)) end = 1; if (!end && clash(s)) end = 1;
    } else for (const e of foes) if (!e.dead && !s.seen.has(e) && mid(e).distanceTo(s.pos) < e.K.h * .42 * e.size + s.r + .15) {
      s.seen.add(e); hurt(e, s.dmg, s.sch, { st: s.st, push: s.push, lift: s.lift, from: { x: e.x - s.vel.x, z: e.z - s.vel.z } }); puff(s.sch, s.pos, 8, 3.5); s.onHit && s.onHit(e, s);
      if (!s.pierce) { end = 1; break; }
    }
    const hitP = s.t > .04 && !s.roll && propAt(s.pos, s.r * .4); if (hitP && !s.pierce) end = 1; if (s.roll || hitP && s.pierce) { const g = propAt(s.pos, s.r * .6); if (g && !s.seen.has(g)) { s.seen.add(g); strike(s.pos.clone(), .6 + s.r, s.sch, s.dmg, { clean: 1 }); } }
    if (held && s.foe && held.p.distanceTo(s.pos) < held.r + .4) end = 1;
    if (end) { if (!s.aoe) strike(s.pos.clone(), .55 + s.r, s.sch, s.dmg, { k: .8, push: s.push }); if (s.aoe) burst(s.pos, { sch: s.sch, r: s.aoe, dmg: s.dmg * .7, st: s.st, push: s.push, skip: s.seen }); else puff(s.sch, s.pos, 6, 2.5); s.onEnd && s.onEnd(s); flash(s.pos, SCHOOL[s.sch].c1, s.aoe ? 90 : 25); killMesh(s.mesh); shots.splice(i, 1); }
  }
}
// ---- area shapes
function burst(p, o) {
  const y = groundH(p.x, p.z), q = v3(p.x, Math.max(p.y || y, y), p.z), S = SCHOOL[o.sch];
  if (BLAST[o.sch]) BLAST[o.sch](q, o.r); else { shock(q, o.r, o.sch); if (!o.quiet) flare(q.clone().add(v3(0, .5, 0)), o.r * .55, o.sch); puff(o.sch, q.clone().add(v3(0, .4, 0)), Math.min(46, 12 + o.r * 6 | 0), o.r * 2.2, { spread: .4 }); } flash(q, S.c1, 60 + o.r * 25, .5);
  if (o.sch === 'earth') smoke(q, 5, '#8a7a68', o.r * .5);
  strike(q.clone(), o.r, o.sch, o.dmg, { push: o.push, lift: o.lift }); if (o.r > 3) { boom(.35); shake(.2); }
  for (const e of near(q, o.r)) if (!o.skip || !o.skip.has(e)) hurt(e, o.dmg, o.sch, { st: o.st, push: o.push, lift: o.lift, from: q });
}
// A patch of ground that keeps doing something.
function zone(p, o) {
  const [c1, c2] = colors(o.sch), z = { x: p.x, z: p.z, t: 0, k: 0, every: .5, ...o };
  const skin = { fire: () => skinMat('lava'), ice: () => skinMat('ice'), water: () => waterMat(o.twist ? 'whirl' : 'pool'), air: () => windMat('disc') }[o.sch]; z.m = decal(skin ? skin() : 'pool', p, o.r, c1, c2, { solid: o.dark || 0 }); z.m2 = decal('rune', p, o.r, c1, c2); scene.add(z.m, z.m2); zones.push(z);
  if (skin) { z.skin = 1; if (o.sch === 'fire') for (let i = 0; i < 7; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / 7) * o.r * .8, q = v3(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r); q.y = groundH(q.x, q.z) - .05; hearth(z, q, rand(.35, .75)); } }
  if (o.twist) { const tm = () => o.sch === 'water' ? waterMat('twist') : o.sch === 'air' ? windMat('twist') : 'twist'; z.tw = fxMesh(tm(), fxGeo.twist, c1, c2, { solid: .25 }); z.tw2 = fxMesh(tm(), fxGeo.twist, c1, c2, { solid: .25 }); scene.add(z.tw, z.tw2); }
  return z;
}
function stepZones(dt) {
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i]; z.t += dt; z.k += dt; const a = smooth(0, .3, z.t) * smooth(z.time, z.time - .6, z.t), here = near(z, z.r);
    if (z.vel) { z.x += z.vel.x * dt; z.z += z.vel.z * dt; const y = groundH(z.x, z.z); z.m.position.set(z.x, y, z.z); z.m2.position.set(z.x, y, z.z); if (!LAND.on && Math.hypot(z.x, z.z) > 36) z.vel.multiplyScalar(-1); }
    U(z.m, 0, a * (z.skin ? 1 : .8)); U(z.m2, 0, a * (z.sch === 'air' ? 0 : z.skin ? .16 * smooth(1.2, .3, z.t) : .8));
    if (z.tw) [z.tw, z.tw2].forEach((m, j) => { m.position.set(z.x, groundH(z.x, z.z), z.z); const w = z.sch === 'water' ? .42 : 1; m.scale.set(z.r * w * (j ? .6 : .9), z.twist * (j ? .85 : 1) * (w < 1 ? 1.9 : 1), z.r * w * (j ? .6 : .9)); m.rotation.y = z.t * (j ? -7 : 5); U(m, 0, a); });
    if (z.tw && z.sch === 'air' && dt) twister(z, dt);
    if (z.pull) drag(z, z.pull, dt); if (z.pull) for (const e of near(z, z.r * 1.7)) if (!e.K.boss) { const dx = z.x - e.x, dz = z.z - e.z, L = Math.hypot(dx, dz) || 1; if (L > .5) { e.x += dx / L * z.pull * dt; e.z += dz / L * z.pull * dt; e.x += dz / L * z.pull * .5 * dt; e.z -= dx / L * z.pull * .5 * dt; } }
    if (z.fxr) for (let n = z.fxr * dt; n > 0; n--) if (n > 1 || Math.random() < n) { const r = Math.sqrt(Math.random()) * z.r, an = rand(TAU), q = v3(z.x + Math.cos(an) * r, 0, z.z + Math.sin(an) * r); q.y = groundH(q.x, q.z) + .1; if (z.fall) { q.y += 7; P(q, v3(.6, -15, 0), { type: 6, grav: 4, life: .44, size: .1, end: 1, b: .7, mode: .5, col: '#dcebf2' }); if (Math.random() < .22) { q.y -= 7; spr('splash', q, { size: rand(.14, .26), life: .4, a: .8 }); } } else if (z.sch === 'ice') { if (Math.random() < .5) vapour(q, 1, .5, .16); } else puff(z.sch, q, 1, .6, { v: v3(0, z.sch === 'water' ? 3 : 1.6, 0), grav: -.6 }); }
    if (z.k >= z.every) { z.k = 0; strike(v3(z.x, groundH(z.x, z.z), z.z), z.r * smooth(0, 1, z.t) * .95 + .2, z.sch, z.dmg && !z.calm ? z.dmg * .5 : 0, { k: .9 }); for (const e of here) hurt(e, z.dmg || 0, z.sch, { st: z.st, lift: z.lift, dot: z.calm }), !z.dmg && z.st && stList(e, z.st); if (z.tick) z.tick(z, here); if (z.heal && Math.hypot(player.pos.x - z.x, player.pos.z - z.z) < z.r) heal(z.heal); }
    if (z.t > z.time) { z.end && z.end(z); for (const m of [z.m, z.m2, z.tw, z.tw2]) if (m) { killMesh(m); if (m.userData.own) m.geometry.dispose(); } zones.splice(i, 1); }
  }
}
const stList = (e, st) => { for (let i = 0; i < st.length; i += 2) give(e, st[i], st[i + 1]); };
// A wall across your line of sight. Foes and their bolts can't cross it.
function wall(c, o) {
  const p = c.tgt ? foot(c.tgt).lerp(c.feet, .45) : c.feet.clone().addScaledVector(c.flat, 5.5), L = o.len || 9, yaw = Math.atan2(c.flat.x, c.flat.z), side = v3(Math.cos(yaw), 0, -Math.sin(yaw)), g = new THREE.Group(), w = { x: p.x, z: p.z, yaw, side, nx: Math.sin(yaw), nz: Math.cos(yaw), L, t: 0, k: 0, ...o, g };
  if (o.solid) for (let i = 0; i < 9; i++) for (const row of [0, 1]) { const u = (i / 8 - .5) * L, m = solid(o.solid, 1); const x = p.x + side.x * u + w.nx * row * .5, z = p.z + side.z * u + w.nz * row * .5; m.position.set(x, groundH(x, z) - .1, z); m.rotation.set(rand(-.12, .12), rand(TAU), rand(-.12, .12)); m.userData.h = rand(2, 3.1); g.add(m); }
  else if (o.sch === 'fire') for (let i = 0; i < 17; i++) { const u = (i / 16 - .5) * L, f = (i % 2 - .5) * .7, q = v3(p.x + side.x * u + w.nx * f, 0, p.z + side.z * u + w.nz * f); q.y = groundH(q.x, q.z) - .15; hearth(w, q, rand(1.35, 1.95)); }
  else { const n = 24, pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) for (const j of [0, 1]) { const u = (i / n - .5) * L, x = p.x + side.x * u, z = p.z + side.z * u; pos.push(x, groundH(x, z) - .1 + j * 3.4, z); uv.push(i / n, j); if (i < n && !j) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge.computeVertexNormals(); const m = fxMesh('wall', ge, ...colors(o.sch)); m.userData.own = true; g.add(m); }
  scene.add(g); walls.push(w); for (let i = 0; i < 7; i++) strike(p.clone().addScaledVector(side, (i / 6 - .5) * L), 1.1, o.sch, o.dmg || 0); flash(p, SCHOOL[o.sch].c1, 90, .6); for (let i = 0; i < 9; i++) puff(o.sch, p.clone().addScaledVector(side, (i / 8 - .5) * L), 3, 3); if (o.solid) { boom(.3); shake(.2); }
}
const local = (w, p) => [(p.x - w.x) * w.side.x + (p.z - w.z) * w.side.z, (p.x - w.x) * w.nx + (p.z - w.z) * w.nz];
const inWall = (w, p, d) => { const [u, v] = local(w, p); return Math.abs(u) < w.L / 2 && Math.abs(v) < d && p.y < groundH(p.x, p.z) + 3.4; };
function blockAt(w, e) {
  const [u, v] = local(w, e), R = .55 + e.K.r; if (Math.abs(u) > w.L / 2 + .3 || Math.abs(v) > R || e.K.boss) return;
  const s = v < 0 ? -1 : 1; e.x += w.nx * (s * R - v); e.z += w.nz * (s * R - v); if (!e.wt || e.wt < time.value) { e.wt = time.value + .5; hurt(e, w.dmg || 0, w.sch, { st: w.st, push: 3, from: { x: e.x - w.nx * s, z: e.z - w.nz * s } }); }
}
function stepWalls(dt) {
  for (let i = walls.length - 1; i >= 0; i--) { const w = walls[i]; w.t += dt; const a = smooth(0, .25, w.t) * smooth(w.time, w.time - .5, w.t); for (const m of w.g.children) if (m.userData.h) m.scale.set(1.5, m.userData.h * a + .01, 1.5); else U(m, 0, a); if (!w.solid && Math.random() < dt * 30) puff(w.sch, v3(w.x, groundH(w.x, w.z) + rand(2), w.z).addScaledVector(w.side, rand(-.5, .5) * w.L), 1, .8); if (w.t > w.time) { w.g.children.forEach(m => { if (m.userData.own) m.geometry.dispose(); if (m.material.userData.own) m.material.dispose(); }); scene.remove(w.g); walls.splice(i, 1); } }
}
// Things that last while you keep looking: breath and beams.
function cone(c, o) {
  let k = 0; const S = SCHOOL[o.sch];
  fx(null, o.time || 1, (_, dt) => {
    if (!dt) return; const a = aimNow(c.tgt); for (let i = 0; i < 4; i++) puff(o.sch, a.o, 1, 1, { spread: .08, v: a.d.clone().add(rndDir(o.wide || .3)).multiplyScalar(rand(11, 17)), life: .65, size: S.p.size * 1.7, grav: 0, end: 1.6, drag: 1 });
    if ((k -= dt) <= 0) { k = .16; flash(a.o, S.c1, 30, .2); for (let u = 2.5; u < (o.len || 10); u += 2.2) { const q = a.o.clone().addScaledVector(a.d, u); strike(q, .5 + u * .14, o.sch, o.dmg, { push: o.push }); q.y = groundH(q.x, q.z); mark(o.sch, q.x, q.z, .4 + u * .13, .9); } for (const e of foes) if (!e.dead) { const v = mid(e).sub(a.o), L = v.length(); if (L < (o.len || 10) && v.normalize().dot(a.d) > (o.cos || .8)) hurt(e, o.dmg, o.sch, { st: o.st, push: o.push, from: player.pos }); } }
  });
}
function beam(c, o) {
  const m = fxMesh(o.sch === 'water' ? waterMat('jet') : 'beam', o.sch === 'water' ? jetGeo : fxGeo.beam, ...colors(o.sch)), m2 = fxMesh('beam', fxGeo.beam, ...colors(o.sch)); m.frustumCulled = m2.frustumCulled = false; const g = new THREE.Group(); g.add(m, m2); let k = 0;
  fx(g, o.time || .9, (t, dt) => {
    const a = aimNow(c.tgt), L = o.len || 30; let end = L; for (const e of foes) if (!e.dead) { const v = mid(e).sub(a.o), u = v.dot(a.d); if (u > 0 && u < end && v.addScaledVector(a.d, -u).length() < e.K.h * .4 + (o.w || .2) && !o.pierce) end = u; }
    let prp = null; for (let u = .8; u < end; u += .45) { const q = a.o.clone().addScaledVector(a.d, u); if (q.y < groundH(q.x, q.z) || (prp = propAt(q, .05))) { end = u; break; } }
    g.position.copy(a.o); g.lookAt(a.o.clone().add(a.d)); const w = (o.w || .2) * (o.sch === 'water' ? 1.5 : 1) * Math.sin(Math.PI * clamp(t * 1.1, .04, 1)); m.scale.set(w, w, end); m2.scale.set(w * 1.7, w * 1.7, end); U(m, 0, o.sch === 'water' ? 1 : .8); U(m2, 0, o.sch === 'water' ? 0 : .18); const tip = a.o.clone().addScaledVector(a.d, end); if (dt) puff(o.sch, tip, 2, 4);
    if (dt && (k -= dt) <= 0) { k = .13; flash(tip, SCHOOL[o.sch].c1, 50, .25); strike(tip.clone(), .7, o.sch, o.dmg, { push: o.push }); for (const e of foes) if (!e.dead) { const v = mid(e).sub(a.o), u = v.dot(a.d); if (u > 0 && u < end + .6 && v.addScaledVector(a.d, -u).length() < e.K.h * .4 + (o.w || .2)) { hurt(e, o.dmg, o.sch, { st: o.st, push: o.push, from: player.pos }); o.leech && heal(o.leech); } } }
  });
}
function sweep(c, o) { // one wide slash in front of you
  const N = 30, pos = [], uv = [], idx = [], R = o.r || 6, A = o.ang || 2.4; for (let i = 0; i <= N; i++) for (const j of [0, 1]) { const a = (i / N - .5) * A, r = R * (j ? 1 : .45); pos.push(Math.sin(a) * r, 0, -Math.cos(a) * r); uv.push(o.flip ? 1 - i / N : i / N, j); if (i < N && !j) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (o.sch === 'air') for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * A, d = c.flat.clone().applyAxisAngle(v3(0, 1, 0), a), g = c.feet.clone().addScaledVector(d, R * rand(.4, .7)); g.y = groundH(g.x, g.z) + .25; powder(g, 1, R * .13, d.multiplyScalar(R * .9).setY(1), { a: .4, life: .9 }); flecks(g, 4, () => d.clone().multiplyScalar(rand(.6, 1.4)).setY(rand(1, 4)), { leaf: .25, spread: .6 }); }
  if (o.sch === 'air') for (let i = 0; i < 22; i++) { const r = R * rand(.55, 1), h = rand(-.35, .35), L = rand(.22, .34), s = o.flip ? -1 : 1, q = c.feet.clone().add(v3(0, 1.1 + h, 0)), a0 = Math.atan2(c.flat.x, c.flat.z); wisp(t => { const a = a0 - (t / L - .5) * A * s, k = r * (1 + t * .5); return v3(q.x + Math.sin(a) * k, q.y + h * t, q.z + Math.cos(a) * k); }, { life: L, len: .2, w: rand(.06, .2), a: rand(.5, .85) }); }
  const m = fxMesh(o.sch === 'air' ? windMat('slash') : 'slash', g, ...colors(o.sch)); m.userData.own = true; m.position.copy(c.feet).add(v3(0, 1.1, 0)); m.rotation.set(0, Math.atan2(-c.flat.x, -c.flat.z), rand(-.12, .12), 'YXZ'); fx(m, .42, k => U(m, k, BLAST[o.sch] ? .3 : 1)); flash(m.position.clone().addScaledVector(c.flat, 3), SCHOOL[o.sch].c1, 80);
  for (let i = 0; i < 26; i++) { const a = (i / 25 - .5) * A, d = c.flat.clone().applyAxisAngle(v3(0, 1, 0), a); puff(o.sch, m.position.clone().addScaledVector(d, R * .85), 1, 1, { v: d.multiplyScalar(4) }); }
  for (let i = 0; i < 9; i++) for (const u of [.55, .95]) { const d = c.flat.clone().applyAxisAngle(v3(0, 1, 0), (i / 8 - .5) * A), q = c.feet.clone().addScaledVector(d, R * u); q.y = groundH(q.x, q.z) + .6; strike(q, R * .16, o.sch, o.dmg * .5, { push: o.push, lift: o.lift }); }
  for (const e of near(c.feet, R)) if (v3(e.x - c.feet.x, 0, e.z - c.feet.z).normalize().dot(c.flat) > Math.cos(A / 2)) hurt(e, o.dmg, o.sch, { st: o.st, push: o.push, lift: o.lift, from: c.feet });
}
function rain(p, o) { // n things fall in a circle; with a target, they seek foes
  for (let i = 0; i < o.n; i++) later(() => { if (game.mode === 'menu') return; const e = pick(near(p, o.r)), a = rand(TAU), r = Math.sqrt(Math.random()) * o.r, x = e && Math.random() < .6 ? e.x + rand(-1, 1) : p.x + Math.cos(a) * r, z = e && Math.random() < .6 ? e.z + rand(-1, 1) : p.z + Math.sin(a) * r, H = 15; shoot({ pos: v3(x + 4, groundH(x, z) + H, z + 3), dir: v3(-4, -H, -3), speed: o.speed || 24, sch: o.sch, dmg: o.dmg, r: o.size || .35, aoe: o.aoe || 1.8, body: o.body, st: o.st, push: o.push, life: 2 }); }, i * (o.gap || 130));
}
function spikes(p, o) { // spikes thrust up along a line or in a ring
  const n = o.n || 9; for (let i = 0; i < n; i++) later(() => { const q = o.dir ? p.clone().addScaledVector(o.dir, 1.6 + i * 1.5) : p.clone().add(v3(Math.cos(i * 2.4) * Math.sqrt(i / n) * o.r, 0, Math.sin(i * 2.4) * Math.sqrt(i / n) * o.r)); q.y = groundH(q.x, q.z); const m = solid(o.sch === 'ice' ? 'spikeI' : 'spikeE'); m.position.copy(q).y -= .1; m.rotation.y = rand(TAU); const h = rand(1.4, 2.4); fx(m, 1.5, k => m.scale.set(1.3, h * smooth(0, .08, k) * smooth(1, .75, k) + .01, 1.3)); puff(o.sch, q, 5, 4); strike(q.clone(), 1.1, o.sch, o.dmg * .6, { lift: o.lift }); for (const e of near(q, 1.5)) if (!e.spk || e.spk < time.value) { e.spk = time.value + .35; hurt(e, o.dmg, o.sch, { st: o.st, lift: o.lift }); } }, i * (o.dir ? 45 : 18));
  boom(.35); shake(.25);
}
function sky2ground(e, sch, dmg, st) { const p = e.K ? foot(e) : e; lightning(v3(p.x + rand(-3, 3), 26, p.z + rand(-3, 3)), v3(p.x, groundH(p.x, p.z), p.z), sch, .13, .35); burst(p, { sch, r: 2.2, dmg, st, quiet: 1 }); }
function propAlong(o, d, L) { for (let u = .8; u < L; u += .5) { const q = o.clone().addScaledVector(d, u); if (q.y < groundH(q.x, q.z)) return q; if (propAt(q, .1)) return q; } return null; }
const everyone = f => { for (const e of foes) if (!e.dead) f(e); };
// ---- effects on you
function buff(k, t, o = {}) { const old = player.fx[k]; old?.off?.(); player.fx[k] = { t, max: t, ...o }; }
function dome(sch, t, o) { const m = fxMesh(sch === 'air' ? windMat('dome') : 'dome', fxGeo.dome, ...colors(sch)); fx(m, t, (k, dt) => { if (sch === 'air' && dt && Math.random() < dt * 9) { const L = rand(.9, 1.5), a0 = rand(TAU), tilt = rand(-1.1, 1.1), sp = rand(1.8, 3); wisp(s => { const a = a0 + sp * s, y = Math.sin(a) * tilt; return v3(player.pos.x + Math.cos(a) * 2.9, player.pos.y - .3 + y * 1.6, player.pos.z + Math.sin(a) * 2.9 * Math.cos(tilt * .6)); }, { life: L, len: .4, w: rand(.05, .12), a: .4 }); } m.position.copy(player.pos).y -= .6; m.scale.setScalar(3 * smooth(0, .04, k)); U(m, 0, smooth(1, .9, k) * .8); }); buff('dome', t, o); }
function dash(dir, d, t = .22) { buff('dash', t, { v: dir.clone().setY(0).normalize().multiplyScalar(d / t) }); camera.userData.kick = 7; }
function orbit(sch, n, t, dmg, body) { // blades or embers that circle you
  const ms = Array.from({ length: n }, () => body ? solid(body, .5) : fxMesh('orb', fxGeo.orb, ...colors(sch))), g = new THREE.Group(); g.add(...ms); let k = 0;
  fx(g, t, (q, dt) => { ms.forEach((m, i) => { const a = i / n * TAU + time.value * 4; m.position.set(player.pos.x + Math.cos(a) * 2.6, player.pos.y - .5 + Math.sin(a * 2) * .2, player.pos.z + Math.sin(a) * 2.6); if (!body) m.scale.setScalar(.2); else m.rotation.y = -a; if (sch === 'air' && !body) m.visible = false; else if (dt && Math.random() < .3) puff(sch, m.position, 1, .6); }); if (sch === 'air' && dt) for (let q = chance(dt * 26); q > 0; q--) { const a0 = rand(TAU), r = rand(2.1, 3), h = rand(-1.1, .5), L = rand(.4, .7), tl = rand(-.5, .5); wisp(s => { const a = a0 - s * 8; return v3(player.pos.x + Math.cos(a) * r, player.pos.y - .3 + h + Math.sin(a) * tl, player.pos.z + Math.sin(a) * r); }, { life: L, len: .22, w: rand(.05, .16), a: rand(.4, .8) }); if (Math.random() < .5) { const a = rand(TAU); flecks(v3(player.pos.x + Math.cos(a) * 2.6, player.pos.y - .6, player.pos.z + Math.sin(a) * 2.6), 1, () => v3(Math.sin(a) * 9, .6, -Math.cos(a) * 9), { leaf: .3 }); } } if (dt && (k -= dt) < 0) { k = .3; for (const e of near(player.pos, 3.4)) hurt(e, dmg, sch, { push: 5, from: player.pos }); } });
}

// ---- summons
const PETS = {
  wolf: { hp: 70, sp: 6.4, dmg: 13, cd: .8, reach: 1.7, time: 24 }, golem: { hp: 240, sp: 2.2, dmg: 26, cd: 1.7, reach: 2.4, time: 26, taunt: 1, slam: 1 }, treant: { hp: 160, sp: 1.8, dmg: 16, cd: 1.6, reach: 2.8, time: 26, st: ['root', 2.5], slam: 1 },
  hawk: { hp: 1, sp: 12, dmg: 14, cd: 1.1, reach: 1.6, time: 22, fly: 3.2, sch: 'storm', st: ['stun', .4] }, imp: { hp: 45, sp: 3.6, dmg: 10, cd: .9, reach: 14, time: 24, shot: 'fire', st: ['burn', 3] },
  stag: { hp: 90, sp: 4, dmg: 0, cd: 2, reach: 0, time: 22, heal: 6 }, totem: { hp: 80, sp: 0, dmg: 11, cd: .7, reach: 15, time: 20, shot: 'summon' }, dragon: { hp: 1, sp: 9, dmg: 15, cd: .14, reach: 13, time: 13, fly: 6.5, breath: 1 }, mirror: { hp: 40, sp: 0, dmg: 0, cd: 9, reach: 0, time: 10, taunt: 1, end: 1 },
};
function summon(kind, p, n = 1) {
  if (allies.length > 9) allies[0].t = 99;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, D = PETS[kind], m = makeModel(kind === 'mirror' ? 'hexer' : kind), s = { kind, D, m, x: p.x + (n > 1 ? Math.cos(a) * 1.5 : 0), z: p.z + (n > 1 ? Math.sin(a) * 1.5 : 0), hp: D.hp, t: 0, cd: .5, face: 0, fly: D.fly || 0, taunt: D.taunt }; m.mat.u.uDis.value = 1; m.mat.u.uDisC.value.set('#3dffa0'); if (kind === 'mirror') { m.mat.u.uTint.value.set('#7ad8ff'); m.mat.u.uTintA.value = .75; } scene.add(m.root); allies.push(s); rune(s, 1.8, kind === 'mirror' ? 'alter' : 'summon', 1.3); pillar(v3(s.x, groundH(s.x, s.z), s.z), 1.2, 5, 'summon'); }
}
function stepAllies(dt) {
  for (let i = allies.length - 1; i >= 0; i--) {
    const a = allies[i], D = a.D, u = a.m.mat.u; a.t += dt; a.cd -= dt; a.lunge = Math.max(0, (a.lunge || 0) - dt); let sp = 0;
    const list = foes.filter(f => !f.dead), e = target && !target.dead ? target : list.sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0];
    const to = D.heal ? { x: player.pos.x + 2.5, z: player.pos.z + 1.5 } : e || { x: player.pos.x + Math.cos(i * 2) * 3, z: player.pos.z + Math.sin(i * 2) * 3 }; let dx = to.x - a.x, dz = to.z - a.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const stop = D.heal || !e ? 1 : D.shot ? 9 : D.breath ? 7 : D.reach * .8;
    if (a.fly) { a.vx = lerp(a.vx || 0, dx * D.sp, dt * 1.7); a.vz = lerp(a.vz || 0, dz * D.sp, dt * 1.7); a.x += a.vx * dt; a.z += a.vz * dt; a.face += angDiff(Math.atan2(a.vx, a.vz), a.face) * Math.min(1, dt * 5); const w = !D.breath && e && d < 5 ? 1.2 : a.fly; a.h = lerp(a.h ?? a.fly, w, dt * 3); }
    else { if (d > stop && D.sp) { a.x += dx * D.sp * dt; a.z += dz * D.sp * dt; sp = D.sp; } if (d > .5) a.face += angDiff(Math.atan2(dx, dz), a.face) * Math.min(1, dt * 8); keepOut(a, .4, 39); }
    const y = groundH(a.x, a.z) + (a.h || 0), pos = v3(a.x, y + 1.2, a.z);
    if (D.heal && a.cd < 0) { a.cd = D.cd; heal(D.heal); for (const f of near(a, 13)) if (f.K.blink) { hurt(f, 12, 'light'); lightning(pos, mid(f), 'light', .04, .4); } lightning(pos, player.pos.clone().add(v3(0, -.4, 0)), 'light', .03, .5); puff('light', pos, 8, 1.5); }
    else if (e && a.cd < 0 && d < D.reach + e.K.r && a.t > .6) {
      a.cd = D.cd; a.lunge = .25;
      if (D.shot) { const o = pos.clone().add(v3(0, .4, 0)); shoot({ pos: o, dir: mid(e).sub(o), speed: 20, sch: D.shot, dmg: D.dmg, r: .2, st: D.st }); }
      else if (D.breath) { const o = v3(a.x + Math.sin(a.face) * 2.8, y + .7, a.z + Math.cos(a.face) * 2.8), v = mid(e).sub(o).normalize(); for (let n = 0; n < 9; n++) puff('fire', o, 1, 1, { v: v.clone().add(rndDir(.16)).multiplyScalar(rand(12, 18)), life: .7, size: 1.1, grav: 0, end: 1.8 }); flash(o, '#ff8a2a', 70, .2); for (const f of near(e, 2.6)) hurt(f, D.dmg * .55, 'fire', { st: ['burn', 3] }); }
      else if (D.slam) burst(foot(e), { sch: 'summon', r: 2.4, dmg: D.dmg, st: D.st, push: 5 }); else { hurt(e, D.dmg, D.sch || 'summon', { st: D.st }); puff(D.sch || 'summon', mid(e), 7, 3); if (a.fly) { a.vx *= 1.6; a.vz *= 1.6; } }
    }
    const left = D.time - a.t; u.uDis.value = a.t < .7 ? 1 - a.t / .7 : left < .7 ? 1 - Math.max(0, left) / .7 : 0;
    const r = a.m.root; r.position.set(a.x, y + a.m.hover, a.z); r.rotation.y = a.face; r.scale.setScalar(D.breath ? 1.35 : 1); pose(a.m, time.value, sp, a.lunge * -2); if (a.kind === 'totem') { a.m.parts.body.rotation.y = time.value * 1.5; } if (Math.random() < dt * 5) puff('summon', pos, 1, .6, { size: .12 });
    if (a.hp <= 0 || left <= 0) { if (D.end) burst(a, { sch: 'alter', r: 3.4, dmg: 22, st: ['stun', 1] }); puff('summon', pos, 18, 3); scene.remove(r); a.m.mat.dispose(); allies.splice(i, 1); }
  }
}

// ---- the hundred. Ten schools, ten gestures each.
// Gesture keys: T tap a foe · G tap the ground · eight swipe directions.
const GEST = ['T', 'G', 'U', 'UR', 'R', 'DR', 'D', 'DL', 'L', 'UL'];
const GNAME = { T: 'Quick press', G: 'Press and hold', U: 'Slide up', UR: 'Slide up-right', R: 'Slide right', DR: 'Slide down-right', D: 'Slide down', DL: 'Slide down-left', L: 'Slide left', UL: 'Slide up-left' };
// Focused on a target it is one strong hit; with no target it fans out and each hit is weaker.
const fire = (c, o) => { const n = (o.n || 1) * (c.tgt ? 1 : o.wide || 3), sp = o.spread || .13; for (let i = 0; i < n; i++) { const d = c.dir.clone().applyAxisAngle(v3(0, 1, 0), (i - (n - 1) / 2) * sp); shoot({ pos: c.o.clone(), dir: d, speed: 26, sch: c.s, r: .22, ...o, n: 0, dmg: o.dmg * (c.tgt || o.wide === 1 ? 1 : .55), home: o.home ?? (c.tgt ? 5 : 0), to: c.tgt }); } };
const B = c => c.tgt ? 1 : 1.3; // broad casts cover more ground
const SPELLS = {
  fire: {
    T: ['Ember Bolt', 'A quick bolt that sets a foe alight.', 4, c => fire(c, { dmg: 13, st: ['burn', 3] })],
    G: ['Flame Burst', 'Fire erupts where you tap.', 12, c => burst(c.pt, { sch: 'fire', r: 3.4, dmg: 17, st: ['burn', 4], push: 6 })],
    U: ['Fireball', 'A heavy ball of fire that explodes.', 16, c => fire(c, { dmg: 32, r: .5, aoe: 4, speed: 21, wide: 1, st: ['burn', 4], push: 9 })],
    UR: ['Phoenix', 'A firebird that hunts foe after foe.', 24, c => fire(c, { dmg: 24, r: .7, body: 'phoenix', bs: 1.2, speed: 15, home: 4, pierce: 1, wide: 1, life: 6, st: ['burn', 4] })],
    R: ['Flame Whip', 'A burning lash across everything ahead.', 13, c => sweep(c, { sch: 'fire', dmg: 20, r: 7, st: ['burn', 3], push: 6 })],
    DR: ['Magma Pool', 'Molten ground that keeps burning.', 17, c => zone(c.pt, { sch: 'fire', r: 3.6 * B(c), time: 7, dmg: 6, st: ['burn', 2, 'slow', .6], fxr: 26, dark: .8 })],
    D: ['Cloak of Embers', 'Embers circle you and scorch attackers.', 16, c => orbit('fire', 6, 9, 7)],
    DL: ['Wall of Fire', 'A curtain of flame foes cannot cross.', 18, c => wall(c, { sch: 'fire', time: 8, dmg: 10, st: ['burn', 4] })],
    L: ["Dragon's Breath", 'Breathe fire wherever you look.', 18, c => cone(c, { sch: 'fire', dmg: 7, st: ['burn', 3], len: 11, time: 1.2 })],
    UL: ['Meteor Shower', 'Burning rock falls from the sky.', 38, c => rain(c.pt, { sch: 'fire', n: 12, r: 7 * B(c), dmg: 22, size: .65, body: 'stone', aoe: 2.8, st: ['burn', 4], push: 7 })],
  },
  water: {
    T: ['Water Dart', 'Soaks a foe. Wet foes freeze and conduct.', 4, c => fire(c, { dmg: 11, st: ['wet', 7] })],
    G: ['Geyser', 'A jet of water hurls foes into the air.', 13, c => { pillar(c.pt, 1.8, 9, 'water', 1); burst(c.pt, { sch: 'water', r: 2.8, dmg: 13, lift: 11, st: ['wet', 7] }); }],
    U: ['Tidal Wave', 'A wall of water sweeps the field.', 22, c => tide(c)],
    UR: ['Rainstorm', 'Rain that soaks foes and mends you.', 18, c => zone(c.pt, { sch: 'water', r: 7 * B(c), time: 9, dmg: 2, calm: 1, st: ['wet', 6], fxr: 90, fall: 1, heal: 1.5 })],
    R: ['Riptide', 'Drags every foe ahead toward the centre.', 14, c => { sweep(c, { sch: 'water', r: 9, dmg: 12, st: ['wet', 6] }); zone(c.pt, { sch: 'water', r: 4, time: 1.4, dmg: 3, pull: 9, fxr: 30 }); }],
    DR: ['Whirlpool', 'A vortex that pulls foes in and holds them.', 19, c => zone(c.pt, { sch: 'water', r: 4.2 * B(c), time: 6, dmg: 5, pull: 5, st: ['wet', 6], twist: 2.2, fxr: 24 })],
    D: ['Healing Spring', 'Clear water closes your wounds.', 24, c => { heal(28); zone(c.feet, { sch: 'water', r: 3, time: 5, heal: 2, fxr: 30 }); }],
    DL: ['Veil of Mist', 'Fog blinds every foe inside it.', 15, c => { for (let i = 0; i < 5; i++) later(() => smoke(c.pt.clone().add(v3(rand(-3, 3), 1, rand(-3, 3))), 6, '#cfe4ea', 3.2, 2), i * 250); zone(c.pt, { sch: 'water', r: 6 * B(c), time: 5, st: ['blind', 2.5, 'wet', 5] }); }],
    L: ['Pressure Jet', 'A cutting stream that shoves foes back.', 15, c => beam(c, { sch: 'water', dmg: 6, w: .11, push: 4, st: ['wet', 6], time: 1.1 })],
    UL: ['Bubble Prison', 'Traps foes in floating bubbles.', 20, c => (c.tgt ? near(foot(c.tgt), 2.5) : c.front(16)).slice(0, 5).forEach(e => { hurt(e, 8, 'water'); give(e, 'bubble', 4.5); puff('water', mid(e), 14, 3); })],
  },
  earth: {
    T: ['Stone Shot', 'A fist-sized rock, thrown hard.', 4, c => fire(c, { dmg: 16, body: 'stone', r: .2, push: 6, speed: 30 })],
    G: ['Stone Spikes', 'Spikes thrust up from where you tap.', 13, c => spikes(c.pt, { sch: 'earth', r: 2.8, n: 9, dmg: 20, lift: 5 })],
    U: ['Boulder Roll', 'A boulder flattens all in its path.', 17, c => shoot({ pos: c.feet.clone().addScaledVector(c.flat, 1.5), dir: c.flat, speed: 15, sch: 'earth', dmg: 30, r: .95, bs: 1.05, body: 'stone', roll: 1, pierce: 1, push: 12, lift: 4, life: 3.2 })],
    UR: ['Rockfall', 'Rocks tumble onto a wide area.', 24, c => rain(c.pt, { sch: 'earth', n: 10, r: 5 * B(c), dmg: 18, size: .5, body: 'stone', aoe: 2, speed: 20, push: 5 })],
    R: ['Fissure', 'The ground splits in a line ahead.', 16, c => spikes(c.feet, { sch: 'earth', dir: c.flat, n: 12, dmg: 24, lift: 6 })],
    DR: ['Quicksand', 'Ground that swallows feet.', 14, c => zone(c.pt, { sch: 'earth', r: 4.6 * B(c), time: 7, dmg: 2, calm: 1, st: ['root', .8, 'slow', 1], fxr: 14, dark: .9 })],
    D: ['Stone Skin', 'Rock armour soaks up 45 damage.', 18, c => { shield('earth', 45); }],
    DL: ['Rampart', 'Raise a wall of rock.', 15, c => wall(c, { sch: 'earth', time: 10, solid: 'spikeE', dmg: 6 })],
    L: ['Petrify', 'Turns foes ahead to stone. Stone shatters.', 20, c => { sweep(c, { sch: 'earth', r: 9, ang: 1.4, dmg: 6, flip: 1 }); c.cone(9, .7).forEach(e => give(e, 'stone', 3.8)); }],
    UL: ['Earthquake', 'Every foe on the ground is thrown down.', 36, c => { shake(1); boom(.8); shock(c.feet, 30, 'earth', 1.2); for (let i = 0; i < 7; i++) later(() => { const a = rand(TAU), r = rand(5, 22); strike(v3(c.feet.x + Math.cos(a) * r, undefined, c.feet.z + Math.sin(a) * r).setY(groundH(c.feet.x + Math.cos(a) * r, c.feet.z + Math.sin(a) * r)), rand(2, 3.4), 'earth', 40, { lift: 8 }); }, i * 110); everyone(e => { if (!e.K.fly) { smoke(foot(e), 3, '#8a7a68', 1.3); hurt(e, 24, 'earth', { st: ['stun', 2.2], lift: 5 }); } }); }],
  },
  air: {
    T: ['Air Slice', 'A blade of wind, almost unseen.', 3, c => fire(c, { dmg: 11, speed: 38, pierce: 1, push: 4 })],
    G: ['Updraft', 'Flings foes skyward. The fall hurts too.', 12, c => { pillar(c.pt, 2.6, 11, 'air', .9); burst(c.pt, { sch: 'air', r: 3.2, dmg: 8, lift: 15 }); }],
    U: ['Gale Palm', 'A bending push that sends foes flying.', 13, c => { sweep(c, { sch: 'air', r: 10, ang: 1.5, dmg: 14, push: 24, lift: 5 }); cone(c, { sch: 'air', dmg: .5, time: .3, len: 9 }); }],
    UR: ['Tornado', 'A wandering twister that lifts foes.', 26, c => zone(c.pt, { sch: 'air', r: 2.8, time: 8, dmg: 6, every: .4, pull: 6, lift: 6, twist: 8, vel: c.flat.clone().multiplyScalar(2.6), fxr: 20 })],
    R: ['Crescent Winds', 'Three curved blades fan out.', 12, c => { sweep(c, { sch: 'air', r: 6, dmg: 9, push: 6 }); fire({ ...c, tgt: null }, { dmg: 22, n: 1, wide: 5, spread: .2, pierce: 1, speed: 30 }); }],
    DR: ['Still Air', 'A calm dome sends bolts back at their caster.', 18, c => dome('air', 7, { reflect: 1 })],
    D: ['Sky Leap', 'Leap high and crash down on foes.', 15, c => { player.vy = 11; buff('slam', 3); shock(c.feet, 3, 'air'); }],
    DL: ['Vacuum', 'Collapses the air and pulls foes together.', 14, c => zone(c.pt, { sch: 'air', r: 6 * B(c), time: 1.5, pull: 11, dmg: 2, twist: 2, end: z => burst(z, { sch: 'air', r: 3.5, dmg: 14, lift: 6 }) })],
    L: ['Wind Step', 'Dash on a gust and outrun harm.', 8, c => { dash(moveDir() || c.flat.clone().negate(), 8); buff('haste', 4); burst(c.feet, { sch: 'air', r: 3, dmg: 7, push: 14 }); }],
    UL: ['Cyclone Blades', 'Blades of wind whirl round you.', 24, c => { orbit('air', 8, 8, 9); buff('haste', 8); }],
  },
  storm: {
    T: ['Spark', 'A snap of current. Hits at once.', 4, c => zap(c, c.tgt, 12)],
    G: ['Thunderclap', 'A stunning crack of thunder.', 14, c => { sky2ground(c.pt, 'storm', 12); burst(c.pt, { sch: 'storm', r: 3.6, dmg: 7, st: ['stun', 1.4] }); }],
    U: ['Lightning Bolt', 'A straight, brutal bolt.', 17, c => { const L = c.o.clone().addScaledVector(c.dir, 30); strike(L.clone().lerp(c.o, .55), 1.2, 'storm', 30); { const g = propAlong(c.o, c.dir, 30); if (g) strike(g, 1, 'storm', 40); } lightning(c.o, L, 'storm', .16, .4); lightning(c.o, L, 'storm', .08, .3); flash(c.o.clone().addScaledVector(c.dir, 5), '#aab8ff', 200, .3); shake(.25); c.line(30, c.tgt ? .8 : 1.6).forEach(e => hurt(e, 32, 'storm', { st: ['stun', .5], push: 5, from: c.feet })); }],
    UR: ['Thunderstorm', 'A storm that picks its own victims.', 32, c => zone(c.pt, { sch: 'storm', r: 9 * B(c), time: 8, every: .55, fxr: 8, tick: (z, h) => { const e = pick(h); sky2ground(e || v3(z.x + rand(-6, 6), 0, z.z + rand(-6, 6)), 'storm', 17); } })],
    R: ['Chain Lightning', 'Leaps between as many as seven foes.', 18, c => chain(c, 7, 19)],
    DR: ['Static Field', 'A crackling trap that locks muscles.', 15, c => zone(c.pt, { sch: 'storm', r: 4 * B(c), time: 7, dmg: 4, st: ['stun', .28, 'slow', 1], every: .8, fxr: 20, tick: (z, h) => h.slice(0, 3).forEach(e => lightning(v3(z.x, groundH(z.x, z.z) + .2, z.z), mid(e), 'storm', .03)) })],
    D: ['Flash Step', 'Become lightning and reappear ahead.', 12, c => { const a = player.pos.clone(), d = moveDir() || c.flat; player.pos.addScaledVector(d, 9); keepOut(player.pos, .4, ARENA); lightning(a, player.pos.clone().add(v3(0, -.6, 0)), 'storm', .1, .5); burst(a, { sch: 'storm', r: 3, dmg: 15, st: ['stun', 1] }); camera.userData.kick = 10; }],
    DL: ['Storm Fence', 'A crackling barrier that stuns.', 17, c => wall(c, { sch: 'storm', time: 8, dmg: 9, st: ['stun', .9] })],
    L: ['Ball Lightning', 'A slow orb that shocks all it passes.', 20, c => orbZap(c)],
    UL: ['Wrath of the Sky', 'One bolt for every foe in sight.', 40, c => { shake(.7); [...foes].filter(e => !e.dead).forEach((e, i) => later(() => !e.dead && sky2ground(e, 'storm', 42, ['stun', 1.2]), i * 90)); }],
  },
  ice: {
    T: ['Ice Shard', 'A sliver of ice that chills.', 4, c => fire(c, { dmg: 12, body: 'shard', r: .2, bs: 1.1, st: ['chill', 3], speed: 32 })],
    G: ['Frost Nova', 'Ice spikes burst up and freeze foes.', 15, c => { spikes(c.pt, { sch: 'ice', r: 2.6, n: 8, dmg: 12 }); burst(c.pt, { sch: 'ice', r: 3.4, dmg: 6, st: ['freeze', 1.8] }); }],
    U: ['Glacial Lance', 'A great spear of ice pierces a line.', 17, c => fire(c, { dmg: 34, body: 'shard', r: .5, bs: 1.8, speed: 34, pierce: 1, wide: 1, st: ['chill', 4], push: 7 })],
    UR: ['Hailstorm', 'Hail the size of fists.', 24, c => rain(c.pt, { sch: 'ice', n: 18, r: 6 * B(c), dmg: 10, size: .28, body: 'shard', gap: 80, aoe: 1.5, st: ['chill', 3] })],
    R: ['Frozen Fan', 'A spread of nine razor shards.', 14, c => fire({ ...c, tgt: null }, { dmg: 24, body: 'shard', r: .2, bs: 1.1, wide: 9, spread: .11, speed: 30, st: ['chill', 3] })],
    DR: ['Black Ice', 'A slick sheet that leaves foes helpless.', 13, c => zone(c.pt, { sch: 'ice', r: 5 * B(c), time: 8, dmg: 1.5, calm: 1, st: ['chill', 1.5, 'slow', .8], fxr: 12 })],
    D: ['Frost Armour', 'Blocks 35 damage and freezes attackers.', 18, c => { shield('ice', 35); buff('thorns', 14); }],
    DL: ['Ice Wall', 'Raise a wall of frozen spikes.', 15, c => wall(c, { sch: 'ice', time: 9, solid: 'spikeI', dmg: 7, st: ['chill', 3] })],
    L: ['Blizzard Breath', 'Freezing wind wherever you look.', 18, c => { cone(c, { sch: 'ice', dmg: 5, st: ['chill', 3], len: 11, time: 1.2 }); later(() => c.cone(10, .75).forEach(e => give(e, 'freeze', 1.8)), 1100); }],
    UL: ['Absolute Zero', 'The whole field freezes solid.', 40, c => { shock(c.feet, 32, 'ice', 1.3); mark('ice', c.feet.x, c.feet.z, 26); game.wash('#1a5a8a'); everyone(e => hurt(e, 14, 'ice', { st: ['freeze', 4] })); }],
  },
  light: {
    T: ['Ray of Dawn', 'A clean line of light.', 4, c => { const e = c.tgt, d = e ? mid(e) : c.o.clone().addScaledVector(c.dir, 25); lightning(c.o, d, 'light', .04, .22); if (e) { hurt(e, 13, 'light'); puff('light', d, 8, 3); } }],
    G: ['Sunburst', 'A flash of daylight that dazzles.', 13, c => { pillar(c.pt, 2.4, 12, 'light', .9); burst(c.pt, { sch: 'light', r: 3.6, dmg: 17, st: ['blind', 2] }); }],
    U: ['Sunbeam', 'A steady beam burns through all.', 20, c => beam(c, { sch: 'light', dmg: 8, w: .17, pierce: 1, time: 1.2 })],
    UR: ['Falling Stars', 'Stars drop on the unlucky.', 28, c => rain(c.pt, { sch: 'light', n: 14, r: 7 * B(c), dmg: 16, size: .3, gap: 100, aoe: 1.9, speed: 28 })],
    R: ['Prism', 'Light splits into seven seeking rays.', 18, c => { for (let i = 0; i < 7; i++) shoot({ pos: c.o.clone(), dir: c.dir.clone().applyAxisAngle(v3(0, 1, 0), (i - 3) * .24).add(v3(0, .15, 0)), speed: 20, home: 3.5, sch: pick(['light', 'alter', 'air', 'water']), dmg: 8, r: .17 }); }],
    DR: ['Hallowed Ground', 'Heals you and harms them.', 20, c => zone(c.tgt ? c.pt : c.feet, { sch: 'light', r: 4.4, time: 8, dmg: 5, heal: 2.5, fxr: 26 })],
    D: ['Mend', 'Heal yourself at once.', 28, c => { heal(42); pillar(c.feet, 1.6, 6, 'light', 1); game.wash('#5a4a1a'); }],
    DL: ['Halo Ward', 'A dome that stops every bolt.', 17, c => dome('light', 9, {})],
    L: ['Blinding Flash', 'Foes ahead lose sight of you.', 12, c => { game.wash('#8a8260'); c.cone(18, .4).forEach(e => { hurt(e, 6, 'light'); give(e, 'blind', 4); }); }],
    UL: ['Daybreak', 'Dawn itself strikes every foe.', 40, c => { game.wash('#a08040'); shock(c.feet, 30, 'light', 1.2); mark('light', c.feet.x, c.feet.z, 30); everyone(e => { pillar(foot(e), 1.2, 14, 'light', 1); hurt(e, 34, 'light', { st: ['blind', 2] }); }); heal(12); }],
  },
  shadow: {
    T: ['Hex', 'A curse: the foe takes extra damage.', 4, c => fire(c, { dmg: 9, st: ['hex', 6] })],
    G: ['Dark Bloom', 'A black flower opens underfoot.', 13, c => { burst(c.pt, { sch: 'shadow', r: 3.6, dmg: 19, st: ['hex', 4] }); smoke(c.pt, 6, '#1c1030', 2); }],
    U: ['Void Orb', 'A hungry sphere that drags foes along.', 19, c => fire(c, { dmg: 28, r: .6, speed: 10, wide: 1, pierce: 1, life: 2.4, aoe: 4.5, home: 0, st: ['hex', 4] })],
    UR: ['Raven Flock', 'Eight ravens, each with a grudge.', 20, c => { for (let i = 0; i < 8; i++) later(() => shoot({ pos: c.o.clone().add(rndDir(.5)), dir: c.dir.clone().add(rndDir(.7)), speed: 15, home: 4, body: 'crow', r: .3, bs: 2.4, sch: 'shadow', dmg: 9, life: 5, to: c.tgt }), i * 70); }],
    R: ["Reaper's Scythe", 'A wide cut that feeds you.', 16, c => { sweep(c, { sch: 'shadow', r: 7, dmg: 24, push: 3 }); heal(c.cone(7, .3).length * 3); }],
    DR: ['Grasping Hands', 'Hands from below hold foes fast.', 15, c => zone(c.pt, { sch: 'shadow', r: 4.4 * B(c), time: 5, dmg: 4, st: ['root', 1], fxr: 24, dark: .9 })],
    D: ['Shadow Cloak', 'Vanish. Foes forget where you are.', 18, c => { buff('hidden', 5); smoke(c.feet.clone().add(v3(0, 1, 0)), 10, '#1c1030', 2); }],
    DL: ['Black Hole', 'Crushes everything toward one point.', 30, c => { const m = fxMesh('orb', fxGeo.orb, '#000000', '#7a2cff', { solid: 1 }), p = c.pt.clone().add(v3(0, 2, 0)); m.position.copy(p); fx(m, 3.6, k => m.scale.setScalar(1.1 * smooth(0, .15, k) * smooth(1, .93, k) + .01)); zone(c.pt, { sch: 'shadow', r: 5.5 * B(c), time: 3.6, pull: 9, dmg: 5, dark: 1, fxr: 30, twist: 2.4, end: z => burst(z, { sch: 'shadow', r: 5, dmg: 26, push: 14 }) }); }],
    L: ['Life Drain', 'Drink the life out of a foe.', 17, c => beam(c, { sch: 'shadow', dmg: 6, w: .1, leech: 1.6, time: 1.2 })],
    UL: ['Eclipse', 'Terror. Every foe flees.', 32, c => { game.wash('#2a0a5a'); shock(c.feet, 32, 'shadow', 1.4); everyone(e => { hurt(e, 14, 'shadow', { st: ['fear', 4.5, 'hex', 5] }); }); }],
  },
  summon: {
    T: ['Spirit Strike', 'A small spirit darts at a foe.', 4, c => fire(c, { dmg: 12, home: 8, speed: 20 })],
    G: ['Crystal Totem', 'Plants a crystal that shoots foes.', 18, c => summon('totem', c.pt)],
    U: ['Spirit Wolves', 'Two wolves run your foes down.', 24, c => summon('wolf', c.ahead(3), 2)],
    UR: ['Storm Hawk', 'A hawk dives with lightning in its claws.', 20, c => summon('hawk', c.ahead(3))],
    R: ['Fire Imps', 'Two imps lob embers for you.', 22, c => summon('imp', c.ahead(3), 2)],
    DR: ['Grove Treant', 'A walking tree that roots what it hits.', 26, c => summon('treant', c.ahead(4))],
    D: ['Stone Golem', 'A guardian that foes attack first.', 28, c => summon('golem', c.ahead(3))],
    DL: ['Aurora Stag', 'A gentle spirit of the northern lights. It heals you and scares wraiths away.', 24, c => summon('stag', c.ahead(3))],
    L: ['Firefly Swarm', 'A dozen lights sting on their own.', 18, c => { for (let i = 0; i < 12; i++) later(() => shoot({ pos: c.o.clone(), dir: c.dir.clone().add(rndDir(.9)), speed: 11, home: 5, sch: 'summon', dmg: 7, r: .1, life: 6 }), i * 60); }],
    UL: ['Emerald Phoenix', 'Call a phoenix of green fire. Stand back.', 48, c => { summon('dragon', c.ahead(-6)); shake(.6); boom(.7); game.wash('#0a5a3a'); }],
  },
  alter: {
    T: ['Shrink', 'A smaller foe hits softer and hurts more.', 5, c => fire(c, { dmg: 7, st: ['shrink', 7] })],
    G: ['Weightless', 'Gravity forgets everyone here.', 15, c => { rune(c.pt, 4, 'alter', 2); near(c.pt, 4).forEach(e => { hurt(e, 6, 'alter'); give(e, 'float', 3.5); }); puff('alter', c.pt, 24, 4); }],
    U: ['Banish', 'Sends foes to the far edge, dazed.', 16, c => c.pickSome(3).forEach(e => { hurt(e, 14, 'alter'); if (e.K.boss) return; puff('alter', mid(e), 20, 4); const a = Math.atan2(e.x - c.feet.x, e.z - c.feet.z); e.x = Math.sin(a) * 32; e.z = Math.max(-28, Math.cos(a) * 32); give(e, 'stun', 1.5); rune(e, 2, 'alter', 1); })],
    UR: ['Levitate', 'Lift foes, then let them drop.', 17, c => { for (const b of bodies) if (!b.fixed && b.r < 1.2 && Math.hypot(b.p.x - c.feet.x, b.p.z - c.feet.z) < 14) wake(b, 0, rand(6, 10), 0); c.pickSome(4).forEach(e => { give(e, 'float', 2.4); later(() => { if (!e.dead) hurt(e, 26, 'alter', { push: 0 }); }, 2500); puff('alter', mid(e), 12, 2); }); }],
    R: ['Midas Touch', 'Gold statues. They drop treasure.', 22, c => c.pickSome(3).forEach(e => { give(e, 'gold', 4.5); hurt(e, 10, 'alter'); })],
    DR: ['Time Warp', 'Everything but you slows to a crawl.', 26, c => { buff('slowtime', 6); shock(c.feet, 28, 'alter', 1.2); }],
    D: ['Mirror Image', 'Copies of you draw attacks, then burst.', 20, c => summon('mirror', c.feet, 3)],
    DL: ['Trade Places', 'Swap spots with a foe and stun it.', 10, c => { const e = c.pickSome(1)[0]; if (!e || e.K.boss) return; const p = foot(e); e.x = c.feet.x; e.z = c.feet.z; player.pos.x = p.x; player.pos.z = p.z; yaw += Math.PI; camera.userData.kick = 10; puff('alter', mid(e), 20, 4); burst(foot(e), { sch: 'alter', r: 3, dmg: 14, st: ['stun', 1.6] }); }],
    L: ['Confusion', 'Foes turn on one another.', 20, c => c.pickSome(4).forEach(e => { give(e, 'confuse', 7); puff('alter', mid(e), 12, 2); })],
    UL: ['Toad Curse', 'Every nearby foe becomes a toad.', 36, c => (c.tgt ? near(foot(c.tgt), 6) : c.front(18)).forEach(e => give(e, 'frog', 6))],
  },
};
// What you say when you cast, in the order of GEST.
const WORDS = { // plain Latin, written for this game: keep it clear of words from other wizard stories
  fire: 'Scintilla|Flamma Surge|Globus Ignis|Fenix Volare|Flagellum Ignis|Magma Fluere|Cinis Circum|Murus Ignis|Halitus Draconis|Caelum Ardens',
  water: 'Gutta Volans|Fons Erumpo|Unda Maxima|Pluvia Mollis|Fluctus Traho|Vortex Aquae|Fons Vitae|Velum Nebulae|Aqua Pressa|Bulla Carcer',
  earth: 'Saxum Iacto|Spina Terrae|Saxum Volvo|Lapis Pluvia|Terra Findo|Arena Vorax|Cutis Petrae|Murus Terrae|In Saxum Verte|Terra Tremor',
  air: 'Lamina Aeris|Sursum Omnes|Palma Venti|Turbo Errans|Luna Triplex|Aer Quietus|Salta Caelum|Vacuum Traho|Passus Aurae|Gladii Venti',
  storm: 'Favilla|Tonitrus|Fulmen|Tempestas|Fulgur Catena|Campus Fulgur|Fulgur Passus|Murus Fulgur|Orbis Fulgur|Ira Caeli',
  ice: 'Stiria|Gelu Nova|Hasta Glaciei|Grando|Flabellum Gelu|Glacies Nigra|Lorica Gelu|Murus Glaciei|Spiritus Gelu|Hiems Ultima',
  light: 'Radius Lucis|Sol Subitus|Radius Solis|Stella Cadens|Prisma Lucis|Terra Sancta|Vulnus Sano|Corona Lucis|Fulgor Caecus|Aurora Omnis',
  shadow: 'Umbra Tangit|Flos Noctis|Globus Umbrae|Corvi Irati|Falx Umbrae|Manus Umbrae|Velamen Noctis|Vorago|Vitam Haurio|Sol Niger',
  summon: 'Spiritus Volo|Crystallum Surge|Lupi Venite|Accipiter Veni|Ignis Gemini|Arbor Ambula|Custos Lapidum|Cervus Aurorae|Lumen Examen|Draconem Voco',
  alter: 'Parvus Fias|Sine Pondere|Exsilium|Leviter Surge|Aurum Tactus|Tempus Lentum|Imago Multa|Locus Muto|Mens Errat|Rana Fias',
};
for (const k in WORDS) WORDS[k].split('|').forEach((w, i) => { SPELLS[k][GEST[i]][4] = w; });
function zap(c, e, d) { const end = e ? mid(e) : c.o.clone().addScaledVector(c.dir, 18); lightning(c.o, end, 'storm', .05, .22); flash(end, '#aab8ff', 50, .2); puff('storm', end, 7, 4); if (e) hurt(e, d, 'storm'); }
function chain(c, n, d) { let from = c.o, seen = new Set(), e = c.tgt || c.pickSome(1)[0]; if (!e) return zap(c, null); (function hop() { if (!e || n-- <= 0) return; seen.add(e); const m = mid(e), at0 = foot(e); lightning(from, m, 'storm', .045, .35); puff('storm', m, 6, 4); flash(m, '#aab8ff', 26, .25); sfx('zap', .6, m, .05); hurt(e, d, 'storm', { st: ['stun', .4] }); from = m; e = near(at0, 9).filter(f => !seen.has(f))[0]; later(hop, 80); })(); }
function orbZap(c) { const s = shoot({ pos: c.o.clone(), dir: c.dir.clone().setY(c.tgt ? c.dir.y : 0), speed: 5.5, sch: 'storm', dmg: 14, r: .5, pierce: 1, life: 5, aoe: 4 }); const go = () => { if (!shots.includes(s)) return; near(s.pos, 6.5).slice(0, 3).forEach(e => { lightning(s.pos.clone(), mid(e), 'storm', .04, .2); hurt(e, 6, 'storm'); }); later(go, 330); }; go(); }
function tide(c) {
  const m = elemMesh(waveGeo(), waterMat('wave')); m.userData.own = true; m.rotation.y = Math.atan2(c.flat.x, c.flat.z); const seen = new Set(), o = c.feet.clone(), side = v3(c.flat.z, 0, -c.flat.x); gale(2, .5);
  fx(m, 2, (k, dt) => { const d = 1 + k * 25, q = o.clone().addScaledVector(c.flat, d); m.position.copy(q).y = groundH(q.x, q.z) - .3; m.scale.y = smooth(0, .12, k) * smooth(1, .8, k) + .01; U(m, k, smooth(1, .85, k)); if (!dt) return; for (const u of [-4, 0, 4]) { const w = q.clone().addScaledVector(side, u); w.y = groundH(w.x, w.z); strike(w, 2.3, 'water', seen.has(u + (k * 8 | 0)) ? 0 : (seen.add(u + (k * 8 | 0)), 10), { push: 14 }); } for (let i = 0; i < 3; i++) { const c0 = q.clone().addScaledVector(side, rand(-6, 6)).addScaledVector(c.flat, 1).setY(m.position.y + 3 * m.scale.y); puff('water', c0, 2, 2, { size: .35, v: c.flat.clone().multiplyScalar(7) }); if (Math.random() < .3) vapour(c0, 1, .6, .25, { v: c.flat.clone().multiplyScalar(9) }); if (Math.random() < .3) spr('splash', c0.setY(m.position.y + .2), { size: rand(.6, 1.1), life: .6, v: c.flat.clone().multiplyScalar(6) }); } for (const e of foes) if (!e.dead) { const dx = e.x - q.x, dz = e.z - q.z; if (Math.abs(dx * c.flat.x + dz * c.flat.z) < 1.4 && Math.abs(dx * side.x + dz * side.z) < 6.5) { if (!e.K.boss) { e.x += c.flat.x * 12 * dt; e.z += c.flat.z * 12 * dt; } if (!seen.has(e)) { seen.add(e); hurt(e, 22, 'water', { st: ['wet', 8], push: 7, from: o }); } } } });
}
