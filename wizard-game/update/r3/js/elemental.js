// Elementals: ten great spells, one for each school. Like Legendary they live outside the ten schools and fill a palette of their own.
// Each is a short show with a beginning, a middle and an end, run from the list `elems`: {t, step(dt, t) -> false when over, end()}.
SCHOOL.elem = { n: 'Elementals', c1: '#2f7dff', c2: '#ffd98a', p: { type: 3, grav: -1, life: .9, size: .42, drag: 1.4, b: 2 } };
castSound.elem = castSound.god;
const elems = [], elemKit = {}, EV = [v3(), v3(), v3(), v3(), v3()];
const elemPlay = s => { s.t = 0; elems.push(s); return s; };
const once = (k, f) => elemKit[k] ||= f(); // meshes and materials are made the first time a spell is cast, then kept
const onFx = (m, order = 10) => { m.layers.set(1); m.renderOrder = order; m.frustumCulled = false; return m; };
const glowMat = (frag, uni = {}, o = {}) => new THREE.ShaderMaterial({ uniforms: { uTime: time, k: { value: 0 }, a: { value: 1 }, ...uni }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: o.add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, ...(o.more || {}),
  vertexShader: o.vert || 'varying vec2 vU;varying vec3 vN,vV,vW,vP,vL;void main(){vU=uv;vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vL=(w.xyz-cameraPosition)*mat3(modelMatrix);vec4 mv=viewMatrix*w;vV=normalize(-mv.xyz);vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*mv;}',
  fragmentShader: 'varying vec2 vU;varying vec3 vN,vV,vW,vP,vL;uniform float uTime,k,a;' + GLSL_NOISE + frag });
const inArena = p => { if (HALL.on) hallKeep(p, 0); else if (!LAND.on) { const R = Math.hypot(p.x, p.z); if (R > 36) { p.x *= 36 / R; p.z *= 36 / R; } } else { p.x = clamp(p.x, -690, 690); p.z = clamp(p.z, -690, 690); } p.y = groundH(p.x, p.z); return p; };
const sideOf = f => v3(f.z, 0, -f.x); // to the right of a flat heading
const pickFoe = (c, r = 7) => c.tgt || near(c.pt, r).sort((a, b) => Math.hypot(a.x - c.pt.x, a.z - c.pt.z) - Math.hypot(b.x - c.pt.x, b.z - c.pt.z))[0] || null;

// ---- holding a foe. A spell that carries someone about takes them over for a moment: they cannot act, and go where the spell puts them.
// A boss is too heavy, and a rival who has just been held will not be caught again for a while (the same rule as stuns in duel.js).
const gripOk = e => e && !e.dead && !e.grip && !e.K.boss && !(e.K.duel && e.immune > time.value);
function seize(e, t) { e.grip = 1; e.wind = 0; delete e.st.float; delete e.st.bubble; if (e.K.duel) { e.immune = time.value + t + 5 + Math.min(8, e.lv * .5); e.told = 0; e.guard = 0; } }
function carry(e, p, rx = 0, rz = 0) { e.x = p.x; e.z = p.z; e.y = p.y - baseH(e); e.vy = e.kx = e.kz = 0; e.st.stun = Math.max(e.st.stun || 0, .25); const r = e.m.root; r.position.set(p.x, p.y + e.m.hover, p.z); r.rotation.set(rx, e.face, rz, 'YXZ'); }
function letLoose(e) { e.grip = 0; if (e.y < 0) e.y = 0; e.vy = 0; }
// Thrown on a set arc: from where it is to `to`, `h` high at the top, in T seconds. Then land(e) says what the ground does to it.
function hurlFoe(e, to, h, T, land, pw = 1) {
  const a = v3(e.x, baseH(e) + e.y, e.z), sx = rand(5, 9) * (Math.random() < .5 ? -1 : 1), sz = rand(-4, 4), p = v3(); e.grip = 1;
  elemPlay({ step(dt, t) { if (e.dead) return false; const k = Math.pow(Math.min(1, t / T), pw); p.lerpVectors(a, to, k); p.y += h * 4 * k * (1 - k); carry(e, p, k * sx, k * sz); if (Math.random() < dt * 30) P(p, v3(0, 1, 0), { type: 2, mode: 1, b: .7, col: '#cfd8dc', size: .7, end: 2, life: .6 }); return k < 1; }, end() { letLoose(e); if (!e.dead && !calmOver()) land(e, to); } });
}

function stepElem(dt, raw) {
  for (let i = elems.length - 1; i >= 0; i--) { const s = elems[i]; s.t += dt; if (s.step(dt, s.t) === false) { elems.splice(elems.indexOf(s), 1); s.end?.(); } }
  if (roam.air) stepAir(dt, raw); if (ghosts.n) stepGhosts(dt);
  // an eclipse dims the sun, the sky and everything they light. The hour sets them afresh each frame, so nothing needs putting back.
  if (dusk.k > .002 || dusk.to) { dusk.k = lerp(dusk.k, dusk.to, 1 - Math.exp(-raw * (dusk.to ? 3 : 2))); const d = 1 - dusk.k; skyU.uSkyX.value *= d * d; key.intensity *= d; hemi.intensity *= d; fill.intensity *= d; if (pOut?.uniforms) pOut.uniforms.ex.value = now.ex * (1 - .35 * dusk.k); } else if (dusk.k) { dusk.k = 0; pOut.uniforms.ex.value = now.ex; }
}
function calmElem() {
  for (const s of [...elems]) s.end?.(1); elems.length = 0; for (const e of foes) e.grip = 0; dusk.to = 0; ghostsOff(); if (roam.air) airOff();
}
const dusk = { k: 0, to: 0 };

