// Particles (one GPU draw call), energy meshes, lightning, decals, light flashes and sound.
const PMAX = 5000;
const pg = new THREE.BufferGeometry(), PA = {};
for (const [n, k] of [['position', 3], ['vel', 3], ['info', 4], ['tint', 4], ['phys', 4]]) { PA[n] = new THREE.BufferAttribute(new Float32Array(PMAX * k), k).setUsage(THREE.DynamicDrawUsage); pg.setAttribute(n, PA[n]); }
PA.info.array.fill(-99);
const pointsMat = new THREE.ShaderMaterial({
  uniforms: { uTime: time, uScale: { value: 500 } }, transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  // info: birth, life, size, shape · tint: rgb, opacity mode · phys: gravity, drag, end size, turbulence
  vertexShader: `attribute vec3 vel;attribute vec4 info,tint,phys;uniform float uTime,uScale;varying vec4 vC;varying float vK,vS,vR;varying vec2 vD;
  void main(){float t=uTime-info.x,k=t/info.y;vC=tint;vK=k;vS=info.w;vR=fract(info.x*77.7+position.x*13.);
    if(k<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
    float d=phys.y;vec3 p=position+vel*(d>.01?(1.-exp(-d*t))/d:t);p.y-=.5*phys.x*t*t;
    p+=phys.w*k*vec3(sin(t*4.+vR*40.),.4*sin(t*5.+vR*17.),cos(t*4.3+vR*29.));
    vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
    vec3 w=mat3(viewMatrix)*(vel*exp(-d*t)-vec3(0.,phys.x*t,0.));vD=normalize(w.xy+vec2(1e-3))*min(1.,length(w.xy)*.16);gl_PointSize=(info.w>5.5?2.2:1.)*min(uScale*info.z*mix(1.,phys.z,k)/max(-mv.z,.25),340.);}`,
  fragmentShader: `varying vec4 vC;varying float vK,vS,vR;varying vec2 vD;uniform float uTime;${GLSL_NOISE}
  void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),a=0.;float fade=smoothstep(1.,.55,vK)*smoothstep(0.,.06,vK);
    if(vS<.5)a=exp(-r*r*4.5)*smoothstep(1.,.8,r);
    else if(vS<1.5){float n=vn(p*2.2+vec2(vR*50.,uTime*3.+vR*9.));a=smoothstep(1.,.25,r+n*.75-.2+vK*.35);}
    else if(vS<2.5){float n=fbm(p*1.6+vR*30.+vK);a=smoothstep(1.,.1,r+n*.7-.2)*.55;}
    else if(vS<3.5){a=max(0.,1.-r)*(.02/(abs(p.x)*abs(p.y)+.02))+exp(-r*r*18.);}
    else if(vS<4.5){float c=cos(vR*6.+vK*3.),s=sin(vR*6.+vK*3.);p=mat2(c,s,-s,c)*p;a=smoothstep(.75,.6,abs(p.x)*2.2+abs(p.y))*(.6+.6*p.y);}
    else if(vS<5.5){float an=vR*6.+vK*9.;p=mat2(cos(an),sin(an),-sin(an),cos(an))*p;a=smoothstep(.12,0.,abs(p.y)-.42*(1.-p.x*p.x));}
    else{vec2 d=normalize(vec2(vD.x,-vD.y)+1e-4);float l=length(vD);vec2 q=vec2(dot(p,d),dot(p,vec2(-d.y,d.x)))*vec2(mix(2.2,1.05,l),mix(2.2,6.,l));float e=dot(q,q);a=vS<6.5?smoothstep(1.,.1,e)*.55+.9*exp(-dot(q+vec2(.1,.2),q+vec2(.1,.2))*9.):exp(-e*3.5)*smoothstep(1.,.8,r);}
    a*=fade;if(a<.004)discard;gl_FragColor=vec4(vC.rgb*a,a*vC.a);}`,
});
const points = new THREE.Points(pg, pointsMat); points.frustumCulled = false; points.renderOrder = 20; points.layers.set(1); scene.add(points);
let pHead = 0, pFrom = 0, pCount = 0;
const _c = new Col();
function P(p, v, o = {}) {
  const i = pHead; pHead = (pHead + 1) % PMAX; pCount++;
  PA.position.setXYZ(i, p.x, p.y, p.z); PA.vel.setXYZ(i, v.x, v.y, v.z);
  PA.info.setXYZW(i, time.value, o.life || .7, o.size || .3, o.type || 0);
  _c.set(o.col || '#fff'); const b = o.b ?? 1.6;
  PA.tint.setXYZW(i, _c.r * b, _c.g * b, _c.b * b, o.mode || 0);
  PA.phys.setXYZW(i, o.grav || 0, o.drag || 0, o.end ?? .2, o.turb || 0);
}
function flushParticles() {
  if (pCount) for (const n in PA) {
    const a = PA[n], k = a.itemSize; a.clearUpdateRanges();
    if (pCount >= PMAX || pFrom + pCount > PMAX) a.addUpdateRange(0, PMAX * k); else a.addUpdateRange(pFrom * k, pCount * k);
    a.needsUpdate = true;
  }
  pFrom = pHead; pCount = 0;
  pointsMat.uniforms.uScale.value = innerHeight * renderer.getPixelRatio() * .5 / Math.tan(camera.fov * Math.PI / 360);
}
const rndDir = (s = 1) => v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(s);
const at = (p, s = .3) => v3(p.x + rand(-s, s), p.y + rand(-s, s), p.z + rand(-s, s));

