// Renderer, sky, terrain, water, grass, trees, ruins, light and the post-processing chain.
const cv = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// A shader program is built once and then kept for good. Left alone, the renderer throws a program away when the last material using it is disposed, and builds it
// again (a stall of many frames on a phone) the next time that spell or creature appears. So: the first material of each hand-written shader is never really disposed,
// which keeps its source registered, and every program a disposed material used is held on to.
const kept = { src: new Set(), mats: [] }; const warm = { on: 0, done: 0 }; /* js/warm.js: while `on`, the game is rehearsing behind the loading screen and the ordinary frame stands still */
{ const dispose = THREE.Material.prototype.dispose; THREE.Material.prototype.dispose = function () {
  const P = renderer.properties.get(this).programs; if (P) for (const p of P.values()) if (!p.kept) { p.kept = 1; p.usedTimes++; }
  if (this.isShaderMaterial) { const k = this.vertexShader + '\n' + this.fragmentShader; if (!kept.src.has(k)) { kept.src.add(k); kept.mats.push(this); return; } }
  dispose.call(this); }; }
// Shadows sharp where things touch and softer the further they fall, as with a real sun.
{ const k = 'shadowmap_pars_fragment', c = THREE.ShaderChunk[k], a = c.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = c.indexOf('}', c.indexOf('#endif', c.indexOf('#else // no percentage', a) > 0 ? c.indexOf('#else // no percentage', a) : a));
  THREE.ShaderChunk[k] = c.slice(0, a) + `float ign=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.28318,bz=0.,bn=0.;
    for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.),a=float(i)*2.39996+ign;float z=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*r*.011));if(z<shadowCoord.z){bz+=z;bn+=1.;}}
    if(bn>.5){float w=clamp((shadowCoord.z-bz/bn)*129.*.045/40.,.00042,.011);shadow=0.;for(int i=0;i<14;i++){float r=sqrt((float(i)+.5)/14.),a=float(i)*2.39996+ign;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*r*w,shadowCoord.z);}shadow/=14.;}
  ` + c.slice(b); }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, .06, 700);
scene.add(camera);
scene.fog = new THREE.Fog('#f0a878', 45, 430);

// Each hour of the day is one palette. Waves drift from one to the next.
const HOUR0 = [
  { zen: '#2c4468', mid: '#a88890', hor: '#d9b299', sun: '#ffb060', ridge: '#4a4a52', key: '#ffb27a', keyI: 9.5, sky: '#93a4cc', gnd: '#5a4a3e', amb: .55, ga: '#3c4424', gb: '#8f8046', stars: 0, aur: 0, cloud: '#c8b8b4', el: .2, sa: -1.0, su: .635, sk: .8, st: '#fff2ea', sx: 1.05, ex: .95, win: .8 },
  { zen: '#050d2a', mid: '#12304f', hor: '#2c4c66', sun: '#cfe4ff', ridge: '#141c28', key: '#a9c8ff', keyI: 4.2, sky: '#5f86c0', gnd: '#1c2a38', amb: 1.3, ga: '#1c2a24', gb: '#50685a', stars: .8, aur: .55, cloud: '#2c4f76', el: .34, sa: 1.05, su: .6, sk: 1, st: '#86aad0', sx: .24, ex: 1.5, win: 2.2 },
  { zen: '#4a5a66', mid: '#8a98a0', hor: '#aab2b2', sun: '#fff4dc', ridge: '#3e4640', key: '#fff0d8', keyI: 5, sky: '#aebcc6', gnd: '#4c5040', amb: .8, ga: '#3a4426', gb: '#80854e', stars: 0, aur: 0, cloud: '#b8c0c0', el: .42, sa: -1.75, su: .6, sk: 1.35, st: '#f2f6f4', sx: .85, ex: 1.05, win: .7 },
  { zen: '#2f5f98', mid: '#7aa8c8', hor: '#c4d0d0', sun: '#fff0d0', ridge: '#54584e', key: '#ffe6c4', keyI: 10.5, sky: '#9fc0ec', gnd: '#6a6250', amb: .55, ga: '#3a4a20', gb: '#928a46', stars: 0, aur: 0, cloud: '#e8e4de', el: .33, sa: 1.95, su: .611, sk: 1.15, st: '#fffaf4', sx: .95, ex: .8, win: .4 },
  { zen: '#040a22', mid: '#0e2344', hor: '#22395a', sun: '#d8e6ff', ridge: '#1c2636', key: '#a8c4ff', keyI: 3.1, sky: '#5a7ab8', gnd: '#34445c', amb: 1.05, ga: '#1c2a24', gb: '#50685a', stars: 1.7, aur: .5, cloud: '#223c60', el: .5, sa: 1.05, su: .6, sk: 1, st: '#7090c0', sx: .17, ex: 1.45, win: 2.6 },
];
HOUR0.push( // 5: above the clouds at sunset. 6: a clear winter dawn. 7: the long night, with the northern lights turned red
  { ...HOUR0[0], zen: '#3a5a9a', mid: '#d89a96', hor: '#f3b9a6', ridge: '#b89aa8', key: '#ffc79a', keyI: 8, sky: '#b9b4dc', gnd: '#a78c98', amb: .85, stars: .15, sx: 1.15, ex: 1 },
  { ...HOUR0[0], ridge: '#b4acd8', mid: '#d9a0b4', hor: '#f6cdb0', zen: '#5a7cc0', sun: '#ffc9a4', key: '#ffd9b4', sky: '#c4c6ea', gnd: '#b8a4b0', stars: 0, aur: 0 },
  { ...HOUR0[4], hor: '#3a3550', mid: '#1e2440', key: '#b4b8ff', stars: 1, aur: 1.5, st: '#8c86b8', aA: '#ff3a26', aB: '#a01cff' },
  { ...HOUR0[4], hor: '#2a3c5e', key: '#b9cdff', keyI: 4.6, sky: '#6482c0', gnd: '#8a5a36', amb: 1.3, aur: 0, stars: 1.7, el: .477, sa: .251, ex: 1.25 }); // 8: the duelling hall, under a full moon
for (const h of HOUR0) { h.aA ??= '#3ff3c3'; h.aB ??= '#89a0ff'; }
const HOURS = HOUR0.map(h => { for (const k in h) if (typeof h[k] === 'string') h[k] = new Col(h[k]); return h; });
const now = {}; for (const k in HOURS[0]) now[k] = HOURS[0][k].isColor ? HOURS[0][k].clone() : HOURS[0][k];

