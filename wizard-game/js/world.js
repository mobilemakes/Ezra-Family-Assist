// Renderer, sky, terrain, water, grass, trees, ruins, light and the post-processing chain.
const cv = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, .06, 700);
scene.add(camera);
scene.fog = new THREE.Fog('#f0a878', 30, 170);

// Each hour of the day is one palette. Waves drift from one to the next.
const HOURS = [
  { zen: '#1c4f7c', mid: '#e08a6a', hor: '#ffc182', sun: '#ffb765', ridge: '#3d4f6e', key: '#ffb878', keyI: 4.6, sky: '#8fb7d8', gnd: '#6a5648', amb: 2.1, ga: '#1f4a34', gb: '#c9b04e', stars: .12, aur: 0, cloud: '#ffb48c', el: .17 },
  { zen: '#050d2a', mid: '#103a63', hor: '#3f8ea3', sun: '#cfe4ff', ridge: '#0d2340', key: '#a9ccff', keyI: 3.1, sky: '#5f8fd0', gnd: '#24405a', amb: 1.9, ga: '#0c3340', gb: '#4fb3a0', stars: 1, aur: 1, cloud: '#2c5f86', el: .3 },
  { zen: '#0f3a44', mid: '#4d9a8c', hor: '#d9e8a8', sun: '#f3ffb8', ridge: '#1d4a4c', key: '#e6f5b0', keyI: 3.6, sky: '#86c9b8', gnd: '#3f5a3a', amb: 2.1, ga: '#15452f', gb: '#a7cf57', stars: .1, aur: .35, cloud: '#a8d6b0', el: .22 },
  { zen: '#4b80c4', mid: '#f0a5b4', hor: '#ffe0c0', sun: '#fff0d0', ridge: '#7a78a8', key: '#ffe0c0', keyI: 4.6, sky: '#b0c8f0', gnd: '#7a6a70', amb: 2.4, ga: '#2c6148', gb: '#e0c078', stars: 0, aur: 0, cloud: '#ffd2cc', el: .2 },
].map(h => { for (const k in h) if (typeof h[k] === 'string') h[k] = new Col(h[k]); return h; });
const now = {}; for (const k in HOURS[0]) now[k] = HOURS[0][k].isColor ? HOURS[0][k].clone() : HOURS[0][k];