// ---- the ten schools
const SCHOOL = {
  fire: { n: 'Fire', c1: '#ff4d0d', c2: '#ffc23a', p: { type: 1, grav: -3, life: .65, size: .5, drag: 1.5, b: 1.25, mode: .55 } },
  water: { n: 'Water', c1: '#1478ff', c2: '#8fe9ff', p: { type: 6, grav: 7, life: .7, size: .22, drag: .4 } },
  earth: { n: 'Earth', c1: '#8a6038', c2: '#d8ae6a', p: { type: 4, grav: 11, life: .8, size: .3, mode: 1, b: .8, end: .6 } },
  air: { n: 'Air', c1: '#7fe0c8', c2: '#f2fffb', p: { type: 0, life: .6, size: .34, drag: 1.2, turb: .5, b: .8 } },
  storm: { n: 'Lightning', c1: '#5a6bff', c2: '#dfe9ff', p: { type: 3, life: .35, size: .5, drag: 2, b: 2.4 } },
  ice: { n: 'Ice', c1: '#58c4ff', c2: '#effcff', p: { type: 4, grav: 4, life: .8, size: .24, drag: 1, end: .5 } },
  light: { n: 'Light', c1: '#ffc84a', c2: '#fff6d8', p: { type: 3, grav: -1, life: .8, size: .42, drag: 1.5, b: 2 } },
  shadow: { n: 'Shadow', c1: '#6a1fff', c2: '#ff2f8e', p: { type: 1, grav: -1, life: .8, size: .5, drag: 1.5, turb: .3, b: 1.3, mode: .5 } },
  summon: { n: 'Summoning', c1: '#17e08a', c2: '#d8ffb8', p: { type: 5, grav: .6, life: 1, size: .22, drag: 1.4, turb: .6, end: .8 } },
  alter: { n: 'Alteration', c1: '#ff49b8', c2: '#66e8ff', p: { type: 3, grav: -.5, life: .8, size: .4, drag: 1.6, turb: .5 } },
};
const SCHOOLS = Object.keys(SCHOOL);
// A burst of the school's own kind of particle.
const ELEM = {}, BLAST = {}; // elements.js fills these in for fire, water and ice
function puff(sch, pos, n = 8, speed = 3, o = {}) {
  if (ELEM[sch]) return ELEM[sch](pos, n, speed, o);
  const S = SCHOOL[sch];
  for (let i = 0; i < n; i++) P(at(pos, o.spread ?? .15), rndDir(speed * rand(.3, 1)).add(o.v || v3()), { ...S.p, col: pick([S.c1, S.c1, S.c2]), ...o, size: (o.size || S.p.size) * rand(.6, 1.3), life: (o.life || S.p.life) * rand(.6, 1.2) });
}
let smoke = (pos, n, col = '#6a6470', s = 1.4, v = 1.5) => { for (let i = 0; i < n; i++) P(at(pos, .4), rndDir(v), { type: 2, mode: 1, b: .6, col, size: s * rand(.6, 1.2), end: 2, life: rand(.7, 1.5), drag: 1.5, grav: -.7 }); };

