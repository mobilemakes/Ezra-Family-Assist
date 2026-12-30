// The Tidewater Arena: a round platform of wet dark stone, open to a storm, inside one enormous ring-shaped aquarium. Water wizards are fought here
// (every level whose set includes Water, except the championships, which keep the Grand Hall: see enterHall in js/ladder.js).
// It stands in for the hall and borrows the hall's rules: while it is on, HALL.on is set too, so the ring keeps you in, spells end at the wall,
// the floor is the hall's flagstone floor (hallFloor, built a second time with its own wet-stone material) and craters by the same calls.
// What is its own: the glass. 288 panes, each 6.3 m by 9 m, nine rows of them: a wall 81 m high whose top is lost in rain and mist. A pane cracks, then
// shatters; the water behind it comes through as a torrent that pushes whoever stands in it, the tank drains down to the lowest broken pane, the platform
// floods ankle deep and drains over its edge. The frame is pooled blocks (js/breakables.js): bronze ribs (every fourth a carved stone pier with runes and
// lanterns), transoms with a pointed arch under each, and the stone plinth under the glass. It holds together as a lattice: whatever is still joined to
// the ground by any way round stands, the rest comes down (aquaSettle).
// The stone, the sand and the bronze are photographs of real ones (seven small pictures, assets/aq_*.jpg, from Poly Haven, CC0: see assets/CREDITS.txt).
// Everything else is drawn here: water, fish, kelp, the great shapes in the murk, rain, sky, the film and the beads of rain on the glass, the reflections.
// The sounds are recorded (assets/sfx/rain, thunder, gcrack, gbreak, gush, torrent, tankhum; loaded with every other effect in js/fx.js).
const AQ_NB = 32, AQ_NR = 9, AQ_R = 32, AQ_Y0 = 1.2, AQ_PH = 9, AQ_TOP = AQ_Y0 + AQ_NR * AQ_PH, AQ_D = TAU / AQ_NB, AQ_RO = 74, AQ_SAND = .9, AQ_FULL = AQ_TOP - 1.6, AQ_NP = AQ_NB * AQ_NR;
const AQUA = { on: 0, g: null, fl: null, own: null, frame: [], ps: [], tr: [], bs: [], level: AQ_FULL, flood: 0, wy: -.1, flow: 0, nb: 0, t0: 0, th: 6, flT: -9, thS: 0, thV: 0, loops: {}, act: [], flops: [], shN: 0, fxN: 0, walk: 0, em: 0, lens: 0, bay: new Uint8Array(AQ_NB * 4),
  hp: new Float32Array(AQ_NP), max: Float32Array.from({ length: AQ_NP }, (_, i) => 34 + 12 * hash2(i, 7.7)), st: new Uint8Array(AQ_NP), data: new Uint8Array(AQ_NP * 4),
  U: { uTime: markU.uTime, uLevel: { value: AQ_FULL }, uFl: { value: 0 }, uFlD: { value: v3(0, .4, -1).normalize() }, uWy: { value: -.1 }, uSpk: { value: v3(0, 0, -99) }, uWv: { value: v3(0, 0, -99) }, uLens: { value: 0 }, uMany: { value: 0 }, uPn: { value: null }, uMark: markU.uMark, uMarkC: markU.uMarkC, uQuake: markU.uQuake } };
const aqBay = a => ((Math.round(a / AQ_D) % AQ_NB) + AQ_NB) % AQ_NB, aqV = v3(), aqQ = v3(), aqC = new Col(), aqF = n => n.toFixed(2);
const AQ_FC = ['#3d4650', '#343c46', '#46505a', '#2d343c'], AQ_TINT = ['#ffffff', '#e2efe8', '#f3e6d2', '#d6e6df'];
// The photographs: stone, sand and weathered rock scanned from life (Poly Haven, CC0: assets/CREDITS.txt). Fetched behind the menu, as the hall's are,
// so the first duel does not wait. In the _n pictures red and green are the surface's slope and blue is how rough it is.
AQUA.img = {}; AQUA.T = {}; for (const n of ['floor', 'floor_n', 'stone', 'stone_n', 'patina', 'patina_n', 'sand']) { const i = AQUA.img[n] = new Image(); i.src = `assets/aq_${n}.jpg`; }
function aqTex(n, srgb) { if (AQUA.T[n]) return AQUA.T[n]; const i = AQUA.img[n], t = AQUA.T[n] = new THREE.Texture(i); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = srgb ? 8 : 4;
  if (i.complete && i.naturalWidth) t.needsUpdate = true; else i.addEventListener('load', () => { t.needsUpdate = true; }); return t; }
// The frame's material: the game's own (creatureMat), with its small shared surfaces swapped for the two photographs. Bronze is the weathered rock, dark
// with pale green growth on it, which is what old bronze looks like; stone is sea-worn masonry. Each block starts at a different place in the picture.
function aqFrameMat() {
  const m = creatureMat({ rim: .1, tile: .5, bump: 1, env: .8, side: THREE.DoubleSide }), base = m.onBeforeCompile;
  m.onBeforeCompile = s => { base(s); const a = 'alb=texture(uAlb,vec3(tp.zy,lay)).rgb*tw.x+texture(uAlb,vec3(tp.xz,lay)).rgb*tw.y+texture(uAlb,vec3(tp.xy,lay)).rgb*tw.z;', b = 'vec3 nx=texture(uNra,vec3(tp.zy,lay)).rgb,ny=texture(uNra,vec3(tp.xz,lay)).rgb,nz=texture(uNra,vec3(tp.xy,lay)).rgb;', c = 'vOP*=length(instanceMatrix[1].xyz);';
    if (!s.fragmentShader.includes(a) || !s.fragmentShader.includes(b)) return; /* the shared material was rewritten: keep its own surfaces */
    Object.assign(s.uniforms, { uAqS: { value: aqTex('stone', 1) }, uAqSn: { value: aqTex('stone_n') }, uAqP: { value: aqTex('patina', 1) }, uAqPn: { value: aqTex('patina_n') } });
    s.vertexShader = s.vertexShader.replace(c, c + 'vOP+=vec3(float(gl_InstanceID%7)*1.37,float(gl_InstanceID%5)*2.11,float(gl_InstanceID%3)*.9);');
    s.fragmentShader = 'uniform sampler2D uAqS,uAqSn,uAqP,uAqPn;\n' + s.fragmentShader.replace(a, '').replace(b, `vec3 nx,ny,nz;
      if(lay==4.||lay==6.){tp=vOP*.4;alb=texture2D(uAqP,tp.zy).rgb*tw.x+texture2D(uAqP,tp.xz).rgb*tw.y+texture2D(uAqP,tp.xy).rgb*tw.z;nx=texture2D(uAqPn,tp.zy).rgb;ny=texture2D(uAqPn,tp.xz).rgb;nz=texture2D(uAqPn,tp.xy).rgb;
        float vd=smoothstep(.0,.05,alb.g-alb.r*.82)*smoothstep(.1,.3,alb.g);met=.3*(1.-vd)*step(vGlow,.3);alb=mix(alb,alb*vec3(.55,1.05,.9)*1.5,vd*.6)/${(.137 * 6.4).toFixed(3)};}
      else{tp=vOP*.3;alb=texture2D(uAqS,tp.zy).rgb*tw.x+texture2D(uAqS,tp.xz).rgb*tw.y+texture2D(uAqS,tp.xy).rgb*tw.z;nx=texture2D(uAqSn,tp.zy).rgb;ny=texture2D(uAqSn,tp.xz).rgb;nz=texture2D(uAqSn,tp.xy).rgb;alb/=${(.205 * 6.4).toFixed(3)};}`); };
  m.customProgramCacheKey = () => 'aquaframe'; return m;
}

// ---- what every shader here shares: the colour of deep water, how much water lies between you and a point in the tank, the storm sky, and
// a cheap stand-in for a mirror: the glowing wall and the sky found by following a ray to the cylinder of glass.
const AQ_GL = `uniform float uTime,uLevel,uFl,uWy,uLens,uMany;uniform vec3 uFlD,uSpk,uWv;uniform highp sampler2D uPn;
const vec3 AQ_DEEP=vec3(.004,.03,.06),AQ_MID=vec3(.02,.15,.215),AQ_HI=vec3(.13,.43,.45);
float aqK(float y){return clamp((y-${aqF(AQ_SAND)})/max(uLevel-${aqF(AQ_SAND)},.5),0.,1.);}
vec3 aqMurk(float y){float k=aqK(y);return mix(mix(AQ_DEEP,AQ_MID,smoothstep(-.05,.55,k)),AQ_HI,smoothstep(.5,1.,k)*.9)*(1.+2.2*uFl);}
float aqFog(vec3 w){float rw=length(w.xz),rc=dot(cameraPosition.xz,w.xz/max(rw,.01));float pw=length(w-cameraPosition)*clamp((rw-${aqF(AQ_R)})/max(rw-rc,.5),0.,1.);return 1.-exp(-pw*.042);}
vec3 aqSkyC(vec3 d){return mix(vec3(.11,.14,.17),vec3(.03,.04,.055),clamp(d.y*1.3,0.,1.))+vec3(.55,.65,.85)*uFl*(.25+.75*pow(max(dot(d,uFlD),0.),3.));}
vec3 aqEnv(vec3 p,vec3 d){float a=dot(d.xz,d.xz),b=dot(p.xz,d.xz),c=dot(p.xz,p.xz)-${aqF(AQ_R * AQ_R)};vec3 sky=aqSkyC(d);if(a<1e-5)return sky;float t=(-b+sqrt(max(b*b-a*c,0.)))/a,y=p.y+t*d.y;if(y>${aqF(AQ_TOP + .4)})return sky;
  vec2 h=p.xz+t*d.xz;float ang=atan(h.x,h.y),aj=ang/${aqF(AQ_D)}+.5,fj=fract(aj),fy=(y-${aqF(AQ_Y0)})/${aqF(AQ_PH)},fk=fract(fy);
  vec3 warm=vec3(1.,.5,.16)*pow(.5+.5*cos(ang*${AQ_NB}.),26.)*smoothstep(9.,1.7,y)*smoothstep(.3,1.5,y)*1.5;if(y<${aqF(AQ_Y0)})return vec3(.02,.025,.03)+warm;
  float mj=smoothstep(0.,.06,min(fj,1.-fj)),mk2=smoothstep(0.,.04,min(fk,1.-fk));vec4 st=texelFetch(uPn,ivec2(int(mod(floor(aj)+${AQ_NB}.,${AQ_NB}.)),min(int(fy),${AQ_NR - 1})),0);
  float sh=smoothstep(.35,.8,vn(vec2(ang*7.-y*.05,uTime*.1)))*aqK(y);vec3 w=y<uLevel?(st.g>.5?vec3(.45,.66,.68):aqMurk(y)*1.8+AQ_HI*(.1+.55*sh)*(1.+2.2*uFl))+vec3(.4,.9,.85)*smoothstep(.6,0.,abs(y-uLevel))*.5:vec3(.02,.03,.035)+sky*.35;
  return w*(.1+.9*mj*mk2)+vec3(.12,.3,.27)*(1.-mk2)*.12+warm;}
float aqCaust(vec2 p){float a=vn(p*2.+vec2(uTime*.32,uTime*.11)),b=vn(p*2.3-vec2(uTime*.21,uTime*.27)+5.3);return pow(max(0.,1.-abs(a-b)*2.4),5.);}
vec3 aqRip(vec2 p){vec3 o=vec3(0.);for(int i=0;i<2;i++){vec2 q=p*(i==0?.8:1.37)+float(i)*13.7,c=floor(q),f=fract(q);float h=h21(c+float(i)*7.1),T=uTime*(1.05+.6*h)+h*9.,ph=fract(T),n=floor(T);
  vec2 ctr=vec2(h21(c+n*.37+1.3),h21(c+n*.61+2.9))*.56+.22,d=f-ctr;float r=length(d),w=sin((r-ph*.42)*46.)*smoothstep(.075,0.,abs(r-ph*.42))*(1.-ph)*(1.-ph);o.xy+=d/max(r,.01)*w;o.z+=abs(w);}return o;}\n`;
const AQ_VERT = 'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
function aqMat(frag, o = {}) {
  return new THREE.ShaderMaterial({ uniforms: { ...AQUA.U, ...(o.uni || {}) }, side: o.side ?? THREE.FrontSide, transparent: !!o.clear, depthWrite: !o.clear && !o.back, depthTest: !o.back, premultipliedAlpha: !!o.pre, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: (o.vert ? GLSL_NOISE + AQ_GL + o.vert : AQ_VERT), fragmentShader: 'varying vec2 vU;varying vec3 vW;' + GLSL_NOISE + AQ_GL + (o.mark ? GLSL_MARK : '') + frag });
}
const aqGeo = (attrs, index) => { const g = new THREE.BufferGeometry(); for (const k in attrs) g.setAttribute(k, new THREE.Float32BufferAttribute(attrs[k][0], attrs[k][1])); if (index) g.setIndex(index); return g; };
function aqInst(base, attrs, n) { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(attrs[k][0], attrs[k][1])); g.instanceCount = n; return g; }
function aqAdd(g, geo, mat, order) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; if (order !== undefined) m.renderOrder = order; g.add(m); return m; }
// One block of a ring: a piece of an arc with its middle at the origin, looking outward along +z.
function aqArc(r0, r1, h, hw, K = 3) { const rc = (r0 + r1) / 2, P = [], q = (r, f, y) => [r * Math.sin(f), y, r * Math.cos(f) - rc], quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), y = h / 2;
  for (let i = 0; i < K; i++) { const f0 = -hw + 2 * hw * i / K, f1 = -hw + 2 * hw * (i + 1) / K; quad(q(r1, f0, -y), q(r1, f1, -y), q(r1, f1, y), q(r1, f0, y)); quad(q(r0, f1, -y), q(r0, f0, -y), q(r0, f0, y), q(r0, f1, y)); quad(q(r0, f0, y), q(r1, f0, y), q(r1, f1, y), q(r0, f1, y)); quad(q(r0, f1, -y), q(r1, f1, -y), q(r1, f0, -y), q(r0, f0, -y)); }
  quad(q(r1, -hw, -y), q(r0, -hw, -y), q(r0, -hw, y), q(r1, -hw, y)); quad(q(r0, hw, -y), q(r1, hw, -y), q(r1, hw, y), q(r0, hw, y)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }

