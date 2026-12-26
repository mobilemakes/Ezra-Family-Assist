// Wind. You never see air itself, only what it carries and how it bends the light: long soft streaks of
// powder snow that curl along the flow, loose flecks and leaves, a shimmer, and dust rolling off the ground.
const WISPS = 90, WSEG = 18, wisps = [];
const wispG = new THREE.BufferGeometry(), WB = { p: new Float32Array(WISPS * (WSEG + 1) * 2 * 3), u: new Float32Array(WISPS * (WSEG + 1) * 2 * 4) };
{ const idx = []; for (let w = 0; w < WISPS; w++) for (let i = 0; i < WSEG; i++) { const k = (w * (WSEG + 1) + i) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } wispG.setIndex(idx); wispG.setAttribute('position', new THREE.BufferAttribute(WB.p, 3).setUsage(THREE.DynamicDrawUsage)); wispG.setAttribute('aU', new THREE.BufferAttribute(WB.u, 4).setUsage(THREE.DynamicDrawUsage)); }
const wispMesh = new THREE.Mesh(wispG, new THREE.ShaderMaterial({ uniforms: { ...elemU }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'attribute vec4 aU;varying vec4 vU;varying float vZ;void main(){vU=aU;vec4 v=viewMatrix*vec4(position,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}', // aU: along, across, strength, seed
  fragmentShader: 'varying vec4 vU;varying float vZ;' + GLSL_ELEM + `void main(){float s=vU.y*2.-1.,e=1.-s*s,n=fbm(vec2(vU.x*5.+vU.w*9.-uTime*1.3,vU.y*2.6+vU.w*31.)),f=vn(vec2(vU.x*26.+vU.w*17.-uTime*5.,vU.y*9.+vU.w*5.));
    float soft=clamp((texture2D(tG,gl_FragCoord.xy/uRes).a-vZ)*1.6,0.,1.)*smoothstep(.4,1.6,vZ),A=vU.z*1.5*e*sqrt(e)*smoothstep(.16,.62,n+.2*f)*(.6+.6*f)*sin(3.1416*pow(clamp(vU.x,0.,1.),.7))*soft;if(A<.003)discard;
    A=min(A,.95);vec3 L=lightC();float li=.42+.85*smoothstep(-.9,.7,s+(f-.5)*1.3);gl_FragColor=vec4((L*vec3(2.5,2.65,2.75)+vec3(.12,.14,.155))*li*A,A*.92);}` }));
