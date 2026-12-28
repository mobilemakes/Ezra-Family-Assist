// Everything on the grounds that can be marked, burnt, frozen, smashed, knocked about or lifted.
// A prop is a standing thing (pillar, tree, boulder...) made of bodies. A body is one solid piece with simple physics.
const props = [], bodies = [], fires = [], notMine = new Set(scene.children);
const stoneMat = creatureMat({ rim: .08, tile: 1, bump: 1.25, world: 1 }), Q0 = new THREE.Quaternion(), tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = v3(), UP = v3(0, 1, 0);
const one = (g, c, m, o) => mergeParts([[g, c, { m, ...o }]]);
function pool(g, mat, cap, shadow = true) { // one draw call for many copies of a shape
  const m = new THREE.InstancedMesh(g, mat, cap); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; const k = { m, cap, n: 0, use: [] };
  tmpM.makeScale(0, 0, 0); for (let i = 0; i < cap; i++) { m.setMatrixAt(i, tmpM); m.setColorAt(i, new Col('#fff')); } scene.add(m); return k;
}
function show3(b) { tmpS.copy(b.s); if (b.gone) tmpS.setScalar(0); tmpM.compose(b.p, b.q, tmpS); b.k.m.setMatrixAt(b.i, tmpM); b.k.m.instanceMatrix.needsUpdate = true; }
// o: {x,y,z, rx,ry,rz, s: number or [x,y,z], c: tint, r: radius, lay: rests on its side}
function body(k, o) {
  let i = k.n; if (i >= k.cap) { const old = k.use.shift(); i = old.i; drop3(old); } else k.n++; if (LAND.on && k === RP.stump) k.m.count = k.n;
  const s = typeof o.s === 'number' ? v3(o.s, o.s, o.s) : v3(...(o.s || [1, 1, 1])), b = { k, i, p: v3(o.x, o.y, o.z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), s, r: o.r || s.x, lay: o.lay, wood: o.wood, v: v3(), w: v3(), awake: 0, still: 0, chip: o.chip };
  b.hp = o.p0; b.home = { p: b.p.clone(), q: b.q.clone() }; if (o.c) { k.m.setColorAt(i, new Col(o.c)); k.m.instanceColor.needsUpdate = true; } if (o.chip) k.use.push(b); bodies.push(b); show3(b); return b;
}
function drop3(b) { if (held === b) held = null; unsolid(b); b.gone = 1; const i = bodies.indexOf(b); if (i >= 0) bodies.splice(i, 1); }
const unsolid = b => { if (b.solid) { const i = solids.indexOf(b.solid); if (i >= 0) solids.splice(i, 1); b.solid = null; } };
const floorAt = (x, z) => HALL.on ? hallFloorAt(x, z) : groundH(x, z) + (!LAND.on && x * x + z * z < 60 ? .15 : 0);
function prop(type, x, z, o) { const g = { type, x, z, y: groundH(x, z), r: .8, h: 3, hp: 60, parts: [], ...o }; g.max = g.hp; if (g.block) { g.solid = { x, z, r: g.block }; solids.push(g.solid); } for (const b of g.parts) b.prop = g; props.push(g); return g; }