const time = { value: 0 };
const skyU = {
  uTime: time, uZen: { value: now.zen }, uMid: { value: now.mid }, uHor: { value: now.hor }, uSunC: { value: now.sun }, uRidge: { value: now.ridge }, uCloud: { value: now.cloud },
  uStars: { value: 0 }, uAur: { value: 0 }, uSunD: { value: v3(.015, .17, -1).normalize() },
};
const GLSL_SKY = GLSL_NOISE + `
uniform vec3 uZen,uMid,uHor,uSunC,uRidge,uCloud,uSunD;uniform float uStars,uAur,uTime;
vec3 skyCol(vec3 d){
  float y=max(d.y,0.),s=max(dot(d,uSunD),0.);
  vec3 c=mix(uHor,uMid,smoothstep(0.,.26,y));c=mix(c,uZen,smoothstep(.1,.72,y));
  return c+uSunC*(pow(s,6.)*.22+pow(s,40.)*.4);
}
vec3 skyFull(vec3 d,float detail){
  vec3 c=skyCol(d);float s=max(dot(d,uSunD),0.);
  if(d.y>0.){
    vec2 cp=d.xz/(d.y+.12);
    if(uStars>.01&&detail>.5){vec2 g=cp*26.;vec2 id=floor(g);float r=h21(id);vec2 o=fract(g)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6;
      c+=vec3(.8,.9,1.)*uStars*step(.86,r)*smoothstep(.12,0.,length(o))*(1.2+sin(uTime*2.+r*90.))*smoothstep(.04,.3,d.y);}
    if(uAur>.01){float w=fbm(vec2(cp.x*.7+uTime*.02,cp.y*.3-uTime*.015));float band=pow(1.-abs(w-.5)*2.,9.);float ray=.55+.45*vn(vec2(cp.x*9.+w*6.,uTime*.25));
      c+=mix(vec3(.05,.9,.55),vec3(.25,.35,1.),smoothstep(.15,.6,d.y))*band*ray*uAur*.75*smoothstep(.05,.22,d.y)*smoothstep(1.,.5,d.y);}
    float cl=fbm(cp*vec2(.75,1.5)+vec2(uTime*.008,0.));cl=smoothstep(.5,.82,cl)*smoothstep(.03,.22,d.y);
    c=mix(c,uCloud*(.75+.9*pow(s,5.))+uSunC*pow(s,24.)*.8,cl*.72);
    c+=uSunC*(smoothstep(.9982,.9989,s)*5.)*(1.-cl*.6);
  }
  vec2 a=normalize(d.xz+1e-5);
  for(int i=0;i<3;i++){float f=float(i);
    float h=(.155-.043*f)*(.35+1.15*fbm(a*(2.4+f*1.7)+f*11.))+(.02-.006*f)*vn(a*(26.+f*14.));
    h*=1.-.45*smoothstep(.75,1.,-a.y);
    float m=smoothstep(h+.0025,h-.0025,d.y);
    vec3 rc=mix(mix(uRidge,uHor,.62-.24*f),uHor,smoothstep(h,-.02,d.y)*.55);
    c=mix(c,rc+uSunC*pow(s,10.)*.16,m);
  }
  return c;
}`;
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 vD;' + GLSL_SKY + 'void main(){gl_FragColor=vec4(skyFull(normalize(vD),1.),1.);}',
}));
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

// ---- light
const hemi = new THREE.HemisphereLight(); scene.add(hemi);
const key = new THREE.DirectionalLight(); key.castShadow = true; key.shadow.mapSize.set(1536, 1536);
Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 150 });
key.shadow.bias = -.0012; key.shadow.normalBias = .06; scene.add(key, key.target);

// ---- terrain: a polar grid, dense where you walk
{
  const A = 128, R = 72, pos = [], col = [], idx = [], c = new Col();
  const g1 = new Col('#2f5a38'), g2 = new Col('#7d8240'), dirt = new Col('#6d5440'), sand = new Col('#b89a70'), rock = new Col('#5c5f66');
  for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) {
    const r = 170 * Math.pow(j / R, 1.75), a = i / A * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r, h = groundH(x, z);
    pos.push(x, h, z);
    const n = noise2(x * .15 + 5, z * .15), sl = Math.hypot(groundH(x + .6, z) - h, groundH(x, z + .6) - h) / .6;
    c.copy(g1).lerp(g2, n * n);
    c.lerp(dirt, smooth(.62, .8, noise2(x * .11 + 40, z * .11 + 3)) * .7 + smooth(10, 7, r) * .6);
    c.lerp(sand, smooth(-.55, -1.3, h)); c.lerp(rock, smooth(.55, 1.1, sl));
    col.push(c.r, c.g, c.b);
    if (j < R && i < A) { const k = j * (A + 1) + i; idx.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = 'varying vec3 vW;\n' + GLSL_NOISE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.62+.5*fbm(vW.xz*1.3)+.28*vn(vW.xz*9.);');
  };
  const t = new THREE.Mesh(g, m); t.receiveShadow = true; scene.add(t);
}