const time = markU.uTime;
const skyU = {
  uTime: time, uZen: { value: now.zen }, uMid: { value: now.mid }, uHor: { value: now.hor }, uSunC: { value: now.sun }, uRidge: { value: now.ridge }, uCloud: { value: now.cloud },
  uSkyA: { value: null }, uSkyB: { value: null }, uSkyK: { value: new THREE.Vector4(.6, 1, .6, 1) }, uSkyM: { value: 0 }, uSkyT: { value: now.st }, uSkyX: { value: 1 },
  uHigh: { value: 0 }, uStars: { value: 0 }, uAur: { value: 0 }, uAurA: { value: now.aA }, uAurB: { value: now.aB }, uSunD: { value: v3(.015, .17, -1).normalize() },
};
const GLSL_SKY = GLSL_NOISE + `
uniform sampler2D uSkyA,uSkyB;uniform vec4 uSkyK;uniform vec3 uSkyT;uniform float uSkyM,uSkyX;uniform vec3 uZen,uMid,uHor,uSunC,uRidge,uCloud,uSunD;uniform vec3 uAurA,uAurB;uniform float uStars,uAur,uTime,uHigh;
vec3 skyCol(vec3 d){
  float y=max(d.y,0.),s=max(dot(d,uSunD),0.);
  vec3 c=mix(uHor,uMid,smoothstep(0.,.26,y));c=mix(c,uZen,smoothstep(.1,.72,y));
  return c+uSunC*(pow(s,6.)*.22+pow(s,40.)*.4);
}
// The photographed sky, turned so its sun sits over the lake gate.
vec3 photo(sampler2D t,vec3 d,vec2 k,float lod){float az=atan(d.x,-d.z)/6.28318,el=asin(clamp(d.y,0.,1.))/1.5708;return textureLod(t,vec2(fract(az+k.x),clamp(el*mix(k.y,1.,smoothstep(0.,.8,el)),.004,.996)),lod).rgb;}
vec3 skyFull(vec3 d,float detail){
  float s=max(dot(d,uSunD),0.),lod=detail>.5?0.:2.5;
  vec3 c=photo(uSkyA,d,uSkyK.xy,lod);if(uSkyM>.001)c=mix(c,photo(uSkyB,d,uSkyK.zw,lod),uSkyM);
  float L=dot(c,vec3(.3,.6,.1));c*=uSkyT*uSkyX*(.92+2.6*smoothstep(.72,1.,L));c+=uSunC*(pow(s,24.)*.05+pow(s,260.)*.5);
  if(d.y>0.){
    vec2 cp=d.xz/(d.y+.12);
    if(uStars>.2&&detail>.5){vec2 g=cp*26.;vec2 id=floor(g);float r=h21(id);vec2 o=fract(g)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6;
      c+=vec3(.8,.9,1.)*uStars*step(.9,r)*smoothstep(.07,0.,length(o))*(1.1+sin(uTime*2.+r*90.))*smoothstep(.04,.3,d.y);
      if(uStars>1.){g=cp*54.;id=floor(g);r=h21(id+31.);o=fract(g)-.5-(vec2(h21(id+5.),h21(id+9.))-.5)*.6;c+=vec3(1.,.95,.88)*step(.8,r)*(r-.7)*2.6*smoothstep(.11,0.,length(o))*smoothstep(.05,.3,d.y);
        g=cp*7.;id=floor(g);r=h21(id+77.);o=fract(g)-.5-(vec2(h21(id+2.),h21(id+4.))-.5)*.7;float sd=length(o);c+=mix(vec3(.7,.85,1.),vec3(1.,.85,.65),h21(id+8.))*step(.86,r)*(3.2*smoothstep(.028,0.,sd)+.32*smoothstep(.12,0.,sd))*(.8+.35*sin(uTime*1.3+r*60.));}}
    if(uAur>.01){float w=fbm(vec2(cp.x*.7+uTime*.02,cp.y*.3-uTime*.015));float band=pow(1.-abs(w-.5)*2.,9.);float ray=.55+.45*vn(vec2(cp.x*9.+w*6.,uTime*.25));
      c+=mix(uAurA,uAurB,smoothstep(.15,.6,d.y))*band*ray*uAur*.4*smoothstep(.05,.22,d.y)*smoothstep(1.,.5,d.y);}
    c+=uSunC*(smoothstep(.9998,.9999,s)*14.);
  }
  vec2 a=normalize(d.xz+1e-5);
  for(int i=0;i<3;i++){float f=float(i);
    float h=(.155-.043*f)*(.35+1.15*fbm(a*(2.4+f*1.7)+f*11.))+(.02-.006*f)*vn(a*(26.+f*14.));
    h*=1.-.45*smoothstep(.75,1.,-a.y);
    if(uHigh>.5){c=mix(c,uHor,smoothstep(.16,-.01,d.y)*.8);break;}
    float m=smoothstep(h+.0025,h-.0025,d.y);
    float az=atan(d.x,-d.z),q=22.+f*12.,sl=clamp((h-d.y)/max(h,.01),0.,1.);
    vec2 rp=vec2(az*q+d.y*30.,d.y*(60.+f*20.)-az*5.);float side=sign(uSunD.x),r0=fbm(rp),r1=fbm(rp+vec2(.35*side,-.12)),r2=vn(rp*5.);
    float lit=clamp(.42+(r0-r1)*2.6+(r2-.5)*.22,0.,1.);vec3 rock=mix(uRidge,mix(vec3(.10,.12,.06)*(.4+uSkyX*.6),uRidge,step(.4,uRidge.b)),smoothstep(.35,.8,sl)*.7)*(.7+.6*r0);
    vec3 rc=rock*(uZen*.35+uMid*.25+uSunC*lit*lit*1.15*uSkyX);rc=mix(rc,(uMid*.4+uSunC*lit)*uSkyX*.75,smoothstep(.55,.72,r0+(1.-sl)*.35-.12*f)*smoothstep(.55,.15,sl)*(1.-.5*f));
    c=mix(c,mix(rc,mix(uHor,c,.5),(.62-.19*f)+.2*sl),m);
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
const key = new THREE.DirectionalLight(); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 130 });
key.shadow.bias = -.0012; key.shadow.normalBias = .05; scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#fff', 1); scene.add(fill, fill.target); // soft light from behind you, so foes against the sun still read

// ---- terrain: a polar grid, dense where you walk
const groundMat = creatureMat({ rim: 0, bump: 1.15, env: .7, world: 1, ground: 1 });
{
  const g1 = new Col('#4d5a26'), g2 = new Col('#7d7434'), dirt = new Col('#5a4630'), sand = new Col('#8f7a58'), rock = new Col('#77736c'), c = new Col();
  const build = (pts, idx, drop) => {
    const pos = [], col = [], sf = []; for (const [x, z] of pts) {
      const h = groundH(x, z), r = Math.hypot(x, z), n = noise2(x * .15 + 5, z * .15), sl = Math.hypot(groundH(x + .6, z) - h, groundH(x, z + .6) - h) / .6;
      const sh = smooth(-.5, -1.2, h), ro = smooth(.5, 1, sl), di = Math.min(1, smooth(.56, .8, noise2(x * .11 + 40, z * .11 + 3)) * .9 + smooth(10.5, 8, r) + sh);
      c.copy(g1).lerp(g2, n * n).lerp(dirt, di).lerp(sand, sh * .7).lerp(rock, ro); pos.push(x, h - drop, z); col.push(c.r, c.g, c.b); sf.push((1 - di) * (1 - ro), di * (1 - ro), ro);
    }
    const g = new THREE.BufferGeometry(), F = a => new THREE.Float32BufferAttribute(a, 3); g.setAttribute('position', F(pos)); g.setAttribute('color', F(col)); g.setAttribute('surf', F(sf)); g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(pts.length), 1)); g.setIndex(idx); g.computeVertexNormals();
    const t = new THREE.Mesh(g, groundMat); t.receiveShadow = true; t.frustumCulled = false; scene.add(t);
  };
  const N = 176, W = 47, p1 = [], i1 = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1) * W, z = (j / N * 2 - 1) * W; p1.push([x, z]); if (i < N && j < N && Math.hypot(x, z) < W) { const k = j * (N + 1) + i; i1.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } } build(p1, i1, 0);
  const A = 160, R = 40, p2 = [], i2 = []; for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const r = 45 + 130 * Math.pow(j / R, 1.5), a = i / A * TAU; p2.push([Math.sin(a) * r, Math.cos(a) * r]); if (j < R && i < A) { const k = j * (A + 1) + i; i2.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); } } build(p2, i2, .05);
}

// ---- lake: reflects the same sky function the sky is drawn with
const lake = Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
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
})), { frustumCulled: false }); lake.position.y = seaY; scene.add(lake);

let grassGeo = null, grassLand = null; // the arena's grass, and the grass that follows you in the open world
// ---- grass: curved blades that take light, shadow and the glow of your spells
const grassU = { uTime: time, uA: { value: now.ga }, uB: { value: now.gb }, uSunC: { value: now.key }, uSunD: skyU.uSunD, uFeet: { value: v3() }, uMark: markU.uMark, uMarkC: markU.uMarkC, uQuake: markU.uQuake, ...landU };
{
  const N = 27000, g = new THREE.InstancedBufferGeometry(), p = [], off = new Float32Array(N * 4), rnd = new Float32Array(N * 2);
  for (let b = 0; b < 6; b++) {
    const a = b * 2.4, dx = Math.cos(a), dz = Math.sin(a), ox = (hash2(b, 1) - .5) * .5, oz = (hash2(b, 2) - .5) * .5, H = .5 + .6 * hash2(b, 3), w = .026, l = .12 + .22 * hash2(b, 4);
    const at = (s, y) => [ox + dx * w * s * (1 - y * y) + dz * l * y * y, y * H * (1 - .12 * y), oz + dz * w * s * (1 - y * y) - dx * l * y * y], Y = [0, .4, .75];
    for (let k = 0; k < 2; k++) p.push(...at(-1, Y[k]), ...at(1, Y[k]), ...at(-1, Y[k + 1]), ...at(1, Y[k]), ...at(1, Y[k + 1]), ...at(-1, Y[k + 1])); p.push(...at(-1, .75), ...at(1, .75), ...at(0, 1));
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  let n = 0;
  while (n < N) {
    const r = Math.sqrt(Math.random()) * 43, a = rand(TAU), x = Math.sin(a) * r, z = Math.cos(a) * r, h = groundH(x, z);
    if (r < 8.2 || h < -.95) continue;
    const patch = noise2(x * .13 + 70, z * .13); if (patch < rand(.42)) continue;
    off.set([x, h - .03, z, rand(.5, 1) * (.45 + patch * .75)], n * 4); rnd.set([rand(TAU), Math.random()], n * 2); n++;
  }
  g.setAttribute('offA', new THREE.InstancedBufferAttribute(off, 4)); g.setAttribute('rnd', new THREE.InstancedBufferAttribute(rnd, 2)); g.instanceCount = N;
  const grassMat = land => { const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); if (land) m.defines = { ROAM: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, grassU);
    s.vertexShader = GLSL_MARK + GLSL_LAND + GLSL_NOISE + 'uniform sampler2D uWarm;varying float vWarm;varying vec4 vMk;\n#ifdef ROAM\n#define off0 offA\n#else\n#define off offA\n#endif\nattribute vec4 offA;attribute vec2 rnd;uniform float uTime;uniform vec3 uFeet;varying float vY,vR;varying vec3 vWd;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(sin(rnd.x+position.x*9.)*.35,1.,cos(rnd.x+position.z*9.)*.35));')
      .replace('#include <begin_vertex>', `float gc=cos(rnd.x),gs=sin(rnd.x);vec3 transformed=position;
        #ifdef ROAM
        vec4 off=off0;{vec2 q=mod(off.xz-uFeet.xz+30.,60.)-30.;off.xz=q+uFeet.xz;vec2 lu=landUV(off.xz);vec4 L=texture2D(uLnd,lu);off.y=texture2D(uHgt,lu).r-.03;float pt=.3+.7*vn(off.xz*.13+70.);
        off.w*=(.45+pt*.75)*step(rnd.y*.42,pt)*(1.-smoothstep(.2,.42,L.b))*step(-.95,off.y)*smoothstep(.62,.5,length(L.rg*2.-1.))*smoothstep(30.,25.,length(q))*(1.-.35*L.a);}
        #endif
        transformed.xz=mat2(gc,gs,-gs,gc)*transformed.xz;vMk=markAt(off.xz);transformed*=.62*off.w*(1.-.72*smoothstep(.15,.6,vMk.r+(rnd.y-.5)*.3))*(1.-smoothstep(.06,.16,vMk.a));float gk=position.y*position.y;
        float gw=(1.-smoothstep(.2,.6,vMk.g))*(sin(uTime*1.5+off.x*.35+off.z*.22)*.5+sin(uTime*3.7+off.x*1.3+off.z)*.16+.3);transformed.x+=gw*gk*.3;transformed.z+=gw*gk*.14;transformed*=1.;transformed+=off.xyz;transformed.y-=vMk.a*1.60;transformed.y+=quakeY(off.xz);vWarm=texture2D(uWarm,off.xz/${(LAND.R*2).toFixed(1)}+.5).r;
        vec2 gd=transformed.xz-uFeet.xz;float gb=smoothstep(1.3,.2,length(gd));transformed.xz+=normalize(gd+.001)*gb*gk*.5;transformed.y-=gb*gk*.45;vY=position.y;vR=rnd.y;vWd=normalize(transformed-cameraPosition);`);
    s.fragmentShader = 'uniform float uWarmK;varying float vWarm;varying vec4 vMk;varying float vY,vR;varying vec3 vWd;uniform vec3 uA,uB,uSunC,uSunD;\n' + s.fragmentShader
      .replace('#include <color_fragment>', 'float gy=smoothstep(0.,.85,vY);diffuseColor.rgb=mix(uA*.55,mix(uA,uB,.25+.7*vR)*1.2,gy)*(.42+.58*gy);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.69,.78),(.3+.6*smoothstep(.25,.75,vR))*(.35+.65*gy)*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.014,.012),smoothstep(.15,.5,vMk.r));diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*vMk.b),vec3(.66,.8,.9),smoothstep(.15,.55,vMk.g)*(.35+.6*gy));')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', '\n#ifdef ROAM\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.56,.24)*vWarm*uWarmK;\n#endif\ntotalEmissiveRadiance+=uSunC*uB*pow(max(dot(vWd,uSunD),0.),4.)*gy*.9*(1.-smoothstep(.15,.5,vMk.r))+diffuseColor.rgb*.03;');
  };
  return m; };
  const mesh = new THREE.Mesh(g, grassMat(0)); mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh); grassGeo = g;
  const g2 = g.clone(), o2 = new Float32Array(N * 4), r2 = new Float32Array(N * 2); for (let i = 0; i < N; i++) { o2.set([rand(60), 0, rand(60), rand(.5, 1)], i * 4); r2.set([rand(TAU), Math.random()], i * 2); }
  g2.setAttribute('offA', new THREE.InstancedBufferAttribute(o2, 4)); g2.setAttribute('rnd', new THREE.InstancedBufferAttribute(r2, 2)); g2.instanceCount = N;
  grassLand = new THREE.Mesh(g2, grassMat(1)); grassLand.frustumCulled = false; grassLand.receiveShadow = true; grassLand.visible = false; scene.add(grassLand);
}

// ---- instanced plants and stones
const solids = []; // circles nobody can walk through: {x,z,r}
function scatter(geometry, mat, list, shadow = true) {
  const m = new THREE.InstancedMesh(geometry, mat, list.length), o = new THREE.Object3D();
  list.forEach((t, i) => { o.position.set(t.x, (t.y ?? groundH(t.x, t.z)) + (t.dy || 0), t.z); o.rotation.set(t.rx || 0, t.a ?? rand(TAU), t.rz || 0); o.scale.set(t.s * (t.w || 1), t.s, t.s * (t.w || 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (t.c) m.setColorAt(i, t.c); });
  m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
}
// Foliage: hundreds of small leaf sprays per tree, shaded as one soft volume and lit through from behind.
function sprayTexture(n) { const t = new THREE.Texture(ASSET.img[n]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; }
function leafMat(needle) {
  const m = new THREE.MeshLambertMaterial({ map: sprayTexture(needle), alphaTest: .4, alphaToCoverage: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: time, uSunC: { value: now.key }, uSunD: skyU.uSunD, uMark: markU.uMark, uMarkC: markU.uMarkC, uQuake: markU.uQuake });
    s.vertexShader = GLSL_MARK + 'varying vec4 vMk;varying float vHs;attribute float shade;varying float vSh;varying vec3 vWd;uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vSh=shade;vec4 iw=vec4(0.);
      #ifdef USE_INSTANCING
      iw=instanceMatrix[3];vMk=markAt(iw.xz);vHs=fract(position.x*7.1+position.y*3.3+position.z*5.7);vWd=normalize((instanceMatrix*vec4(position,1.)).xyz-cameraPosition);
      #endif
      transformed+=vec3(sin(uTime*1.3+iw.x+position.y),.35*sin(uTime*2.1+position.x*2.+iw.z),cos(uTime*1.1+iw.z+position.x))*.035*(.4+uv.y);`);
    s.fragmentShader = 'varying vec4 vMk;varying float vHs;varying float vSh;varying vec3 vWd;uniform vec3 uSunC,uSunD;\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'vec4 lf=texture2D(map,vMapUv);diffuseColor.a*=lf.a;float bu=smoothstep(.2,.6,vMk.r);if(bu>.3+vHs*.6)discard;lf.rgb=mix(lf.rgb,vec3(dot(lf.rgb,vec3(.3,.6,.1))),.6);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.62)*lf.rgb*2.1*vSh*(.75+.5*vHs);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.02,.015),bu);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.86,.94)*vSh,smoothstep(.15,.6,vMk.g)*.75);').replace('#include <color_fragment>', '#include <color_fragment>\n{float up=(vec4(normalize(vNormal),0.)*viewMatrix).y;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.77,.86)*(.5+.5*vSh),smoothstep(.25,.95,up+(vHs-.5)*1.1)*.62*(1.-bu));}').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(uSunC*pow(max(dot(vWd,uSunD),0.),3.)*.8*vSh+.02);');
  };
  return m;
}
function sprays(list) { // [centre, size, outward normal, up-axis, shade]
  const P = [], N = [], T = [], S = []; for (const [c, s, n, up, sh] of list) { const r = v3().crossVectors(up, n).normalize(); if (r.lengthSq() < .1) r.set(1, 0, 0); const u = up.clone().normalize(); for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { const q = c.clone().addScaledVector(r, a * s * .5).addScaledVector(u, b * s); P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); T.push(a / 2 + .5, b); S.push(sh); } }
  const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('uv', F(T, 2)); g.setAttribute('shade', F(S, 1)); return g;
}
function branch(a, b, r0, r1, bend = .2, seed = 1) { // a tapering, crooked limb from a to b
  const m = a.clone().lerp(b, .5).add(v3((hash2(seed, 1) - .5) * bend, 0, (hash2(seed, 2) - .5) * bend).multiplyScalar(a.distanceTo(b))), t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, b]), 8, 1, 10), p = t.attributes.position, c = new THREE.CatmullRomCurve3([a, m, b]);
  for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 11) / 8, o = c.getPointAt(k), r = lerp(r0, r1, k); p.setXYZ(i, o.x + (p.getX(i) - o.x) * r, o.y + (p.getY(i) - o.y) * r, o.z + (p.getZ(i) - o.z) * r); } t.computeVertexNormals(); return t;
}
const KIT = {}, propMat = creatureMat({ rim: .12, tile: .8, bump: 1.4, world: 1 });
{
  const spots = (n, r0, r1, f) => { const o = []; let guard = 0; while (o.length < n && guard++ < 9000) { const r = Math.sqrt(rand(r0 * r0, r1 * r1)), a = rand(TAU), x = Math.sin(a) * r, z = Math.cos(a) * r; if (groundH(x, z) < -.6 || o.some(q => Math.hypot(q.x - x, q.z - z) < 3)) continue; o.push(f(x, z)); } return o; };
  const tint = (...h) => new Col(pick(h));
  // broad-crowned tree: roots, crooked limbs, and leaf sprays round each limb's end
  const bark = '#6b5a48', lobes = [[0, 5.2, 0, 1.6], [1.6, 4.5, .4, 1.15], [-1.5, 4.4, -.3, 1.2], [.2, 4.4, 1.55, 1.1], [-.2, 4.5, -1.55, 1.15], [.7, 6.2, -.3, 1]];
  const oak = mergeParts([[branch(v3(0, -.3, 0), v3(.1, 3, .05), .4, .23, .12, 1), bark], ...[0, 1, 2, 3, 4].map(i => [branch(v3(0, .55, 0), v3(Math.cos(i * 1.257) * .85, -.25, Math.sin(i * 1.257) * .85), .2, .05, .3, i + 3), bark]), ...lobes.map((l, i) => [branch(v3(.05, 2.4 + (i % 3) * .25, .03), v3(l[0], l[1], l[2]), .17, .04, .35, i + 11), bark])]);
  const crown = sprays(lobes.flatMap(([x, y, z, r], k) => Array.from({ length: 62 }, (_, i) => { const t = 1 - 2 * (i + .5) / 62, a = i * 2.4 + k, q = Math.sqrt(1 - t * t), n = v3(Math.cos(a) * q, t, Math.sin(a) * q), d = .55 + .5 * hash2(i, k); return [v3(x, y, z).addScaledVector(n, r * d).add(v3(0, -.35, 0)), .85 + hash2(k, i) * .4, n.clone().add(v3(x, y - 4.6, z).multiplyScalar(.35)).normalize(), v3(hash2(i, 7) - .5, .5 + hash2(i, 8), hash2(i, 9) - .5), clamp(.32 + .55 * d + t * .22, .3, 1.15)]; })));
  const oaks = spots(46, 40, 74, (x, z) => ({ x, z, a: rand(TAU), s: rand(1.3, 2.5), c: tint('#7a2c24', '#8a3a28', '#4e6236', '#45603a', '#3c5836', '#566636') }));
  oaks.push(...[[-22, 13], [25, 6], [-27, -12], [15, 26]].map(([x, z]) => ({ x, z, a: rand(TAU), s: 1.5, c: tint('#b06a2a', '#9c4a2a') })));
  KIT.oak = [oak, crown, leafMat('leaf')]; KIT.oaks = oaks;
  // pines
  const trunk = mergeParts([[branch(v3(0, -.3, 0), v3(0, 7, 0), .2, .03, .02, 5), bark]]), needles = sprays(Array.from({ length: 170 }, (_, i) => { const t = i / 170, a = i * 2.4, y = 1.1 + t * 6, R = (1 - t) * 1.75 + .25, n = v3(Math.cos(a), 0, Math.sin(a)), up = n.clone().multiplyScalar(1).add(v3(0, -.28 + t * .9, 0)); return [v3(n.x * .05, y, n.z * .05), R * (.85 + .3 * hash2(i, 1)), n.clone().multiplyScalar(.75).add(v3(0, .7, 0)).normalize(), up, .6 + .5 * hash2(i, 3)]; }));
  { const p = needles.attributes.position, n = needles.attributes.normal; for (let i = 0; i < p.count; i += 6) { const c = v3(), a = v3(n.getX(i), 0, n.getZ(i)).normalize(); void c; const w = v3(-a.z, 0, a.x), b = v3().fromBufferAttribute(p, i), t = v3().fromBufferAttribute(p, i + 2), base = b.clone().lerp(v3().fromBufferAttribute(p, i + 1), .5), top = v3().fromBufferAttribute(p, i + 5).lerp(t, .5), s = base.distanceTo(top) * .42; [[base, -1], [base, 1], [top, 1], [base, -1], [top, 1], [top, -1]].forEach(([q, k], j) => p.setXYZ(i + j, q.x + w.x * s * k, q.y, q.z + w.z * s * k)); } } // lay the boughs flat, like shelves
  const pines = spots(110, 46, 100, (x, z) => ({ x, z, a: rand(TAU), s: rand(1.2, 3), c: tint('#3c5a34', '#4a6838', '#34502f', '#56703e') })); KIT.pine = [trunk, needles, leafMat('fir')]; KIT.pines = pines;
  { // fairy lights and a star, to hang on some of the pines
    const m = new THREE.MeshBasicMaterial({ vertexColors: true }), make = (N, dt, S0) => { const Pn = [], C = [], c = new Col(), add = (g, x, y, z, s, col, k) => { const f = (g.index ? g.toNonIndexed() : g).attributes.position; c.set(col).multiplyScalar(k); for (let i = 0; i < f.count; i++) { Pn.push(x + f.getX(i) * s, y + f.getY(i) * s, z + f.getZ(i) * s); C.push(c.r, c.g, c.b); } }, dot = new THREE.OctahedronGeometry(1, dt);
    for (let i = 0; i < N; i++) { const t = i / N, a = t * 52, R = ((1 - t) * 1.75 + .25) * .93; add(dot, Math.cos(a) * R, 1.0 + t * 5.9, Math.sin(a) * R, S0, ['#ff2a1c', '#2aff5a', '#ffb43a', '#4a8aff', '#fff0c8'][i % 5], 3.4); }
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .42 : 1; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const star = new THREE.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false }).translate(0, 0, -.15); add(star, 0, 7.35, 0, .34, '#ffd24a', 3.2); add(star.clone().rotateY(Math.PI / 2), 0, 7.35, 0, .34, '#ffd24a', 3.2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
    m.onBeforeCompile = s => { s.uniforms.uTime = time; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb*=.72+.45*sin(uTime*2.3+floor(position.y*4.)*1.9+position.x*3.);'); }; KIT.glow = [make(84, 1, .05), m]; KIT.glowFar = [make(46, 0, .085), m]; }
  // ferns, mushrooms, flowers
  { const F = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, l = .5 + .25 * hash2(i, 3), d = v3(Math.cos(a), 0, Math.sin(a)), w = v3(-d.z, 0, d.x).multiplyScalar(l * .16), at = (t, k) => d.clone().multiplyScalar(l * t).add(v3(0, l * (t * 1.25 - t * t * 1.05), 0)).addScaledVector(w, k); for (let q = 0; q < 4; q++) for (const [t, k] of [[q, -1], [q, 1], [q + 1, 1], [q, -1], [q + 1, 1], [q + 1, -1]]) F.push([at(t / 4, k), k / 2 + .5, t / 4]); }
    const g = new THREE.BufferGeometry(), A = (f, n) => new THREE.Float32BufferAttribute(F.flatMap(f), n); g.setAttribute('position', A(f => f[0].toArray(), 3)); g.setAttribute('normal', A(() => [0, 1, 0], 3)); g.setAttribute('uv', A(f => [f[1], f[2]], 2)); g.setAttribute('shade', A(f => [.45 + .6 * f[2]], 1));
    const m = leafMat('fern'); KIT.fern = [g, m]; scatter(g, m, [...spots(130, 10, 36, (x, z) => ({ x, z, s: rand(.9, 1.9), c: tint('#5c7a36', '#6f8a3c', '#4a6a34') })), ...KIT.oaks.flatMap(o => [0, 1, 2].map(() => { const a = rand(TAU), r = rand(.9, 2.4); return { x: o.x + Math.cos(a) * r, z: o.z + Math.sin(a) * r, s: rand(1.2, 2.4), c: tint('#5c7a36', '#7a8a3c') }; }))], false); }
  const shroom = mergeParts([[geo.taper, '#e8dcc8', { p: [0, .22, 0], s: [.06, .45, .06] }], [new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2), '#8c5a38', { p: [0, .4, 0], s: [.26, .2, .26] }], [geo.taper, '#e8dcc8', { p: [.24, .12, .08], s: [.04, .25, .04] }], [new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2), '#9a6a44', { p: [.24, .22, .08], s: [.15, .12, .15] }]]);
  scatter(shroom, creatureMat({ rim: .4, tile: 3, world: 1 }), spots(70, 12, 52, (x, z) => ({ x, z, s: rand(.7, 1.9) })), false);
  const petal = c => mergeParts([[new THREE.CylinderGeometry(1, 1, 1, 4, 1, true), '#3f7a45', { p: [0, .25, 0], s: [.012, .5, .012], m: 'plain' }], ...[0, 1, 2, 3, 4].map(i => [new THREE.SphereGeometry(1, 7, 4), c, { p: [Math.cos(i * 1.257) * .07, .51, Math.sin(i * 1.257) * .07], r: [0, -i * 1.257, .35], s: [.045, .012, .03], m: 'plain' }]), [new THREE.SphereGeometry(1, 7, 4), '#ffe08a', { p: [0, .525, 0], s: .02 }]]);
  KIT.petals = ['#c96a80', '#e8e0d0', '#8a7ec8'].map(petal); for (const f of KIT.petals) scatter(f, propMat, Array.from({ length: 130 }, () => { const a = rand(TAU), r = rand(9, 34), x = Math.sin(a) * r, z = Math.cos(a) * r; return { x, z, s: rand(.7, 1.3), y: groundH(x, z) }; }).filter(t => t.y > -.8), false);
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
const plaza = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: runeTex, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
plaza.position.y = groundH(0, 0) + .165; scene.add(plaza);
// ---- the castle across the lake
let castleMat = null;
{
  const p = [], wall = ['#8b8272', '#7d7668', '#968c7a'], roof = ['#4c5058', '#43474f'], W = { m: 'castle' }, S = { m: 'slate' }, lit = '#ffc56a'; let n = 0;
  const tower = (x, z, r, h, y = 0, cap = r * 2.6) => {
    p.push([geo.cyl, wall[n++ % 3], { p: [x, y + h / 2, z], s: [r, h, r], ...W }], [geo.cyl, wall[n % 3], { p: [x, y + h, z], s: [r * 1.2, r * .5, r * 1.2], ...W }], ...Array.from({ length: 9 }, (_, i) => [geo.box, wall[i % 3], { p: [x + Math.sin(i * .698) * r * 1.12, y + h + r * .42, z + Math.cos(i * .698) * r * 1.12], r: [0, i * .698, 0], s: [r * .36, r * .4, r * .22], ...W }]), [geo.cone, roof[n % 2], { p: [x, y + h + r * .25 + cap / 2, z], s: [r * 1.12, cap, r * 1.12], ...S }]);
    for (let j = 0; j < h / 2.4; j++) if (hash2(n, j) > .25) p.push([geo.box, lit, { p: [x + (hash2(j, n) - .5) * r, y + 1.6 + j * 2.3, z + r * .93], s: [r * .16 + .1, .9, .25], g: 2.6 }]);
  };
  const hall = (x, z, w, h, d, y = 0) => {
    p.push([geo.box, wall[n++ % 3], { p: [x, y + h / 2, z], s: [w, h, d], ...W }], [new THREE.CylinderGeometry(.01, .72, 1, 4, 1).rotateY(Math.PI / 4), roof[n % 2], { p: [x, y + h + d * .4, z], s: [w * 1.04, d * .8, d * 1.1], ...S }]);
    for (let i = 0; i < w / 1.7; i++) p.push([geo.box, lit, { p: [x - w / 2 + .9 + i * 1.7, y + h * .55, z + d / 2], s: [.55, h * .45, .25], g: 2.2 }]);
  };
  p.push([lumpy(14, .75, 4, 5), '#6b6558', { p: [0, -7, 0], s: [25, 14, 15], m: 'cliff' }], [lumpy(12, .7, 9, 5), '#746d5f', { p: [17, -8, 3], s: [13, 10, 10], m: 'cliff' }]);
  hall(-3, 2, 17, 7, 6, 3); hall(10, 0, 11, 6, 5, 2); hall(-1, -4, 12, 12, 6, 4);
  tower(-13, 2, 2.4, 15, 1); tower(6, 3, 2, 14, 2); tower(16.500, 1, 2.2, 12, 1); tower(-6, -4, 2.7, 23, 3, 9); tower(3, -6, 3.2, 28, 3, 11); tower(11, -5, 1.9, 19, 2); tower(-17, -2, 1.7, 10, 0); tower(-1.500, 4, 1.2, 12, 3); tower(5.800, -3, 1.1, 25, 5); tower(22, 3, 1.5, 7, -1);
  p.push(...[0, 1, 2, 3].map(i => [geo.box, wall[i % 3], { p: [27 + i * 4.5, -3.500, 3], s: [.9, 7, 1.6], ...W }]), [geo.box, wall[0], { p: [33, .3, 3], s: [19, .9, 2], ...W }]);
  const m = new THREE.Mesh(mergeParts(p), castleMat = creatureMat({ rim: 0, tile: 1, bump: 2.2, env: .8 })); m.position.set(-34, 5, -88); m.rotation.y = .28; m.frustumCulled = false; scene.add(m);
}
// ---- little iron lanterns, and a few glowing pumpkins, adrift over the plaza
const lanterns = [0, 1, 2].map(k => {
  const p = [], IR = '#34383f', orb = new THREE.SphereGeometry(1, 12, 9), bar = new THREE.CylinderGeometry(1, 1, 1, 6), roof = new THREE.ConeGeometry(1, 1, 6), ring = new THREE.TorusGeometry(1, .16, 6, 14), tri = new THREE.ConeGeometry(1, 1, 3);
  for (let i = 0; i < 9; i++) {
    const a = (i + hash2(i, k) * .8) / 9 * TAU + k * .5, r = 4.5 + hash2(k, i) * 10, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 3.6 + hash2(i + 9, k) * 2.8, f = Math.atan2(-x, 9 - z), M = { m: 'metal' };
    if (i % 4 === 1) { // a pumpkin: seven ribs, a stalk, and a grin turned toward where you start
      const q = .2 + hash2(i, k + 5) * .06, at = (u, v, w) => [x + Math.cos(f) * u * q + Math.sin(f) * w * q, y + v * q, z - Math.sin(f) * u * q + Math.cos(f) * w * q];
      for (let n = 0; n < 7; n++) { const b = n / 7 * TAU; p.push([orb, n & 1 ? '#d9691c' : '#e67a24', { p: [x + Math.sin(b) * q * .5, y, z + Math.cos(b) * q * .5], s: [q * .62, q * .82, q * .62], g: .35, m: 'plain' }]); }
      p.push([bar, '#4c5a2c', { p: [x, y + q * .92, z], s: [q * .1, q * .4, q * .1], r: [.2, 0, .15], m: 'plain' }]);
      for (const e of [-1, 1]) p.push([tri, '#ffd25a', { p: at(e * .36, .22, 1.02), r: [0, f, 0], s: [q * .2, q * .3, q * .1], g: 6 }]);
      for (let n = -2; n <= 2; n++) p.push([geo.box, '#ffc84a', { p: at(n * .17, -.3 + n * n * .035, 1.06 - n * n * .03), r: [0, f + n * .12, 0], s: [q * .15, q * .16, q * .1], g: 6 }]); continue;
    }
    for (const v of [-.17, .13]) p.push([bar, IR, { p: [x, y + v, z], s: [.115, .025, .115], ...M }]);
    for (let n = 0; n < 6; n++) { const b = n / 6 * TAU; p.push([bar, IR, { p: [x + Math.sin(b) * .1, y - .02, z + Math.cos(b) * .1], s: [.008, .3, .008], ...M }]); }
    p.push([roof, IR, { p: [x, y + .205, z], s: [.14, .13, .14], ...M }], [ring, IR, { p: [x, y + .31, z], r: [0, a, 0], s: .045, ...M }]);
    p.push([bar, '#efe2c4', { p: [x, y - .1, z], s: [.04, .12, .04], g: .5, m: 'plain' }], [orb, '#ffb347', { p: [x, y + .01, z], s: [.026, .055, .026], g: 8 }]);
  }
  const m = new THREE.Mesh(mergeParts(p), propMat); scene.add(m); return m;
});

