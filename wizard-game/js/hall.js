// The Grand Hall: a deep marble bowl under a full moon, where duels are fought, and four seated gods look down into it.
// Real: the rune floor, the high ring wall with its braziers and banners, the stepped tiers and everyone standing on them, the columns and
// cornice of the arcade, the face of the great arch and the colonnade behind it, and the colossi. Everything of cut stone can be broken (js/breakables.js):
// the ring wall, its piers and braziers, the banners, the tall pylons, the gods, and the floor itself, flagstone by flagstone (hallFloor, hallFloorHit).
// Beyond the great arch a real colonnade runs back into the night: hundreds of columns, its own braziers, and mist at the far end of it.
// Pictures (the owner's own paintings, assets/hall_*.jpg): the arcade wall in shadow behind its columns, more of the crowd in the shadow of
// each step, and the night sky. The seated colossus is a public-domain scan (assets/CREDITS.txt).
// The crowd's voice is recorded (assets/sfx/crowd*.mp3, see hallVoice and hallHum). Nothing here is made from noise.
Object.assign(HALL, { g: null, set: { props: [], bodies: [], solids: [] }, own: null, hid: [], GATE: .25, WH: 6, WALK: 4.9, TER: 6.5, cheer: { value: 0 }, cheerP: { value: v3() }, hit: 0, folk: [], fogWas: [45, 430], t: 0, img: {}, scan: null, segs: [], gods: [], braz: [], burn: [], fires: [], ch: { value: [new THREE.Vector4(0, 0, -99, 0), new THREE.Vector4(0, 0, -99, 0)] }, bz: { value: new Float32Array(17).fill(1) }, ck: 0, cd: 0, greet: 0, idle: 4, hp: 0, eh: 0, casts: 0 });
for (const n of ['floor', 'sky', 'arcade', 'crowd']) { const i = HALL.img[n] = new Image(); i.src = `assets/hall_${n}.jpg`; } // fetched behind the menu, so the first duel does not wait
fetch('assets/hall_statue.data.json').then(r => r.json()).then(d => { HALL.scan = d; hallGods(); }).catch(() => 0);
// Angles here are measured from the gate (d = 0), which lies towards -z. The tiers and the arcade stop where a god sits.
const HALL_ARCS = [[.66, 1.74], [2.26, TAU - 2.26], [TAU - 1.74, TAU - .66]], HALL_STEP = 7.38 / 6;
const hallSeg = d => ((Math.floor((d + Math.PI) / TAU * 48) % 48) + 48) % 48;
function hallKeep(e, r) { if (r) for (const s of solids) { const dx = e.x - s.x, dz = e.z - s.z, L = Math.hypot(dx, dz) || .01; if (L < s.r + r) { e.x = s.x + dx / L * (s.r + r); e.z = s.z + dz / L * (s.r + r); } } const L = Math.hypot(e.x, e.z), R = HALL.R - r; if (L > R) { e.x *= R / L; e.z *= R / L; } }
// How high the ground stands behind the ring wall: the walk, the steps of the tiers, the terraces of the gods.
function hallFloorAt(x, z) { const L = Math.hypot(x, z); if (L < 29.9) return hallDip(x, z); const a = Math.abs(Math.atan2(-x, -z)); if (a < HALL.GATE) return 0; if (a < .66 || a > 1.74 && a < 2.26) return L > 60 ? 6.5 + (L - 60) * 3 : 6.5; return L < 31.4 ? 4.9 : L < 35.6 ? 4.9 + (Math.floor((L - 31.4) / .7) + 1) * HALL_STEP : L < 37.2 ? 12.28 : 12.28 + (L - 37.2) * 4; }
const hallOut = p => { const L = Math.hypot(p.x, p.z); if (L < 29.9) return false; if (Math.abs(Math.atan2(-p.x, -p.z)) < HALL.GATE) return p.z < -37 && (Math.abs(p.x) > 3 || p.y > 12 || p.z < -52); return p.y < hallFloorAt(p.x, p.z) + .15 || L > 64 || p.y > 70; }; // a spell that meets the stone behind the wall ends there
const HALL_M = ['#d8d2c8', '#c6bfb3', '#b3ac9f', '#8f897e'], HALL_B = new THREE.BoxGeometry(1, 1, 1), HALL_C = new THREE.CylinderGeometry(1, 1, 1, 10);
function hallTex(n, rep) { const i = HALL.img[n], t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = THREE.RepeatWrapping; if (i.complete && i.naturalWidth) t.needsUpdate = true; else i.addEventListener('load', () => { t.needsUpdate = true; }); return t; }
// Bake a part's own place into its shape, then set the whole group down somewhere.
function hallPut(parts, x, y, z, ry = 0, s = 1) {
  const G = new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), v3(s, s, s)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  return parts.map(([g, c, o = {}]) => { const k = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s; m.compose(v3(...(o.p || [0, 0, 0])), q.setFromEuler(e.set(...(o.r || [0, 0, 0]))), v3(...k)).premultiply(G); return [g.clone().applyMatrix4(m), c, { m: o.m, g: o.g, rough: o.rough }]; });
}
// A ring turned from a profile, one crisp band for each pair of points, between two angles from the gate.
function hallRing(pts, col, o = {}, d0 = HALL.GATE, d1 = TAU - HALL.GATE) { const out = []; for (let i = 0; i < pts.length - 1; i++) out.push([new THREE.LatheGeometry([new THREE.Vector2(...pts[i]), new THREE.Vector2(...pts[i + 1])], Math.ceil((d1 - d0) / TAU * 168), Math.PI + d0, d1 - d0), Array.isArray(col) ? col[i % col.length] : col, o]); return out; }
// A band for a picture: u runs with the angle, v with the height.
function hallBand(strips, uk) { const P = [], U = [], I = []; for (const [d0, d1] of HALL_ARCS) for (const [r, y0, y1, v0, v1] of strips) { const n = Math.ceil((d1 - d0) * 26), o = P.length / 3; for (let i = 0; i <= n; i++) { const d = lerp(d0, d1, i / n), a = Math.PI + d; P.push(Math.sin(a) * r, y0, Math.cos(a) * r, Math.sin(a) * r, y1, Math.cos(a) * r); U.push(d * uk, v0, d * uk, v1); if (i < n) I.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
// One block of the ring wall: a piece of an arc, its middle at the origin, looking outward along +z.
function hallBlock(r0, r1, h, hw, K = 4) { const P = [], q = (r, f, y) => [r * Math.sin(f), y, r * Math.cos(f) - 29.25], quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), y = h / 2;
  for (let i = 0; i < K; i++) { const f0 = -hw + 2 * hw * i / K, f1 = -hw + 2 * hw * (i + 1) / K; for (const r of [r0, r1]) quad(q(r, f0, -y), q(r, f1, -y), q(r, f1, y), q(r, f0, y)); for (const s of [-y, y]) quad(q(r0, f0, s), q(r0, f1, s), q(r1, f1, s), q(r1, f0, s)); }
  for (const f of [-hw, hw]) quad(q(r0, f, -y), q(r1, f, -y), q(r1, f, y), q(r0, f, y)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }
function hallBowl() { return new THREE.LatheGeometry([[0, 0], [.3, .02], [.62, .2], [.8, .5], [.84, .56], [.7, .56], [0, .5]].map(p => new THREE.Vector2(...p)), 20); }
// One watcher: robe, hood or hat, and for some a lit wand held up. Those far up the tiers are cut from fewer faces.
function hallWatcher(wand, lo) {
  const W = '#ffffff', n = lo ? 6 : 8, p = [[new THREE.LatheGeometry((lo ? [[.33, 0], [.24, .8], [.25, 1.1], [.28, 1.32], [.09, 1.5]] : [[.3, 0], [.27, .12], [.2, .8], [.18, 1.05], [.22, 1.3], [.17, 1.42], [.07, 1.5]]).map(q => new THREE.Vector2(...q)), n), W, { m: 'cloth' }], [lo ? new THREE.IcosahedronGeometry(.135, 0) : new THREE.SphereGeometry(.125, 8, 5), '#e0b89a', { p: [0, 1.6, .03], m: 'skin' }]];
  if (!lo) p.push([new THREE.SphereGeometry(.15, 8, 5), W, { p: [0, 1.62, -.035], m: 'cloth' }]);
  for (const s of [-1, 1]) p.push([new THREE.CylinderGeometry(.065, .05, .62, lo ? 3 : 4, 1, true), W, { p: [s * .25, 1, .02], g: s < 0 ? .004 : .008, m: 'cloth' }]); /* arms: the faint glow only tells the shader which side each is on */
  if (wand) p.push([new THREE.ConeGeometry(.15, .44, lo ? 5 : 9), W, { p: [0, 1.93, -.03], r: [-.12, 0, 0], m: 'cloth' }]); if (wand && !lo) p.push([new THREE.CylinderGeometry(.27, .27, .02, 8), W, { p: [0, 1.73, -.02], m: 'cloth' }], [new THREE.CylinderGeometry(.04, .05, .6, 6), W, { p: [.25, 1.55, .12], r: [.4, 0, -.45], m: 'cloth' }], [new THREE.SphereGeometry(.035, 6, 4), '#fff0d0', { p: [.38, 1.86, .24], g: 6, m: 'plain' }]);
  return mergeParts(p, 'cloth');
}
// Shared by every picture: night mist that thickens with distance, and the warm light of the braziers on whatever stands near one.
const HALL_MIST = 'vec3 mist(vec3 c,vec3 w,float k){float d=length(w-cameraPosition);return mix(c,vec3(.07,.1,.19),k*(1.-exp(-d*d*.00008)));}float warm(vec3 w){return pow(.5+.5*cos(atan(w.x,w.z)*16.),5.)*exp(-max(0.,length(w.xz)-29.)*.16)*smoothstep(26.,7.,w.y);}';
function hallPic(frag, uni, o = {}) { return new THREE.ShaderMaterial({ uniforms: { uTime: time, uCheer: HALL.cheer, uCheerP: HALL.cheerP, ...uni }, side: o.side ?? THREE.FrontSide, transparent: !!o.clear, depthWrite: !o.clear, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, alphaToCoverage: !!o.cut,
  vertexShader: o.vert || 'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec2 vU;varying vec3 vW;uniform float uTime,uCheer;uniform vec3 uCheerP;uniform sampler2D map;' + GLSL_NOISE + HALL_MIST + frag }); }

// Polished marble, laid over the stone material: clouding and veins that belong to each block, a honed face that takes a highlight, grime
// in streaks and at the foot of every wall, and the light of the nearest brazier, warm on the stone and bright where it glances off.
function hallMarble(mat, sc, key) { const f = mat.onBeforeCompile; mat.onBeforeCompile = s => { f(s); s.uniforms.uBz = HALL.bz;
  s.vertexShader = 'varying vec3 vMo;\n' + s.vertexShader.replace('vWP=(modelMatrix*wq).xyz;', `vWP=(modelMatrix*wq).xyz;vMo=vOP*${sc.toFixed(1)};
    #ifdef USE_INSTANCING
    {float id=float(gl_InstanceID);vMo+=vec3(fract(id*.618)*37.,fract(id*.377)*29.,fract(id*.731)*41.);}
    #endif`);
  s.fragmentShader = 'varying vec3 vMo;uniform float uBz[17];float hmK=0.;\n' + s.fragmentShader.replace('diffuseColor.rgb=mix(diffuseColor.rgb,uTint,uTintA);', `hmK=(met<.5&&vGlow<.5&&(lay==6.||lay==10.||lay==0.))?1.:0.;
    if(hmK>0.){vec2 ma=vMo.xy*.4+vMo.z*.35,mb=vMo.zy*.95+vMo.x*.7+5.,mc=vec2((vMo.x+vMo.z)*2.8,vMo.y*.35);float w=vn(ma)*.62+vn(ma*2.1+13.)*.38,w2=vn(mb)*.62+vn(mb*2.1+13.)*.38,v1=abs(fbm(vMo.xy*.5+vMo.zx*.42+w*2.2)-.5),v2=abs(fbm(vMo.yz*1.3+vMo.x*1.1+w2*1.5+9.)-.5),vein=min(1.,smoothstep(.04,0.,v1)*.8+smoothstep(.022,0.,v2)*.45);
      float ny=normalize(inverseTransformDirection(vNormal,viewMatrix)).y,hl=length(vWP.xz),base=hl<29.9?0.:vWP.y<6.4?4.9:6.5,side=1.-abs(ny);
      float gr=smoothstep(1.3,0.,vWP.y-base+(w-.5)*.9)*step(base-.1,vWP.y)*side*.55+smoothstep(.55,.85,vn(mc)*.62+vn(mc*2.1+13.)*.38)*side*.3;
      vec3 c=diffuseColor.rgb*.92*mix(.8,1.1,w)*mix(vec3(1.04,1.,.94),vec3(.93,.98,1.06),w2);c=mix(c,c*vec3(.48,.52,.6),vein*.7);c*=mix(vec3(1.),vec3(.5,.47,.42),gr);diffuseColor.rgb=c;
      rgh=clamp(mix(.14,.36,w2)+vein*.1+gr*.45,.08,1.);dN=dN*.4+vec3(w-.5,0.,w2-.5)*.05;}
    diffuseColor.rgb=mix(diffuseColor.rgb,uTint,uTintA);`)
    .replace('float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);', `float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
    {vec3 nW=inverseTransformDirection(normal,viewMatrix),hV=normalize(cameraPosition-vWP),bp;float a=atan(vWP.x,vWP.z),k=floor(a/.3927+.5),on;
      if(abs(k)>7.5){bp=vec3(vWP.x>0.?7.07:-7.07,8.4,-27.7);on=vWP.x>0.?uBz[8]:uBz[16];}else{bp=vec3(sin(k*.3927)*29.15,7.9,cos(k*.3927)*29.15);on=uBz[int(mod(k+16.,16.)+.5)];}
      vec3 Lv=bp-vWP;float d2=dot(Lv,Lv);Lv*=inversesqrt(d2);float att=on*20./(d2+10.)*(.88+.12*sin(uTime*9.+k*2.)),nl=max(0.,dot(nW,Lv)),gl=1.-roughnessFactor,sp=pow(max(0.,dot(nW,normalize(Lv+hV))),8.+gl*gl*380.)*(.15+gl*gl*7.)*nl;
      totalEmissiveRadiance+=vec3(1.,.5,.17)*att*(diffuseColor.rgb*nl*.85+mix(vec3(.07),diffuseColor.rgb*1.5,metalnessFactor)*sp);}`); }; mat.customProgramCacheKey = () => key; return mat; }
// Flames and their glow: squares that always face you. Each fire is [x, y, z, size].
function hallFlames(list) {
  const Pp = [], C = [], U = [], I = []; list.forEach(([x, y, z, s], i) => { for (const [k, w, h] of [[0, 9 * Math.sqrt(s), 9 * Math.sqrt(s)], [1, 1.5 * s, 2.5 * s]]) { const o = Pp.length / 3; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { Pp.push(x, y + (k ? 0 : .6), z); C.push((a - .5) * w, k ? b * h - .1 : (b - .5) * h, k + i * .37 % 1 * .9); U.push(a, b); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } });
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); fg.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); fg.setIndex(I);
  HALL.fireM ||= hallPic(`varying float vK;void main(){float sd=fract(vK)*9.,x=(vU.x-.5)*2.,y=vU.y;vec3 c;if(vK<1.){float r=length(vU-.5)*2.;c=vec3(1.,.42,.1)*exp(-r*r*5.)*.2*(.85+.15*sin(uTime*11.+sd*7.)+uCheer*.5);}
      else{float n=vn(vec2(x*2.+sd*9.,y*3.-uTime*3.2))*.6+vn(vec2(x*5.-sd,y*7.-uTime*5.5))*.4,w=(1.-y)*(.5+.42*n)*smoothstep(-.02,.12,y),f=smoothstep(w,w*.25,abs(x+(n-.5)*.7*y))*smoothstep(1.,.25,y+n*.35);c=mix(vec3(2.4,.42,.04),vec3(3.6,2.3,.8),f*f)*f;}
      vec3 dv=vW-cameraPosition;gl_FragColor=vec4(c*exp(-dot(dv,dv)*.000022),1.);}`, {}, { clear: 1, add: 1, vert: 'attribute vec3 aC;varying float vK;varying vec2 vU;varying vec3 vW;void main(){vU=uv;vK=aC.z;vW=(modelMatrix*vec4(position,1.)).xyz;vec4 mv=viewMatrix*vec4(vW,1.);mv.xy+=aC.xy;gl_Position=projectionMatrix*mv;}' });
  const fm = new THREE.Mesh(fg, HALL.fireM); fm.frustumCulled = false; return fm;
}
// ---- the colonnade beyond the great arch. All of it is real: four rows of fluted columns under their beams, open to the sky, the moon behind
// them laying their shadows down the floor towards you, a brazier burning every few bays, and the night mist taking the far end of it.
// It costs three draws: the columns (one shape, many places), everything else of stone, and the flames.
function hallColonnade(g) {
  const D = 4.8, N = 64, Z0 = -41.5, XI = 3.6, XO = 6.45, XW = 7.85, ZF = -38.8, PZ = D * 4, ZB = Z0 - D * 1.5, NB = 16, L = N * D + 4, zc = ZF - L / 2, W = '#cfc9be', f = n => n.toFixed(2);
  const col = mergeParts([[new THREE.LatheGeometry([[.98, .45], [1, .6], [.84, .78], [.74, .9], [.75, 4.6], [.63, 12.5], [.72, 12.66], [.66, 12.8], [.96, 13.42], [1, 13.6]].map(p => new THREE.Vector2(...p)), 8), W, { g: .5, m: 'plain' }], [HALL_B, W, { p: [0, .225, 0], s: [2.1, .45, 2.1], m: 'plain' }], [HALL_B, W, { p: [0, 13.9, 0], s: [2.15, .6, 2.15], m: 'plain' }]], 'plain');
  const S = [[new THREE.PlaneGeometry(XW * 2, L).rotateX(-Math.PI / 2), W, { p: [0, 0, zc] }], [HALL_B, W, { p: [0, 8.2, ZF - L], s: [XW * 2, 16.4, .6] }]], fl = [];
  for (const k of [-1, 1]) { S.push([HALL_B, W, { p: [k * (XW + .17), 8.2, zc], s: [.34, 16.4, L] }]); for (const x of [XI, XO]) S.push([HALL_B, W, { p: [k * x, 15.2, zc], s: [1.7, 2, L] }]);
    for (let j = 0; j < NB; j++) { const z = ZB - j * PZ; S.push([HALL_C, '#5a5650', { p: [k * 2.2, .95, z], s: [.11, 1.9, .11] }], [new THREE.LatheGeometry([[.1, 0], [.5, .12], [.72, .5], [.6, .5]].map(p => new THREE.Vector2(...p)), 8), '#c9a04a', { p: [k * 2.2, 1.9, z], g: .25 }], [new THREE.SphereGeometry(1, 6, 3), '#ff9a3a', { p: [k * 2.2, 2.4, z], s: [.56, .14, .56], g: 3 }]); fl.push([k * 2.2, 2.5, z, 1.15]); } }
  for (let i = 0; i < N; i += 2) S.push([HALL_B, W, { p: [0, 15.75, Z0 - i * D], s: [XO * 2, .9, .9] }]);
  const mat = hallPic(`varying vec3 vN,vC,vL;varying float vG;const vec3 MOON=vec3(.224,.431,-.874);
    float rowSh(vec3 p){float s=1.;for(int i=0;i<5;i++){float xr=i==0?-${f(XO)}:i==1?-${f(XI)}:i==2?${f(XI)}:i==3?${f(XO)}:${f(XW)},t=(xr-p.x)/MOON.x;if(t>.9){float y=p.y+t*MOON.y,z=p.z+t*MOON.z,dz=abs(fract((z-(${f(Z0)}))/${f(D)}+.5)-.5)*${f(D)};s*=1.-(i==4?step(y,16.4):max(smoothstep(1.5,.55,dz)*step(y,14.3),smoothstep(13.9,14.3,y)*step(y,16.2)));}}return s;}
    void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 V=normalize(cameraPosition-vW),alb=vC;float rough=.5,flr=step(.9,n.y)*step(vW.y,.05);
      if(vG>.4&&vG<.6&&vL.y>.95&&vL.y<12.45){float a=atan(vL.x,vL.z)*20.;n=normalize(n+vec3(n.z,0.,-n.x)*sin(a)*.5);alb*=.8+.2*cos(a);} /* flutes */
      if(flr>0.){vec2 q=vW.xz/2.4,e=abs(fract(q)-.5);float chk=mod(floor(q.x)+floor(q.y),2.);alb=mix(vec3(.2,.21,.235),vec3(.5,.48,.45),chk)*(.8+.4*vn(vW.xz*.8))*smoothstep(.5,.485,max(e.x,e.y));rough=.22;}
      else alb*=.78+.34*fbm(vec2(vW.x+vW.y*.4,vW.z*.21+vW.y*.3))-.3*smoothstep(1.6,0.,vW.y);
      float met=step(.2,vG)*step(vG,.3);vec3 c=alb*(vec3(.13,.18,.29)*(.5+.5*n.y)+vec3(.5,.64,1.)*max(0.,dot(n,MOON)*.72+.28)*rowSh(vW+n*.05)*(1.-.7*met));
      c+=vec3(.5,.64,1.)*pow(max(0.,dot(n,normalize(MOON+V))),60.)*.5*(1.-flr); /* the moon along the edge of each shaft */
      float kz=clamp(floor((${f(ZB)}-vW.z)/${f(PZ)}),0.,${NB - 2}.);for(int i=0;i<4;i++){float kk=kz+float(i/2);vec3 Lv=vec3(i-i/2*2==0?-2.2:2.2,2.6,${f(ZB)}-kk*${f(PZ)})-vW;float d2=dot(Lv,Lv);Lv*=inversesqrt(d2);
        float att=16./(d2+7.)*(.86+.14*sin(uTime*9.+kk*2.3+float(i))),nl=max(0.,dot(n,Lv)),sp=pow(max(0.,dot(n,normalize(Lv+V))),mix(40.,260.,flr))*mix(1.5,9.,flr);c+=vec3(1.,.5,.17)*att*(alb*nl+mix(vec3(.08),alb*3.,met)*sp*step(0.,nl));}
      if(flr>0.)c=mix(c,vec3(.1,.15,.27),.5*pow(1.-V.y,6.)); /* the far floor takes the colour of the night */
      if(vG>1.)c=vC*vG;float d=length(vW-cameraPosition);gl_FragColor=vec4(mix(c,vec3(.07,.1,.19),1.-exp(-d*d*.000028)),1.);}`, {}, { side: THREE.DoubleSide, vert: `attribute vec3 color;attribute float glow;varying vec2 vU;varying vec3 vW,vN,vC,vL;varying float vG;void main(){vU=vec2(0.);vC=color;vG=glow;vL=position;vN=normal;vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    #endif
    vec4 w=modelMatrix*p;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}` });
  const cm = new THREE.InstancedMesh(col, mat, N * 4), m = new THREE.Matrix4(); let n = 0; for (let i = 0; i < N; i++) for (const x of [-XO, -XI, XI, XO]) cm.setMatrixAt(n++, m.makeTranslation(x, 0, Z0 - i * D)); cm.computeBoundingSphere(); g.add(cm, new THREE.Mesh(mergeParts(S, 'plain'), mat), hallFlames(fl));
}
// ---- the crowd's excitement. k is how much (a murmur .2, a roar 1); p is where it starts, and it spreads out from there raggedly.
// kind is what they do with their voices: nothing for a cheer, 'ooh' for a gasp at a heavy blow or at something great coming down, 'roar' for the win.
function hallCheer(k, p, mute, kind) {
  if (!HALL.on) return; const now = time.value, C = HALL.ch.value, left = c => c.w * Math.max(0, 1 - (now - c.z) / (1 + 2.2 * c.w)), c = left(C[0]) <= left(C[1]) ? C[0] : C[1];
  if (left(c) < k) c.set(p ? p.x : rand(-8, 8), p ? p.z : rand(-8, 8), now, k); if (p && k >= .5) HALL.cheerP.value.copy(p); HALL.t = Math.max(HALL.t, .5 + 1.6 * k); HALL.ck = Math.max(HALL.ck, k); if (!mute) hallVoice(k, kind);
}
// The voice of the crowd is recorded (assets/sfx/crowd*.mp3, loaded with every other effect in js/fx.js), and goes out the way every effect does,
// so the Sound switch silences it. One voice at a time: a cheer waits for the last to pass, a gasp or the roar may come over the top of one.
function hallVoice(k, kind) {
  const c = snd.ctx; if (!c || !snd.on || !snd.out || game.mode === 'pause' || game.mode === 'menu') return; const now = c.currentTime, rank = kind === 'roar' ? 2 : kind === 'ooh' ? 1 : 0, since = now - (HALL.vT ?? -99);
  if (rank < 2 && since < (rank > HALL.vR ? .45 : rank ? 2.6 : k < .36 ? 9 : 2.4)) return; let n = kind === 'roar' ? 'crowdroar' : kind === 'ooh' ? 'crowdooh' : 'crowd' + (1 + (Math.random() * 3 | 0)); if (!rank && n === HALL.vN) n = 'crowd' + (+n[5] % 3 + 1);
  const b = snd.buf[n]; if (!b) return; HALL.vT = now; HALL.vR = rank; HALL.vN = n; HALL.vLog?.push([n, +k.toFixed(2)]);
  try { const s = c.createBufferSource(), a = c.createGain(), rate = rank === 2 ? rand(.97, 1.03) : rand(.92, 1.08), g = (rank === 2 ? .8 : rank ? .4 + .18 * k : .09 + .4 * k * k) * rand(.88, 1.06), T = b.duration / rate; s.buffer = b; s.playbackRate.value = rate;
    a.gain.setValueAtTime(g, now); a.gain.setValueAtTime(g, now + T - .45); a.gain.linearRampToValueAtTime(0, now + T - .03); s.connect(a); a.connect(snd.out); if (snd.wet) { const w = c.createGain(); w.gain.value = .12; a.connect(w); w.connect(snd.wet); } s.start(now); s.stop(now + T); } catch (e) { }
}
// A quiet murmur for as long as the duel is on: one recording, each pass of it faded in under the end of the last so that the join cannot be heard.
// It stops with the Sound switch, on the pause and game-over screens, and on leaving the hall.
const HALL_HUM = [0, 1].map(d => Float32Array.from({ length: 33 }, (_, i) => Math.sin((d ? 1 - i / 32 : i / 32) * Math.PI / 2)));
function hallHum(on) {
  const c = snd.ctx, b = snd.buf.crowdhum; let h = HALL.hum; if (!c) return; const t = c.currentTime;
  if (!on || !snd.on || !snd.out || !b) { if (h) { HALL.hum = null; try { h.g.gain.setTargetAtTime(0, t, .12); for (const s of h.src) s.stop(t + .7); } catch (e) { } } return; }
  try { if (!h) { const g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; g.gain.value = 0; g.gain.setTargetAtTime(.3, t, .6); lp.connect(g); g.connect(snd.out); h = HALL.hum = { g, lp, src: [], next: t }; }
    if (t > h.next - .6) { const X = 2.2, D = b.duration, st = Math.max(t, h.next), s = c.createBufferSource(), e = c.createGain(); s.buffer = b; e.gain.value = 0; e.gain.setValueCurveAtTime(HALL_HUM[0], st, X); e.gain.setValueCurveAtTime(HALL_HUM[1], st + D - X - .05, X); s.connect(e); e.connect(h.lp); s.start(st); s.stop(st + D); h.next = st + D - X - .05; h.src.push(s); if (h.src.length > 3) h.src.shift(); } } catch (e) { }
}

// ---- the colossi. One scanned marble, four gods: each is given his own crown or helm, his own weapon, and a place to sit.
// The figure is cut into blocks when it is made. Whole, the blocks sit where the sculptor left them; struck hard enough, they come away one stage at a time.
const HALL_SEED = [[-.1, .05, .2], [.15, .05, .2], [-.1, .05, -.2], [.15, .05, -.2], [.05, .3, -.28], [.05, .3, -.04], [.05, .2, .24], [.05, .45, .12], [.03, .58, -.13], [.05, .56, -.31], [.02, .72, -.16], [.22, .52, .1], [-.2, .72, -.18], [0, .87, -.17], [-.27, .9, -.13]]; // block 15 is whatever he holds aloft
const HALL_STAGE = [[], [15, 14], [13, 12, 11], [10, 8], [9, 7, 6, 5]], HALL_GODS = [{ n: 'zeus', x: -16.4, z: -44, yaw: .1, S: 29.5, mir: 1 }, { n: 'war', x: 16.4, z: -44, yaw: -.1, S: 29.5 }, { n: 'sea', x: -40, z: 18.3, yaw: 2, S: 27 }, { n: 'sun', x: 40, z: 18.3, yaw: -2, S: 27, mir: 1 }];
function hallAttr(n) { // [shape, colour, how it is set, which block it belongs to], in the measure of the scan: one unit tall, looking along +z, right hand raised at x -.285
  const H = [-.285, .95, -.115], G = '#d8a850', St = '#cfd6e2', M = '#807d78', out = [], add = (g, c, p, s, r, k, o) => out.push([g, c, { p, s, r, ...o }, k]), hair = () => add(geo.ball, M, [0, .872, -.19], [.068, .062, .066], [0, 0, 0], 13, { m: 'plain' });
  const beard = L => { add(geo.ball, M, [0, .8, -.12], [.05, .05, .04], [0, 0, 0], 13, { m: 'plain' }); add(geo.cone, M, [0, .78 - L / 2, -.112], [.042, L, .034], [Math.PI, 0, 0], 13, { m: 'plain' }); for (const s of [-1, 1]) add(geo.ball, M, [s * .03, .775, -.115], [.022, .045, .024], [0, 0, s * .3], 13, { m: 'plain' }); };
  const shaft = (y0, y1) => add(geo.cyl, G, [H[0], (y0 + y1) / 2, H[2]], [.0085, y1 - y0, .0085], [0, 0, 0], 15);
  if (n === 'zeus') { hair(); beard(.11); add(geo.torus, G, [0, .9, -.175], [.064, .064, .09], [Math.PI / 2, 0, 0], 13); let x = H[0], y = .76; [[.03, .13], [-.045, .1], [.04, .13], [-.04, .1], [.03, .12]].forEach(([dx, dy], i) => { const L = Math.hypot(dx, dy); add(geo.box, '#cfe8ff', [x + dx / 2, y + dy / 2, H[2] + .03], [.02 - i * .002, L * 1.08, .02 - i * .002], [0, 0, -Math.atan2(dx, dy)], 15, { g: 3.2, m: 'plain' }); x += dx; y += dy; }); add(geo.spike, '#cfe8ff', [x, y - .01, H[2] + .03], [.016, .07, .016], [0, 0, 0], 15, { g: 3.2, m: 'plain' }); add(geo.spike, '#cfe8ff', [H[0], .77, H[2] + .03], [.016, .07, .016], [Math.PI, 0, 0], 15, { g: 3.2, m: 'plain' }); }
  if (n === 'war') { add(geo.ball, St, [0, .868, -.172], [.071, .074, .082], [0, 0, 0], 13); add(geo.box, St, [0, .835, -.1], [.014, .07, .02], [.15, 0, 0], 13); for (const s of [-1, 1]) add(geo.box, St, [s * .052, .822, -.125], [.016, .075, .06], [0, s * .35, 0], 13); add(geo.cyl, '#9a3028', [0, .925, -.2], [.1, .014, .1], [0, 0, Math.PI / 2], 13, { m: 'cloth' }); add(geo.box, G, [0, .9, -.17], [.02, .02, .17], [0, 0, 0], 13);
    shaft(.03, 1.2); add(geo.spike, St, [H[0], 1.2, H[2]], [.024, .11, .012], [0, 0, 0], 15, { g: .5 }); add(geo.cyl, St, [.285, .27, .13], [.15, .016, .15], [Math.PI / 2, .5, 0], 11); add(geo.torus, M, [.289, .27, .137], [.137, .137, .06], [0, .5, 0], 11, { m: 'plain' }); add(geo.ball, G, [.29, .27, .139], [.04, .04, .028], [0, .5, 0], 11); }
  if (n === 'sea') { hair(); beard(.15); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; add(geo.spike, G, [Math.sin(a) * .058, .9, -.175 + Math.cos(a) * .058], [.013, .06, .013], [Math.cos(a) * .25, 0, -Math.sin(a) * .25], 13); } add(geo.torus, G, [0, .9, -.175], [.058, .058, .1], [Math.PI / 2, 0, 0], 13);
    shaft(.03, 1.1); add(geo.box, G, [H[0], 1.1, H[2]], [.15, .014, .014], [0, 0, 0], 15); for (const s of [-1, 0, 1]) add(geo.spike, '#bff4ea', [H[0] + s * .068, 1.1, H[2]], [.015, s ? .12 : .16, .015], [0, 0, 0], 15, { g: 1.1 }); }
  if (n === 'sun') { hair(); add(geo.ball, G, [0, .85, -.118], [.046, .062, .03], [0, 0, 0], 13); for (let i = 0; i < 11; i++) { const a = (i - 5) * .3; add(geo.spike, '#ffcf6a', [Math.sin(a) * .06, .87 + Math.cos(a) * .06, -.2], [.011, i % 2 ? .085 : .125, .011], [0, 0, -a], 13, { g: 1.3 }); }
    add(geo.ball, '#ffd890', [H[0], 1.045, H[2]], [.05, .05, .05], [0, 0, 0], 15, { g: 4, m: 'plain' }); add(geo.torus, G, [H[0], 1.045, H[2]], [.062, .062, .06], [Math.PI / 2, 0, 0], 15); add(geo.torus, G, [H[0], 1.045, H[2]], [.062, .062, .06], [0, 0, 0], 15); }
  return out;
}
function hallGod(D) {
  if (!HALL.scanG) { const d = HALL.scan, raw = Uint8Array.from(atob(d.base64), c => c.charCodeAt(0)).buffer, q = new Int16Array(raw, 0, d.nv * 3), p = new Float32Array(d.nv * 3); for (let i = 0; i < p.length; i++) p[i] = q[i] / d.q; const g0 = HALL.scanG = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.BufferAttribute(p, 3)); g0.setIndex(new THREE.BufferAttribute(new Uint16Array(raw, d.nv * 6, d.ni), 1)); g0.rotateY(-1.72); }
  const g = HALL.scanG.clone(), N = 16, S = D.S, y0 = HALL.TER, mx = D.mir ? -1 : 1; if (D.mir) { g.scale(-1, 1, 1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } g.computeVertexNormals();
  const parts = [[g, '#807d78', { m: 'plain', rough: .55 }]], ch = [-1]; for (const [gg, c, o, k] of hallAttr(D.n)) { parts.push([gg, c, D.mir ? { ...o, p: [-o.p[0], o.p[1], o.p[2]], r: [o.r[0], -o.r[1], -o.r[2]] } : o]); ch.push(k); }
  const M = mergeParts(parts, 'plain'), pos = M.attributes.position.array, id = new Float32Array(pos.length / 3), C = Array.from({ length: N }, () => v3()), cnt = new Array(N).fill(0), R = new Array(N).fill(0), top = new Array(N).fill(0), seed = HALL_SEED.map(s => v3(s[0] * mx, s[1], s[2])), c = v3(); let o = 0;
  parts.forEach(([gg], pi) => { const m = gg.index ? gg.index.count : gg.attributes.position.count; for (let i = o; i < o + m; i += 3) { let k = ch[pi]; if (k < 0) { c.set((pos[i * 3] + pos[i * 3 + 3] + pos[i * 3 + 6]) / 3, (pos[i * 3 + 1] + pos[i * 3 + 4] + pos[i * 3 + 7]) / 3, (pos[i * 3 + 2] + pos[i * 3 + 5] + pos[i * 3 + 8]) / 3); let best = 1e9; seed.forEach((s, j) => { const dd = s.distanceToSquared(c); if (dd < best) { best = dd; k = j; } }); } for (let j = i; j < i + 3; j++) { id[j] = k; C[k].x += pos[j * 3]; C[k].y += pos[j * 3 + 1]; C[k].z += pos[j * 3 + 2]; cnt[k]++; } } o += m; });
  C.forEach((q, k) => q.multiplyScalar(1 / (cnt[k] || 1))); for (let j = 0; j < id.length; j++) { const k = id[j], q = C[k]; top[k] = Math.max(top[k], pos[j * 3 + 1]); pos[j * 3] -= q.x; pos[j * 3 + 1] -= q.y; pos[j * 3 + 2] -= q.z; R[k] = Math.max(R[k], Math.hypot(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2])); } M.setAttribute('aCh', new THREE.BufferAttribute(id, 1));
  const fx = Math.sin(D.yaw), fz = Math.cos(D.yaw), U = { ch: { value: new Float32Array(N * 16) }, cc: { value: new Float32Array(N * 3) }, up: { value: new THREE.Vector4(fx, fz, y0, 1) } }; C.forEach((q, k) => q.toArray(U.cc.value, k * 3));
  const mat = creatureMat({ tile: .5, bump: .8, rim: .45, env: .6, side: THREE.DoubleSide }), f = mat.onBeforeCompile; mat.onBeforeCompile = s => { f(s); s.uniforms.uCh = U.ch; s.uniforms.uCc = U.cc; s.uniforms.uUp = U.up;
    s.vertexShader = `uniform mat4 uCh[${N}];uniform vec3 uCc[${N}];attribute float aCh;\n` + s.vertexShader.replace('#include <defaultnormal_vertex>', 'objectNormal=mat3(uCh[int(aCh+.5)])*objectNormal;\n#include <defaultnormal_vertex>').replace('vec4 wq=vec4(transformed,1.);', 'vOP=position+uCc[int(aCh+.5)];transformed=(uCh[int(aCh+.5)]*vec4(transformed,1.)).xyz;\nvec4 wq=vec4(transformed,1.);');
    s.fragmentShader = 'uniform vec4 uUp;\n' + s.fragmentShader.replace('totalEmissiveRadiance+=vColor*(vGlow', '{vec3 nW=inverseTransformDirection(normal,viewMatrix);float hh=clamp((vWP.y-uUp.z)/26.,0.,1.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.46,.15)*uUp.w*(max(0.,dot(nW,normalize(vec3(uUp.x*.7,-.8,uUp.y*.7))))*.5+.04)*(1.-hh)*(1.-hh)*(.9+.1*sin(uTime*9.+vWP.x))+diffuseColor.rgb*vec3(.5,.62,.9)*.4*max(0.,dot(nW,normalize(vec3(uUp.x*.7+uUp.y*.45,.5,uUp.y*.7-uUp.x*.45))));}\ntotalEmissiveRadiance+=vColor*(vGlow'); }; hallMarble(mat, 28, 'hallgod');
  const mesh = new THREE.Mesh(M, mat); mesh.frustumCulled = false; HALL.g.add(mesh);
  const k = { cap: N, n: 0, use: [], m: { setMatrixAt: (i, m) => m.toArray(U.ch.value, i * 16), instanceMatrix: {} } }, B = [], P = [];
  for (let i = 0; i < N; i++) { const q = C[i], lx = q.x * S, lz = q.z * S, b = body(k, { x: D.x + lx * fz + lz * fx, y: y0 + q.y * S, z: D.z - lx * fx + lz * fz, ry: D.yaw, s: S, r: i === 15 ? 1.5 : clamp(R[i] * S * .5, .8, 4.2), lay: i === 15 && (D.n === 'war' || D.n === 'sea') }); B.push(b); b.fixed = 1; b.god = 1; b.top = y0 + top[i] * S; if (cnt[i]) P.push(b); else { b.gone = 1; show3(b); } }
  const G = { D, mesh, mat, U, B, st: 0, fl: 0, next: 3, hand: v3(D.x + (-.285 * mx * fz - .115 * fx) * S, y0 + .95 * S, D.z + (.285 * mx * fx - .115 * fz) * S) }; HALL.gods.push(G);
  G.prop = prop('hgod', D.x, D.z, { y: y0, r: .22 * S, h: S * .95, hp: 150, hall: 1, parts: P, god: G }); { const L = Math.hypot(D.x, D.z) / 31.5; prop('hfoot', D.x / L, D.z / L, { y: 0, r: 2.6, h: 9, hp: 1e9, hall: 1, parts: [], link: G.prop }); } return G; // the second is the ground at his feet: a great blow there shakes him too
}
function hallGods() {
  if (HALL.gods.length || !HALL.scan || !HALL.on || !HALL.own) return; const p0 = props.length, b0 = bodies.length; for (const D of HALL_GODS) hallGod(D);
  HALL.own.props.push(...props.slice(p0)); HALL.own.bodies.push(...bodies.slice(b0));
}
// A god is struck. Stage by stage: first cracks, and the thing in his raised hand; then head and arms; then the trunk; then all but the throne.
function hallGodHit(g, dmg, from) {
  const G = g.god, f = g.hp / g.max, st = g.hp <= 0 ? 4 : f < .25 ? 3 : f < .5 ? 2 : f < .75 ? 1 : 0, D = G.D, R = Math.hypot(D.x, D.z), ix = -D.x / R, iz = -D.z / R;
  if (dmg > 5) { hallV.set(g.x + ix * g.r, clamp(from.y || 0, g.y + 2, g.y + g.h * .6), g.z + iz * g.r); chunks(hallV, 3, .5, 'stone', HALL_M, { x: g.x, z: g.z }, 7); smoke(hallV, 2, DUST, 2.5, 1.2); }
  while (G.st < st) { G.st++; if (G.st === 1) for (const b of G.B) if (b.fixed && !b.gone) { b.q.multiply(tmpQ.setFromEuler(new THREE.Euler(rand(-.022, .022), rand(-.022, .022), rand(-.022, .022)))); b.p.x += rand(-.12, .12); b.p.z += rand(-.12, .12); show3(b); }
    for (const i of HALL_STAGE[G.st]) { const b = G.B[i]; if (!b.fixed || b.gone) continue; b.fixed = 0; const L = Math.hypot(b.p.x, b.p.z), v = (L - rand(15, 27)) / Math.sqrt(2 * Math.max(4, b.p.y - 2) / 17); wake(b, ix * v + rand(-2, 2), rand(0, 3), iz * v + rand(-2, 2)); smoke(b.p, 3, DUST, 4 + b.r, 1.6); chunks(b.p, 2, .55, 'stone', HALL_M, { x: g.x, z: g.z }, 9); }
    boom(.4 + .2 * G.st); shake(.2 + .12 * G.st); hallCheer(1, hallQ.set(g.x * .7, 3, g.z * .7), 0, 'ooh'); let h = 1; for (const b of g.parts) if (b.fixed) h = Math.max(h, b.top - g.y); g.h = h; }
  if (g.hp <= 0 && !g.dead) { g.dead = 1; game.broken = (game.broken || 0) + 1; }
}
// Anything else of the hall is struck: a length of wall, a pier or a pylon sheds its upper blocks as it weakens; a banner burns, or is torn down.
function hallHit(g, dmg, from, sch) {
  if (g.type === 'hgod') return hallGodHit(g, dmg, from); if (g.type === 'hfoot') { const q = g.link; if (!q.dead) { q.hp -= dmg * .6; hallGodHit(q, dmg, from); } return; } if (g.dead) return;
  if (g.type === 'hbanner') { g.dead = 1; if (sch === 'fire' || sch === 'storm') { g.burn = 1; HALL.burn.push(g); } else { g.parts[0].fixed = 0; loosen(g.parts[0], hallQ.set(g.x * 1.3, 0, g.z * 1.3), 2.5); } return; }
  const n = g.parts.length, keep = g.hp > 0 ? Math.ceil(n * (.25 + .75 * g.hp / g.max)) : 0, out = hallQ.set(g.x * 1.3, from.y || 1, g.z * 1.3); let k = 0; for (const b of g.parts) if (b.fixed) k++;
  hallV.set(g.x * .975, clamp(from.y || 1, g.y + .4, g.y + g.h), g.z * .975); if (dmg > 5) { chunks(hallV, 2, .2, 'stone', HALL_M, out, 4); smoke(hallV, 1, DUST, .8, .8); }
  for (let i = n - 1; i >= 0 && k > keep; i--) { const b = g.parts[i]; if (b.fixed) { loosen(b, out, 3.2); k--; smoke(b.p, 2, DUST, 1.4, 1); } }
  g.h = .2; for (const b of g.parts) if (b.fixed) g.h = Math.max(g.h, b.top); if (g.type === 'hpylon') for (const q of g.kids) if (!q.dead && g.h < q.y + q.h) { q.dead = 1; q.parts[0].fixed = 0; loosen(q.parts[0], out, 2); } if (g.hp > 0) return;
  g.dead = 1; game.broken = (game.broken || 0) + 1; chunks(hallV, 7, .36, 'stone', HALL_M, out, 5); smoke(hallV, 6, DUST, 2.2, 1.5); boom(.35); shake(.2); hallCheer(.75, hallV.set(g.x, 3, g.z), 0, g.type === 'hpylon' ? 'ooh' : 0);
  for (const q of g.kids || []) if (!q.dead) { q.dead = 1; q.parts[0].fixed = 0; loosen(q.parts[0], out, 2); } for (const m of HALL.folk) if (m.seg === g) m.drop = 1;
}

