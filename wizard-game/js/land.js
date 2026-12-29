// The open world: a mile of hills, lakes, roads and woods, and what streams in around you as you walk.
// The land is the same for everyone and every visit; only what you did to it is remembered.
const EDGE = 726;
const TN = new Float32Array(65536); { let s = 77123; for (let i = 0; i < 65536; i++) { s = Math.imul(s ^ s >>> 15, 1 | s); s = s + Math.imul(s ^ s >>> 7, 61 | s) ^ s; TN[i] = ((s ^ s >>> 14) >>> 0) / 4294967296; } }
function tn(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = i & 255, b = i + 1 & 255, c = (j & 255) << 8, d = (j + 1 & 255) << 8; return (TN[c | a] * (1 - u) + TN[c | b] * u) * (1 - v) + (TN[d | a] * (1 - u) + TN[d | b] * u) * v; }
const seeded = n => { let s = (n * 2654435761 + 1013904223) >>> 0; return (a = 1, b) => { s = Math.imul(s ^ s >>> 15, 1 | s); s = s + Math.imul(s ^ s >>> 7, 61 | s) ^ s; const r = ((s ^ s >>> 14) >>> 0) / 4294967296; return b === undefined ? r * a : a + r * (b - a); }; };

// ---- the map. r: flat ground, lift: metres above the country round it, foes: who holds it.
const PLACES = [
  { id: 'ember', n: 'Emberwick', t: 'village', x: 0, z: 0, r: 44, lift: 3, safe: 1, houses: 11 },
  { id: 'castle', n: 'Hollowmere Castle', t: 'castle', x: 250, z: -400, r: 62, lift: 17, foes: ['king', 'hexer', 'hexer', 'brute', 'wraith', 'wraith', 'gloom', 'gloom', 'gloom'], lv: 7 },
  { id: 'camp', n: 'Goblin Camp', t: 'camp', x: 118, z: 84, r: 24, foes: ['gloom', 'gloom', 'gloom', 'gloom', 'bat'], lv: 1 },
  { id: 'ring', n: 'The Moonring', t: 'ring', x: -126, z: -86, r: 22, lift: 7, foes: ['wraith', 'bat', 'bat', 'bat'], lv: 1 },
  { id: 'fen', n: 'Fenbrook', t: 'village', x: -230, z: 150, r: 40, houses: 9, safe: 1 },
  { id: 'bridge', n: 'The Long Bridge', t: 'bridge', x: 150, z: -150, r: 5, foes: ['brute', 'gloom', 'gloom', 'hexer'], lv: 3 },
  { id: 'abbey', n: 'Palemoon Abbey', t: 'abbey', x: -370, z: -190, r: 34, lift: 4, foes: ['wraith', 'wraith', 'wraith', 'hexer', 'hexer'], lv: 3 },
  { id: 'mill', n: 'Millhallow', t: 'mill', x: 330, z: 40, r: 30, lift: 9, houses: 3, safe: 1 },
  { id: 'fort', n: 'Fort Brackenhold', t: 'fort', x: 60, z: 330, r: 38, lift: 5, foes: ['brute', 'brute', 'gloom', 'gloom', 'gloom', 'gloom', 'hexer'], lv: 4 },
  { id: 'spire', n: 'The Crooked Spire', t: 'spire', x: -120, z: -450, r: 26, lift: 14, rival: 1, lv: 4 },
  { id: 'wall', n: 'The Old Wall', t: 'wall', x: -470, z: 60, r: 6, foes: ['brute', 'hexer', 'gloom', 'gloom', 'gloom'], lv: 4 },
  { id: 'high', n: 'Highmoor', t: 'village', x: 480, z: 330, r: 44, lift: 12, houses: 11, safe: 1 },
  { id: 'salt', n: 'Saltmarsh', t: 'village', x: -400, z: 470, r: 38, houses: 9, safe: 1 },
  { id: 'gate', n: 'Ravensgate', t: 'keep', x: 540, z: -180, r: 34, lift: 10, rival: 3, lv: 6 },
];
const ROADS = [['ember', 'camp'], ['ember', 'ring'], ['ember', 'fen'], ['ember', 'bridge'], ['bridge', 'castle'], ['ring', 'abbey'], ['camp', 'mill'], ['ember', 'fort'], ['mill', 'high'], ['fort', 'high'], ['fen', 'wall'], ['fen', 'salt'], ['ring', 'spire'], ['spire', 'castle'], ['mill', 'gate'], ['gate', 'castle'], ['fort', 'salt'], ['abbey', 'wall']];
const placeOf = id => PLACES.find(p => p.id === id) || ISLES.find(p => p.id === id), tracks = [];
let WOODS = null;
function rawH(x, z) {
  const e = Math.max(Math.abs(x), Math.abs(z)), big = tn(x / 230 + 40.3, z / 230 + 11.7) * .62 + tn(x / 117 + 3.1, z / 117 + 71.3) * .26 + tn(x / 57 + 90, z / 57 + 8) * .12;
  return (big - .43) * 78 + (tn(x / 24 + 5, z / 24 + 19) - .5) * 2.4 + (tn(x / 8, z / 8 + 50) - .5) * .5 + smooth(640, 768, e) * 60;
}
function shapeLand() { // about half a second, once
  const { N, S, R } = LAND, H = LAND.h = new Float32Array(N * N), D = new Uint8Array(N * N), W = R * 2; LAND.heap = new Uint16Array(W * W); WOODS = new Uint8Array(N * N);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) H[k] = rawH(i * S - R, j * S - R);
  const each = (x, z, r, f) => { const i0 = Math.max(0, Math.floor((x - r + R) / S)), i1 = Math.min(N - 1, Math.ceil((x + r + R) / S)), j0 = Math.max(0, Math.floor((z - r + R) / S)), j1 = Math.min(N - 1, Math.ceil((z + r + R) / S)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i * S - R - x, j * S - R - z); if (d <= r) f(j * N + i, d); } };
  // the gorge under the long bridge
  const br = placeOf('bridge'); for (let u = -150; u <= 150; u += 3) { const x = br.x + u * .55, z = br.z - u * .84, dp = 21 * (1 - smooth(90, 150, Math.abs(u))); each(x, z, 34, (k, d) => { const t = (2 + 8 * (1 - smooth(60, 150, Math.abs(u)))) - dp; H[k] = Math.min(H[k], lerp(t, H[k], smooth(9, 34, d))); }); }
  // farms, shrines and lone ruins, dotted wherever there is dry and fairly level ground
  const rnd = seeded(5); for (let c = -7; c <= 7; c++) for (let e = -7; e <= 7; e++) { const x = c * 96 + rnd(-26, 26), z = e * 96 + rnd(-26, 26), kind = rnd(), h = landH(x, z); if (rnd() < .42 || h < 1.5 || Math.hypot(landH(x + 9, z) - landH(x - 9, z), landH(x, z + 9) - landH(x, z - 9)) > 8 || PLACES.some(p => Math.hypot(p.x - x, p.z - z) < p.r + (p.t === 'bridge' || p.t === 'wall' ? 105 : 48)) || Math.max(Math.abs(x), Math.abs(z)) > 640) continue; PLACES.push({ id: `w${c}_${e}`, t: kind < .34 ? 'farm' : kind < .56 ? 'ruin' : kind < .72 ? 'shrine' : kind < .86 ? 'walls' : 'hut', x, z, r: 11, wild: 1, seed: (c + 9) * 31 + e }); }
  PLACES.push({ id: 'palace', n: 'The Ice Palace', t: 'palace', x: -350, z: -390, r: 46, lift: 5, ch: 2, lv: 6, foes: ['gloom', 'gloom', 'hexer', 'gloom', 'bat', 'bat', 'wraith', 'gloom', 'hexer', 'wraith', 'brute', 'brute', 'queen'] }); // only a snowy clearing until chapter two
  for (const p of PLACES) { p.y = Math.max(landH(p.x, p.z), 1.6) + (p.lift || 0); if (p.t === 'bridge' || p.t === 'wall') continue; const out = p.r + (p.wild ? 14 : 24 + (p.lift || 0) * 1.9); each(p.x, p.z, out, (k, d) => { H[k] = lerp(p.y + (H[k] - p.y) * .01, H[k], smooth(p.r, out, d)); }); }
  for (const t of TRIALS) if (t.isle === undefined && !t.at) { const y = landH(t.x, t.z); each(t.x, t.z, 26, (k, d) => { H[k] = lerp(y + (H[k] - y) * .06, H[k], smooth(12, 26, d)); }); }
  // roads: worn earth, raised clear of the water
  const way = (a, b, w) => { const L = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L, bend = (tn(a.x * .1 + 3, b.z * .1) - .5) * L * .3, pts = []; for (let u = 0; u <= L; u += 1.6) { const t = u / L, s = Math.sin(t * Math.PI) * bend + Math.sin(t * 9 + a.x) * 5 * Math.sin(t * Math.PI), x = lerp(a.x, b.x, t) + nx * s, z = lerp(a.z, b.z, t) + nz * s; pts.push([x, z]); } for (const [x, z] of pts) each(x, z, w + 6, (k, d) => { if (H[k] < WATER_Y + 1.3) H[k] = lerp(WATER_Y + 1.3, H[k], smooth(w * .6, w + 5, d)); D[k] = Math.max(D[k], 255 * (1 - smooth(w * .45, w + 1.2, d))); }); if (w > 2) tracks.push(pts); };
  // over the gorge the road is the bridge itself
  const ends = [{ x: br.x + .84 * 62, z: br.z + .55 * 62 }, { x: br.x - .84 * 62, z: br.z - .55 * 62 }]; br.ends = ends;
  for (const [a, b] of ROADS) { const p = placeOf(a), q = placeOf(b); if (a === 'bridge') way(ends[0], q, 2.6); else if (b === 'bridge') way(p, ends[1], 2.6); else way(p, q, 2.6); }
  for (const p of PLACES) { if (p.t === 'bridge' || p.t === 'wall') continue; const k0 = { village: .5, castle: .8, camp: .85, fort: .8, keep: .8 }[p.t] || .45; each(p.x, p.z, p.r * k0, (k, d) => { D[k] = Math.max(D[k], (150 + 60 * TN[k & 65535]) * (1 - smooth(p.r * k0 * .55, p.r * k0, d))); }); }
  for (const e of ends) e.y = landH(e.x, e.z);
  // woodland, and the maps the graphics card reads
  const hf = new Uint16Array(N * N), L = new Uint8Array(N * N * 4), toHalf = THREE.DataUtils.toHalfFloat;
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const x = i * S - R, z = j * S - R, a = H[k - (i > 0)], b = H[k + (i < N - 1)], c = H[k - (j > 0 ? N : 0)], d = H[k + (j < N - 1 ? N : 0)], nx = (a - b) / (2 * S), nz = (c - d) / (2 * S), q = 1 / Math.sqrt(1 + nx * nx + nz * nz);
    WOODS[k] = 255 * smooth(.45, .62, tn(x / 96 + 17, z / 96 + 33) * .8 + tn(x / 31, z / 31 + 5) * .2) * (H[k] < .2 || q < .72 ? 0 : 1) * (1 - D[k] / 255);
    hf[k] = toHalf(H[k]); L[k * 4] = (nx * q * .5 + .5) * 255; L[k * 4 + 1] = (nz * q * .5 + .5) * 255; L[k * 4 + 2] = D[k]; L[k * 4 + 3] = WOODS[k];
  }
  const map = (d, f, t) => { const m = new THREE.DataTexture(d, N, N, f, t); m.minFilter = m.magFilter = THREE.LinearFilter; m.needsUpdate = true; return m; }; landU.uHgt.value = map(hf, THREE.RedFormat, THREE.HalfFloatType); landU.uLnd.value = map(L, THREE.RGBAFormat, THREE.UnsignedByteType); LAND.dirt = D; LAND.map = L;
}
const cellOf = (x, z) => clamp(Math.round((z + LAND.R) / LAND.S), 0, LAND.N - 1) * LAND.N + clamp(Math.round((x + LAND.R) / LAND.S), 0, LAND.N - 1);