// ---- lake: reflects the same sky function the sky is drawn with
scene.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: skyU,
  vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: 'varying vec3 vW;' + GLSL_SKY + `void main(){
    vec3 v=normalize(vW-cameraPosition);float dist=length(vW-cameraPosition);
    vec2 p=vW.xz;float t=uTime;
    vec2 n=vec2(vn(p*.9+vec2(t*.5,t*.3))-vn(p*.9+vec2(.7-t*.4,t*.2)),vn(p*.8+vec2(9.,t*.6))-vn(p*.8+vec2(9.7,-t*.3)));
    n+=.6*vec2(vn(p*2.7+t)-.5,vn(p*2.7-t+8.)-.5);
    vec3 N=normalize(vec3(n.x*.16,1.,n.y*.16));
    vec3 r=reflect(v,N);r.y=abs(r.y);
    float f=.06+.94*pow(1.-max(dot(-v,N),0.),4.);
    vec3 c=mix(mix(uZen,uRidge,.5)*.35,skyFull(normalize(r),0.),f);
    c+=uSunC*pow(max(dot(r,uSunD),0.),260.)*7.;
    c+=uHor*.35*smoothstep(.72,.8,vn(p*1.5+vec2(t*.3,-t*.4)))*smoothstep(46.,34.,length(p));
    gl_FragColor=vec4(mix(c,uHor,smoothstep(70.,230.,dist)*.8),1.);}`,
})), { frustumCulled: false })).children.at(-1).position.y = WATER_Y;