// ================= WATER: a hand of water takes a foe up out of the ground and throws it
// The hand is built once: a forearm of rushing water, a palm, four fingers of three joints and a thumb of two, all bending the scene behind them.
// Its water is the spell's own: it bends the world seen through it like the game's other water, but it is lit from within so it reads at night,
// and white water streams along every finger.
const deepMat = arm => new THREE.ShaderMaterial({ uniforms: { ...elemU, a: { value: 1 }, arm: { value: arm } }, transparent: true, side: THREE.FrontSide, depthWrite: !arm, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `varying vec2 vU;varying vec3 vN,vW,vO;uniform float uTime,arm;
    #include <skinning_pars_vertex>
    void main(){vU=uv;vec3 p=position,objectNormal=normal;float t=uTime;
    if(arm>.5){float s=1.+.09*sin(p.y*19.-t*15.+p.x*3.)+.06*sin(p.y*33.-t*23.+p.z*5.);p.xz*=s*(.74+.3*pow(p.y,3.)+.9*pow(1.-p.y,7.));}else p+=normal*(.026*sin(p.y*7.-t*8.+p.x*4.)+.018*sin(p.y*13.-t*13.+p.z*6.)+.012*sin(p.x*9.+t*5.));
    vO=p;vec3 transformed=p;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;vN=mat3(modelMatrix)*objectNormal;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: 'varying vec2 vU;varying vec3 vN,vW,vO;uniform float a,arm;' + GLSL_ELEM + `float surf(vec2 q){return vn(q)*.6+vn(q*2.3+9.)*.3+vn(q*4.9+4.)*.13;}
    void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);float t=uTime,D=1./gl_FragCoord.w;
      vec2 f=arm>.5?vec2(atan(vO.x,vO.z)*2.2,vW.y*.9-t*7.):vec2(vO.x*2.6+vO.z*2.,vO.y*2.2-t*3.2);float h=surf(f),K=.34;vec2 fx=dFdx(f),fy=dFdy(f);float hx=(surf(f+fx)-h)*K,hy=(surf(f+fy)-h)*K;
      vec3 sx=dFdx(vW),sy=dFdy(vW),R1=cross(sy,N),R2=cross(N,sx);float det=dot(sx,R1);N=normalize(abs(det)*N-sign(det)*(hx*R1+hy*R2)+1e-7*N);if(dot(N,V)<0.)N=reflect(N,V);
      float nv=max(dot(N,V),0.),F=.03+.97*pow(1.-nv,4.),thick=.5+1.1*nv;vec3 Rf=reflect(-V,N),nV=mat3(viewMatrix)*N,L=lightC();
      vec3 g=behind(-nV.xy*(.1+.1*thick)*clamp(6./D,.25,1.5),.8).rgb;
      vec3 c=g*exp(-thick*vec3(1.25,.42,.24))+(L*vec3(.03,.1,.14)+vec3(.006,.05,.1))*(1.-exp(-thick*1.5));
      c=mix(c,envC(Rf)*1.25+vec3(.04,.14,.24),F);c+=vec3(.12,.4,.7)*pow(1.-nv,3.)*.45;float s=max(dot(Rf,uSunD),0.);c+=uSunC*(pow(s,300.)*18.+pow(s,50.)*.3);float k2=max(dot(Rf,normalize(vec3(.35,.8,.45))),0.),k3=max(dot(Rf,normalize(vec3(-.5,.6,-.3))),0.);c+=vec3(.85,.96,1.)*(pow(k2,90.)*1.5+pow(k3,60.)*.6);
      float foam=smoothstep(arm>.5?.5:.6,arm>.5?.7:.76,(arm>.5?h:vn(vec2(f.x*3.,f.y*.7))*.7+h*.3)+(arm>.5?.3*pow(1.-vU.y,4.)+.12*vU.y:.0))*(.4+.6*vn(f*4.));c=mix(c,(L*.9+vec3(.2,.32,.4))*(.75+.4*h),foam*(arm>.5?.8:.5));
      float cau=smoothstep(.62,.78,vn(f*1.7+vec2(t*.6,-t*.9))+.25*h);c+=vec3(.1,.34,.5)*cau*.5;
      float A=a*(arm>.5?smoothstep(0.,.03,vU.y)*smoothstep(1.,.9,vU.y+.2*(h-.5)):1.)*mix(.86,1.,max(F,foam));gl_FragColor=vec4(c*A,A);}` });
let WH = null; fetch('assets/waterhand.json').then(r => r.json()).then(d => WH = d).catch(() => 0); // a real hand: skin and 25 joints
const HQ = new THREE.Quaternion();
function waterHand() {
  const mat = deepMat(0), arm = deepMat(1), g = new THREE.Group(), tilt = new THREE.Group(), hand = new THREE.Group(), low = new THREE.CylinderGeometry(.8, .8, 1, 26, 14, true).translate(0, .5, 0);
  const col = onFx(new THREE.Mesh(low, arm), 8); tilt.add(col); tilt.add(hand); g.add(tilt);
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(WH.p.map(x => x / 1000), 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(WH.n.map(x => x / 100), 3));
  ge.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(WH.j, 4)); ge.setAttribute('skinWeight', new THREE.Float32BufferAttribute(WH.w.map(x => x / 255), 4)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(WH.p.length / 3 * 2), 2)); ge.setIndex(WH.i);
  const bones = WH.names.map(n => { const b = new THREE.Bone(); b.name = n; return b; }), world = WH.bind.map(a => new THREE.Matrix4().fromArray(a)), inv = world.map(m => m.clone().invert()), at = world.map(m => v3().setFromMatrixPosition(m)), wq = world.map(m => new THREE.Quaternion().setFromRotationMatrix(m));
  WH.par.forEach((p, i) => { const b = bones[i]; (p < 0 ? world[i].clone() : inv[p].clone().multiply(world[i])).decompose(b.position, b.quaternion, b.scale); b.scale.set(1, 1, 1); (p < 0 ? hand : bones[p]).add(b); });
  const mesh = onFx(new THREE.SkinnedMesh(ge, mat), 9); mesh.frustumCulled = false; hand.add(mesh); mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
  // each finger bends about the axis that carries it towards the palm (+z); the thumb folds across towards the middle of the palm
  const ix = n => WH.names.indexOf(n), fing = ['index', 'middle', 'ring', 'pinky'].map(f => ['proximal', 'intermediate', 'distal'].map(k => ix(f + '-finger-phalanx-' + k))).concat([['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal'].map(ix)]).map((ids, n) => {
    const th = n === 4, mid = v3(-.05, 1.25, .7); return { th, xn: clamp(at[ids[0]].x / .45, -1, 1), b: ids.map(i => bones[i]), q0: ids.map(i => bones[i].quaternion.clone()),
      ax: ids.map(i => { const d = at[i + 1].clone().sub(at[i]).normalize(), to = th ? mid.clone().sub(at[i]) : v3(0, 0, 1); to.addScaledVector(d, -to.dot(d)).normalize(); return d.cross(to).normalize().applyQuaternion(wq[i].clone().invert()); }),
      sp: v3(0, 0, 1).applyQuaternion(wq[ids[0]].clone().invert()) }; });
  return { g, tilt, hand, col, mat, arm, fing };
}
const geoY = g => g;
function curlHand(H, k, open = 0, per) { // k: 0 a wide open hand with spread fingers, 1 closed round what it holds. The fingers close one after another, little finger first and thumb last, as a real hand does.
  const now = time.value, ant = Math.max(0, -k), live = 1 - Math.max(k, 0);
  H.fing.forEach((F, n) => { const th = F.th, d = th ? .28 : (3 - n) * .07, kk = per ? per[n] : smooth(d, d + .7, k) * (1 - smooth(d * .5, d * .5 + .6, open));
    F.b.forEach((b, i) => { const flat = th ? [-.1, 0, .05][i] : [-.1, .06, .04][i], shut = th ? [.5, .45, .75][i] : [1.0, 1.2, .75][i], a = lerp(flat, shut, Math.min(kk, 1)) + Math.min(kk, 0) * .5 - open * .15 - ant * (i ? .1 : .22) + (.02 + .07 * live) * Math.sin(now * (2.6 + n * .35) + n * 1.7 + i * .9);
      b.quaternion.copy(F.q0[i]).multiply(HQ.setFromAxisAngle(F.ax[i], a));
      if (!i && !th) b.quaternion.multiply(HQ.setFromAxisAngle(F.sp, -F.xn * (.2 * (1 - kk) * (1 + ant * 1.3) + .03 * live * Math.sin(now * 1.9 + n * 2.3)))); }); });
}
function splashDown(p, r, dmg, e, from) { // where something heavy and wet hits the ground: a ring of water thrown out, a hollow, spray
  const y = groundH(p.x, p.z), q = v3(p.x, y, p.z); BLAST.water(q, r * 1.25); pulse(q, r * 2.4, .8); pillar(q, r * .5, r * 2.2, 'water', .8); vapour(q.clone().setY(y + 1), 6, r * .9, .35, { v: v3(0, 3, 0) }); crater(p.x, p.z, r * .75, .5); mark('water', p.x, p.z, r * 1.3);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + rand(.3), d = v3(Math.cos(a), 0, Math.sin(a)); spr('splash', q.clone().addScaledVector(d, r * rand(.3, .7)), { v: d.clone().multiplyScalar(r * rand(1.2, 2.2)).setY(r * rand(.7, 1.6)), size: r * rand(.5, .85), life: rand(.6, .9), grav: 9, rot: -d.x * .35 }); ELEM.water(q.clone().addScaledVector(d, r * .5).setY(y + .3), 5, r * 1.6, { size: .26, v: d.multiplyScalar(r * 2).setY(r * 1.6) }); }
  smoke(q, 4, DUST, r * .5, 3); boom(.7); shake(.7); sfx('splash', 1, q, .05); sfx('water', .9, q, .05); flash(q.setY(y + 1), '#8fd8ff', 60, .4);
  if (e && !e.dead) hurt(e, dmg, 'water', { st: ['wet', 8, 'stun', 1.4] }); for (const f of near(p, r * 1.2)) if (f !== e) hurt(f, dmg * .35, 'water', { push: 11, lift: 5, st: ['wet', 6], from: from || p }); strike(q, r * .8, 'water', 40, { push: 8, clean: 1 });
}
function flickHand(c, e, dir) { // the hand comes up beside him with one finger bent back under the thumb, and lets it go
  const H = once('hand', waterHand), g = H.g, S = clamp(e.K.h * e.size * .8, 1.5, 2.3), s = S * 1.3, G = foot(e), wp = v3(), tip = H.fing[1].b[2]; let done = 0, shot = 0, L = -3.2 * S;
  elems.find(x => x.hand)?.quit(); scene.add(g); const me = H.own = {}; H.hand.scale.setScalar(s); H.hand.position.z = H.col.position.z = -.95 * S; H.hand.rotation.set(0, 0, 0); H.col.rotation.y = 0; H.tilt.rotation.set(0, 0, 0); H.arm.uniforms.a.value = H.mat.uniforms.a.value = 1;
  const place = () => { G.set(e.x, groundH(e.x, e.z), e.z); g.position.copy(G); g.rotation.y = Math.atan2(dir.x, dir.z); }; place();
  const pool = decal(waterMat('pool'), G.clone().addScaledVector(dir, -.95 * S), 2.6 * S, '#fff', '#fff'); pool.renderOrder = 7; fx(pool, 2.6, k => U(pool, k, smooth(0, .08, k) * smooth(1, .7, k)));
  BLAST.water(G.clone().addScaledVector(dir, -.95 * S), 2 * S); pulse(G, 5 * S, .6); rumble(.8, .4); sfx('water', .9, G, .02); sfx('splash', .7, G, .02); shake(.3);
  elemPlay({ hand: 1, quit() { done = 1; }, step(dt, t) {
    if (done) return false; const up = smooth(0, .42, t), cock = smooth(.1, .5, t), go = clamp((t - .86) / .07, 0, 1), rel = shot ? 1 - Math.exp(-(t - .86) * 7) : 0, sink = smooth(1.25, 1.9, t), tense = t > .5 && !shot ? .035 * Math.sin(t * 60) : 0;
    L = lerp(-3.2 * S, -.95 * s, up) - sink * 3 * S + (shot ? .1 * S * Math.exp(-(t - .86) * 9) : 0); H.col.scale.set(S * 1.25, clamp(L + 3 * S, .01, 1.5 * S), S * 1.1); H.hand.position.y = L; H.tilt.rotation.x = .42 * up - .1 * go * (1 - rel) + .06 * rel; H.hand.rotation.y = .5 * (1 - up);
    const mid2 = shot ? lerp(-.55, 0, rel) : cock * 1.15 + tense, th = shot ? lerp(.2, .1, rel) : cock * 1.25 + tense; curlHand(H, 0, 0, [.12 + .1 * rel, mid2, .2 * cock * (1 - rel) + .1, .3 * cock * (1 - rel) + .1, th]); H.mat.uniforms.a.value = H.arm.uniforms.a.value = 1 - smooth(1.5, 1.9, t);
    if (!shot && !e.dead && !e.grip) { e.st.stun = Math.max(e.st.stun || 0, .3); e.kx = e.kz = 0; place(); }
    if (!shot && t >= .86) { shot = 1; tip.updateWorldMatrix(true, false); wp.setFromMatrixPosition(tip.matrixWorld); const far = LAND.on ? rand(20, 28) : 26, to = inArena(v3(G.x + dir.x * far, 0, G.z + dir.z * far)); to.y = groundH(to.x, to.z);
      BLAST.water(wp, 1.6 * S); ELEM.water(wp, 26, 9, { size: .3, v: dir.clone().multiplyScalar(14).setY(5) }); flash(wp, '#bfeaff', 50, .3); sfx('tap', 1, G, .02); sfx('air', .9, G, .02); sfx('splash', .8, G, .02); shake(.5); boom(.4); camera.userData.kick = 3;
      for (const f of near(G, 2.2 * S)) if (f !== e) hurt(f, 30, 'water', { push: 10, lift: 5, st: ['wet', 6], from: G.clone().addScaledVector(dir, -2) });
      if (!e.dead && !e.grip) { if (e.K.boss) hurt(e, 110, 'water', { push: 14, st: ['wet', 8], from: G.clone().addScaledVector(dir, -2) }); else { float('Flicked!', mid(e).add(v3(0, 1, 0)), '#bfeaff', 20); seize(e, 1.4); hurt(e, 35, 'water', { dot: 1, st: ['wet', 8] }); if (!e.dead) hurlFoe(e, to, 3.5 + Math.hypot(to.x - G.x, to.z - G.z) * .12, .95, (f, q) => splashDown(q, 2.6, 95, f, G)); } } }
    if (Math.random() < dt * 18 && t < 1.4) { tip.updateWorldMatrix(true, false); wp.setFromMatrixPosition(tip.matrixWorld); ELEM.water(wp, 2, 1.2, { size: .1, v: v3(0, -1, 0) }); }
    return t < 1.9;
  }, end() { if (H.own === me) g.parent?.remove(g); } });
}
function tideHand(c) {
  if (!WH) return;
  const handOk = f => f && !f.dead && !f.grip && !f.K.boss && !(f.K.duel && (f.handT || 0) > time.value), look = fwd(), eye = camera.position, off = v3(); let e = null, miss = 1e9; // who you are looking at: the one nearest the line of your eye
  for (const o of foes) { if (o.dead) continue; const v = mid(o).sub(eye), al = v.dot(look); if (al < .5) continue; v.addScaledVector(look, -al); const d = v.length() - o.K.r * o.size - al * .035; if (d < miss) { miss = d; e = o; off.copy(v).setY(0); } }
  if (e && miss > 9) e = null; if (e && (miss > 1.5 || !handOk(e))) return flickHand(c, e, miss > 1.5 && off.lengthSq() > .01 ? off.normalize() : sideOf(c.flat)); // looking right at him: it takes him. Beside him: it comes up there and flicks him away
  const G = e ? foot(e) : c.pt.clone(), held = handOk(e) ? e : null, slam = true, way = Math.random() < .5 ? 1 : -1, S = clamp((e ? e.K.h * e.size : 2) * .85, 1.6, 2.6), top = 3.2 + S * .6, hold = v3(), wp = v3();
  const dir = slam ? sideOf(c.flat).multiplyScalar(way).addScaledVector(c.flat, .25).normalize() : c.flat.clone().multiplyScalar(.75).addScaledVector(sideOf(c.flat), way * .7).normalize(), H = once('hand', waterHand), g = H.g; G.y = groundH(G.x, G.z);
  elems.find(s => s.hand)?.quit(); scene.add(g); const me = H.own = {}; g.position.copy(G); g.rotation.y = Math.atan2(dir.x, dir.z); H.hand.scale.setScalar(S * 1.3); H.col.scale.set(S * 1.25, .01, S * 1.1); H.hand.position.z = H.col.position.z = -.75 * S; let turn = Math.atan2(player.pos.x - G.x, player.pos.z - G.z) - g.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)) * .92; H.col.rotation.y = turn; H.tilt.rotation.x = 0; H.arm.uniforms.a.value = 1; H.mat.uniforms.a.value = 1;
  const pool = decal(waterMat('pool'), G, 3.4 * S, '#fff', '#fff'); pool.renderOrder = 7; fx(pool, 4.6, k => U(pool, k, smooth(0, .08, k) * smooth(1, .7, k)));
  BLAST.water(G, 3 * S); pillar(G, 1.5 * S, 7, 'water', .7); pulse(G, 7 * S, .7); crater(G.x, G.z, 2.2 * S, .35); mark('water', G.x, G.z, 4 * S); rumble(1.2, .5); sfx('water', 1, G, .02); sfx('splash', .9, G, .02); shake(.45); chunks(G.clone().setY(G.y + .2), 7, .4, 'stone', ['#6b5a4a', '#5a4a3c'], null, 9);
  for (const f of near(G, 3.4 * S)) if (f !== held) hurt(f, 28, 'water', { push: 9, lift: 7, st: ['wet', 7], from: G });
  const p0 = v3(); let tk = 0, L = -3.2 * S, took = 0, sq = 0, done = 0, fell = 0, hitT = 0;
  const palm = () => { H.hand.updateWorldMatrix(true, false); return hold.set(0, 1.25, .6).applyMatrix4(H.hand.matrixWorld); };
  const burstAll = () => { for (let i = 0; i < 7; i++) { wp.set(0, L * i / 6, 0).applyMatrix4(H.tilt.matrixWorld); spr('splash', wp, { v: v3(rand(-2, 2), rand(1, 4), rand(-2, 2)), size: S * rand(1, 1.6), life: rand(.6, .95), grav: 8, rot: rand(-.4, .4) }); ELEM.water(wp, 9, 5, { size: .3 }); } vapour(palm(), 5, 2 * S, .3); };
  elemPlay({ hand: 1, quit() { done = 1; }, step(dt, t) {
    if (done) return false; const up = smooth(0, .4, t), lift = smooth(.3, 1.08, t), reach = smooth(.75, 1.02, t) * (1 - smooth(1.02, 1.12, t));
    L = lerp(-3.2 * S, .12, up) + (top - .12) * lift + (t > 1.2 ? Math.sin((t - 1.2) * 5) * .12 : 0); let th = 0, shut = smooth(1.05, 1.32, t) - .7 * reach + .06 * smooth(1.32, 1.4, t) * Math.sin((t - 1.32) * 18) * (t < 1.7), open = 0;
    if (slam) { const pull = Math.pow(clamp((t - 1.8) / .34, 0, 1), 2.2); L = L + .22 * S * smooth(1.55, 1.8, t) * (1 - pull) - (L + 3.6 * S) * pull; } // a breath, then it drags what it holds straight down into the water
    else { th = -.72 * smooth(1.7, 2, t) + 1.35 * Math.pow(clamp((t - 2) / .17, 0, 1), 1.6); open = smooth(2.1, 2.17, t); shut -= open; if (t > 2.3) { const f = smooth(2.3, 3, t); L *= 1 - f * 1.1; H.mat.uniforms.a.value = H.arm.uniforms.a.value = 1 - smooth(2.5, 3, t); th *= 1 - f * .6; } }
    H.tilt.rotation.x = th; H.col.scale.set(S * 1.25, clamp(L + 3 * S, .01, 1.5 * S), S * 1.1); H.hand.position.y = Math.max(-3.7 * S, L); H.hand.rotation.x = (slam ? 0 : -.25 * smooth(1.7, 2, t) * (1 - open)) + .03 * Math.sin(t * 2.4); H.hand.rotation.z = .03 * Math.sin(t * 1.7 + 1); H.tilt.rotation.z = (.16 - .1 * smooth(.4, 1.1, t)) * way * (1 - smooth(1.7, 2, t)); H.hand.rotation.y = turn * (1 - .55 * smooth(1.02, 1.35, t)) * (1 - smooth(1.75, 2, t)) + .35 * (1 - smooth(.2, 1.1, t)); curlHand(H, shut, open);
    if (!took && held) { // until it has him the hand comes up under wherever he stands, and he is taken only when the palm reaches his feet: he is lifted, never moved to it
      if (!handOk(held)) took = 2; else { held.st.stun = Math.max(held.st.stun || 0, .3); held.kx = held.kz = 0; G.x = held.x; G.z = held.z; G.y = groundH(G.x, G.z); g.position.copy(G); if (pool.position) { pool.position.x = G.x; pool.position.z = G.z; } palm();
        if (hold.y - .1 * S >= baseH(held) + held.y) { took = 1; tk = t; p0.set(held.x, baseH(held) + held.y, held.z); seize(held, 3); held.handT = time.value + 6; sfx('gulp', .8, G, .02); float('Caught!', mid(held).add(v3(0, 1, 0)), '#bfeaff', 20); } } }
    if (took === 1 && held.dead) took = 2; if (took === 1) { palm(); hold.setY(hold.y - .1 * S); const k = smooth(tk, tk + .2, t); carry(held, k < 1 ? wp.copy(p0).lerp(hold, k) : hold, th * .8); if (t > 1.15 && t < 1.7 && (sq -= dt) < 0) { sq = .2; hurt(held, 9, 'water', { dot: 1, st: ['wet', 8] }); ELEM.water(mid(held), 6, 3, { size: .2 }); } }
    if (Math.random() < dt * 22 && t < 2.3) { palm(); ELEM.water(wp.copy(hold).add(EV[0].set(rand(-1, 1) * S, rand(-.6, .2), rand(-1, 1) * S)), 2, 1.2, { size: .1, v: v3(0, -1, 0) }); if (Math.random() < .3) vapour(wp, 1, .9, .16); }
    if (hitT) { H.mat.uniforms.a.value = H.arm.uniforms.a.value = 1 - smooth(hitT + .1, hitT + .5, t); return t < hitT + .5; } // it lies where it fell for a breath, and runs away as water
    if (slam && t > 1.8 && palm().y <= G.y + .9 * S) { // the fist goes under
      palm(); const hit = inArena(hold.clone()); if (took === 1) { letLoose(held); held.x = hit.x; held.z = hit.z; held.y = 0; } splashDown(hit, 3.6 * S, 150, took === 1 ? held : null, G); if (took === 1 && !held.dead) { held.y = .01; held.vy = 7.8; held.kx += dir.x * 4; held.kz += dir.z * 4; held.bounce = 1; } /* driven into the ground hard enough to come back up off it */ if (!took) for (const f of near(hit, 3.4 * S)) hurt(f, 120, 'water', { st: ['wet', 8, 'stun', 1.2], dot: 1 }); burstAll(); took = 2; hitT = t; }
    if (!slam && took === 1 && t >= 2.15) { took = 2; const far = LAND.on ? rand(22, 30) : 60, to = inArena(v3(G.x + dir.x * far, 0, G.z + dir.z * far)); sfx('air', .9, G, .02); float('Away!', mid(held).add(v3(0, 1, 0)), '#bfeaff', 20); hurlFoe(held, to, 5 + Math.hypot(to.x - G.x, to.z - G.z) * .16, 1.25, (f, q) => splashDown(q, 3.2, 150, f, G)); }
    if (!slam && t > 2.45 && !fell) { fell = 1; burstAll(); BLAST.water(G, 2.6 * S); }
    return t < 3;
  }, end() { if (H.own === me) g.parent?.remove(g); } });
}

// ================= FIRE: a phoenix comes down out of the sky, circles its prey, and dives
// One mesh: a body, and every feather a leaf of flame. The wings beat and the tail streams in the vertex shader.
function phoenixGeo() {
  const pos = [], K = [], SPAN = 4.4, put = (g, part, heat) => { const q = g.toNonIndexed().attributes.position; for (let i = 0; i < q.count; i++) { pos.push(q.getX(i), q.getY(i), q.getZ(i)); K.push(part, 0, heat); } };
  const feather = (r, d, len, w, part, seed, lift = 0) => { const px = d.z, pz = -d.x, m = [r.x + d.x * len * .42, r.y + lift, r.z + d.z * len * .42], tip = [r.x + d.x * len, r.y + lift * .4, r.z + d.z * len], a = [m[0] + px * w, m[1], m[2] + pz * w], b = [m[0] - px * w, m[1], m[2] - pz * w], o = [r.x, r.y, r.z];
    for (const [v, u] of [[o, 0], [a, .42], [b, .42], [a, .42], [tip, 1], [b, .42]]) { pos.push(...v); K.push(part, part === 1 ? Math.abs(v[0]) / SPAN : u, seed); } };
  put(new THREE.SphereGeometry(1, 14, 10).scale(.5, .46, 1.5), 0, 1); put(new THREE.SphereGeometry(1, 10, 8).scale(.3, .3, .62).rotateX(-.45).translate(0, .28, 1.55), 0, 1.1); put(new THREE.SphereGeometry(.3, 10, 8).translate(0, .52, 2.02), 0, 1.25); put(new THREE.ConeGeometry(.13, .62, 6).rotateX(Math.PI / 2).translate(0, .47, 2.5), 0, .8);
  for (let i = 0; i < 3; i++) feather(v3(0, .7, 1.95), v3((i - 1) * .22, 0, -1).normalize(), 1.1 - Math.abs(i - 1) * .25, .1, 0, i, .35);
  for (const sx of [1, -1]) { const sh = v3(.3 * sx, .12, .55), wr = v3(2.05 * sx, .12, .9), tp = v3(4.4 * sx, .12, .05), on = (a, b, u) => a.clone().lerp(b, u);
    for (let i = 0; i < 9; i++) { const u = i / 8, r = on(sh, wr, u); feather(r, v3((.06 + .1 * u) * sx, 0, -1).normalize(), 2.1 + .5 * u, .34, 1, i); feather(r.clone().setY(.2), v3(.1 * sx, 0, -1).normalize(), 1.1, .3, 1, i + 20, .05); }
    for (let i = 0; i < 10; i++) { const u = i / 9, r = on(wr, tp, u), an = lerp(.16, 1.12, u * u); feather(r, v3(Math.sin(an) * sx, 0, -Math.cos(an)), lerp(2.7, 3.3, Math.sin(u * 2.4)) * (1 - .25 * u * u), .27, 1, i + 9); feather(r.clone().setY(.2), v3(Math.sin(an) * sx, 0, -Math.cos(an)), 1.3, .24, 1, i + 30, .05); }
    for (let i = 0; i < 8; i++) { const u = i / 7, r = i < 4 ? on(sh, wr, i / 3.5) : on(wr, tp, (i - 3.5) / 3.5); feather(r.clone().add(v3(0, .06, -.1)), v3((i < 4 ? .9 : .75) * sx, 0, i < 4 ? .2 : -.5).normalize(), 1.05, .2, 1, i + 50); } } // the leading edge
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .12; feather(v3(a * .5, 0, -1.1), v3(Math.sin(a), 0, -Math.cos(a)), 5.4 - Math.abs(i - 4) * .75, .3 - Math.abs(i - 4) * .02, 2, i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g;
}
let birdGeo = null;
const makePhoenix = (c1 = [3.3, .5, .04], c2 = [3, 1.7, .3], c3 = [.8, 1, 1]) => onFx(new THREE.Mesh(birdGeo ||= phoenixGeo(), glowMat(`varying vec3 vK;uniform vec3 c1,c2,c3;vec3 heat(float h){return c1*pow(h,1.3)+c2*pow(h,4.)+c3*pow(h,10.);}
  void main(){float n=fbm(vP.xz*1.5+vec2(vP.y*2.+vK.z*3.,uTime*3.2)),n2=vn(vP.xz*7.+vec2(vK.z*5.,uTime*6.));float h=vK.x<.5?1.08:vK.x<1.5?1.-.5*vK.y:1.-.62*vK.y;h=clamp(h*(.66+.62*n)+.22*(n2-.5),0.,1.25);
    float A=a*clamp(.55+h*1.2,0.,1.)*(vK.x>.5?smoothstep(-.05,.3,n+.5-vK.y*.42):1.);if(A<.01)discard;gl_FragColor=vec4(heat(h)*A,A*.88);}`, { flap: { value: 0 }, amp: { value: 1 }, c1: { value: new THREE.Vector3(...c1) }, c2: { value: new THREE.Vector3(...c2) }, c3: { value: new THREE.Vector3(...c3) } }, { vert: `attribute vec3 aK;varying vec3 vK,vP;uniform float uTime,flap,amp;
  void main(){vK=aK;vec3 p=position;vP=position;if(aK.x>.5&&aK.x<1.5){float s=aK.y,an=(amp*.78*sin(flap-s*1.5)+.16)*(.45+.75*s),x=abs(p.x),c=cos(an),n=sin(an);p.x=sign(p.x)*(x*c-p.y*n);p.y=x*n+p.y*c;p.y+=.1*sin(uTime*13.+aK.z*2.)*s;}
    if(aK.x>1.5){float u=aK.y;p.y+=u*u*.8*sin(uTime*7.-u*4.+aK.z*.7);p.x+=u*.4*sin(uTime*5.-u*3.+aK.z*1.9);}gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}` })), 12), phoenix = () => once('bird', makePhoenix);
function nova(p) { // the bird goes off like a bomb
  const r = 9, top = v3(p.x, groundH(p.x, p.z) + 1, p.z), q = top.clone().setY(top.y - 1); game.wash('#fff4d2'); later(() => game.wash('#ffb060'), 90); flash(top, '#ffc070', 90, 1); boom(1); later(() => boom(.9), 200); rumble(2.4, .8); shake(1); sfx('fire', 1.4, null, .02);
  for (const e of near(q, r * 1.5)) hurt(e, 215 * (1 - .55 * Math.hypot(e.x - q.x, e.z - q.z) / (r * 1.5)), 'fire', { push: 26, lift: 13, st: ['burn', 6], from: q });
  strike(q.clone(), r, 'fire', 90, { push: 18, lift: 12 }); crater(q.x, q.z, r * .7, .85); mark('fire', q.x, q.z, r * .95); embers.at(-1).t = 20; BLAST.fire(q, r * .8); shock(top, r * 2.6, 'light', 1); pulse(q, r * 2.9, 1);
  spr('burst', top.clone().setY(top.y + 2), { size: r * 1.25, grow: 1.5, life: 1.3, v: v3(0, 2.4, 0), rot: rand(TAU), f0: 0, f1: 30 }); spr('burst', top.clone().setY(top.y + 1), { size: r * .8, grow: 2.2, life: .7, rot: rand(TAU), heat: 1.6 });
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, d = v3(Math.cos(a), .22, Math.sin(a)); spr('burst', top.clone().addScaledVector(d, r * .3), { v: d.clone().multiplyScalar(r * rand(1.5, 2.4)), size: rand(2.4, 4.2), grow: 1.8, life: rand(.7, 1.3), rot: rand(TAU), drag: 2.2 }); if (i % 2) smoke(top.clone().addScaledVector(d, r * .8), 1, '#5a4a40', 5, 4); }
  sparks(top, 60, 22, { v: v3(0, 9, 0), grav: 7 }); chunks(top, 12, 1, 'stone', ['#4a3a34', '#6b5a4c', '#3a302c'], null, 17);
  for (let i = 0; i < 7; i++) later(() => { if (!calmOver()) { smoke(v3(q.x, q.y + 2 + i * 2.2, q.z), 3, i < 3 ? '#7a4a30' : '#4a403c', 5, 2.4); if (i < 4) spr('burst', v3(q.x, q.y + 2 + i * 2.4, q.z), { size: 4.5 - i * .6, grow: 1.6, life: 1, v: v3(0, 4, 0), rot: rand(TAU), f0: 8 }); } }, i * 130);
  for (let i = 0; i < 12; i++) { const a = rand(TAU), d = Math.sqrt(Math.random()) * r * .85, f = v3(q.x + Math.cos(a) * d, 0, q.z + Math.sin(a) * d); f.y = groundH(f.x, f.z) - .08; spr('flame', f, { size: rand(.5, 1.2), life: rand(2.5, 5.5) }); }
}
function phoenixFall(c) {
  const e = pickFoe(c, HALL.on ? 13 : 9), C = e ? foot(e) : skyAim(c, 16), m = phoenix(), u = m.material.uniforms, th0 = Math.atan2(c.flat.x, c.flat.z) + 2.4, p = v3(), q = v3(), tail = v3(), turn = Math.random() < .5 ? 1 : -1, T = 3.25; let fl = 0, cry = 0, done = 0;
  elems.find(s => s.bird)?.quit(); scene.add(m); const me = elemKit.birdOwn = {}; u.a.value = 1; sfx('fire', 1.2, null, .02); gale(3, .5); rune(C, 7, 'fire', 3.2);
  const course = (t, o) => { const k = smooth(0, 1.05, t), ring = clamp((t - 1) / 1.6, 0, 1), up = smooth(2.6, 3, t), dive = Math.pow(clamp((t - 3) / .25, 0, 1), 1.7), an = th0 + turn * (2.5 * k + Math.max(0, t - 1) * 4.5), r = (lerp(38, 7.2, k) - 1.7 * ring) * (1 - .75 * up) * (1 - dive), h = (lerp(60, 5.2, Math.pow(k, .75)) + .8 * Math.sin(t * 5) * ring + 9.5 * up) * (1 - dive) + 1.2 * (1 - dive); return o.set(C.x + Math.sin(an) * r, C.y + h, C.z + Math.cos(an) * r); };
  elemPlay({ bird: 1, quit() { done = 1; }, step(dt, t) {
    if (done) return false; if (e && !e.dead && t < 2.9) C.copy(foot(e)); course(t, p); course(t + .04, q); m.position.copy(p); m.lookAt(q); m.rotateZ(-turn * (.75 * smooth(.6, 1.2, t) * (1 - smooth(2.6, 2.9, t)))); m.scale.setScalar(1.25 * smooth(0, .25, t));
    fl += dt * (t > 2.95 ? 3 : t < .9 ? 6 : 10.5); u.flap.value = fl; u.amp.value = t > 2.95 ? .25 : 1; tail.set(0, 0, -6.5).applyQuaternion(m.quaternion).add(p); q.sub(p).normalize();
    for (let i = chance(dt * 26); i > 0; i--) spr('burst', at(tail, .5), { v: q.clone().multiplyScalar(-9).add(rndDir(1)), size: rand(.5, .95), grow: 1.5, life: rand(.3, .55), rot: rand(TAU), f0: rand(4, 9), f1: 30, drag: 1.2 });
    for (let i = chance(dt * 70); i > 0; i--) { EV[0].set(rand(-4.6, 4.6), rand(-.2, .5), rand(-1.5, .6)).applyQuaternion(m.quaternion).add(p); P(EV[0], EV[1].copy(q).multiplyScalar(-5).add(EV[2].set(rand(-1, 1), rand(-2, 1), rand(-1, 1))), { type: 7, col: pick(['#ff7a1a', '#ffb04a', '#ffe08a']), b: 5, size: rand(.06, .13), end: .3, life: rand(.5, 1.2), grav: 3, drag: 1 }); }
    if ((cry -= dt) < 0) { cry = .09; flash(p, '#ff8a3a', t > 1 ? 80 : 40, .25); } if (t > 2.6 && cry !== 9 && t < 2.7) { sfx('roar', .7, p, .5, { rate: 1.7 }); }
    return t < T;
  }, end(quit) { if (elemKit.birdOwn === me) m.parent?.remove(m); if (!done && !quit && !calmOver()) nova(C); } });
}

// ================= EARTH: stones tear out of the ground, hang with every foe caught among them, and then all of it is thrown
const quarry3 = () => once('rocks', () => { const m = new THREE.InstancedMesh(solidGeo.stone, solidMat, 44); m.castShadow = true; m.frustumCulled = false; m.count = 0; return m; });
function stoneWrath(c) {
  const p = c.feet.clone(), R = 13, m = quarry3(), N = 40, rocks = [], caught = [], O = new THREE.Object3D(); elems.find(s => s.rocks)?.quit(); scene.add(m); const me = elemKit.rockOwn = {}; let done = 0, fired = 0, k = 0;
  rune(p, R, 'earth', 2.4); shock(p.clone().setY(p.y + .3), R * 1.3, 'earth', .9); boom(.9); rumble(2.2, 1); sfx('earth', 1.2, null, .02); shake(.6); quake.step = null; quake.t = quake.max = 1.7; markU.uQuake.value.set(p.x, p.z, 0, 0);
  for (let i = 0; i < N; i++) { const a = i * 2.39996 + rand(.5), d = 4 + Math.sqrt((i + .5) / N) * (R - 4), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, s = i % 5 ? rand(.5, .95) : rand(1.1, 1.7); rocks.push({ x, z, y: groundH(x, z), s, h: rand(2.2, 6.5) + s, t0: rand(0, .42), ax: v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), w: rand(.6, 2.4), ph: rand(TAU), out: 0, p: v3(x, 0, z) }); }
  for (const e of near(p, R)) if (gripOk(e)) { seize(e, 2.6); caught.push({ e, x: e.x, z: e.z, y: baseH(e) + e.y, h: rand(3, 5) + e.K.h * .4, ph: rand(TAU), sx: rand(-1, 1), sz: rand(-1, 1) }); float('Caught!', mid(e).add(v3(0, 1, 0)), '#e8c890', 20); }
  for (const b of bodies) if (!b.fixed && !b.gone && b !== held && Math.hypot(b.p.x - p.x, b.p.z - p.z) < R) wake(b, rand(-1, 1), rand(5, 9), rand(-1, 1));
  const T = 1.75; // when everything is let fly
  elemPlay({ rocks: 1, quit() { done = 1; }, step(dt, t) {
    if (done) return false; let n = 0;
    for (const r of rocks) { const u = t - r.t0; if (u < 0 || r.gone) continue; if (!r.out) { r.out = 1; const q = v3(r.x, r.y + .2, r.z); crater(r.x, r.z, r.s * 1.5, .32); smoke(q, 2, DUST, r.s * 1.6, 2.5); chunks(q, 2, .28, 'stone', STONE, null, 7); puff('earth', q, 6, 5, { v: v3(0, 5, 0) }); if (n % 4 === 0) sfx('stone', .6, q, .05); }
      const e = 1 - Math.pow(1 - clamp(u / .55, 0, 1), 3); r.p.set(r.x, r.y - r.s + (r.h + r.s) * e + Math.sin(t * 2.3 + r.ph) * .18 * e, r.z); if (t > T - .22) r.p.y -= .5 * smooth(T - .22, T, t); // they dip, as if drawn back
      O.position.copy(r.p); O.quaternion.setFromAxisAngle(r.ax, r.ph + t * r.w); O.scale.setScalar(r.s * (.4 + .6 * smooth(0, .25, u))); O.updateMatrix(); m.setMatrixAt(n++, O.matrix); if (Math.random() < dt * 2.2) P(r.p, v3(rand(-.3, .3), -2, rand(-.3, .3)), { type: 4, col: pick(STONE), b: .7, mode: 1, size: rand(.05, .12), end: .8, life: .9, grav: 6 }); }
    m.count = n; m.instanceMatrix.needsUpdate = true;
    for (const h of caught) { if (h.e.dead || h.gone) continue; const e2 = 1 - Math.pow(1 - clamp(t / .6, 0, 1), 3); carry(h.e, EV[0].set(h.x, h.y + h.h * e2 + Math.sin(t * 2 + h.ph) * .2, h.z), Math.sin(t * 1.3 + h.ph) * .5 * e2 * h.sx, Math.cos(t * 1.1 + h.ph) * .5 * e2 * h.sz); }
    if ((k -= dt) < 0 && t < T) { k = .12; shake(.08); }
    if (!fired && t >= T) { fired = 1; if (calmOver()) return false; boom(1); shake(.9); sfx('earth', 1.1, null, .02); gale(1, .6); shock(p.clone().setY(p.y + 3), R * 2, 'earth', .6);
      const free = foes.filter(f => !f.dead && !caught.some(h => h.e === f) && Math.hypot(f.x - p.x, f.z - p.z) < 60); let i = 0;
      for (const r of rocks) { if (!r.out) continue; r.gone = 1; const to = free.length ? free[i++ % free.length] : null, d = to ? mid(to).sub(r.p) : v3(r.x - p.x, 0, r.z - p.z).normalize().multiplyScalar(3).add(v3(rand(-.5, .5), rand(-.5, .1), rand(-.5, .5)));
        shoot({ pos: r.p.clone(), dir: d, speed: to ? rand(38, 50) : rand(26, 36), grav: to ? 0 : 9, home: to ? 7 : 0, to, life: 3, sch: 'earth', dmg: 30 + r.s * 22, r: r.s * .7, bs: 1.43, body: 'stone', aoe: 1.6 + r.s, push: 9, st: ['stun', .7] }); }
      for (const h of caught) { if (h.e.dead) continue; h.gone = 1; const e = h.e, dx = e.x - p.x, dz = e.z - p.z, L = Math.hypot(dx, dz) || 1, far = rand(20, 30), to = inArena(v3(p.x + dx / L * (L + far), 0, p.z + dz / L * (L + far)));
        hurlFoe(e, to, 2.5, .75, (f, q) => { const g = v3(q.x, groundH(q.x, q.z), q.z); hurt(f, 150, 'earth', { st: ['stun', 1.6] }); crater(q.x, q.z, 2.4, .5); shock(g.clone().setY(g.y + .3), 4.5, 'earth', .5); smoke(g, 7, DUST, 2.2, 4); chunks(g.clone().setY(g.y + .3), 6, .4, 'stone', STONE, null, 9); puff('earth', g, 18, 7); boom(.6); shake(.4); strike(g, 2.4, 'earth', 50, { push: 8 }); for (const o of near(g, 3)) if (o !== f) hurt(o, 45, 'earth', { push: 9, lift: 5, from: g }); }); }
    }
    return t < T + .1;
  }, end() { if (elemKit.rockOwn === me) { m.count = 0; m.parent?.remove(m); } for (const h of caught) if (!h.gone) letLoose(h.e); } });
}

// ================= AIR: fly with no broom. The same flight as the broom's (roam.fly), with roam.air set: no broom is shown and the wind carries you.
// In Swarm and Duel there is no open sky, so the wind holds you up over the arena for a dozen seconds and then sets you down.
function skyStride(c) {
  if (roam.air) { player.mana = Math.min(player.maxMana, player.mana + (game.lastCost || 0)); airDown(); return; } // casting it again is how you land, and costs nothing
  roam.air = 1; roam.airT = 12; BLAST.air(c.feet.clone().setY(c.feet.y + .2), 5.5); pillar(c.feet, 1.6, 6, 'air', .9); gale(2.2, .6); for (const e of near(c.feet, 6)) hurt(e, 18, 'air', { push: 15, lift: 7, from: c.feet });
  if (game.roam) { if (roam.fly) broom.visible = false; else mount(true); } else { roam.fly = 1; broomLabel(); $('hud').classList.add('air'); $('broom').classList.add('on'); $('broom').setAttribute('aria-pressed', true); sfx('up', .8); }
  player.vy = Math.max(player.vy || 0, 7); say('The wind carries you', 0, game.roam ? 'Look where you want to go. Cast again to land' : 'Cast again to land');
}
function airDown() { if (game.roam) mount(false); else if (roam.air === 1) { roam.air = 2; sfx('down', .5); } }
function airOff() { roam.air = 0; $('hud').classList.remove('air'); if (!game.roam) { roam.fly = 0; $('broom').classList.remove('on'); $('broom').setAttribute('aria-pressed', false); broomLabel(); } }
function airMove(dt, raw, m) { // over the arena: where you look is where you go, as on the broom
  const p = player, P = p.pos, f = fwd(), go = boostHeld(raw), down = roam.air === 2, a = go ? 1 : -m[1], V = 11 * (p.fx.haste ? 1.4 : 1) * (1 + .9 * roam.boost), k = 1 - Math.exp(-dt * 2.4), sy = Math.sin(yaw), cy = Math.cos(yaw);
  p.vx = lerp(p.vx || 0, (f.x * a + cy * m[0] * .6) * V, k); p.vz = lerp(p.vz || 0, (f.z * a - sy * m[0] * .6) * V, k); p.vy = lerp(p.vy || 0, down ? -4.5 : f.y * a * V + (p.up < 2.8 ? (2.8 - p.up) * 4 : 0), k * 1.3);
  P.x += p.vx * dt; P.z += p.vz * dt; keepOut(P, .45, ARENA); p.up = clamp(p.up + p.vy * dt + Math.sin(time.value * 1.7) * .08 * dt, 0, 20); if (p.up >= 20) p.vy = Math.min(p.vy, 0); P.y = groundH(P.x, P.z) + 1.7 + p.up; if (sea.on) P.y = Math.max(P.y, seaY + .68);
  camera.userData.kick = Math.max(camera.userData.kick || 0, Math.min(10, Math.hypot(p.vx, p.vz) * .42));
  if (down && p.up <= .03) { p.up = 0; p.vy = 0; airOff(); BLAST.air(v3(P.x, P.y - 1.5, P.z), 3.5); }
}
function stepAir(dt, raw) {
  if (game.mode !== 'play') return; if (game.roam && !roam.fly) { airOff(); BLAST.air(v3(player.pos.x, player.pos.y - 1.5, player.pos.z), 3); return; } // landed by the button, a story or a perch
  if (!game.roam && roam.air === 1 && (roam.airT -= dt) < 0) { roam.air = 2; say('The wind sets you down'); sfx('down', .5); }
  const p = player, sp = Math.hypot(p.vx || 0, p.vy || 0, p.vz || 0);
  for (let q = chance(dt * (7 + sp * .35)); q > 0; q--) { const a0 = rand(TAU), r = rand(1.1, 2.3), h = rand(-2.3, -.75), L = rand(.5, .95), w = rand(5, 8.5), up = rand(.2, .9); wisp(s => { const a = a0 - s * w; return v3(player.pos.x + Math.cos(a) * r, player.pos.y + h + s * up, player.pos.z + Math.sin(a) * r); }, { life: L, len: .26, w: rand(.03, .08), a: rand(.4, .75) }); } // the swirl that holds you
  for (let q = chance(dt * 3.5); q > 0; q--) { const a0 = rand(TAU), r = rand(3, 5.5), h = rand(-2.5, 1.5), w = rand(1.6, 2.6), up = rand(1, 2.4); wisp(s => { const a = a0 - s * w; return v3(player.pos.x + Math.cos(a) * r, player.pos.y + h + s * up, player.pos.z + Math.sin(a) * r); }, { life: rand(.8, 1.3), len: .3, w: rand(.04, .09), a: rand(.3, .55) }); }
  if (sp > 5) for (let q = chance(dt * sp * .8); q > 0; q--) { const d = EV[0].set(p.vx, p.vy, p.vz).divideScalar(sp), o = v3(p.pos.x + d.x * rand(8, 16) + rand(-4, 4), p.pos.y + d.y * rand(8, 16) + rand(-3, 2.5), p.pos.z + d.z * rand(8, 16) + rand(-4, 4)); wisp(gustPath(o, d.clone().multiplyScalar(-sp * .5), .25, .4), { life: rand(.4, .7), len: .32, w: rand(.05, .12), a: rand(.3, .6) }); } // the air you fly through
  if (Math.random() < dt * 12) flecks(v3(p.pos.x, p.pos.y - 1.5, p.pos.z), 1, () => v3(rand(-1.5, 1.5), rand(.5, 3), rand(-1.5, 1.5)), { spread: 1, leaf: .2 });
}

// ================= ALTERATION: a door cut in the ground, and another in the sky
const gateFrag = `uniform float cut;void main(){vec2 q=vU-.5;float r=length(q)*2.,an=atan(q.y,q.x),t=uTime,arc=step(fract(an/6.2832+.5),cut),n=fbm(vec2(an*5.,t*3.)),E=.93;
  float line=smoothstep(.06,0.,abs(r-E+.03*(n-.5)))*arc,halo=smoothstep(.2,0.,abs(r-E))*arc*.3,open=smoothstep(E*k,E*k-.05,r)*step(.001,k);vec3 c=vec3(0.);
  if(open>0.){vec3 d=normalize(vL);vec2 par=d.xz/max(abs(d.y),.2),u=q*2.;vec3 st=vec3(0.);
    for(int i=0;i<3;i++){float z=1.+float(i)*1.5;vec2 g=(u+par*z*.3)*(5.+3.*float(i)),id=floor(g);float h=h21(id+float(i)*7.3);vec2 o=fract(g)-.5-(vec2(h21(id+3.),h21(id+9.))-.5)*.6;st+=mix(vec3(.7,.9,1.),vec3(1.,.8,.6),h21(id+1.))*step(.8,h)*smoothstep(.1,0.,length(o))*(1.2+sin(t*3.+h*50.))/z;}
    float a1=fbm(u*1.5+par*.5+vec2(t*.12,-t*.08)),a2=fbm(u*2.6-par*1.1+9.+t*.06),tun=.5+.5*sin(log(length(u+par*.35)+.06)*8.+t*6.);
    c=(mix(vec3(.012,.0,.05),vec3(.0,.06,.14),a1)+vec3(1.1,.12,.7)*pow(a2,4.)*1.6+vec3(.1,.7,.9)*pow(a1,5.)*2.+st*4.+vec3(.3,.1,.55)*tun*.12)*open;c+=vec3(1.6,.5,1.8)*smoothstep(E*k-.1,E*k,r)*open*.8;}
  c+=vec3(1.2,.3,.85)*1.7*halo+vec3(3.4,2.4,3.8)*line;float A=clamp(max(open,line+halo),0.,1.)*a;if(A<.004)discard;gl_FragColor=vec4(c*a,A);}`;
const gateGeo = () => once('gate', () => new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2));
// A gate: flat on the ground (it follows the ground's shape), or hung in the air facing `face`.
function openGate(p, r, face) {
  const mat = glowMat(gateFrag, { cut: { value: 0 } }, { more: { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 } }), m = face ? new THREE.Mesh(gateGeo(), mat) : decal(mat, p, r, '#fff', '#fff'); onFx(m, 8); if (face) { m.position.copy(p); m.scale.setScalar(r); m.quaternion.setFromUnitVectors(UP, face); } scene.add(m);
  const G = { m, mat, p: p.clone(), r, t: 0, shut: 0, k: 0, step(dt) { G.t += dt; const u = mat.uniforms, c0 = u.cut.value; u.cut.value = Math.min(1, G.t / .42); u.k.value = G.k = G.shut ? Math.max(0, G.k - dt * 3.5) : smooth(.42, .7, G.t); if (G.shut) u.a.value = Math.max(0, u.a.value - dt * 2.2);
    if (c0 < 1) for (let n = 0; n < 3; n++) { const an = lerp(c0, u.cut.value, n / 3) * TAU - Math.PI, o = EV[0].set(Math.cos(an) * r * .93, .05, Math.sin(an) * r * .93); if (face) o.applyQuaternion(m.quaternion); else o.y += groundH(p.x + o.x, p.z + o.z) - groundH(p.x, p.z) + .12; o.add(m.position); sparks(o, 2, 3.5, { v: v3(0, 1.5, 0) }); P(o, rndDir(1.2), { type: 3, col: pick(['#ff7ad0', '#9af0ff', '#ffffff']), b: 4, size: rand(.3, .6), life: .45, end: .2 }); }
    else if (Math.random() < dt * 14 && !G.shut) { const an = rand(TAU), o = EV[0].set(Math.cos(an) * r * .93, .05, Math.sin(an) * r * .93); if (face) o.applyQuaternion(m.quaternion); o.add(m.position); P(o, face ? rndDir(1) : v3(0, rand(1, 2.5), 0), { type: 3, col: pick(['#ff7ad0', '#9af0ff']), b: 3, size: rand(.2, .45), life: .7, end: .2 }); }
    return u.a.value > .01; }, gone() { scene.remove(m); mat.dispose(); if (!face) m.geometry.dispose(); } }; return G;
}
function crashDown(e, q) {
  const g = v3(q.x, groundH(q.x, q.z), q.z); hurt(e, 165, 'alter', { st: ['stun', 2] }); crater(q.x, q.z, 2.6, .55); shock(g.clone().setY(g.y + .3), 6, 'alter', .6); smoke(g, 8, DUST, 2.2, 4); chunks(g.clone().setY(g.y + .3), 7, .4, 'stone', STONE, null, 10); puff('alter', g.clone().setY(g.y + .6), 30, 8, { spread: .5 }); boom(.8); shake(.6); flash(g, '#ff7ad0', 70, .4); sfx('fall', .8, g, .05); strike(g, 2.6, 'earth', 45, { push: 8 });
  for (const o of near(g, 3.4)) if (o !== e) hurt(o, 55, 'alter', { push: 10, lift: 6, from: g });
}
function riftFall(c) {
  const e0 = pickFoe(c, 6), G = e0 ? foot(e0) : c.pt.clone(), list = near(G, 2.6).slice(0, 5), R = 2.7 + .25 * list.length, side = Math.random() < .4, way = Math.random() < .5 ? 1 : -1, sd = sideOf(c.flat).multiplyScalar(way); if (e0 && !list.includes(e0)) list.unshift(e0); G.y = groundH(G.x, G.z);
  const X = side ? inArena(v3(G.x + sd.x * 12 + c.flat.x * 2, 0, G.z + sd.z * 12 + c.flat.z * 2)) : inArena(v3(G.x + sd.x * rand(5, 8) + c.flat.x * rand(-1, 4), 0, G.z + sd.z * rand(5, 8) + c.flat.z * rand(-1, 4))); X.y += side ? 5.5 : 16;
  const g1 = openGate(G, R), fall = []; let g2 = null, out = 0; sfx('alter', 1.1, G, .02); rumble(1.4, .4);
  elemPlay({ step(dt, t) {
    const a1 = g1.step(dt), a2 = g2 ? g2.step(dt) : 1;
    if (t > .5 && !fall.length && !out) { for (const e of list) { if (gripOk(e)) { seize(e, 3.2); fall.push({ e, x: e.x, z: e.z, y: baseH(e), v: 0, d: 0 }); } else if (!e.dead) { hurt(e, 110, 'alter', { lift: 9, st: ['slow', 3] }); puff('alter', mid(e), 20, 6); } } out = 1; sfx('fall', .9, G, .02); shake(.3); if (!fall.length) g1.shut = 1; }
    for (const f of fall) { if (f.e.dead || f.done) continue; f.v += 26 * dt; f.d += f.v * dt; f.x = lerp(f.x, G.x, dt * 3); f.z = lerp(f.z, G.z, dt * 3); carry(f.e, EV[1].set(f.x, f.y - f.d, f.z), f.d * .25, f.d * .12); if (f.d > f.e.K.h * f.e.size + 1.2) f.e.m.root.visible = false; }
    if (t > 1.05) g1.shut = 1; if (!g2 && t > .75 && fall.length) { g2 = openGate(X, R * 1.05, side ? sd.clone().multiplyScalar(-1) : v3(0, -1, 0)); sfx('alter', .9, X, .02); }
    if (out === 1 && fall.length && t > 1.5) { out = 2; flash(X, '#ff7ad0', 80, .4); sfx('air', .8, X, .02); fall.forEach((f, i) => { if (f.e.dead) return; f.done = 1; const e = f.e, to = side ? inArena(v3(X.x - sd.x * (17 + i * 2.5), 0, X.z - sd.z * (17 + i * 2.5) + (i - .5) * 1.5)) : inArena(v3(X.x + rand(-1.5, 1.5) + i * 1.2, 0, X.z + rand(-1.5, 1.5))); e.m.root.visible = true; e.x = X.x; e.z = X.z; e.y = X.y - baseH(e); puff('alter', X, 14, 5); later(() => { if (!e.dead && !calmOver()) hurlFoe(e, to, side ? 1.2 : 0, side ? .75 : 1.15, crashDown, side ? 1 : 1.9); else letLoose(e); }, i * 110); }); }
    if (out === 2 && t > 2.5 && g2) g2.shut = 1;
    return t < 1.6 || !!(a1 || (g2 && a2)) && t < 6;
  }, end() { g1.gone(); g2?.gone(); for (const f of fall) if (!f.done) { f.e.m.root.visible = true; letLoose(f.e); } } });
}

// ================= SUMMONING: a legion of ghostly wizards marches on your foes
// They are the wizard's own body in a material of light. Four skeletons are shared between all of them (two walking out of step, one standing,
// one casting), so fourteen ghosts cost four animations.
const specMat = dark => new THREE.ShaderMaterial({ uniforms: { uTime: time, map: { value: actorKit('wizard').map }, uK: { value: 1 }, uSeed: { value: rand(9) }, A: { value: new Col(dark ? '#7a2cff' : '#2aa8ff') }, B: { value: new Col(dark ? '#ff4fb0' : '#dff8ff') } }, transparent: true, depthWrite: !!dark, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines: dark ? { DARK: 1 } : {},
  vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    varying vec3 vN,vV,vW;varying vec2 vU;varying float vY;uniform float uTime,uSeed;void main(){vU=uv;vY=position.y;
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    transformed+=objectNormal*(.007*sin(uTime*5.+position.y*14.+uSeed*9.));vec4 w=modelMatrix*vec4(transformed,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vV=-mv.xyz;vN=normalMatrix*objectNormal;gl_Position=projectionMatrix*mv;}`,
  fragmentShader: 'varying vec3 vN,vV,vW;varying vec2 vU;varying float vY;uniform sampler2D map;uniform float uTime,uK,uSeed;uniform vec3 A,B;' + GLSL_NOISE + `void main(){vec4 tx=texture2D(map,vU);if(tx.a<.45)discard;
    float n=fbm(vW.xy*3.+vec2(vW.z*2.+uSeed*7.,-uTime*.7)),rise=min(uK,1.)*2.3-vY/1.9-n*.5,fade=clamp(2.-uK,0.,1.);if(rise<0.||n*.9+.1>fade*1.4)discard;
    float f=1.-abs(dot(normalize(vN),normalize(vV))),rim=pow(f,2.1),lum=dot(tx.rgb,vec3(.4,.4,.3)),edge=smoothstep(.16,0.,rise);
    #ifdef DARK
    vec3 c=vec3(.006,.0,.016)+mix(A,B,f)*rim*1.5+A*smoothstep(.55,.85,n)*.22+B*edge*3.;gl_FragColor=vec4(c,1.);
    #else
    float fl=.8+.2*sin(uTime*33.+uSeed*40.)*step(.7,vn(vec2(uTime*2.3,uSeed*9.))),band=.85+.15*sin(vW.y*38.-uTime*5.);
    vec3 c=(A*(.07+.42*lum)+mix(A,B,f)*rim*2.1+B*smoothstep(.6,.86,n)*.25)*fl*band+B*edge*2.5;gl_FragColor=vec4(c*fade,(.12+.5*rim)*.5*fade);
    #endif
    }` });
