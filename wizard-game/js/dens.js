// The wilds are never empty. Bands of creatures wander the open country wherever you go, and now and then the ground heaves and
// a cave breaks out of it close by. Creatures pour from its mouth; beat its whole brood and the cave lies open: strike it and it falls in.
const den = { list: [], wildT: 4, near: null, next: 7, casts: 0, down: 0 };
const denN = (x, y, z) => { const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w), L = lerp;
  return L(L(L(h(i, j, k), h(i + 1, j, k), a), L(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), L(L(h(i, j, k + 1), h(i + 1, j, k + 1), a), L(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c); };
function denStone(g, seed, amp = 1, snow = 1) { // any shape, roughened into weathered rock: broad lumps, sharp ridges, bedding lines, snow lying on what faces up
  const P = g.attributes.position, q = v3(), n = v3(); g.computeVertexNormals(); const N0 = g.attributes.normal.clone();
  for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); n.fromBufferAttribute(N0, i); const s = seed * 9.7, big = denN(q.x * .32 + s, q.y * .32, q.z * .32) - .5, ridge = 1 - Math.abs(denN(q.x * .9, q.y * .9 + s, q.z * .9) * 2 - 1), fine = denN(q.x * 2.6, q.y * 2.6, q.z * 2.6 + s) - .5, step = Math.abs((((q.y * 1.3 + big * 2) % 1) + 1) % 1 - .5); q.addScaledVector(n, amp * (big * 1.5 + ridge * ridge * .55 + fine * .22 - (step < .08 ? .1 : 0))); P.setXYZ(i, q.x, q.y, q.z); }
  g.computeVertexNormals(); const Nn = g.attributes.normal, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); const up = Nn.getY(i), t = denN(q.x * 1.7 + seed, q.y * 1.7, q.z * 1.7), w = snow * smooth(.52, .8, up + (t - .5) * .3), d = .1 + t * .1 + Math.max(0, up) * .05; col[i * 3] = lerp(d * 1.02, .8, w); col[i * 3 + 1] = lerp(d, .86, w); col[i * 3 + 2] = lerp(d * 1.1, .95, w); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