// ---- grass
const grassU = { uTime: time, uA: { value: now.ga }, uB: { value: now.gb }, uSunC: { value: now.key }, uSunD: skyU.uSunD, uFogC: { value: now.hor }, uFeet: { value: v3() } };
{
  const N = 15000, g = new THREE.InstancedBufferGeometry(), p = [], off = new Float32Array(N * 4), rnd = new Float32Array(N * 2);
  for (let b = 0; b < 4; b++) {
    const a = b * 1.7, dx = Math.cos(a), dz = Math.sin(a), ox = (hash2(b, 1) - .5) * .42, oz = (hash2(b, 2) - .5) * .42, H = .75 + .4 * hash2(b, 3), w = .035, l = .16;
    const P = (s, y, k) => p.push(ox + dx * w * s + dz * l * y * y, y * H, oz + dz * w * s - dx * l * y * y);
    P(-1, 0); P(1, 0); P(-.8, .5); P(1, 0); P(.8, .5); P(-.8, .5); P(-.8, .5); P(.8, .5); P(0, 1);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  let n = 0;
  while (n < N) {
    const r = Math.sqrt(Math.random()) * 58, a = rand(TAU), x = Math.sin(a) * r, z = Math.cos(a) * r, h = groundH(x, z);
    if (r < 8.4 || h < -.95) continue;
    const patch = noise2(x * .13 + 70, z * .13); if (patch < rand(.6)) continue;
    off.set([x, h - .03, z, rand(.45, 1) * (.55 + patch * .75)], n * 4); rnd.set([rand(TAU), Math.random()], n * 2); n++;
  }
  g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4)); g.setAttribute('rnd', new THREE.InstancedBufferAttribute(rnd, 2));
  g.instanceCount = N;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: grassU, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 off;attribute vec2 rnd;uniform float uTime;uniform vec3 uFeet;varying float vY,vR,vD;varying vec3 vV;
    void main(){float c=cos(rnd.x),s=sin(rnd.x);vec3 p=position;p.xz=mat2(c,s,-s,c)*p.xz;p*=off.w;float k=position.y*position.y;
      float w=sin(uTime*1.6+off.x*.35+off.z*.22)*.5+sin(uTime*3.7+off.x*1.3+off.z)*.16+.3;p.x+=w*k*.3;p.z+=w*k*.14;
      vec3 q=p+off.xyz;vec2 d=q.xz-uFeet.xz;float L=length(d);float b=smoothstep(1.3,.2,L);q.xz+=normalize(d+.001)*b*k*.5;q.y-=b*k*.45;
      vY=position.y;vR=rnd.y;vec4 mv=viewMatrix*vec4(q,1.);vD=-mv.z;vV=normalize(q-cameraPosition);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying float vY,vR,vD;varying vec3 vV;uniform vec3 uA,uB,uSunC,uSunD,uFogC;
    void main(){vec3 c=mix(uA*.45,mix(uA,uB,.35+.65*vR),smoothstep(0.,1.05,vY));
      c*=.75+uSunC*.55;c+=uSunC*uB*pow(max(dot(vV,uSunD),0.),5.)*vY*1.5;
      gl_FragColor=vec4(mix(c,uFogC,smoothstep(26.,150.,vD)*.8),1.);}`,
  }));
  m.frustumCulled = false; scene.add(m);
}

// ---- instanced plants and stones
const solids = []; // circles nobody can walk through: {x,z,r}
function scatter(geometry, mat, list, shadow = true) {
  const m = new THREE.InstancedMesh(geometry, mat, list.length), o = new THREE.Object3D();
  list.forEach((t, i) => { o.position.set(t.x, (t.y ?? groundH(t.x, t.z)) + (t.dy || 0), t.z); o.rotation.set(t.rx || 0, t.a ?? rand(TAU), t.rz || 0); o.scale.set(t.s * (t.w || 1), t.s, t.s * (t.w || 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (t.c) m.setColorAt(i, t.c); });
  m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
}
const propMat = creatureMat({ rim: .25 }), leafMat = creatureMat({ rim: .5 });
{
  const spots = (n, r0, r1, f) => { const o = []; let guard = 0; while (o.length < n && guard++ < 9000) { const r = Math.sqrt(rand(r0 * r0, r1 * r1)), a = rand(TAU), x = Math.sin(a) * r, z = Math.cos(a) * r; if (groundH(x, z) < -.6 || o.some(q => Math.hypot(q.x - x, q.z - z) < 3)) continue; o.push(f(x, z)); } return o; };
  const tint = (...h) => new Col(pick(h));
  // broad-crowned tree
  const bark = '#4a3428', leaf = '#ffffff';
  const oak = mergeParts([
    [geo.taper, bark, { p: [0, 1.6, 0], s: [.34, 3.4, .34] }], [geo.taper, bark, { p: [.55, 3.2, .1], r: [0, 0, -.7], s: [.16, 1.8, .16] }], [geo.taper, bark, { p: [-.5, 3.1, -.2], r: [.2, 0, .7], s: [.15, 1.7, .15] }],
    [geo.cone, bark, { p: [.3, .2, .1], r: [0, 0, 1], s: [.2, 1, .2] }], [geo.cone, bark, { p: [-.3, .2, .2], r: [.4, 0, -1], s: [.2, 1, .2] }]]);
  const crown = mergeParts([[0, 4.9, 0, 1.75], [1.45, 4.3, .3, 1.2], [-1.4, 4.2, -.2, 1.25], [.2, 4.2, 1.35, 1.15], [-.1, 4.3, -1.35, 1.2], [.5, 5.9, -.2, 1.1]].map(([x, y, z, s]) => [geo.blob, leaf, { p: [x, y, z], r: [x, y, z], s: [s, s * .8, s] }]));
  const oaks = spots(46, 40, 74, (x, z) => ({ x, z, a: rand(TAU), s: rand(1.3, 2.5), c: tint('#d9853a', '#c9603c', '#e0a840', '#8f9a45', '#5c8a55') }));
  oaks.push(...[[-22, 13], [25, 6], [-27, -12], [15, 26]].map(([x, z]) => ({ x, z, a: rand(TAU), s: 1.5, c: tint('#e0953c', '#d06a44') })));
  oaks.slice(-4).forEach(t => solids.push({ x: t.x, z: t.z, r: .9 }));
  scatter(oak, propMat, oaks.map(t => ({ ...t, c: 0 }))); scatter(crown, leafMat, oaks);
  // pines
  const pine = mergeParts([[geo.taper, bark, { p: [0, .9, 0], s: [.22, 2, .22] }], ...[0, 1, 2, 3, 4].map(i => [geo.cone, ['#1d4a42', '#23564a', '#2b6351', '#357059', '#417d61'][i], { p: [0, 2 + i * 1.05, 0], s: [1.65 - i * .3, 1.9, 1.65 - i * .3], r: [0, i, 0], flat: 1 }])]);
  scatter(pine, leafMat, spots(110, 46, 100, (x, z) => ({ x, z, s: rand(1.5, 3.6) })));
  // rocks, glowing mushrooms, flowers
  scatter(mergeParts([[geo.rock, '#767c86', { flat: 1 }], [geo.blob, '#4f7045', { p: [0, .45, 0], s: [.8, .45, .8] }]]), propMat, [...spots(46, 14, 70, (x, z) => ({ x, z, s: rand(.3, 1.1), dy: -.1 })), ...spots(16, 44, 80, (x, z) => ({ x, z, s: rand(2, 4.5) }))]);
  const shroom = mergeParts([[geo.taper, '#e8dcc8', { p: [0, .22, 0], s: [.06, .45, .06] }], [new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2), '#35e0d0', { p: [0, .4, 0], s: [.26, .2, .26], g: 1.3 }], [geo.taper, '#e8dcc8', { p: [.24, .12, .08], s: [.04, .25, .04] }], [new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2), '#4fc8ff', { p: [.24, .22, .08], s: [.15, .12, .15], g: 1.4 }]]);
  scatter(shroom, creatureMat({ rim: .4 }), spots(70, 12, 52, (x, z) => ({ x, z, s: rand(.7, 1.9) })), false);
  const petal = c => mergeParts([[geo.cyl, '#3f7a45', { p: [0, .25, 0], s: [.012, .5, .012] }], ...[0, 1, 2, 3, 4].map(i => [geo.ball, c, { p: [Math.cos(i * 1.257) * .07, .51, Math.sin(i * 1.257) * .07], s: [.06, .02, .06], g: .35 }]), [geo.ball, '#ffe08a', { p: [0, .525, 0], s: .035, g: 1 }]]);
  for (const c of ['#ff7a9c', '#fff0e0', '#9a8cff']) scatter(petal(c), propMat, Array.from({ length: 130 }, () => { const a = rand(TAU), r = rand(9, 34), x = Math.sin(a) * r, z = Math.cos(a) * r; return { x, z, s: rand(.7, 1.3), y: groundH(x, z) }; }).filter(t => t.y > -.8), false);
}

// ---- ruins, plaza and floating islands
function runeTexture() {
  const c = document.createElement('canvas'), S = c.width = c.height = 512, x = c.getContext('2d'), M = S / 2;
  x.strokeStyle = x.fillStyle = '#fff'; x.translate(M, M);
  const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
  ring(248, 5); ring(232, 2); ring(186, 3); ring(92, 3); ring(60, 1.5);
  for (const o of [0, TAU / 6]) { x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i < 4; i++) { const a = o + i * TAU / 3; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 186, Math.sin(a) * 186); } x.stroke(); }
  for (let i = 0; i < 24; i++) { // invented glyphs, built from strokes
    x.save(); x.rotate(i / 24 * TAU); x.translate(0, -209); x.lineWidth = 3; x.beginPath();
    for (let k = 0; k < 3; k++) { x.moveTo((hash2(i, k) - .5) * 20, (hash2(i, k + 5) - .5) * 28); x.lineTo((hash2(i, k + 9) - .5) * 20, (hash2(i, k + 14) - .5) * 28); }
    x.moveTo(0, -14); x.lineTo(0, 14); x.stroke(); x.restore();
  }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; x.lineWidth = 2; x.beginPath(); x.arc(Math.cos(a) * 139, Math.sin(a) * 139, 20, 0, TAU); x.stroke(); x.beginPath(); x.arc(Math.cos(a) * 139, Math.sin(a) * 139, 6, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const runeTex = runeTexture();
const stone = ['#8d8a86', '#7b7a7c', '#9a958c', '#6f7076'];
{
  const p = [], H = groundH(0, 0);
  // paving
  for (let ring = 0; ring < 4; ring++) { const n = 6 + ring * 7, r0 = ring * 1.9 + .2, r1 = r0 + 1.75; for (let i = 0; i < n; i++) p.push([new THREE.CylinderGeometry(r1, r1, .3, 5, 1, false, i / n * TAU + .02, TAU / n - .045), stone[(i * 7 + ring * 3) % 4], { p: [0, H - .08 + hash2(i, ring) * .05, 0] }]); }
  // broken pillars
  for (let i = 0; i < 9; i++) {
    const a = (i + .5) / 9 * TAU, x = Math.sin(a) * 15.5, z = Math.cos(a) * 15.5, y = groundH(x, z); if (Math.abs(x) < 4 && z < 0) continue;
    const k = 2 + (hash2(i, 77) * 4 | 0); solids.push({ x, z, r: .85 });
    p.push([geo.box, stone[2], { p: [x, y + .15, z], r: [0, a, 0], s: [1.6, .6, 1.6] }]);
    for (let j = 0; j < k; j++) p.push([new THREE.CylinderGeometry(.5, .54, 1.02, 10), stone[(i + j) % 4], { p: [x + (hash2(i, j) - .5) * .09, y + .95 + j, z], r: [0, j, (hash2(j, i) - .5) * .05], flat: 1 }]);
    if (k > 4) p.push([geo.box, stone[0], { p: [x, y + .65 + k, z], r: [0, a, 0], s: [1.5, .4, 1.5] }]);
    else p.push([new THREE.CylinderGeometry(.5, .5, 1.6, 10), stone[1], { p: [x * 1.12, y + .4, z * 1.12 + 1], r: [Math.PI / 2, 0, a + .6], flat: 1 }]);
  }
  // the lake gate
  for (const [gx, gz, R] of [[0, -27.5, 3.6], [-25, 3, 2.7]]) {
    const y = groundH(gx, gz) - .4, ry = gx ? Math.PI / 2 : 0, at = (u, v) => gx ? [gx, v, gz + u] : [gx + u, v, gz];
    for (const s of [-1, 1]) { const q = at(s * R, 0); solids.push({ x: q[0], z: q[2], r: 1 }); for (let j = 0; j < 5; j++) p.push([geo.box, stone[(j + s + 4) % 4], { p: at(s * R, y + .55 + j * 1.08), r: [0, ry + (hash2(j, s) - .5) * .08, 0], s: [1.25, 1.05, 1.35] }]); }
    for (let i = 0; i <= 10; i++) { if (gx && i > 6 && i < 9) continue; const a = i / 10 * Math.PI; p.push([geo.box, stone[(i * 3) % 4], { p: at(Math.cos(a) * R, y + 5.6 + Math.sin(a) * R), r: gx ? [-a, 0, 0] : [0, 0, a], s: gx ? [1.25, 1.2, 1.12] : [1.2, 1.12, 1.25] }]); }
    p.push([geo.oct, '#ffcf7a', { p: at(0, y + 6.6 + R * .35), s: [.28, .5, .28], g: 2.6 }]);
  }
  const m = new THREE.Mesh(mergeParts(p), propMat); m.castShadow = m.receiveShadow = true; scene.add(m);
}
const plaza = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: runeTex, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
plaza.position.y = groundH(0, 0) + .13; scene.add(plaza);
// ---- the castle across the lake
{
  const p = [], wall = ['#6e6a72', '#625e68', '#7a747a'], roof = ['#34405a', '#2b3650'], lit = '#ffc56a'; let n = 0;
  const tower = (x, z, r, h, y = 0, cap = r * 2.6) => {
    p.push([geo.cyl, wall[n++ % 3], { p: [x, y + h / 2, z], s: [r, h, r] }], [geo.cyl, wall[n % 3], { p: [x, y + h, z], s: [r * 1.2, r * .5, r * 1.2] }], [geo.cone, roof[n % 2], { p: [x, y + h + r * .25 + cap / 2, z], s: [r * 1.3, cap, r * 1.3] }]);
    for (let j = 0; j < h / 2.4; j++) if (hash2(n, j) > .25) p.push([geo.box, lit, { p: [x + (hash2(j, n) - .5) * r, y + 1.6 + j * 2.3, z + r * .93], s: [r * .16 + .1, .9, .25], g: 2.6 }]);
  };
  const hall = (x, z, w, h, d, y = 0) => {
    p.push([geo.box, wall[n++ % 3], { p: [x, y + h / 2, z], s: [w, h, d] }], [new THREE.CylinderGeometry(.01, .72, 1, 4, 1).rotateY(Math.PI / 4), roof[n % 2], { p: [x, y + h + d * .4, z], s: [w * 1.04, d * .8, d * 1.1], flat: 1 }]);
    for (let i = 0; i < w / 1.7; i++) p.push([geo.box, lit, { p: [x - w / 2 + .9 + i * 1.7, y + h * .55, z + d / 2], s: [.55, h * .45, .25], g: 2.2 }]);
  };
  p.push([lumpy(3, .55, 4), '#4d4a55', { p: [0, -7, 0], s: [25, 14, 15], flat: 1 }], [lumpy(2, .5, 9), '#565260', { p: [17, -8, 3], s: [13, 10, 10], flat: 1 }]);
  hall(-3, 2, 17, 7, 6, 3); hall(10, 0, 11, 6, 5, 2); hall(-1, -4, 12, 12, 6, 4);
  tower(-13, 2, 2.4, 15, 1); tower(6, 3, 2, 14, 2); tower(16.500, 1, 2.2, 12, 1); tower(-6, -4, 2.7, 23, 3, 9); tower(3, -6, 3.2, 28, 3, 11); tower(11, -5, 1.9, 19, 2); tower(-17, -2, 1.7, 10, 0); tower(-1.500, 4, 1.2, 12, 3); tower(5.800, -3, 1.1, 25, 5); tower(22, 3, 1.5, 7, -1);
  p.push(...[0, 1, 2, 3].map(i => [geo.box, wall[i % 3], { p: [27 + i * 4.5, -3.500, 3], s: [.9, 7, 1.6] }]), [geo.box, wall[0], { p: [33, .3, 3], s: [19, .9, 2] }]);
  const m = new THREE.Mesh(mergeParts(p), creatureMat({ rim: .3 })); m.position.set(-34, 5, -88); m.rotation.y = .28; m.frustumCulled = false; scene.add(m);
}
// ---- candles that hang in the air over the plaza
const candles = [0, 1, 2].map(k => {
  const p = []; for (let i = 0; i < 14; i++) { const a = hash2(i, k) * TAU, r = 3 + hash2(k, i) * 12, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 3.7 + hash2(i + 9, k) * 3; p.push([geo.cyl, '#f3e8cf', { p: [x, y, z], s: [.055, .5, .055], g: .25 }], [geo.oct, '#ffb347', { p: [x, y + .36, z], s: [.045, .12, .045], g: 5 }]); }
  const m = new THREE.Mesh(mergeParts(p), propMat); scene.add(m); return m;
});

// ---- time of day
let hourTo = 0;
function setHour(i, k) {
  const h = HOURS[i % HOURS.length];
  for (const n in h) h[n].isColor ? now[n].lerp(h[n], k) : now[n] = lerp(now[n], h[n], k);
  skyU.uStars.value = now.stars; skyU.uAur.value = now.aur; skyU.uSunD.value.set(.015, now.el, -1).normalize();
  hemi.color.copy(now.sky); hemi.groundColor.copy(now.gnd); hemi.intensity = now.amb;
  key.color.copy(now.key); key.intensity = now.keyI; scene.fog.color.copy(now.hor); rimColor.value.copy(now.key);
}
setHour(0, 1);

// ---- post: bloom, sun shafts, filmic tone and grade
const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
const main = rt({ depthBuffer: true, samples: 4 }), blurs = [1, 2, 3].map(() => [rt(), rt()]), rays = rt();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qScene = new THREE.Scene(), qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
quad.frustumCulled = false; qScene.add(quad);
const pass = (u, f) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;' + f });
const pBright = pass({ t: { value: null } }, 'void main(){vec3 c=min(texture2D(t,u).rgb,vec3(3.5));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,1.9,l),1.);}');
const pBlur = pass({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.23).rgb+texture2D(t,u-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
const pRays = pass({ t: { value: null }, s: { value: new THREE.Vector2() }, k: { value: 0 } }, 'uniform vec2 s;uniform float k;void main(){vec3 c=vec3(0.);if(k>.01){vec2 d=(s-u)/20.;vec2 p=u;float w=1.;for(int i=0;i<18;i++){p+=d;c+=texture2D(t,p).rgb*w;w*=.93;}}gl_FragColor=vec4(min(c,vec3(16.))*k/18.,1.);}');
const pOut = pass({ t: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, r: { value: null }, hurt: { value: 0 }, low: { value: 0 }, wash: { value: new Col(0) } }, `
  uniform sampler2D b0,b1,b2,r;uniform float hurt,low;uniform vec3 wash;
  vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 c=u-.5;float v=dot(c,c);vec3 x;
    float ab=hurt*.02;x.r=texture2D(t,u+c*ab).r;x.g=texture2D(t,u).g;x.b=texture2D(t,u-c*ab).b;
    x+=texture2D(b0,u).rgb*.3+texture2D(b1,u).rgb*.3+texture2D(b2,u).rgb*.36+texture2D(r,u).rgb*.55+wash;
    x*=.78;x=film(x);
    float l=dot(x,vec3(.3,.59,.11));x=mix(vec3(l),x,1.16);x=mix(x,x*vec3(.92,1.,1.1),(1.-l)*.35);
    x*=1.-v*.75;x=mix(x,vec3(.55,.03,.05),clamp(hurt*.6+low,0.,.8)*smoothstep(.12,.55,v));
    gl_FragColor=vec4(mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x)),1.);}`);
let quality = 1;
function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2) * quality;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  const W = Math.max(8, w * dpr | 0), H = Math.max(8, h * dpr | 0);
  main.setSize(W, H); blurs.forEach((b, i) => b.forEach(x => x.setSize(Math.max(2, W >> i + 2), Math.max(2, H >> i + 2)))); rays.setSize(Math.max(2, W >> 3), Math.max(2, H >> 3));
  camera.aspect = w / h; camera.fov = w > h ? 62 : 80; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
const draw = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qScene, qCam); };
function render() {
  renderer.setRenderTarget(main); renderer.render(scene, camera);
  renderer.shadowMap.autoUpdate = false;
  let src = main.texture;
  blurs.forEach(([a, b], i) => {
    if (!i) { pBright.uniforms.t.value = src; draw(pBright, b); src = b.texture; }
    pBlur.uniforms.t.value = src; pBlur.uniforms.d.value.set(1 / a.width, 0); draw(pBlur, a);
    pBlur.uniforms.t.value = a.texture; pBlur.uniforms.d.value.set(0, 1 / a.height); draw(pBlur, b); src = b.texture;
  });
  const s = skyU.uSunD.value.clone().multiplyScalar(400).add(camera.position).project(camera);
  pRays.uniforms.t.value = blurs[0][1].texture; pRays.uniforms.s.value.set(s.x * .5 + .5, s.y * .5 + .5);
  pRays.uniforms.k.value = s.z < 1 ? smooth(1.9, .7, Math.max(Math.abs(s.x), Math.abs(s.y))) : 0; draw(pRays, rays);
  Object.assign(pOut.uniforms, { t: { value: main.texture }, b0: { value: blurs[0][1].texture }, b1: { value: blurs[1][1].texture }, b2: { value: blurs[2][1].texture }, r: { value: rays.texture } });
  draw(pOut, null); renderer.shadowMap.autoUpdate = true;
}
