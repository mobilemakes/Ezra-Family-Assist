// Fruit catalogue: shape, procedural skin + flesh shaders, juice colour, decorations.
// Every vertex carries `fpos`: its position in the fruit's own normalised space
// (roughly a unit sphere). Shaders colour by fpos, so any slice shows a correct
// cross-section: rind, flesh, seeds, cores.
import * as THREE from 'three';
import { geometryToData } from './slicer.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const NOISE = /* glsl */ `
float h3(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=0.5; float s=0.0; for(int i=0;i<4;i++){ s+=a*vnoise(p); p*=2.03; a*=0.5; } return s; }
float cell(vec3 p){ vec3 i=floor(p); vec3 f=fract(p); float d=9.0;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
    vec3 g=vec3(float(x),float(y),float(z));
    vec3 o=vec3(h3(i+g),h3(i+g+11.3),h3(i+g+27.1));
    d=min(d,length(g+o-f)); }
  return d; }
`;

const v3 = (c) => `vec3(${c.map((x) => x.toFixed(3)).join(',')})`;

// Citrus family share one recipe: peel, pith, wedge segments around an axis.
function citrus({ peel, flesh, pith, axis = 'y' }) {
  const ax = axis === 'x' ? 'f.yz' : 'f.xz';
  const along = axis === 'x' ? 'f.x' : 'f.y';
  const angle = axis === 'x' ? 'atan(f.z,f.y)' : 'atan(f.z,f.x)';
  return {
    skin: `
      float pores = vnoise(f*42.0);
      vec3 c = ${v3(peel)} * (0.86 + 0.22*vnoise(f*9.0));
      c *= 0.9 + 0.12*smoothstep(0.3,0.7,pores);
      c = mix(c, c*0.75, smoothstep(0.78,0.9,pores));
      return c;`,
    flesh: `
      float r = length(f); float rr = length(${ax});
      float a = ${angle}/6.2831853*11.0;
      float seg = abs(fract(a)-0.5)*2.0;
      vec3 c = ${v3(flesh)} * (0.78 + 0.32*fbm(vec3(a*4.0, ${along}*9.0, rr*22.0)));
      c = mix(c, ${v3(pith)}, smoothstep(0.88,0.97,seg)*smoothstep(0.06,0.14,rr));
      c = mix(${v3(pith)}, c, smoothstep(0.07,0.13,rr));
      c = mix(c, ${v3(pith)}, smoothstep(0.83,0.86,r));
      c = mix(c, ${v3(peel)}, smoothstep(0.93,0.96,r));
      return c;`,
  };
}

export const FRUITS = [
  {
    id: 'melon', name: 'Watermelon', unlock: 1, radii: [1.38, 1.18, 1.18], juice: '#ff3355', big: true,
    skin: `
      float a = atan(f.z,f.y);
      float n = fbm(f*2.6);
      float s = sin(a*7.0 + n*5.0 + f.x*0.7);
      vec3 c = mix(${v3([0.42, 0.72, 0.24])}, ${v3([0.05, 0.28, 0.08])}, smoothstep(-0.2,0.3,s));
      c *= 0.86 + 0.28*vnoise(f*16.0);
      return c;`,
    flesh: `
      float r = length(f);
      vec3 c = ${v3([0.95, 0.17, 0.26])} * (0.84 + 0.26*fbm(f*6.0));
      float band = smoothstep(0.32,0.42,r)*(1.0-smoothstep(0.70,0.76,r));
      float seed = 1.0 - smoothstep(0.10,0.17, cell(f*vec3(5.0,7.5,7.5)));
      c = mix(c, ${v3([0.10, 0.06, 0.05])}, seed*band);
      c = mix(c, ${v3([0.90, 0.96, 0.72])}, smoothstep(0.80,0.84,r));
      c = mix(c, ${v3([0.12, 0.40, 0.12])}, smoothstep(0.93,0.96,r));
      return c;`,
    decor: 'curl',
  },
  {
    id: 'orange', name: 'Orange', unlock: 2, radii: [1.12, 1.08, 1.12], juice: '#ff9a1f',
    ...citrus({ peel: [1.0, 0.5, 0.04], flesh: [1.0, 0.58, 0.1], pith: [1.0, 0.93, 0.78] }),
    decor: 'nub',
  },
  {
    id: 'apple', name: 'Apple', unlock: 3, radii: [1.1, 1.02, 1.1], juice: '#ffe28a',
    shape: (p) => { p.y *= p.y > 0 ? 0.98 : 0.86; const k = 1 + 0.07 * p.y; p.x *= k; p.z *= k; },
    skin: `
      float g = fbm(f*2.3);
      float t = smoothstep(0.3,0.68, g + f.y*0.22);
      float streak = 0.84 + 0.24*vnoise(vec3(atan(f.z,f.x)*16.0, f.y*2.5, 0.0));
      vec3 c = mix(${v3([0.86, 0.74, 0.22])}, ${v3([0.78, 0.06, 0.09])}, t) * streak;
      c = mix(c, ${v3([0.98, 0.9, 0.6])}, step(0.975, h3(floor(f*38.0)))*0.6);
      return c;`,
    flesh: `
      float r = length(f); float rr = length(f.xz); float a = atan(f.z,f.x);
      vec3 c = ${v3([0.99, 0.93, 0.72])} * (0.92 + 0.1*fbm(f*5.0));
      float star = 0.2 + 0.07*cos(a*5.0);
      float core = (1.0-smoothstep(star-0.02, star+0.02, rr)) * (1.0-smoothstep(0.4,0.5,abs(f.y)));
      c = mix(c, ${v3([0.93, 0.83, 0.55])}, core);
      float seed = smoothstep(0.85,0.95,cos(a*5.0)) * (1.0-smoothstep(0.03,0.06,abs(rr-0.15))) * (1.0-smoothstep(0.14,0.2,abs(f.y)));
      c = mix(c, ${v3([0.35, 0.18, 0.08])}, seed);
      c = mix(c, ${v3([0.75, 0.1, 0.1])}, smoothstep(0.95,0.98,r));
      return c;`,
    decor: 'stemleaf',
  },
  {
    id: 'lemon', name: 'Lemon', unlock: 4, radii: [1.3, 0.98, 0.98], juice: '#fff04a',
    shape: (p) => { p.x *= 1 + 0.16 * Math.pow(Math.abs(p.x), 10); },
    ...citrus({ peel: [1.0, 0.86, 0.12], flesh: [1.0, 0.93, 0.42], pith: [1.0, 0.98, 0.85], axis: 'x' }),
  },
  {
    id: 'kiwi', name: 'Kiwi', unlock: 5, radii: [1.3, 1.02, 1.02], juice: '#8fd13f',
    skin: `
      vec3 c = ${v3([0.36, 0.22, 0.09])} * (0.65 + 0.5*vnoise(f*55.0));
      c *= 0.8 + 0.3*fbm(f*4.0);
      return c;`,
    flesh: `
      float r = length(f); float rr = length(f.yz); float a = atan(f.z,f.y);
      vec3 c = ${v3([0.42, 0.74, 0.16])};
      c = mix(c, ${v3([0.6, 0.86, 0.3])}, 1.0-smoothstep(0.25,0.6,rr));
      float ray = pow(abs(sin(a*28.0 + fbm(f*8.0)*2.0)), 6.0);
      c = mix(c, ${v3([0.75, 0.92, 0.45])}, ray*0.35*smoothstep(0.2,0.6,rr));
      float ring = smoothstep(0.2,0.24,rr)*(1.0-smoothstep(0.34,0.38,rr));
      float seed = step(0.62, vnoise(vec3(a*10.0, rr*30.0, f.x*14.0)));
      c = mix(c, ${v3([0.06, 0.05, 0.03])}, ring*seed);
      c = mix(c, ${v3([0.96, 0.95, 0.78])}, 1.0-smoothstep(0.14,0.19,rr));
      c = mix(c, ${v3([0.45, 0.32, 0.18])}, smoothstep(0.95,0.98,r));
      return c;`,
  },
  {
    id: 'coconut', name: 'Coconut', unlock: 6, radii: [1.12, 1.18, 1.12], juice: '#f4f1e6', tough: 2,
    shape: (p) => { p.y *= 1 + 0.12 * Math.max(p.y, 0); },
    skin: `
      vec3 c = ${v3([0.42, 0.26, 0.13])} * (0.55 + 0.6*fbm(vec3(f.x*26.0, f.y*3.0, f.z*26.0)));
      c = mix(c, ${v3([0.2, 0.12, 0.06])}, smoothstep(0.6,0.8,vnoise(f*7.0))*0.6);
      return c;`,
    flesh: `
      float r = length(f);
      vec3 c = ${v3([0.9, 0.94, 0.93])};
      c = mix(c, ${v3([0.99, 0.98, 0.94])}, smoothstep(0.66,0.7,r));
      c = mix(c, ${v3([0.42, 0.26, 0.14])}, smoothstep(0.87,0.9,r));
      return c;`,
  },
  {
    id: 'pineapple', name: 'Pineapple', unlock: 11, radii: [1.0, 1.4, 1.0], juice: '#ffd23f', big: true, tough: 1,
    shape: (p) => {
      const l = Math.hypot(p.x, p.z);
      if (l > 1e-5) { const k = Math.pow(l, 0.5) / l; p.x *= k; p.z *= k; }
    },
    skin: `
      float u = atan(f.z,f.x)*1.6; float v = f.y*3.4;
      vec2 q = vec2(u+v, u-v)*1.3; vec2 cq = fract(q)-0.5;
      float d = max(abs(cq.x),abs(cq.y));
      vec3 c = mix(${v3([0.88, 0.62, 0.16])}, ${v3([0.33, 0.21, 0.07])}, smoothstep(0.32,0.48,d));
      c = mix(c, ${v3([0.42, 0.42, 0.1])}, 1.0-smoothstep(0.05,0.14,length(cq)));
      return c;`,
    flesh: `
      float rr = length(f.xz); float a = atan(f.z,f.x);
      float edge = pow(max(1.0 - f.y*f.y, 0.0), 0.25);
      vec3 c = ${v3([1.0, 0.82, 0.22])} * (0.86 + 0.2*fbm(vec3(a*6.0, f.y*3.0, rr*12.0)));
      c = mix(c, ${v3([1.0, 0.95, 0.62])}, 1.0-smoothstep(0.18,0.26,rr));
      c = mix(c, ${v3([0.95, 0.7, 0.2])}, smoothstep(0.78,0.86,rr/edge));
      c = mix(c, ${v3([0.5, 0.33, 0.1])}, smoothstep(0.91,0.95,rr/edge));
      return c;`,
    decor: 'crown',
  },
  {
    id: 'dragon', name: 'Dragon fruit', unlock: 8, radii: [1.05, 1.3, 1.05], juice: '#ff4fa8',
    shape: (p) => { p.y *= 1 + 0.14 * p.y; },
    skin: `
      vec3 c = ${v3([0.9, 0.13, 0.45])} * (0.85 + 0.2*vnoise(f*8.0));
      float sc = smoothstep(0.6,0.7, fbm(f*5.0 + vec3(0.0,f.y*2.0,0.0)));
      c = mix(c, ${v3([0.48, 0.75, 0.2])}, sc);
      return c;`,
    flesh: `
      float r = length(f);
      vec3 c = ${v3([0.97, 0.96, 0.95])} * (0.94 + 0.08*fbm(f*6.0));
      c = mix(c, ${v3([0.05, 0.04, 0.05])}, step(0.9, h3(floor(f*40.0))) * (1.0-smoothstep(0.82,0.86,r)));
      c = mix(c, ${v3([0.9, 0.15, 0.48])}, smoothstep(0.88,0.92,r));
      return c;`,
  },
  {
    id: 'peach', name: 'Peach', unlock: 14, radii: [1.1, 1.08, 1.1], juice: '#ffad5c',
    shape: (p) => { const a = Math.atan2(p.z, p.x); const k = 1 - 0.05 * Math.exp(-((a / 0.22) ** 2)); p.x *= k; p.z *= k; },
    skin: `
      float g = fbm(f*2.2);
      vec3 c = mix(${v3([1.0, 0.74, 0.36])}, ${v3([0.92, 0.3, 0.24])}, smoothstep(0.35,0.7,g + f.x*0.3));
      c *= 0.9 + 0.15*vnoise(f*70.0);
      return c;`,
    flesh: `
      float r = length(f);
      vec3 c = ${v3([1.0, 0.68, 0.24])} * (0.9 + 0.12*fbm(f*5.0));
      c = mix(${v3([0.88, 0.34, 0.2])}, c, smoothstep(0.3,0.42,r));
      float pit = 1.0-smoothstep(0.27,0.3, r + 0.04*vnoise(f*14.0));
      c = mix(c, ${v3([0.5, 0.25, 0.14])} * (0.7+0.5*vnoise(f*12.0)), pit);
      c = mix(c, ${v3([0.95, 0.4, 0.28])}, smoothstep(0.95,0.98,r));
      return c;`,
    decor: 'leaf',
  },
  {
    id: 'lime', name: 'Lime', unlock: 13, radii: [1.06, 1.02, 1.06], juice: '#a6e34a',
    ...citrus({ peel: [0.3, 0.62, 0.12], flesh: [0.66, 0.86, 0.3], pith: [0.93, 0.98, 0.8] }),
  },
  {
    id: 'cantaloupe', name: 'Cantaloupe', unlock: 16, radii: [1.25, 1.18, 1.25], juice: '#ffb067', big: true,
    skin: `
      vec3 c = ${v3([0.62, 0.62, 0.36])} * (0.85 + 0.2*vnoise(f*6.0));
      float net = 1.0 - smoothstep(0.02,0.06, abs(vnoise(f*9.0)-0.5));
      c = mix(c, ${v3([0.9, 0.85, 0.66])}, net);
      return c;`,
    flesh: `
      float r = length(f);
      vec3 c = ${v3([1.0, 0.6, 0.3])} * (0.88 + 0.16*fbm(f*6.0));
      float cav = 1.0-smoothstep(0.28,0.34,r + 0.05*vnoise(f*6.0));
      c = mix(c, ${v3([1.0, 0.78, 0.5])}, cav);
      float seed = (1.0-smoothstep(0.1,0.16,cell(f*9.0))) * cav;
      c = mix(c, ${v3([0.98, 0.93, 0.76])}, seed);
      c = mix(c, ${v3([0.78, 0.9, 0.6])}, smoothstep(0.84,0.88,r));
      c = mix(c, ${v3([0.6, 0.6, 0.38])}, smoothstep(0.95,0.98,r));
      return c;`,
  },
  {
    id: 'grapefruit', name: 'Grapefruit', unlock: 18, radii: [1.22, 1.16, 1.22], juice: '#ff6f6f', big: true,
    ...citrus({ peel: [1.0, 0.66, 0.3], flesh: [0.98, 0.32, 0.33], pith: [1.0, 0.9, 0.8] }),
  },
  {
    id: 'pumpkin', name: 'Pumpkin', unlock: 21, radii: [1.55, 1.15, 1.55], juice: '#ff8c1a', big: true, tough: 2,
    shape: (p) => {
      const a = Math.atan2(p.z, p.x);
      const k = 1 - 0.045 * (1 - Math.cos(a * 10)) * 0.5;
      p.x *= k; p.z *= k; p.y *= 0.95;
    },
    skin: `
      float a = atan(f.z,f.x);
      float rib = pow(abs(cos(a*5.0)), 0.5);
      vec3 c = ${v3([1.0, 0.5, 0.05])} * (0.62 + 0.38*rib) * (0.9 + 0.15*vnoise(f*12.0));
      return c;`,
    flesh: `
      float r = length(f);
      vec3 c = ${v3([1.0, 0.8, 0.45])} * (0.8 + 0.3*fbm(f*10.0));
      float seed = 1.0-smoothstep(0.08,0.13,cell(f*vec3(8.0,5.0,8.0)));
      c = mix(c, ${v3([0.98, 0.94, 0.78])}, seed*(1.0-smoothstep(0.5,0.58,r)));
      c = mix(c, ${v3([1.0, 0.6, 0.12])}, smoothstep(0.58,0.62,r));
      c = mix(c, ${v3([0.95, 0.45, 0.05])}, smoothstep(0.92,0.95,r));
      return c;`,
    decor: 'pumpstem',
  },
  {
    id: 'gold', name: 'Golden apple', unlock: 3, radii: [0.86, 0.82, 0.86], juice: '#ffd447', bonus: true,
    metal: 0.65,
    skin: `
      vec3 c = ${v3([1.0, 0.78, 0.2])} * (0.85 + 0.25*fbm(f*3.0));
      c = mix(c, ${v3([1.0, 0.95, 0.6])}, step(0.97, h3(floor(f*30.0))));
      return c;`,
    flesh: `
      float r = length(f);
      vec3 c = ${v3([1.0, 0.9, 0.45])} * (0.9 + 0.15*fbm(f*6.0));
      c = mix(c, ${v3([1.0, 0.75, 0.15])}, smoothstep(0.93,0.97,r));
      return c;`,
    decor: 'stemleaf',
  },
];

export const ICE = {
  id: 'ice', name: 'Ice', juice: '#cfeeff',
  skin: `
    vec3 c = ${v3([0.78, 0.92, 1.0])} * (0.85 + 0.2*fbm(f*5.0));
    c = mix(c, vec3(1.0), smoothstep(0.65,0.8,vnoise(f*12.0))*0.5);
    return c;`,
  flesh: `
    vec3 c = ${v3([0.58, 0.82, 0.98])} * (0.85 + 0.2*fbm(f*3.0));
    float crack = 1.0 - smoothstep(0.0,0.04, abs(vnoise(f*5.0)-0.5));
    c = mix(c, vec3(1.0), crack*0.7);
    return c;`,
};

export const fruitById = (id) => FRUITS.find((f) => f.id === id);

const matCache = new Map();

// A MeshStandardMaterial whose base colour comes from a GLSL function of fpos.
export function fruitMaterial(def, part, own = false) {
  const key = def.id + ':' + part;
  if (!own && matCache.has(key)) return matCache.get(key);
  const body = part === 'skin' ? def.skin : def.flesh;
  const isIce = def.id === 'ice';
  const mat = new THREE.MeshStandardMaterial({
    roughness: part === 'skin' ? (isIce ? 0.12 : 0.55) : (isIce ? 0.1 : 0.32),
    metalness: part === 'skin' ? def.metal || 0 : 0,
    emissive: isIce ? new THREE.Color('#163a52') : new THREE.Color(0),
  });
  const uniforms = { uCrack: { value: 0 }, uFlash: { value: 0 } };
  mat.userData.uniforms = uniforms;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCrack = uniforms.uCrack;
    shader.uniforms.uFlash = uniforms.uFlash;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 fpos;\nvarying vec3 vF;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = fpos;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vF;
uniform float uCrack;
uniform float uFlash;
${NOISE}
vec3 fruitColor(vec3 f){ ${body} }`)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `
vec3 fc = pow(max(fruitColor(vF), vec3(0.0)), vec3(2.2)); // sRGB recipe -> linear
if (uCrack > 0.0) {
  float ln = 1.0 - smoothstep(0.0, 0.035, abs(vnoise(vF*3.2) - 0.5));
  float ln2 = 1.0 - smoothstep(0.0, 0.03, abs(vnoise(vF*6.1 + 4.0) - 0.5));
  fc = mix(fc, vec3(0.08,0.05,0.03), clamp(ln*uCrack + ln2*max(uCrack-0.5,0.0)*2.0, 0.0, 1.0));
}
fc += vec3(uFlash);
vec4 diffuseColor = vec4( fc, opacity );`);
  };
  mat.customProgramCacheKey = () => 'fruit-' + key;
  if (!own) matCache.set(key, mat);
  return mat;
}