// ---- the wet floor. The hall's flagstones, every one of which can be broken out, under their own material: dark slate with bronze rings let
// into it, rain standing on it, and the glowing wall and the sky lying in it as a reflection (aqEnv).
function aqFloorMat(tex) {
  const fm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .4, metalness: 0, envMapIntensity: .5 });
  fm.onBeforeCompile = s => { Object.assign(s.uniforms, AQUA.U, { uFc: { value: aqTex('floor', 1) }, uFn: { value: aqTex('floor_n') }, uSt: { value: tex } });
    s.vertexShader = 'varying vec3 vWP,vFl;attribute vec3 aT;attribute float aE;uniform highp sampler2D uSt;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      {int ti=int(aT.z+.5);vec4 st=texelFetch(uSt,ivec2(ti&63,ti>>6),0);float hh=fract(aT.z*.618)*6.283;vFl=vec3(st.r,aE,fract(aT.z*.377));
      if(st.g>.5)transformed=vec3(0.,-90.,0.);else transformed.y+=st.r*(dot(transformed.xz-aT.xy,vec2(cos(hh),sin(hh)))*.1-.05*vFl.z);}
      vWP=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = 'varying vec3 vWP,vFl;uniform sampler2D uFc,uFn;float aqLn=0.,aqWet=1.,aqBz=0.,aqPud=0.;vec3 aqN=vec3(.5,.5,.8);vec2 aqRot=vec2(1.,0.);vec4 mk;float hcr(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),h=fract(sin(vec2(dot(i+o,vec2(127.1,311.7)),dot(i+o,vec2(269.5,183.3))))*43758.5453);float d=length(o+h-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}\n' + GLSL_NOISE + AQ_GL + GLSL_MARK + s.fragmentShader.replace('#include <map_fragment>', `
      {float r=length(vWP.xz),nn=fbm(vWP.xz*.7),ang=atan(vWP.x,vWP.z);aqPud=smoothstep(.4,.62,fbm(vWP.xz*.35+3.));aqRot=vec2(cos(vFl.z*6.283),sin(vFl.z*6.283));
      vec2 fu=mat2(aqRot.x,-aqRot.y,aqRot.y,aqRot.x)*vWP.xz*.3+vFl.z*vec2(7.3,13.1);vec3 tx=texture2D(uFc,fu).rgb/.151;aqN=texture2D(uFn,fu).rgb; /* every flagstone is its own piece of slate, laid its own way round */
      vec3 c=mix(.07,.115,vFl.z)*mix(vec3(dot(tx,vec3(.3,.6,.1))),tx,.75)*vec3(.95,1.,1.07)*(.85+.3*nn);
      float ring=max(max(smoothstep(.13,.08,abs(r-9.3)),smoothstep(.13,.08,abs(r-18.7))),smoothstep(.2,.14,abs(r-27.4)));ring=max(ring,smoothstep(.07,.04,abs(fract(ang/.7854+.5)-.5)*r*.7854)*step(9.3,r)*step(r,18.7));
      aqBz=ring*step(-.5,vFl.y);c=mix(c,vec3(.42,.3,.13)*(.7+.6*nn),aqBz);
      if(vFl.y<-.5){c=vec3(.2,.22,.25)*(.5+.7*fbm(vec2(vWP.x+vWP.z,vWP.y*5.)*2.))*smoothstep(-.42,-.04,vWP.y);aqWet=.3;} /* the cut side of a stone */
      else{c*=1.-.5*smoothstep(.09,.0,vFl.y);if(vFl.x>.003){float ck=vFl.x,ln=max(smoothstep(.035+.06*ck,.008,hcr(vWP.xz*1.25+vFl.z*9.)),smoothstep(.45,.8,ck)*smoothstep(.07,.01,hcr(vWP.zx*2.7+vFl.z*5.))),ed=smoothstep(.1,.02,vFl.y)*min(1.,ck*3.);
        c*=(1.-.9*ln*min(1.,ck*2.5))*(1.-.6*ed)*(1.-.25*ck);aqLn=ln*min(1.,ck*2.5)*.8+ed*.5;}}
      c+=vec3(1.,.5,.16)*pow(.5+.5*cos(ang*${AQ_NB}.),6.)*exp(-(29.9-r)*.3)*.16; /* the lamps on the plinth */
      mk=markAt(vWP.xz);c*=mix(1.,.25,smoothstep(.12,.55,mk.r+(nn-.5)*.5));c=mix(c,vec3(.7,.82,.9),smoothstep(.15,.6,mk.g+(nn-.5)*.5)*.8);aqWet*=1.-.8*smoothstep(.15,.6,mk.g)-.7*smoothstep(.3,.7,mk.r);diffuseColor.rgb=c;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.8,mix(.06+.3*aqN.b,.07,aqPud),aqWet);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(vFl.y>-.5){vec2 d=(aqN.rg-.5)*2.;normal=normalize(normal+(viewMatrix*vec4(aqRot.x*d.x-aqRot.y*d.y,0.,aqRot.y*d.x+aqRot.x*d.y,0.)).xyz*.6*(1.-.85*aqPud));}')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=aqBz*.7;')
      .replace('#include <emissivemap_fragment>', `{vec3 nW=inverseTransformDirection(normal,viewMatrix),V=normalize(cameraPosition-vWP);float pud=aqPud;vec3 rp=aqRip(vWP.xz)*step(.5,nW.y);
        nW=normalize(nW+vec3(rp.x,0.,rp.y)*.16*(.4+.6*pud)+vec3(vn(vWP.xz*9.)-.5,0.,vn(vWP.zx*9.+4.)-.5)*.05*(1.-pud));vec3 R=reflect(-V,nW);float fr=.07+.93*pow(1.-max(dot(nW,V),0.),3.6);
        float rr=length(vWP.xz),wd=length(vWP.xz-uWv.xy),wt=uTime-uWv.z,wv=step(0.,wt)*smoothstep(4.5,1.5,wt)*smoothstep(1.6,0.,abs(wd-wt*11.))*step(.5,nW.y);
        totalEmissiveRadiance+=aqEnv(vWP,R)*fr*aqWet*(.6+.4*pud)*(1.-aqLn)*1.5+vec3(.5,.62,.7)*rp.z*.02*aqWet+vec3(.08,.5,.46)*aqCaust(vWP.xz*.42)*smoothstep(8.,29.,rr)*.2*smoothstep(${aqF(AQ_SAND + 2)},30.,uLevel)*(1.-aqLn)*step(.5,nW.y)
          +vec3(.65,.82,.86)*wv*(.35+.65*vn(vWP.xz*2.6-uTime))*.6;}`)
      .replace('#include <opaque_fragment>', 'outgoingLight*=1.-aqLn;\n#include <opaque_fragment>'); }; fm.customProgramCacheKey = () => 'aquafloor';
  return fm;
}

// ---- fish, and the great slow shapes. All of these are plain triangles moved by their shaders; none is copied from anywhere.
function aqFishGeo() { const p = [[1, 0], [.25, .42], [.25, -.36], [-.55, .12], [-.55, -.1], [-1.12, .44], [-1.12, -.42], [-.15, .74]], t = [0, 1, 2, 1, 3, 4, 1, 4, 2, 3, 5, 6, 3, 6, 4, 1, 7, 3], P = []; for (const i of t) P.push(p[i][0], p[i][1], 0); return aqGeo({ position: [P, 3] }); }
// A long-bodied leviathan with a sail down its back, a turtle the size of a barn, a ray with a whip of a tail. aF: how far each point moves when it swims; aC: its colour.
function aqBeast(kind) {
  const P = [], F = [], C = [], I = [], vtx = (x, y, z, f, c) => { P.push(x, y, z); F.push(f); C.push(...c); return P.length / 3 - 1; }, tri = (a, b, c) => I.push(a, b, c), fan = (pts, f, c) => { const i = pts.map(q => vtx(q[0], q[1], q[2], q[3] ?? f, c)); for (let k = 1; k < i.length - 1; k++) tri(i[0], i[k], i[k + 1]); };
  const tube = (len, rad, NS, NA, sq, cTop, cBot, fOf) => { const o = P.length / 3; for (let s = 0; s <= NS; s++) for (let a = 0; a < NA; a++) { const u = s / NS, th = a / NA * TAU, r = rad(u), y = Math.sin(th), k = y * .5 + .5; vtx(len * (.5 - u), y * r * sq, Math.cos(th) * r, fOf(u), [lerp(cBot[0], cTop[0], k), lerp(cBot[1], cTop[1], k), lerp(cBot[2], cTop[2], k)]); } for (let s = 0; s < NS; s++) for (let a = 0; a < NA; a++) { const i = o + s * NA + a, j = o + s * NA + (a + 1) % NA; tri(i, j, i + NA); tri(j, j + NA, i + NA); } };
  if (kind === 0) { const D = [.02, .035, .05], L = [.3, .42, .42]; tube(26, u => 3.2 * Math.pow(Math.sin(Math.PI * Math.pow(u, .6)), .75) * (1 - .3 * u) + .1, 16, 9, .82, D, L, u => u * u);
    fan([[-12.2, 0, 0], [-16.5, .3, 5.2], [-14.6, 0, 0], [-16.5, .3, -5.2]], 1.15, D); for (const s of [-1, 1]) fan([[5.5, -1.2, s * 2.4], [1, -2.6, s * 8], [2.6, -1.4, s * 2.6]], .2, D); /* the fluke, and two long fins */
    for (let i = 0; i < 7; i++) fan([[4 - i * 2.4, 2.4 - i * .16, 0, i * i * .012], [2.4 - i * 2.4, 4.6 - i * .42, 0, (i + .7) * (i + .7) * .012], [1.6 - i * 2.4, 2.3 - i * .17, 0, (i + 1) * (i + 1) * .012]], 0, [.04, .07, .09]); }
  else if (kind === 1) { const S = [.09, .1, .05], B = [.32, .32, .18]; tube(5.6, u => 1.9 * Math.sqrt(Math.max(0, Math.sin(Math.PI * u))) + .02, 8, 9, .5, S, B, () => 0); tube(1.5, u => .55 * Math.sqrt(Math.max(0, Math.sin(Math.PI * u))) + .02, 4, 6, .9, B, B, () => 0); for (let i = P.length - 3 * 30; i < P.length; i += 3) P[i] += 3.3;
    for (const s of [-1, 1]) { fan([[1.9, -.1, s * 1.4, 0], [2.6, -.2, s * 4.9, 1], [1.2, -.2, s * 4.4, 1], [.7, -.1, s * 1.6, 0]], 0, B); fan([[-1.7, -.1, s * 1.2, 0], [-3.1, -.2, s * 2.6, .6], [-2.2, -.1, s * 1, 0]], 0, B); } }
  else { const T = [.06, .06, .09], N = 8, M = 5, o = P.length / 3; for (let j = 0; j <= M; j++) for (let i = -N; i <= N; i++) { const z = i / N * 5.2, w = 1 - Math.abs(i) / N, ch = 3.6 * Math.pow(w, .7) + .05, v = j / M; vtx(lerp(-ch * .8, ch, v), .5 * w * Math.sin(Math.PI * v), z, Math.pow(Math.abs(i) / N, 1.5), [.05 + .08 * w, .05 + .08 * w, .08 + .08 * w]); }
    for (let j = 0; j < M; j++) for (let i = 0; i < 2 * N; i++) { const a = o + j * (2 * N + 1) + i; tri(a, a + 1, a + 2 * N + 1); tri(a + 1, a + 2 * N + 2, a + 2 * N + 1); } fan([[-2.6, .1, .35, 0], [-11.5, .2, 0, .5], [-2.6, .1, -.35, 0]], 0, T); }
  const g = aqGeo({ position: [P, 3], aF: [F, 1], aC: [C, 3] }, I); g.computeVertexNormals(); return g;
}

function buildAqua() {
  const g = AQUA.g = new THREE.Group(), A = AQUA, U = A.U, R = AQ_R, hw = AQ_D / 2;
  { const t = A.tex = new THREE.DataTexture(A.data, AQ_NB, AQ_NR, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; U.uPn.value = t; }
  // ---- the floor: the hall's own, made again for this place
  { const keep = HALL.fl; hallFloor(g); A.fl = HALL.fl; HALL.fl = keep; const f = g.children[g.children.length - 2]; f.material.map?.dispose(); f.material.dispose(); f.material = aqFloorMat(A.fl.tex);
    A.fl.kS = [5, 6].map(n => { const ge = new THREE.CylinderGeometry(1, 1, 1, n), q = ge.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), k = .68 + .5 * hash2(Math.round(x * 50) + n, Math.round(z * 50)); q.setX(i, x * k); q.setZ(i, z * k); } ge.computeVertexNormals(); const k = pool(one(ge, '#fff', 'slab'), stoneMat, 64, false); g.add(k.m); return k; }); }
  // ---- stone that stands whatever happens: the drain round the platform, and the kerb the plinth sits on
  { const S = [...hallRing([[29.9, -1.9], [31.2, -1.9]], '#20262c', { m: 'slab' }, 0, TAU), ...hallRing([[31.2, -1.9], [31.2, .25], [32.8, .25], [32.8, AQ_SAND]], '#3c444c', { m: 'stone' }, 0, TAU)];
    const m = new THREE.Mesh(mergeParts(S, 'stone'), A.mat = aqFrameMat()); m.frustumCulled = false; m.receiveShadow = true; g.add(m); }
  // ---- the storm
  A.sky = aqAdd(g, new THREE.SphereGeometry(380, 24, 12), aqMat(`void main(){vec3 d=normalize(vW-cameraPosition);float y=max(d.y,0.);vec2 q=d.xz/(y+.25);float n=fbm(q*2.1+vec2(uTime*.04,uTime*.02)),n2=fbm(q*5.3-vec2(uTime*.07,0.)+n*1.9),cl=smoothstep(.25,.85,n*.62+n2*.46);
    vec3 c=mix(vec3(.03,.04,.055),vec3(.25,.29,.34),cl)*(.5+.5*smoothstep(.25,.85,n2));float T=uTime*.31,ft=floor(T);vec2 fc=(vec2(h21(vec2(ft,1.)),h21(vec2(ft,2.)))-.5)*5.;
    float sl=pow(max(0.,sin(fract(T)*3.14)),3.)*step(.55,h21(vec2(ft,3.)))*(.5+.5*sin(uTime*37.))*smoothstep(2.,0.,length(q-fc*.6)); /* sheet lightning, deep in the cloud */
    c+=vec3(.42,.52,.8)*sl*cl*.55+vec3(.6,.72,1.)*uFl*(.35+2.8*pow(max(dot(d,uFlD),0.),6.))*(.2+1.3*cl);c=mix(c,vec3(.1,.14,.165)*(1.+uFl),pow(1.-y,6.)*.85);
    gl_FragColor=vec4(mix(c,vec3(.015,.02,.03),smoothstep(0.,-.12,d.y)),1.);}`, { side: THREE.BackSide }), -9);
  // ---- the tank: its far wall lost in the murk, its sand, and the surface of the water seen from underneath
  { const P = [], K = [], I = [], N = 72; for (let i = 0; i <= N; i++) { const a = i / N * TAU, s = Math.sin(a), c = Math.cos(a); P.push(s * AQ_RO, AQ_SAND, c * AQ_RO, s * AQ_RO, AQ_TOP + 1.2, c * AQ_RO, s * 31.9, AQ_SAND, c * 31.9, s * AQ_RO, AQ_SAND, c * AQ_RO); K.push(0, 0, 1, 1); if (i < N) { const o = i * 4; I.push(o, o + 4, o + 1, o + 1, o + 4, o + 5, o + 2, o + 3, o + 6, o + 3, o + 7, o + 6); } }
    aqAdd(g, aqGeo({ position: [P, 3], aK: [K, 1] }, I), aqMat(`uniform sampler2D uSd,uSn;varying float vK;void main(){float fog=aqFog(vW),un=step(vW.y,uLevel),ang=atan(vW.x,vW.z),k=aqK(vW.y);vec3 c;
      if(vK>.5){vec2 q=vW.xz;float d=fbm(q*.3);vec3 s=mix(texture2D(uSd,q*.17).rgb,texture2D(uSd,q.yx*.041+.3).rgb,.4)*mix(1.5,2.5,d)*(.82+.18*sin(q.x*2.6+sin(q.y*1.9)*1.5+d*9.));
        c=un>0.?mix(s*vec3(.2,.55,.55)*(.45+2.2*aqCaust(q*.3)*smoothstep(${aqF(AQ_SAND + 2)},${aqF(AQ_FULL)},uLevel)),aqMurk(vW.y),fog):s*.16*(1.+uFl*3.);}
      else{vec3 st=vec3(.05,.058,.064)*(.5+fbm(vec2(ang*26.,vW.y*.35)))*texture2D(uSn,vec2(ang*12.414,vW.y*.14)).rgb*5.;float ray=smoothstep(.3,.75,vn(vec2(ang*9.-vW.y*.05,uTime*.1)))*(.4+.6*vn(vec2(ang*23.-vW.y*.12+7.,uTime*.16)))*k*k;
        c=un>0.?mix(st,aqMurk(vW.y)*(.55+.9*fbm(vec2(ang*2.6+uTime*.01,vW.y*.035))),fog)+AQ_HI*ray*1.5*(1.+2.*uFl):st*(1.+uFl*3.)*(.5+.5*smoothstep(${aqF(AQ_FULL)},${aqF(AQ_SAND)},vW.y));}
      gl_FragColor=vec4(c,1.);}`, { uni: { uSd: { value: aqTex('sand', 1) }, uSn: { value: aqTex('stone', 1) } }, side: THREE.DoubleSide, vert: 'attribute float aK;varying float vK;varying vec2 vU;varying vec3 vW;void main(){vU=vec2(0.);vK=aK;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}' }));
    A.surf = aqAdd(g, new THREE.RingGeometry(31.95, AQ_RO, 72, 5).rotateX(-Math.PI / 2), aqMat(`void main(){float r=length(vW.xz),n=fbm(vW.xz*.22+vec2(uTime*.13,uTime*.05)),n2=vn(vW.xz*1.1-vec2(uTime*.4,0.));vec3 c;
      if(cameraPosition.y<uLevel){c=mix(AQ_HI*(.75+1.5*pow(n,2.)+.5*pow(n2,6.)),aqMurk(uLevel-9.),smoothstep(33.,58.,r));c=mix(c,aqMurk(uLevel-2.),aqFog(vW)*.8);}
      else{vec3 V=normalize(cameraPosition-vW),rp=aqRip(vW.xz*.6);c=vec3(.012,.05,.06)+aqSkyC(reflect(-V,normalize(vec3(rp.x*.2+n-.5,3.,rp.y*.2+n2-.5))))*(.1+.9*pow(1.-max(V.y,0.),4.));}
      gl_FragColor=vec4(c,1.);}`, { side: THREE.DoubleSide })); }
  // ---- what lives in it. Kelp and stones on the sand
  { const n = 440, K = new Float32Array(n * 4); let i = 0; for (let c = 0; c < 40; c++) { const a = rand(TAU), r = 34.5 + Math.pow(Math.random(), 1.4) * 26, m = 11; for (let j = 0; j < m; j++, i++) { K[i * 4] = a + rand(-2.2, 2.2) / r; K[i * 4 + 1] = r + rand(-1.6, 1.6); K[i * 4 + 2] = rand(10, 24) + (r - 34) * .5 + (j ? 0 : 9); K[i * 4 + 3] = rand(TAU); } }
    aqAdd(g, aqInst(new THREE.PlaneGeometry(1, 1, 1, 9).translate(0, .5, 0), { aK: [K, 4] }, n), aqMat(`varying float vV;void main(){float mid=1.-abs(vU.x-.5)*2.;float bl=vn(vec2(vU.x*3.+vW.x,vW.y*.9)),rib=smoothstep(.0,.12,abs(vU.x-.5));vec3 c=mix(vec3(.02,.045,.02),mix(vec3(.2,.21,.06),vec3(.3,.2,.05),bl),vV)*(.45+.75*mid)*(.55+.45*rib)*(.7+.5*vn(vec2(vU.x*9.,vW.y*5.)))*(.5+.8*aqK(vW.y));gl_FragColor=vec4(mix(c,aqMurk(vW.y),aqFog(vW)),1.);}`, { side: THREE.DoubleSide,
      vert: `attribute vec4 aK;varying float vV;varying vec2 vU;varying vec3 vW;void main(){vU=uv;float v=position.y;vV=v;float H=min(aK.z,max(uLevel-${aqF(AQ_SAND + .3)},.5)),a=aK.x,sw=sin(uTime*.7+aK.w+v*2.6)*v*v*1.5+sin(uTime*.31+aK.w*2.)*v*.9;
        vec3 p=vec3(sin(a),0.,cos(a))*(aK.y+sw*.4)+vec3(cos(a),0.,-sin(a))*(position.x*(1.-.55*v)*(.9+.06*aK.z)+sw*1.6)+vec3(0.,${aqF(AQ_SAND)}+v*H,0.);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}` })); }
  { const n = 150, K = new Float32Array(n * 4); for (let i = 0; i < n; i++) { K[i * 4] = rand(TAU); K[i * 4 + 1] = 33.6 + Math.pow(Math.random(), 1.6) * 22; K[i * 4 + 2] = rand(.6, 1.8) * (i % 9 ? 1 : 2.6); K[i * 4 + 3] = i % 9 ? Math.random() : rand(.6); }
    aqAdd(g, aqInst(new THREE.IcosahedronGeometry(1, 1), { aK: [K, 4] }, n), aqMat(`uniform sampler2D uPt;varying vec3 vN;varying float vH;void main(){vec3 n=normalize(vN),tw=n*n;float l=.35+.65*max(0.,n.y*.8+.2),un=step(vW.y,uLevel);
      vec3 ph=(texture2D(uPt,vW.zy*.3).rgb*tw.x+texture2D(uPt,vW.xz*.3).rgb*tw.y+texture2D(uPt,vW.xy*.3).rgb*tw.z)/.137; /* the same weathered rock the bronze wears */
      vec3 c=vH<.7?vec3(.12,.135,.13)*ph:(vH<.8?vec3(.36,.17,.2):vH<.9?vec3(.42,.26,.12):vec3(.25,.2,.36))*mix(vec3(1.),ph,.75)*(.6+.4*vn(vW.xy*7.+vW.z*7.));
      c*=l*mix(.3,(.4+.9*aqK(vW.y+6.)),un);gl_FragColor=vec4(mix(c,aqMurk(vW.y),aqFog(vW)*un),1.);}`, { uni: { uPt: { value: aqTex('patina', 1) } }, vert: `attribute vec4 aK;varying vec3 vN;varying float vH;varying vec2 vU;varying vec3 vW;void main(){vU=vec2(0.);vH=aK.w;vN=normalize(position);float a=aK.x;
        vec3 q=position*aK.z*vec3(1.,.55+.5*fract(aK.w*7.),1.)*(1.+.3*sin(position.x*5.+aK.w*40.)*sin(position.z*4.));vec3 p=vec3(sin(a)*aK.y,${aqF(AQ_SAND)}+aK.z*.2,cos(a)*aK.y)+q;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}` })); }
  // shoals going round the tank, each at its own depth and pace, and a few bigger fish alone near the glass
  { const n = 1900, a0 = new Float32Array(n * 4), b0 = new Float32Array(n * 4), c0 = new Float32Array(n * 4), cols = [[.75, .85, .9], [1, .55, .15], [.95, .8, .2], [.3, .65, 1], [.9, .35, .4], [.55, .9, .75], [.8, .82, .88]]; let i = 0;
    for (let s = 0; s < 26; s++) { const near = s < 14, ang = s / 26 * TAU * 5 + rand(.5), r = near ? rand(35, 39) : rand(40, 56), y = near ? rand(5, 46) : rand(8, AQ_FULL - 8), w = (Math.random() < .5 ? 1 : -1) * rand(1.6, 3.4) / r, col = cols[s % cols.length], sz = near ? rand(.6, 1) : rand(.9, 1.5), sp = near ? 5 : 8;
      for (let j = 0; j < 62; j++, i++) { a0.set([ang, r, y, w], i * 4); b0.set([rand(-1, 1) * sp * 2.6, rand(-1, 1) * sp * .45, rand(-1, 1) * sp * .8, sz * rand(.8, 1.2)], i * 4); const v = rand(.8, 1.15); c0.set([col[0] * v, col[1] * v, col[2] * v, rand(TAU)], i * 4); } }
    for (; i < n; i++) { const cc = pick(cols), v = rand(.8, 1.15); a0.set([rand(TAU), rand(33.4, 36.5), 2 + Math.pow(Math.random(), 1.6) * 50, (Math.random() < .5 ? 1 : -1) * rand(.6, 2) / 35], i * 4); b0.set([0, 0, 0, rand(.7, 1.7)], i * 4); c0.set([cc[0] * v, cc[1] * v, cc[2] * v, rand(TAU)], i * 4); }
    A.fishN = i; A.fish = aqAdd(g, aqInst(aqFishGeo(), { aA: [a0, 4], aB: [b0, 4], aC: [c0, 4] }, i), aqMat(`varying vec3 vC;varying vec2 vL;void main(){float st=.8+.2*sin(vL.x*9.+vC.r*20.),bel=smoothstep(-.4,.35,vL.y),body=smoothstep(-.6,-.45,vL.x),sc=.86+.14*sin(vL.x*46.)*sin(vL.y*58.+vL.x*23.),fl=exp(-pow((vL.y+.02)*7.,2.))*body; /* dark back, pale belly, a silver flank that catches the light, a line of scales */
      vec3 c=mix(vec3(dot(vC,vec3(.3,.6,.1))),vC,.5)*st*sc*mix(1.15,.3,bel)*mix(.6,1.,body)*(.22+.75*aqK(vW.y+5.));c+=vec3(.5,.56,.58)*fl*(.25+.35*sin(uTime*2.3+vC.g*31.+vL.x*2.))*aqK(vW.y+5.);c=mix(c,c*vec3(.45,.85,.92),.45)+vec3(.3,.6,.62)*.025;
      c=mix(c,vec3(.02,.03,.04),smoothstep(.07,.03,length(vL-vec2(.62,.08))));gl_FragColor=vec4(mix(c,aqMurk(vW.y),aqFog(vW)),1.);}`, { side: THREE.DoubleSide,
      vert: `attribute vec4 aA,aB,aC;varying vec3 vC;varying vec2 vL;varying vec2 vU;varying vec3 vW;void main(){vU=vec2(0.);vC=aC.rgb;vL=position.xy;float w=aA.w,ph=aC.w,ang=aA.x+uTime*w+aB.x/aA.y,r=aA.y+aB.y+sin(uTime*.5+ph)*.5;
        float y=aA.z+aB.z+sin(uTime*.33+ph*1.7+ang*3.)*.9+sin(ang*2.+aA.x*5.)*6.;y=max(${aqF(AQ_SAND + .5)},min(y,uLevel-.4-.2*fract(ph)));float sz=aB.w;
        vec3 c=vec3(sin(ang)*r,y,cos(ang)*r),f=vec3(cos(ang),0.,-sin(ang))*sign(w),o=vec3(sin(ang),0.,cos(ang));vec3 lp=position*sz;float wag=sin(uTime*(7.+5.*fract(ph*3.))+ph-position.x*2.2)*.26*smoothstep(.4,-1.,position.x)*sz;
        vec3 p=c+f*lp.x+vec3(0.,lp.y,0.)+o*wag;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}` })); }
  // the great shapes: far off, slow, half lost in the murk
  { const mat = aqMat(`varying vec3 vN,vC;varying float vY;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float l=.3+.7*max(0.,n.y*.75+.25),sp=smoothstep(.55,.75,vn(vW.xz*.9+vW.y*.7));
      vec3 c=vC*(1.+.5*sp)*l*(.4+1.2*aqK(vW.y+4.))*(1.+.9*aqCaust(vW.xz*.25)*max(0.,n.y));gl_FragColor=vec4(mix(c,aqMurk(vW.y)*.8,aqFog(vW)*.62*step(vW.y,uLevel)),1.);}`, { side: THREE.DoubleSide,
      vert: `attribute float aF;attribute vec3 aC;uniform float uSw;varying vec3 vN,vC;varying float vY;varying vec2 vU;varying vec3 vW;void main(){vU=vec2(0.);vC=aC;vec3 p=position;p.y+=sin(uTime*uSw-p.x*.24-abs(p.z)*.3)*aF*(1.3+abs(p.z)*.16);
        vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vY=p.y;gl_Position=projectionMatrix*viewMatrix*w;}`, uni: { uSw: { value: .9 } } });
    A.big = [[0, 47, 30, .03, .7, 2.6, 2.3], [0, 56, 58, -.02, .6, .4, 1.6], [1, 42, 12, -.04, 1.2, 2, 2.6], [2, 40, 22, .07, 1.5, 4, 2.2], [2, 44, 46, -.055, 1.5, 1, 2.8]].map(([k, r, y, w, sw, a0, sc]) => { const mt = mat.clone(); mt.uniforms = { ...mat.uniforms, uSw: { value: sw } }; const m = aqAdd(g, aqBeast(k), mt); m.scale.setScalar(sc); return { m, r, y, w, a: a0, k, sw, sz: (k === 0 ? 3.4 : k === 1 ? 1.4 : .8) * sc }; }); }
  // bubbles
  { const n = 420, K = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const col = i % 30; K[i * 4] = hash2(col, 1.3) * TAU + rand(-.4, .4) / 36; K[i * 4 + 1] = 33.2 + hash2(col, 4.1) * 9 + rand(-.3, .3); K[i * 4 + 2] = Math.random(); K[i * 4 + 3] = rand(.12, .45); }
    aqAdd(g, aqInst(new THREE.PlaneGeometry(1, 1), { aK: [K, 4] }, n), aqMat(`varying float vA;void main(){float r=length(vU-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(vec3(.55,.95,.9)*(smoothstep(.55,.95,r)+.25+.7*smoothstep(.35,0.,length(vU-vec2(.36,.66))*2.))*vA,1.);}`, { clear: 1, add: 1,
      vert: `attribute vec4 aK;varying float vA;varying vec2 vU;varying vec3 vW;void main(){vU=uv;float H=max(uLevel-${aqF(AQ_SAND)},.1),f=fract(aK.z+uTime*(2.4+aK.w*6.)/H),a=aK.x+sin(uTime*1.3+aK.z*30.)*.006;vec3 c=vec3(sin(a)*aK.y,${aqF(AQ_SAND)}+f*H,cos(a)*aK.y);vW=c;
        vA=smoothstep(0.,.05,f)*smoothstep(1.,.93,f)*step(1.5,H)*(1.-aqFog(c))*.55;vec4 mv=viewMatrix*vec4(c,1.);mv.xy+=(position.xy)*aK.w*(.6+.6*f);gl_Position=projectionMatrix*mv;}` }), -3); }
  // ---- the glass: one shape, 288 panes. What has become of each pane is a texel (r: how badly cracked, g: gone, b,a: where it was first struck).
  // The same shape carries the water just behind the glass: its glow, shafts of light coming down through it, and the bright line of its surface.
  { const P = [], Uv = [], Pn = [], I = []; for (let k = 0; k < AQ_NR; k++) for (let j = 0; j < AQ_NB; j++) { const a0 = (j - .5) * AQ_D, a1 = (j + .5) * AQ_D, y0 = AQ_Y0 + k * AQ_PH, y1 = y0 + AQ_PH, o = P.length / 3; P.push(Math.sin(a0) * R, y0, Math.cos(a0) * R, Math.sin(a1) * R, y0, Math.cos(a1) * R, Math.sin(a1) * R, y1, Math.cos(a1) * R, Math.sin(a0) * R, y1, Math.cos(a0) * R); Uv.push(0, 0, 1, 0, 1, 1, 0, 1); Pn.push(j, k, j, k, j, k, j, k); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    A.glass = aqAdd(g, aqGeo({ position: [P, 3], uv: [Uv, 2], aP: [Pn, 2] }, I), aqMat(`uniform sampler2D uGr;varying vec2 vP;float hcr(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),h=fract(sin(vec2(dot(i+o,vec2(127.1,311.7)),dot(i+o,vec2(269.5,183.3))))*43758.5453);float d=length(o+h-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
      void main(){vec4 st=texelFetch(uPn,ivec2(int(vP.x+.5),int(vP.y+.5)),0);float un=smoothstep(0.,.2,uLevel-vW.y),ang=atan(vW.x,vW.z),k=aqK(vW.y);vec3 V=normalize(cameraPosition-vW),N=normalize(vec3(-vW.x,0.,-vW.z));float nv=max(dot(N,V),0.),fr=pow(1.-nv,3.);
        float ray=smoothstep(.35,.8,vn(vec2(ang*7.-vW.y*.05,uTime*.1)))*(.35+.65*vn(vec2(ang*19.-vW.y*.14+7.,uTime*.17)))*pow(k,1.4);vec3 add=un*(AQ_HI*ray*.85*(1.+2.2*uFl)+aqMurk(vW.y)*.07);float al=un*.05;
        add+=vec3(.45,.95,.88)*smoothstep(.25,0.,abs(vW.y-uLevel))*.6*step(${aqF(AQ_Y0 + .1)},uLevel);
        vec2 sz=vec2(${aqF(AQ_D * R)},${aqF(AQ_PH)}),q=vU*sz,e=min(q,sz-q);float ed=min(e.x,e.y),pane=1.-step(.5,st.g);
        if(st.g>.5&&st.b>.5){float sc=e.x<e.y?q.y:q.x,th=.1+1.7*abs(fract(sc*.55+vP.x*.37+vP.y*.61)*2.-1.)*vn(vec2(sc*.8+vP.x*9.,vP.y*5.+2.));pane=step(ed,th);} /* teeth of glass left in the frame */
        if(pane>.5){float edge=smoothstep(.4,.1,ed),run=vn(vec2(ang*150.,vW.y*.5+uTime*(1.2+fract(ang*31.))))*vn(vec2(ang*47.,vW.y*.13+uTime*.3)),lamp=pow(.5+.5*cos(ang*${AQ_NB}.),30.)*smoothstep(12.,1.6,vW.y);
          vec3 sky=aqSkyC(reflect(-V,N));float cd=length(cameraPosition-vW),gr=texture2D(uGr,vec2(ang*5.2521,vW.y*.16)).b,g2=texture2D(uGr,vec2(ang*22.918,vW.y*.031)+.37).b;
          float dirt=smoothstep(.8,.95,gr)*.6+smoothstep(.82,.94,g2)*(.35+.65*smoothstep(3.,.3,e.y)); /* a film of salt and lime on the glass: patches of it, and streaks run down from the transoms */
          add+=vec3(.32,.36,.36)*dirt*(.05+.12*fr+.2*uFl)*(1.+un);al+=dirt*.07;
          if(cd<20.){vec2 dg=q*vec2(11.,7.),dc=floor(dg),df=fract(dg)-.5;float dh=h21(dc+vP*17.),dd=length((df-(vec2(h21(dc+3.1),h21(dc+7.7))-.5)*.55)*vec2(1.,.62)),bead=step(.74,dh)*smoothstep(.02+.07*dh,.01,dd)*smoothstep(16.,5.,cd); /* rain standing on it in beads */
            add+=(sky*1.6+vec3(.3,.36,.4)+vec3(1.,.55,.2)*lamp*2.)*bead*(.2+.5*smoothstep(.0,.06,dd+df.y*.1));al+=bead*.2;}
          add+=sky*(fr*1.2+.1)+vec3(.35,.6,.58)*edge*.1+vec3(.6,.75,.8)*smoothstep(.5,.75,run)*.06*(1.+4.*uFl)+vec3(.6,.7,.9)*uFl*.07+vec3(1.,.55,.2)*lamp*.14;al+=fr*.55+edge*.4+.05;
          if(st.g>.5){add+=vec3(.5,.8,.8)*.09+vec3(.8,.9,1.)*uFl*.3;al+=.32;}
          float c=st.r;if(c>0.&&st.g<.5){vec2 hp=st.ba*sz;float d=length(q-hp),web=hcr(q*1.15+vP*7.3),web2=hcr(q*3.1+vP*3.7),a2=atan(q.y-hp.y,q.x-hp.x);
            float rad=smoothstep(.06,0.,abs(fract(a2*1.75+vn(vec2(d*1.5,vP.x))*.35)-.5)*d)*smoothstep(c*11.+.5,c*3.,d),ln=max(smoothstep(.05,.008,web)*smoothstep(c*10.+.4,c*10.-1.6,d),smoothstep(.06,.01,web2)*smoothstep(c*5.,c*5.-1.2,d)*step(.45,c));
            float L=min(1.,max(ln,rad)+exp(-d*d*5.)*1.2);add+=vec3(.75,.95,1.)*L*(.5+.3*un+2.*uFl);al=min(1.,al+L*.65+c*.08);}}
        if(al<.004&&dot(add,add)<1e-5)discard;gl_FragColor=vec4(add,al);}`, { uni: { uGr: { value: aqTex('patina_n') } }, clear: 1, pre: 1, side: THREE.DoubleSide, vert: 'attribute vec2 aP;varying vec2 vP;varying vec2 vU;varying vec3 vW;void main(){vU=uv;vP=aP;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}' }), -2); }
  // ---- rain and mist between you and the wall: the top of the glass is lost in it, and sheets of rain drift across in the wind
  A.veil = aqAdd(g, new THREE.CylinderGeometry(31.25, 31.25, 104, 48, 1, true).translate(0, 56, 0), aqMat(`void main(){float h=vW.y,ang=atan(vW.x,vW.z),mist=smoothstep(20.,72.,h),n=fbm(vec2(ang*3.+uTime*.03,h*.035-uTime*.06)),gu=sin(uTime*.23)+.5*sin(uTime*.61+1.7);
      float stv=vn(vec2(ang*150.+h*.012*gu*14.,h*.07+uTime*3.2))*vn(vec2(ang*9.+uTime*.12*gu,h*.015+uTime*.35)),al=mist*(.45+.55*n)+smoothstep(.4,.75,stv)*.11*(.3+.7*n)*smoothstep(4.,12.,h);
      vec3 c=mix(vec3(.2,.25,.29),vec3(.13,.17,.2),n)*(1.+2.6*uFl*(.4+n));gl_FragColor=vec4(c*al,al);}`, { clear: 1, pre: 1, side: THREE.BackSide }), .5);
  // ---- water through a broken pane: one arching sheet for each pane, drawn only while the water stands above that pane's sill
  { const J = new Float32Array(AQ_NP * 3), T = new Float32Array(AQ_NP).fill(-1); for (let i = 0; i < AQ_NP; i++) { J[i * 3] = (i % AQ_NB) * AQ_D; J[i * 3 + 1] = AQ_Y0 + (i / AQ_NB | 0) * AQ_PH; J[i * 3 + 2] = hash2(i, 9.1); }
    const ge = aqInst(new THREE.PlaneGeometry(1, 1, 10, 18), { aJ: [J, 3], aT: [T, 1] }, AQ_NP); A.jetT = ge.attributes.aT; A.jetJ = ge.attributes.aJ;
    const JET = `float head=uLevel-aJ.y,on=step(0.,aT)*smoothstep(0.,.6,head),age=uTime-aT,T=sqrt(aJ.y/4.9)+.5,v0=min(2.2*sqrt(max(head,0.))+1.2,11./T)*(1.+.25*exp(-age*1.6));vec3 inw=-vec3(sin(aJ.x),0.,cos(aJ.x)),tg=vec3(cos(aJ.x),0.,-sin(aJ.x));`;
    A.jets = aqAdd(g, ge, aqMat(`varying float vOn,vS,vH,vF;void main(){if(vOn<.01)discard;float u=vU.x-.5,v=vU.y,n=fbm(vec2(u*5.+vS*9.,v*9.-uTime*(3.4+vS))),sk=vn(vec2(u*30.+vS*9.,v*5.-uTime*(5.+vS))),sk2=vn(vec2(u*11.-vS*4.,v*3.-uTime*(3.+vS)));
      float foam=smoothstep(.5,.9,n*.7+vF*.5+pow(abs(u*2.),3.)*.4+sk2*.15);vec3 c=mix(mix(vec3(.01,.1,.14),vec3(.05,.36,.4),vH),vec3(.74,.9,.93),foam)+vec3(.6,.9,.9)*smoothstep(.6,.82,sk)*.22;c*=(.75+.3*sk2)*(1.+2.2*uFl);
      float al=vOn*smoothstep(.5,.3,abs(u)*(1.+.25*sk*vF))*smoothstep(1.,.9,v)*mix(.72,.95,foam)*mix(1.,.42,smoothstep(4.,36.,uMany))*(1.-.35*vF*smoothstep(.3,.7,sk2));gl_FragColor=vec4(c*al,al);}`, { clear: 1, pre: 1, side: THREE.DoubleSide,
      vert: `attribute vec3 aJ;attribute float aT;varying float vOn,vS,vH,vF;varying vec2 vU;varying vec3 vW;void main(){vU=uv;vS=aJ.z;${JET}vOn=on*smoothstep(0.,.25,age);
        float hh=clamp(head,0.,${aqF(AQ_PH)}),u=position.x,v=uv.y,fall=min(v/.82,1.),ex=max(v-.82,0.)/.18,t=fall*T;vF=fall;
        float base=max(aJ.y-4.9*t*t,max(uWy,0.)+.05),H=(hh*.72*pow(1.-fall,1.6)+.5+.5*fall)*(1.-.75*ex),arch=1.-pow(abs(u*2.),3.);vH=arch*(1.-fall);
        float wd=${aqF(AQ_D * R * .94)}*mix(1.,.62,smoothstep(3.,20.,aJ.y))*(1.+.5*fall+1.6*ex)*(1.+.03*sin(uTime*3.+aJ.z*20.+v*5.));
        vec3 p=-inw*${aqF(R - .25)}+inw*(v0*t+ex*(3.+.4*v0))+tg*(u*wd)+vec3(0.,base+arch*H,0.);if(on<.01)p=vec3(0.,-50.,0.);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}` }), 1);
    A.mist = aqAdd(g, aqInst(new THREE.PlaneGeometry(1, 1), { aJ: [J, 3], aT: [T, 1] }, AQ_NP), aqMat(`varying float vOn,vS;void main(){if(vOn<.01)discard;vec2 q=(vU-.5)*2.;float r=length(q*vec2(1.,1.15)+vec2(0.,.25)),n=fbm(vU*2.6+vec2(vS*9.+uTime*.12,-uTime*.55)),al=smoothstep(1.,.15,r)*smoothstep(.25,.75,n)*.5*vOn/(1.+.07*uMany);
      gl_FragColor=vec4(vec3(.6,.74,.77)*(1.+2.4*uFl)*al,al);}`, { clear: 1, pre: 1, side: THREE.DoubleSide,
      vert: `attribute vec3 aJ;attribute float aT;varying float vOn,vS;varying vec2 vU;varying vec3 vW;void main(){vU=uv;vS=aJ.z;${JET}vOn=on*smoothstep(T*.8,T*.8+1.2,age);float sz=4.+1.5*sqrt(aJ.y)+.9*sqrt(max(head,0.)),rg=v0*T+1.5;
        vec3 c=-inw*(${aqF(R - .25)}-rg)+vec3(0.,max(uWy,0.)+sz*.32,0.);vW=c;vec4 mv=viewMatrix*vec4(c,1.);mv.xy+=position.xy*sz*vec2(1.7,1.);if(on<.01)mv=vec4(0.,0.,9.,1.);gl_Position=projectionMatrix*mv;}` }), 2);
    A.mist.geometry.setAttribute('aT', A.jetT); }
  // ---- standing water on the platform, and its fall over the edge. It lies just under the stones until the tank is opened, so that holes hold puddles
  { const P = [], K = [], I = [], N = 72; P.push(0, 0, 0); K.push(0); for (let i = 0; i <= N; i++) { const a = i / N * TAU, s = Math.sin(a), c = Math.cos(a); P.push(s * 29.93, 0, c * 29.93, s * 29.96, 0, c * 29.96, s * 30.05, -1.8, c * 30.05); K.push(0, 1, 2); if (i < N) { const o = 1 + i * 3; I.push(0, o, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); } }
    { const t = A.bayTex = new THREE.DataTexture(A.bay, AQ_NB, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; }
    A.pond = aqAdd(g, aqGeo({ position: [P, 3], aK: [K, 1] }, I), aqMat(`varying float vK;uniform sampler2D uBay;void main(){vec3 V=normalize(cameraPosition-vW);float r=length(vW.xz),over=smoothstep(0.,.07,uWy);
      if(vK>.5){float n=vn(vec2(atan(vW.x,vW.z)*90.,vW.y*3.+uTime*5.));float al=over*(.35+.5*n)*smoothstep(-1.9,-.6,vW.y);gl_FragColor=vec4(mix(vec3(.1,.4,.42),vec3(.8,.93,.95),n)*al,al);return;}
      vec3 rp=aqRip(vW.xz);vec2 fl=vW.xz/max(r,.1);float n=vn(vW.xz*1.4-fl*uTime*1.3)+.5*vn(vW.xz*3.1-fl*uTime*2.1),mv=over*(.3+.7*smoothstep(8.,29.,r));
      vec3 N=normalize(vec3(rp.x*.22+(n-.75)*.1*mv,1.,rp.y*.22+(vn(vW.zx*1.7+uTime)-.5)*.1*mv));float fr=.03+.97*pow(1.-max(dot(N,V),0.),4.5),dp=max(0.,uWy+markAt(vW.xz).a*1.6)+.06;
      vec3 body=mix(vec3(.02,.11,.12),vec3(.006,.04,.055),clamp(dp*2.2,0.,1.));float al=clamp(.3+dp*1.5,0.,.82),foam=over*smoothstep(.62,.95,n*.6+smoothstep(27.,29.9,r)*.5)*.5;
      float sd=length(vW.xz-uSpk.xy),st=uTime-uSpk.z,spk=step(0.,st)*smoothstep(.9,0.,st)*smoothstep(1.2,0.,abs(sd-st*13.))*(.4+.6*vn(vec2(atan(vW.x-uSpk.x,vW.z-uSpk.y)*9.,uTime*30.)));
      vec4 by=texture(uBay,vec2(atan(vW.x,vW.z)/6.2832+${aqF(.5 / AQ_NB)},.5));float ir=by.r*32.,ch=by.g*(smoothstep(5.,0.,abs(r-ir))*.8+.22*smoothstep(ir-1.,ir+4.,r))*(.35+.65*vn(vW.xz*1.3+fl*uTime*2.5))*over;
      float wd=length(vW.xz-uWv.xy),wt=uTime-uWv.z,wv=step(0.,wt)*smoothstep(4.5,1.5,wt)*smoothstep(1.8,0.,abs(wd-wt*11.))*(.4+.6*vn(vW.xz*2.-uTime*2.)),f2=min(1.,ch+wv);
      gl_FragColor=vec4(body*al+aqEnv(vW,reflect(-V,N))*fr*1.4+vec3(.75,.9,.92)*(foam+rp.z*.05)+vec3(.8,.93,.95)*f2*.7+vec3(.55,.75,1.4)*spk*1.6,max(max(al,fr),f2*.7));}`, { clear: 1, pre: 1, mark: 1, side: THREE.DoubleSide, uni: { uBay: { value: A.bayTex } }, vert: 'attribute float aK;varying float vK;varying vec2 vU;varying vec3 vW;void main(){vU=vec2(0.);vK=step(.5,aK);vec4 w=modelMatrix*vec4(position,1.);if(aK>1.5)w.y=position.y;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}' }), 0); }
  // ---- shards of glass: thrown, tumbling, and lying where they land for a while
  { const n = A.shCap = 1440, O = new Float32Array(n * 4).fill(-99), V = new Float32Array(n * 4), ge = aqInst(aqGeo({ position: [[-.5, -.4, 0, .6, -.3, 0, -.1, .6, 0], 3] }), { aO: [O, 4], aV: [V, 4] }, n); A.shO = ge.attributes.aO; A.shV = ge.attributes.aV;
    aqAdd(g, ge, aqMat(`varying float vG;void main(){float al=.55+.4*vG;gl_FragColor=vec4((vec3(.4,.75,.75)*.25+vec3(.9,1.,1.)*vG*(1.+3.*uFl))*al,al);}`, { clear: 1, pre: 1, side: THREE.DoubleSide,
      vert: `attribute vec4 aO,aV;varying float vG;varying vec2 vU;varying vec3 vW;void main(){vU=vec2(0.);float t=uTime-aO.w,sz=aV.w*smoothstep(7.5,5.,t)*step(0.,t),g=9.,tl=(aV.y+sqrt(aV.y*aV.y+2.*g*max(aO.y-.04,0.)))/g,tt=min(t,tl),rest=step(tl,t);
        vec3 c=aO.xyz+aV.xyz*tt-vec3(0.,.5*g*tt*tt,0.);c.y=max(c.y,max(uWy,0.)*rest+.04);float sd=fract(aV.w*91.7),ra=tt*(3.+9.*sd)*(1.-rest),rb=sd*6.28+tt*(2.+5.*fract(sd*7.));vec3 q=position*sz;
        q.yz=mix(vec2(q.y*cos(ra)-q.z*sin(ra),q.y*sin(ra)+q.z*cos(ra)),vec2(0.,q.y),rest);q.xz=vec2(q.x*cos(rb)-q.z*sin(rb),q.x*sin(rb)+q.z*cos(rb));
        vec3 nn=normalize(vec3(sin(rb)*cos(ra),sin(ra)+rest,cos(rb)*cos(ra)));vec3 p=c+q;vG=pow(abs(dot(nn,normalize(cameraPosition-p+vec3(0.,6.,0.)))),5.)*(1.-.75*rest);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}` }), 2); }
  // ---- fish washed out onto the stones
  { const m = A.flopM = new THREE.InstancedMesh(aqFishGeo(), new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 vC;varying vec2 vL;void main(){vC=instanceColor;vL=position.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vC;varying vec2 vL;void main(){vec3 c=vC*(.55+.45*sin(vL.x*9.))*mix(1.2,.6,smoothstep(-.4,.35,vL.y));c=mix(c,vec3(.02),smoothstep(.07,.03,length(vL-vec2(.62,.08))));gl_FragColor=vec4(c*.6,1.);}' }), 40); tmpM.makeScale(0, 0, 0); for (let i = 0; i < 40; i++) { m.setMatrixAt(i, tmpM); m.setColorAt(i, aqC.set('#fff')); } m.frustumCulled = false; g.add(m); }
  // ---- rain: streaks that fall round you wherever you stand, rings where the drops land
  { const n = 1500, S = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) S[i] = Math.random();
    A.rain = aqAdd(g, aqInst(new THREE.PlaneGeometry(1, 1), { aS: [S, 4] }, n), aqMat(`varying float vA;void main(){float x=abs(vU.x-.5)*2.;gl_FragColor=vec4(vec3(.7,.8,.88)*(.55+2.5*uFl),1.)*vA*(1.-x*x)*smoothstep(0.,.3,vU.y)*smoothstep(1.,.5,vU.y);}`, { clear: 1, add: 1, side: THREE.DoubleSide,
      vert: `attribute vec4 aS;varying float vA;varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec3 cam=cameraPosition;vec2 xz=cam.xz+mod(aS.xy*26.-cam.xz,26.)-13.;float sp=19.+9.*aS.w,y=mod(aS.z*18.-uTime*sp,18.)-2.;
        vec3 c=vec3(xz.x,y,xz.y),dn=normalize(vec3(.09,-1.,.05)),sd=normalize(cross(dn,c-cam));float d=length(c-cam),len=1.1+.9*aS.w;vec3 p=c+dn*(uv.y-.5)*len+sd*(position.x)*(.016+.0032*d);
        vA=(.3+.5*aS.w)*smoothstep(2.,7.,d)*step(length(xz),${aqF(R - .5)})*step(max(uWy,0.),y);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}` }), 3);
    const m = 240, S2 = new Float32Array(m * 4); for (let i = 0; i < m * 4; i++) S2[i] = Math.random();
    aqAdd(g, aqInst(new THREE.PlaneGeometry(1, 1), { aS: [S2, 4] }, m), aqMat(`varying float vA,vK;void main(){vec2 q=vU-.5;float r=length(q)*2.,a=vK>.5?smoothstep(.5,0.,abs(q.x)*(1.5+3.*vU.y))*smoothstep(1.,.2,vU.y)*step(.05,vU.y):smoothstep(.16,0.,abs(r-.8))*step(r,1.);gl_FragColor=vec4(vec3(.6,.75,.82)*(1.+3.*uFl),1.)*a*vA;}`, { clear: 1, add: 1, side: THREE.DoubleSide,
      vert: `attribute vec4 aS;varying float vA,vK;varying vec2 vU;varying vec3 vW;void main(){vU=uv;vK=step(.55,aS.w);vec3 cam=cameraPosition;float T=uTime*(2.2+aS.w)+aS.z*7.,n=floor(T),f=fract(T);vec2 h=fract(aS.xy+vec2(n*.618,n*.377)),xz=cam.xz+mod(h*30.-cam.xz,30.)-15.;
        float y=max(uWy,0.)+.03,s=vK>.5?.16+.14*sin(f*3.14):.1+.5*f;vec3 p=vK>.5?vec3(xz.x,y,xz.y)+vec3(position.x*s*.6,(position.y+.5)*s*1.3,0.):vec3(xz.x+position.x*s,y,xz.y+position.y*s);
        vA=(1.-f)*.4*step(length(xz),29.8);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}` }), 3); }
  A.lensM = aqAdd(g, new THREE.PlaneGeometry(1, 1), aqMat(`uniform vec2 uLs;void main(){vec2 p=vU*vec2(uLs.x,1.)*9.;vec2 c=floor(p),f=fract(p);float h=h21(c+uLs.y),rad=(.07+.2*h21(c+uLs.y+3.3))*step(.72,h);vec2 ctr=vec2(h21(c+1.7+uLs.y),h21(c+4.1+uLs.y))*.5+.25;
      vec2 dq=(f-ctr)*vec2(1.+.5*sin(h*40.),.7);dq.y-=max(f.y-ctr.y,0.)*.0;float d=length(dq)/max(rad,.001)+(vn(f*9.+h*7.)-.5)*.5,drop=smoothstep(1.,.6,d)*step(.001,rad),hl=smoothstep(.5,0.,length(f-ctr-vec2(-.3,.3)*rad)/max(rad,.001))*drop;
      float tr=step(.72,h)*smoothstep(.035,0.,abs(f.x-ctr.x))*smoothstep(ctr.y+rad,1.,f.y)*smoothstep(ctr.y+(1.-uLens)*1.5,ctr.y,f.y)*.0,run=smoothstep(.8,.97,vn(vec2(vU.x*uLs.x*34.,vU.y*1.5+uTime*.7+uLs.y)))*.09;
      float k=smoothstep(0.,.4,uLens),al=(drop*.16+run+tr)*k;gl_FragColor=vec4(vec3(.7,.86,.9)*(drop*.14+hl*.5+run+tr)*k*(1.+2.*uFl),al);}`, { clear: 1, pre: 1, back: 1, uni: { uLs: { value: new THREE.Vector2(2, 0) } },
      vert: 'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vW=vec3(0.);gl_Position=vec4(position.xy*2.,0.,1.);}' }), 60); A.lensM.visible = false;
  g.visible = false; scene.add(g);
}
// ---- everything that can be broken, besides the glass and the floor: made once, the first time the arena is entered.
// Ribs stand between the bays, nine lengths each; transoms run from rib to rib over every row of glass; the plinth is thirty-two stone blocks, a lamp on each.
function aquaProps() {
  const A = AQUA, g = A.g, R = AQ_R, hw = AQ_D / 2, H = AQ_PH, at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r], mk = (ge, cap) => { const k = pool(ge, A.mat, cap, false); g.add(k.m); return k; };
  const BZ = '#8f7a5c', BD = '#5c4f3e', VG = '#6f8c82', RV = '#b89a62', RN = '#74ab9f', ST = '#7b7f80', SD = '#66696a', B = HALL_B, pl = (o, rough = .5) => ({ ...o, m: 'plain', rough });
  // a rib: bronze, a fin down its inner face, collars gone green, a line of rivets
  const rib = [[B, BZ, pl({ s: [.5, H, .9] })], [B, BD, pl({ p: [0, 0, -.52], s: [.2, H - .7, .32] }, .45)], [B, VG, pl({ p: [0, H / 2 - .24, 0], s: [.8, .48, 1.15] }, .65)], [B, VG, pl({ p: [0, -H / 2 + .24, 0], s: [.8, .48, 1.15] }, .65)], [B, VG, pl({ s: [.66, .3, 1.04] }, .65)]];
  for (const y of [-2.6, 2.6]) for (const x of [-.3, .3]) rib.push([B, RV, { p: [x, y, -.34], s: [.13, .13, .13], m: 'metal' }]);
  // a pier: every fourth rib is carved stone, banded in bronze, with a line of runes that glow and a lantern hung from it at every storey
  const pier = [[B, ST, { s: [1.5, H, 1.7], m: 'stone' }], [B, SD, { p: [0, 2.3, -.83], s: [.95, 3.3, .08], m: 'stone' }], [B, SD, { p: [0, -2.3, -.83], s: [.95, 3.3, .08], m: 'stone' }], [B, RN, { p: [0, 0, -.87], s: [1.2, .2, .05], g: .38, m: 'stone' }],
    [B, BZ, pl({ p: [0, H / 2 - .25, 0], s: [1.72, .5, 1.92] }, .45)], [B, BZ, pl({ p: [0, -H / 2 + .25, 0], s: [1.72, .5, 1.92] }, .45)], [B, VG, pl({ p: [0, H / 2 - .62, 0], s: [1.6, .14, 1.8] }, .65)], [B, VG, pl({ p: [0, -H / 2 + .62, 0], s: [1.6, .14, 1.8] }, .65)],
    [B, BD, pl({ p: [0, 3.5, -1.25], s: [.1, .1, .9] })], [B, BD, pl({ p: [0, 3.15, -1.6], s: [.05, .6, .05] })], [B, BD, pl({ p: [0, 2.82, -1.6], s: [.44, .08, .44] })], [B, BD, pl({ p: [0, 2.1, -1.6], s: [.44, .08, .44] })], [new THREE.SphereGeometry(1, 8, 6), '#ffb060', pl({ p: [0, 2.46, -1.6], s: [.2, .3, .2], g: 3.6 })]];
  for (const y0 of [2.3, -2.3]) for (const [x, y, w, h] of [[0, 1.2, .5, .07], [-.22, .75, .07, .7], [.22, .55, .07, 1.1], [0, .15, .36, .07], [0, -.55, .07, .9], [0, -1.2, .5, .07], [.17, -.6, .26, .07]]) pier.push([B, RN, { p: [x * (y0 > 0 ? 1 : -1), y0 + y, -.885], s: [w, h, .03], g: .32, m: 'stone' }]);
  // a transom: a bronze rail with runes along it, and under it a pointed arch that springs from rib to rib
  const tr = [[aqArc(R - .4, R + .4, .6, hw - .011, 2), BZ, pl({})], [aqArc(R - .56, R - .38, .26, hw - .011, 2), RV, pl({ p: [0, 0, -.47] }, .4)], [aqArc(R - .44, R + .44, .12, hw - .011, 1), VG, pl({ p: [0, .34, 0] }, .65)]];
  for (let i = -1; i <= 1; i++) { const f = i * hw * .5; tr.push([B, RN, pl({ p: [(R - .585) * Math.sin(f), 0, (R - .585) * Math.cos(f) - R], r: [0, f, 0], s: [i % 2 ? .6 : .14, i % 2 ? .1 : .3, .04], g: .4 })]); }
  { const Wh = AQ_D * R / 2 * .93, pt = u => [Wh * (1 - Math.pow(u, 1.5)), -.36 - 2.7 * Math.pow(1 - u, 1.6)]; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const a = pt(i / 3), b = pt((i + 1) / 3), x = (a[0] + b[0]) / 2 * sd, y = (a[1] + b[1]) / 2; tr.push([B, i % 2 ? BD : BZ, pl({ p: [x, y, Math.sqrt(R * R - x * x) - R - .12], r: [0, 0, Math.atan2(b[1] - a[1], (b[0] - a[0]) * sd)], s: [Math.hypot(b[0] - a[0], b[1] - a[1]) + .06, .17, .22] })]); }
    tr.push([B, RN, pl({ p: [0, -.5, -.2], s: [.16, .16, .05], g: .5 })]); }
  const kP = mk(mergeParts(rib), AQ_NP), kQ = mk(mergeParts(pier), AQ_NB / 4 * AQ_NR), kT = mk(mergeParts(tr), AQ_NP);
  const kB = mk(mergeParts([[aqArc(31.2, 32.8, .95, hw - .002), '#75797a', { m: 'stone' }], [aqArc(31.12, 32.3, .14, hw - .002), BZ, pl({ p: [0, .5, -.38] }, .4)], [new THREE.CylinderGeometry(.07, .1, .9, 6), BD, pl({ p: [0, .95, -.55] })], [hallBowl(), BZ, pl({ p: [0, 1.36, -.55], s: .5 })], [new THREE.SphereGeometry(1, 8, 6), '#ffb060', pl({ p: [0, 1.68, -.55], s: [.3, .22, .3], g: 3.2 })]]), AQ_NB);
  const add = (b, kind, j, k, hp, x, z, y, len) => { b.fixed = 1; const f = { b, kind, j, k, hp, max: hp, x, z, y, len }; b.aq = f; A.frame.push(f); return f; };
  for (let j = 0; j < AQ_NB; j++) { const ap = (j - .5) * AQ_D, [px, pz] = at(ap, R), ab = j * AQ_D, [bx, bz] = at(ab, R), [cx, cz] = at(ab, 32), big = j % 4 === 0;
    for (let k = 0; k < AQ_NR; k++) { const y = AQ_Y0 + (k + .5) * H; (A.ps[j * AQ_NR + k] = add(body(big ? kQ : kP, { x: px, z: pz, y, ry: ap, r: big ? .9 : .6, lay: 1, c: AQ_TINT[(j + k) % 4] }), 0, j, k, big ? 300 : 80, px, pz, y, H / 2)).pier = big;
      const ty = AQ_Y0 + (k + 1) * H; A.tr[j * AQ_NR + k] = add(body(kT, { x: bx, z: bz, y: ty, ry: ab, r: .45, c: AQ_TINT[(j * 3 + k + 1) % 4] }), 1, j, k, 55, bx, bz, ty, 2.8); }
    A.bs[j] = add(body(kB, { x: cx, z: cz, y: .25 + .475, ry: ab, r: .8 }), 2, j, 0, 90, cx, cz, .72, 2.8); }
}
// ---- where things stand, and where a spell ends
function aquaFloorAt(x, z) { const L = Math.hypot(x, z); return L < 29.9 ? hallDip(x, z) : L < 31.2 ? -1.9 : AQ_SAND; }
const aqPane = (x, y, z) => { const k = Math.floor((y - AQ_Y0) / AQ_PH); return k < 0 || k >= AQ_NR ? -1 : k * AQ_NB + aqBay(Math.atan2(x, z)); };
function aquaOut(p) {
  const L = Math.hypot(p.x, p.z); if (L < 29.9) return false; if (L < 31.4) return p.y < -1.75; const A = AQUA;
  if (L < 33.2) { if (p.y > AQ_TOP + .5) return false; const a = Math.atan2(p.x, p.z), j = aqBay(a); if (p.y < AQ_Y0) return !!A.bs[j]?.b.fixed || p.y < AQ_SAND + .15; const i = aqPane(p.x, p.y, p.z); if (i < 0) return true; if (!A.st[i]) return true;
    const x = a / AQ_D + .5, n = Math.round(x), jp = (n % AQ_NB + AQ_NB) % AQ_NB; return Math.abs(x - n) * AQ_D * AQ_R < .5 && !!A.ps[jp * AQ_NR + (i / AQ_NB | 0)]?.b.fixed; }
  return p.y < AQ_SAND + .15 || L > 62 || p.y > 130 || (p.y < A.level && L > 40);
}
// ---- the glass is struck. Each pane keeps count of what it has taken: it cracks from the place it was first hit, and when it has taken all it can it goes.
function aquaCrack(i, d, a, y) {
  const A = AQUA; if (A.st[i] || !(d > 0)) return; const j = i % AQ_NB, k = i / AQ_NB | 0, D = A.data, was = D[i * 4]; A.hp[i] -= d; if (A.hp[i] <= 0) return aquaShatter(i, 1);
  if (!was) { D[i * 4 + 2] = clamp(angDiff(a, (j - .5) * AQ_D) / AQ_D, .08, .92) * 255; D[i * 4 + 3] = clamp((y - AQ_Y0 - k * AQ_PH) / AQ_PH, .08, .92) * 255; }
  D[i * 4] = Math.max(was, Math.min(255, 70 + 185 * (1 - A.hp[i] / A.max[i]))); A.tex.needsUpdate = true; aqV.set(Math.sin(a) * 31.6, y, Math.cos(a) * 31.6);
  if (A.fxN++ < 4) { sfx('gcrack', Math.min(.9, .35 + d * .02), aqV, .09); for (let n = 0; n < 5; n++) P(aqV, aqQ.set(-Math.sin(a) * rand(1, 4) + rand(-2, 2), rand(-1, 3), -Math.cos(a) * rand(1, 4) + rand(-2, 2)), { col: '#dffcff', b: 2.5, size: rand(.04, .09), life: rand(.4, .9), grav: 8, drag: .4, end: 0 }); }
}
// A pane goes: shards, and if the water stands above its sill, the water. loud: this one was struck, not merely let go by its frame.
function aquaShatter(i, loud) {
  const A = AQUA; if (A.st[i]) return; A.st[i] = 1; A.hp[i] = 0; A.data[i * 4 + 1] = A.data[i * 4 + 2] = 255; A.tex.needsUpdate = true; A.nb++; game.broken = (game.broken || 0) + 1; const j = i % AQ_NB, k = i / AQ_NB | 0, a = j * AQ_D, y0 = AQ_Y0 + k * AQ_PH, wet = A.level > y0 + .4, sn = Math.sin(a), cs = Math.cos(a), t = time.value;
  A.jetT.setX(i, t); A.jetT.needsUpdate = true; const O = A.shO, V = A.shV, pw = wet ? 4 + 2.2 * Math.sqrt(Math.max(0, A.level - y0)) : 3;
  for (let n = 0; n < 34; n++) { const s = A.shN = (A.shN + 1) % A.shCap, u = rand(-.46, .46) * AQ_D, yy = y0 + rand(.3, AQ_PH - .3), v = pw * rand(.35, 1.25); O.setXYZW(s, Math.sin(a + u) * 31.8, yy, Math.cos(a + u) * 31.8, t + rand(0, .12)); V.setXYZW(s, -sn * v + rand(-2.5, 2.5), rand(-1, 4.5), -cs * v + rand(-2.5, 2.5), rand(.12, .6)); } O.needsUpdate = V.needsUpdate = true;
  const q = aqV.set(sn * 31, y0 + AQ_PH * .4, cs * 31), dC = q.distanceTo(camera.position), T = aqJetT(y0), rg = aqRange(A.level - y0, y0);
  if (wet && t > (A.wvT || 0)) { A.wvT = t + 1.2; A.U.uWv.value.set(sn * (AQ_R - rg), cs * (AQ_R - rg), t + T * .8); } /* the wave that runs out over the platform from where it lands */
  if (wet && dC < 24 && game.mode === 'play') { A.lens = Math.max(A.lens, dC < 14 ? 1 : .6); A.lensM.material.uniforms.uLs.value.y = rand(99); }
  if (A.fxN++ > 5) return; sfx('gbreak', loud ? .95 : .7, q, .07); shake((loud ? .3 : .12) * (dC < 20 ? 1.7 : 1) * (wet ? 1.3 : 1));
  if (wet) { sfx('gush', .9, q, .5); boom(.3); for (let n = 0; n < 9; n++) spr('splash', aqQ.set(sn * rand(27, 30.5) + rand(-3, 3), y0 + rand(.5, 7), cs * rand(27, 30.5) + rand(-3, 3)), { v: v3(-sn * rand(4, 13), rand(2, 7), -cs * rand(4, 13)), size: rand(3, 6), life: rand(.7, 1.2), grav: 9, rot: rand(-.3, .3) });
    ELEM.water(q, 26, 9, { size: .4, v: v3(-sn * 10, 3, -cs * 10), spread: 3 }); vapour(q, 5, 3.4, .32, { v: v3(-sn * 4, 1, -cs * 4) }); if (k < 3) for (let n = 2 + (Math.random() * 4 | 0); n > 0; n--) aquaFlop(sn * 31.3, y0 + rand(.6, 3), cs * 31.3, -sn, -cs, pw); }
}
function aquaFlop(x, y, z, dx, dz, pw) { const A = AQUA, s = A.flN = ((A.flN || 0) + 1) % 40, f = A.flops[s] = { p: v3(x, y, z), v: v3(dx * pw * rand(.5, 1.1) + rand(-2, 2), rand(1, 4), dz * pw * rand(.5, 1.1) + rand(-2, 2)), t: 0, a: rand(TAU), s: rand(.2, .42), on: 1 }; A.flopM.setColorAt(s, aqC.set(pick(['#c8d8e0', '#ff9a30', '#f0d040', '#58a8ff', '#e86070']))); A.flopM.instanceColor.needsUpdate = true; return f; }
// A piece of the frame is let go: it comes down into the arena, the water behind it helping.
function aquaDrop(f) {
  const A = AQUA, b = f.b; if (!b.fixed) return; b.fixed = 0; f.hp = 0; A.nf = (A.nf || 0) + 1; const L = Math.hypot(f.x, f.z) || 1, pw = f.y < 12 ? (A.level > f.y ? 5 : 2.5) * rand(.6, 1.2) : Math.random() < .3 ? rand(.3, 1.6) : -rand(.8, 3); wake(b, -f.x / L * pw + rand(-1.5, 1.5), rand(0, 2.5), -f.z / L * pw + rand(-1.5, 1.5));
  if (A.fxN++ < 6) { smoke(aqV.set(f.x, f.y, f.z), 2, '#7d8a8c', 1.6, 1.2); sfx(f.kind === 2 ? 'stone' : 'thud', .5, aqV, .1); }
}
// What no longer has anything under it, or anything to hold it, follows.
function aquaSettle() {
  const A = AQUA, N = AQ_NR, NB = AQ_NB, M = NB * N, Pq = A.ps, Tq = A.tr, ok = new Uint8Array(M * 2), q = [], fx = (j, k, l) => l[((j + NB) % NB) * N + k].b.fixed;
  const go = (l, o, j, k) => { if (k < 0 || k >= N) return; const i = ((j + NB) % NB) * N + k; if (!ok[o + i] && l[i].b.fixed) { ok[o + i] = 1; q.push(o + i); } };
  for (let j = 0; j < NB; j++) if (A.bs[j].b.fixed || A.bs[(j + NB - 1) % NB].b.fixed) go(Pq, 0, j, 0);
  while (q.length) { const v = q.pop(), i = v % M, j = i / N | 0, k = i % N; if (v < M) { go(Pq, 0, j, k - 1); go(Pq, 0, j, k + 1); go(Tq, M, j, k); go(Tq, M, j - 1, k); go(Tq, M, j, k - 1); go(Tq, M, j - 1, k - 1); } else { go(Pq, 0, j, k); go(Pq, 0, j + 1, k); go(Pq, 0, j, k + 1); go(Pq, 0, j + 1, k + 1); } }
  for (let i = 0; i < M; i++) { if (Pq[i].b.fixed && !ok[i]) aquaDrop(Pq[i]); if (Tq[i].b.fixed && !ok[M + i]) aquaDrop(Tq[i]); }
  for (let k = 0; k < N; k++) for (let j = 0; j < NB; j++) { const i = k * NB + j, hold = fx(j, k, Pq) && fx(j + 1, k, Pq) && fx(j, k, Tq); if (!A.st[i]) { if (!hold || (k ? !fx(j, k - 1, Tq) : !A.bs[j].b.fixed)) aquaShatter(i, 0); } else if (A.data[i * 4 + 2] && !hold) { A.data[i * 4 + 2] = 0; A.tex.needsUpdate = true; } }
}
// A blast near the wall: every pane and every piece of frame it reaches takes its share.
function aquaBlast(p, r, sch, dmg) {
  const A = AQUA; if (!A.own || !(dmg > 2)) return; let L = Math.hypot(p.x, p.z), y = p.y ?? 0; const Rr = r + .9, dr = Math.abs(AQ_R - L); if (L + Rr < AQ_R - .9) return; const a = Math.atan2(p.x, p.z), d0 = dmg * (TOUGH[sch] || 1);
  if (L > AQ_R + 1.2 && !(aqPane(p.x, y, p.z) >= 0 && A.st[aqPane(p.x, y, p.z)])) L = AQ_R; const dd = Math.min(Rr * .9, Math.abs(AQ_R - L)), rr = Math.sqrt(Rr * Rr - dd * dd), W = AQ_D * AQ_R; let ch = 0;
  if (y + rr > AQ_Y0 && y - rr < AQ_TOP) for (let k = Math.max(0, Math.floor((y - rr - AQ_Y0) / AQ_PH)); k <= Math.min(AQ_NR - 1, Math.floor((y + rr - AQ_Y0) / AQ_PH)); k++) for (let jj = Math.floor((a - rr / AQ_R) / AQ_D + .5); jj <= Math.floor((a + rr / AQ_R) / AQ_D + .5); jj++) { const j = (jj % AQ_NB + AQ_NB) % AQ_NB, i = k * AQ_NB + j; if (A.st[i]) continue;
    const u = angDiff(a, j * AQ_D) * AQ_R, v = y - (AQ_Y0 + (k + .5) * AQ_PH), q = Math.hypot(Math.max(0, Math.abs(u) - W / 2), Math.max(0, Math.abs(v) - AQ_PH / 2)); if (q < rr) aquaCrack(i, d0 * (1 - .65 * q / rr), a, y); }
  for (const f of A.frame) { if (!f.b.fixed) continue; const dx = f.x - p.x, dz = f.z - p.z; if (Math.abs(dx) > Rr + 3 || Math.abs(dz) > Rr + 3) continue; const q = f.kind ? Math.hypot(Math.max(0, Math.hypot(dx, dz) - f.len), y - f.y) : Math.hypot(dx, dz, Math.max(0, Math.abs(y - f.y) - f.len)); if (q >= Rr) continue; f.hp -= d0 * (1 - .6 * q / Rr) * (f.kind === 2 ? .8 : 1); if (f.hp <= 0) { aquaDrop(f); ch = 1; } }
  if (ch) aquaSettle();
}
// ---- putting it all back
function aquaMend() {
  const A = AQUA; held = null; MARK.data.fill(0); markN = 0; markTex.needsUpdate = true; embers.length = fires.length = 0; for (let i = bodies.length - 1; i >= 0; i--) { const b = bodies[i]; unsolid(b); if (b.chip) { b.gone = 1; show3(b); bodies.splice(i, 1); } } for (const k of [...CH.stone, ...CH.wood]) { k.n = 0; k.use.length = 0; } hallFloorMend(); if (!A.own) return;
  for (const f of A.frame) { const b = f.b; f.hp = f.max; b.gone = 0; b.awake = 0; b.thrown = 0; b.hit = null; b.hitP = 0; b.fh = 0; b.still = 0; b.fixed = 1; b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.p.copy(b.home.p); b.q.copy(b.home.q); if (!bodies.includes(b)) bodies.push(b); show3(b); }
  A.hp.set(A.max); A.st.fill(0); A.data.fill(0); A.tex.needsUpdate = true; A.nb = A.nf = 0; A.jetT.array.fill(-1); A.jetT.needsUpdate = true; for (let i = 0; i < A.shCap; i++) A.shO.setW(i, -99); A.shO.needsUpdate = true; A.act.length = 0;
  A.flops.length = 0; tmpM.makeScale(0, 0, 0); for (let i = 0; i < 40; i++) A.flopM.setMatrixAt(i, tmpM); A.flopM.instanceMatrix.needsUpdate = true;
  A.level = A.U.uLevel.value = AQ_FULL; A.flood = A.flow = 0; A.wy = A.U.uWy.value = -.1; A.surf.position.y = AQ_FULL; A.pond.position.y = -.1; A.U.uSpk.value.z = A.U.uWv.value.z = -99; A.wvT = 0; A.lens = A.U.uLens.value = 0; A.lensM.visible = false; A.bay.fill(0); A.bayTex.needsUpdate = true; A.th = rand(4, 9); A.flT = -9; A.thS = 0; A.U.uFl.value = 0;
}
function enterAqua() {
  if (HALL.on) return; const A = AQUA; if (!A.g) buildAqua();
  for (const [k, l] of [['props', props], ['bodies', bodies], ['solids', solids]]) { HALL.set[k] = [...l]; l.length = 0; } fires.length = embers.length = 0; MARK.data.fill(0); markTex.needsUpdate = true;
  HALL.hid = [...arenaMeshes, lake, grassLand, sky].filter(m => m && m.visible); for (const m of HALL.hid) m.visible = false; A.g.visible = true; HALL.fogWas = [scene.fog.near, scene.fog.far]; scene.fog.near = 40; scene.fog.far = 420;
  A.was = { fl: HALL.fl, R: HALL.R, fc: [...HALL_FC] }; HALL.fl = A.fl; HALL.R = 28.3; HALL_FC.splice(0, 4, ...AQ_FC); HALL.on = 1; A.on = 1; A.t0 = time.value;
  if (!A.own) { aquaProps(); A.own = { props: [...props], bodies: [...bodies] }; } else { props.push(...A.own.props); bodies.push(...A.own.bodies.filter(b => !bodies.includes(b))); } aquaMend(); hourTo = HALLH; setHour(HALLH, 1); bakeEnv();
}
function leaveAqua() {
  const A = AQUA; if (!A.on) return; aquaMend(); A.on = 0; HALL.on = 0; aquaSound(0); for (const m of HALL.hid) m.visible = true; A.g.visible = false; [scene.fog.near, scene.fog.far] = HALL.fogWas; HALL.fl = A.was.fl; HALL.R = A.was.R; HALL_FC.splice(0, 4, ...A.was.fc);
  for (const k of ['props', 'bodies', 'solids']) { const l = k === 'props' ? props : k === 'bodies' ? bodies : solids; l.length = 0; for (const x of HALL.set[k]) l.push(x); } if (hourTo === HALLH) hourTo = 0; setHour(hourTo, 1); bakeEnv();
}
// ---- sound. Three beds that loop for as long as the duel is on (each pass faded in under the end of the last, as the hall's murmur is): the rain,
// the hum of the deep water while there is any, the roar of water coming through while any is. They go out through the game's own effects volume,
// so the Sound switch silences them, and they stop on the pause and game-over screens and on leaving.
function aqLoop(n, vol) {
  const c = snd.ctx, b = snd.buf[n]; let h = AQUA.loops[n]; if (!c) return; const t = c.currentTime;
  if (!(vol > .004) || !snd.on || !snd.out || !b) { if (h) { AQUA.loops[n] = null; try { h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, .12); for (const s of h.src) s.stop(t + .7); } catch (e) { } } return; }
  try { if (!h) { const g = c.createGain(); g.gain.value = 0; g.connect(snd.out); h = AQUA.loops[n] = { g, src: [], next: t, vol: -1 }; } if (Math.abs(vol - h.vol) > .015) { h.vol = vol; h.g.gain.setTargetAtTime(vol, t, .5); }
    if (t > h.next - .6) { const X = Math.min(1.8, b.duration * .2), D = b.duration, st = Math.max(t, h.next), s = c.createBufferSource(), e = c.createGain(); s.buffer = b; e.gain.value = 0; e.gain.setValueCurveAtTime(HALL_HUM[0], st, X); e.gain.setValueCurveAtTime(HALL_HUM[1], st + D - X - .05, X); s.connect(e); e.connect(h.g); s.start(st); s.stop(st + D); h.next = st + D - X - .05; h.src.push(s); if (h.src.length > 3) h.src.shift(); } } catch (e) { }
}
function aquaSound(on) { const A = AQUA; aqLoop('rain', on ? .34 : 0); aqLoop('tankhum', on ? .3 * smooth(AQ_SAND + 1, 9, A.level) : 0); aqLoop('torrent', on && A.flow > 0 ? Math.min(.6, .2 + .045 * A.flow) : 0); }
// how fast the water leaves a pane with this much water over its sill, and how long it is in the air: the same figures the jet's shader draws
const aqJetT = sill => Math.sqrt(sill / 4.9) + .5, aqRange = (head, sill) => Math.min(2.2 * Math.sqrt(Math.max(head, 0)) + 1.2, 11 / aqJetT(sill)) * aqJetT(sill);
// Loose things: heavy pieces of the frame break the floor where they land and hurt if they land on you; nothing passes a pane that still stands.
function aquaHold(b, dt) {
  const x = b.p.x, z = b.p.z, L = Math.hypot(x, z), P = player.pos, A = AQUA; if (b.flr) { if (b.p.y < floorAt(x, z) + .35 && b.v.lengthSq() < 6) { const y = tmpS.set(0, 1, 0).applyQuaternion(b.q); b.q.premultiply(tmpQ.setFromUnitVectors(y, aqQ.set(0, y.y < 0 ? -1 : 1, 0)).slerp(Q0, Math.exp(-dt * 10))); } }
  else if (!b.chip && !b.fh && b.r > .4 && b.v.y < -8 && L < HALL_FR && b.p.y - b.r * .72 < .5) { b.fh = 1; hallFloorHit(aqQ.set(x, 0, z), b.r * 2.2, 'earth', 22 + b.r * 22); }
  if (b.r > .4 && !b.chip && !b.hitP && b.p.y - b.r < P.y + .4 && b.p.y > P.y - 2.2 && b.v.lengthSq() > 16 && Math.hypot(x - P.x, z - P.z) < b.r * .8 + .5) { b.hitP = 1; hurtPlayer(6 + b.r * 5); shake(.35); }
  if (L > 31.1 && L < 34 && b.p.y < AQ_TOP) { const i = aqPane(x, b.p.y, z), vr = (b.v.x * x + b.v.z * z) / L; if (i >= 0 && !A.st[i] && vr > 0) { if (b.thrown > 0 || (b.r > .3 && vr > 7)) { aquaBlast(b.p, b.r + .5, 'earth', 16 + b.r * 26); b.thrown = 0; } if (!A.st[i]) { const k = 31.1 / L; b.p.x *= k; b.p.z *= k; b.v.x -= 1.5 * vr * x / L; b.v.z -= 1.5 * vr * z / L; } } }
  else if (L > 66) { const k = 66 / L; b.p.x *= k; b.p.z *= k; b.v.x *= -.3; b.v.z *= -.3; }
}
function stepAqua(raw) {
  const A = AQUA, U = A.U, t = time.value, dt = clamp(t - A.t0, 0, .05), play = game.mode === 'play'; A.t0 = t; A.fxN = 0; A.sky.position.copy(camera.position);
  // the storm: now and then the sky lights, flickers twice, and some seconds later the thunder comes
  if ((A.th -= dt) < 0) { A.th = rand(8, 20); A.flT = t; const a = rand(TAU); U.uFlD.value.set(Math.sin(a), rand(.25, .6), Math.cos(a)).normalize(); const far = rand(.7, 2.6); A.thS = t + far; A.thV = .95 - far * .2; if (Math.random() < .45) lightning(aqV.set(Math.sin(a) * 150 + rand(-20, 20), 120, Math.cos(a) * 150), aqQ.set(Math.sin(a) * 150 + rand(-25, 25), 26, Math.cos(a) * 150 + rand(-25, 25)), 'storm', .7, .32); }
  { const f = t - A.flT, fl = f >= 0 && f < 1.4 ? Math.max(Math.exp(-f * 11), .7 * Math.exp(-Math.abs(f - .17) * 28), .45 * Math.exp(-Math.abs(f - .44) * 16)) * (calm ? .35 : 1) : 0; U.uFl.value = fl; hemi.intensity = now.amb * (1 + .7 * fl); if (A.thS && t > A.thS) { A.thS = 0; if (play) sfx('thunder', A.thV, null, 1); } }
  // the water: it leaves by every broken pane that lies under it, quicker the more there is above the sill; what comes through stands on the platform a while, then drains over the edge
  { let flow = 0; A.act.length = 0; if (A.nb) for (let i = 0; i < AQ_NP; i++) if (A.st[i]) { const head = A.level - (AQ_Y0 + (i / AQ_NB | 0) * AQ_PH); if (head > .05) { flow += Math.sqrt(Math.min(head, 8)); A.act.push(i); } }
    for (let j = 0; j < AQ_NB; j++) if (A.bs[j] && !A.bs[j].b.fixed && A.level > AQ_SAND + .25) flow += .6 * Math.sqrt(A.level - AQ_SAND); A.flow = flow;
    /* a bay that is open in many places shows two falls, its highest and its lowest: forty sheets of white water one behind another would hide the duel */
    if (A.nb) { const lo = A.jLo ||= new Int16Array(AQ_NB), hi = A.jHi ||= new Int16Array(AQ_NB), JT = A.jetT; lo.fill(-1); hi.fill(-1); for (const i of A.act) { const j = i % AQ_NB; if (lo[j] < 0) lo[j] = i; hi[j] = i; } let n = 0, ch = 0;
      for (let i = 0; i < AQ_NP; i++) if (A.st[i]) { const j = i % AQ_NB, want = i === lo[j] || i === hi[j], is = JT.array[i] >= 0; if (want) n++; if (want !== is) { JT.array[i] = want ? t : -1; ch = 1; } } if (ch) JT.needsUpdate = true; U.uMany.value = n; } else U.uMany.value = 0; A.level = Math.max(AQ_SAND + .2, A.level - Math.min(3.2, flow * .03) * dt);
    const to = Math.min(.36, .05 * flow); A.flood += (to - A.flood) * (to > A.flood ? 1.4 : .09) * dt;
    if (A.act.length || A.bayOn) { const Bq = A.bay; Bq.fill(0); for (const i of A.act) { const j = i % AQ_NB, sill = AQ_Y0 + (i / AQ_NB | 0) * AQ_PH, head = A.level - sill, st = Math.min(255, 90 + 40 * Math.sqrt(head) + sill * 2) | 0; if (st > Bq[j * 4 + 1]) { Bq[j * 4 + 1] = st; Bq[j * 4] = (AQ_R - aqRange(head, sill)) / 32 * 255; } } A.bayOn = A.act.length; A.bayTex.needsUpdate = true; }
    if (A.lens > 0 || A.lensM.visible) { A.lens = Math.max(0, A.lens - dt / 3); U.uLens.value = A.lens; A.lensM.visible = A.lens > 0; A.lensM.material.uniforms.uLs.value.x = camera.aspect; } A.wy = -.1 + A.flood; U.uLevel.value = A.level; U.uWy.value = A.wy; A.surf.position.y = A.level; A.pond.position.y = A.wy; }
  // a jet shoves whoever stands in it towards the middle: enough to feel, never enough to pin anyone
  if (play && A.act.length) { const shove = (o, r) => { const L = Math.hypot(o.x, o.z); if (L < 12) return; const a = Math.atan2(o.x, o.z); let v = 0; for (const i of A.act) { const k = i / AQ_NB | 0, j = i % AQ_NB, da = Math.abs(angDiff(a, j * AQ_D)) * L; if (da > 2.8) continue; const sill = AQ_Y0 + k * AQ_PH, head = A.level - sill, reach = AQ_R - aqRange(head, sill) - 3; if (L > reach && (k === 0 || L < reach + 7)) v = Math.max(v, Math.min(3, 1 + .45 * Math.sqrt(head)) * (1 - da / 2.8)); }
      if (v > 0) { o.x -= o.x / L * v * dt; o.z -= o.z / L * v * dt; } }; shove(player.pos); for (const e of foes) if (!e.dead && !e.K.fly) shove(e); }
  // spray where the water lands
  if (A.act.length && (A.em += dt * Math.min(16, 4 + A.act.length * 2)) > 1 && A.fxN < 4) { A.em = 0; const i = A.act[Math.random() * A.act.length | 0], k = i / AQ_NB | 0, a = (i % AQ_NB) * AQ_D + rand(-.06, .06), sill = AQ_Y0 + k * AQ_PH, head = A.level - sill, r = Math.max(6, AQ_R - aqRange(head, sill) * rand(.8, 1.05)), sn = Math.sin(a), cs = Math.cos(a); aqV.set(sn * r, Math.max(A.wy, 0) + .2, cs * r);
    spr('splash', aqV, { v: aqQ.set(-sn * rand(1, 4), rand(2, 5), -cs * rand(1, 4)), size: rand(1.2, 2.6), life: rand(.45, .8), grav: 9, rot: rand(-.3, .3) }); ELEM.water(aqV, 3, 4, { size: .28, v: aqQ.set(-sn * 3, 3, -cs * 3), spread: 1.2 }); if (Math.random() < .25) vapour(aqV, 1, 2.2, .22, { v: aqQ.set(0, 1.2, 0) }); }
  for (const b of bodies) if (b.awake && !b.gone && b !== held) aquaHold(b, dt);
  /* fallen posts and rails lie low enough to step over: only the plinth blocks stay in the way, or a wrecked arena would be a maze */
  for (const f of A.frame) if (f.kind < 2 && !f.pier && f.b.solid) unsolid(f.b);
  // the great shapes go round; as the water falls they come down with it, and when there is none they lie on the sand
  for (const B of A.big) { const sz = B.sz, wet = smooth(AQ_SAND + sz, AQ_SAND + sz * 3, A.level); B.a += B.w * dt * wet; const y = Math.max(AQ_SAND + sz * .55, Math.min(B.y + Math.sin(t * .11 + B.r) * 5, A.level - sz - .3)); B.m.position.set(Math.sin(B.a) * B.r, y, Math.cos(B.a) * B.r); B.m.rotation.y = B.a + (B.w < 0 ? Math.PI : 0); B.m.material.uniforms.uSw.value = B.sw * (.15 + .85 * wet); }
  // fish on the stones
  { let ch = 0; for (let i = 0; i < A.flops.length; i++) { const f = A.flops[i]; if (!f || !f.on) continue; ch = 1; f.t += dt; f.v.y -= 15 * dt; f.p.addScaledVector(f.v, dt); const L = Math.hypot(f.p.x, f.p.z); if (L > 29.5 && f.p.y < 1) { f.p.x *= 29.5 / L; f.p.z *= 29.5 / L; } const gy = Math.max(aquaFloorAt(f.p.x, f.p.z), A.wy - .05) + .07; let lie = 0;
      if (f.p.y < gy) { f.p.y = gy; lie = 1; f.v.x *= .85; f.v.z *= .85; f.v.y = f.t < 10 && Math.random() < dt * 4 ? rand(1.2, 2.6) : 0; if (f.v.y) { f.v.x += rand(-1, 1); f.v.z += rand(-1, 1); if (A.wy > 0 && A.fxN++ < 3) ELEM.water(f.p, 2, 1.5, { size: .14 }); } }
      const s = f.s * smooth(16, 14, f.t); if (f.t > 16) f.on = 0; aqQ.setScalar(s); tmpM.compose(f.p, tmpQ.setFromEuler(new THREE.Euler(Math.PI / 2 * (lie || f.t > .6 ? 1 : f.t / .6) + (f.t < 10 ? Math.sin(f.t * 21 + i) * .5 : 0), f.a + (f.t < 10 ? Math.sin(f.t * 13) * .3 : 0), 0, 'YXZ')), aqQ); A.flopM.setMatrixAt(i, tmpM); } if (ch) A.flopM.instanceMatrix.needsUpdate = true; }
  // wading
  if (play && A.wy > .02) { const P = player.pos, d = Math.hypot(P.x - (A.px ?? P.x), P.z - (A.pz ?? P.z)); if (d < 2 && (A.walk += d) > 1.5) { A.walk = 0; sfx('splash', .16, null, .1); ELEM.water(aqV.set(P.x, A.wy + .05, P.z), 4, 2, { size: .16, spread: .3 }); } } A.px = player.pos.x; A.pz = player.pos.z;
  /* a phone that has had to turn the picture down (quality, js/world.js) gets less rain, fewer fish and no mist where the falls land */
  if (quality !== A.q) { A.q = quality; const k = clamp(quality * 1.5 - .5, .4, 1); A.rain.geometry.instanceCount = 1500 * k | 0; A.fish.geometry.instanceCount = A.fishN * k | 0; A.mist.visible = quality >= .7; }
  aquaSound(play);
}
// ---- the hall's hooks, turned this way while the arena is on
{ const fa = hallFloorAt, hh = hallHit, hm = hallMend, sh0 = stepHall, lh = leaveHall, hc = hallCheer, ho = hallOut, sk = strike, sh = setHour, H = {};
  for (const k in HOURS[8]) H[k] = HOURS[8][k].isColor ? HOURS[8][k].clone() : HOURS[8][k]; for (const [k, v] of Object.entries({ zen: '#04070b', mid: '#0c151c', hor: '#16252b', ridge: '#0a1014', key: '#b4cddc', sky: '#7397a2', gnd: '#27363b', cloud: '#18222c', st: '#4a5a66', sun: '#8aa0b0' })) H[k].set(v); Object.assign(H, { keyI: 2.6, amb: 1.25, stars: 0, aur: 0, el: .8, sa: .5, sx: .08, ex: 1.05, win: 0 }); AQUA.H = H;
  hallFloorAt = (x, z) => AQUA.on ? aquaFloorAt(x, z) : fa(x, z); hallHit = (g, d, f, s) => AQUA.on ? undefined : hh(g, d, f, s); hallMend = () => AQUA.on ? aquaMend() : hm(); stepHall = raw => AQUA.on ? stepAqua(raw) : sh0(raw); leaveHall = () => AQUA.on ? leaveAqua() : lh();
  hallCheer = (k, p, m, kind) => { if (!AQUA.on) hc(k, p, m, kind); }; hallOut = p => AQUA.on ? aquaOut(p) : ho(p);
  setHour = (i, k) => { if (!AQUA.on || i !== HALLH) return sh(i, k); const keep = HOURS[8]; HOURS[8] = AQUA.H; sh(i, k); HOURS[8] = keep; }; /* the storm's own light, in the hall's hour */
  strike = (p, r, sch, dmg = 0, o = {}) => { sk(p, r, sch, dmg, o); if (!AQUA.on || game.mode === 'menu') return; aquaBlast(p, r, sch, dmg);
    if (sch === 'storm' && AQUA.wy > .01 && (p.y ?? 0) < 2.5 && Math.hypot(p.x, p.z) < 30) { AQUA.U.uSpk.value.set(p.x, p.z, time.value); sfx('zap', .3, p, .2); for (let i = 0; i < 6; i++) { const a = rand(TAU), d = rand(1, 5); lightning(aqV.set(p.x, AQUA.wy + .12, p.z), aqQ.set(p.x + Math.cos(a) * d, AQUA.wy + .1, p.z + Math.sin(a) * d), 'storm', .03, .22); } } }; /* lightning on standing water: a ring of sparks runs out over it, and harms nobody */ }