function specRig(clip, t0 = 0, rate = 1) { // a skeleton with no body of its own, standing at the middle of the world
  const K = actorKit('wizard'), g = new THREE.Group(), bones = K.j.bones.map(([, p], i) => { const b = new THREE.Bone(), h = K.j.heads[i], q = p < 0 ? [0, 0, 0] : K.j.heads[p]; b.name = 'b' + i; b.position.set(h[0] - q[0], h[1] - q[1], h[2] - q[2]); return b; });
  K.j.bones.forEach(([, p], i) => p < 0 ? g.add(bones[i]) : bones[p].add(bones[i])); const mix = new THREE.AnimationMixer(g), act = mix.clipAction(K.clips[clip]); act.play(); act.time = t0; act.timeScale = rate; return { g, mix, act, sk: new THREE.Skeleton(bones, K.inv), hand: bones[27], dur: K.clips[clip].duration };
}
function specBody(dark) { const m = new THREE.SkinnedMesh(actorKit('wizard').g, specMat(dark)); m.bindMode = THREE.DetachedBindMode || 'detached'; m.bind(dark ? shadeRig().sk : ghostRigs().idle.sk, new THREE.Matrix4()); onFx(m, dark ? 5 : 13); return m; }
const ghostRigs = () => once('rigs', () => ({ walk: specRig('walk', 0, 1.9), walk2: specRig('walk', .66, 1.9), idle: specRig('idle'), cast: specRig('atk', 0, .62) })), shadeRig = () => once('shade', () => specRig('atk'));
const tipOf = (rig, x, y, z, face, s, o) => { const b = EV[4].setFromMatrixPosition(rig.hand.matrixWorld), cs = Math.cos(face), sn = Math.sin(face); return o.set(x + (b.x * cs + b.z * sn) * s, y + (b.y + .05) * s, z + (-b.x * sn + b.z * cs) * s); };
const ghosts = { n: 0, l: [], t: 0, life: 12, vol: 0 }, GHOSTS = 14;
function ghostsOff() { if (!ghosts.n && !ghosts.on) return; for (const g of ghosts.l) { scene.remove(g.m, g.lamp); g.on = 0; } ghosts.n = ghosts.on = 0; if (elemKit.rigs) for (const k in elemKit.rigs) scene.remove(elemKit.rigs[k].g); }
function ghostLegion(c) {
  const R = ghostRigs(), sd = sideOf(c.flat), halo = once('lampMat', () => fxMat('orb', '#39b8ff', '#e8fbff')); for (const k in R) scene.add(R[k].g);
  while (ghosts.l.length < GHOSTS) ghosts.l.push({ m: specBody(0), lamp: onFx(new THREE.Mesh(fxGeo.orb, halo), 14), tip: v3() });
  ghosts.t = 0; ghosts.on = 1; ghosts.n = GHOSTS; ghosts.vol = 0; ghosts.dmg = game.duel ? 9 : 16; sfx('summon', 1.2, null, .02); rumble(1.6, .4); rune(c.feet.clone().addScaledVector(c.flat, 5), 8.5, 'summon', 2.6); game.wash('#0a3a4a');
  ghosts.l.forEach((g, i) => { const row = i < 7 ? 0 : 1, col = (i % 7) - 3, q = inArena(v3(c.feet.x + c.flat.x * (3.6 + row * 2) + sd.x * (col * 1.75 + row * .85), 0, c.feet.z + c.flat.z * (3.6 + row * 2) + sd.z * (col * 1.75 + row * .85)));
    Object.assign(g, { on: 1, i, x: q.x, z: q.z, face: Math.atan2(c.flat.x, c.flat.z), t0: .12 * Math.abs(col) + row * .3 + rand(.1), st: 'idle', cd: rand(1.4, 3), tgt: null, look: rand(.4), size: rand(.98, 1.1), fired: 0 }); g.m.material.uniforms.uK.value = 0; g.m.material.uniforms.uSeed.value = rand(9); scene.add(g.m, g.lamp); g.lamp.visible = false;
    later(() => { if (g.on && !calmOver()) { const y = groundH(g.x, g.z); pillar(v3(g.x, y, g.z), .7, 3.4, 'summon', .8); puff('summon', v3(g.x, y + .4, g.z), 8, 2); vapour(v3(g.x, y + .3, g.z), 1, 1.1, .22, { col: '#bfeaff' }); } }, g.t0 * 1000); });
}
function stepGhosts(dt) {
  const G = ghosts, R = elemKit.rigs, L = G.l, t = G.t += dt, left = G.life - t, cp0 = R.cast.act.time; for (const k in R) R[k].mix.update(dt); const cp1 = R.cast.act.time, loop = cp1 < cp0, shoot1 = cp0 < R.cast.dur * .45 && cp1 >= R.cast.dur * .45, alive = foes.filter(f => !f.dead && f.born > .3 && !f.grip);
  if (left < -1.1) { ghostsOff(); return; } let lit = 0;
  for (const g of L) { if (!g.on) continue; const u = t - g.t0, U1 = g.m.material.uniforms; U1.uK.value = left < 0 ? 1 + Math.min(1, -left) : clamp(u / .9, 0, 1); if (u < 0) { g.m.visible = false; continue; } g.m.visible = true;
    if ((g.look -= dt) < 0) { g.look = .45; let b = null, bd = 70; for (const f of alive) { let d = Math.hypot(f.x - g.x, f.z - g.z); for (const o of L) if (o.on && o !== g && o.tgt === f) d += 3; if (d < bd) { bd = d; b = f; } } g.tgt = b; }
    const e = g.tgt && !g.tgt.dead ? g.tgt : null; let tx, tz, stop; if (e) { tx = e.x; tz = e.z; stop = 7.5 + (g.i % 3) * 1.6 + e.K.r; } else { const a = g.i / GHOSTS * TAU + t * .1; tx = player.pos.x + Math.sin(a) * 5; tz = player.pos.z + Math.cos(a) * 5; stop = 1; }
    const dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz) || 1; g.cd -= dt;
    if (g.st === 'cast') { if (shoot1 && e && left > 0) { g.fired = 1; const o = tipOf(R.cast, g.x, groundH(g.x, g.z), g.z, g.face, g.size, g.tip).clone(); shoot({ pos: o, dir: mid(e).sub(o), speed: 25, sch: 'summon', dmg: G.dmg, r: .13, home: 4, to: e, life: 2.4 }); puff('summon', o, 4, 1.5, { size: .12 }); if (lit++ < 2) flash(o, '#7ad8ff', 30, .25); sfx('summon', .3, g, .12, { rate: 1.5 }); } if (loop) { g.st = 'idle'; g.cd = rand(.9, 1.8) * (game.duel ? 1.3 : 1); } }
    else if (u > 1 && d > stop && left > 0) { g.st = 'walk'; const sp = 2.7 * (d > stop + 14 ? 1.6 : 1); g.x += dx / d * sp * dt; g.z += dz / d * sp * dt; } else { g.st = 'idle'; if (e && g.cd < 0 && u > 1.2 && loop && left > .6) g.st = 'cast'; }
    for (const o of L) if (o !== g && o.on) { const ax = g.x - o.x, az = g.z - o.z, D = Math.hypot(ax, az) || .01; if (D < 1.3) { g.x += ax / D * (1.3 - D) * .5; g.z += az / D * (1.3 - D) * .5; } } if (!LAND.on) keepOut(g, .4, 39);
    if (d > .6) g.face += angDiff(Math.atan2(dx, dz), g.face) * Math.min(1, dt * 7);
    const rig = g.st === 'walk' ? g.i % 2 ? R.walk : R.walk2 : R[g.st], y = groundH(g.x, g.z) + .06 + .05 * Math.sin(t * 1.7 + g.i); if (g.m.skeleton !== rig.sk) g.m.skeleton = rig.sk; g.m.position.set(g.x, y, g.z); g.m.rotation.y = g.face; g.m.scale.setScalar(g.size);
    tipOf(rig, g.x, y, g.z, g.face, g.size, g.tip); g.lamp.visible = u > .8 && left > -.3; g.lamp.position.copy(g.tip); g.lamp.scale.setScalar((g.st === 'cast' ? .2 : .11) * (1 + .2 * Math.sin(t * 9 + g.i * 2)));
    if (Math.random() < dt * 2.2) P(EV[0].set(g.x + rand(-.3, .3), y + rand(.1, 1.6), g.z + rand(-.3, .3)), EV[1].set(0, rand(.2, .7), 0), { type: 5, col: pick(['#7ad8ff', '#d8ffb8', '#ffffff']), b: 2.2, size: rand(.1, .2), life: rand(.8, 1.5), turb: .5, end: .6 });
    if (left < 0 && Math.random() < dt * 5) vapour(EV[0].set(g.x, y + rand(.3, 1.5), g.z), 1, .8, .16, { col: '#bfeaff', v: v3(0, .8, 0) });
  }
}