// ---- the floor. The painting of the rune floor is laid over some thousand flagstones: rings of them, each cut a little unevenly, each keeping
// its own piece of the picture, so that the floor reads as one painting until it is struck. All of them are one shape and one draw. What has
// become of each stone (how badly cracked, or broken out) is a texel in a small picture the shader reads: a cracked stone darkens along its
// cracks, its runes go out and it tips in its bed; a stone broken out is gone, and its pieces fly as rubble (hallFloorHit). Under the stones
// lies a bed of earth and broken footing, a second shape that is only drawn once something is broken: where a stone is out it is dug down,
// deeper for a heavier blow, never past .6 m, and what walks or rolls there goes down into the hole with it (hallDip).
const HALL_FR = 28.38, HALL_FN = 160, HALL_FS = 58 / (HALL_FN - 1), HALL_FC = ['#8d877b', '#7c766b', '#9a9386', '#6f6a61'];
function hallFloor(g) {
  const RN = 19, W = HALL_FR / RN, rad = (k, a) => k === 0 ? 0 : k === RN ? HALL_FR : k * W + .13 * Math.sin(a * 7 + k * 2.4) + .09 * Math.sin(a * 13 + k * 5.1), pt = (k, a) => { const r = rad(k, a); return [Math.sin(a) * r, Math.cos(a) * r]; }, E = [], base = [];
  let n = 0; for (let k = 0; k < RN; k++) { const m = k ? Math.round(TAU * (k + .5) * W / 1.6) : 5, off = hash2(k, 1.7), e = []; for (let j = 0; j < m; j++) e.push((j + off + (hash2(k * 3.1, j + 9) - .5) * .3) / m * TAU % TAU); e.sort((a, b) => a - b); E.push(e); base.push(n); n += m; }
  const Pp = [], Nn = [], Uu = [], T = [], Ee = [], cx = new Float32Array(n), cz = new Float32Array(n), put = (x, y, z, nx, ny, nz, id, e, tx, tz) => { Pp.push(x, y, z); Nn.push(nx, ny, nz); Uu.push(x / 59.8 + .5, -z / 59.8 + .5); T.push(tx, tz, id); Ee.push(e); };
  const wall = (a, b, ox, oz, y0, y1, id, tx, tz) => { let nx = b[1] - a[1], nz = a[0] - b[0]; const L = Math.hypot(nx, nz) || 1, fl = nx * ((a[0] + b[0]) / 2 - ox) + nz * ((a[1] + b[1]) / 2 - oz) < 0; nx /= L; nz /= L; if (fl) { nx = -nx; nz = -nz; } const q = fl ? [b, a] : [a, b]; /* seen from outside, the two ends run so that the face is wound towards you */
    for (const [p, y] of [[q[0], y0], [q[0], y1], [q[1], y1], [q[0], y0], [q[1], y1], [q[1], y0]]) put(p[0], y, p[1], nx, 0, nz, id, -1, tx, tz); };
  for (let k = 0; k < RN; k++) { const e = E[k], m = e.length, uni = q => [...(q > 0 ? E[q - 1] : []), ...(q < RN ? E[q] : [])]; for (let j = 0; j < m; j++) { const a0 = e[j], span = ((e[(j + 1) % m] - a0) % TAU + TAU) % TAU, o = a => ((a - a0) % TAU + TAU) % TAU, edge = q => q === 0 ? [[0, 0]] : uni(q).filter(a => o(a) <= span + 1e-9).sort((a, b) => o(a) - o(b)).map(a => pt(q, a)), P = [...edge(k), ...edge(k + 1).reverse()], id = base[k] + j;
      let x = 0, z = 0; for (const p of P) { x += p[0]; z += p[1]; } x /= P.length; z /= P.length; cx[id] = x; cz[id] = z;
      P.forEach((p, i) => { const q = P[(i + 1) % P.length], up = (p[1] - z) * (q[0] - x) - (p[0] - x) * (q[1] - z) > 0, [b, c] = up ? [p, q] : [q, p]; put(x, 0, z, 0, 1, 0, id, 1, x, z); put(b[0], 0, b[1], 0, 1, 0, id, 0, x, z); put(c[0], 0, c[1], 0, 1, 0, id, 0, x, z); wall(p, q, x, z, -.28, 0, id, x, z); }); } }
  for (let i = 0; i < 96; i++) { const a = i / 96 * TAU, b = (i + 1) / 96 * TAU, q = (r, t) => [Math.sin(t) * r, Math.cos(t) * r], p0 = q(28.2, a), p1 = q(28.2, b), p2 = q(29.9, b), p3 = q(29.9, a); for (const p of [p0, p1, p2, p0, p2, p3]) put(p[0], -.012, p[1], 0, 1, 0, n, .5, 0, 0); wall(p0, p1, p0[0] * 2, p0[1] * 2, -1.9, -.012, n, 0, 0); } /* under the ring wall the floor is one piece, and stands */
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(Uu, 2)); ge.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3)); ge.setAttribute('aE', new THREE.Float32BufferAttribute(Ee, 1));
  const data = new Uint8Array(64 * 64 * 4), tex = new THREE.DataTexture(data, 64, 64); tex.needsUpdate = true;
  const fm = new THREE.MeshStandardMaterial({ map: hallTex('floor'), roughness: .6, metalness: 0, envMapIntensity: .8 });
  fm.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: time, uCheer: HALL.cheer, uMark: markU.uMark, uMarkC: markU.uMarkC, uQuake: markU.uQuake, uAlb: { value: albTex }, uSt: { value: tex } });
    s.vertexShader = 'varying vec3 vWP,vFl;attribute vec3 aT;attribute float aE;uniform highp sampler2D uSt;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      {int ti=int(aT.z+.5);vec4 st=texelFetch(uSt,ivec2(ti&63,ti>>6),0);float hh=fract(aT.z*.618)*6.283;vFl=vec3(st.r,aE,fract(aT.z*.377));
      if(st.g>.5)transformed=vec3(0.,-90.,0.);else transformed.y+=st.r*(dot(transformed.xz-aT.xy,vec2(cos(hh),sin(hh)))*.1-.05*vFl.z);}
      vWP=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = 'varying vec3 vWP,vFl;uniform float uTime,uCheer;uniform highp sampler2DArray uAlb;vec3 fc;float rn,hLn=0.;vec4 mk;float hcr(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),h=fract(sin(vec2(dot(i+o,vec2(127.1,311.7)),dot(i+o,vec2(269.5,183.3))))*43758.5453);float d=length(o+h-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}\n' + GLSL_NOISE + GLSL_MARK + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      fc=diffuseColor.rgb;{float hi=max(fc.r,max(fc.g,fc.b)),sat=hi-min(fc.r,min(fc.g,fc.b));rn=smoothstep(.05,.17,sat)*smoothstep(.16,.4,hi);}
      diffuseColor.rgb*=mix(vec3(1.),texture(uAlb,vec3(vWP.xz*.45,10.)).rgb*6.4,.4*(1.-rn))*1.05;
      if(vFl.y<-.5){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.58,.53),.7)*(.62+.6*fbm(vec2(vWP.x+vWP.z,vWP.y*5.)*2.))*smoothstep(-.42,-.04,vWP.y);rn=0.;} /* the cut side of a stone */
      else if(vFl.x>.003){float ck=vFl.x,ln=max(smoothstep(.035+.06*ck,.008,hcr(vWP.xz*1.25+vFl.z*9.)),smoothstep(.45,.8,ck)*smoothstep(.07,.01,hcr(vWP.zx*2.7+vFl.z*5.))),ed=smoothstep(.1,.02,vFl.y)*min(1.,ck*3.);
        diffuseColor.rgb*=(1.-.9*ln*min(1.,ck*2.5))*(1.-.7*ed)*(1.-.3*ck);rn*=(1.-.9*ck)*(1.-ln);hLn=ln*min(1.,ck*2.5)*.8+ed*.5;}
      mk=markAt(vWP.xz);{float nn=fbm(vWP.xz*2.3);diffuseColor.rgb*=mix(1.,.1,smoothstep(.12,.55,mk.r+(nn-.5)*.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.82,.9),smoothstep(.15,.6,mk.g+(nn-.5)*.5)*.8);diffuseColor.rgb*=1.-.45*smoothstep(.1,.6,mk.b);}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=fc*rn*(.42+.16*sin(uTime*1.4-length(vWP.xz)*.3)+2.2*uCheer)*(1.-smoothstep(.12,.55,mk.r));').replace('#include <opaque_fragment>', 'outgoingLight*=1.-hLn;\n#include <opaque_fragment>'); }; fm.customProgramCacheKey = () => 'hallfloor';
  const f = new THREE.Mesh(ge, fm); f.receiveShadow = true; f.frustumCulled = false; g.add(f);
  // the bed under the stones: a lattice of heights, one point every .46 m
  const N = HALL_FN, sp = new Float32Array(N * N * 3), nt = new Int16Array(N * N), I = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i, x = -29 + i * HALL_FS, z = -29 + j * HALL_FS, r = Math.hypot(x, z), a = (Math.atan2(x, z) + TAU) % TAU; sp[q * 3] = x; sp[q * 3 + 1] = -.21; sp[q * 3 + 2] = z;
    let k = clamp(Math.floor(r / W), 0, RN - 1); if (k > 0 && r < rad(k, a)) k--; else if (k < RN - 1 && r >= rad(k + 1, a)) k++; const e = E[k]; let m = e.length - 1; for (let u = 0; u < e.length; u++) if (e[u] <= a) m = u; nt[q] = r < HALL_FR ? base[k] + m : -1;
    if (i < N - 1 && j < N - 1 && Math.hypot(x + HALL_FS / 2, z + HALL_FS / 2) < 28.7) I.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); }
  const sg = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(sp, 3); pos.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('position', pos); const ao = new THREE.BufferAttribute(new Float32Array(N * N).fill(1), 1); ao.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('aO', ao); sg.setIndex(I);
  const sm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .96, metalness: 0, flatShading: true, envMapIntensity: .15 });
  sm.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: time, uMark: markU.uMark, uMarkC: markU.uMarkC, uQuake: markU.uQuake, uAlb: { value: albTex } });
    s.vertexShader = 'varying vec3 vWP;varying float vAo;attribute float aO;\n' + GLSL_MARK + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y-=markAt(position.xz).a*' + MARK.D.toFixed(2) + '*(1.-aO);vWP=(modelMatrix*vec4(transformed,1.)).xyz;vAo=aO;'); /* craters: the same depths the open ground keeps (crater, js/breakables.js), wherever the stones are gone */
    s.fragmentShader = 'varying vec3 vWP;varying float vAo;uniform highp sampler2DArray uAlb;uniform float uTime;vec4 hMk;\n' + GLSL_NOISE + GLSL_MARK + s.fragmentShader.replace('#include <map_fragment>', `{vec2 q=vWP.xz+vWP.y*vec2(.6,.45);float nn=fbm(q*.8),dp=-vWP.y+(nn-.5)*.3,k1=smoothstep(.4,.62,dp),k2=smoothstep(.95,1.3,dp),bl=smoothstep(.42,.6,fbm(q*1.9+40.));
      vec3 fo=texture(uAlb,vec3(q*.5,0.)).rgb*vec3(1.25,1.2,1.1)*mix(.75,1.25,bl),so=texture(uAlb,vec3(q*.42,5.)).rgb*vec3(1.,.78,.55),ro=texture(uAlb,vec3(q*.3,13.)).rgb*vec3(.9,.86,.8),c=mix(mix(fo,so,k1),mix(so,ro,.35+.65*bl),k2)*1.9*mix(.7,1.15,nn); /* broken footing, then earth, then rock */
      c*=mix(1.,.42,clamp((dp-.25)/1.2,0.,1.))*(1.-.7*smoothstep(.1,.9,vAo));hMk=markAt(vWP.xz);c*=mix(1.,.2,smoothstep(.12,.55,hMk.r+(nn-.5)*.4));c=mix(c,vec3(.6,.72,.8),smoothstep(.15,.6,hMk.g)*.6);diffuseColor.rgb=c;}`)
      .replace('#include <emissivemap_fragment>', '{float eb=smoothstep(.76,.97,hMk.r)*smoothstep(.45,.7,vn(vWP.xz*3.1+vec2(0.,uTime*.25)));totalEmissiveRadiance+=vec3(1.6,.42,.06)*eb*(.7+.3*sin(uTime*5.+vWP.x*7.+vWP.z*5.))*(1.-vAo);}') /* embers, while the burn is fresh */
      .replace('#include <opaque_fragment>', 'outgoingLight=totalDiffuse+totalSpecular*.1+totalEmissiveRadiance;\n#include <opaque_fragment>'); }; sm.customProgramCacheKey = () => 'hallbed';
  const sub = new THREE.Mesh(sg, sm); sub.receiveShadow = true; sub.frustumCulled = false; sub.visible = false; g.add(sub);
  HALL.fl = { n, cx, cz, hp: new Float32Array(n), max: Float32Array.from({ length: n }, (_, i) => 22 + 10 * hash2(i, 3.3)), out: new Uint8Array(n), dep: new Float32Array(n), data, tex, nt, pos, ao, sub, w: new Float32Array(N * N), wr: new Float32Array(N * N), nb: 0, kS: null }; HALL.fl.hp.set(HALL.fl.max);
}
// How far below the floor you stand here: nothing, until the stones are broken out; then the bed under them, and under that whatever craters have been dug
// (the same record of craters the open ground keeps: 1.6 m of depth in the alpha of the marks, never deeper than about a metre).
function hallDip(x, z) { const F = HALL.fl; if (!F || !F.nb) return 0; const N = HALL_FN, u = (x + 29) / HALL_FS, v = (z + 29) / HALL_FS; if (!(u >= 0 && v >= 0 && u < N - 1 && v < N - 1)) return 0; const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i, W = F.w, A = F.ao.array, c = markAt(x, z, 3); return (W[k] * (1 - f) + W[k + 1] * f) * (1 - g) + (W[k + N] * (1 - f) + W[k + N + 1] * f) * g - (c ? c * MARK.D * (1 - ((A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + N] * (1 - f) + A[k + N + 1] * f) * g)) : 0); }
HALL.dip = hallDip;
// The bed is dug again wherever stones have just gone, and the height you walk at is taken from it, smoothed, so that you step down into a hole and not off a cliff.
function hallFloorGrid(x0, z0, x1, z1) {
  const F = HALL.fl, N = HALL_FN, q = v => clamp(Math.floor((v + 29) / HALL_FS), 0, N - 1), i0 = q(x0), i1 = q(x1) + 1, j0 = q(z0), j1 = q(z1) + 1, a = F.pos.array, c = v => clamp(v, 0, N - 1);
  for (let j = j0; j <= Math.min(N - 1, j1); j++) for (let i = i0; i <= Math.min(N - 1, i1); i++) { const k = j * N + i, t = F.nt[k], o = t >= 0 && F.out[t]; F.wr[k] = o ? -F.dep[t] * .92 : 0; a[k * 3 + 1] = o ? -F.dep[t] * (.72 + .4 * noise2(i * .37 + 5, j * .37 + 9) + .14 * hash2(i * 1.3, j * 1.7)) : -.21; }
  for (let j = c(j0 - 1); j <= c(j1 + 1); j++) for (let i = c(i0 - 1); i <= c(i1 + 1); i++) { let s = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const t = F.nt[c(j + v) * N + c(i + u)]; if (!(t >= 0 && F.out[t])) s++; } F.ao.array[j * N + i] = s / 9; } F.ao.needsUpdate = true; /* dark under the lip of the stones still standing */
  for (let j = c(j0 - 1); j <= c(j1 + 1); j++) for (let i = c(i0 - 1); i <= c(i1 + 1); i++) { let s = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) s += F.wr[c(j + v) * N + c(i + u)]; F.w[j * N + i] = s / 9; }
  F.pos.needsUpdate = true; F.sub.visible = F.nb > 0;
}
// A blow lands on the floor, or near enough above it. Each stone takes what reaches it: it cracks, and when it has taken all it can it is broken out.
// A bolt cracks a stone or two and a few more break one out; a great spell tears out everything under it at once. Only some of the stones torn out
// by one blow are thrown as slabs: there is a limit to how much loose stone the hall keeps (the oldest pieces go first).
function hallFloorHit(p, r, sch, dmg) {
  const F = HALL.fl; if (!F || !F.kS || !(dmg > 2)) return; const px = p.x, pz = p.z, py = Math.max(0, p.y || 0), R = r + .7; if (py >= R || Math.hypot(px, pz) - R > HALL_FR) return;
  const d0 = dmg * (TOUGH[sch] || 1), R2 = R * R, D = F.data, list = []; let ch = 0, deep = 0;
  for (let i = 0; i < F.n; i++) { const dx = F.cx[i] - px, dz = F.cz[i] - pz, q = (dx * dx + dz * dz + py * py) / R2; if (q >= 1) continue; const d = d0 * (1 - .8 * q);
    if (F.out[i]) { if (d > 12 && F.dep[i] < .55) { F.dep[i] = Math.min(.56, F.dep[i] + d * .0012); deep = 1; } continue; }
    F.hp[i] -= d; ch = 1; if (F.hp[i] <= 0) { F.out[i] = 1; F.nb++; D[i * 4 + 1] = 255; F.dep[i] = clamp(.24 + .0035 * d + .1 * hash2(i, 5.1), .24, .56); list.push(i); } else { const c = 1.25 * (1 - F.hp[i] / F.max[i]); if (c > .1) D[i * 4] = Math.min(255, c * 255); } }
  if (ch || deep) hallFloorSpill(list, px, pz, R, d0, deep);
}
// Stones have just gone: dig the bed where they lay, and throw some of them.
function hallFloorSpill(list, px, pz, R, d0, deep) {
  const F = HALL.fl; F.tex.needsUpdate = true; const n = list.length, pw = 2 + Math.min(7, d0 * .07); if (n || deep) hallFloorGrid(px - R - 1.6, pz - R - 1.6, px + R + 1.6, pz + R + 1.6);
  for (let j = 0, m = Math.min(n, 9); j < m; j++) { const i = list[j * n / m | 0], x = F.cx[i], z = F.cz[i], dx = x - px, dz = z - pz, L = Math.hypot(dx, dz) || 1;
    for (let u = 0; u < 2; u++) { const s = rand(.42, .72), kk = F.kS[(i + u) % 2], b = body((kk.m.visible = true, kk), { x: x + rand(-.4, .4), y: .12, z: z + rand(-.4, .4), ry: rand(TAU), rx: rand(-.3, .3), s: [s, rand(.15, .21), s * rand(.7, 1)], r: .13, c: pick(HALL_FC), chip: 1 }); b.flr = 1; wake(b, dx / L * pw * rand(.3, 1) + rand(-1, 1), pw * rand(.6, 1.3), dz / L * pw * rand(.3, 1) + rand(-1, 1)); }
    if (j < 5) smoke(hallW.set(x, .1, z), 1, DUST, 1.3, 1); }
  const L = Math.hypot(px, pz), k = L > 27 ? 27 / L : 1; hallW.set(px * k, .15, pz * k); if (n) { chunks(hallW, Math.min(8, 2 + n), .2, 'stone', HALL_FC, null, 3 + Math.min(5, d0 * .05)); sfx('stone', Math.min(.7, .25 + n * .05), hallW); } else if (d0 > 6) chunks(hallW, 1, .1, 'stone', HALL_FC, null, 3);
  if (n >= 10) { shake(.2); if (time.value - (F.ooh ?? -9) > 3) { F.ooh = time.value; hallCheer(.8, hallW, 0, 'ooh'); } }
}
// A crater has just been dug (crater, js/breakables.js, the same call and the same depths as on the open ground). No stone stays over a crater:
// every flagstone it reaches is broken out, and those round its rim are cracked and tipped.
function hallCrater(x, z, r) {
  const F = HALL.fl; if (!F || !F.kS) return; const R = r * 1.3 + 1, D = F.data, list = []; let ch = 0;
  for (let i = 0; i < F.n; i++) { const cx = F.cx[i], cz = F.cz[i], dx = cx - x, dz = cz - z, q = dx * dx + dz * dz; if (q > R * R || F.out[i]) continue; const c = Math.max(markAt(cx, cz, 3), markAt(cx + .5, cz, 3), markAt(cx - .5, cz, 3), markAt(cx, cz + .5, 3), markAt(cx, cz - .5, 3)) * MARK.D;
    if (c > .07) { F.out[i] = 1; F.nb++; F.hp[i] = 0; D[i * 4 + 1] = 255; F.dep[i] = .24 + .1 * hash2(i, 5.1); list.push(i); ch = 1; } else if (q < R * R * .8) { const k = Math.min(255, 150 + 90 * hash2(i, 2.2)); if (D[i * 4] < k) { D[i * 4] = k; F.hp[i] = Math.min(F.hp[i], F.max[i] * .35); ch = 1; } } }
  if (ch) hallFloorSpill(list, x, z, R, 60, 0); else hallFloorGrid(x, z, x, z); /* the bed is drawn from now on, even if nothing new broke */
}
function hallFloorMend() { const F = HALL.fl; if (!F) return; F.hp.set(F.max); F.out.fill(0); F.dep.fill(0); F.data.fill(0); F.tex.needsUpdate = true; F.nb = 0; F.w.fill(0); F.wr.fill(0); const a = F.pos.array; for (let k = 1; k < a.length; k += 3) a[k] = -.21; F.pos.needsUpdate = true; F.ao.array.fill(1); F.ao.needsUpdate = true; F.sub.visible = false; for (const k of F.kS || []) { k.n = 0; k.use.length = 0; k.m.visible = false; } }