wispMesh.frustumCulled = false; wispMesh.renderOrder = 18; wispMesh.layers.set(1); wispMesh.visible = false; scene.add(wispMesh);
// path(s): where the streak was s seconds after it was born. It is drawn from now back along its own path.
function wisp(path, o = {}) { if (wisps.length >= (quality < .7 ? 50 : WISPS)) wisps.shift(); wisps.push({ path, t: 0, life: 1, w: .16, a: .5, len: .35, seed: Math.random(), ...o }); }
const _w0 = v3(), _w1 = v3(), _w2 = v3();
function stepWisps(dt) {
  for (let i = wisps.length - 1; i >= 0; i--) if ((wisps[i].t += dt) > wisps[i].life + wisps[i].len) wisps.splice(i, 1);
  wispMesh.visible = wisps.length > 0; if (!wisps.length) return; const { p, u } = WB; let k = 0;
  for (const w of wisps) { const pts = []; for (let j = 0; j <= WSEG; j++) pts.push(w.path(clamp(w.t - w.len * j / WSEG, 0, w.life))); const fade = smooth(0, .18, w.t / w.life) * smooth(w.life + w.len, w.life * .6, w.t) * w.a;
    for (let j = 0; j <= WSEG; j++) { _w0.copy(pts[Math.max(0, j - 1)]).sub(pts[Math.min(WSEG, j + 1)]); _w1.copy(pts[j]).sub(camera.position); _w2.crossVectors(_w0, _w1); const L = _w2.length(); if (L > 1e-5) _w2.multiplyScalar(w.w * (.35 + .65 * Math.sin(Math.PI * Math.min(1, j / WSEG * 1.1))) / L); else _w2.set(0, 0, 0); for (const s of [1, -1]) { p[k * 3] = pts[j].x + _w2.x * s; p[k * 3 + 1] = pts[j].y + _w2.y * s; p[k * 3 + 2] = pts[j].z + _w2.z * s; u[k * 4] = j / WSEG; u[k * 4 + 1] = s > 0 ? 1 : 0; u[k * 4 + 2] = fade; u[k * 4 + 3] = w.seed; k++; } } }
  wispG.setDrawRange(0, wisps.length * WSEG * 6); for (const n of ['position', 'aU']) { const a = wispG.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, k * a.itemSize); a.needsUpdate = true; }
}
// ready-made flows
const gustPath = (p, v, curl = .5, drag = 1) => { const q = p.clone(), d = v.clone(), S = d.length() || 1, f = d.clone().divideScalar(S), up = Math.abs(f.y) > .9 ? v3(1, 0, 0) : v3(0, 1, 0), a = f.clone().cross(up).normalize(), b = f.clone().cross(a), ph = rand(TAU), w = rand(5, 9) * (Math.random() < .5 ? -1 : 1), bend = rand(-1, 1) * curl; return s => { const e = (1 - Math.exp(-drag * s)) / drag, r = curl * .45 * Math.min(1, s * 3); return v3().copy(q).addScaledVector(d, e).addScaledVector(a, Math.sin(ph + s * w) * r + bend * s * s * 2).addScaledVector(b, Math.cos(ph + s * w) * r); }; };
const helixPath = (c, r0, r1, h0, h1, spin, life, a0 = rand(TAU)) => s => { const u = s / life, r = lerp(r0, r1, u), a = a0 + spin * s; return v3(c.x + Math.cos(a) * r, c.y + lerp(h0, h1, u), c.z + Math.sin(a) * r); };
const flecks = (p, n, v, o = {}) => { for (let i = 0; i < n; i++) { const leaf = Math.random() < (o.leaf ?? .14); P(at(p, o.spread ?? .3), v().add(rndDir(o.sp ?? .8)), leaf ? { type: 4, col: pick(['#a8662e', '#c07a34', '#8a8a44', '#c88a38']), b: .8, mode: 1, size: rand(.05, .1), end: 1, life: rand(.7, 1.6), drag: 1, turb: 1.6, grav: 1.5 } : { type: 0, col: pick(['#eef5f8', '#dfe9ee', '#ffffff']), b: .75, mode: .7, size: rand(.018, .05), end: .7, life: rand(.5, 1.3), drag: 1.2, turb: 1.2, grav: .8 }); } };
const powder = (p, n, s, v, o = {}) => vapour(p, n, s, o.a ?? .2, { v, sp: .5, col: '#e6edf1', grav: o.grav ?? .1, life: o.life ?? 1, spread: o.spread ?? s * .5 });