// ---- timed visual objects
const live = [];
function fx(obj, life, update, done) { if (obj && !obj.parent) scene.add(obj); const f = { obj, t: 0, life, update, done }; live.push(f); update && update(0, 0); return f; }
function stepFx(dt) {
  for (let i = live.length - 1; i >= 0; i--) {
    const f = live[i]; f.t += dt; const k = f.t / f.life;
    if (k >= 1 || f.dead) { live.splice(i, 1); f.done && f.done(); if (f.obj) { f.obj.parent?.remove(f.obj); f.obj.traverse(o => { if (o.isMesh) { if (o.userData.own) o.geometry.dispose(); if (o.material.userData.own) o.material.dispose(); } }); } continue; }
    f.update && f.update(k, dt);
  }
}
const FXM = { orb: 0, ring: 1, beam: 2, dome: 3, wall: 4, pillar: 5, rune: 6, twist: 7, pool: 8, wave: 9, slash: 10 };
function fxMat(mode, c1, c2, o = {}) {
  if (mode.isMaterial) return mode;
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: time, uMap: { value: runeTex }, m: { value: FXM[mode] }, k: { value: 0 }, a: { value: 1 }, c1: { value: new Col(c1) }, c2: { value: new Col(c2) }, solid: { value: o.solid || 0 } },
    transparent: true, depthWrite: false, side: o.side ?? THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: `varying vec2 vU;varying vec3 vN,vV,vP;uniform float uTime;uniform int m;
      void main(){vU=uv;vP=position;vec3 p=position;if(m==0)p*=1.+.12*sin(uTime*9.+position.y*9.+position.x*6.);
      vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec2 vU;varying vec3 vN,vV,vP;uniform float uTime,k,a,solid;uniform int m;uniform vec3 c1,c2;uniform sampler2D uMap;${GLSL_NOISE}
      void main(){float f=1.-abs(dot(normalize(vN),vV)),A=0.;vec3 c=c1;float t=uTime;vec2 q=vU-.5;float r=length(q)*2.,an=atan(q.y,q.x);
      if(m==0){float n=fbm(vP.xy*3.+t*2.+vP.z*2.);A=.55+.6*n;c=mix(c2*2.6,c1*1.7,smoothstep(.1,.85,f+n*.3-.1));A*=smoothstep(1.1,.6,f);}
      else if(m==1){float n=vn(vec2(an*6.,t*2.));float e=.92-.1*n;A=smoothstep(.35,e,r)*smoothstep(1.,e,r);A*=A*(1.-k);c=mix(c1*1.6,c2*2.6,A);}
      else if(m==2){float n=fbm(vec2(vU.x*9.,vU.y*7.-t*9.));A=pow(1.-f,1.6)*(.5+n);c=mix(c1*1.6,c2*3.,pow(1.-f,3.));A*=smoothstep(0.,.02,vU.y);}
      else if(m==3){vec2 h=vU*vec2(26.,13.);h.x+=.5*mod(floor(h.y),2.);vec2 g=abs(fract(h)-.5);float ed=smoothstep(.38,.5,max(g.x,g.y));A=pow(f,2.2)*.85+ed*.16+.04;A*=.8+.3*vn(vP.xy*2.+t);c=mix(c1*1.4,c2*1.8,f);}
      else if(m==4){float n=fbm(vec2(vU.x*9.,vU.y*2.5-t*1.9));A=smoothstep(vU.y,vU.y+.35,n*1.15+.12-vU.y*.1)*smoothstep(0.,.04,vU.x)*smoothstep(1.,.96,vU.x);c=mix(c1*1.5,c2*2.4,smoothstep(.55,0.,vU.y)*n*1.6);}
      else if(m==5){float n=fbm(vec2(vU.x*8.,vU.y*3.-t*2.));A=(1.-vU.y)*(1.-vU.y)*(.35+n)*smoothstep(0.,.5,1.-f);c=mix(c1*1.5,c2*2.6,(1.-vU.y)*n);}
      else if(m==6){float s=t*.6,C=cos(s),S=sin(s);vec2 u=mat2(C,S,-S,C)*q;float w=texture2D(uMap,u+.5).r;float w2=texture2D(uMap,mat2(C,-S,S,C)*q*1.9+.5).r*step(r,.5);A=(w+w2*.7)*step(r,1.)+exp(-r*r*5.)*.14;c=mix(c1*1.7,c2*2.4,w*.6);}
      else if(m==7){float n=fbm(vec2(vU.x*7.+vU.y*4.-t*3.2,vU.y*5.-t*1.6));A=smoothstep(.36,.75,n)*(1.-vU.y*.55)*smoothstep(0.,.08,vU.y)*smoothstep(1.,.75,vU.y);c=mix(c1,c2*1.3,n);}
      else if(m==8){float n=fbm(vec2(an*1.6+r*3.-t*.7,r*4.-t*.5)*1.3);float n2=fbm(q*9.+t*.35);A=smoothstep(1.,.72,r+n2*.22)*(.55+.5*n2);c=mix(c1*.9,c2*2.,smoothstep(.45,.8,n2+n*.3));}
      else if(m==9){float n=fbm(vec2(vU.x*12.,vU.y*5.+t*2.5));A=(.5+.4*n)*smoothstep(0.,.05,vU.x)*smoothstep(1.,.95,vU.x);c=mix(c1*.55,c2,smoothstep(.6,1.,vU.y+n*.35-.1))+c2*pow(f,3.)*.6;A=max(A,smoothstep(.8,1.,vU.y));}
      else {float e=vU.x;float h=smoothstep(k*1.7-.75,k*1.7-.05,e)*smoothstep(k*1.7+.02,k*1.7-.05,e);float n=vn(vec2(e*14.,vU.y*5.));A=h*smoothstep(0.,.7,vU.y)*smoothstep(1.,.86,vU.y)*(.6+.6*n);c=mix(c1*1.6,c2*2.8,vU.y*vU.y);}
      A=clamp(A*a,0.,1.);if(A<.004)discard;gl_FragColor=vec4(c*A,A*solid);}`,
  });
  m.userData.own = true; return m;
}
const fxGeo = {
  orb: new THREE.IcosahedronGeometry(1, 3), flat: new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), beam: new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2),
  dome: new THREE.SphereGeometry(1, 28, 16), pillar: new THREE.CylinderGeometry(.75, 1, 1, 20, 1, true).translate(0, .5, 0),
  twist: new THREE.CylinderGeometry(1, .16, 1, 24, 6, true).translate(0, .5, 0),
};
const fxMesh = (mode, g, c1, c2, o) => { const m = new THREE.Mesh(g, fxMat(mode, c1, c2, o)); m.renderOrder = 10; m.layers.set(1); return m; };
// A disc that hugs the ground instead of cutting through bumps.
function decal(mode, p, r, c1, c2, o) {
  const pos = [], uv = [], idx = [], A = 28, R = 7;
  for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const a = i / A * TAU, d = j / R, x = Math.cos(a) * d, z = Math.sin(a) * d; pos.push(x * r, groundH(p.x + x * r, p.z + z * r) - groundH(p.x, p.z) + (Math.hypot(p.x + x * r, p.z + z * r) < 8.2 ? .17 : .09), z * r); uv.push(x / 2 + .5, z / 2 + .5); if (j < R && i < A) { const k = j * (A + 1) + i; idx.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = fxMesh(mode, g, c1, c2, o); m.userData.own = true; m.position.set(p.x, groundH(p.x, p.z), p.z); return m;
}
const U = (m, k, a) => { m.material.uniforms.k.value = k; if (a !== undefined) m.material.uniforms.a.value = a; };
const colors = s => [SCHOOL[s].c1, SCHOOL[s].c2];
function rune(p, r, sch, life) { const m = decal('rune', p, r, ...colors(sch)); fx(m, life, k => U(m, k, smooth(0, .12, k) * smooth(1, .75, k))); }
function shock(p, r, sch, life = .55) { if (BLAST[sch]) { pulse(p, r, life); if (r > 12) for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, d = v3(Math.cos(a), 0, Math.sin(a)); vapour(p.clone().add(d).setY(p.y + .3), 1, 1.4, .4, { v: d.multiplyScalar(r * .9), sp: .2, grav: 0, col: '#e2f0f8', life: 1.5 }); } return; } const m = fxMesh('ring', fxGeo.flat, ...colors(sch)); m.position.copy(p); m.position.y += .25; fx(m, life, k => { const e = 1 - Math.pow(1 - k, 3); m.scale.set(.2 + r * e * 1.1, 1, .2 + r * e * 1.1); U(m, k); }); }
function pillar(p, r, h, sch, life = .8) { if (sch === 'water') for (let i = 0; i < 9; i++) later(() => { const q = p.clone().add(v3(rand(-.3, .3) * r, 0, rand(-.3, .3) * r)); spr('splash', q, { v: v3(rand(-.6, .6), rand(.8, 1.35) * h, rand(-.6, .6)), size: r * rand(.6, 1), life: rand(.6, .9), grav: 12, drag: .2, rot: rand(-.2, .2) }); ELEM.water(q, 7, 1.6, { size: .3, v: v3(0, h * rand(.9, 1.5), 0), spread: r * .3 }); if (i % 3 === 0) vapour(q.setY(q.y + h * .6), 1, r * .7, .3); }, i * life * 60); if (sch === 'air') for (let i = 0; i < 26; i++) later(() => { const L = rand(.5, .9), h0 = rand(0, h * .3); wisp(helixPath(p.clone(), r * rand(.3, .8), r * rand(.6, 1.15), h0, h0 + rand(.45, .8) * h, rand(4, 8), L), { life: L, len: .3, w: rand(.08, .2) * Math.sqrt(r), a: rand(.4, .8) }); if (i % 3 === 0) flecks(p.clone().add(v3(0, .3, 0)), 3, () => v3(rand(-1, 1), h * rand(.7, 1.3), rand(-1, 1)), { leaf: .3, spread: r * .5 }); if (i % 6 === 0) powder(p.clone().add(v3(0, .3, 0)), 1, r * .45, v3(rand(-1, 1), h * .5, rand(-1, 1)), { a: .26 }); }, i * life * 32); const m = fxMesh(sch === 'water' ? waterMat('column') : sch === 'air' ? windMat('pillar') : 'pillar', fxGeo.pillar, ...colors(sch)); m.position.copy(p); fx(m, life, k => { m.scale.set(r * (1 - k * .5), h * smooth(0, .2, k), r * (1 - k * .5)); U(m, k, 1 - k * k); }); }
function flare(p, r, sch, life = .35) { if (sch === 'air') return; const m = fxMesh('orb', fxGeo.orb, ...colors(sch)); m.position.copy(p); fx(m, life, k => { m.scale.setScalar(r * (.3 + .8 * Math.sqrt(k))); U(m, k, (1 - k) * (1 - k) * .55); }); }