function buildHall() {
  const G = HALL.GATE, g = HALL.g = new THREE.Group(), S = [], [M0, M1, M2, M3] = HALL_M, at = (a, r, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r], inArc = d => HALL_ARCS.some(([a, b]) => { const q = (d % TAU + TAU) % TAU; return q > a + .03 && q < b - .03; }), W0 = HALL.WALK, T0 = HALL.TER, top = W0 + 6 * HALL_STEP;
  hallFloor(g); // the painted flagstones, every one of which can be broken out
  // ---- stone that stands whatever happens: the road and the tunnel of the gate, the core behind the ring wall, the steps of the tiers, the terraces of the gods
  const P = { m: 'plain', rough: .5 }; S.push([new THREE.PlaneGeometry(22, 30).rotateX(-Math.PI / 2), '#8a857b', { p: [0, -.02, -41], m: 'slab', rough: .55 }]);
  S.push(...hallRing([[28.6, .34], [28.38, .3], [28.38, 0]], M1, P), ...hallRing([[29.86, 0], [29.86, W0]], M3, { m: 'stone' }), ...hallRing([[29.86, W0], [31.4, W0]], M2, P));
  for (const [d0, d1] of HALL_ARCS) { for (let k = 0; k < 6; k++) S.push(...hallRing([[31.4 + .7 * k, W0 + (k + 1) * HALL_STEP], [32.1 + .7 * k, W0 + (k + 1) * HALL_STEP]], k % 2 ? M1 : M2, P, d0, d1)); S.push(...hallRing([[35.6, top], [37.2, top]], M1, P, d0, d1), ...hallRing([[37.25, 20], [36.5, 20.3], [36.5, 20.75], [36.15, 20.9], [36.15, 21.2], [36.85, 21.2], [36.85, 22], [37.4, 22]], [M0, M1], P, d0, d1));
 }
  for (const [d0, d1] of [[G - .05, .66], [-.66, .05 - G], [1.74, 2.26], [-2.26, -1.74]]) S.push(...hallRing([[29.86, W0], [29.86, T0]], M2, P, d0, d1), ...hallRing([[29.86, T0], [61, T0]], M2, { m: 'slab', rough: .6 }, d0, d1));
  // the arcade: a column standing clear of the wall before every painted one, and above them a cornice and parapet of real stone against the sky
  for (let n = 0; n < 22; n++) for (const c of [.1, .365, .635, .895]) { const d = (n + c - .5) / 21 * 5.783; if (!inArc(d) || !inArc(d - .05) || !inArc(d + .05)) continue;
    S.push(...hallPut([[HALL_B, M0, { p: [0, top + .52, 0], s: [1, 1.05, 1], ...P }], [HALL_C, M0, { p: [0, top + 3.8, 0], s: [.3, 5.5, .3], ...P }], [HALL_B, M0, { p: [0, top + 6.72, 0], s: [.8, .34, .8] }], [HALL_B, M1, { p: [0, top + 7.35, .1], s: [.9, .95, 1] }], [HALL_B, M0, { p: [0, 21.75, .15], s: [.8, 1.3, .8], ...P }]], ...at(Math.PI + d, 36.6), Math.PI + d)); }
  // the great arch: wing walls out to the ring wall, four columns before its face, and its cornice
  for (const k of [1, -1]) { const a = Math.PI + k * G; S.push(...hallPut([...[0, 1, 2, 3, 4].map(i => [HALL_B, i % 2 ? M0 : M1, { p: [0, 1.6 + i * 1.1, -.4], s: [i % 2 ? 1.42 : 1.5, 1.1, i % 2 ? 8.72 : 8.8], m: 'plain', rough: .5 }]), [HALL_B, M0, { p: [0, 6.75, -.4], s: [1.9, .5, 9.2] }], [HALL_B, M0, { p: [0, .5, -.4], s: [1.8, 1, 9.1] }]], ...at(a, 33.6), a));
    for (const x of [.078, .255]) S.push(...hallPut([[HALL_B, M0, { p: [0, .7, 0], s: [1.5, 1.4, 1.5], ...P }], [HALL_C, M0, { p: [0, 5.45, 0], s: [.43, 8.1, .43], ...P }], [HALL_B, M0, { p: [0, 9.7, 0], s: [1.15, .4, 1.15] }], [HALL_C, '#d8a850', { p: [0, 9.32, 0], s: [.48, .2, .48] }], [HALL_C, '#d8a850', { p: [0, 1.52, 0], s: [.5, .16, .5] }]], k * (.5 - x) * 16.4, 0, -36.2));
    S.push([HALL_B, M0, { p: [k * 5.5, 10.15, -36.5], s: [5.3, .5, 1.5], ...P }]); }
  S.push([HALL_B, M0, { p: [0, 17.95, -36.7], s: [16.9, .55, 1.5], ...P }]);
  // the face of the great arch, cut from one slab: the opening, a deep niche either side with a gilded urn standing in it, a keystone and two gilded wreaths above
  { const sh = new THREE.Shape(), niche = x => { const h = new THREE.Path(); h.moveTo(x - .95, 2.6); h.lineTo(x - .95, 7); h.absarc(x, 7, .95, Math.PI, 0, true); h.lineTo(x + .95, 2.6); h.closePath(); sh.holes.push(h); };
    sh.moveTo(-8.2, 0); sh.lineTo(-3.05, 0); sh.lineTo(-3.05, 11.98); sh.absarc(0, 11.98, 3.05, Math.PI, 0, true); sh.lineTo(3.05, 0); sh.lineTo(8.2, 0); sh.lineTo(8.2, 18); sh.lineTo(-8.2, 18); sh.closePath(); niche(-5.45); niche(5.45);
    S.push([new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false, curveSegments: 9 }), M1, { p: [0, 0, -38.8], ...P }], [new THREE.TorusGeometry(3.4, .3, 5, 16, Math.PI), M0, { p: [0, 11.98, -37.15], ...P }], [HALL_B, M0, { p: [0, 15.6, -37.1], s: [1.1, 1.9, .55], ...P }], [HALL_B, '#d8a850', { p: [0, 17.55, -37], s: [16.5, .14, .5] }]);
    for (const k of [-1, 1]) S.push([new THREE.CylinderGeometry(.95, .95, 4.4, 8, 1, true, Math.PI / 2, Math.PI), '#6f6a62', { p: [k * 5.45, 4.8, -37.85], ...P }], [new THREE.SphereGeometry(.95, 8, 4, Math.PI, Math.PI, 0, Math.PI / 2), '#6f6a62', { p: [k * 5.45, 7, -37.85], ...P }], [HALL_B, M0, { p: [k * 5.45, 2.45, -37.6], s: [2.3, .3, 1.3], ...P }],
      [new THREE.LatheGeometry([[0, 0], [.28, 0], [.2, .12], [.14, .3], [.42, .75], [.5, 1.15], [.36, 1.6], [.2, 1.8], [.3, 2], [.34, 2.05], [0, 2.05]].map(p => new THREE.Vector2(...p)), 10), '#c9a04a', { p: [k * 5.45, 2.6, -37.75], s: 1.3 }],
      [new THREE.TorusGeometry(1.05, .13, 6, 18), '#d8a850', { p: [k * 5.5, 14, -37.12] }], [new THREE.CylinderGeometry(.92, .92, .12, 18).rotateX(Math.PI / 2), M2, { p: [k * 5.5, 14, -37.2], ...P }]); }
  const smat = HALL.mat = hallMarble(creatureMat({ world: 1, dry: 1, tile: .3, bump: .8, rim: 0, env: 1.1, side: THREE.DoubleSide }), 1, 'hallstone'), body = new THREE.Mesh(mergeParts(S, 'stone'), smat); body.receiveShadow = true; body.frustumCulled = false; g.add(body);
  // ---- more of the crowd, painted in the shadow at the back of every step, behind the people who really stand there
  { const st = []; for (let k = 0; k < 6; k++) st.push([31.4 + .7 * k, W0 + k * HALL_STEP, W0 + (k + 1) * HALL_STEP, k / 6 * .8 + .05, (k + 1) / 6 * .8 + .05]);
    const bank = new THREE.Mesh(hallBand(st, 5 / 5.783), hallPic(`void main(){vec3 t=texture2D(map,vU).rgb;float fire=smoothstep(.25,.6,t.r-t.b)*smoothstep(.45,.8,t.r);t*=vec3(.82,.9,1.08)*.62*(.75+.25*smoothstep(0.,.5,fract(vU.y*7.5-.375)));t+=t*fire*.8;t*=1.+vec3(2.2,.9,.2)*warm(vW)*(.8+.2*vn(vec2(vW.x+vW.z,uTime*6.)));gl_FragColor=vec4(mist(t,vW,.6),1.);}`, { map: { value: hallTex('crowd', 1) } }, { side: THREE.DoubleSide })); bank.frustumCulled = false; g.add(bank); }
  // ---- the wall of the arcade, painted, its arches cut open to the real sky
  { const arc = new THREE.Mesh(hallBand([[37.2, top, 20.02, 0, .9]], 21 / 5.783), hallPic(`void main(){vec2 u=vec2(vU.x+.5,vU.y);vec3 t=texture2D(map,u).rgb;float sky=smoothstep(.02,.07,t.b-t.r*1.1)*smoothstep(.34,.2,t.r+t.g);if(sky>.5)discard;
      float fire=smoothstep(.25,.55,t.r-t.b)*smoothstep(.5,.85,t.r)*step(vU.y,.4);t=mix(vec3(dot(t,vec3(.3,.6,.1))),t,.7)*vec3(.8,.9,1.1)*.62;t+=t*fire*(1.5+vn(vec2(vU.x*43.,uTime*7.)));gl_FragColor=vec4(mist(t,vW,.6),1.);}`, { map: { value: hallTex('arcade', 1) } }, { side: THREE.DoubleSide })); arc.frustumCulled = false; g.add(arc); }
  // ---- beyond the great arch: the colonnade, and its pale light lying on the road and hanging in the air before the arch
  { hallColonnade(g); HALL.gateH = 18;
    const Pp = [], U = [], I = [], quad = (pts, fl) => { const o = Pp.length / 3; Pp.push(...pts); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }; quad([-3, .04, -38, 3, .04, -38, 9, .04, -14, -9, .04, -14]); for (const z of [-36.6, -33, -29.6]) quad([-9, 0, z, 9, 0, z, 9, 16, z, -9, 16, z]);
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); hg.setIndex(I);
    const haze = new THREE.Mesh(hg, hallPic(`void main(){vec3 c;if(vW.y<.1){float x=abs(vU.x-.5)*2.;c=vec3(.5,.68,1.05)*smoothstep(1.,.2,x)*pow(1.-vU.y,1.6)*(.8+.2*vn(vec2(vU.x*9.,vU.y*5.)))*.22;}
      else{vec2 q=vec2((vU.x-.5)*18./4.,(vU.y*16.-3.)/5.);float n=vn(vec2(vU.x*5.+uTime*.05+vW.z,vU.y*3.-uTime*.03))*.6+vn(vec2(vU.x*11.-uTime*.04,vU.y*7.+vW.z))*.4;c=vec3(.5,.66,1.)*exp(-dot(q,q))*.05*(.5+n)*smoothstep(3.,12.,length(vW-cameraPosition));}gl_FragColor=vec4(c,1.);}`, {}, { clear: 1, add: 1 })); haze.frustumCulled = false; g.add(haze); }
  // ---- the night sky: the painting with the moon behind the gate, and its moonless half twice more to close the ring
  { const Pp = [], U = [], K = [], I = [], R = 380, y0 = -R * .27, y1 = R * .74, N = 24; [[0, 0], [2.094, 1], [-2.094, 2]].forEach(([c, k]) => { const o = Pp.length / 3; for (let i = 0; i <= N; i++) { const a = Math.PI + c + (i / N - .5) * 2.27; Pp.push(Math.sin(a) * R, y0, Math.cos(a) * R, Math.sin(a) * R, y1, Math.cos(a) * R); U.push(1 - i / N, 0, 1 - i / N, 1); K.push(k, k); if (i < N) I.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2); } });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); sg.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); sg.setIndex(I);
    const dome = HALL.sky = new THREE.Mesh(sg, hallPic(`varying float vK;void main(){float u=vK<.5?vU.x:vK<1.5?.03+vU.x*.47:.5-vU.x*.47;vec3 t=texture2D(map,vec2(u,vU.y)).rgb;float l=dot(t,vec3(.3,.6,.1));t*=.9+2.6*smoothstep(.55,.95,l);
      float a=smoothstep(0.,.09,vU.x)*smoothstep(1.,.91,vU.x)*smoothstep(1.,.8,vU.y);gl_FragColor=vec4(t,a);}`, { map: { value: hallTex('sky') } }, { clear: 1, side: THREE.DoubleSide, vert: 'attribute float aK;varying float vK;varying vec2 vU;varying vec3 vW;void main(){vU=uv;vK=aK;vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}' })); dome.renderOrder = -9; dome.frustumCulled = false; g.add(dome); }
  // ---- everyone watching: the front row behind the parapet, row on row up the steps behind them, and six of the school on the wall itself
  { const mat = creatureMat({ tile: 2, rim: .5, env: .6, side: THREE.DoubleSide }), f = mat.onBeforeCompile; mat.onBeforeCompile = s => { f(s); s.uniforms.uCheer = HALL.cheer; s.uniforms.uCheerP = HALL.cheerP; s.uniforms.uCh = HALL.ch;
      // nobody here moves in step with a neighbour: each has a pace, a height, a lag and a way of cheering drawn from where they stand. Some jump, some sway, some lean out; most throw their arms up
      s.vertexShader = 'uniform float uCheer,uTime;uniform vec3 uCheerP;uniform vec4 uCh[2];\n' + s.vertexShader.replace('vec4 wq=vec4(transformed,1.);', `{vec3 ip=instanceMatrix[3].xyz;vec4 hh=fract(sin(vec4(dot(ip.xz,vec2(127.1,311.7)),dot(ip.xz,vec2(269.5,183.3)),dot(ip.xz,vec2(419.2,371.9)),dot(ip.xz,vec2(97.3,157.1))))*43758.5453);
        float up=max(0.,position.y-.3),e=0.,sp=6.5+5.*hh.x,ph=hh.y*6.283,jump=step(hh.w,.42),sway=step(.72,hh.w);
        for(int i=0;i<2;i++){vec4 c=uCh[i];float d=distance(ip.xz,c.xy),t=uTime-c.z-d*.02-hh.y*(.2+d*.025),len=(1.+2.2*c.w)*(.55+.9*hh.z);e=max(e,step(hh.z*.92+.04*hh.x,c.w*(.3+.7*smoothstep(48.,8.,d)))*smoothstep(0.,.15+.3*hh.x,t)*(1.-smoothstep(len*.55,len,t))*(.55+.45*c.w));}
        {float tb=uTime/(4.+7.*hh.x)+hh.y*7.,fb=fract(tb);e=max(e,step(fract(sin(floor(tb)*91.7+hh.z*311.)*43758.5),.07)*smoothstep(0.,.07,fb)*(1.-smoothstep(.2,.36,fb))*.7);} /* now and then someone is carried away alone */
        transformed.x+=sin(uTime*(.7+1.1*hh.z)+ph)*(.012+.03*hh.x)*up;transformed.z+=cos(uTime*(.6+.9*hh.w)+ph*1.7)*(.01+.02*hh.z)*up;
        if(glow>.002&&glow<.01){float sd=glow<.006?-1.:1.,A=sd*e*(2.05+.8*hh.z+.4*sin(uTime*sp*.7+ph+sd))*(sd<0.&&hh.x<.3?.12:1.),cA=cos(A),sA=sin(A);vec2 q=transformed.xy-vec2(sd*.25,1.3);transformed.xy=vec2(sd*.25,1.3)+vec2(q.x*cA-q.y*sA,q.x*sA+q.y*cA);}
        transformed.y+=jump*pow(abs(sin(uTime*sp+ph)),.7)*(.1+.22*hh.z)*e+sin(uTime*(1.2+hh.x)+ph)*.012*up;transformed.x+=sway*sin(uTime*sp*.45+ph)*.17*up*e;transformed.z+=(1.-jump)*(1.-sway)*e*.13*up*(.6+.4*sin(uTime*sp*.5+ph));}
vec4 wq=vec4(transformed,1.);`); }; mat.customProgramCacheKey = () => 'hallfolk';
    const spots = [[], [], [], []], o = new THREE.Object3D(), tints = ['#8a3a30', '#5a3a6a', '#34486e', '#3c5c48', '#7a643e', '#4a4a56', '#94703a', '#6a2a3a', '#2c3c4c', '#8a8072']; for (let i = 0; i < 250; i++) { const d = (i + rand(.15, .85)) / 250 * TAU; if (!inArc(d) || Math.random() < .1) continue; spots[Math.random() < .28 ? 1 : 0].push([Math.PI + d, 30.75 + rand(-.15, .25), W0]); }
    for (let k = 0; k < 6; k++) { const r = 31.75 + .7 * k, n = Math.round(TAU * r / .64); for (let i = 0; i < n; i++) { const d = (i + rand(.2, .8)) / n * TAU; if (!inArc(d) || Math.random() < .07) continue; spots[Math.random() < .22 ? 3 : 2].push([Math.PI + d, r + rand(-.12, .12), W0 + (k + 1) * HALL_STEP]); } }
    spots.forEach((L, k) => { const m = new THREE.InstancedMesh(hallWatcher(k & 1, k > 1), mat, L.length), c = new Col(); L.forEach(([a, r, y], i) => { o.position.set(...at(a, r, y)); o.rotation.y = a + Math.PI + rand(-.4, .4); o.scale.setScalar(rand(.94, 1.1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const w = Math.pow(.5 + .5 * Math.cos(a * 16), 5) * Math.exp(-(r - 29) * .16); c.set(pick(tints)).lerp(hallC.set('#6a6a70'), .3).multiplyScalar((k & 1 ? .95 : .72) * rand(.7, 1.1)); c.r *= 1 + 2.4 * w; c.g *= 1 + 1 * w; c.b *= 1 + .2 * w; m.setColorAt(i, c); }); m.frustumCulled = false; g.add(m); });
    for (const [d, tint] of [[2.34, '#ffc8a8'], [2.56, '#a8c8ff'], [2.86, '#e4f2ff'], [-2.34, '#d0a8e8'], [-2.62, '#fff0c0'], [-2.95, '#a0e0dc']]) { const m = makeActor('hexer'), a = Math.PI + d; m.mat.color.set(tint); m.parts.mesh.castShadow = false; m.root.position.set(...at(a, 29.25, HALL.WH)); m.root.rotation.y = a + Math.PI; m.d = d; g.add(m.root); HALL.folk.push(m); } }
  g.visible = false; scene.add(g);
}
// ---- everything that can be broken. Made once, the first time the hall is entered, while the lists of the world hold nothing else.
function hallProps() {
  const g = HALL.g, mat = HALL.mat, [M0, M1, M2] = HALL_M, at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r], hw = TAU / 96, mk = (ge, cap) => { const k = pool(ge, mat, cap, false); g.add(k.m); return k; }, fix = l => { for (const b of l) { b.fixed = 1; b.top = b.p.y + (b.hh || 0); } return l; }, fires = HALL.fires;
  const kC = mk(one(hallBlock(28.6, 29.9, 1.86, hw), '#fff', 'plain', { rough: .5 }), 96), kP = mk(mergeParts([[hallBlock(28.6, 29.9, 1.86, hw), M0, { m: 'plain', rough: .5 }], [hallBlock(28.5, 28.62, 1.3, hw * .78), M2, { m: 'slab', rough: .6 }], [hallBlock(28.54, 28.62, 1.62, hw * .9), M0, { m: 'plain', rough: .5 }]]), 48), kT = mk(mergeParts([[hallBlock(28.45, 30.05, .42, hw), M0, { m: 'plain', rough: .5 }], [hallBlock(28.52, 29.98, .1, hw), M1, { p: [0, -.26, 0] }]]), 48);
  const kB = mk(one(HALL_B, '#fff', 'plain', { rough: .5 }), 350), kZ = mk(mergeParts([[HALL_B, M0, { p: [0, -.55, 0], s: [1.18, .18, 1.3], m: 'plain', rough: .5 }], [new THREE.CylinderGeometry(.6, 1, 1, 8), M0, { p: [0, -.2, 0], s: [.4, .55, .4] }], [hallBowl(), '#c9a04a', { p: [0, 0, 0], s: 1.1 }], [new THREE.SphereGeometry(1, 10, 6), '#ff9a3a', { p: [0, .54, 0], s: [.8, .16, .8], g: 2.5, m: 'plain' }]]), 28), kF = mk(mergeParts([[HALL_B, '#7c1c1c', { s: [1, 1, .06], m: 'cloth' }], [HALL_B, '#d8a850', { p: [0, .12, .04], s: [.36, .17, .04] }], [HALL_B, '#d8a850', { p: [0, .49, 0], s: [1.12, .03, .1] }]], 'cloth'), 32);
  HALL.fl.kS = [5, 6].map(n => { const ge = new THREE.CylinderGeometry(1, 1, 1, n), q = ge.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), k = .68 + .5 * hash2(Math.round(x * 50) + n, Math.round(z * 50)); q.setX(i, x * k); q.setZ(i, z * k); } ge.computeVertexNormals(); const k = pool(one(ge, '#fff', 'slab'), stoneMat, 64, false); g.add(k.m); return k; }); /* pieces of flagstone */
  // the ring wall, forty-odd lengths of it, each three courses and a capstone
  for (let j = 0; j < 48; j++) { const a = (j + .5) / 48 * TAU, [x, z] = at(a, 29.25); if (Math.abs(angDiff(a, Math.PI)) < HALL.GATE + hw) continue; const o = { x, z, ry: a, r: 1 };
    HALL.segs[j] = prop('hwall', x, z, { r: 1.95, h: HALL.WH, hp: 80, hall: 1, kids: [], parts: fix([body(kC, { ...o, y: .93, c: M1 }), body(kP, { ...o, y: 2.79 }), body(kC, { ...o, y: 4.65, c: M0 }), body(kT, { ...o, y: 5.79, r: .85 })].map((b, i) => { b.hh = i < 3 ? .93 : .21; return b; })) }); }
  // piers with their braziers, where the lengths of wall meet; two more at the gate, and two at the feet of every god
  const pier = (x, z, a, y, n, w, s, hp) => { const P = []; for (let i = 0; i < n; i++) { const b = body(kB, { x, z, y: y + 1.1 + i * 2.2, ry: a, s: [w, 2.2, w * 1.1], r: 1.05, c: i % 2 ? M0 : M1 }); b.hh = 1.1; P.push(b); } const ty = y + n * 2.2, z0 = body(kZ, { x, z, y: ty + .64 * s, ry: a, s, r: .75 * s }); z0.hh = .6 * s; P.push(z0);
    const pr = prop('hpier', x, z, { y, r: w * .75, h: ty - y + 1.2 * s, hp, hall: 1, parts: fix(P) }); fires.push([x, ty + 1.3 * s, z, s]); HALL.braz.push({ b: z0, i: fires.length - 1, s: 0, t: 0, y: ty + 1.3 * s }); return pr; };
  for (let i = 0; i < 16; i++) { if (i === 8) continue; const a = i / 16 * TAU, [x, z] = at(a, 29.15); pier(x, z, a, 0, 3, 1.75, 1, 90); const b = a - .094, [bx, bz] = at(b, 28.44), q = prop('hbanner', bx, bz, { y: 1.9, r: .9, h: 3.3, hp: 8, hall: 1, parts: fix([body(kF, { x: bx, z: bz, y: 3.55, ry: b + Math.PI, s: [1.5, 3.3, 1], r: .5, lay: 1 })]) }); HALL.segs[hallSeg(b - Math.PI)]?.kids.push(q); }
  for (const k of [1, -1]) { const a = Math.PI + k * HALL.GATE, [x, z] = at(a, 28.6); pier(x, z, a, 0, 3, 2.2, 1.35, 110); }
  for (const D of HALL_GODS) { const fx = Math.sin(D.yaw), fz = Math.cos(D.yaw); for (const s of [-1, 1]) pier(D.x + fx * D.S * .425 + fz * s * D.S * .2, D.z + fz * D.S * .425 - fx * s * D.S * .2, D.yaw, HALL.TER, 1, 2, 1.7, 80); }
  // the tall pylons at either end of every bank of seats: ten courses of three blocks, a band, a cap, a facing towards the floor and a long banner down it.
  // A pylon sheds its upper stones as it weakens, like the wall; a block of it that comes down inside the ring breaks up where it lands, and breaks the floor.
  for (const [d0, d1] of HALL_ARCS) for (const d of [d0, d1]) { const a = Math.PI + d, sn = Math.sin(a), cs = Math.cos(a), P = [], put = (lz, y, s, r, c) => { const b = body(kB, { x: sn * (34.1 + lz), z: cs * (34.1 + lz), y, ry: a, s, r, c }); b.hh = s[1] / 2; b.god = 1; b.brk = 1; P.push(b); };
    for (let i = 0; i < 10; i++) for (const u of [-1, 0, 1]) put(u * 2.78, 1.11 + i * 2.22, [i % 2 ? 1.7 : 1.8, 2.22, i % 2 ? 2.77 : 2.8], 1.35, i % 2 ? M0 : M1); for (let i = 0; i < 8; i++) put(-4.2, 7 + i * 2, [2.4, 2, .5], .8, M0);
    put(-4.2, 6.6, [2.7, 1.2, .8], .8, M0); for (const u of [-1, 0, 1]) { put(u * 2.87 - .1, 12.4, [2.1, .4, 2.87], .8, M0); put(u * 2.97, 22.45, [2.3, .5, 2.97], .9, M0); } P.sort((p, q) => p.p.y - q.p.y);
    const [x, z] = at(a, 29.6), q = prop('hbanner', x, z, { y: 9, r: 1, h: 9, hp: 8, hall: 1, parts: fix([body(kF, { x, z, y: 13.5, ry: a + Math.PI, s: [1.7, 9, 1], r: .6, lay: 1 })]) }); prop('hpylon', sn * 32.2, cs * 32.2, { y: 0, r: 2.3, h: 22.7, hp: 240, hall: 1, kids: [q], parts: fix(P) }); }
  for (const m of HALL.folk) m.seg = HALL.segs[hallSeg(m.d)];
  // ---- flames and their glow: squares that always face you
  { const fm = hallFlames(fires); HALL.fireG = fm.geometry; g.add(fm); }
}
function hallFire(i, x, y, z) { const f = HALL.fires[i], p = HALL.fireG.attributes.position; f[0] = x; f[1] = y; f[2] = z; for (let j = 0; j < 8; j++) p.setXYZ(i * 8 + j, x, y + (j < 4 ? .6 : 0), z); p.needsUpdate = true; }
function enterHall() {
  if (HALL.on) return; if (!HALL.g) buildHall();
  for (const [k, l] of [['props', props], ['bodies', bodies], ['solids', solids]]) { HALL.set[k] = [...l]; l.length = 0; } fires.length = embers.length = 0; MARK.data.fill(0); markTex.needsUpdate = true;
  HALL.hid = arenaMeshes.filter(m => m.visible); for (const m of HALL.hid) m.visible = false; HALL.g.visible = true; HALL.fogWas = [scene.fog.near, scene.fog.far]; scene.fog.near = 30; scene.fog.far = 330;
  HALL.on = 1; HALL.cheer.value = 0; HALL.hit = 0; HALL.t = HALL.ck = 0; for (const c of HALL.ch.value) c.set(0, 0, -99, 0); if (!HALL.own) { hallProps(); HALL.own = { props: [...props], bodies: [...bodies] }; } else { props.push(...HALL.own.props); bodies.push(...HALL.own.bodies); } hallGods(); hallMend(); hourTo = HALLH; setHour(HALLH, 1); bakeEnv();
}
function leaveHall() {
  if (!HALL.on) return; hallMend(); HALL.on = 0; hallHum(0); for (const m of HALL.hid) m.visible = true; HALL.g.visible = false; [scene.fog.near, scene.fog.far] = HALL.fogWas;
  for (const k of ['props', 'bodies', 'solids']) { const l = k === 'props' ? props : k === 'bodies' ? bodies : solids; l.length = 0; for (const x of HALL.set[k]) l.push(x); } if (hourTo === HALLH) hourTo = 0; setHour(hourTo, 1); bakeEnv();
}
// Mending the hall: marks wiped, rubble swept away, and every stone, flame, banner and god put back as it was.
function hallMend() {
  held = null; MARK.data.fill(0); markN = 0; markTex.needsUpdate = true; embers.length = fires.length = 0; for (let i = bodies.length - 1; i >= 0; i--) { const b = bodies[i]; unsolid(b); if (b.chip) { b.gone = 1; show3(b); bodies.splice(i, 1); } } for (const k of [...CH.stone, ...CH.wood]) { k.n = 0; k.use.length = 0; } hallFloorMend(); if (!HALL.own) return;
  for (const g of HALL.own.props) { g.dead = 0; g.hp = g.max; g.h = g.h0 ??= g.h; g.burn = 0; g.fire = 0; if (g.god) g.god.st = 0; for (const b of g.parts) { b.gone = 0; b.awake = 0; b.thrown = 0; b.hit = null; b.hitP = 0; b.fh = 0; b.still = 0; b.fixed = 1; b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.p.copy(b.home.p); b.q.copy(b.home.q); if (b.s0) { b.s.copy(b.s0); b.k.m.setColorAt(b.i, hallC.set('#fff')); b.k.m.instanceColor.needsUpdate = true; } show3(b); } }
  HALL.greet = 1.1; HALL.cd = 0; HALL.hp = player.hp; HALL.eh = 0; HALL.foe = null; HALL.casts = game.casts || 0; HALL.burn.length = 0; for (const z of HALL.braz) { z.s = 0; hallFire(z.i, z.b.home.p.x, z.y, z.b.home.p.z); } for (const m of HALL.folk) { m.drop = 0; const a = Math.PI + m.d; m.root.position.set(Math.sin(a) * 29.25, HALL.WH, Math.cos(a) * 29.25); }
}
const hallV = v3(), hallQ = v3(), hallW = v3(), hallC = new Col();
// Loose stone in the hall: it cannot pass through the wall while the wall stands, nor through the core behind it, and a great block coming down on the wall breaks it.
function hallHold(b, dt) {
  const x = b.p.x, z = b.p.z, L = Math.hypot(x, z), P = player.pos; if (b.flr) { if (b.p.y < floorAt(x, z) + .35 && b.v.lengthSq() < 6) { const y = tmpS.set(0, 1, 0).applyQuaternion(b.q); b.q.premultiply(tmpQ.setFromUnitVectors(y, hallQ.set(0, y.y < 0 ? -1 : 1, 0)).slerp(Q0, Math.exp(-dt * 10))); } } /* a piece of flagstone comes to rest on its face */
  else if (!b.chip && !b.fh && b.r > .8 && b.v.y < -8 && L < HALL_FR && b.p.y - b.r * .72 < .5) { b.fh = 1; hallFloorHit(hallQ.set(x, 0, z), b.r * 1.4, 'earth', 20 + b.r * 14); } /* a block of the wall coming down breaks the floor it lands on */
  if (b.r > .9 && !b.hitP && b.p.y - b.r < P.y + .4 && b.v.lengthSq() > 16 && Math.hypot(x - P.x, z - P.z) < b.r * .8 + .4) { b.hitP = 1; hurtPlayer(8 + b.r * 4); shake(.4); } if (b.god && (b.r > 1.3 || b.brk) && L < 29.6 && b.p.y < b.r * .72 + .1) { b.gone = 1; b.awake = 0; show3(b); hallV.copy(b.p).setY(b.r * .5); chunks(hallV, 3 + (b.r | 0), Math.min(.66, .4 + b.r * .08), 'stone', HALL_M, null, 7); smoke(hallV, 2, DUST, 1.2 + b.r * .5, 1.2); crater(x, z, b.r * 1.1, .2); hallFloorHit(hallQ.set(x, 0, z), b.r * 1.3, 'earth', 70); hallV.copy(b.p).setY(b.r * .5); boom(.7); shake(.5); hallCheer(.9, hallV, 0, 'ooh'); for (const e of near(b.p, b.r + 1)) hurt(e, 30, 'earth', { push: 8, st: ['stun', 1] }); return; }
  if (L < 27.5) return;
  const d = Math.atan2(-x, -z); let lim = 99; if (Math.abs(d) < HALL.GATE + .03) lim = 31; else if (b.p.y < HALL.WALK + .3) { const g = HALL.segs[hallSeg(d)], up = g && !g.dead && b.p.y - b.r * .5 < g.h; if (up && b.r > 1.2 && !b.chip && b.v.y < -4 && L > 28.3) { hitProp(g, 140, b.p, 'earth'); return; } lim = (up ? 28.5 : 29.7) - b.r * .7; }
  if (L > lim) { const k = Math.max(lim, L - 9 * dt) / L, vr = (b.v.x * x + b.v.z * z) / L; b.p.x *= k; b.p.z *= k; if (vr > 0) { b.v.x -= 1.4 * vr * x / L; b.v.z -= 1.4 * vr * z / L; } }
}
function stepHall(raw) {
  const t = time.value, c = HALL.cheer, imp = impact.t > 0 && !HALL.hit && impact.p; // a heavy blow, or stone coming down, brings the nearest of them to their feet
  // and so does a spell that lands on either of you, a great spell cast, the start of the duel and the end of it; and all the while somebody somewhere is shouting
  { const e = foes.find(f => f.K && f.K.duel && !f.dead), hp = player.hp, eh = e ? Math.max(0, e.hp) : 0; HALL.cd -= raw; if (e !== HALL.foe) { if (HALL.foe && !e && hp > 0 && HALL.eh > 0) { hallCheer(1, HALL.fp, 0, 'roar'); HALL.enc = .9; } HALL.foe = e; HALL.eh = eh; }
    if (e) { (HALL.fp ||= v3()).set(e.x, 1, e.z); const d = HALL.eh - eh; if (eh <= 0 && HALL.eh > 0) { hallCheer(1, HALL.fp, 0, 'roar'); HALL.enc = .9; } else if (d >= 3 && HALL.cd < 0) { hallCheer(clamp(.28 + d / 45, .3, .85), HALL.fp, 0, d >= 20 ? 'ooh' : 0); HALL.cd = .9; } HALL.eh = eh; }
    { const d = HALL.hp - hp; if (hp <= 0 && HALL.hp > 0) hallCheer(.8, player.pos, 0, 'ooh'); else if (d >= 3 && HALL.cd < 0) { hallCheer(clamp(.28 + d / 45, .3, .85), player.pos, 0, d >= 20 ? 'ooh' : 0); HALL.cd = .9; } HALL.hp = hp; }
    const n = game.casts || 0; if (n !== HALL.casts) { HALL.casts = n; if (lesson.cast === 'G' || game.lastCost >= 45) hallCheer(.5, player.pos); }
    if (imp) hallCheer(1, impact.p, 0, 'ooh'); /* after the rest, so that the blow that ends the duel is answered with the roar alone */
    if (HALL.greet > 0 && (HALL.greet -= raw) <= 0) hallCheer(.85, null); if (HALL.enc > 0 && (HALL.enc -= raw) <= 0) hallCheer(.9, null);
    if ((HALL.idle -= raw) < 0) { HALL.idle = rand(2.5, 7); const a = rand(TAU); hallCheer(rand(.16, .34), hallQ.set(Math.sin(a) * 33, 8, Math.cos(a) * 33), Math.random() < .5); } }
  if (HALL.t > 1.5 && !HALL.up) for (const m of HALL.folk) m.atkT = rand(-.5, 0); HALL.up = HALL.t > 1.5; HALL.hit = impact.t > 0 ? 1 : 0; HALL.t = Math.max(0, HALL.t - raw); if (HALL.t <= 0) HALL.ck = 0; c.value = lerp(c.value, HALL.t > 0 ? HALL.ck * HALL.ck : 0, 1 - Math.exp(-raw * (HALL.t > 0 ? 9 : 2.5)));
  hallHum(game.mode === 'play'); { const B = HALL.bz.value, Z = HALL.braz; for (let i = 0; i < 17; i++) { const z = Z[i === 8 ? 16 : i === 16 ? 15 : i < 8 ? i : i - 1]; B[i] = z && z.s === 0 ? 1 : 0; } }
  for (const m of HALL.folk) { poseActor(m, t, 0, 0, 'hexer', 1, 0); if (m.drop) { const p = m.root.position, a = Math.PI + m.d, r = Math.min(30.7, Math.hypot(p.x, p.z) + raw * 3), y = hallFloorAt(Math.sin(a) * 30.7, Math.cos(a) * 30.7); p.set(Math.sin(a) * r, Math.max(y, p.y - raw * 7), Math.cos(a) * r); } }
  HALL.sky.position.set(camera.position.x, 0, camera.position.z);
  for (const b of bodies) if (b.awake && !b.gone && b !== held) hallHold(b, raw);
  // a brazier knocked from its pier carries its fire down with it, spills it where it lands, and burns out
  for (const z of HALL.braz) { const b = z.b; if (z.s === 0 && !b.fixed) { z.s = 1; z.t = 9; } if (z.s === 1) { hallFire(z.i, b.p.x, b.p.y + .5 * b.s.y, b.p.z); if (!b.awake || b.p.y < 1.2) { z.s = 2; if (Math.hypot(b.p.x, b.p.z) < 29) { mark('fire', b.p.x, b.p.z, 1.3 * b.s.y); puff('fire', hallV.set(b.p.x, .3, b.p.z), 14, 3, { spread: .8 }); } } } if (z.s === 2) { hallFire(z.i, b.p.x, b.p.y + .2, b.p.z); if ((z.t -= raw) < 0) { z.s = 3; hallFire(z.i, 0, -99, 0); smoke(b.p, 3, '#3a3432', 1.2, 1.5); } } }
  // a banner alight: the flame climbs it and nothing is left
  for (let i = HALL.burn.length - 1; i >= 0; i--) { const g = HALL.burn[i], b = g.parts[0]; b.s0 ||= b.s.clone(); g.burn -= raw * .55; const k = Math.max(0, g.burn), H = b.s0.y; b.s.y = H * k + .01; b.p.y = b.home.p.y + H * (1 - k) / 2; b.k.m.setColorAt(b.i, hallC.setScalar(.25 + .75 * k)); b.k.m.instanceColor.needsUpdate = true; if (Math.random() < raw * 30) puff('fire', hallV.set(b.p.x * .99 + rand(-.6, .6), b.p.y - H * k / 2 + rand(0, .5), b.p.z * .99 + rand(-.6, .6)), 1, 1.2, { size: .6, life: .7 }); if (k <= 0) { b.gone = 1; HALL.burn.splice(i, 1); smoke(b.p, 2, '#3a3432', 1.2, 1.4); } show3(b); }
  // what the gods hold burns with its own light: the thunderbolt flickers and now and then arcs, the sun in the other's hand breathes
  for (const G of HALL.gods) { const n = G.D.n, live = G.B[15].fixed; if (n === 'zeus') { G.fl = Math.max(0, G.fl - raw * 5); if (live && (G.next -= raw) < 0) { G.next = rand(1.6, 5); G.fl = 1; const S = G.D.S; lightning(hallV.set(G.hand.x + rand(-2, 2), G.hand.y + S * .22, G.hand.z + 1), hallQ.set(G.hand.x + rand(-3, 3), G.hand.y - S * rand(.12, .3), G.hand.z + 2), 'storm', .3, .3); } G.mat.u.uGlow.value = .8 + .3 * Math.sin(t * 31) * Math.sin(t * 7.3) + 3 * G.fl; } else if (n === 'sun') G.mat.u.uGlow.value = 1 + .25 * Math.sin(t * 1.7); G.U.up.value.w = .85 + .15 * Math.sin(t * 6.3 + G.D.x); }
  HALL.em = (HALL.em || 0) + raw * 30; while (HALL.em > 1) { HALL.em--; const f = HALL.fires[Math.random() * HALL.fires.length | 0]; if (f[1] < -9) continue; hallV.set(f[0] + rand(-.3, .3), f[1] + rand(0, .6), f[2] + rand(-.3, .3)); hallQ.set(rand(-.5, .5), rand(1.2, 2.6), rand(-.5, .5)); P(hallV, hallQ, { col: '#ff9a40', b: 3, size: rand(.05, .11) * f[3], life: rand(1.4, 3), end: 0, grav: -.4, drag: .5, turb: .9 }); }
}
