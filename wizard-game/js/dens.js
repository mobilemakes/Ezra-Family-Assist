// The wilds are never empty. Bands of creatures wander the open country wherever you go, and here and there a den in the rocks
// lets them out for as long as you care to stand and fight. The nearest den shows on the compass and the map.
const den = { list: null, wildT: 4, near: null, told: null, best: 0 };
function denSites() { // the same places every time: on dry, fairly level ground, clear of every town and of one another
  const rnd = seeded(41), out = [], ok = (x, z) => landH(x, z) > 1 && Math.hypot(landH(x + 8, z) - landH(x - 8, z), landH(x, z + 8) - landH(x, z - 8)) < 5 && !PLACES.some(p => !p.wild && Math.hypot(p.x - x, p.z - z) < p.r + 70) && !out.some(d => Math.hypot(d.x - x, d.z - z) < 170);
  for (let g = 0; g < 200 && !out.length; g++) { const a = rnd() * TAU, r = 95 + rnd() * 70, x = Math.sin(a) * r, z = 16 + Math.cos(a) * r; if (ok(x, z)) out.push({ x, z }); } // one within a short flight of where you start
  for (let g = 0; g < 900 && out.length < 9; g++) { const x = rnd(-600, 600), z = rnd(-600, 600); if (ok(x, z)) out.push({ x, z }); }
  return out.map((d, i) => ({ ...d, id: i, n: 'Monster Den', col: '#b98cff', r: 6, a: rnd() * TAU, kills: 0, t: 1, g: null, lv: 0 }));
}
function denRock(r, seed) { const g = new THREE.IcosahedronGeometry(r, 3), P = g.attributes.position, q = v3(), s = seed * 12.9; for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); const n = 1 + .22 * Math.sin(q.x * 2.1 + s) * Math.cos(q.y * 1.7 + s * .7) + .12 * Math.sin(q.z * 4.3 + q.x * 3.1 + s * 1.3); q.multiplyScalar(n); P.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); return g; }
function denBuild(D) { // a mouth in a heap of dark rock, lit violet from inside, with a thin column of light so it can be found from the air
  const g = new THREE.Group(), rock = new THREE.MeshStandardMaterial({ color: '#2c2832', roughness: 1, metalness: 0 }), y = landH(D.x, D.z); g.position.set(D.x, y, D.z); g.rotation.y = D.a;
  const put = (r, x, yy, z, sx = 1, sy = 1, sz = 1, k = 0) => { const m = new THREE.Mesh(denRock(r, D.id * 7 + k), rock); m.position.set(x, yy, z); m.scale.set(sx, sy, sz); m.rotation.set(k * .7, k * 1.3, k * .4); m.castShadow = m.receiveShadow = true; g.add(m); };
  put(4.2, 0, 1.6, -4.6, 1.5, 1.1, 1.1, 1); put(2.6, -4.3, 1.2, -1.2, 1, 1.5, 1.1, 2); put(2.6, 4.3, 1.2, -1.2, 1, 1.5, 1.1, 3); put(2.4, 0, 5.2, -1.6, 2.2, .75, 1.2, 4); put(1.6, -6.4, .5, 1.4, 1.2, .8, 1, 5); put(1.5, 6.6, .4, 1.8, 1, .7, 1.2, 6); put(1.1, -2.9, .3, 2.6, 1, .6, 1, 7); put(1.9, 2.2, 6.1, -3.4, 1.3, .8, 1, 8);
  const dark = new THREE.Mesh(new THREE.CircleGeometry(2.5, 28), new THREE.MeshBasicMaterial({ color: '#050308' })); dark.position.set(0, 2.2, -.9); dark.scale.set(1, 1.15, 1); g.add(dark);
  const glowM = new THREE.MeshBasicMaterial({ color: '#8a4dff', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), glow = new THREE.Mesh(new THREE.SphereGeometry(1.5, 18, 12), glowM); glow.position.set(0, 2, -1.6); glow.scale.set(1.2, 1.3, .5); g.add(glow);
  const beamM = new THREE.MeshBasicMaterial({ color: '#9a6aff', transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.6, 90, 14, 1, true), beamM); beam.position.set(0, 48, -3); g.add(beam);
  const lamp = new THREE.PointLight('#9a5cff', 0, 26, 1.6); lamp.position.set(0, 2.4, 1.5); g.add(lamp); D.g = g; D.glow = glowM; D.beam = beamM; D.lamp = lamp; D.mouth = v3(D.x + Math.sin(D.a) * 1.5, y, D.z + Math.cos(D.a) * 1.5); scene.add(g);
}
function denKind(lv) { const pool = lv < 2 ? ['gloom', 'gloom', 'bat'] : lv < 4 ? ['gloom', 'gloom', 'bat', 'hexer', 'wraith'] : lv < 7 ? ['gloom', 'hexer', 'wraith', 'bat', 'brute'] : ['hexer', 'wraith', 'brute', 'brute', 'gloom']; return pick(pool); }
function stepDens(dt) {
  const on = LAND.on && !LAND.sky && game.roam; den.list ||= LAND.on ? denSites() : null; if (!den.list) return; for (const D of den.list) if (D.g) D.g.visible = !!on; if (!on) { den.near = null; return; }
  const { x, z } = player.pos, quiet = story.on || trial.on || raid.siege || saga.v.mode === 'sky'; let N = null, nd = 1e9; for (const D of den.list) { const d = Math.hypot(D.x - x, D.z - z); if (d < nd) { nd = d; N = D; } if (d < 420 && !D.g) denBuild(D); if (D.g) { const p = .75 + .25 * Math.sin(time.value * 2.3 + D.id); D.glow.opacity = .5 * p; D.beam.opacity = .07 + .05 * p; D.lamp.intensity = d < 90 ? 26 * p : 0; } } den.near = N;
  for (const e of foes) if (e.den && e.dead && !e.tally) { e.tally = 1; const D = e.den; D.kills++; if (D.kills > den.best) { den.best = D.kills; store.set('den', den.best); } if (D.kills % 10 === 0) { banner(`${D.kills} felled at the den`, 'They are getting stronger'); sfx('win', .5); } }
  if (quiet) return;
  // out in the open country: another band turns up every few seconds until there are plenty about
  if (!roam.act && !raid.p && !saga.v.mode && (den.wildT -= dt) < 0) { let wild = 0; for (const e of foes) if (!e.dead && e.lair && !e.den) wild++; den.wildT = wild < 4 ? rand(3, 6) : rand(7, 13); if (wild < 12) lurkers(); }
  // at a den: they keep coming while you stay
  if (N && nd < 85 && !roam.act) { if (den.told !== N && nd < 60) { den.told = N; banner('A Monster Den', N.kills ? `They never stop coming. Felled here: ${N.kills}` : 'They never stop coming'); sfx('horn', .5); } let out = 0; for (const e of foes) if (!e.dead && e.den === N) out++;
    if (out < 7 && (N.t -= dt) < 0) { N.t = rand(1.4, 3) * (out < 3 ? .6 : 1); N.lv = 1 + (roam.free.size >> 1) + Math.floor(N.kills / 8); game.wave = N.lv; const e = spawnFoe(denKind(N.lv), N.mouth.x + rand(-1.2, 1.2), N.mouth.z + rand(-1.2, 1.2)); e.den = N; e.lair = { x: N.x + Math.sin(N.a) * 12, z: N.z + Math.cos(N.a) * 12, r: 20 }; e.mad = 60; e.hp = Math.min(e.hp, e.max); puff('shadow', mid(e), 14, 2.4); sfx('shadow', .35, e, .2); } }
  else if (den.told && nd > 110) den.told = null;
}
{ const step = stepRoam, marks = sagaMarks, map = drawMap; den.best = store.get('den', 0);
  stepRoam = function (dt, raw) { step(dt, raw); stepDens(dt); };
  sagaMarks = function () { const l = marks(); return den.near && !LAND.sky && !saga.v.mode ? [...l, den.near] : l; };
  drawMap = function () { map(); if (!den.list || LAND.sky) return; const c = $('map'), S = c.width, x = c.getContext('2d'), k = S / c.clientWidth || 1; for (const D of den.list) { const X = (D.x + 740) / 1480 * S, Y = (D.z + 740) / 1480 * S; x.beginPath(); x.arc(X, Y, 5 * k, Math.PI, 0); x.lineTo(X + 5 * k, Y + 4 * k); x.lineTo(X - 5 * k, Y + 4 * k); x.closePath(); x.fillStyle = '#7a3ee0'; x.strokeStyle = '#1c0f33'; x.lineWidth = 2 * k; x.stroke(); x.fill(); } }; }