const arenaMeshes = scene.children.filter(o => o.isMesh && ![sky, lake, grassLand].includes(o)); // hidden while you roam
// ---- time of day
let hourTo = 0, pOut = null;
const skyTexs = [], skyTex = i => skyTexs[i] ||= skyMake(i), skyMake = i => { const t = new THREE.Texture(ASSET.img['sky' + i]); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; }; let skyA = -1, skyB = -1;
function stepSky(i, k) { const u = skyU, V = u.uSkyK.value, set = (n, h) => { u[n].value = skyTex(h); /* the four skies stay on the graphics chip: sending one afresh at every change of hour (four million dots) held the picture still for a moment */ const H = HOURS[h]; n === 'uSkyA' ? (V.x = H.su - H.sa / TAU + 1, V.y = H.sk) : (V.z = H.su - H.sa / TAU + 1, V.w = H.sk); }; if (skyA < 0 || k >= 1) { if (skyA !== i) set('uSkyA', i); skyA = i; skyB = -1; u.uSkyM.value = 0; return; } if (i !== skyA && skyB !== i) { set('uSkyB', i); skyB = i; u.uSkyM.value = 0; } if (skyB >= 0 && (u.uSkyM.value += k * .6) >= 1) { u.uSkyA.value = u.uSkyB.value; V.x = V.z; V.y = V.w; u.uSkyB.value = null; skyA = skyB; skyB = -1; u.uSkyM.value = 0; } }
const NIGHT = 9, SKYH = 110, REDN = 111, DAWN = 112, HALLH = 113, hourOf = i => i === NIGHT ? 4 : i === SKYH ? 5 : i === DAWN ? 6 : i === REDN ? 7 : i === HALLH ? 8 : i % 4, skyOf = i => [0, 1, 2, 3, 1, 0, 0, 1, 1][hourOf(i)]; // Roam is always a winter night; the other modes drift through the day
function setHour(i, k) {
  const h = HOURS[hourOf(i)];
  for (const n in h) h[n].isColor ? now[n].lerp(h[n], k) : now[n] = lerp(now[n], h[n], k);
  stepSky(skyOf(i), k); skyU.uSkyX.value = now.sx; skyU.uStars.value = now.stars; skyU.uAur.value = now.aur; skyU.uSunD.value.set(Math.sin(now.sa), now.el, -Math.cos(now.sa)).normalize();
  hemi.color.copy(now.sky); hemi.groundColor.copy(now.gnd); hemi.intensity = now.amb; pOut?.uniforms && (pOut.uniforms.ex.value = now.ex); if (castleMat) castleMat.u.uGlow.value = now.win;
  fill.color.copy(now.sky).lerp(now.key, .35); fill.intensity = now.keyI * .085; key.color.copy(now.key); key.intensity = now.keyI; scene.fog.color.copy(now.hor); rimColor.value.copy(now.key);
}
setHour(0, 1);
// The sky lights everything: bake it into a reflection map, and again as the hour changes.
const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(); let envRT = null, envAt = -9, envHour = -1;
envScene.add(new THREE.Mesh(sky.geometry, new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, vertexShader: sky.material.vertexShader, fragmentShader: 'varying vec3 vD;' + GLSL_SKY + 'void main(){vec3 d=normalize(vD);vec3 c=min(skyFull(d,0.),vec3(3.));gl_FragColor=vec4(d.y<0.?mix(c,uRidge*.5+uHor*.12,smoothstep(0.,-.25,d.y)):c,1.);}' })));
// Two maps take turns, the one in use and the one being painted, so that a bake allocates nothing. (three makes a new target for every bake; this hands it the spare one back.)
let envSpare = null; if (pmrem._allocateTargets) { const make = pmrem._allocateTargets.bind(pmrem); pmrem._allocateTargets = () => { const t = envSpare || make(); envSpare = null; return t; }; }
function bakeEnv() { const old = envRT; envRT = pmrem.fromScene(envScene, .02, .1, 900); scene.environment = envRT.texture; if (old) pmrem._allocateTargets && !envSpare ? envSpare = old : old.dispose(); }
function stepEnv(t) { if (envHour !== hourTo) { envHour = hourTo; envLeft = 5; envAt = t; } if (envLeft > 0 && t - envAt > 1.6) { envLeft--; envAt = t; bakeEnv(); } } let envLeft = 0;
bakeEnv();