let denGlow = null;
function denBuild(D) { // the ground has burst: a ring of rock shards thrown up and outward, and in the middle a black mouth under a leaning arch, with fire far down inside and eyes in the dark
  const g = new THREE.Group(), rock = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, flatShading: true }), add = (geo, x, y, z, mat = rock) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = mat === rock; g.add(m); return m; }, R = (i, k) => denN(i * 3.7 + D.id, k * 5.3, D.id * .7);
  const hill = new THREE.SphereGeometry(1, 20, 12), H = hill.attributes.position; for (let i = 0; i < H.count; i++) { const x = H.getX(i), y = H.getY(i), z = H.getZ(i); H.setXYZ(i, x * 8.6 * (1 - .3 * Math.max(0, -z)), y * (6.4 + 1.8 * Math.max(0, z)), Math.sign(z) * Math.pow(Math.abs(z), z > 0 ? .5 : 1) * (z > 0 ? 5.5 : 14)); } add(denStone(hill, D.id + 1, 1.7), 0, -.8, -6.4);
  const arch = new THREE.TorusGeometry(4.6, 1.9, 7, 15, Math.PI * 1.16); arch.rotateZ(-Math.PI * .08); arch.scale(1, 1.2, 1.3); add(denStone(arch, D.id + 5, 1.1), 0, -.6, .2);
  const shard = (h, w, x, z, lean, turn, k) => { const c = new THREE.ConeGeometry(w, h, 5, 3); c.translate(0, h * .42, 0); const m = add(denStone(c, D.id + k, w * .32), x, -.4, z); m.rotation.set(0, turn, 0); m.rotateX(lean); return m; };
  for (let i = 0; i < 15; i++) { const a = .75 + i / 14 * (TAU - 1.5) + (R(i, 1) - .5) * .25, r = 7.5 + R(i, 2) * 5, h = 3.2 + R(i, 3) * 6.5; shard(h, .9 + h * .16, Math.sin(a) * r, Math.cos(a) * r - 4, .25 + R(i, 4) * .5, a, i * 2); }
  shard(8.5, 1.7, -5.6, 1.2, .5, -Math.PI / 2 + .35, 41); shard(9.5, 1.9, 5.9, .9, .5, Math.PI / 2 - .35, 43); shard(3.2, .8, -7.4, 4.4, .6, -.9, 45); shard(2.6, .7, 7.6, 4.8, .65, .9, 47);
  for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * 2.1 - 1.05, L = .9 + R(i, 6) * 1.6, c = new THREE.ConeGeometry(.22 + L * .13, L, 5, 2); c.rotateX(Math.PI); c.translate(0, -L / 2, 0); add(denStone(c, D.id + i, .08, 0), Math.sin(a) * 2.9, -.6 + Math.cos(a) * 3.55, .5 + R(i, 7) * .5); }
  if (!denGlow) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#020203'; x.fillRect(0, 0, 128, 128); const q = x.createRadialGradient(64, 140, 4, 64, 140, 70); q.addColorStop(0, 'rgba(255,110,26,.9)'); q.addColorStop(.4, 'rgba(120,24,6,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); denGlow = new THREE.CanvasTexture(c); denGlow.colorSpace = THREE.SRGBColorSpace; }
  const hole = add(new THREE.CircleGeometry(4.2, 28), 0, 1.5, -.5, new THREE.MeshBasicMaterial({ map: denGlow, fog: false })); hole.scale.set(1, 1.22, 1);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0, fog: false }); D.eyes = []; for (const [x, y, s] of [[-.9, 2.3, 1.2], [.8, 2.9, 1], [1.7, 1.9, .9], [-1.9, 1.7, .8], [.1, 3.7, .7]]) for (const o of [-.2, .2]) { const m = add(new THREE.SphereGeometry(.085 * s, 8, 6), x + o * s, y, -.42, eyeM.clone()); m.scale.set(1.5, .7, 1); m.userData.ph = x * 3 + y; D.eyes.push(m); }
  D.heartM = new THREE.MeshBasicMaterial({ color: '#ff7a2a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); D.heart = add(new THREE.SphereGeometry(1.7, 20, 14), 0, 2, -.25, D.heartM); D.heart.scale.set(1.35, 1.4, .35);
  D.lamp = new THREE.PointLight('#ff7a2a', 0, 26, 1.6); D.lamp.position.set(0, 1.6, 3); g.add(D.lamp);
  D.y = Math.min(landH(D.x, D.z), landH(D.x + Math.sin(D.a) * 5, D.z + Math.cos(D.a) * 5)); g.position.set(D.x, D.y - 13, D.z); g.rotation.y = D.a; D.g = g; D.mouth = v3(D.x + Math.sin(D.a) * 2.6, D.y, D.z + Math.cos(D.a) * 2.6); scene.add(g);
}
function denDrop(D) { if (D.g) { scene.remove(D.g); D.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); D.g = null; } for (const e of foes) if (e.den === D && !e.dead) e.dead = 5; den.list.splice(den.list.indexOf(D), 1); if (den.near === D) den.near = null; }
function denSpot() { // somewhere a short flight off, on dry and fairly level ground, clear of towns and of other dens; ahead of you if it can be
  const { x, z } = player.pos; for (let g = 0; g < 40; g++) { const a = g < 20 ? Math.atan2(-Math.sin(yaw), -Math.cos(yaw)) + rand(-1.1, 1.1) : rand(TAU), r = rand(70, 125), X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r;
    if (Math.abs(X) > 660 || Math.abs(Z) > 660 || landH(X, Z) < 1 || Math.hypot(landH(X + 8, Z) - landH(X - 8, Z), landH(X, Z + 8) - landH(X, Z - 8)) > 4.5 || PLACES.some(p => !p.wild && Math.hypot(p.x - X, p.z - Z) < p.r + 45) || den.list.some(d => Math.hypot(d.x - X, d.z - Z) < 110) || !openAt(X, Z)) continue; return [X, Z]; } return null; }