// ---- shapes
const jag = seed => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .62 + .62 * hash2(Math.round(x * 50) + seed, Math.round(y * 50) + Math.round(z * 50) * 3); p.setXYZ(i, x * k, y * k * .75, z * k * 1.15); } g.computeVertexNormals(); return g; };
const drum = (() => { const pr = [[0, -.5], [.47, -.5], [.52, -.46], [.52, .46], [.47, .5], [0, .5]], A = 60, pos = [], idx = []; pr.forEach(([r, y], j) => { for (let i = 0; i <= A; i++) { const a = i / A * TAU, k = j > 1 && j < 4 ? 1 - .055 * Math.pow(Math.abs(Math.sin(a * 6)), .7) : 1; pos.push(Math.sin(a) * r * k, y, Math.cos(a) * r * k); if (j < 5 && i < A) { const q = j * (A + 1) + i; idx.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return smoothNormals(g); })();
// Cut a model into n pieces: each triangle goes to its nearest seed.
function shatter(g, n, seed) {
  const f = g.index ? g.toNonIndexed() : g, p = f.attributes.position, nn = f.attributes.normal; f.computeBoundingBox(); const B = f.boundingBox, S = Array.from({ length: n }, (_, i) => v3(lerp(B.min.x, B.max.x, .2 + .6 * hash2(i, seed)), lerp(B.min.y, B.max.y, (i + .5) / n), lerp(B.min.z, B.max.z, .2 + .6 * hash2(seed, i)))), P = S.map(() => []), N = S.map(() => []);
  for (let i = 0; i < p.count; i += 3) { const c = v3((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3); let b = 0, d = 1e9; S.forEach((s, j) => { const D = s.distanceToSquared(c); if (D < d) { d = D; b = j; } }); for (let k = 0; k < 3; k++) { P[b].push(p.getX(i + k), p.getY(i + k), p.getZ(i + k)); N[b].push(nn.getX(i + k), nn.getY(i + k), nn.getZ(i + k)); } }
  return P.map((q, j) => { if (!q.length) return null; const c = v3(); for (let i = 0; i < q.length; i += 3) { c.x += q[i]; c.y += q[i + 1]; c.z += q[i + 2]; } c.multiplyScalar(3 / q.length); let r = 0; for (let i = 0; i < q.length; i += 3) { q[i] -= c.x; q[i + 1] -= c.y; q[i + 2] -= c.z; r = Math.max(r, Math.hypot(q[i], q[i + 1], q[i + 2])); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N[j], 3)); return { g: o, c, r }; }).filter(Boolean);
}
const shellMat = creatureMat({ rim: .08, tile: 1.4, bump: 1, world: 1, side: THREE.DoubleSide });
const CH = { stone: [1, 2, 3].map(i => pool(one(jag(i * 7), '#fff', 'stone'), stoneMat, 90)), wood: [pool(one(new THREE.CylinderGeometry(.16, .22, 1.7, 7, 2), '#fff', 'bark'), stoneMat, 90)] };
const STONE = ['#a49c8e', '#8f897e', '#b3aa98', '#837f78'], DUST = '#a09482';
function chunks(p, n, size, kind = 'stone', col = STONE, from, pow = 5) {
  for (let i = 0; i < n; i++) { const s = size * rand(.45, 1), b = body(pick(CH[kind]), { x: p.x + rand(-.5, .5) * size * 2, y: p.y + rand(-.3, .6) * size * 2, z: p.z + rand(-.5, .5) * size * 2, rx: rand(TAU), ry: rand(TAU), s: kind === 'wood' ? [s, s * rand(.7, 1.4), s] : s, r: kind === 'wood' ? s * .3 : s * .62, c: pick(col), chip: 1, lay: kind === 'wood', wood: kind === 'wood' }); const a = from ? Math.atan2(p.x - from.x, p.z - from.z) + rand(-1, 1) : rand(TAU), v = pow * rand(.3, 1); wake(b, Math.sin(a) * v, rand(.3, 1) * pow, Math.cos(a) * v); }
}
function wake(b, x, y, z) { unsolid(b); if (b.pile) unpile(b); b.awake = 1; b.still = 0; b.v.x += x; b.v.y += y; b.v.z += z; const L = Math.hypot(b.v.x, b.v.z) / Math.max(.25, b.r); b.w.set(b.v.z, rand(-1, 1), -b.v.x).normalize().multiplyScalar(Math.min(9, L)); }

// ---- build the grounds
{
  // paving, stone by stone
  for (let ring = 0; ring < 4; ring++) {
    const n = 6 + ring * 7, r0 = ring * 1.9 + .2, r1 = r0 + 1.9, rm = ring ? (r0 + r1) / 2 : r1 * .55, sg = slab(ring ? r0 : .001, r1, -Math.PI / n, Math.PI / n).translate(0, -.15, -rm), k = pool(one(sg, '#fff', 'slab'), stoneMat, n);
    for (let i = 0; i < n; i++) { const a = (i + ring * .37) / n * TAU, x = Math.sin(a) * rm, z = Math.cos(a) * rm; prop('slab', x, z, { r: Math.min(1.2, rm * Math.PI / n), h: .3, hp: 46, flat: 1, parts: [body(k, { x, z, y: groundH(0, 0) - .02 + hash2(i, ring) * .035, ry: a, r: .8, c: STONE[(i * 7 + ring * 3) % 4] })] }); }
  }
  const bed = new THREE.Mesh(one(new THREE.CylinderGeometry(7.75, 7.9, .24, 64).translate(0, groundH(0, 0) - .08, 0), '#5a4a38', 'soil'), stoneMat); bed.receiveShadow = true; scene.add(bed);
  // pillars, drum on drum
  const kD = pool(one(drum, '#fff', 'stone'), stoneMat, 64), kB = pool(one(geo.box, '#fff', 'stone'), stoneMat, 90);
  for (let i = 0; i < 9; i++) {
    const a = (i + .5) / 9 * TAU, x = Math.sin(a) * 15.5, z = Math.cos(a) * 15.5, y = groundH(x, z); if (Math.abs(x) < 4 && z < 0) continue;
    const k = 3 + (hash2(i, 77) * 3 | 0), P = [body(kB, { x, y: y + .12, z, ry: a, s: [1.6, .6, 1.6], r: .9, c: STONE[2] })];
    for (let j = 0; j < k; j++) P.push(body(kD, { x: x + (hash2(i, j) - .5) * .07, y: y + .9 + j * 1.0, z, ry: j, s: 1, r: .52, lay: 1, c: STONE[(i + j) % 4] }));
    if (k > 4) P.push(body(kB, { x, y: y + .62 + k, z, ry: a, s: [1.5, .42, 1.5], r: .8, c: STONE[0] })); else body(kD, { x: x * 1.13, y: y + .5, z: z * 1.13 + 1, rx: Math.PI / 2, ry: a + .6, s: 1, r: .52, lay: 1, c: STONE[1] });
    prop('pillar', x, z, { r: .7, block: .85, h: k + .9, hp: 70, parts: P, base: 1 });
  }
  // two gates of cut stone
  for (const [gx, gz, R] of [[0, -27.5, 3.6], [-25, 3, 2.7]]) {
    const y = groundH(gx, gz) - .4, ry = gx ? Math.PI / 2 : 0, at = (u, v) => gx ? { x: gx, y: v, z: gz + u } : { x: gx + u, y: v, z: gz }, arch = [];
    for (let i = 0; i <= 10; i++) { if (gx && i > 6 && i < 9) continue; const a = i / 10 * Math.PI; arch.push(body(kB, { ...at(Math.cos(a) * R, y + 5.6 + Math.sin(a) * R), ...(gx ? { rx: -a, s: [1.25, 1.2, 1.12] } : { rz: a, s: [1.2, 1.12, 1.25] }), r: .62, c: STONE[(i * 3) % 4] })); }
    const span = { arch, up: 1 };
    for (const s of [-1, 1]) { const q = at(s * R, 0), P = []; for (let j = 0; j < 5; j++) P.push(body(kB, { ...at(s * R, y + .55 + j * 1.08), ry: ry + (hash2(j, s) - .5) * .08, s: [1.25, 1.05, 1.35], r: .65, c: STONE[(j + s + 4) % 4] })); prop('gate', q.x, q.z, { r: .8, block: 1, h: 5.6, hp: 120, parts: P, span, base: 1 }); }
  }
  // statues
  const statue = (gname, n, col, m, list) => { const ps = shatter(ASSET.geo[gname], n, 5).map(q => ({ ...q, k: pool(one(q.g, col, m), shellMat, list.length) })); for (const [x, z, a, s, ped] of list) { const y = groundH(x, z) - .05, P = []; if (ped) P.push(body(kB, { x, y: y + ped / 2, z, ry: a, s: [ped * .95, ped, ped * .95], r: ped * .55, c: STONE[0] })); for (const q of ps) { const c = q.c.clone().multiplyScalar(s).applyAxisAngle(UP, a); P.push(body(q.k, { x: x + c.x, y: y + (ped || 0) + c.y, z: z + c.z, ry: a, s, r: q.r * s * .55 })); } prop('statue', x, z, { r: .85 * s, block: ped ? ped * .65 : 1.15 * s, h: 3 * s, hp: 90, parts: P }); } };
  statue('statue', 11, '#8d897c', 'stone', [[-7.2, -24, .35, 1.15], [7.2, -24, -.35, 1.15]]); statue('horse', 10, '#a9a395', 'stone', [[20, -9, -1.1, 1.25, 1.2], [-19, 14, 2.2, 1.25, 1.2]]); statue('bust', 5, '#b9b3a6', 'stone', [[11.4, 3, -1.8, .95, 1.25], [-11.4, 3, 1.8, .95, 1.25]]);
  // boulders and loose rocks
  const far = (r0, r1) => { for (; ;) { const r = Math.sqrt(rand(r0 * r0, r1 * r1)), a = rand(TAU), x = Math.sin(a) * r, z = Math.cos(a) * r; if (groundH(x, z) > -.8 && !solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 1.6) && Math.hypot(x, z - 9) > 3) return [x, z]; } };
  const RK = ['#8c8578', '#9b917f', '#7c7a74', '#a1967f'], kR = [0, 1, 2, 3, 4].map(i => pool(one(ASSET.geo['rock' + i], '#fff', 'stone'), stoneMat, 16)), kBo = pool(one(ASSET.geo.boulder, '#fff', 'cliff'), stoneMat, 20);
  for (let i = 0; i < 70; i++) { const [x, z] = far(9.5, i < 46 ? 32 : 60), s = i % 4 ? rand(.22, .5) : rand(.6, 1.05), P = [body(kR[i % 5], { x, z, y: groundH(x, z) + s * .28, ry: rand(TAU), rx: rand(-.15, .15), s, r: s * .55, c: pick(RK) })]; if (s > .55) prop('rock', x, z, { r: s * .8, block: s * .8, h: s, hp: 30 + s * 20, parts: P }); }
  for (let i = 0; i < 20; i++) { const [x, z] = i < 6 ? far(17, 34) : far(42, 78), s = i < 6 ? rand(1.3, 1.9) : rand(2, 4.6); prop('rock', x, z, { r: s * .85, block: s * .85, h: s * .95, hp: 90, big: 1, parts: [body(kBo, { x, z, y: groundH(x, z) + s * .36, ry: rand(TAU), s, r: s * .8, c: pick(RK) })] }); }
  // a ring of hearthstones with a fire that never goes out until you drown it
  const hx = -9.6, hz = -6.4, pit = pool(one(ASSET.geo.pit, '#8c867c', 'stone'), stoneMat, 1); prop('pit', hx, hz, { r: .9, block: 1.1, h: .6, hp: 120, lit: 1, parts: [body(pit, { x: hx, z: hz, y: groundH(hx, hz), r: .9 })] });
  // trees and stumps
  let gi = 0; const kG = pool(...KIT.glow, 26, false), kS = pool(one(ASSET.geo.stump, '#6b5a45', 'bark'), stoneMat, 40);
  for (const [T, list, h, r, dead] of [[KIT.oak, KIT.oaks, 5.6, .42], [KIT.pine, KIT.pines, 7, .26]]) {
    const a = pool(T[0], stoneMat, list.length), b = pool(T[1], T[2], list.length);
    for (const t of list) { const y = groundH(t.x, t.z), o = { x: t.x, y, z: t.z, ry: t.a, s: t.s, r: r * t.s }, near = Math.hypot(t.x, t.z) < 41; prop('tree', t.x, t.z, { r: r * t.s + .25, block: near ? r * t.s + .3 : 0, h: h * t.s, hp: 40 + t.s * 14, stump: kS, sr: r * t.s, crown: T[1] === KIT.oak[1] ? 2.4 * t.s : 1.4 * t.s, parts: [body(a, { ...o, wood: 1 }), body(b, { ...o, c: t.c }), ...(T === KIT.pine && t.s < 2.2 && gi++ % 3 === 0 && gi < 70 ? [body(kG, o)] : [])] }); }
  }
}
for (const g of props) for (const b of g.parts) b.fixed = 1;
for (const o of scene.children) if (o.isMesh && !notMine.has(o) && ![...CH.stone, ...CH.wood].some(k => k.m === o)) arenaMeshes.push(o);

// ---- lasting marks
let markN = 0; const embers = [];
function stamp(x, z, r, f) { // f(old values, strength 0..1) edits one texel
  const N = MARK.N, q = v => (v / MARK.R * .5 + .5) * N, cx = Math.round(q(MARK.x)) - N / 2, cz = Math.round(q(MARK.z)) - N / 2, i0 = Math.max(cx, Math.floor(q(x - r * 1.3))), i1 = Math.min(cx + N - 1, Math.floor(q(x + r * 1.3))), j0 = Math.max(cz, Math.floor(q(z - r * 1.3))), j1 = Math.min(cz + N - 1, Math.floor(q(z + r * 1.3))), d = MARK.data;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = ((i + .5) / N * 2 - 1) * MARK.R, Z = ((j + .5) / N * 2 - 1) * MARK.R, D = Math.hypot(X - x, Z - z) / r + (noise2(X * 1.1 + 50, Z * 1.1 + 50) - .5) * .5, k = smooth(1.02, .45, D); if (k > 0) f(d, ((j & N - 1) * N + (i & N - 1)) * 4, k, X, Z); } markN = 1;
}
const up8 = (d, i, v) => { if (v > d[i]) d[i] = v; };
function mark(sch, x, z, r, k = 1) {
  if (sch === 'fire') { let steam = 0; stamp(x, z, r, (d, i, a) => { if (d[i + 1] > 60) { d[i + 2] = Math.max(d[i + 2], d[i + 1] * .8); d[i + 1] *= 1 - a; steam = 1; } else if (d[i + 2] > 110) { d[i + 2] *= 1 - a * .9; up8(d, i, a * k * 110); steam = 1; } else up8(d, i, a * k * 255); }); embers.push({ x, z, r, t: 14 }); if (steam) smoke(v3(x, groundH(x, z), z), 5, '#dfe9ee', r * .45, 1.6); }
  else if (sch === 'storm') { stamp(x, z, r * .55, (d, i, a) => up8(d, i, a * k * 235)); embers.push({ x, z, r: r * .55, t: 6 }); }
  else if (sch === 'shadow') stamp(x, z, r * .9, (d, i, a) => up8(d, i, a * k * 170));
  else if (sch === 'ice') stamp(x, z, r * 1.1, (d, i, a) => { up8(d, i + 1, a * k * (d[i + 2] > 60 ? 255 : 225)); if (d[i] > 180) d[i] = 180; });
  else if (sch === 'water') stamp(x, z, r * 1.1, (d, i, a) => { up8(d, i + 2, a * k * 235); if (d[i] > 180) d[i] = 180; d[i] *= 1 - .12 * a; });
  else if (sch === 'light' || sch === 'summon') stamp(x, z, r, (d, i, a) => { d[i] *= 1 - .6 * a; d[i + 1] *= 1 - .4 * a; }); // new growth
}
function crater(x, z, r, depth) { stamp(x, z, r, (d, i, a, X, Z) => { const e = LAND.on ? 1 : HALL.on ? smooth(28.5, 27.6, Math.hypot(X, Z)) : smooth(8.6, 10.2, Math.hypot(X, Z)); d[i + 3] = Math.min(165, d[i + 3] + a * a * e * depth / MARK.D * 255); }); if (HALL.on) hallCrater(x, z, r); } // in the hall the floor is torn out over it (js/hall.js)

// ---- damage. Every spell that touches the ground or a prop ends up here.
const TOUGH = { earth: 1.5, storm: 1.2, fire: .8, water: .7, air: .8, ice: .8, light: .6, shadow: .9, summon: .8, alter: .5 };
function strike(p, r, sch, dmg = 0, o = {}) {
  if (game.mode === 'menu') return; if (sch === 'fire' && saga.v.mode) stoke(p, r); if (trial.on) spellNear(p, r); const y = groundH(p.x, p.z), low = (p.y ?? y) - y < Math.max(1.6, r);
  if (low && !o.clean) { mark(sch, p.x, p.z, r, o.k); if (dmg > 9 && r > 1.2 && (sch === 'earth' || sch === 'fire' && r > 2.6 || sch === 'storm' && dmg > 15 || sch === 'shadow' && r > 4)) crater(p.x, p.z, r * .8, Math.min(.42, (sch === 'earth' ? .3 : .17) + dmg * .003)); if (sch === 'fire' && r > 1) creep(p.x, p.z, Math.min(3, r | 0)); if (sch === 'storm') conduct(p); }
  if (LAND.on) hitBlocks(p, r, sch, dmg); if (HALL.on) hallFloorHit(p, r, sch, dmg);
  for (const g of [...props]) { if (g.dead) continue; const D = Math.hypot(g.x - p.x, g.z - p.z) - g.r; if (D > r || (p.y ?? y) - g.y > g.h + r) continue; if (sch === 'fire' && (g.type === 'tree' || g.type === 'pit')) ignite(g); if ((sch === 'water' || sch === 'ice') && (g.fire || g.lit)) { g.fire = 0; g.lit = 0; smoke(v3(g.x, g.y + 1, g.z), 6, '#dfe9ee', 1.4); } if (dmg > 2) hitProp(g, dmg * (g.flat ? low && r > 1 ? .75 : 0 : 1) * (1 - .5 * clamp(D / r, 0, 1)), p, sch); }
  const push = (o.push || 0) * .5 + (dmg > 5 ? 2 + r * .8 : 0), lift = (o.lift || 0) * .7; if (push + lift > 1) for (const b of bodies) if (!b.fixed && b !== held) { const dx = b.p.x - p.x, dz = b.p.z - p.z, D = Math.hypot(dx, dz); if (D < r + b.r) { const k = (1 - .5 * D / (r + b.r)) / Math.max(.6, b.r * 1.3), n = push * k / (D || 1); if (b.box && Math.abs(b.p.y - (p.y ?? y)) > r + 1.5) continue; wake(b, dx * n, push * k * .7 + lift * k, dz * n); } }
}
function hitProp(g, dmg, from, sch) {
  dmg *= (TOUGH[sch] || 1) * (g.type === 'tree' && (sch === 'air' || sch === 'fire') ? 1.4 : 1); if (dmg <= 0) return; g.hp -= dmg; if (g.hall) return hallHit(g, dmg, from, sch); const wood = g.type === 'tree', q = v3(g.x, clamp(from.y || g.y + 1, g.y + .3, g.y + g.h), g.z);
  if (g.flat) { if (g.hp > 0 && g.hp < g.max * .6) { const b = g.parts[0]; b.q.multiply(tmpQ.setFromEuler(new THREE.Euler(rand(-.05, .05), rand(-.04, .04), rand(-.05, .05)))); b.p.y = b.home.p.y - rand(.02, .07); show3(b); } }
  else if (g.hp > 0 && dmg > 5) { const a = Math.atan2(from.x - g.x, from.z - g.z); q.x += Math.sin(a) * g.r * .8; q.z += Math.cos(a) * g.r * .8; chunks(q, 2, wood ? .22 : .16, wood ? 'wood' : 'stone', wood ? ['#6b5238', '#4d3a28'] : STONE, { x: g.x, z: g.z }, 3); smoke(q, 1, DUST, .5, .7); if (wood) for (let i = 0; i < 8; i++) leaf(g); }
  if ((g.type === 'pillar' || g.type === 'gate') && g.hp > 0) { const keep = Math.ceil(g.parts.length * (g.type === 'gate' ? 1 : .35 + .65 * g.hp / g.max)); while (g.parts.filter(b => b.fixed).length > keep) loosen([...g.parts].reverse().find(b => b.fixed), from, 3); const n = g.parts.filter(b => b.fixed); g.h = n.at(-1).p.y - g.y + .5; }
  if (g.hp <= 0) wreck(g, from, sch);
}
function loosen(b, from, pow) { b.fixed = 0; const dx = b.p.x - from.x, dz = b.p.z - from.z, L = Math.hypot(dx, dz) || 1, k = pow * rand(.5, 1.1); wake(b, dx / L * k + rand(-1, 1), rand(.2, .7) * pow, dz / L * k + rand(-1, 1)); }
function wreck(g, from, sch) {
  if (g.dead) return; g.dead = 1; if (g.solid) { const i = solids.indexOf(g.solid); if (i >= 0) solids.splice(i, 1); } const c = v3(g.x, g.y + Math.min(1.4, g.h * .4), g.z); game.broken = (game.broken || 0) + 1;
  if (g.type === 'tree') { const dx = g.x - from.x, dz = g.z - from.z, L = Math.hypot(dx, dz) || 1; g.fall = { t: 0, v: .25, ax: v3(dz / L, 0, -dx / L), dx: dx / L, dz: dz / L }; body(g.stump, { x: g.x, y: g.y - .1, z: g.z, ry: rand(TAU), s: Math.max(.5, g.sr * 1.15), r: g.sr, chip: 1, wood: 1 }).fixed = 1; chunks(c.setY(g.y + .7), 6, .4, 'wood', ['#c49a68', '#8a6844', '#5a4430'], null, 4); sfx('wood', .7); }
  else if (g.flat) { g.parts[0].gone = 1; show3(g.parts[0]); chunks(v3(g.x, g.y + .2, g.z), 5, .42, 'stone', STONE, null, 5); smoke(v3(g.x, g.y, g.z), 2, DUST, .8); }
  else if (g.type === 'rock' || g.type === 'pit') { const s = g.parts[0].s.x; g.parts[0].gone = 1; unsolid(g.parts[0]); const i = bodies.indexOf(g.parts[0]); if (i >= 0) bodies.splice(i, 1); show3(g.parts[0]); chunks(c, g.big ? 13 : 7, clamp(s * .5, .25, 1.1), 'stone', ['#8c8578', '#9b917f', '#7c7a74'], null, 5); smoke(c, 5, DUST, 1.2 + s * .3); g.lit = 0; }
  else { g.parts.forEach(b => { if (b.fixed) loosen(b, from, 4); }); chunks(c, 7, .3, 'stone', STONE, from, 5); smoke(c, 7, DUST, 1.5, 1.4); if (g.span?.up) { g.span.up = 0; g.span.arch.forEach((b, i) => later(() => { if (b.fixed) loosen(b, from, 1.5); }, 120 + i * 60)); shake(.5); } }
  if (!g.flat) { boom(.35); shake(.15); }
}
const leaf = g => P(v3(g.x + rand(-1, 1) * g.crown, g.y + g.h * rand(.4, .9), g.z + rand(-1, 1) * g.crown), v3(rand(-1, 1), rand(-.6, .4), rand(-1, 1)), { type: 5, mode: 1, b: .8, col: pick(['#b5702c', '#7a8a3a', '#a04a28']), size: .16, end: 1, life: 3.5, grav: .6, turb: 1.6 });

// ---- fire that spreads, water that conducts
function ignite(g) { if (g.type === 'pit') { g.lit = 1; return; } if (g.fire > 0 || g.charred || markAt(g.x, g.z, 2) > .5) return; g.fire = 9; fires.push(g); }
let creeping = 0;
function creep(x, z, n) { if (n < 1 || creeping > 26) return; for (let i = 0; i < 2; i++) { creeping++; later(() => { creeping--; const a = rand(TAU), X = x + Math.cos(a) * rand(1.2, 2.6), Z = z + Math.sin(a) * rand(1.2, 2.6); if (HALL.on || !LAND.on && Math.hypot(X, Z) < 8.6 || markAt(X, Z, 0) > .5 || markAt(X, Z, 2) > .3 || markAt(X, Z, 1) > .3 || groundH(X, Z) < -.9) return; mark('fire', X, Z, 1.1); puff('fire', v3(X, groundH(X, Z) + .2, Z), 7, 1.5, { spread: .5 }); for (const g of props) if (g.type === 'tree' && !g.dead && Math.hypot(g.x - X, g.z - Z) < 1.8) ignite(g); if (LAND.on) hitBlocks(v3(X, groundH(X, Z) + .5, Z), .9, 'fire', 0); creep(X, Z, n - 1); }, rand(500, 1100)); } }
let lastArc = -9;
function conduct(p) { // lightning runs through standing water to everything in it
  if (time.value - lastArc < .25 || markAt(p.x, p.z, 2) < .35) return; lastArc = time.value; const g = v3(p.x, groundH(p.x, p.z) + .15, p.z); for (let i = 0; i < 5; i++) { const a = rand(TAU), x = p.x + Math.cos(a) * rand(2, 5), z = p.z + Math.sin(a) * rand(2, 5); if (markAt(x, z, 2) > .35) lightning(g, v3(x, groundH(x, z) + .1, z), 'storm', .025, .3); }
  for (const e of near(p, 9)) if (!e.K.fly && markAt(e.x, e.z, 2) > .35) { lightning(g, foot(e).setY(groundH(e.x, e.z) + .4), 'storm', .035, .3); hurt(e, 9, 'storm', { st: ['stun', .8] }); }
}

// ---- levitation: tap something loose to lift it, then swipe to throw
let held = null, heldT = 0;
const canLift = b => !b.gone && b.r < 1.15 && (!b.fixed || (b.prop && b.prop.type === 'rock' && !b.prop.dead && !b.prop.big));
function pickAt(x, y) { let best = null, m = 1; for (const b of bodies) if (canLift(b)) { const D = b.p.distanceTo(camera.position); if (D > 24) continue; const s = screenOf(b.p); if (!s.front) continue; const d = Math.hypot(s.x - x, s.y - y) / (b.r * pxAt(D) + 16) + D * .006; if (d < m) { m = d; best = b; } } return best; }
function propAtScreen(d) { const p = camera.position.clone(); for (let i = 0; i < 90; i++) { p.addScaledVector(d, .4); if (p.y < groundH(p.x, p.z)) return null; const g = propAt(p, .05); if (g) return p; } return null; }
function grab(b) {
  if (b.prop && !b.prop.dead && b.fixed) { const g = b.prop; g.dead = 1; if (g.solid) { const i = solids.indexOf(g.solid); if (i >= 0) solids.splice(i, 1); } } b.fixed = 0; unsolid(b); b.awake = 0; b.v.set(0, 0, 0); held = b; heldT = 0; swing = 1; say('Leviter Surge', 0, 'Now throw it with the spell button'); sayT = 2.6; sfx('alter', .5); puff('alter', b.p, 16, 2, { spread: b.r }); game.lifts = (game.lifts || 0) + 1;
}
function throwHeld(g) {
  const b = held; if (!b) return; held = null; swing = 1; b.awake = 1; b.still = 0; if (g === 'D') { say('Depono', 1); return; }
  const D = DIRV[g] || [0, -1], t = target && !target.dead ? mid(target) : assist(), d = t.sub(b.p).normalize(), side = v3(Math.cos(yaw), 0, -Math.sin(yaw)); d.addScaledVector(side, D[0] * (target && !target.dead ? .12 : .55)); d.y += g === 'U' || !DIRV[g] ? .05 : .12 - D[1] * .06; d.normalize().multiplyScalar(27 - b.r * 6);
  b.v.set(0, 0, 0); wake(b, d.x, d.y, d.z); b.thrown = 3; b.hit = new Set(); say('Iacto', 1); sfx('down', .7); puff('alter', b.p, 14, 4); camera.userData.kick = 4;
}

// ---- physics
function propAt(p, r) { for (const g of props) if (!g.dead && !g.flat && g.r) { const dx = g.x - p.x, dz = g.z - p.z, R = (g.type === 'tree' ? g.sr + .1 : g.r) + r; if (dx * dx + dz * dz < R * R && p.y < g.y + g.h + r && p.y > g.y - .5) return g; } return LAND.on ? brickAt(p, r) : null; }
let slowT = 0;
function stepWorld(dt, raw) {
  if (!dt) return;
  if (held) {
    heldT += raw; const b = held, f = fwd(), t = player.pos.clone().addScaledVector(f, 2.6 + b.r * 1.5).add(v3(-Math.cos(yaw) * .25, .25 + Math.sin(time.value * 2) * .08, Math.sin(yaw) * .25)); t.y = Math.max(t.y, floorAt(t.x, t.z) + b.r); b.p.lerp(t, 1 - Math.exp(-raw * 6)); b.q.multiply(tmpQ.setFromEuler(new THREE.Euler(raw * .5, raw * .8, 0))); show3(b); if (Math.random() < raw * 40) puff('alter', b.p, 1, .6, { spread: b.r, size: .1 });
  }
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i]; if (!b.awake || b === held || b.gone) continue; const ff = bodyForce(b, dt); if (ff === 2) continue; if (!ff) b.v.y -= 17 * dt; b.p.addScaledVector(b.v, dt); const wl = b.w.length(); if (wl > .01) b.q.premultiply(tmpQ.setFromAxisAngle(tmpS.copy(b.w).multiplyScalar(1 / wl), wl * dt)); const sp = b.v.length(), f = floorAt(b.p.x, b.p.z) + (b.box ? boxH(b) : b.r * .72); if (b.box && sp > 3 && ramBlocks(b, sp, dt)) continue;
    if (b.thrown > 0) { b.thrown -= dt; if (Math.random() < dt * 50) puff('alter', b.p, 1, .5, { size: .12, spread: b.r * .5 }); const g = propAt(b.p, b.r * .4); if (g && g !== b.prop && sp > 6) { b.thrown = 0; strike(b.p.clone(), .8 + b.r, 'earth', 24 + b.r * 26, { clean: 1 }); b.v.multiplyScalar(-.25); boom(.25); } }
    if (sp > 5 && b.r > .16) for (const e of near(b.p, b.r + .3)) if (!(b.hit ||= new Set()).has(e) && Math.abs(mid(e).y - b.p.y) < e.K.h * .6 + b.r) { b.hit.add(e); hurt(e, Math.min(70, (b.thrown > 0 ? 14 : 5) + b.r * sp * 2), 'earth', { push: 4 + b.r * 6, st: b.r > .4 ? ['stun', .8] : undefined, from: { x: e.x - b.v.x, z: e.z - b.v.z } }); if (b.thrown > 0) { b.v.multiplyScalar(.45); chunks(b.p, 2, .14); } }
    if (b.p.y < f) {
      b.p.y = f; if (b.v.y < -5) { if (b.r > .3) { smoke(b.p.clone().setY(f - b.r * .5), 1, DUST, .4 + b.r * .5, .7); sfx('thud', Math.min(.6, b.r * .6), b.p); if (!b.chip && b.v.y < -9 && b.r > .45) crater(b.p.x, b.p.z, b.r * 1.3, .12); } if (b.thrown > 0 && b.r > .4) strike(b.p.clone(), b.r + .8, 'earth', 12, {}); b.thrown = 0; } b.v.y *= b.v.y < -1.5 ? -.26 : 0; const k = Math.exp(-dt * (b.lay ? 2.6 : 3.8)); b.v.x *= k; b.v.z *= k;
      const e = .35, gx = floorAt(b.p.x + e, b.p.z) - floorAt(b.p.x - e, b.p.z), gz = floorAt(b.p.x, b.p.z + e) - floorAt(b.p.x, b.p.z - e); if (Math.hypot(gx, gz) > .22) { b.v.x -= gx * 9 * dt; b.v.z -= gz * 9 * dt; }
      b.w.set(b.v.z, 0, -b.v.x).multiplyScalar(1 / Math.max(.2, b.r)); if (b.lay) { const y = tmpS.set(0, 1, 0).applyQuaternion(b.q), h = v3(y.x, 0, y.z); if (h.lengthSq() < .01) h.set(1, 0, 0); b.q.premultiply(tmpQ.setFromUnitVectors(y, h.normalize()).slerp(Q0, Math.exp(-dt * 7))); }
      if (b.box) settleBox(b, dt);
      if (Math.hypot(b.v.x, b.v.z) < .35 && Math.abs(b.v.y) < .5) { if ((b.still += dt) > .25) { b.awake = 0; b.v.set(0, 0, 0); b.hit = null; if (b.box) pileUp(b); else if (b.r > .42) { b.solid = { x: b.p.x, z: b.p.z, r: b.r * .85 }; solids.push(b.solid); } } } else b.still = 0;
    }
    const R = Math.hypot(b.p.x, b.p.z); if (!LAND.on && R > 46) { b.v.x -= b.p.x / R * 20 * dt; b.v.z -= b.p.z / R * 20 * dt; } show3(b);
  }
  for (const g of props) if (g.fall && !g.fall.done) { // timber
    const F = g.fall; F.v += Math.sin(Math.max(.12, F.t)) * 2.6 * dt; F.t = Math.min(1.5, F.t + F.v * dt); const slope = Math.atan2(groundH(g.x + F.dx * g.h * .7, g.z + F.dz * g.h * .7) - g.y, g.h * .7), end = Math.PI / 2 - slope - .06; if (F.t >= end) { F.t = end; F.done = 1; }
    tmpQ.setFromAxisAngle(F.ax, F.t); for (const b of g.parts) { b.q.copy(b.home.q).premultiply(tmpQ); b.p.copy(b.home.p); b.p.y += .35 * smooth(0, 1, F.t) * g.sr * 2; show3(b); }
    if (Math.random() < dt * 30 && !g.charred) leaf(g);
    if (F.done) { boom(.5); shake(.35); for (let u = 1; u < g.h * .95; u += 1.3) { const q = v3(g.x + F.dx * u, 0, g.z + F.dz * u); q.y = groundH(q.x, q.z); smoke(q, 1, DUST, 1, .9); for (const e of near(q, 1.4)) if (!e.felled || e.felled < time.value) { e.felled = time.value + 1; hurt(e, 38, 'earth', { st: ['stun', 2] }); } for (const h of props) if (h !== g && !h.dead && !h.flat && Math.hypot(h.x - q.x, h.z - q.z) < h.r + .6) hitProp(h, 30, q, 'earth'); if (LAND.on) hitBlocks(q.clone().setY(q.y + 1.6), 1.7, 'earth', 34); if (u < g.h * .6 && (LAND.on || Math.hypot(q.x, q.z) < 40)) { const l = { x: q.x, z: q.z, r: g.sr + .1 }; (g.logs ||= []).push(l); solids.push(l); } } if (!g.charred) for (let i = 0; i < 26; i++) leaf({ ...g, x: g.x + F.dx * g.h * .75, z: g.z + F.dz * g.h * .75, h: 2 }); }
  }
  slowT += dt; const slow = slowT > .3; if (slow) slowT = 0;
  for (let i = fires.length - 1; i >= 0; i--) {
    const g = fires[i], F = g.fall, k = 1 - g.fire / 9; g.fire -= dt; const at = u => v3(g.x + (F ? F.dx * Math.sin(F.t) * u : 0), g.y + u * (F ? Math.cos(F.t) : 1) + .3, g.z + (F ? F.dz * Math.sin(F.t) * u : 0));
    if (Math.random() < dt * 34) puff('fire', at(rand(0, g.h * Math.min(1, .3 + k * 2))), 2, 1.2, { spread: g.crown * .35, v: v3(0, 2.4, 0), size: .7, life: .9 }); if (Math.random() < dt * 3) smoke(at(g.h), 1, '#2a2422', 1.6, 2.2);
    if (slow) { if (markAt(g.x, g.z, 2) > .5) g.fire = 0; else { stamp(g.x, g.z, 1.2 + k * 1.6, (d, n, a) => up8(d, n, Math.min(1, a * 1.6) * (60 + 195 * k))); for (const e of near(at(1), 2)) hurt(e, 3, 'fire', { st: ['burn', 1.5] }); if (k > .35 && Math.random() < .12) creep(g.x, g.z, 1); for (const h of props) if (h.type === 'tree' && !h.dead && !h.fire && !h.charred && Math.random() < .03 && Math.hypot(h.x - g.x, h.z - g.z) < 6) ignite(h); } }
    if (g.fire <= 0) { fires.splice(i, 1); if (k > .7) { g.charred = 1; g.hp = Math.min(g.hp, 14); } }
  }
  for (const pit of props) if (pit.type === 'pit' && pit.lit && !pit.dead && Math.random() < dt * 40) puff('fire', v3(pit.x + rand(-.3, .3), pit.y + .35, pit.z + rand(-.3, .3)), 1, .5, { v: v3(0, 1.9, 0), size: .55, life: .7 });
  if (slow) {
    for (let i = embers.length - 1; i >= 0; i--) { const h = embers[i]; h.t -= .3; if (h.t < 8) stamp(h.x, h.z, h.r * 1.2, (d, n) => { if (d[n] > 186) d[n] -= 3; }); if (h.t <= 0) { stamp(h.x, h.z, h.r * 1.4, (d, n) => { if (d[n] > 186) d[n] = 186; }); embers.splice(i, 1); } }
    for (const e of foes) if (!e.dead && !e.K.fly) { if (markAt(e.x, e.z, 1) > .5) give(e, 'slow', .5); if (markAt(e.x, e.z, 0) > .86) hurt(e, 1.5, 'fire', { dot: 1 }); }
  }
  if (markN) { markTex.needsUpdate = true; markN = 0; }
}
// Zones and shouts that move loose things.
function drag(z, k, dt) { for (const b of bodies) if (!b.fixed && b !== held && b.r < 1.3) { const dx = z.x - b.p.x, dz = z.z - b.p.z, L = Math.hypot(dx, dz) || 1; if (L < z.r * 1.7) { b.awake = 1; b.still = 0; unsolid(b); const m = k * 3.2 * dt / Math.max(.5, b.r); b.v.x += (dx / L + dz / L * .8) * m; b.v.z += (dz / L - dx / L * .8) * m; b.v.y += (z.twist > 4 ? 30 : 12) * dt * (b.p.y < groundH(b.p.x, b.p.z) + (z.twist || 1) ? 1 : 0); b.w.set(rand(-3, 3), 4, rand(-3, 3)); } } }
// Put everything back for a new run.
function restoreWorld() {
  if (HALL.on) return hallMend();
  if (airs.length || props.some(g => g.air)) rootsBack();
  held = null; MARK.data.fill(0); markN = 0; markTex.needsUpdate = true; embers.length = fires.length = 0;
  for (let i = bodies.length - 1; i >= 0; i--) { const b = bodies[i]; unsolid(b); if (b.chip) { b.gone = 1; show3(b); bodies.splice(i, 1); } } for (const k of [...CH.stone, ...CH.wood, props.find(g => g.stump).stump]) { k.n = 0; k.use.length = 0; }
  const put = b => { b.gone = 0; b.awake = 0; b.thrown = 0; b.hit = null; b.v.set(0, 0, 0); b.p.copy(b.home.p); b.q.copy(b.home.q); if (!bodies.includes(b)) bodies.push(b); show3(b); };
  bodies.forEach(put); for (const g of props) { for (const l of g.logs || []) { const i = solids.indexOf(l); if (i >= 0) solids.splice(i, 1); } Object.assign(g, { dead: 0, hp: g.max, fall: null, fire: 0, charred: 0, logs: null }); if (g.type === 'pit') g.lit = 1; if (g.span) { g.span.up = 1; g.span.arch.forEach(b => { b.fixed = 1; }); } g.parts.forEach(b => { put(b); b.fixed = 1; }); if (g.type === 'pillar' || g.type === 'gate') g.h = g.parts.at(-1).p.y - g.y + .5; if (g.solid && !solids.includes(g.solid)) solids.push(g.solid); }
}
for (const g of props) if (g.span) g.span.arch.forEach(b => { b.fixed = 1; });
