// Shared helpers: maths, terrain height, geometry merging, and the creature/prop material.
const V3 = THREE.Vector3, Col = THREE.Color, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z);
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
}

const ARENA = 36, WATER_Y = -1.6;
let seaY = WATER_Y; // where the water stands right now: a flood lifts it
// One height function drives the ground mesh, everything standing on it, and ground decals.
// The open world (js/land.js) swaps in its own height map; everything below reads whichever is on.
const LAND = { on: 0, N: 769, S: 2, R: 768, h: null, heap: null };
const HALL = { on: 0, R: 27 }; // the duelling hall (js/hall.js): a flat round floor inside a ring wall
const landU = { uHgt: { value: null }, uLnd: { value: null }, uWarm: { value: null }, uWarmK: { value: 0 } }; // uWarm: lamplight and window light lying on the world
function landH(x, z) { const N = LAND.N, u = clamp((x + LAND.R) / LAND.S, 0, N - 1.001), v = clamp((z + LAND.R) / LAND.S, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i, h = LAND.h; return (h[k] * (1 - f) + h[k + 1] * f) * (1 - g) + (h[k + N] * (1 - f) + h[k + N + 1] * f) * g; }
// Rubble piles up: how deep it lies on each square metre.
function heapAt(x, z) { const W = LAND.R * 2, u = clamp(x + LAND.R - .5, 0, W - 1.001), v = clamp(z + LAND.R - .5, 0, W - 1.001), i = u | 0, j = v | 0, k = j * W + i, H = LAND.heap, a = H[k], b = H[k + 1], c = H[k + W], d = H[k + W + 1]; if (!(a | b | c | d)) return 0; const f = u - i, g = v - j; return ((a * (1 - f) + b * f) * (1 - g) + (c * (1 - f) + d * f) * g) * .005; }
function groundH(x, z) {
  if (LAND.sky) { const y = LAND.sky(x, z, 6); return y === null ? landH(x, z) : y; } // standing on an island
  if (LAND.on) return landH(x, z) - craterAt(x, z) + heapAt(x, z);
  if (HALL.on) return HALL.dip ? HALL.dip(x, z) : 0; // the floor of the hall, and the holes broken in it
  const r = Math.hypot(x, z) || .001;
  let h = ((noise2(x * .06 + 9, z * .06 + 4) - .5) * 2 + (noise2(x * .21, z * .21) - .5) * .3) * smooth(7, 18, r);
  const lake = smooth(.3, .72, -z / r);
  h += smooth(38, 74, r) * (1 - lake) * (7 + 12 * noise2(x * .045, z * .045));
  h -= lake * smooth(29, 48, r) * 5;
  return h - craterAt(x, z);
}

// ---- what spells have done to the ground, kept for the whole run: one texel per 37 cm.
// r = burnt (over .75 still glowing), g = frost, b = wet, a = crater depth (1 = 1.6 m)
const MARK = { N: 256, R: 48, D: 1.6, x: 0, z: 0, data: new Uint8Array(256 * 256 * 4) }; // x, z: the middle of the patch it covers. Texels wrap round, so the patch can follow you
const markTex = new THREE.DataTexture(MARK.data, MARK.N, MARK.N, THREE.RGBAFormat); markTex.minFilter = markTex.magFilter = THREE.LinearFilter; markTex.wrapS = markTex.wrapT = THREE.RepeatWrapping; markTex.needsUpdate = true;
function markAt(x, z, ch) { // bilinear, matching what the graphics card reads
  const N = MARK.N, u = (x / MARK.R * .5 + .5) * N - .5, v = (z / MARK.R * .5 + .5) * N - .5, i = Math.floor(u), j = Math.floor(v); if (Math.abs(x - MARK.x) > 47.7 || Math.abs(z - MARK.z) > 47.7) return 0;
  const M = N - 1, f = u - i, g = v - j, a = i & M, b = i + 1 & M, c = (j & M) * N, e = (j + 1 & M) * N, d = MARK.data; return ((d[(c + a) * 4 + ch] * (1 - f) + d[(c + b) * 4 + ch] * f) * (1 - g) + (d[(e + a) * 4 + ch] * (1 - f) + d[(e + b) * 4 + ch] * f) * g) / 255;
}
function craterAt(x, z) { return markAt(x, z, 3) * MARK.D; }

// ---- surfaces: scanned materials in two texture arrays (colour; normal + roughness). The order matches assets/t0..t15.
const SURF = { stone: 0, bark: 1, skin: 2, cloth: 3, metal: 4, soil: 5, plain: 6, leather: 7, castle: 8, slate: 9, slab: 10, grass: 11, mud: 12, cliff: 13, wood: 14, tiles: 15 };
const ROUGH = { stone: .85, bark: .92, skin: .55, cloth: .9, metal: .36, soil: .95, plain: .5, leather: .5, castle: .9, slate: .6, slab: .82, grass: .95, mud: .92, cliff: .9, wood: .5, tiles: .6 };
const LAYER_SCALE = [.42, .6, 2, 2.2, .9, .4, 1.5, 1.8, .16, .2, .5, .3, .34, .16, 1.3, .2]; // repeats per metre
function layerTex(kind, srgb) {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(N * N * 4 * LAYERS);
  for (let i = 0; i < LAYERS; i++) { x.drawImage(ASSET.img['t' + i + kind], 0, 0, N, N); out.set(x.getImageData(0, 0, N, N).data, i * N * N * 4); }
  const t = new THREE.DataArrayTexture(out, N, N, LAYERS); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const albTex = layerTex('c', true), nraTex = layerTex('n', false), markU = { uMark: { value: markTex }, uMarkC: { value: new THREE.Vector2() }, uQuake: { value: new THREE.Vector4() }, uTime: { value: 0 } };
// Which surface a part has: said outright (m), or read from its colour, or the model's default.
const GOLD = ['#d8a850', '#c9a04a', '#e0a848', '#ffcf6a', '#cfd6e2', '#9aa0a8'], WOOD = ['#4a3428', '#6a4a32', '#5a3e2a', '#8a5a34', '#5a4030', '#3e2c20', '#6b4a34'];

// Merge many shapes into one geometry, so a whole creature is a few draw calls.
// part: [geometry, colour, {p, r, s, g(low), m(surface), facet, rough}]
function mergeParts(parts, base = 'stone') {
  const pos = [], nor = [], col = [], glow = [], surf = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new Col();
  for (const [geo0, color, o = {}] of parts) {
    const g = geo0.index ? geo0.toNonIndexed() : geo0.clone();
    if (o.flat && geo0.userData.crisp) { g.deleteAttribute('normal'); g.computeVertexNormals(); }
    const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    m.compose(v3(...(o.p || [0, 0, 0])), q.setFromEuler(e.set(...(o.r || [0, 0, 0]))), v3(...s));
    g.applyMatrix4(m); c.set(color);
    const n = g.attributes.position.count, kind = o.m || (GOLD.includes(color) ? 'metal' : WOOD.includes(color) ? 'bark' : base), L = SURF[kind];
    for (const v of g.attributes.position.array) pos.push(v);
    for (const v of g.attributes.normal.array) nor.push(v);
    for (let i = 0; i < n; i++) { col.push(c.r, c.g, c.b); glow.push(o.g || 0); surf.push(L, o.rough ?? ROUGH[kind], kind === 'metal' ? .95 : 0); }
    g.dispose();
  }
  const out = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k);
  out.setAttribute('position', F(pos, 3)); out.setAttribute('normal', F(nor, 3));
  out.setAttribute('color', F(col, 3)); out.setAttribute('glow', F(glow, 1)); out.setAttribute('surf', F(surf, 3));
  return out;
}
const crisp = g => { g.userData.crisp = 1; return g; };
const geo = {
  box: softBox(), ball: new THREE.SphereGeometry(1, 24, 16), cone: new THREE.ConeGeometry(1, 1, 18, 3),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18), taper: new THREE.CylinderGeometry(.6, 1, 1, 18, 4), oct: crisp(new THREE.OctahedronGeometry(1)),
  spike: crisp(new THREE.ConeGeometry(1, 1, 6).translate(0, .5, 0)), torus: new THREE.TorusGeometry(1, .12, 12, 40),
  rock: lumpy(4, .5, 1, 3), blob: lumpy(4, .2, 5), limb: new THREE.CapsuleGeometry(.5, .6, 6, 16).translate(0, -.5, 0).scale(1, .82, 1),
};
function smoothNormals(g) { // average normals of vertices that share a spot, so nothing looks faceted
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const a = m.get(k(i)) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); m.set(k(i), a); }
  for (let i = 0; i < p.count; i++) { const a = m.get(k(i)), L = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / L, a[1] / L, a[2] / L); } return g;
}
function softBox() { // a block with worn edges
  const g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5), p = g.attributes.position, v = v3(), c = v3(), r = .07, f = t => Math.sign(t) * (Math.abs(t) > .29 ? (Math.abs(t) > .49 ? .5 : .43) : Math.abs(t));
  for (let i = 0; i < p.count; i++) { v.set(f(p.getX(i)), f(p.getY(i)), f(p.getZ(i))); c.set(clamp(v.x, r - .5, .5 - r), clamp(v.y, r - .5, .5 - r), clamp(v.z, r - .5, .5 - r)); v.sub(c); if (v.lengthSq() > 0) v.setLength(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); }
  return smoothNormals(g);
}
function lumpy(detail, amt, seed, oct = 2) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let k = 1 - amt / 2, a = amt * .75, f = 1.7;
    for (let o = 0; o < oct; o++) { const n = noise2(x * f + z * 1.3 * f + seed + 20, y * f * 1.1 + z * .6 * f + seed + 20); k += a * (oct > 2 && o ? 1 - Math.abs(n * 2 - 1) - .4 : n); a *= .4; f *= 2.3; }
    p.setXYZ(i, x * k, y * k, z * k);
  }
  return smoothNormals(g);
}
// A paving slab cut from a ring: even joints on every side, worn round edge.
function slab(r0, r1, a0, a1, h = .3, gap = .035, bev = .045) {
  const n = 6, loop = (ins, y) => { const o = [], R0 = r0 + ins, R1 = r1 - ins; for (const [r, d] of [[R1, 1], [R0, -1]]) for (let i = 0; i <= n; i++) { const t = d > 0 ? i / n : 1 - i / n, k = (gap / 2 + ins) / Math.max(r, .2), a = lerp(a0 + k, a1 - k, t); o.push([Math.sin(a) * r, y, Math.cos(a) * r]); } return o; };
  const L = [loop(0, 0), loop(0, h - bev), loop(bev * .3, h - bev * .3), loop(bev, h)], P = [], tri = (...v) => v.forEach(q => P.push(...q)), m = 2 * (n + 1);
  for (let k = 0; k < 3; k++) for (let i = 0; i < m; i++) { const j = (i + 1) % m, a = L[k][i], b = L[k][j], c = L[k + 1][j], d = L[k + 1][i]; tri(a, b, c); tri(a, c, d); }
  const T = L[3]; for (let i = 0; i < n; i++) { const a = T[i], b = T[i + 1], c = T[m - 2 - i], d = T[m - 1 - i]; tri(a, b, c); tri(a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return smoothNormals(g);
}
// A continuous sculpted form: a spine of [x, y, z, halfWidth, halfHeight] rings, smoothed between.
function loft(pts, rings = 36, seg = 20) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => v3(p[0], p[1], p[2]))), pos = [], idx = [], n = pts.length - 1, up = v3(), side = v3(), t = v3();
  const w = (k, u) => { const f = u * n, i = Math.min(n - 1, Math.floor(f)), g = f - i, a = pts[Math.max(0, i - 1)][k], b = pts[i][k], d = pts[i + 1][k], e = pts[Math.min(n, i + 2)][k]; return Math.max(.001, b + .5 * g * (d - a + g * (2 * a - 5 * b + 4 * d - e + g * (3 * (b - d) + e - a)))); };
  for (let j = 0; j <= rings; j++) { const u = j / rings, o = c.getPoint(u); c.getTangent(u, t); side.crossVectors(Math.abs(t.y) > .93 ? up.set(0, 0, -Math.sign(t.y)) : up.set(0, 1, 0), t).normalize(); up.crossVectors(t, side); const a = w(3, u), b = w(4, u); for (let i = 0; i <= seg; i++) { const q = i / seg * TAU; pos.push(o.x + side.x * Math.cos(q) * a + up.x * Math.sin(q) * b, o.y + side.y * Math.cos(q) * a + up.y * Math.sin(q) * b, o.z + side.z * Math.cos(q) * a + up.z * Math.sin(q) * b); if (j < rings && i < seg) { const k = j * (seg + 1) + i; idx.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return smoothNormals(g);
}
// A membrane stretched between finger bones that fan from a wrist, with a scalloped, billowing edge.
function membrane(root, tips, sag = .18, belly = .12) {
  const pos = [], idx = [], S = 7, R = 7; for (let f = 0; f < tips.length - 1; f++) for (let i = 0; i <= S; i++) for (let j = 0; j <= R; j++) { const u = i / S, w = j / R, q = tips[f].clone().lerp(tips[f + 1], u), sc = 1 - Math.sin(u * Math.PI) * sag * w, p = root.clone().lerp(q, w * sc); p.y += Math.sin(u * Math.PI) * w * belly; pos.push(p.x, p.y, p.z); if (i < S && j < R) { const k = f * (S + 1) * (R + 1) + i * (R + 1) + j; idx.push(k, k + 1, k + R + 1, k + 1, k + R + 2, k + R + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return smoothNormals(g);
}
const bone = (a, b, r0, r1) => loft([[a.x, a.y, a.z, r0, r0], [(a.x + b.x) / 2, (a.y + b.y) / 2 + .02, (a.z + b.z) / 2, (r0 + r1) / 2, (r0 + r1) / 2], [b.x, b.y, b.z, r1, r1]], 10, 8);
// A deep hood, open at the front, drooping at the crown.
function cowl() { const g = new THREE.SphereGeometry(1, 40, 24, .62, TAU - 1.24, 0, 2.5), p = g.attributes.position; g.rotateY(Math.PI / 2); for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = 1 + .05 * Math.sin(Math.atan2(x, z) * 9 + y * 3); x *= f; if (y > .2) z += (y - .2) * -.35; if (z > .3) { z += .22; x *= 1.04; } if (y < -.3) { x *= 1 + (-.3 - y) * .7; z *= 1 + (-.3 - y) * .5; } p.setXYZ(i, x, y, z); } g.computeVertexNormals(); return g; }
// Hanging cloth: folds deepen toward a ragged hem. Bottom at y=-.5, top at .5, like a cone.
function robe(folds = 9, seed = 1, rag = .12, a0 = 0, a1 = TAU) {
  const A = 64, R = 12, pos = [], idx = []; for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const t = j / R, a = a0 + (a1 - a0) * i / A, k = 1 - t, w = Math.sin(a * folds + seed + t * 1.5) * .5 + Math.sin(a * (folds * 2 + 1) + seed * 3) * .22, r = (.13 + .87 * Math.pow(k, .8)) * (1 + w * .17 * k); pos.push(Math.sin(a) * r, t - .5 + (j ? 0 : rag * (noise2(a * 5 + 9, seed) - .3)), Math.cos(a) * r); if (j < R && i < A) { const q = j * (A + 1) + i; idx.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const GLSL_NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
`;

// Physically based, plus: tri-planar surface detail, glowing vertices, rim light, status tint, hit flash and a burning dissolve.
const rimColor = { value: new Col('#ffb27a') };
const GLSL_MARK = `uniform vec4 uQuake;float quakeY(vec2 p){float d=length(p-uQuake.xy);return uQuake.z*sin(d*.5-uQuake.w*8.)*smoothstep(75.,20.,d);}uniform sampler2D uMark;uniform vec2 uMarkC;vec4 markAt(vec2 p){return any(greaterThan(abs(p-uMarkC),vec2(47.7)))?vec4(0.):texture2D(uMark,p/${(MARK.R*2).toFixed(1)}+.5);}\n`;
// the open world's height and surface maps: r height; r,g slope, b bare earth, a woodland
const GLSL_LAND = `uniform sampler2D uHgt,uLnd;vec2 landUV(vec2 p){return ((p+${LAND.R.toFixed(1)})/${LAND.S.toFixed(1)}+.5)/${LAND.N.toFixed(1)};}\n`;
// opt.world: shows the lasting marks. opt.ground: blends grass, mud and cliff by the three surf weights.
function creatureMat(opt = {}) {
  const u = { uFlash: { value: 0 }, uTint: { value: new Col() }, uTintA: { value: 0 }, uDis: { value: 0 }, uDisC: { value: new Col('#ff8a3a') }, uRimK: { value: opt.rim ?? .7 }, uGlow: { value: 1 }, uRim: rimColor, uAlb: { value: albTex }, uNra: { value: nraTex }, uTile: { value: opt.tile || 1.3 }, uBump: { value: opt.bump || 1 }, uMark: markU.uMark, uMarkC: markU.uMarkC, uQuake: markU.uQuake, uTime: markU.uTime, ...landU, uRing: { value: new THREE.Vector4() } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: !opt.block && !opt.roam, side: opt.side || THREE.FrontSide, envMapIntensity: opt.env ?? 1.05 });
  m.defines = { ...(m.defines || {}), ...(opt.world ? { WORLD: 1 } : {}), ...(opt.ground ? { GROUND: 1 } : {}), ...(opt.roam ? { ROAM: 1 } : {}), ...(opt.block ? { BLOCK: 1 } : {}), ...(opt.dry ? { DRY: 1 } : {}) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = `varying float vGlow;varying vec3 vOP,vON,vSurf,vWP;
      #ifdef BLOCK
      attribute vec3 inset;attribute vec4 aB;attribute vec3 aO;varying vec3 vBp,vBs;
      #elif !defined(ROAM)
      attribute float glow;attribute vec3 surf;
      #endif
      #ifdef ROAM
      uniform vec4 uRing;
      #endif\n` + GLSL_LAND + GLSL_MARK + s.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        #ifdef ROAM
        vec2 rp=position.xz*uRing.z+uRing.xy;{vec2 q=texture2D(uLnd,landUV(rp)).rg*2.-1.;objectNormal=vec3(q.x,sqrt(max(.05,1.-dot(q,q))),q.y);}
        #define GP rp
        #else
        #define GP position.xz
        #endif
        #ifdef GROUND
        float cd=markAt(GP).a;{float e=.4;vec2 gd=vec2(markAt(GP+vec2(e,0.)).a-markAt(GP-vec2(e,0.)).a,markAt(GP+vec2(0.,e)).a-markAt(GP-vec2(0.,e)).a)*${(MARK.D/.8).toFixed(2)};objectNormal=normalize(objectNormal+vec3(gd.x,0.,gd.y));}
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef ROAM
        transformed=vec3(rp.x,texture2D(uHgt,landUV(rp)).r-uRing.w,rp.y);vGlow=0.;vOP=transformed;vON=objectNormal;vSurf=vec3(0.);
        #elif defined(BLOCK)
        vBs=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vBp=position;
        transformed-=inset*min(vec3(.3),.028/max(vBs,vec3(.001)));vOP=transformed*vBs+aO;vON=normal;vSurf=vec3(aB.x,aB.y,0.);vGlow=aB.z;
        #else
        vGlow=glow;vOP=position;vON=normal;vSurf=surf;
        #endif
        #ifdef GROUND
        transformed.y-=cd*${MARK.D.toFixed(2)};transformed.y+=quakeY(GP);
        #endif
        vec4 wq=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;
        #ifndef BLOCK
        vOP*=length(instanceMatrix[1].xyz);
        #endif
        #endif
        vWP=(modelMatrix*wq).xyz;`);
    s.fragmentShader = 'uniform sampler2D uWarm;uniform float uWarmK;varying float vGlow;varying vec3 vOP,vON,vSurf,vWP;uniform float uFlash,uTintA,uDis,uRimK,uGlow,uTile,uBump,uTime;uniform vec3 uTint,uDisC,uRim;uniform highp sampler2DArray uAlb,uNra;uniform mat3 normalMatrix;\n#ifdef BLOCK\nvarying vec3 vBp,vBs;\n#endif\nfloat glz=1.;vec3 glit=vec3(0.);\n#ifdef ROAM\nuniform vec4 uRing;vec3 rn;\n#endif\n#if !defined(USE_COLOR)&&!defined(USE_INSTANCING_COLOR)\n#define vColor diffuseColor.rgb*.3\n#endif\n' + GLSL_LAND
      + `const float LS[16]=float[16](${LAYER_SCALE.map(x => x.toFixed(3)).join()});\n` + GLSL_NOISE + GLSL_MARK + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dn=uDis>0.?fbm(vOP.xy*5.+vOP.z*4.):1.; if(uDis>0.&&dn<uDis)discard;
        vec3 alb,dN;float rgh,met=vSurf.z;
        #ifdef GROUND
        vec2 gp=vWP.xz;vec3 gw=vSurf;
        #ifdef ROAM
        {vec4 L=texture2D(uLnd,landUV(gp));vec2 q=L.rg*2.-1.;rn=vec3(q.x,sqrt(max(.05,1.-dot(q,q))),q.y);float pn=fbm(gp*.11),sh=smoothstep(-.5,-1.3,vWP.y),di=clamp(smoothstep(.25,.62,L.b+(pn-.5)*.5)+smoothstep(.62,.78,pn)*.55+sh,0.,1.),ro=smoothstep(.36,.6,length(q)+(pn-.5)*.12);
        gw=vec3((1.-di)*(1.-ro),di*(1.-ro),ro);vec3 gc=mix(vec3(.074,.102,.019),vec3(.205,.174,.034),pn*pn*1.5);gc=mix(gc,vec3(.05,.066,.018),L.a*.65);gc=mix(gc,vec3(.082,.074,.036),di);gc=mix(gc,vec3(.274,.195,.098),sh*.7);diffuseColor.rgb=mix(gc,vec3(.184,.171,.15),ro);}
        #endif
        float far=smoothstep(14.,60.,length(vViewPosition));
        vec3 a0=mix(texture(uAlb,vec3(gp*LS[11],11.)).rgb,texture(uAlb,vec3(gp*LS[11]*.23,11.)).rgb,.35+.4*far),a1=mix(texture(uAlb,vec3(gp*LS[12],12.)).rgb,texture(uAlb,vec3(gp*LS[12]*.27,12.)).rgb,.3+.4*far),a2=texture(uAlb,vec3(gp*LS[13],13.)).rgb;
        #ifdef ROAM
        if(gw.z>.02){vec3 t=pow(abs(rn),vec3(3.));t/=t.x+t.y+t.z;a2=a2*t.y+texture(uAlb,vec3(vWP.zy*LS[13],13.)).rgb*t.x+texture(uAlb,vec3(vWP.xy*LS[13],13.)).rgb*t.z;}
        #endif
       
        gw=max(gw*(.35+3.*vec3(a0.g,a1.g,a2.g)),0.);gw=pow(gw,vec3(2.));gw/=gw.x+gw.y+gw.z+1e-4;
        alb=a0*gw.x+a1*gw.y+a2*gw.z;alb=pow(alb*6.4,vec3(1.45))/6.4*mix(.7,1.25,fbm(gp*.35));vec3 gn=texture(uNra,vec3(gp*LS[11],11.)).rgb*gw.x+texture(uNra,vec3(gp*LS[12],12.)).rgb*gw.y+texture(uNra,vec3(gp*LS[13],13.)).rgb*gw.z;
        dN=vec3(gn.r-.5,0.,.5-gn.g)*1.6;rgh=clamp(.62+gn.b*.4,.1,1.);met=0.;
        #ifdef ROAM
        dN*=1.-.65*gw.z;rgh=mix(rgh,.95,gw.z);
        #endif
        #else
        float lay=floor(vSurf.x+.5);vec3 tw=pow(abs(normalize(vON)),vec3(5.));tw/=tw.x+tw.y+tw.z;vec3 tp=vOP*uTile*LS[int(lay)];
        alb=texture(uAlb,vec3(tp.zy,lay)).rgb*tw.x+texture(uAlb,vec3(tp.xz,lay)).rgb*tw.y+texture(uAlb,vec3(tp.xy,lay)).rgb*tw.z;
        vec3 nx=texture(uNra,vec3(tp.zy,lay)).rgb,ny=texture(uNra,vec3(tp.xz,lay)).rgb,nz=texture(uNra,vec3(tp.xy,lay)).rgb;
        dN=vec3(0.,nx.g-.5,nx.r-.5)*tw.x+vec3(ny.r-.5,0.,ny.g-.5)*tw.y+vec3(nz.r-.5,nz.g-.5,0.)*tw.z;
        rgh=clamp(vSurf.y+(nx.b*tw.x+ny.b*tw.y+nz.b*tw.z-.6)*.55,.1,1.);
        {float near=smoothstep(11.,2.,length(vViewPosition));vec2 fq=tw.x>.5?tp.zy:tw.y>.5?tp.xz:tp.xy;vec3 fn=texture(uNra,vec3(fq*4.3+.37,lay)).rgb;vec2 fg=(fn.rg-.5)*near;dN+=tw.x>.5?vec3(0.,fg.y,fg.x):tw.y>.5?vec3(fg.x,0.,fg.y):vec3(fg,0.);rgh=clamp(rgh+(fn.b-.6)*.4*near,.08,1.);
        alb*=mix(1.12,.62,smoothstep(.04,.42,length(dN)));alb*=.82+.36*fbm(vOP.xz*.8+vOP.y*.9+4.);}
        if(lay==2.||lay==3.||lay==7.){ // skin and cloth: blotches, grime and pores, so nothing reads as moulded plastic
          float mo=fbm(vOP.xy*3.4+vOP.z*2.3+3.),fi=fbm(vOP.zy*11.+vOP.x*9.);alb=pow(alb*6.4,vec3(1.5))/6.4;
          alb*=mix(.55,1.35,mo)*mix(.8,1.15,fi);if(lay==2.)alb*=mix(vec3(1.12,.92,.86),vec3(.94,1.04,1.02),mo);
          dN*=1.9;rgh=clamp(rgh+(fi-.5)*.35+.06,.2,1.);}
        #endif
        diffuseColor.rgb*=mix(vec3(1.),alb*6.4,1.-min(1.,vGlow));
        #ifdef BLOCK
        {vec3 e=(.5-abs(vBp))*vBs;float a=min(e.x,min(e.y,e.z)),c=max(e.x,max(e.y,e.z)),b=e.x+e.y+e.z-a-c;diffuseColor.rgb*=mix(lay==8.?.86:.62,1.,smoothstep(0.,.07,b));
        if(vGlow>1.){vec3 q=abs(vBp)*vBs,g=abs(fract(vOP*2.6+vec3(.5))-.5);float ld=min(g.y,vBs.x>vBs.z?g.x:g.z),gl=smoothstep(.03,.075,ld);diffuseColor.rgb*=gl;float pn=vn(floor(vOP.xy*2.6)+floor(vOP.z*2.6)),ro=fbm(vOP.xy*1.7+vOP.z*1.7),fz=smoothstep(.19,.045,ld+(fbm((vOP.xy+vOP.zy)*9.)-.5)*.16)*gl; // old glass: a lit room behind it, frost creeping in from the leads
        glz=gl*(.30+.55*pn+.75*smoothstep(.25,.75,ro))*(1.-.45*fz);diffuseColor.rgb=mix(diffuseColor.rgb*.55,vec3(.62,.70,.78),fz*.8);rgh=mix(.07+.05*pn,.62,fz);dN=vec3((pn-.5)*.10,(ro-.5)*.12,(pn-.5)*.10)+dN*fz*.5;}
        else if(uWarmK>0.&&lay!=14.){ // years of weather: rain streaks, damp at the foot, snow blown against it
          float hg=vWP.y-texture2D(uHgt,landUV(vWP.xz)).r,al=vWP.x+vWP.z,st=smoothstep(.48,.78,fbm(vec2(al*3.1,vWP.y*.42)))*(1.-abs(vON.y)),bl=fbm(vec2(al*.9,vWP.y*.8)+9.);diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.62,.56),st*.75)*mix(.80,1.14,bl);
          float dp=smoothstep(1.1,.1,hg+(bl-.5)*.9);diffuseColor.rgb*=1.-.38*dp;rgh=mix(rgh,rgh*.62,dp*.8);float dr=smoothstep(.17,.03,hg+(fbm(vec2(al*1.7,3.))-.5)*.34+(vn(vWP.xz*13.+vWP.y*11.)-.5)*.10)*step(-.2,hg);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.72,.80),dr*.9);rgh=mix(rgh,.78,dr);dN*=1.-.6*dr;}}
        #endif
        vec4 mk=vec4(0.);float ember=0.;
        #ifdef WORLD
        mk=markAt(vWP.xz);
        if(mk.r+mk.g+mk.b>.004){
          float nn=fbm(vWP.xz*2.3+vWP.y*1.7),upf=smoothstep(.2,.8,normalize(inverseTransformDirection(vNormal,viewMatrix)).y);
          float bn=smoothstep(.12,.55,mk.r+(nn-.5)*.5),fr=smoothstep(.15,.6,mk.g+(nn-.5)*.55)*(.45+.55*upf),wt=smoothstep(.1,.6,mk.b+(.5-nn)*.4)*(1.-fr);
          diffuseColor.rgb*=mix(1.,.09+.1*nn,bn);rgh=mix(rgh,.97,bn);
          ember=smoothstep(.74,1.,mk.r)*smoothstep(.45,.75,vn(vWP.xz*9.+vWP.y*7.)*.6+nn*.5)*(.7+.3*sin(uTime*3.+nn*20.));
          float pud=wt*smoothstep(.42,.6,1.-nn)*upf;diffuseColor.rgb*=1.-.5*wt;rgh=mix(rgh,.35,wt*.7);rgh=mix(rgh,.05,pud);dN*=1.-pud*.95;
          float ck=smoothstep(.06,.0,abs(fbm(vWP.xz*1.4+7.)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.62,.76,.86),vec3(.9,.96,1.),nn)*(1.-.3*ck),fr*.88);rgh=mix(rgh,.22+.3*nn,fr);dN*=1.-.55*fr;met*=1.-fr;
        }
        #endif
        #if defined(WORLD)&&!defined(DRY)
        {float su=normalize(inverseTransformDirection(vNormal,viewMatrix)).y,sn=fbm(vWP.xz*.7+3.),sc=1.;
        #ifdef ROAM
        su=rn.y;sc=(1.-.52*smoothstep(.35,.85,texture2D(uLnd,landUV(vWP.xz)).b+(sn-.5)*.5))*smoothstep(-1.5,-1.,vWP.y);
        #endif
        #ifdef BLOCK
        if(lay==14.)sc=0.;
        #endif
        #ifdef GROUND
        sc*=smoothstep(.02,.2,.25-mk.a)*mix(.82,1.,smoothstep(.3,.5,sn));
        #endif
        sc*=smoothstep(.5,.74,su+(sn-.5)*.3)*(1.-smoothstep(.1,.35,mk.r))*(1.-.75*smoothstep(.2,.6,mk.b));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.76,.85)*(.84+.3*fbm(vWP.xz*3.1)),sc*.93);rgh=mix(rgh,.72,sc);dN*=1.-.7*sc;met*=1.-sc;
        if(sc>.05){float D=length(vViewPosition),nr=smoothstep(16.,2.,D);vec3 s1=texture(uNra,vec3(vWP.xz*.9,12.)).rgb,s2=texture(uNra,vec3(vWP.xz*3.7+.4,11.)).rgb;vec2 g=(s1.rg-.5)*.55+(s2.rg-.5)*.45*nr;dN+=vec3(g.x,0.,-g.y)*1.5*sc;diffuseColor.rgb*=mix(1.,1.07-.5*length(g),sc);
          float k=exp2(floor(log2(190./max(D,.8))));vec2 q=vWP.xz*k,c=floor(q);float h=h21(c+.5),tw2=h21(c+77.);vec3 V=normalize(cameraPosition-vWP);float gl=pow(max(0.,sin(dot(V,vec3(h,tw2,1.-h))*70.+h*60.)),10.);glit=vec3(.8+.4*h,.95,1.2-.3*h)*step(.972,tw2)*gl*smoothstep(.45,.12,length(q-c-.5))*sc*smoothstep(26.,5.,D);}}
        #endif
        vec3 fairy=vec3(0.);
        #ifdef BLOCK
        if(lay==1.&&vBs.y<.45&&max(vBs.x,vBs.z)>1.8&&vColor.r>.02){ // fairy lights strung along the timber
          float al=vBs.x>vBs.z?vBp.x*vBs.x:vBp.z*vBs.z,ac=floor(al/.42);vec2 q=vec2((fract(al/.42)-.5)*.42,vBp.y*vBs.y+.03*sin(ac*2.));
          float bu=smoothstep(.075,.045,length(q)),k=mod(ac,5.);vec3 fc=k<1.?vec3(1.,.09,.06):k<2.?vec3(.08,.9,.2):k<3.?vec3(1.,.66,.18):k<4.?vec3(.15,.4,1.):vec3(1.,.85,.6);
          fairy=fc*bu*(4.2+2.2*sin(uTime*2.2+ac*2.4+floor(vOP.y)));diffuseColor.rgb*=1.-bu;}
        #endif
        diffuseColor.rgb=mix(diffuseColor.rgb,uTint,uTintA);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rgh;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met*(1.-uTintA);')
      .replace('#include <normal_fragment_maps>', '\n#ifdef ROAM\nif(uRing.z>1.)normal=normalize(normalMatrix*rn);\n#endif\nnormal=normalize(normal+normalMatrix*dN*1.7*uBump);')
      .replace('#include <emissivemap_fragment>', `
        float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
        totalEmissiveRadiance+=vColor*(vGlow*uGlow*glz+.03)*(1.-uTintA)+uRim*rim*uRimK*.26+glit*(.55+.5*uWarmK)+vec3(uFlash)+vec3(3.4,.75,.08)*ember+fairy;
        if(uWarmK>0.){float wm=texture2D(uWarm,vWP.xz/${(LAND.R*2).toFixed(1)}+.5).r;if(wm>.004)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.56,.24)*wm*uWarmK*exp(-max(0.,vWP.y-texture2D(uHgt,landUV(vWP.xz)).r)*.2)*(.75+.25*dot(normal,normalize(vViewPosition)));}
        if(uDis>0.)totalEmissiveRadiance+=uDisC*6.*(1.-smoothstep(0.,.09,dn-uDis));`);
  };
  m.customProgramCacheKey = () => 'c' + (opt.world ? 1 : 0) + (opt.ground ? 1 : 0) + (opt.roam ? 1 : 0) + (opt.block ? 1 : 0) + (opt.dry ? 1 : 0);
  m.u = u;
  return m;
}

// ---- page elements, and things remembered on this device
const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('spellwake.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('spellwake.' + k, JSON.stringify(v)); } catch { } } };
