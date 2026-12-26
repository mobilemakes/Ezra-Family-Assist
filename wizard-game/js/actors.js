// The people and creatures you fight: scanned-skin bodies on a real skeleton, moved by motion capture.
const ACTORS = { gloom: 'goblin', hexer: 'wizard', bat: 'pixie', wraith: 'wraith', brute: 'troll', king: 'king' }, actorCache = {};
const ACTOR_OPT = {
  goblin: { rim: .5 }, wizard: { rim: .9, hover: 0, tip: [0, .1, .45] }, wraith: { rim: 1.1, hover: .28, eye: '#8fe8ff', eyeK: 5, wisp: 1 },
  king: { rim: .8, eye: '#ff4a1c', eyeK: 6 }, troll: { rim: .45 }, pixie: { rim: .7, wings: 1, lift: -.38, hover: 1.7 },
};
const texOf = (img, srgb) => { const t = new THREE.Texture(img); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; return t; };
function skinGeo(name, bones = true) {
  const j = ASSET.actor[name], b = ASSET.actorBin[name], n = j.nv, g = new THREE.BufferGeometry(), q = new Int16Array(b, 0, n * 4), p = new Float32Array(n * 3); let o = n * 8;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = q[i * 4 + k] / 32767 * j.scale;
  const N = new Int8Array(b, o, n * 4), nn = new Int8Array(n * 3); o += n * 4; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nn[i * 3 + k] = N[i * 4 + k];
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b, o, n * 2), 2, true)); o += n * 4;
  if (bones) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, o, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, o + n * 4, n * 4), 4, true)); }
  if (bones) g.setAttribute('loose', new THREE.BufferAttribute(new Uint8Array(b, j.off.l, n), 1, true)); else { const L = new Float32Array(n), uv = g.attributes.uv; let a = 9, z = -9; for (let i = 0; i < n; i++) if (uv.getX(i) > .5) { a = Math.min(a, p[i * 3 + 2]); z = Math.max(z, p[i * 3 + 2]); } for (let i = 0; i < n; i++) if (uv.getX(i) > .5) L[i] = clamp(1 - (p[i * 3 + 2] - a) / (z - a) * 1.3, 0, 1) * .42; g.setAttribute('loose', new THREE.BufferAttribute(L, 1)); }
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, j.off.i, j.ni), 1)); g.computeBoundingSphere(); return g;
}
// Cloth: folds that travel down the weave, gusts that push it, and a spring that lets hems trail behind and swing past.
const GLSL_CLOTH = `attribute float loose;uniform vec3 uSway,uWind;uniform float uTime,uPh;
vec3 clothGrad;float fold(vec3 p,float l){float t=uTime+uPh,g=.55+length(uWind)*2.2+length(uSway)*3.;vec3 k1=vec3(7.,4.5,6.),k2=vec3(-11.,8.,13.);float a=dot(p,k1)+t*3.1,b=dot(p,k2)+t*4.7,A=l*.026*g,B=l*.011*g;clothGrad=A*cos(a)*k1+B*cos(b)*k2;return A*sin(a)+B*sin(b);}
vec3 trail(vec3 q,float l){vec3 s=uSway*l+uWind*l*(.75+.25*sin(uTime*2.3+uPh+q.y*3.));s.y+=dot(s.xz,s.xz)*.45;return s;}
`;
const clothVert = v => v.replace('#include <begin_vertex>', '#include <begin_vertex>\nif(loose>.004)transformed+=normal*fold(position,loose);').replace('#include <skinning_vertex>', '#include <skinning_vertex>\nif(loose>.004)transformed+=trail(position,loose*loose);');
const clothDepth = u => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = GLSL_CLOTH + clothVert(s.vertexShader); }; m.customProgramCacheKey = () => 'clothdepth'; return m; };
// Photographed colour, pores and weave in the normal map, wear in its blue channel. Skin lets a little light through.
function actorMat(map, nrm, o = {}) {
  const u = { uFlash: { value: 0 }, uTint: { value: new Col() }, uTintA: { value: 0 }, uDis: { value: 0 }, uDisC: { value: new Col('#ff8a3a') }, uRimK: { value: o.rim ?? .5 }, uGlow: { value: 1 }, uRim: rimColor, uEyeR: { value: new THREE.Vector4(...(o.eyeRect || [9, 9, 9, 9])) }, uEyeC: { value: new Col(o.eye || '#000').multiplyScalar(o.eyeK || 0) }, uWisp: { value: o.wisp || 0 }, uDyeR: { value: new THREE.Vector4(9, 9, 9, 9) }, uDye: { value: new Col('#fff') }, uTime: markU.uTime, uSway: { value: v3() }, uWind: { value: v3() }, uPh: { value: rand(TAU) }, uNra: { value: nraTex }, uFine: { value: o.fine || 30 } };
  const m = new THREE.MeshStandardMaterial({ map, normalMap: nrm, normalScale: new THREE.Vector2(1.25, 1.25), alphaTest: .45, side: THREE.DoubleSide, envMapIntensity: 1.6 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec3 vOP;\n' + GLSL_CLOTH + clothVert(s.vertexShader).replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif(loose>.004){fold(position,loose);objectNormal=normalize(objectNormal-(clothGrad-objectNormal*dot(clothGrad,objectNormal)));}');
    s.fragmentShader = 'varying vec3 vOP;uniform float uFlash,uTintA,uDis,uRimK,uGlow,uWisp,uTime;uniform vec3 uTint,uDisC,uRim,uEyeC;uniform vec4 uEyeR,uDyeR;uniform vec3 uDye;uniform highp sampler2DArray uNra;uniform float uFine;\n' + GLSL_NOISE + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        float dn=uDis>0.?fbm(vOP.xy*5.+vOP.z*4.):1.;if(uDis>0.&&dn<uDis)discard;
        if(uWisp>0.){float w=smoothstep(.75,.0,vOP.y);if(fbm(vOP.xz*7.+vec2(vOP.y*3.-uTime*.9,uTime*.4))<w*.72)discard;}
        diffuseColor.rgb*=mix(vec3(1.),uDye,step(uDyeR.x,vMapUv.x)*step(vMapUv.x,uDyeR.z)*step(uDyeR.y,vMapUv.y)*step(vMapUv.y,uDyeR.w));
        diffuseColor.rgb=mix(diffuseColor.rgb*1.25,uTint,uTintA);
        float isEye=step(uEyeR.x,vMapUv.x)*step(vMapUv.x,uEyeR.z)*step(uEyeR.y,vMapUv.y)*step(vMapUv.y,uEyeR.w);`)
      .replace('#include <roughnessmap_fragment>', 'vec3 nrx=texture2D(normalMap,vNormalMapUv).xyz;float red=clamp((diffuseColor.r-diffuseColor.b)*3.,0.,1.);vec3 fin=mix(texture(uNra,vec3(vNormalMapUv*uFine,3.)).rgb,texture(uNra,vec3(vNormalMapUv*uFine*1.4,2.)).rgb,red);nrx.xy+=(fin.xy-.5)*.42;float roughnessFactor=clamp(nrx.b+(fin.b-.6)*.35-.04*red,.06,1.);diffuseColor.rgb*=1.-.55*min(1.,length(fin.xy-.5)*2.);')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN=vec3(nrx.xy*2.-1.,0.);mapN.xy*=normalScale;mapN.z=1.;mapN=normalize(mapN);normal=normalize(tbn*mapN);')
      .replace('#include <emissivemap_fragment>', `
        float nv=clamp(dot(normalize(vViewPosition),normal),0.,1.),rim=pow(1.-nv,3.5);
        #if NUM_DIR_LIGHTS>0
        {float nl=dot(normal,directionalLights[0].direction);vec3 w=vec3(.6,.22,.12),sss=max(vec3(0.),(nl+w)/(1.+w))-max(0.,nl);totalEmissiveRadiance+=diffuseColor.rgb*sss*directionalLights[0].color*.13*red*(1.-uTintA);} // light bleeding through skin
        #endif
        totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.015)+vec3(.05,.016,.008)*red*(1.-nv))*(1.-uTintA)+uRim*rim*uRimK*.12*(.35+diffuseColor.rgb)+vec3(uFlash)*(.4+.6*rim)+uEyeC*isEye;
        if(uDis>0.)totalEmissiveRadiance+=uDisC*6.*(1.-smoothstep(0.,.09,dn-uDis));`);
  };
  m.customProgramCacheKey = () => 'actor'; m.u = u; return m;
}
function actorKit(n) {
  if (actorCache[n]) return actorCache[n]; const j = ASSET.actor[n], b = ASSET.actorBin[n], clips = {}, names = j.bones.map((x, i) => 'b' + i);
  for (const k in j.clips) { // short, looping or one-shot, 18 samples a second
    const c = j.clips[k], nb = names.length, Q = new Int16Array(b.slice(j.off.a + c.q, j.off.a + c.q + c.n * nb * 8)), P = new Float32Array(b.slice(j.off.a + c.p, j.off.a + c.p + c.n * 12)), T = Float32Array.from({ length: c.n }, (_, i) => i / (c.n - 1) * c.t), tr = [new THREE.VectorKeyframeTrack('b0.position', T, P)];
    for (let i = 0; i < nb; i++) { const v = new Float32Array(c.n * 4); for (let f = 0; f < c.n; f++) for (let a = 0; a < 4; a++) v[f * 4 + a] = Q[(f * nb + i) * 4 + a] / 32767; tr.push(new THREE.QuaternionKeyframeTrack(`b${i}.quaternion`, T, v)); }
    clips[k] = new THREE.AnimationClip(k, c.t, tr);
  }
  const inv = j.heads.map(h => new THREE.Matrix4().makeTranslation(-h[0], -h[1], -h[2])), g = skinGeo(n);
  return actorCache[n] = { j, g, inv, clips, map: texOf(ASSET.img[n + '_c'], 1), nrm: texOf(ASSET.img[n + '_n']) };
}
function makeActor(kind) {
  const n = ACTORS[kind], K = actorKit(n), O = ACTOR_OPT[n], root = new THREE.Group(), body = new THREE.Group(), mat = actorMat(K.map, K.nrm, { ...O, eyeRect: K.j.eye }); mat.userData.own = true;
  const bones = K.j.bones.map(([name, p], i) => { const b = new THREE.Bone(), h = K.j.heads[i], q = p < 0 ? [0, 0, 0] : K.j.heads[p]; b.name = 'b' + i; b.position.set(h[0] - q[0], h[1] - q[1], h[2] - q[2]); return b; });
  K.j.bones.forEach(([, p], i) => p < 0 ? body.add(bones[i]) : bones[p].add(bones[i])); const mesh = new THREE.SkinnedMesh(K.g, mat); mesh.bind(new THREE.Skeleton(bones, K.inv), new THREE.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = clothDepth(mat.u); mesh.frustumCulled = false; body.add(mesh); body.position.y = O.lift || 0; root.add(body);
  const parts = { root, body, mesh }; if (O.wings) { const W = makeModel('bat', false, true); for (const k of ['wingR', 'wingL']) { const w = W.parts[k], chest = bones[K.j.bones.findIndex(b => b[0] === 'spine_03')]; w.position.set(k === 'wingR' ? .03 : -.03, .02, -.05); w.scale.multiplyScalar(1.1); chest.add(w); parts[k] = w; } parts.wingMat = W.mat; }
  if (O.eye) { const hb = K.j.bones.findIndex(b => b[0] === 'head'), h = K.j.heads[hb], S = K.j.eyes[0][0] * .26; for (const e of K.j.eyes) { const o = new THREE.Mesh(geo.ball, new THREE.MeshBasicMaterial({ color: new Col(O.eye).multiplyScalar(3.5), fog: false })); o.scale.setScalar(S); o.position.set(e[0] - h[0], e[1] - h[1], e[2] - h[2] + K.j.eyes[0][0] * (n === 'king' ? .95 : .42)); bones[hb].add(o); } }
  const mix = new THREE.AnimationMixer(body), act = {}; for (const k in K.clips) { act[k] = mix.clipAction(K.clips[k]); act[k].play(); act[k].setEffectiveWeight(k === 'idle' ? 1 : 0); if (k === 'die') { act[k].setLoop(THREE.LoopOnce); act[k].clampWhenFinished = true; } } act.idle.time = rand(3);
  return { root, mat, parts, hover: O.hover || 0, ph: rand(TAU), actor: 1, mix, act, w: { idle: 1, walk: 0, atk: 0, hit: 0, die: 0 }, last: 0, atkT: 9, hitT: 9, bones, dur: K.clips.atk.duration };
}
const STRIDE = { walk: { gloom: 3.4, hexer: 1.25, bat: 6, wraith: .9, brute: 1.9, king: 1.4 } };
// want: what the body should be doing. Weights slide toward it so moves blend instead of snapping.
function poseActor(m, t, speed, strike, kind, size = 1, dead = 0) {
  const dt = clamp(t - m.last, 0, .1); m.last = t; const A = m.act, W = m.w, hitAt = m.dur * .42;
  if (dead) { if (!m.dying) { m.dying = 1; A.die.reset().play(); A.die.timeScale = 1.25; } }
  else if (strike > 0) { m.atkT = Math.max(strike * hitAt, 0); } else m.atkT += dt * 1.15;
  m.hitT += dt; const go = clamp(speed / (STRIDE.walk[kind] || 2), 0, 1.7), want = dead ? { die: 1 } : m.atkT < m.dur * .85 ? { atk: 1 } : m.hitT < .38 ? { hit: .85, idle: .15 } : { walk: clamp(go * 1.6, 0, 1), idle: 1 - clamp(go * 1.6, 0, 1) };
  let s = 0; for (const k in W) { W[k] += ((want[k] || 0) - W[k]) * (1 - Math.exp(-dt * (k === 'die' || dead ? 14 : 11))); s += W[k]; } for (const k in W) A[k].setEffectiveWeight(W[k] / (s || 1));
  swayCloth(m, dt);
  A.walk.timeScale = Math.max(.4, go / size); A.atk.timeScale = 0; A.atk.time = Math.min(m.atkT, m.dur - .01); m.mix.update(dt);
  if (m.parts.wingR) { const w = Math.sin(t * 34 + m.ph) * .8; m.parts.wingR.rotation.y = w; m.parts.wingL.rotation.y = -w; }
}

// A damped spring from body to hem, worked out in the body's own frame.
const gust = (x, z, t) => .055 + .05 * Math.sin(t * .7 + x * .12) + .04 * Math.sin(t * 1.9 + z * .3 + x * .2);
function swayCloth(m, dt) {
  const r = m.root, p = r.position, u = m.mat.u; if (!m.tail) { m.tail = p.clone(); m.tv = v3(); m.lf = r.rotation.y; } if (!dt) return;
  for (let k = 0; k < 2; k++) { const h = dt / 2, a = p.clone().sub(m.tail).multiplyScalar(95).addScaledVector(m.tv, -9); m.tv.addScaledVector(a, h); m.tail.addScaledVector(m.tv, h); }
  const d = m.tail.clone().sub(p), L = d.length(); if (L > .5) { d.multiplyScalar(.5 / L); m.tail.copy(p).add(d); }
  const S = 1 / Math.max(.2, r.scale.x), Y = v3(0, 1, 0), g = gust(p.x, p.z, time.value); u.uSway.value.copy(d).multiplyScalar(S).applyAxisAngle(Y, -r.rotation.y); u.uWind.value.set(g * 1.5, 0, g * .7).multiplyScalar(S).applyAxisAngle(Y, -r.rotation.y);
}
// Conjured animals are spirits: coloured light in the shape of a beast, brightest at the edges, trailing mist.
const SPIRIT_LIGHT = { wolf: ['#2f8cff', '#d8f2ff'], stag: ['#18c884', '#ffe6a8'], hawk: ['#5a6cff', '#e0e4ff'], dragon: ['#10c878', '#d4ffe8'], imp: ['#ff5a14', '#ffe0a0'] };
function spiritMat([a, b]) {
  const u = { uFlash: { value: 0 }, uTint: { value: new Col() }, uTintA: { value: 0 }, uDis: { value: 0 }, uDisC: { value: new Col('#3dffa0') }, uGlow: { value: 1 }, uTime: markU.uTime, A: { value: new Col(a) }, B: { value: new Col(b) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vN,vV,vP;uniform float uTime;void main(){vP=position;vec3 p=position+normal*(.012*sin(uTime*5.+position.y*14.+position.z*9.));vec4 v=modelViewMatrix*vec4(p,1.);vV=-v.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*v;}',
    fragmentShader: 'varying vec3 vN,vV,vP;uniform float uTime,uDis,uFlash;uniform vec3 A,B,uDisC;' + GLSL_NOISE + `void main(){float n=fbm(vP.xy*5.+vP.z*4.);if(uDis>0.&&n<uDis)discard;
      float f=1.-abs(dot(normalize(vN),normalize(vV))),m=fbm(vP.zy*vec2(4.,6.)+vec2(uTime*.7,-uTime*.45)+vP.x*3.),s=pow(f,2.2);
      vec3 c=A*(.10+.32*m*m*2.)+mix(A,B,f)*s*1.7+B*smoothstep(.62,.8,m)*.35;c+=uFlash;if(uDis>0.)c+=uDisC*4.*(1.-smoothstep(0.,.1,n-uDis));gl_FragColor=vec4(c,1.);}` });
  m.u = u; return m;
}