// ---- the ground: three nested grids that slide along under you, bent to shape on the graphics card
const ringMesh = (n, hole) => { const p = [], idx = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { p.push(i - n / 2, 0, j - n / 2); if (i < n && j < n && Math.max(Math.abs(i + .5 - n / 2), Math.abs(j + .5 - n / 2)) > hole) { const k = j * (n + 1) + i; idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); return g; };
const rings = [[.6, 160, 0, 0], [3, 96, 15, .1], [8, 144, 16.5, .8]].map(([s, n, hole, drop]) => { const mat = creatureMat({ rim: 0, bump: 1.15, env: .7, world: 1, ground: 1, roam: 1 }), m = new THREE.Mesh(ringMesh(n, hole), mat); m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return { m, s, drop, u: mat.u.uRing.value }; });
function slideRings(x, z) { for (const r of rings) r.u.set(Math.round(x / r.s) * r.s, Math.round(z / r.s) * r.s, r.s, r.drop); }

// ---- lasting marks travel with you: 6 m tiles are put away as you leave them and laid down again when you return
const TILE = 6, tiles = new Map(), tileAt = new Array(256).fill(null);
function stowTile(slot) { const key = tileAt[slot]; if (key === null) return; const N = MARK.N, d = MARK.data, sx = slot % 16 * 16, sz = (slot >> 4) * 16; let any = 0; for (let j = 0; j < 16 && !any; j++) for (let i = 0, k = ((sz + j) * N + sx) * 4; i < 64; i++) any |= d[k + i]; if (!any) { tiles.delete(key); return; } const t = new Uint8Array(1024); for (let j = 0; j < 16; j++) { const k = ((sz + j) * N + sx) * 4; t.set(d.subarray(k, k + 64), j * 64); } tiles.set(key, t); }
function moveMarks(x, z, force) {
  const cx = Math.round(x / TILE), cz = Math.round(z / TILE); if (!force && Math.abs(x - MARK.x) < 9 && Math.abs(z - MARK.z) < 9) return; const N = MARK.N, d = MARK.data;
  for (let j = cz - 8; j < cz + 8; j++) for (let i = cx - 8; i < cx + 8; i++) { const slot = (j + 8 & 15) * 16 + (i + 8 & 15), key = i + ',' + j; if (tileAt[slot] === key) continue; stowTile(slot); tileAt[slot] = key; const t = tiles.get(key), sx = slot % 16 * 16, sz = (slot >> 4) * 16; for (let r = 0; r < 16; r++) { const k = ((sz + r) * N + sx) * 4; t ? d.set(t.subarray(r * 64, r * 64 + 64), k) : d.fill(0, k, k + 64); } }
  MARK.x = cx * TILE; MARK.z = cz * TILE; markU.uMarkC.value.set(MARK.x, MARK.z); markTex.needsUpdate = true;
}

// ---- woods, boulders and flowers, in 48 m squares. Near ones are solid and can be felled; far ones are only seen.
const SQ = 48, squares = new Map(), wild = { near: new Set(), at: null, felled: new Set() };
const farCrown = (g, keep, big) => { const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, s = g.attributes.shade, P = [], M = [], T = [], S = []; for (let i = 0; i < p.count; i += 6 * keep) { const c = v3(); for (let k = 0; k < 6; k++) c.add(v3().fromBufferAttribute(p, i + k)); c.multiplyScalar(1 / 6); for (let k = 0; k < 6; k++) { const q = v3().fromBufferAttribute(p, i + k).sub(c).multiplyScalar(big).add(c); P.push(q.x, q.y, q.z); M.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k)); T.push(t.getX(i + k), t.getY(i + k)); S.push(s.getX(i + k)); } } const o = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); o.setAttribute('position', F(P, 3)); o.setAttribute('normal', F(M, 3)); o.setAttribute('uv', F(T, 2)); o.setAttribute('shade', F(S, 1)); return o; };
const RP = { // roaming pools
  oak: pool(KIT.oak[0], stoneMat, 100), oakC: pool(KIT.oak[1], KIT.oak[2], 100), pine: pool(KIT.pine[0], stoneMat, 130), pineC: pool(KIT.pine[1], KIT.pine[2], 130), stump: pool(one(ASSET.geo.stump, '#6b5a45', 'bark'), stoneMat, 120),
  farOak: pool(farCrown(KIT.oak[1], 9, 2.5), KIT.oak[2], 900, false), farPine: pool(farCrown(KIT.pine[1], 3, 1.6), KIT.pine[2], 1300, false),
  farTrunk: pool(mergeParts([[new THREE.CylinderGeometry(.13, .34, 4, 5, 1, true), '#6b5a48', { p: [0, 1.8, 0], m: 'bark' }]]), stoneMat, 2200, false),
  rock: [0, 1, 2, 3, 4].map(i => pool(one(ASSET.geo['rock' + i], '#fff', 'stone'), stoneMat, 60)), boulder: pool(one(ASSET.geo.boulder, '#fff', 'cliff'), stoneMat, 90), pit: pool(one(ASSET.geo.pit, '#8c867c', 'stone'), stoneMat, 12),
  glow: pool(...KIT.glow, 90, false), glowFar: pool(...KIT.glowFar, 170, false), fern: pool(...KIT.fern, 420, false), petals: KIT.petals.map(g => pool(g, propMat, 160, false)),
};
const roamPools = Object.values(RP).flat(); for (const k of roamPools) k.m.visible = false;
const LEAFC = { oak: ['#7a2c24', '#8a3a28', '#45603a', '#4e6236', '#3c5836', '#566636', '#4a6438', '#9a3a26'], pine: ['#3c5a34', '#4a6838', '#34502f', '#56703e'], rock: ['#8c8578', '#9b917f', '#7c7a74', '#a1967f'] };
function loose3(k, o) { const s = typeof o.s === 'number' ? v3(o.s, o.s, o.s) : v3(...o.s), b = { k, i: 0, p: v3(o.x, o.y, o.z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, 0)), s, r: o.r || s.x, wood: o.wood, v: v3(), w: v3(), awake: 0, still: 0, fixed: 1, col: new Col(o.c || '#fff') }; b.home = { p: b.p.clone(), q: b.q.clone() }; return b; }
function thing(type, x, z, o) { const g = { type, x, z, y: landH(x, z), r: .8, h: 3, hp: 60, parts: [], ...o }; g.max = g.hp; if (g.block) g.solid = { x, z, r: g.block }; for (const b of g.parts) b.prop = g; return g; }
const xmasAt = p => [p.x + (p.t === 'mill' ? -9 : 4.6), p.z + (p.t === 'mill' ? 8 : 5.2)]; // every town has its own tree, near the well
function square(i, j) { // everything that grows or lies in one square
  const key = i + ',' + j; let q = squares.get(key); if (q) return q; q = { key, i, j, x: (i + .5) * SQ, z: (j + .5) * SQ, trees: [], rocks: [], flora: [], props: null }; squares.set(key, q); const rnd = seeded((i + 40) * 97 + (j + 40) * 7919), pk = a => a[rnd() * a.length | 0];
  const free = (x, z, m) => Math.max(Math.abs(x), Math.abs(z)) < 760 && LAND.dirt[cellOf(x, z)] < 40 && !TRIALS.some(t => t.isle === undefined && Math.hypot(t.x - x, t.z - z) < 11) && !q.trees.some(t => Math.hypot(t.x - x, t.z - z) < m) && !PLACES.some(p => { const d = Math.hypot(p.x - x, p.z - z); return p.t === 'bridge' ? Math.abs((x - p.x) * .55 - (z - p.z) * .84) < 7 && d < 74 : p.t === 'wall' ? Math.abs(x - p.x) < 5 && Math.abs(z - p.z) < 150 : d < p.r * (p.wild ? 1.25 : 1.05) + 2; });
  for (let n = 0; n < 24; n++) { const x = (i + rnd()) * SQ, z = (j + rnd()) * SQ, w = WOODS[cellOf(x, z)] / 255, h = landH(x, z), pine = tn(x / 70 + 9, z / 70) + (h > 16 ? .25 : 0) > .5, s = pine ? rnd(1.2, 3) : rnd(1.1, 2.3), a = rnd(TAU), c = pk(LEAFC[pine ? 'pine' : 'oak']); if (rnd() > w * .62 + .025 || h < -.4 || !free(x, z, 3.4)) continue; q.trees.push({ x, z, s, a, c, pine, lit: pine && hash2(x, z) < .1, id: `${key},${n}` }); }
  for (const p of PLACES) if (p.safe) { const [x, z] = xmasAt(p); if (Math.floor(x / SQ) === i && Math.floor(z / SQ) === j) q.trees.push({ x, z, s: 1.75, a: 0, c: '#2c5230', pine: true, lit: 1, id: 'xmas,' + key }); }
  for (let n = 0; n < 5; n++) { const x = (i + rnd()) * SQ, z = (j + rnd()) * SQ, big = rnd() < .18, s = big ? rnd(1.3, 3.2) : rnd(.25, .95), t = rnd() * 5 | 0, a = rnd(TAU), c = pk(LEAFC.rock); if (landH(x, z) < -1 || !free(x, z, 2)) continue; q.rocks.push({ x, z, s, big, t, a, c }); }
  for (let n = 0; n < 34; n++) { const x = (i + rnd()) * SQ, z = (j + rnd()) * SQ, t = rnd() < .2 + WOODS[cellOf(x, z)] / 255 * .7 ? 3 : tn(x / 14, z / 14) * 3 | 0; if (landH(x, z) < -.7 || LAND.dirt[cellOf(x, z)] > 60) continue; q.flora.push({ x, z, t, a: rnd(TAU), s: t === 3 ? rnd(1.1, 2.4) : rnd(.7, 1.3), c: t === 3 ? pk(['#5c7a36', '#6f8a3c', '#4a6a34']) : '#fff' }); }
  for (const t of roam.grown || []) if (Math.floor(t.x / SQ) === i && Math.floor(t.z / SQ) === j) q.trees.push(t);
  trimSquare(q); return q;
}
function growTree(t) { const y = landH(t.x, t.z), o = { x: t.x, y, z: t.z, ry: t.a, s: t.s, r: (t.pine ? .26 : .42) * t.s }; return thing('tree', t.x, t.z, { r: o.r + .25, block: o.r + .3, h: (t.pine ? 7 : 5.6) * t.s, hp: 40 + t.s * 14, stump: RP.stump, sr: o.r, crown: (t.pine ? 1.4 : 2.4) * t.s, id: t.id, parts: [loose3(t.pine ? RP.pine : RP.oak, { ...o, wood: 1 }), loose3(t.pine ? RP.pineC : RP.oakC, { ...o, c: t.c }), ...(t.lit ? [loose3(RP.glow, o)] : [])] }); }
function growSquare(q) { // the solid, breakable version
  if (q.props) return q.props; const P = q.props = [];
  for (const t of q.trees) { const g = growTree(t); P.push(g); if (wild.felled.has(t.id)) layDown(g); }
  for (const r of q.rocks) { const y = landH(r.x, r.z) + r.s * (r.big ? .36 : .28), b = loose3(r.big ? RP.boulder : RP.rock[r.t], { x: r.x, y, z: r.z, ry: r.a, s: r.s, r: r.s * (r.big ? .8 : .55), c: r.c }); P.push(thing('rock', r.x, r.z, { r: r.s * .82, block: r.s > .55 ? r.s * .82 : 0, h: r.s, hp: r.big ? 90 : 26 + r.s * 24, big: r.big ? 1 : 0, parts: [b] })); }
  return P;
}
// A tree felled on an earlier visit is found lying where it would have dropped.
function layDown(g) { const a = hash2(g.x, g.z) * TAU, dx = Math.sin(a), dz = Math.cos(a); g.dead = 1; g.solid = null; g.fall = { t: 1.5, v: 0, ax: v3(dz, 0, -dx), dx, dz, done: 1 }; const slope = Math.atan2(landH(g.x + dx * g.h * .7, g.z + dz * g.h * .7) - g.y, g.h * .7); tmpQ.setFromAxisAngle(g.fall.ax, Math.PI / 2 - slope - .06); for (const b of g.parts) { b.q.copy(b.home.q).premultiply(tmpQ); b.p.y += .7 * g.sr; } }
const put3 = (k, x, y, z, a, s, c) => { if (k.n >= k.cap) return; const i = k.n++; tmpM.makeRotationY(a); tmpM.scale(tmpS.set(s, s, s)); tmpM.setPosition(x, y, z); k.m.setMatrixAt(i, tmpM); k.m.setColorAt(i, FC.set(c)); }, FC = new Col();
// Gather what is near into the live lists, and lay out the far woods.
function plant(px, pz, far) {
  const ci = Math.floor(px / SQ), cj = Math.floor(pz / SQ), near = []; for (const k of roamPools) if (k !== RP.stump) k.n = 0;
  const reach = far ? 8 : 6; for (let j = cj - reach; j <= cj + reach; j++) for (let i = ci - reach; i <= ci + reach; i++) {
    if (i < -16 || j < -16 || i > 15 || j > 15) continue; const q = square(i, j), D = Math.hypot(q.x - px, q.z - pz); if (D > 370) continue; const solid = D < 74;
    if (solid) near.push(q); else for (const t of q.trees) if (!wild.felled.has(t.id)) { const y = landH(t.x, t.z); put3(t.pine ? RP.farPine : RP.farOak, t.x, y, t.z, t.a, t.s, t.c); put3(RP.farTrunk, t.x, y, t.z, t.a, t.s * (t.pine ? .75 : 1), '#fff'); if (t.lit) put3(RP.glowFar, t.x, y, t.z, t.a, t.s, '#fff'); }
    if (D < 66) for (const f of q.flora) put3(f.t === 3 ? RP.fern : RP.petals[f.t], f.x, landH(f.x, f.z), f.z, f.a, f.s, f.c);
  }
  const out = []; for (const q of near) for (const g of growSquare(q)) { let ok = 1; for (const b of g.parts) if (!b.gone && b.k.n < b.k.cap) { b.i = b.k.n++; b.k.m.setColorAt(b.i, b.col); show3(b); } else ok = 0; if (ok || g.dead) out.push(g); }
  for (const k of roamPools) { k.m.count = k.n; k.m.instanceMatrix.needsUpdate = true; if (k.m.instanceColor) k.m.instanceColor.needsUpdate = true; } RP.stump.m.count = RP.stump.n;
  return out;
}