ELEM.air = (pos, n, speed, o = {}) => {
  const v = o.v || v3(0, .4, 0), go = v.length(), big = clamp((o.size || .34) / .34, .4, 1.8);
  for (let i = chance(n * (go > 7 ? .5 : .3)); i > 0; i--) { const d = rndDir(speed * rand(.5, 1.2)).add(v); if (d.length() < 1.4) d.setLength(1.4); wisp(gustPath(at(pos, o.spread ?? .15), d.multiplyScalar(go > 7 ? 1 : 1.5), .35 * big, go > 7 ? .6 : 1.6), { life: rand(.45, .8), len: go > 7 ? .16 : .4, w: rand(.05, .13) * big, a: rand(.35, .7) }); }
  flecks(pos, chance(n * .35), () => rndDir(speed * rand(.3, .9)).add(v), { spread: o.spread ?? .15 }); if (Math.random() < n * .12) powder(pos, 1, .35 + .35 * big, v.clone().multiplyScalar(.45), { a: .24 });
};
BLAST.air = (q, r) => {
  pulse(q, r * 1.35, .5); const n = 9; for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(.4), d = v3(Math.cos(a), .1, Math.sin(a)); powder(q.clone().addScaledVector(d, r * .3).add(v3(0, .15, 0)), 1, r * .34, d.clone().multiplyScalar(r * 1.9), { a: .3, life: 1.1 }); }
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, L = rand(.5, .85); wisp(helixPath(q.clone(), r * .15, r * rand(.8, 1.3), .15, rand(.3, 1.7), s * rand(2.5, 5), L), { life: L, len: .34, w: rand(.08, .22) * Math.sqrt(r), a: rand(.4, .8) }); } flecks(q.clone().add(v3(0, .3, 0)), 14 + r * 6 | 0, () => v3(rand(-1, 1), rand(.2, .8), rand(-1, 1)).multiplyScalar(r * 2), { leaf: .25, spread: r * .3 });
};
// surfaces: a funnel, a blade, a bubble and a swirling bolt, each mostly the scene behind it, bent
const AIRM = { twist: 0, slash: 1, dome: 2, blob: 3, pillar: 4, disc: 5 };
function windMat(kind) {
  const m = new THREE.ShaderMaterial({ uniforms: { ...elemU, m: { value: AIRM[kind] }, k: { value: 0 }, a: { value: 1 }, ph: { value: rand(50) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: `varying vec2 vU;varying vec3 vN,vV,vP;varying float vZ;uniform float uTime,ph;uniform int m;void main(){vU=uv;vP=position;vec3 p=position;float t=uTime+ph;if(m==0||m==4){float y=uv.y;p.xz*=mix(.42,1.,y*y)*(1.+.10*sin(y*9.-t*4.+atan(p.z,p.x)*2.));p.x+=sin(t*1.7+y*4.)*.22*y;p.z+=cos(t*1.3+y*3.4)*.22*y;}
      if(m==3){float s=smoothstep(.4,-1.,p.z);p.xy*=1.-.5*s;p.z*=1.+1.1*s;}vec4 v=modelViewMatrix*vec4(p,1.);vZ=-v.z;vN=normalize(normalMatrix*normal);vV=normalize(-v.xyz);gl_Position=projectionMatrix*v;}`,
    fragmentShader: 'varying vec2 vU;varying vec3 vN,vV,vP;varying float vZ;uniform float k,a,ph;uniform int m;' + GLSL_ELEM + `
      void main(){float t=uTime+ph,nv=abs(dot(normalize(vN),vV)),A=0.,D=0.;vec2 o=vec2(0.);vec3 L=lightC();float soft=clamp((texture2D(tG,gl_FragCoord.xy/uRes).a-vZ)*.8,0.,1.);
      if(m==0||m==4){float g=abs(fract(vU.x+t*.0)*2.-1.),y=vU.y;vec2 p=vec2(vU.x*6.2832,0.);float s1=fbm(vec2(sin(p.x+y*5.-t*6.)*1.6+2.,y*7.-t*1.1)),s2=vn(vec2(sin(p.x*2.+y*11.-t*9.)*2.+3.,y*22.-t*3.)),e=smoothstep(0.,.55,nv);
        D=(smoothstep(.26,.70,s1)*.60+smoothstep(.5,.9,s2)*.24+(m==0?.16:0.))*e*smoothstep(0.,.05,y)*smoothstep(1.,.55,y);D*=m==0?1.9:1.15*(1.-y);D*=1.+.8*smoothstep(.3,0.,y);o=vec2(s1-.5,s2-.5)*.05*e;A=e*.9*smoothstep(1.,.8,y);}
      else if(m==1){float e=vU.x,h=smoothstep(k*1.7-.8,k*1.7-.1,e)*smoothstep(k*1.7+.03,k*1.7-.08,e),b=smoothstep(0.,.5,vU.y)*smoothstep(1.,.93,vU.y),n=fbm(vec2(e*5.-t*2.,vU.y*16.+ph));A=h*b;D=h*b*smoothstep(.30,.66,n)*.95+h*smoothstep(.86,.95,vU.y)*smoothstep(1.,.96,vU.y)*.35;o=vec2(n-.5,.5-n)*.07*h*b;}
      else if(m==2){float f=1.-nv,n=fbm(vec2(vP.x*3.+vP.z*2.+t*.6,vP.y*7.-vP.x*2.));A=pow(f,1.5);D=pow(f,3.)*.26+smoothstep(.52,.8,n)*.13*f;o=normalize(vN).xy*.05*pow(f,2.)+(n-.5)*.012;}
      else if(m==3){float an=atan(vP.y,vP.x),n=fbm(vec2(sin(an+vP.z*4.+t*13.)*1.4+2.,vP.z*3.+t*4.)),f=1.-nv;A=smoothstep(.05,.5,nv);D=A*(smoothstep(.38,.7,n)*.6+.08);o=normalize(vN).xy*.05*A;}
      else {vec2 q=vU-.5;float r=length(q)*2.,l=log(r+.08),an=atan(q.y,q.x),n=fbm(vec2(sin(an+l*3.+t*4.)*1.5+2.,l*4.+t*1.5));A=smoothstep(1.,.7,r);D=A*smoothstep(.36,.75,n)*.5*smoothstep(0.,.3,r);o=q*(n-.5)*.05;}
      A*=a;D=clamp(D*a,0.,.92)*soft;if(A+D<.006)discard;vec3 b=behind(o/max(1.,vZ*.12),0.).rgb;float M=max(clamp(A,0.,1.),D);float li=.62+.6*fract(D*1.7+.2);gl_FragColor=vec4(mix(b,(L*vec3(1.9,2.02,2.1)+vec3(.08,.095,.105))*li,M>0.?D/M:0.)*M,M);}` });
  m.userData.own = true; return m;
}
const airMesh = (kind, g, order = 9) => { const o = new THREE.Mesh(g, windMat(kind)); o.layers.set(1); o.renderOrder = order; return o; };
// a tornado drags streaks, snow and leaves round with it for as long as it lasts
function twister(z, dt) {
  z.tn = (z.tn || 0) + dt * (quality < .7 ? 15 : 26); const own = z; for (; z.tn > 1; z.tn--) { const L = rand(.8, 1.4), h0 = rand(0, .45) * z.twist, h1 = h0 + rand(.15, .5) * z.twist, w = h => z.r * lerp(.42, 1.05, clamp(h / z.twist, 0, 1) ** 2) * rand(.85, 1.2), r0 = w(h0), r1 = w(h1), sp = rand(5, 8), a0 = rand(TAU);
    wisp(s => { const u = s / L, r = lerp(r0, r1, u), a = a0 - sp * s; return v3(own.x + Math.cos(a) * r, groundH(own.x, own.z) + lerp(h0, h1, u), own.z + Math.sin(a) * r); }, { life: L, len: .32, w: rand(.16, .5) * Math.pow(z.r / 2.8, .8), a: rand(.18, .46) }); }
  const g = groundH(z.x, z.z); if (Math.random() < dt * 16) { const a = rand(TAU), r = z.r * rand(.4, .9); powder(v3(z.x + Math.cos(a) * r, g + .3, z.z + Math.sin(a) * r), 1, z.r * .4, v3(Math.sin(a) * 5, 1.2, -Math.cos(a) * 5), { a: .32 }); }
  if (Math.random() < dt * 40) { const a = rand(TAU), r = z.r * rand(.5, 1.1), h = rand(.2, .9) * z.twist; flecks(v3(z.x + Math.cos(a) * r, g + h, z.z + Math.sin(a) * r), 2, () => v3(Math.sin(a) * 9, rand(1, 4), -Math.cos(a) * 9), { leaf: .4, spread: .2 }); }
}