function denRise() { const s = denSpot(); if (!s) return 0; const lv = 1 + (roam.free.size >> 1) + (den.down >> 1), D = { x: s[0], z: s[1], id: (den.down * 7 + den.list.length * 3 + Math.floor(time.value)) % 97, n: 'Monster Cave', col: '#ff9a4a', r: 6, a: Math.atan2(player.pos.x - s[0], player.pos.z - s[1]) + rand(-.4, .4), lv, brood: Math.min(18, 7 + lv * 2), sent: 0, kills: 0, t: 3.2, rise: 0, fall: 0, open: 0, hp: 3, told: 0 }; den.list.push(D); denBuild(D); sfx('low', .9); sfx('thud', .7); return 1; }
function denKind(lv) { const pool = lv < 2 ? ['gloom', 'gloom', 'bat'] : lv < 4 ? ['gloom', 'gloom', 'bat', 'hexer', 'wraith'] : lv < 7 ? ['gloom', 'hexer', 'wraith', 'bat', 'brute'] : ['hexer', 'wraith', 'brute', 'brute', 'gloom']; return pick(pool); }
function denHit(D) { if (!D.g || D.fall) return; D.hp--; const p = v3(D.mouth.x, D.y + 2.4, D.mouth.z); shake(.5); puff('fire', p, 26, 7); smoke(p, 6, '#55504c', 1.6, 1.2); sfx('thud', .9);
  if (D.hp > 0) return; D.fall = .001; den.down++; store.set('dens', Math.max(store.get('dens', 0), den.down)); game.score += 150 + D.lv * 25; heal(30); banner('The cave falls in', `Caves closed: ${den.down}`); sfx('low', 1); sfx('win', .6); shake(.9); den.next = rand(14, 24); }