const lamps = [0, 1, 2].map(() => { const l = new THREE.PointLight('#fff', 0, 24, 1.8); scene.add(l); return { l, t: 1, life: 1, I: 0 }; });
function flash(p, col, I = 60, life = .4) { if (col === SCHOOL.air.c1) { col = '#dfeaf0'; I *= .14; } const s = lamps.reduce((a, b) => (a.t / a.life > b.t / b.life ? a : b)); s.l.position.copy(p); s.l.position.y += .4; s.l.color.set(col); s.I = Math.min(I, 90) * .6; s.t = 0; s.life = life; }
const stepLamps = dt => { for (const s of lamps) { s.t += dt; s.l.intensity = s.I * Math.max(0, 1 - s.t / s.life) ** 2; } };

// Lightning is a channel of plasma, not a line: a thread of white heat inside a sheath of violet-blue glow. It finds its way down in big wandering steps with small kinks on them,
// throws off thinner forks that die in the air, strikes twice along the same channel, and leaves the glow hanging for a moment after the heat has gone.
const boltProg = { vertexShader: 'attribute vec2 ab;varying vec2 vA;void main(){vA=ab;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 vA;uniform vec3 c1,c2;uniform float uI,uG;void main(){float x=abs(vA.x),e=smoothstep(1.,.55,x);vec3 c=c2*(exp(-x*x*260.)*5.+exp(-x*x*40.)*.9)*uI+(mix(c1,vec3(.62,.34,1.),.4)*exp(-x*6.5)*1.5+c1*exp(-x*2.6)*.4)*uG*e;gl_FragColor=vec4(c*vA.y,1.);}' };
function lightning(a, b, sch = 'storm', w = .07, life = .28) {
  const [c1, c2] = colors(sch), g = new THREE.BufferGeometry(), L = a.distanceTo(b), d = b.clone().sub(a).normalize(), up = Math.abs(d.y) > .9 ? v3(1, 0, 0) : v3(0, 1, 0), s = d.clone().cross(up).normalize(), t = d.clone().cross(s), pos = [], ab = [];
  const mat = new THREE.ShaderMaterial({ ...boltProg, uniforms: { c1: { value: new Col(c1) }, c2: { value: new Col(c2) }, uI: { value: 1 }, uG: { value: 1 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); mat.userData.own = true;
  const m = new THREE.Mesh(g, mat); m.userData.own = true; m.frustumCulled = false; m.renderOrder = 11; m.layers.set(1);
  const way = (p0, p1, disp, depth) => { let pts = [p0, p1]; for (let l = 0; l < depth; l++) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) o.push(pts[i - 1].clone().lerp(pts[i], .5 + rand(-.14, .14)).addScaledVector(s, rand(-disp, disp)).addScaledVector(t, rand(-disp, disp)), pts[i]); pts = o; disp *= .5; } return pts; };
  const strand = (p0, p1, w, br, depth, fork) => { const pts = way(p0, p1, Math.min(5, p0.distanceTo(p1) * .16 + .03), depth), n = pts.length - 1;
    for (let i = 1; i <= n; i++) { const q = pts[i - 1], e = pts[i], k0 = fork ? 1 - (i - 1) / n : 1, k1 = fork ? 1 - i / n : 1, h0 = (w * 3.4 + .05) * (.35 + .65 * k0), h1 = (w * 3.4 + .05) * (.35 + .65 * k1), b0 = br * (.25 + .75 * k0), b1 = br * (.25 + .75 * k1);
      for (const o of [s, t]) for (const [P, h, x, bb] of [[q, h0, 1, b0], [q, h0, -1, b0], [e, h1, 1, b1], [e, h1, 1, b1], [q, h0, -1, b0], [e, h1, -1, b1]]) { pos.push(P.x + o.x * h * x, P.y + o.y * h * x, P.z + o.z * h * x); ab.push(x, bb); }
      if (depth > 2 && i < n && Math.random() < (fork ? .1 : .16)) { const len = p0.distanceTo(p1) * rand(.1, .3), dir = e.clone().sub(q).normalize().addScaledVector(s, rand(-.9, .9)).addScaledVector(t, rand(-.9, .9)).normalize(); strand(e, e.clone().addScaledVector(dir, len), w * .5, br * .5, depth - 1, 1); } } };
  strand(a, b, w, 1, L > 22 ? 5 : L > 5 ? 4 : 3, 0); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('ab', new THREE.Float32BufferAttribute(ab, 2));
  fx(m, life * 1.35, k => { const I = k < .1 ? 1 : k < .2 ? .18 : k < .34 ? .85 : Math.max(0, 1 - (k - .34) / .3) * .6; mat.uniforms.uI.value = I; mat.uniforms.uG.value = Math.max(I * .9, Math.pow(1 - k, 1.4) * .75); });
}

// ---- sound: every effect is a recording (made with ElevenLabs), and music. Credits are on the settings screen and in assets/CREDITS.md
const snd = { on: true, music: true, ctx: null, buf: {}, last: {}, now: null, el: null, walk: 0 };
const SFX = 'fire,fire2,water,water2,earth,earth2,air,air2,storm,storm2,ice,ice2,light,light2,shadow,shadow2,summon,summon2,alter,alter2,god,build,boom,boom2,fall,stone,stone2,wood,wood2,glass,thud,rumble,gale,up,down,steam,zap,shield,break,hurt,hurt2,die,die2,roar,step,step2,step3,splash,wind,tap,nope,win,lose,horn,bell,note,low,lamb,gulp,tick,crowd1,crowd2,crowd3,crowdooh,crowdroar,crowdhum,rain,thunder,thunder2,gcrack,gcrack2,gbreak,gbreak2,gush,torrent,tankhum,cinderrumble,cinderlava,cindererupt1,cindererupt2,cinderwhistle,cinderbomb,cinderhiss,cindercrack,cinderslab'.split(',');
const TAKES = {}; for (const k of SFX) (TAKES[k.replace(/\d$/, '')] ||= []).push(k); // several takes of one sound, so it does not repeat
const volumes = () => { if (!snd.ctx) return; const n = snd.ctx.currentTime; snd.out.gain.setTargetAtTime(snd.on ? .55 : 0, n, .03); snd.mus?.gain.setTargetAtTime(snd.music ? .42 * (snd.duck || 1) : 0, n, .25); if (!snd.music) setTimeout(() => snd.music || snd.el?.pause(), 700); };
const LOOPS = { wind: 11.65, rumble: 7.65, gale: 7.65 }, looped = (s, k) => { if (!LOOPS[k]) return; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + LOOPS[k]; }; // these files run on a little past both ends, so the join is silent
// The iPhone app hands over sound files with no status at all (0, so .ok is false), though they are all there. A missing file fails outright.
const getSound = f => fetch('assets/' + f).then(r => r.ok || !r.status ? r.arrayBuffer() : Promise.reject());
// Sounds are decoded four at a time, the ones a first fight needs first: all 85 at once took the best part of a minute on a phone, with sounds missing meanwhile.
// An arena's own sounds wait until that arena is about to be entered: loadSfx('hall'), 'aqua' or 'cinder'. Each call gives a promise that ends when its sounds are ready.
const SFX_ARENA = { hall: 'crowd1,crowd2,crowd3,crowdooh,crowdroar,crowdhum'.split(','), aqua: 'rain,thunder,thunder2,gcrack,gcrack2,gbreak,gbreak2,gush,torrent,tankhum'.split(','), cinder: SFX.filter(k => k.startsWith('cinder')) };
const SFX_FIRST = 'tap,fire,fire2,ice,ice2,storm,storm2,water,water2,light,light2,air,air2,summon,summon2,hurt,hurt2,step,step2,step3,boom,boom2,thud,note,low,wind,horn,up,down,nope,shield,zap,die,die2,win,lose'.split(',');
function loadSfx(set = '') {
  const L = snd.loads ||= {}; if (!snd.ctx) return Promise.resolve(); if (L[set]) return L[set];
  const late = new Set(Object.values(SFX_ARENA).flat()), list = set ? SFX_ARENA[set] || [] : [...SFX_FIRST, ...SFX.filter(k => !SFX_FIRST.includes(k) && !late.has(k))]; let i = 0; snd.want = (snd.want || 0) + list.length;
  const files = list.map(k => getSound(`sfx/${k}.mp3`).catch(() => null)); /* the files are small and are all asked for at once; it is the decoding that is rationed */
  const one = async () => { while (i < list.length) { const n = i++, k = list[n]; try { const b = await snd.ctx.decodeAudioData(await files[n]); snd.buf[k] = b; if (k === 'wind') { const s = snd.ctx.createBufferSource(), g = snd.air = snd.ctx.createGain(); s.buffer = b; looped(s, k); g.gain.value = 0; s.connect(g); g.connect(snd.out); s.start(); } } catch { } snd.got = (snd.got || 0) + 1; } };
  return L[set] = Promise.all([one(), one(), one(), one()]);
}
function sfx(k, g = 1, at, gap = .06, o) { // `at` makes it quieter with distance and puts it to one side. o: rate (its pitch), len (fades out by then), wet (echo)
  const c = snd.ctx; if (!c || !snd.on || c.currentTime - (snd.last[k] ?? -9) < gap) return; const T = TAKES[k], n = T?.length > 1 ? T[(Math.random() * T.length) | 0] : T?.[0] || k, b = snd.buf[n]; if (!b) return;
  let pan = 0; if (at) { const dx = at.x - camera.position.x, dz = at.z - camera.position.z, d = Math.hypot(dx, dz); g *= 1 / (1 + d * .09); if (g < .03) return; pan = clamp((dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (d + 3), -.8, .8); }
  const now = snd.last[k] = c.currentTime, s = c.createBufferSource(), a = c.createGain(); s.buffer = b; s.playbackRate.value = o?.rate || rand(.94, 1.07); a.gain.value = g; s.connect(a);
  if (o?.len) { const L = o.len; a.gain.setValueAtTime(g, now + L * .55); a.gain.exponentialRampToValueAtTime(.001, now + L); looped(s, n); }
  let q = a; if (pan && c.createStereoPanner) { q = c.createStereoPanner(); q.pan.value = pan; a.connect(q); } q.connect(snd.out); if (o?.wet) { const w = c.createGain(); w.gain.value = o.wet; a.connect(w); w.connect(snd.wet); } s.start(); if (o?.len) s.stop(now + o.len);
}
// Which music suits what you are doing. Each list plays in turn.
const SONGS = { menu: ['dance-of-the-sugar-plum-fairy', 'magistar'], roam: ['enchanted-valley', 'frost-waltz', 'the-snow-queen', 'moonlight-hall'], swarm: ['the-path-of-the-goblin-king', 'magistar'], duel: ['final-battle-of-the-dark-wizards', 'moonlight-hall'] }, songAt = {};
const songFor = () => game.mode === 'menu' ? 'menu' : game.learn || game.roam ? 'roam' : game.duel ? 'duel' : 'swarm';
async function song(set, skip) {
  if (!snd.ctx || !snd.music) return; const same = snd.now === set; if (same && !skip) { snd.el?.play().catch(() => 0); return; } snd.now = set; const n = songAt[set] = same || songAt[set] !== undefined ? ((songAt[set] ?? -1) + 1) % SONGS[set].length : Math.random() * SONGS[set].length | 0, id = snd.job = (snd.job || 0) + 1, g = snd.mus.gain;
  if (!snd.el) { const e = snd.el = new Audio(); snd.ctx.createMediaElementSource(e).connect(snd.mus); e.onended = () => song(snd.now, 1); e.src = SILENCE; e.play().catch(() => 0); } else g.setTargetAtTime(0, snd.ctx.currentTime, .3);
  const b = await getSound(`music/${SONGS[set][n]}.mp3`).catch(() => null); if (id !== snd.job) return; if (!b) { snd.now = null; return; } setTimeout(() => { if (id !== snd.job) return; if (snd.url) URL.revokeObjectURL(snd.url); snd.el.src = snd.url = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); snd.el.play().catch(() => 0); volumes(); }, same ? 500 : 900);
}
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='; // unlocks the player inside the first touch, before the song has arrived
function stepSound(raw) {
  if (!snd.ctx) return; if (snd.music && snd.now && snd.now !== songFor() && game.mode !== 'pause') song(songFor()); if (snd.air) snd.air.gain.value = lerp(snd.air.gain.value, game.mode === 'play' ? roam.fly ? .5 + .45 * roam.boost : game.roam ? .24 : .1 : .06, Math.min(1, raw));
  const P = player.pos, d = Math.hypot(P.x - (snd.px ?? P.x), P.z - (snd.pz ?? P.z)); snd.px = P.x; snd.pz = P.z; if (game.mode === 'play' && !roam.fly && player.up < .2 && d < 2 && (snd.walk += d) > 2.1) { snd.walk = 0; snd.foot = !snd.foot; groundH(P.x, P.z) < seaY - .1 ? sfx('splash', .22) : sfx('step', .3); }
}
function audio() {
  if (snd.ctx) { snd.ctx.state !== 'running' && snd.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try {
    const c = snd.ctx = new AC(); snd.out = c.createGain(); snd.out.gain.value = snd.on ? .55 : 0; const cmp = c.createDynamicsCompressor(); snd.out.connect(cmp); cmp.connect(c.destination);
    const wet = snd.wet = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter(); wet.delayTime.value = .23; fb.gain.value = .38; lp.frequency.value = 1800; wet.connect(lp); lp.connect(fb); fb.connect(wet); lp.connect(snd.out);
    snd.mus = c.createGain(); snd.mus.gain.value = 0; snd.mus.connect(c.destination); volumes(); loadSfx();
  } catch (e) { snd.ctx = null; }
}
// A musical note: a real celesta, or a harp for low ones, played at the pitch asked for. From one pitch to another it is two notes.
const PITCH = { note: 1328.4, low: 261.4 };
function tone(f0, f1, t = .5, type, g = .2, wet = .3) {
  const hit = f => { const k = f < 500 ? 'low' : 'note'; sfx(k, k === 'low' ? Math.min(1.6, g * 6) : Math.min(1.6, g * 7.5), null, 0, { rate: clamp(f / PITCH[k], .3, 4), wet: wet * .5 }); }; hit(f0); if (Math.max(f0, f1) / Math.min(f0, f1) > 1.15) later(() => hit(f1), 120);
}
// Air and earth: `rumble` and `gale` last as long as asked, the others are single moments.
const rumble = (t, g = .5) => sfx('rumble', g * 1.7, null, .2, { len: t, rate: rand(.92, 1.04) }), gale = (t, g = .5) => sfx('gale', g * 1.4, null, .2, { len: t, rate: rand(.95, 1.05) });
const castSound = {}; for (const k of ['fire', 'water', 'earth', 'air', 'storm', 'ice', 'light', 'shadow', 'summon', 'alter', 'god', 'build']) castSound[k] = () => sfx(k, { god: 1.6, fire: 1.25, shadow: 1.2, air: 1.05, ice: .65, light: .7, build: .7 }[k] || .85, null, .05);
const boom = (g = .5) => sfx(g > .16 ? 'boom' : 'thud', Math.min(1.5, g * 1.9), null, .12);
