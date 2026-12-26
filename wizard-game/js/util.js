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

// Merge many small shapes into one vertex-coloured geometry, so a whole creature is a few draw calls.
// part: [geometry, colour, {p, r, s, g(low), flat}]
function mergeParts(parts) {
  const pos = [], nor = [], col = [], glow = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new Col();
  for (const [geo, color, o = {}] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (o.flat) { g.deleteAttribute('normal'); g.computeVertexNormals(); }
    const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    m.compose(v3(...(o.p || [0, 0, 0])), q.setFromEuler(e.set(...(o.r || [0, 0, 0]))), v3(...s));
    g.applyMatrix4(m);
    c.set(color);
    const n = g.attributes.position.count;
    for (const v of g.attributes.position.array) pos.push(v);
    for (const v of g.attributes.normal.array) nor.push(v);
    for (let i = 0; i < n; i++) { col.push(c.r, c.g, c.b); glow.push(o.g || 0); }
    g.dispose();
  }
  const out = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k);
  out.setAttribute('position', F(pos, 3)); out.setAttribute('normal', F(nor, 3));
  out.setAttribute('color', F(col, 3)); out.setAttribute('glow', F(glow, 1));
  return out;
}
const geo = {
  box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(1, 14, 10), cone: new THREE.ConeGeometry(1, 1, 10),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10), taper: new THREE.CylinderGeometry(.6, 1, 1, 9), oct: new THREE.OctahedronGeometry(1),
  spike: new THREE.ConeGeometry(1, 1, 5).translate(0, .5, 0), torus: new THREE.TorusGeometry(1, .12, 8, 28),
  rock: lumpy(1, .35, 1), blob: lumpy(2, .28, 5),
};
function lumpy(detail, amt, seed) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 - amt / 2 + amt * noise2(x * 1.7 + z * 2.3 + seed + 20, y * 1.9 + z + seed + 20);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

const GLSL_NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
`;

// Lambert plus: glowing vertices, rim light, status tint, hit flash and a burning dissolve on death.
const rimColor = { value: new Col('#ffb27a') };
function creatureMat(opt = {}) {
  const u = { uFlash: { value: 0 }, uTint: { value: new Col() }, uTintA: { value: 0 }, uDis: { value: 0 }, uDisC: { value: new Col('#ff8a3a') }, uRimK: { value: opt.rim ?? .7 }, uGlow: { value: 1 }, uRim: rimColor };
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: opt.side || THREE.FrontSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute float glow;varying float vGlow;varying vec3 vOP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;vOP=position;');
    s.fragmentShader = 'varying float vGlow;varying vec3 vOP;uniform float uFlash,uTintA,uDis,uRimK,uGlow;uniform vec3 uTint,uDisC,uRim;\n' + GLSL_NOISE + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dn=uDis>0.?fbm(vOP.xy*5.+vOP.z*4.):1.; if(uDis>0.&&dn<uDis)discard;
        diffuseColor.rgb=mix(diffuseColor.rgb,uTint,uTintA);`)
      .replace('#include <emissivemap_fragment>', `
        float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        totalEmissiveRadiance+=vColor*(vGlow*uGlow+.13)*(1.-uTintA)+uRim*rim*uRimK+vec3(uFlash);
        if(uDis>0.)totalEmissiveRadiance+=uDisC*6.*(1.-smoothstep(0.,.09,dn-uDis));`);
  };
  m.u = u;
  return m;
}