// ================= LIGHTNING: a serpent of lightning comes down and goes from foe to foe
function serpentKit() {
  const N = 132, RS = 20, pos = new Float32Array((N + 1) * RS * 3), nrm = new Float32Array((N + 1) * RS * 3), uv = [], idx = [], g = new THREE.BufferGeometry(); for (let i = 0; i <= N; i++) for (let j = 0; j < RS; j++) { uv.push(i / N, j / RS); if (i < N) { const a = i * RS + j, b = i * RS + (j + 1) % RS; idx.push(a, a + RS, b, b, a + RS, b + RS); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const body = onFx(new THREE.Mesh(g, glowMat(`void main(){float n=vn(vec2(vU.x*80.-uTime*44.,vU.y*5.+uTime*9.)),band=smoothstep(.3,.62,vn(vec2(vU.x*20.-uTime*24.,uTime*3.))),A=a*(1.-smoothstep(.9,1.,vU.x));
    float sc=abs(sin(vU.x*260.))*abs(sin(vU.y*31.416+vU.x*130.)),vein=smoothstep(.08,0.,abs(vn(vec2(vU.x*36.-uTime*30.,vU.y*7.))-.5));
    vec3 c=mix(vec3(.03,.04,.38),vec3(.3,.55,1.9),band*(.4+.6*n))*(.45+.9*sc)+vec3(2.6,2.9,3.6)*smoothstep(.78,.98,n)*band+vec3(1.3,2.,4.2)*vein+vec3(.5,.25,1.4)*pow(sc,3.)*.5;gl_FragColor=vec4(c*A,A*.92);}`, {}, { vert: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}' })), 12);
  const aura = onFx(new THREE.Mesh(g, glowMat(`void main(){float f=abs(dot(normalize(vN),normalize(vV))),fl=.7+.3*vn(vec2(vU.x*30.-uTime*30.,uTime*12.));float A=pow(f,2.6)*.2*a*fl*(1.-smoothstep(.85,1.,vU.x));gl_FragColor=vec4(vec3(.42,.3,1.9)*A,0.);}`, {}, { add: 1, vert: 'varying vec3 vN,vV;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position+normal*1.5,1.);vN=normal;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}' })), 11);
  // the head is grown, not assembled: rounded skull and jaw, swept horns and whiskers, all with smooth normals
  const hp = [], hn = [], add = g => { g.computeVertexNormals(); const q = g.toNonIndexed(), a = q.attributes.position.array, b = q.attributes.normal.array; for (let i = 0; i < a.length; i++) { hp.push(a[i]); hn.push(b[i]); } },
    blob = (f, a = 30, b = 20) => { const g = new THREE.SphereGeometry(1, a, b), P = g.attributes.position, q = v3(); for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); f(q, (q.z + 1) / 2); P.setXYZ(i, q.x, q.y, q.z); } add(g); },
    horn = (pts, r, rs = 10, n = 18) => { const c = new THREE.CatmullRomCurve3(pts.map(p => v3(...p))), g = new THREE.TubeGeometry(c, n, r, rs), P = g.attributes.position, q = v3(), o = v3(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const k = 1 - Math.pow(i / n, 1.4) * .97; for (let j = 0; j <= rs; j++) { const m = i * (rs + 1) + j; q.fromBufferAttribute(P, m).sub(o).multiplyScalar(k).add(o); P.setXYZ(m, q.x, q.y, q.z); } } add(g); };
  blob((q, t) => { const wd = lerp(.6, .2, Math.pow(t, 1.4)) * (1 + .28 * Math.exp(-Math.pow((t - .3) / .16, 2))), ht = lerp(.44, .15, t); q.x *= wd; q.y = (q.y > 0 ? q.y * ht : q.y * ht * .3) + .16 + .1 * Math.exp(-Math.pow((t - .42) / .12, 2)) * Math.max(0, 1 - Math.abs(q.x) * 4); q.z = q.z * 1.15 + .35; });
  blob((q, t) => { q.x *= lerp(.5, .15, Math.pow(t, 1.3)); q.y *= .11; const dz = q.z + 1; q.y += -.06 - Math.sin(.3) * dz; q.z = -.6 + Math.cos(.3) * dz; }, 24, 14);
  blob((q, t) => { q.x *= .05; q.y = q.y * .3 * Math.sin(Math.PI * clamp(t * 1.05, 0, 1)) + .62; q.z = q.z * .75 - .55; }, 14, 12);
  for (const x of [1, -1]) { horn([[.3 * x, .42, -.25], [.5 * x, .85, -.9], [.46 * x, 1.12, -1.7], [.36 * x, 1.2, -2.3]], .13); horn([[.42 * x, .26, -.35], [.72 * x, .42, -.9], [.74 * x, .5, -1.5]], .08); horn([[.2 * x, .12, 1.3], [.7 * x, 0, 1.05], [1.02 * x, .2, 0], [.95 * x, .5, -1.3], [.8 * x, .9, -2.2]], .045, 8, 26); add(new THREE.ConeGeometry(.055, .42, 12).rotateX(Math.PI).translate(.14 * x, -.06, 1.2)); add(new THREE.ConeGeometry(.04, .3, 12).rotateX(Math.PI).translate(.2 * x, -.04, .85)); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('normal', new THREE.Float32BufferAttribute(hn, 3));
  const head = new THREE.Group(), skull = onFx(new THREE.Mesh(hg, glowMat('void main(){float f=abs(dot(normalize(vN),vV));vec3 c=mix(vec3(.05,.08,.7),vec3(.6,1.,2.6),f*f*f);gl_FragColor=vec4(c*a,a);}', {}, { more: { depthWrite: true } })), 12), eyeM = fxMat('orb', '#ffb020', '#fff3c0'), glow = onFx(fxMesh('orb', fxGeo.orb, '#5a6bff', '#dfe9ff'), 11); glow.scale.setScalar(.45); head.add(skull, glow);
  for (const x of [.3, -.3]) { const m = onFx(new THREE.Mesh(fxGeo.orb, eyeM), 13); m.scale.setScalar(.2); m.position.set(x, .32, .42); head.add(m); } head.scale.setScalar(3);
  return { N, RS, pos, nrm, aura, body, head, glow, skull, pts: Array.from({ length: N + 1 }, () => v3()) };
}
function fangStrike(e, g, from, dmg, last) {
  g.y = groundH(g.x, g.z); const m = e && !e.dead ? mid(e) : g.clone().setY(g.y + 1); for (let i = 0; i < 4; i++) lightning(v3(g.x + rand(-9, 9), g.y + 70, g.z + rand(-9, 9)), g.clone(), 'storm', rand(.2, .45), .5); shock(g.clone().setY(g.y + .3), 8, 'storm', .55); pillar(g.clone(), 1.6, 16, 'storm', .6); camera.userData.kick = 3;
  if (last) { for (let i = 0; i < 12; i++) later(() => { if (calmOver()) return; const a = i / 12 * TAU + rand(.3), q = v3(g.x + Math.cos(a) * rand(6, 13), 0, g.z + Math.sin(a) * rand(6, 13)); q.y = groundH(q.x, q.z); lightning(v3(q.x + rand(-4, 4), q.y + 70, q.z + rand(-4, 4)), q, 'storm', rand(.18, .4), .45); sparks(q, 8, 7); mark('storm', q.x, q.z, 2, .8); strike(q.clone(), 2.5, 'storm', 40, { push: 6 }); if (i % 3 === 0) sfx('storm', .8, q, .1); }, 60 + i * 55); shock(g.clone().setY(g.y + .4), 16, 'storm', .8); flare(m, 7, 'storm', .6); game.wash('#dfe9ff'); shake(1); boom(1); camera.userData.kick = 7; } flare(m, 2.6, 'storm', .4); puff('storm', m, 28, 10, { spread: .5 }); sparks(m, 16, 9);
  flash(m, '#dfe9ff', 90, .5); game.wash('#56618f'); boom(.7); shake(.5); sfx('storm', 1, g, .04); mark('storm', g.x, g.z, 3.4); crater(g.x, g.z, 1.9, .3); strike(g.clone(), 2.4, 'storm', 45, { push: 6 });
  if (e && !e.dead) hurt(e, dmg, 'storm', { st: ['stun', 1.5], lift: 6, push: 5, from }); for (const o of near(g, 3.6)) if (o !== e) hurt(o, dmg * .35, 'storm', { st: ['stun', .6], push: 6, from: g });
}
function stormSerpent(c) {
  const K = once('serpent', serpentKit), { N, RS, pos, pts } = K, { nrm } = K, first = pickFoe(c, 10), marks = [], sp = 46, SEG = .46, way = Math.random() < .5 ? 1 : -1, P0 = v3(), v = v3(), aim = v3(), want = v3(), w = v3(), T = v3(), A = v3(), B = v3();
  if (first) { const l = [first]; for (let cur = first; l.length < 7;) { const nx = foes.filter(f => !f.dead && !l.includes(f) && Math.hypot(f.x - cur.x, f.z - cur.z) < 32).sort((a, b) => Math.hypot(a.x - cur.x, a.z - cur.z) - Math.hypot(b.x - cur.x, b.z - cur.z))[0]; if (!nx) break; l.push(nx); cur = nx; } const n = l.length; while (l.length < 3) l.push(l[l.length % n]); l.forEach((e, i) => marks.push({ e, p: foot(e), dmg: i === 0 ? 125 : i < n ? 90 : 60 })); }
  else for (let i = 0; i < 3; i++) marks.push({ p: inArena(c.pt.clone().add(v3(i ? rand(-9, 9) : 0, 0, i ? rand(-9, 9) : 0))), dmg: 110 });
  elems.find(s => s.snake)?.quit(); scene.add(K.body, K.aura, K.head); dusk.to = .62; const me = elemKit.snakeOwn = {}; let at = 0, since = 0, arc = 0, lamp = 0, done = 0, gone = 0;
  const sd = sideOf(c.flat); P0.copy(marks[0].p).addScaledVector(c.flat, 38).addScaledVector(sd, way * 14).setY(marks[0].p.y + 26); lightning(P0.clone().setY(P0.y + 40), P0.clone(), 'storm', .6, .6); flare(P0, 9, 'storm', .6); boom(.8); shake(.6); v.copy(marks[0].p).sub(P0).setLength(sp); for (const q of pts) q.copy(P0); sfx('storm', 1.2, null, .02); rumble(4, .7); game.wash('#3a4470'); gale(3, .4);
  for (let i = 0; i < 2; i++) later(() => { if (!calmOver()) lightning(P0.clone().add(rndDir(9)), P0.clone().add(rndDir(26)).setY(P0.y + rand(-6, 8)), 'storm', .22, .3); }, i * 120);
  elemPlay({ snake: 1, quit() { done = 1; }, step(dt, t) {
    if (done) return false; const M = marks[at]; since += dt;
    if (M) { if (M.e) { if (M.e.dead) { at++; return true; } aim.copy(mid(M.e)); } else aim.copy(M.p).setY(M.p.y + .8); const coil = at === 0 && t < 1.7; if (coil) { const a = t * 4.6 * way, r = 15 - t * 5; aim.x += Math.cos(a) * r; aim.z += Math.sin(a) * r; aim.y += 15 - t * 8; } want.copy(aim).sub(P0); const d = want.length(); want.divideScalar(d || 1); w.set(want.z, 0, -want.x).normalize(); const amp = Math.min(1, d / 9) * (since < .25 ? .3 : 1);
      want.addScaledVector(w, Math.sin(t * 7.5) * amp * 1.3).y += Math.cos(t * 5.3) * amp * .5; v.lerp(want.setLength(sp), Math.min(1, dt * (coil ? 7 : d < 7 ? 16 : 2.6 + since * 9))).setLength(sp);
      if (!coil && (d < 2.4 || since > 4)) { fangStrike(M.e, M.e ? foot(M.e) : M.p.clone(), P0.clone(), M.dmg, at === marks.length - 1); at++; since = 0; v.y = Math.abs(v.y) * .2 + sp * .5; v.addScaledVector(w, way * sp * .7).setLength(sp); } }
    else { gone += dt; v.lerp(want.set(v.x * .4, sp, v.z * .4), Math.min(1, dt * 4)).setLength(sp * 1.25); }
    P0.addScaledVector(v, dt); const gy = groundH(P0.x, P0.z) + .7; if (P0.y < gy) { P0.y = gy; v.y = Math.abs(v.y) * .6; }
    // the body follows the head, each joint a fixed step behind the one before
    pts[0].copy(P0); for (let i = 1; i <= N; i++) { const a = pts[i - 1], b = pts[i]; T.copy(b).sub(a); const L = T.length(); if (L > SEG) b.copy(a).addScaledVector(T, SEG / L); }
    const fade = 1 - smooth(.35, 1, gone); let o = 0; for (let i = 0; i <= N; i++) { T.copy(pts[Math.max(0, i - 1)]).sub(pts[Math.min(N, i + 1)]); if (T.lengthSq() < 1e-6) T.set(0, 1, 0); T.normalize(); A.set(T.z, 0, -T.x); if (A.lengthSq() < 1e-4) A.set(1, 0, 0); A.normalize(); B.crossVectors(T, A);
      const u = i / N, rad = (1.2 * (1 - Math.pow(u, 1.8)) * (.8 + .28 * Math.sin(i * .57 - t * 16)) + .03) * fade * (i < 2 ? .7 : 1), q = pts[i], jx = rand(-.03, .03), jy = rand(-.03, .03); for (let j = 0; j < RS; j++) { const an = j / RS * TAU, cs = Math.cos(an) * rad, sn = Math.sin(an) * rad; const r1 = 1 / (rad || 1) * Math.min(1, rad * 3); nrm[o] = (A.x * cs + B.x * sn) * r1; pos[o++] = q.x + A.x * cs + B.x * sn + jx; nrm[o] = (A.y * cs + B.y * sn) * r1; pos[o++] = q.y + A.y * cs + B.y * sn + jy; nrm[o] = (A.z * cs + B.z * sn) * r1; pos[o++] = q.z + A.z * cs + B.z * sn + jx; } }
    K.body.geometry.attributes.position.needsUpdate = K.body.geometry.attributes.normal.needsUpdate = true; K.aura.material.uniforms.a.value = fade; K.head.position.copy(P0); K.head.lookAt(want.copy(P0).add(v)); K.head.scale.setScalar(3 * fade + .001); K.skull.material.uniforms.a.value = fade; K.glow.scale.setScalar(.45 + .1 * Math.sin(t * 31));
    if ((arc -= dt) < 0) { arc = .075; const i = 2 + Math.random() * (N - 10) | 0, a = pts[i].clone(), gh = groundH(a.x, a.z); if (a.y - gh < 13 && Math.random() < .4) { const b = v3(a.x + rand(-2.5, 2.5), 0, a.z + rand(-2.5, 2.5)); b.y = groundH(b.x, b.z); lightning(a, b, 'storm', .07, .2); sparks(b, 4, 4); if (Math.random() < .3) mark('storm', b.x, b.z, 1.4, .7); sfx('zap', .4, b, .15); } else lightning(a, a.clone().add(rndDir(rand(1.6, 4))), 'storm', .05, .16); puff('storm', pts[Math.random() * N | 0], 2, 2); }
    if ((lamp -= dt) < 0) { lamp = .08; flash(P0, '#9db4ff', 150, .25); const i = 3 + Math.random() * (N - 20) | 0, j = i + 5 + (Math.random() * 9 | 0), a = pts[i].clone().add(rndDir(1.4)), b = pts[j].clone().add(rndDir(1.4)); lightning(a, b, 'storm', rand(.06, .14), .16); if (Math.random() < .5) { const k = Math.random() * N * .6 | 0, q = pts[k].clone(), gy = groundH(q.x, q.z); if (q.y - gy < 22) { const b2 = v3(q.x + rand(-4, 4), gy, q.z + rand(-4, 4)); lightning(q, b2, 'storm', .12, .22); sparks(b2, 5, 5); mark('storm', b2.x, b2.z, 1.6, .7); } } }
    return gone < 1 && t < 12;
  }, end() { if (elemKit.snakeOwn === me) scene.remove(K.body, K.aura, K.head); if (!elems.some(x => x.sun)) dusk.to = 0; } });
}

// ================= ICE: a wave of ice runs out along the ground and freezes what it meets
// Every spike is one instance of the same crystal cluster, in the game's own ice, so the whole glacier is a single draw call.
const GLACIER = 150;
function glacierKit() {
  const mat = new THREE.ShaderMaterial({ uniforms: elemU, transparent: true, fragmentShader: iceMat.fragmentShader, vertexShader: 'attribute float fr;varying float vF;varying vec3 vN,vW,vO;void main(){vF=fr;vO=position;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}' });
  const m = new THREE.InstancedMesh(iceGeo.spikeI, mat, GLACIER); m.layers.set(1); m.renderOrder = 4; m.frustumCulled = false; m.count = 0; return { m, l: Array.from({ length: GLACIER }, () => ({ on: 0, q: new THREE.Quaternion(), p: v3() })), at: 0, run: 0, O: new THREE.Object3D() };
}
function iceSpike(K, x, z, head, lean, s, h, life) {
  const k = K.l[K.at]; K.at = (K.at + 1) % GLACIER; k.on = 1; k.t = 0; k.life = life; k.s = s; k.h = h; k.p.set(x, groundH(x, z) - .12, z); K.O.rotation.set(lean, head, rand(-.12, .12), 'YXZ'); K.O.rotateY(rand(TAU)); k.q.copy(K.O.quaternion);
  if (!K.run) { K.run = 1; scene.add(K.m); elemPlay({ step(dt) { let n = 0; const O = K.O; for (const k of K.l) { if (!k.on) continue; k.t += dt; if (k.t > k.life) { k.on = 0; if (Math.random() < .5) ELEM.ice(k.p.clone().setY(k.p.y + k.h * .3), 5, 4, { size: .16, spread: k.s * .3 }); continue; } const g = 1 - Math.pow(1 - clamp(k.t / .16, 0, 1), 2), d = smooth(k.life, k.life - .4, k.t); O.position.copy(k.p).y -= (1 - d) * k.h * .5; O.quaternion.copy(k.q); O.scale.set(k.s * (.6 + .4 * g), k.h * g * (.3 + .7 * d) + .01, k.s * (.6 + .4 * g)); O.updateMatrix(); K.m.setMatrixAt(n++, O.matrix); } K.m.count = n; K.m.instanceMatrix.needsUpdate = true; return n > 0; }, end() { K.run = 0; K.m.count = 0; scene.remove(K.m); for (const k of K.l) k.on = 0; } }); }
}
function iceTomb(e) { // frozen into a statue inside a crystal, which then bursts
  hurt(e, 60, 'ice', { st: ['freeze', 2.2, 'chill', 9] }); if (e.dead) return; if (!e.st.freeze) { hurt(e, 70, 'ice', { dot: 1 }); ELEM.ice(mid(e), 20, 8, { size: .3 }); return; } // one who will not freeze is cut by the ice instead
  const m = iceMesh('spikeI'), s = Math.max(1.3, e.K.r * 2.7) * e.size, h = e.K.h * e.size * 1.3; m.rotation.y = rand(TAU); let f = null, done = 0;
  const shatter = () => { if (done) return; done = 1; if (calmOver() || !foes.includes(e)) return; const p = mid(e), g = foot(e); delete e.st.freeze; ELEM.ice(p, 46, 11, { size: .36, spread: e.K.h * .3 }); BLAST.ice(g, 3.4);
    for (let i = 0; i < 16; i++) P(at(p, .6), rndDir(rand(5, 13)).setY(rand(2, 9)), { type: 4, col: pick(['#d6eef8', '#a9d4e8', '#f4fcff']), b: 1.1, mode: .7, size: rand(.2, .5), end: .7, life: rand(.7, 1.3), grav: 14, drag: .3 }); sfx('glass', .9, e, .04); sfx('break', .7, e, .04); shake(.3); flash(p, '#bfeaff', 60, .3); if (!e.dead) { float('Shattered!', p.clone().add(v3(0, .8, 0)), '#fff', 20); hurt(e, 125, 'ice', { dot: 1 }); } };
  f = fx(m, 1.5, k => { m.position.set(e.x, baseH(e) + e.y - .1, e.z); m.scale.set(s, h * smooth(0, .1, k) + .01, s); if (f && !done && (e.dead || !e.st.freeze)) { shatter(); f.dead = 1; } }, shatter);
}
function glacierWave(c) {
  const K = once('glacier', glacierKit), f = c.flat.clone(), sd = sideOf(f), o = c.feet.clone().addScaledVector(f, 2.5), head = Math.atan2(f.x, f.z), hit = new Set(), W = 5.6, FAR = LAND.on ? 46 : 40, q = v3(); let d = 0, row = 0;
  game.wash('#cfeeff'); sfx('ice', 1, null, .02); rumble(2.2, .7); gale(2.2, .5); shake(.4); for (const g of struct.burn) if (Math.hypot(g.B.x - o.x, g.B.z - o.z) < 60) g.out = 1;
  elemPlay({ step(dt, t) {
    d += dt * 25; if (!LAND.on && Math.hypot(o.x + f.x * d, o.z + f.z * d) > 40) d = FAR;
    while (row * 1.75 < d && row * 1.75 < FAR) { const u = row * 1.75, cx = o.x + f.x * u, cz = o.z + f.z * u, grow = Math.min(1, .45 + u / 9);
      for (let j = -2; j <= 2; j++) { const l = j * 2.3 + rand(-.6, .6), a = u + rand(-.6, .6) - Math.abs(j) * .5; iceSpike(K, o.x + f.x * a + sd.x * l, o.z + f.z * a + sd.z * l, head, rand(.2, .5), rand(1.9, 2.7) * grow, rand(3.4, 5.6) * (1 - Math.abs(j) * .15) * grow, rand(1.5, 2.3)); }
      if (row % 2) for (const j of [-3.3, 3.3]) iceSpike(K, cx + sd.x * j * 2, cz + sd.z * j * 2, head + j * .12, rand(.5, .8), 1.5 * grow, rand(1.4, 2.4) * grow, rand(1.2, 1.8));
      q.set(cx, groundH(cx, cz) + .5, cz); ELEM.ice(q, 9, 7, { size: .26, v: v3(f.x * 9, 4, f.z * 9), spread: W * .5 }); for (const j of [-1, 0, 1]) vapour(EV[0].set(cx + sd.x * j * 3.5, q.y + .4, cz + sd.z * j * 3.5), 1, 2.2, .34, { v: v3(f.x * 7, 1, f.z * 7), col: '#e2f0f8', life: 1.3 });
      mark('ice', cx, cz, W * .95); if (row % 2 === 0) { strike(q.clone(), 3.6, 'ice', 40, { clean: 1 }); sfx('ice', .8, q, .22); shake(.12); } if (row % 3 === 0) flash(q, '#9fdcff', 50, .3); row++; }
    for (const e of foes) { if (e.dead || hit.has(e) || e.grip) continue; const rx = e.x - o.x, rz = e.z - o.z, al = rx * f.x + rz * f.z, la = rx * sd.x + rz * sd.z; if (al > -1 && al < d + .6 && al > d - 5 && Math.abs(la) < W + e.K.r) { hit.add(e); iceTomb(e); } }
    return d < FAR;
  } });
}

// ================= LIGHT: the sky opens, and a pillar of sunlight sweeps the ground toward where you look
function lanceKit() {
  const g = new THREE.Group(), cyl = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, .5, 0), ray = (c0, c1) => glowMat(`void main(){float f=abs(dot(normalize(vN),vV)),an=atan(vP.x,vP.z),s=vn(vec2(an*4.,vW.y*.07-uTime*.5))*.6+vn(vec2(an*15.,vW.y*.22-uTime*1.1))*.4;
    float A=pow(f,1.7)*(.28+.95*s)*smoothstep(1.,.6,vU.y)*smoothstep(0.,.012,vU.y)*a;gl_FragColor=vec4(mix(${c0},${c1},s*f)*A,0.);}`, {}, { add: 1 });
  const out = onFx(new THREE.Mesh(cyl, ray('vec3(2.4,1.5,.55)', 'vec3(2.6,2.2,1.4)')), 15), core = onFx(new THREE.Mesh(cyl, ray('vec3(3.2,2.6,1.3)', 'vec3(3.6,3.4,2.8)')), 16);
  const disc = onFx(new THREE.Mesh(fxGeo.flat, glowMat(`void main(){vec2 q=vU-.5;float r=length(q)*2.,an=atan(q.y,q.x),n=vn(vec2(an*6.+uTime,r*5.-uTime*3.)),A=(exp(-r*r*3.2)*1.3+smoothstep(.1,0.,abs(r-.72))*.5*n+smoothstep(1.,.3,r)*.25*n)*a;gl_FragColor=vec4(vec3(3.3,2.7,1.5)*A,0.);}`, {}, { add: 1, more: { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 } })), 14);
  const sky = onFx(new THREE.Mesh(fxGeo.flat, glowMat(`void main(){vec2 q=vU-.5;float r=length(q)*2.,an=atan(q.y,q.x),n=fbm(vec2(an*1.9+r*2.,r*3.5-uTime*.35)),n2=fbm(q*9.+uTime*.2),hole=smoothstep(.13,.3,r+.08*n2);
    float A=(smoothstep(1.,.45,r)*(.12+1.1*n*n)*hole+exp(-r*r*26.)*4.+smoothstep(.34,.2,r)*(1.-hole)*.0+smoothstep(.12,0.,abs(r-.24-.06*n2))*.9)*a;gl_FragColor=vec4(mix(vec3(2.6,1.5,.5),vec3(3.2,2.9,2.2),smoothstep(.6,.1,r))*A,0.);}`, {}, { add: 1 })), 14);
  g.add(out, core, disc, sky); return { g, out, core, disc, sky };
}
function gazeAt(far) { const d = fwd(), q = camera.position.clone(); for (let i = 0; i < far / .8; i++) { q.addScaledVector(d, .8); if (q.y < groundH(q.x, q.z)) return inArena(q); } return inArena(v3(player.pos.x + d.x * far * .6, 0, player.pos.z + d.z * far * .6)); }
function heavenLance(c) {
  const K = once('lance', lanceKit), p = inArena(c.feet.clone().addScaledVector(c.flat, 6)), aim = v3(), T = 5.4, seen = new Set(); let k = 0, k2 = 0, lamp = 0; const tg = c.tgt;
  elems.find(s => s.lance)?.quit(); scene.add(K.g); const me = elemKit.lanceOwn = {}; let done = 0; game.wash('#fff0c8'); sfx('light', 1.2, null, .02); rumble(T, .6); [392, 523, 659, 784].forEach((f, i) => later(() => tone(f, f, 1.6, 'triangle', .1, .9), i * 150));
  elemPlay({ lance: 1, quit() { done = 1; }, step(dt, t) {
    if (done) return false; const open = smooth(0, .6, t), w = open * smooth(T, T - .6, t), wide = .12 + .88 * smooth(.25, .8, t);
    if (t > .55) { aim.copy(tg && !tg.dead ? foot(tg) : gazeAt(58)); const dx = aim.x - p.x, dz = aim.z - p.z, L = Math.hypot(dx, dz), st = Math.min(L, 11 * dt); if (L > .05) { p.x += dx / L * st; p.z += dz / L * st; } } p.y = groundH(p.x, p.z);
    const fl = 1 + .07 * Math.sin(t * 23) + .05 * Math.sin(t * 57); K.g.position.copy(p); K.out.scale.set(3.3 * wide * w, 95, 3.3 * wide * w); K.core.scale.set(1.25 * wide * w, 95, 1.25 * wide * w); U(K.out, 0, w * fl); U(K.core, 0, w * fl); K.disc.position.y = .22; K.disc.scale.setScalar(5 * wide * w + .01); U(K.disc, 0, w * fl); K.sky.position.y = 92; K.sky.scale.setScalar(46 * open + .01); U(K.sky, 0, smooth(T, T - .8, t));
    if (w < .5) return t < T;
    for (let i = chance(dt * 70); i > 0; i--) { const a = rand(TAU), r = Math.sqrt(Math.random()) * 3; P(EV[0].set(p.x + Math.cos(a) * r, p.y + rand(0, 16), p.z + Math.sin(a) * r), EV[1].set(0, rand(1.5, 6), 0), { type: 3, col: pick(['#fff1c0', '#ffd873', '#ffffff']), b: 3, size: rand(.2, .5), life: rand(.5, 1), end: .3 }); }
    if ((lamp -= dt) < 0) { lamp = .1; flash(EV[0].set(p.x, p.y + 2, p.z), '#ffe2a0', 90, .24); }
    if ((k -= dt) < 0) { k = .2; for (const e of near(p, 3.5)) { hurt(e, 17, 'light', { st: ['burn', 3, 'blind', 1.2], dot: seen.has(e) ? 1 : 0 }); seen.add(e); puff('fire', mid(e), 3, 2, { size: .3 }); } mark('fire', p.x, p.z, 2.4, .7); embers.at(-1).t = 7; sparks(EV[0].set(p.x, p.y + .3, p.z), 5, 5); if (Math.random() < .6) vapour(EV[0].set(p.x + rand(-2, 2), p.y + .6, p.z + rand(-2, 2)), 1, 1.6, .25, { v: v3(0, 2.5, 0) }); }
    if ((k2 -= dt) < 0) { k2 = .45; strike(p.clone(), 2.8, 'fire', 16, { k: .5 }); sfx('steam', .35, p, .3); shake(.06); }
    return t < T;
  }, end() { if (elemKit.lanceOwn === me) scene.remove(K.g); } });
}

// ================= SHADOW: the sun goes dark, and your own shadow rises beside every foe and strikes
function blackSun(c) {
  const list = foes.filter(f => !f.dead && Math.hypot(f.x - c.feet.x, f.z - c.feet.z) < 75).sort((a, b) => Math.hypot(a.x - c.feet.x, a.z - c.feet.z) - Math.hypot(b.x - c.feet.x, b.z - c.feet.z)).slice(0, 12), rig = shadeRig(), pool = once('shades', () => []), T = 3.9, HIT = 1.98;
  const sun = once('sun', () => onFx(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat(`void main(){vec2 q=vU-.5;float r=length(q)*2.,an=atan(q.y,q.x),R=.3,n=fbm(vec2(an*2.6,uTime*.5))*.6+vn(vec2(an*13.,uTime*1.4+r*4.))*.4,d=max(r-R,0.);
    float cor=exp(-d*(9.-5.*n))*step(R,r)*smoothstep(1.,.6,r),ring=smoothstep(.022,0.,abs(r-R-.012)),bead=exp(-dot(q-vec2(.106),q-vec2(.106))*5200.)*k,disc=smoothstep(R+.006,R-.006,r);
    vec3 c=vec3(1.5,1.,2.5)*cor*1.5+vec3(2.8,2.3,3.2)*ring+vec3(3.4,3.1,2.8)*bead;gl_FragColor=vec4(c*(1.-disc)*a,disc*a);}`)), 3)), sd = v3(c.flat.x, .43, c.flat.z).normalize();
  elems.find(s => s.sun)?.quit(); scene.add(rig.g, sun); const me = elemKit.sunOwn = {}; while (pool.length < 12) pool.push(specBody(1)); let done = 0, hit = 0, k = 0;
  const who = list.length ? list.map(e => ({ e, x: e.x, z: e.z, y: baseH(e) })) : Array.from({ length: 6 }, (_, i) => ({ x: c.feet.x + Math.sin(i / 6 * TAU) * 5, z: c.feet.z + Math.cos(i / 6 * TAU) * 5, out: i / 6 * TAU }));
  who.forEach((s, i) => { s.m = pool[i]; s.sg = i % 2 ? 1 : -1; s.m.material.uniforms.uK.value = 0; s.m.material.uniforms.uSeed.value = rand(9); s.m.visible = false; scene.add(s.m); s.p = v3(); });
  dusk.to = .8; sfx('shadow', 1.3, null, .02); rumble(T, .6); gale(T, .3); later(() => { if (!calmOver()) for (const s of who) rune(s, 2, 'shadow', 1.9); }, 500);
  elemPlay({ sun: 1, quit() { done = 1; }, step(dt, t) {
    if (done) return false; sun.position.copy(camera.position).addScaledVector(sd, 420); sun.lookAt(camera.position); sun.scale.setScalar(150); U(sun, smooth(.5, 1, t) * smooth(3.2, 2.6, t), smooth(0, .7, t) * smooth(T, T - .9, t)); if (t > 2.9) dusk.to = 0;
    rig.act.time = clamp((t - 1.76) / .52, 0, .98) * rig.dur; rig.mix.update(0);
    const rise = clamp((t - .9) / .6, 0, 1), go = smooth(HIT - .1, HIT + .1, t), fade = smooth(2.3, 3, t); k -= dt;
    for (const s of who) { const e = s.e; if (e && !e.dead) { s.x = e.x; s.z = e.z; s.y = baseH(e); } let ox, oz; if (e) { const dx = s.x - player.pos.x, dz = s.z - player.pos.z, L = Math.hypot(dx, dz) || 1; ox = dz / L * s.sg; oz = -dx / L * s.sg; } else { ox = -Math.sin(s.out); oz = -Math.cos(s.out); }
      const r = (e ? 1.5 + e.K.r : 0) * (1 - 1.7 * go), gx = s.x + ox * r, gz = s.z + oz * r, gy = (e ? s.y : groundH(gx, gz)) - 1.6 * (1 - rise) * (1 - rise); s.p.set(gx, gy, gz); s.m.visible = t > .9 && fade < 1; s.m.position.copy(s.p); s.m.rotation.y = Math.atan2(-ox, -oz); s.m.scale.setScalar(e ? clamp(e.K.h * e.size / 1.9, 1, 1.5) : 1.1); s.m.material.uniforms.uK.value = rise + fade;
      if (t > .9 && k < 0 && fade < 1) { puff('shadow', EV[0].set(gx, gy + rand(.1, 1.2), gz), 2, 1.2, { size: .4 }); if (rise < 1) smoke(EV[0].set(gx, s.y ?? gy, gz), 1, '#1a1024', 1.2, 1); } }
    if (k < 0) k = .09;
    if (!hit && t >= HIT) { hit = 1; if (calmOver()) return false; game.wash('#3a1466'); boom(.9); shake(.7); sfx('shadow', 1.2, null, .02); sfx('zap', .6, null, .02);
      for (const s of who) { const e = s.e, g = v3(s.x, s.y ?? groundH(s.x, s.z), s.z), m = e && !e.dead ? mid(e) : g.clone().setY(g.y + 1.2), from = tipOf(rig, s.p.x, s.p.y, s.p.z, s.m.rotation.y, s.m.scale.x, v3()); lightning(from, m, 'shadow', .12, .3); flare(m, 2.6, 'shadow', .45); puff('shadow', m, 26, 8, { spread: .4 }); flash(m, '#b04aff', 70, .4); mark('shadow', g.x, g.z, 2.6);
        const sl = fxMesh('slash', once('slashGeo', () => new THREE.RingGeometry(1.1, 2.3, 30, 1, -.9, 1.8)), '#6a1fff', '#ff2f8e'); sl.position.copy(m); sl.rotation.set(rand(-.9, .9), rand(TAU), rand(-.9, .9)); sl.scale.setScalar(e ? Math.max(1, e.K.h * .55) : 1.6); fx(sl, .4, q => U(sl, q, 1 - q * q));
        if (e && !e.dead) hurt(e, 175, 'shadow', { st: ['hex', 6, 'fear', 1.6], push: 6, from: s.p }); else if (!e) shock(g.setY(g.y + .3), 4, 'shadow', .5); }
      if (!list.length) for (const e of near(c.feet, 9)) hurt(e, 120, 'shadow', { push: 10, from: c.feet }); }
    return t < T;
  }, end() { if (elemKit.sunOwn !== me) return; scene.remove(sun, rig.g); for (const m of pool) scene.remove(m); dusk.to = 0; } });
}

SPELLS.elem = {
  T: ['Hand of the Deep', 'A giant hand of water rises under a foe, closes round it, and slams it down or flings it away.', 8, tideHand, 'Manus Maris', 'M7 21v-7l-3-4 1.500-1.500L8 11V5h2v6V3h2v8V4h2v7V6h2v9c0 3-2 6-5 6z', '#7ad4ff'],
  G: ['Phoenix Fall', 'A phoenix comes down from the sky, circles its prey, and dives like a bomb.', 14, phoenixFall, 'Ales Flammarum', 'M12 21c-2-3-2-5 0-8 2 3 2 5 0 8zM12 12C9 8 5 7 2 8c3 1 5 3 6 6M12 12c3-4 7-5 10-4-3 1-5 3-6 6M12 12V6l-1.500-2', '#ff9a4a'],
  U: ['Skystride', 'Fly with no broom. The wind carries you; cast it again to come down.', 4, skyStride, 'Aura Me Tollat', 'M4 14c4-1 6-4 8-11 2 7 4 10 8 11M8 18h8M10 21.500h4', '#bff5e6'],
  UR: ['Storm Serpent', 'A serpent made of lightning comes down and snakes from foe to foe.', 12, stormSerpent, 'Anguis Fulmineus', 'M3 20c7 0 2-6 9-6s2-6 9-6M17.500 4.500L21 8l-4 1.500', '#dfe9ff'],
  R: ["Heaven's Lance", 'The sky opens and a pillar of sunlight sweeps the ground toward where you look.', 12, heavenLance, 'Radius Caeli', 'M10 2L6 21h12L14 2zM3 21h18M12 6v11', '#ffe9a8'],
  DR: ['Glacier Wave', 'A wall of ice spikes races ahead. Foes freeze into statues, then shatter.', 12, glacierWave, 'Unda Glacialis', 'M2 20l4-9 3 5 3-13 3 10 3-6 4 13z', '#c8f0ff'],
  D: ['Stonewrath', 'Rocks tear loose and hang in the air with every foe near you. Then all of it is thrown.', 12, stoneWrath, 'Saxa Furentia', 'M5 9l3-3 3 2-1 4-4 1zM15 5l3 1 1 3-3 2-2-3zM10 16l3-2 3 3-2 3.500-4-1zM3 21.500h18', '#e0b06a'],
  DL: ['Black Sun', 'The sky goes dark, and your shadow rises beside every foe and strikes them all at once.', 14, blackSun, 'Sol Niger', 'M12 5.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM12 1v2M12 21v2M1 12h2M21 12h2M4.200 4.200l1.500 1.500M18.300 18.300l1.500 1.500M19.800 4.200l-1.500 1.500M5.700 18.300l-1.500 1.500', '#c08aff'],
  L: ['Riftfall', 'Cuts a door in the ground under a foe. It falls through, and out of another high above.', 10, riftFall, 'Ianua Praeceps', 'M4 8c0-3 16-3 16 0s-16 3-16 0zM12 8v7M9 12.500l3 3 3-3M7 20c0-2 10-2 10 0', '#ff9adf'],
  UL: ['Ghost Legion', 'An army of ghostly wizards marches on your foes and fights beside you for a while.', 14, ghostLegion, 'Legio Larvarum', 'M6 21V10a6 6 0 0 1 12 0v11l-3-2-3 2-3-2zM9.500 10v1.500M14.500 10v1.500', '#a8ffd8'],
};

// The dragon you call is a phoenix of emerald fire: the same bird, burning green, in place of the old model.
{ const make = makeModel; makeModel = function (name, shadow, raw) { const m = make(name, shadow, raw); if (name !== 'dragon' || raw) return m;
  m.root.traverse(o => { if (o.isMesh) o.visible = false; }); const b = makePhoenix([.08, 2.6, .5], [.9, 3, 1.1], [.8, 1, .9]), u = b.material.uniforms; b.scale.setScalar(.8); b.position.set(0, .3, -.4); b.frustumCulled = false;
  b.onBeforeRender = () => { u.flap.value = time.value * 8 + m.ph; u.a.value = 1 - clamp(m.mat.u.uDis.value, 0, 1); }; m.root.add(b); return m; }; }