export function fruitMaterials(def, own = false) {
  return [fruitMaterial(def, 'skin', own), fruitMaterial(def, 'flesh', false)];
}

// Build triangle data for a fruit at a given scale.
export function makeFruitData(def, scale = 1) {
  // Weld the sphere first so normals come out smooth, then split into triangles.
  let geo = new THREE.SphereGeometry(1, 30, 20);
  geo.deleteAttribute('uv'); geo.deleteAttribute('normal');
  geo = mergeVertices(geo, 1e-5);
  const p = geo.attributes.position;
  const tmp = new THREE.Vector3();
  const sx = def.radii[0] * scale, sy = def.radii[1] * scale, sz = def.radii[2] * scale;
  for (let i = 0; i < p.count; i++) {
    tmp.fromBufferAttribute(p, i);
    if (def.shape) def.shape(tmp);
    p.setXYZ(i, tmp.x * sx, tmp.y * sy, tmp.z * sz);
  }
  geo.computeVertexNormals();
  geo = geo.toNonIndexed();
  const q = geo.attributes.position;
  return geometryToData(geo, (i) => [q.getX(i) / sx, q.getY(i) / sy, q.getZ(i) / sz]);
}

export function makeIceData(hx, hy, hz) {
  const geo = new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2).toNonIndexed();
  const p = geo.attributes.position;
  return geometryToData(geo, (i) => [p.getX(i) / hx, p.getY(i) / hy, p.getZ(i) / hz]);
}