// ---- post: bloom, sun shafts, filmic tone and grade
const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
const main = rt({ depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), aoT = rt({ type: THREE.UnsignedByteType }), blurs = [1, 2, 3].map(() => [rt(), rt()]), rays = rt();
const sceneT = rt({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sceneRes = { value: new THREE.Vector2(1, 1) }, keyI = { value: 5 }; // the solid world, for water and ice to look through
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qScene = new THREE.Scene(), qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
quad.frustumCulled = false; qScene.add(quad);
const pass = (u, f) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;' + f });
const pGrab = pass({ t: { value: null }, dz: { value: null } }, 'uniform sampler2D dz;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(7.)),42./(700.-texture2D(dz,u).r*699.94));}');
const pBright = pass({ t: { value: null } }, 'void main(){vec3 c=min(texture2D(t,u).rgb,vec3(3.5));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,1.9,l),1.);}');
const pBlur = pass({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.23).rgb+texture2D(t,u-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
const pRays = pass({ t: { value: null }, s: { value: new THREE.Vector2() }, k: { value: 0 } }, 'uniform vec2 s;uniform float k;void main(){vec3 c=vec3(0.);if(k>.01){vec2 d=(s-u)/20.;vec2 p=u;float w=1.;for(int i=0;i<18;i++){p+=d;c+=texture2D(t,p).rgb*w;w*=.93;}}gl_FragColor=vec4(min(c,vec3(16.))*k/18.,1.);}');
const pAO = pass({ t: { value: null }, ip: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, pr: { value: 1 } }, `uniform mat4 ip;uniform vec2 px;uniform float pr;
  vec3 at(vec2 q){q=(floor(q/px+.25)+.5)*px;vec4 v=ip*vec4(q*2.-1.,texture2D(t,q).r*2.-1.,1.);return v.xyz/v.w;}
  void main(){vec3 p=at(u);if(-p.z>45.){gl_FragColor=vec4(1.);return;}
    vec3 a=at(u+vec2(px.x,0.))-p,a2=p-at(u-vec2(px.x,0.)),b=at(u+vec2(0.,px.y))-p,b2=p-at(u-vec2(0.,px.y));if(abs(a2.z)<abs(a.z))a=a2;if(abs(b2.z)<abs(b.z))b=b2;vec3 n=normalize(cross(a,b));
    float s=0.,rot=(mod(floor(gl_FragCoord.x),4.)*4.+mod(floor(gl_FragCoord.y)*7.+floor(gl_FragCoord.x)*2.,4.))/16.*6.283,R=.75;
    for(int i=0;i<10;i++){float f=(float(i)+.5)/10.,g=rot+f*15.;vec2 o=vec2(cos(g),sin(g))*f*R*pr/max(-p.z,.6)*vec2(px.x/px.y,1.);o=clamp(o,-.16,.16);vec3 v=at(u+o)-p;float d=dot(v,v);s+=max(0.,dot(v,n)-.012-.004*-p.z)/(d+.02)*smoothstep(R*R*1.6,0.,d);}
    float o=clamp(1.-s*.19,0.,1.);gl_FragColor=vec4(mix(1.,mix(o,1.,smoothstep(25.,45.,-p.z)),smoothstep(.7,1.6,-p.z)));}`);
// Lens: a wide aperture focused on whoever matters. Far things melt into round discs, and bright points bloom into bokeh.
const lens = { f: 8, to: 8 }, dofT = rt(), dofA = rt({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), pCopy = pass({ t: { value: null } }, 'void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(9.)),1.);}'), GLSL_COC = 'uniform sampler2D dz;uniform float foc;float lin(vec2 q){return 42./(700.-texture2D(dz,q).r*699.94);}float coc(float z){return z>foc?min(.042*(1./foc-1./z),.0125):min(.0022*(foc/z-1.),.0024)*(z<1.?.22:1.);}';
const pDof = pass({ t: { value: null }, dz: { value: null }, foc: { value: 8 }, asp: { value: 1 }, taps: { value: 34 } }, `uniform float asp;uniform int taps;${GLSL_COC}
  void main(){float z=lin(u),c=coc(z),H=float(textureSize(t,0).y),lod=clamp(log2(c*H*.42),0.,3.);vec3 s=texture2D(t,u).rgb;float w=1.;
    if(c>.0006)for(int i=1;i<taps;i++){float r=sqrt(float(i)/float(taps-1))*c,a=float(i)*2.39996;vec2 q=u+vec2(cos(a)/asp,sin(a))*r;float qz=lin(q),qc=qz<z-.35?coc(qz):c;vec3 k=textureLod(t,q,lod).rgb;float g=smoothstep(r*.75,r*1.05,qc+.0002)*(1.+2.2*smoothstep(.8,3.,max(k.r,max(k.g,k.b))));s+=k*g;w+=g;}
    gl_FragColor=vec4(s/w,1.);}`);
pOut = pass({ dof: { value: null }, dz: { value: null }, foc: { value: 8 }, dofK: { value: 1 }, tm: time, ex: { value: now.ex }, ao: { value: null }, apx: { value: new THREE.Vector2() }, t: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, r: { value: null }, hurt: { value: 0 }, low: { value: 0 }, wash: { value: new Col(0) } }, `
  uniform sampler2D dof;uniform float dofK;${GLSL_COC}
  uniform sampler2D b0,b1,b2,r,ao;uniform vec2 apx;uniform float hurt,low,ex,tm;uniform vec3 wash;
  void main(){vec2 c=u-.5;float v=dot(c,c);vec3 x;
    float ab=hurt*.02;x.r=texture2D(t,u+c*ab).r;x.g=texture2D(t,u).g;x.b=texture2D(t,u-c*ab).b;float zl=lin(u),bl=mix(dofK,1.,smoothstep(60.,110.,zl)*smoothstep(340.,250.,zl))*smoothstep(.0007,.0026,coc(zl));x=mix(x,texture2D(dof,u).rgb,bl);
    float oc=0.;for(int i=0;i<4;i++)oc+=texture2D(ao,u+(vec2(float(i-2*(i/2)),float(i/2))*2.-1.)*apx).r*.25;x*=mix(oc,1.,smoothstep(.8,2.2,max(x.r,max(x.g,x.b))));
    x+=texture2D(b0,u).rgb*.10+texture2D(b1,u).rgb*.12+texture2D(b2,u).rgb*.16+texture2D(r,u).rgb*.1+wash;
    x*=ex;mat3 I=mat3(.842479,.0423283,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879142),O=mat3(1.19688,-.0528969,-.0529716,-.0980209,1.1519,-.0980434,-.0990297,-.0989612,1.15107);
    x=clamp((log2(max(I*x,1e-10))+12.47393)/16.5,0.,1.);vec3 q=x*x,q4=q*q;x=15.5*q4*q-40.14*q4*x+31.96*q4-6.868*q*x+.4298*q+.1191*x-.00232;
    float l=dot(x,vec3(.2126,.7152,.0722));x=pow(max(x,0.),vec3(1.28));x=l+(x-l)*1.0;l=dot(x,vec3(.2126,.7152,.0722));x=max(l+(x-l)*1.32,0.);x=O*x;x=pow(max(x,0.),vec3(2.2));
    float gn=fract(sin(dot(gl_FragCoord.xy+fract(tm)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;x*=1.+gn*.07;
    x*=1.-v*.55;x=mix(x,vec3(.55,.03,.05),clamp(hurt*.6+low,0.,.8)*smoothstep(.12,.55,v));
    gl_FragColor=vec4(mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x)),1.);}`);
const TOUCH = matchMedia('(pointer:coarse)').matches, BLADES = TOUCH ? 17000 : 27000;
let quality = 1;
function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2) * quality;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  const W = Math.max(8, w * dpr | 0), H = Math.max(8, h * dpr | 0);
  if (grassGeo) grassGeo.instanceCount = grassLand.geometry.instanceCount = BLADES * clamp(quality * 1.5 - .5, .35, 1) | 0;
  main.setSize(W, H); sceneT.setSize(Math.max(2, W >> 1), Math.max(2, H >> 1)); sceneRes.value.set(W, H); dofA.setSize(Math.max(2, W >> 1), Math.max(2, H >> 1)); dofT.setSize(Math.max(2, W >> 1), Math.max(2, H >> 1)); aoT.setSize(Math.max(2, W >> 1), Math.max(2, H >> 1)); blurs.forEach((b, i) => b.forEach(x => x.setSize(Math.max(2, W >> i + 2), Math.max(2, H >> i + 2)))); rays.setSize(Math.max(2, W >> 3), Math.max(2, H >> 3));
  camera.aspect = w / h; camera.fov = w > h ? 62 : 80; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
const draw = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qScene, qCam); };
function render() {
  renderer.setRenderTarget(main); renderer.render(scene, camera);
  renderer.shadowMap.autoUpdate = false; keyI.value = now.keyI; pGrab.uniforms.t.value = main.texture; pGrab.uniforms.dz.value = main.depthTexture; draw(pGrab, sceneT);
  camera.layers.set(1); renderer.autoClear = false; renderer.setRenderTarget(main); renderer.render(scene, camera); renderer.autoClear = true; camera.layers.set(0);
  let src = main.texture;
  blurs.forEach(([a, b], i) => {
    if (!i) { pBright.uniforms.t.value = src; draw(pBright, b); src = b.texture; }
    pBlur.uniforms.t.value = src; pBlur.uniforms.d.value.set(1 / a.width, 0); draw(pBlur, a);
    pBlur.uniforms.t.value = a.texture; pBlur.uniforms.d.value.set(0, 1 / a.height); draw(pBlur, b); src = b.texture;
  });
  const aoOn = quality > .6; if (aoOn) { const q = pAO.uniforms; q.t.value = main.depthTexture; q.ip.value.copy(camera.projectionMatrixInverse); q.px.value.set(1 / main.width, 1 / main.height); q.pr.value = camera.projectionMatrix.elements[5] * .5; draw(pAO, aoT); } else { renderer.setRenderTarget(aoT); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.setClearColor(0, 1); }
  const s = skyU.uSunD.value.clone().multiplyScalar(400).add(camera.position).project(camera);
  pRays.uniforms.t.value = blurs[0][1].texture; pRays.uniforms.s.value.set(s.x * .5 + .5, s.y * .5 + .5);
  pRays.uniforms.k.value = s.z < 1 ? smooth(1.9, .7, Math.max(Math.abs(s.x), Math.abs(s.y))) : 0; draw(pRays, rays);
  { const q = pOut.uniforms; q.foc.value = lens.f; q.dofK.value = HALL.on ? .4 : 1; q.dz = { value: main.depthTexture }; q.dof = { value: dofT.texture }; { const d = pDof.uniforms; d.taps.value = aoOn ? 34 : 18; // fewer samples on a struggling phone, but never no lens at all
    pCopy.uniforms.t.value = main.texture; draw(pCopy, dofA); d.t.value = dofA.texture; d.dz.value = main.depthTexture; d.foc.value = lens.f; d.asp.value = main.width / main.height; draw(pDof, dofT); } }
  Object.assign(pOut.uniforms, { ao: { value: aoT.texture }, apx: { value: new THREE.Vector2(1 / aoT.width, 1 / aoT.height) }, t: { value: main.texture }, b0: { value: blurs[0][1].texture }, b1: { value: blurs[1][1].texture }, b2: { value: blurs[2][1].texture }, r: { value: rays.texture } });
  draw(pOut, null); renderer.shadowMap.autoUpdate = shadowsOn;
}
// A struggling phone stops drawing shadows. The sun keeps its shadow map, left blank, so that not one shader has to be built again in the middle of a fight.
let shadowsOn = true;
function setShadows(on) { if (on === shadowsOn) return; shadowsOn = renderer.shadowMap.autoUpdate = on; if (!on && key.shadow.map) { renderer.setRenderTarget(key.shadow.map); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.setClearColor(0, 1); renderer.setRenderTarget(null); } }
