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
// One height function drives the ground mesh, everything standing on it, and ground decals.
function groundH(x, z) {
  const r = Math.hypot(x, z) || .001;
  let h = ((noise2(x * .06 + 9, z * .06 + 4) - .5) * 2 + (noise2(x * .21, z * .21) - .5) * .3) * smooth(7, 18, r);
  const lake = smooth(.3, .72, -z / r);
  h += smooth(38, 74, r) * (1 - lake) * (7 + 12 * noise2(x * .045, z * .045));
  h -= lake * smooth(29, 48, r) * 5;
  return h;
}

// ---- surfaces: tiling detail textures made at load. rg = slope, b = height, a = cavity.
const SURF = { stone: 0, bark: 1, skin: 2, cloth: 3, metal: 4, soil: 5, plain: 6 };
const ROUGH = { stone: .82, bark: .9, skin: .62, cloth: .88, metal: .3, soil: .95, plain: .5 };
const surfTex = (() => {
  const N = 256, out = new Uint8Array(N * N * 4 * 7), H = new Float32Array(N * N);
  const h = (x, y, p, s) => hash2(((x % p) + p) % p + s * 17.3, ((y % p) + p) % p + s * 5.1);
  const pn = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h(i, j, p, s), h(i + 1, j, p, s), u), lerp(h(i, j + 1, p, s), h(i + 1, j + 1, p, s), u), v); };
  const fb = (u, v, p, s, o = 5) => { let a = .5, t = 0; for (let k = 0; k < o; k++) { t += a * pn(u * p, v * p, p, s + k); p *= 2; a *= .5; } return t; };
  const cell = (u, v, p, s) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const d = Math.hypot(i + m + h(i + m, j + n, p, s) - x, j + n + h(i + m, j + n, p, s + 3) - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b - a]; };
  const F = [
    (u, v) => { const w = fb(u, v, 4, 1, 3) * .12, c = cell(u + w, v + w, 4, 2)[1]; return fb(u, v, 5, 3) * .75 + smooth(0, .05, c) * .07 - (pn(u * 64, v * 64, 64, 4) > .8 ? .07 : 0); },
    (u, v) => { const w = fb(u, v, 4, 5, 3), r = Math.abs(pn(u * 14 + w * 3, v * 3, 14, 6) - .5) * 2; return Math.pow(r, .6) * .7 + fb(u, v, 10, 7, 4) * .35; },
    (u, v) => { const c = cell(u, v, 26, 8), d = cell(u, v, 9, 9); return smooth(0, .3, c[1]) * .07 + smooth(0, .12, d[1]) * .05 + fb(u, v, 5, 10, 5) * .5; },
    (u, v) => { const a = Math.sin(u * TAU * 48), b = Math.sin(v * TAU * 48); return .035 * Math.max(a, b) + fb(u, v, 4, 11, 5) * .6; },
    (u, v) => fb(u, v, 6, 12, 5) * .22 + (pn(u * 3, v * 90, 90, 13) > .8 ? .05 : 0),
    (u, v) => { const c = cell(u, v, 22, 14); return fb(u, v, 6, 15, 5) * .7 + smooth(.42, .1, c[0]) * .22 * (h(Math.floor(u * 22), Math.floor(v * 22), 22, 1) > .5 ? 1 : 0); },
  ];
  F.push((u, v) => fb(u, v, 5, 16, 5) * .16 + pn(u * 80, v * 80, 80, 17) * .03);
  F.forEach((f, L) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = f(x / N, y / N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = (a, b) => H[((b + N) % N) * N + (a + N) % N], c = g(x, y), k = (L * N * N + y * N + x) * 4, av = (g(x - 4, y) + g(x + 4, y) + g(x, y - 4) + g(x, y + 4)) / 4; out[k] = clamp(128 + (g(x + 1, y) - g(x - 1, y)) * 700, 0, 255); out[k + 1] = clamp(128 + (g(x, y + 1) - g(x, y - 1)) * 700, 0, 255); out[k + 2] = clamp(c * 255, 0, 255); out[k + 3] = clamp(150 + (c - av) * 900, 0, 255); }
  });
  const t = new THREE.DataArrayTexture(out, N, N, 7); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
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
function creatureMat(opt = {}) {
  const u = { uFlash: { value: 0 }, uTint: { value: new Col() }, uTintA: { value: 0 }, uDis: { value: 0 }, uDisC: { value: new Col('#ff8a3a') }, uRimK: { value: opt.rim ?? .7 }, uGlow: { value: 1 }, uRim: rimColor, uSurf: { value: surfTex }, uTile: { value: opt.tile || 1.3 }, uBump: { value: opt.bump || 1 } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: opt.side || THREE.FrontSide, envMapIntensity: opt.env ?? 1.05 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute float glow;attribute vec3 surf;varying float vGlow;varying vec3 vOP,vON,vSurf;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;vOP=position;vON=normal;vSurf=surf;');
    s.fragmentShader = 'varying float vGlow;varying vec3 vOP,vON,vSurf;uniform float uFlash,uTintA,uDis,uRimK,uGlow,uTile,uBump;uniform vec3 uTint,uDisC,uRim;uniform highp sampler2DArray uSurf;uniform mat3 normalMatrix;\n' + GLSL_NOISE + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dn=uDis>0.?fbm(vOP.xy*5.+vOP.z*4.):1.; if(uDis>0.&&dn<uDis)discard;
        float lay=floor(vSurf.x+.5);vec3 tw=pow(abs(normalize(vON)),vec3(4.));tw/=tw.x+tw.y+tw.z;vec3 tp=vOP*uTile;
        vec4 tx=texture(uSurf,vec3(tp.zy,lay)),ty=texture(uSurf,vec3(tp.xz,lay)),tz=texture(uSurf,vec3(tp.xy,lay));
        vec4 dt=tx*tw.x+ty*tw.y+tz*tw.z;float cav=dt.a*1.7;
        vec3 dN=vec3(0.,tx.g-.5,tx.r-.5)*tw.x+vec3(ty.r-.5,0.,ty.g-.5)*tw.y+vec3(tz.r-.5,tz.g-.5,0.)*tw.z;
        float big=texture(uSurf,vec3(tp.xy*.17+tp.z*.13,0.)).b;
        diffuseColor.rgb*=mix(1.,(.45+.55*cav)*(.72+.55*dt.b)*(.7+.62*big),1.-min(1.,vGlow));
        diffuseColor.rgb=mix(diffuseColor.rgb,uTint,uTintA);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vSurf.y+(.5-dt.b)*.35,.12,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vSurf.z*(1.-uTintA);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal-normalMatrix*dN*1.5*uBump);')
      .replace('#include <emissivemap_fragment>', `
        float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
        totalEmissiveRadiance+=vColor*(vGlow*uGlow+.04)*(1.-uTintA)+uRim*rim*uRimK*.5+vec3(uFlash);
        if(uDis>0.)totalEmissiveRadiance+=uDisC*6.*(1.-smoothstep(0.,.09,dn-uDis));`);
  };
  m.u = u;
  return m;
}