function stepDens(dt) {
  const on = LAND.on && !LAND.sky && game.roam; if (!on) { while (den.list.length) denDrop(den.list[0]); den.next = 7; den.casts = game.casts || 0; return; }
  const { x, z } = player.pos, quiet = story.on || trial.on || raid.siege || saga.v.mode; let N = null, nd = 1e9, close = 0;
  for (let i = den.list.length - 1; i >= 0; i--) { const D = den.list[i], d = Math.hypot(D.x - x, D.z - z); if (d > 420 || D.fall >= 1) { denDrop(D); continue; } if (d < 260) close++; if (d < nd && !D.fall) { nd = d; N = D; }
    if (D.rise < 1) { D.rise = Math.min(1, D.rise + dt / 2.6); const k = 1 - Math.pow(1 - D.rise, 3); D.g.position.y = D.y - 13 * (1 - k) + (D.rise < 1 ? Math.sin(time.value * 55) * .07 : 0); if (Math.random() < dt * 22) smoke(v3(D.x + rand(-8, 8), D.y + rand(0, 1.5), D.z + rand(-8, 8)), 1, '#8f8a86', 1.4, 1); if (d < 70) shake(dt * 1.6); }
    if (D.fall) { D.fall = Math.min(1, D.fall + dt / 2.4); D.g.position.y = D.y - 14 * D.fall * D.fall; D.g.rotation.z = Math.sin(D.id) * .14 * D.fall; if (Math.random() < dt * 30) smoke(v3(D.x + rand(-7, 7), D.y + rand(0, 3), D.z + rand(-7, 7)), 1, '#7d7874', 1.8, 1.3); }
    const pulse = .6 + .4 * Math.sin(time.value * 5 + D.id), open = D.open && !D.fall ? 1 : 0; D.heartM.opacity = open * (.45 + .3 * pulse); D.lamp.intensity = d < 90 && !D.fall ? open ? 34 * pulse : 3 + 1.5 * pulse : 0; for (const e of D.eyes) e.material.opacity = open || D.fall ? 0 : clamp(Math.sin(time.value * .7 + e.userData.ph) * 3 + 1.6, 0, 1) * (Math.sin(time.value * 9 + e.userData.ph * 5) > -.97 ? .95 : 0); }
  den.near = N;
  for (const e of foes) if (e.den && e.dead && !e.tally) { e.tally = 1; e.den.kills++; }
  if (quiet) return;
  // out in the open country: another band turns up every few seconds until there are plenty about
  if (!roam.act && !raid.p && (den.wildT -= dt) < 0) { let wild = 0; for (const e of foes) if (!e.dead && e.lair && !e.den) wild++; den.wildT = wild < 4 ? rand(3, 6) : rand(7, 13); if (wild < 12) lurkers(); }
  // a new cave breaks out of the ground whenever there is not one to be had nearby
  if (close < 2 && den.list.length < 4 && !roam.act && (den.next -= dt) < 0) den.next = denRise() ? close ? rand(45, 70) : rand(22, 34) : 4;
  const c = game.casts || 0, cast = c !== den.casts; den.casts = c;
  if (!N || N.rise < 1 || nd > 95 || roam.act) return;
  if (!N.told && nd < 75) { N.told = 1; banner('A cave has opened', 'Beat everything that comes out, then bring it down'); sfx('horn', .5); }
  let out = 0; for (const e of foes) if (!e.dead && e.den === N) out++;
  if (N.sent < N.brood) { if (out < 6 && (N.t -= dt) < 0) { N.t = rand(1.2, 2.6) * (out < 3 ? .6 : 1); N.sent++; game.wave = N.lv; const e = spawnFoe(denKind(N.lv), N.mouth.x + rand(-1.2, 1.2), N.mouth.z + rand(-1.2, 1.2)); e.den = N; e.lair = { x: N.x + Math.sin(N.a) * 13, z: N.z + Math.cos(N.a) * 13, r: 20 }; e.mad = 60; puff('shadow', mid(e), 14, 2.4); sfx('shadow', .35, e, .2); } }
  else if (!out && !N.open) { N.open = 1; banner('The cave lies open', 'Strike its heart with any spell'); sfx('win', .6); }
  if (N.open && cast && nd < 70) { const dx = N.x - x, dy = N.y + 2.4 - player.pos.y, dz = N.z - z, L = Math.hypot(dx, dy, dz) || 1, f = (-Math.sin(yaw) * Math.cos(pitch) * dx + Math.sin(pitch) * dy - Math.cos(yaw) * Math.cos(pitch) * dz) / L; if (f > .94 || nd < 12) later(() => denHit(N), .35); }
}
{ const step = stepRoam, marks = sagaMarks, map = drawMap; den.down = 0;
  stepRoam = function (dt, raw) { step(dt, raw); stepDens(dt); };
  sagaMarks = function () { const l = marks(); return den.near && !LAND.sky && !saga.v.mode ? [...l, den.near] : l; };
  drawMap = function () { map(); if (LAND.sky) return; const c = $('map'), S = c.width, x = c.getContext('2d'), k = S / c.clientWidth || 1; for (const D of den.list) { if (D.fall) continue; const X = (D.x + 740) / 1480 * S, Y = (D.z + 740) / 1480 * S; x.beginPath(); x.arc(X, Y, 6 * k, Math.PI, 0); x.lineTo(X + 6 * k, Y + 4 * k); x.lineTo(X - 6 * k, Y + 4 * k); x.closePath(); x.fillStyle = '#17120f'; x.strokeStyle = '#ff9a4a'; x.lineWidth = 2 * k; x.stroke(); x.fill(); } }; }