// Decorations ride along on whichever piece keeps their anchor point.
const decoMats = {
  stem: new THREE.MeshStandardMaterial({ color: '#5a3a1e', roughness: 0.8 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#3f9a2e', roughness: 0.6, side: THREE.DoubleSide }),
  green: new THREE.MeshStandardMaterial({ color: '#2f7a22', roughness: 0.7 }),
  crown: new THREE.MeshStandardMaterial({ color: '#3d8b3a', roughness: 0.6 }),
};

export function makeDecor(def, scale) {
  const g = new THREE.Group();
  const r = def.radii;
  let anchor;
  if (def.decor === 'curl') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.18, 0.05, 0), new THREE.Vector3(0.3, 0.2, 0.05), new THREE.Vector3(0.26, 0.34, 0.12),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.05, 6), decoMats.green));
    anchor = [r[0] * scale * 0.98, 0, 0];
  } else if (def.decor === 'nub') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.12, 6), decoMats.green);
    m.position.y = 0.03; g.add(m);
    anchor = [0, r[1] * scale * 0.99, 0];
  } else if (def.decor === 'stemleaf' || def.decor === 'leaf') {
    if (def.decor === 'stemleaf') {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.42, 6), decoMats.stem);
      s.position.y = 0.16; s.rotation.z = 0.15; g.add(s);
    }
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.quadraticCurveTo(0.2, 0.12, 0.42, 0); shape.quadraticCurveTo(0.2, -0.12, 0, 0);
    const leaf = new THREE.Mesh(new THREE.ShapeGeometry(shape, 6), decoMats.leaf);
    leaf.position.set(0.02, 0.12, 0); leaf.rotation.set(0.4, 0.3, 0.5); g.add(leaf);
    anchor = [0, r[1] * scale * (def.id === 'apple' || def.id === 'gold' ? 0.96 : 0.98), 0];
  } else if (def.decor === 'crown') {
    for (let i = 0; i < 9; i++) {
      const h = 0.55 + (i % 3) * 0.18;
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.09, h, 4), decoMats.crown);
      const a = (i / 9) * Math.PI * 2;
      c.position.set(Math.cos(a) * 0.1, h / 2 - 0.05, Math.sin(a) * 0.1);
      c.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      g.add(c);
    }
    anchor = [0, r[1] * scale * 0.97, 0];
  } else if (def.decor === 'pumpstem') {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.4, 7), decoMats.stem);
    s.position.y = 0.12; s.rotation.z = 0.2; g.add(s);
    anchor = [0, r[1] * scale * 0.93, 0];
  } else return null;
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { obj: g, anchor };
}
