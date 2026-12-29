// The Cinder River: where the fire wizards are fought. A long island of black rock in the middle of a river of lava, a ridge at its downstream end,
// the ruin of an old wizards' bridge across it, dark banks on either side, and at the head of the river a mountain in full eruption.
// It stands in for the Grand Hall on every level of a fire set that is not a championship (enterHall in js/ladder.js), and borrows the hall's
// switches: while it is on, HALL.on is set too, so that the rest of the game treats it as a closed duelling ground (no snow, the night hour,
// spells ending at its edge), and each of the hall's own functions is handed on to the one here (the list is at the foot of this file).
// Everything is made in code. What can be broken: the island itself (craters by the same record the open ground keeps, slabs split from its
// edge that float away as rafts, the ridge blasted down), the bridge (js/breakables.js), and the rafts of crust that drift past.
// Sound: assets/sfx/cinder*.mp3, recorded effects like all the others (see cinSnd and cinBed).
const CIN = { on: 0, g: null, own: null, LY: -.9, X0: -18.5, Z0: -36.5, S: .5, NX: 75, NZ: 153, CX: 0, CZ: 1.5, RX: 13, RZ: 30, V: 2.1, BURN: 8, H: null, H0: null,
  rafts: [], bombs: [], pend: [], voices: [], beds: {}, hop: null, t: 0, stress: { value: 0 }, glow: { value: 1 }, ub: { value: new Float32Array(8) }, uv: { value: 2.1 }, splits: 0, dug: 0, sunk: 0, plays: {} };
const CIN_ROCK = ['#4a4644', '#3c3938', '#57524e', '#332f2e'], CIN_STONE = ['#8f897e', '#7d776d', '#9a9184', '#6e6a64'], CIN_CONE = [0, -330, 240, 270];
const cinConeH = (x, z) => Math.max(-5, CIN_CONE[3] * Math.pow(Math.max(0, 1 - Math.hypot(x - CIN_CONE[0], z - CIN_CONE[1]) / CIN_CONE[2]), 1.25) - 5);
// vents along the foot of the mountain: [x, z, foot, half width, height]. The last is the summit.
const CIN_VENT = [[0, -97, 0, 34, 150], [-46, -101, 0, 26, 108], [45, -100, 0, 28, 124], [-93, -112, 0, 24, 96], [91, -111, 0, 24, 102], [-19, -128, 0, 27, 128], [25, -133, 0, 25, 112], [0, -330, 0, 64, 180]].map((v, i) => { v[2] = i === 7 ? cinConeH(v[0], v[1] + 12) * .86 : Math.max(-2, cinConeH(v[0], v[1]) - 1); return v; });
// what is left of the bridge out in the river: [x, z, courses, leaning, which way a stub of its arch still reaches (0: none)]
const CIN_PIER = [[-19, -12, 8, 0, 1], [-28, -12, 9, 1, -1], [-37, -12, 5, 0, 0], [19.5, -12, 7, 0, -1], [28.5, -12, 9, 0, 1], [38, -12, 4, 1, 0]];
const CIN_STEAM = new Col(2.6, 5.2, 9); /* steam is lit by the lamps of the place, which are dim and red: this keeps it pale */
const cinV = v3(), cinQ = v3(), cinW = v3(), cinM = new THREE.Matrix4(), cinE = new THREE.Euler(), cinQt = new THREE.Quaternion(), cinS3 = v3();

// ---- the shape of the island. 0 in the middle, 1 at the shore.
function cinShape(x, z) { const u = (x - CIN.CX) / CIN.RX, w = (z - CIN.CZ) / CIN.RZ, a = Math.atan2(w, u); return Math.hypot(u, w) / (1 + .09 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 5 + 2.3) + .04 * Math.sin(a * 9 + .7) + .1 * (noise2(x * .13 + 31, z * .13 + 7) - .5)); }
function cinH0(x, z) {
  const d = cinShape(x, z); if (d > 1.3) return -4;
  let h = .45 - .62 * smooth(.5, .95, d) - 2.9 * smooth(.92, 1.06, d) + (.22 * (noise2(x * .45 + 3, z * .45 + 11) - .5) + .1 * (noise2(x * 1.7, z * 1.7) - .5)) * smooth(1.08, .8, d);
  h += smooth(13, 26, z) * smooth(1.02, .62, d) * (5.2 + 2.4 * noise2(x * .3 + 5, z * .3) + .8 * noise2(x * 1.1, z * 1.1 + 9)); /* the ridge at the downstream end */
  if (d > 1.06) h -= (d - 1.06) * 5; const k = cinCore(x, z); if (k < 1.5) h = Math.max(h, lerp(.34, -1, smooth(1.15, 1.5, k))); /* the core stands high enough that no crater can flood it */ return Math.max(h, -4);
}
// the part of it that nothing can take away: the duel can always go on here
const cinCore = (x, z) => { const u = (x - CIN.CX) / 8, w = (z - CIN.CZ) / 17; return u * u + w * w; };
// how high the rock stands (under the lava too), with whatever craters have been dug in it
function cinRock(x, z) { const C = CIN, u = (x - C.X0) / C.S, v = (z - C.Z0) / C.S; if (!(u >= 0 && v >= 0 && u < C.NX - 1 && v < C.NZ - 1)) return -4; const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * C.NX + i, H = C.H; return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + C.NX] * (1 - f) + H[k + C.NX + 1] * f) * g - craterAt(x, z); }
function cinRaftAt(x, z, pad = 0) { for (const r of CIN.rafts) { if (r.sink > .5) continue; const dx = x - r.x, dz = z - r.z, R = r.r * .9 + pad; if (dx * dx + dz * dz < R * R) return r; } return null; }
// what you stand on: rock, a raft of crust, or (a little way down into it) the lava
function cinH(x, z) { const h = cinRock(x, z), L = CIN.LY; if (h > L + .36) return h; const r = cinRaftAt(x, z); if (r) return Math.max(h, r.y); return h > L - .1 ? h : L - .14; }
const cinFloorB = (x, z) => Math.max(cinRock(x, z), CIN.LY - .3); /* loose stone does not ride the rafts: it lies on the rock or wallows in the lava */
const cinSolid = (x, z) => cinRock(x, z) > CIN.LY + .02 || !!cinRaftAt(x, z);
const cinLava = (x, z) => cinRock(x, z) < CIN.LY - .02 && !cinRaftAt(x, z);
// the nearest sound rock, a step or two in from the edge
function cinShore(x, z) {
  const C = CIN, ok = (a, b) => cinRock(a, b) > C.LY + .15;
  for (let R = 0; R < 70; R += .5) { const n = R ? Math.max(8, R * 5 | 0) : 1, a0 = Math.atan2(C.CZ - z, C.CX - x); for (let i = 0; i < n; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / n * TAU, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R; if (!ok(px, pz)) continue;
    const dx = C.CX - px, dz = C.CZ - pz, L = Math.hypot(dx, dz) || 1; for (const s of [1.5, 1, .5]) { const qx = px + dx / L * s, qz = pz + dz / L * s; if (ok(qx, qz) && ok(qx + dx / L * .4, qz + dz / L * .4)) return [qx, qz]; } return [px, pz]; } }
  return [C.CX, C.CZ];
}

// ---- shaders
const CIN_GLSL = GLSL_NOISE + `
float cinCell(vec2 p,out float id){vec2 n=floor(p),f=p-n;float a=8.,b=8.;id=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),c=n+g;float d=length(g+vec2(h21(c),h21(c+31.7))-f);if(d<a){b=a;a=d;id=h21(c+5.);}else b=min(b,d);}return b-a;}
vec3 cinHeat(float h){return vec3(3.6,.62,.055)*pow(h,1.5)+vec3(3.4,2.2,.55)*pow(h,4.);}
`;
function cinMat(vert, frag, uni = {}, o = {}) {
  return new THREE.ShaderMaterial({ uniforms: { uTime: time, uGlow: CIN.glow, ...uni }, vertexShader: vert, fragmentShader: 'uniform float uTime,uGlow;' + CIN_GLSL + frag, side: o.side ?? THREE.FrontSide, transparent: !!o.clear, depthWrite: !o.clear, depthTest: o.depthTest ?? true,
    blending: o.clear ? THREE.CustomBlending : THREE.NormalBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false });
}
// The river. Lanes of flow side by side, each at its own speed, tearing where they meet; on each, plates of dark crust of every size with
// ragged edges, each one forming, thickening, cracking and breaking up again; white heat welling up in the seams; a brighter current running
// under it all faster than the crust; and bubbles that swell and burst.
const CIN_LAVA = `varying vec3 vW;uniform float uV;
void main(){float t=uTime,dist=length(vW-cameraPosition);vec3 vd=(vW-cameraPosition)/dist;
  float lx=vW.x*.085+(vn(vec2(vW.z*.035,3.))-.5)*1.7,ln=floor(lx),lf=fract(lx),sp=uV*(.5+1.15*h21(vec2(ln,7.))),sc=.11+.17*h21(vec2(ln,3.)),shear=smoothstep(.08,.0,min(lf,1.-lf));
  vec2 p=vec2(vW.z-t*sp,vW.x),q=p+(vec2(vn(p*.13+ln*5.),vn(p*.13+ln*5.+vec2(7.3,2.1)))-.5)*6.+(vec2(vn(p*.55),vn(p*.55+3.7))-.5)*1.3;
  float id,id2,e=cinCell(q*sc,id),n=fbm(q*.6+id*9.),age=fract(id*7.31+t*(.03+.04*fract(id*3.7))),thick=smoothstep(0.,.2,age)*smoothstep(1.,.75,age);
  float gap=.03+.2*(1.-thick)+(n-.5)*.17,cr=smoothstep(gap,gap+.07,e)*smoothstep(.1,.3,thick+(n-.5)*.5)*(1.-shear);
  float e2=cinCell(q*sc*3.7+id*3.,id2),fine=smoothstep(.06,.0,e2)*smoothstep(.3,.75,n+id2*.4-thick*.3);
  float run=vn(vec2(vW.z-t*sp*2.4,vW.x*1.7)*.3)*.6+vn(vec2(vW.z-t*sp*3.2,vW.x*2.3)*.8+5.)*.4,up=smoothstep(.2,.0,e)*(.5+.5*run);
  float h=mix(.33+.3*run+.5*up*up+.25*shear,0.,cr);h+=fine*cr*(.34+.3*run)*(1.25-thick);h+=cr*(1.-thick)*.16;
  vec2 bq=p*.22,bc=floor(bq);float br=h21(bc+ln),bt=fract(t*(.1+.1*br)+br*9.),bd=length(fract(bq)-.5-(vec2(br,fract(br*13.))-.5)*.5),bk=min(bt/.3,1.),on=step(.5,br);
  h=max(h,on*step(bt,.3)*smoothstep(.1+.2*bk,.02+.1*bk,bd)*.97);h+=on*step(.3,bt)*step(bt,.5)*smoothstep(.07,.0,abs(bd-(.22+(bt-.3)*1.3)))*(1.-(bt-.3)*5.)*.6;
  vec3 c=cinHeat(clamp(h,0.,.84))+vec3(.016,.013,.014)*cr*(.4+n)*(.6+.8*id2);
  c+=cr*vec3(1.,.24,.04)*pow(1.-abs(vd.y),7.)*max(0.,-vd.z)*(.1+n*n)*uGlow*.2; /* the cooled crust is glassy: it carries the fire of the mountain */
  c+=vec3(.5,.06,.008)*cr*smoothstep(.34,.0,e)*.5;
  float far=smoothstep(60.,230.,dist);c=mix(c,vec3(.5,.075,.01)*(.35+1.1*vn(q*.05))+vec3(1.5,.5,.08)*pow(run,3.)*.6,far);
  c+=vec3(1.3,.3,.04)*smoothstep(-50.,-98.,vW.z)*(.4+run);c=mix(c,vec3(.05,.012,.008),(1.-exp(-dist*.0022))*smoothstep(-100.,-50.,vW.z));
  gl_FragColor=vec4(c*(.86+.14*uGlow),1.);}`;
// Everything too far away to touch: the cliffs on either side, the stacks of rock standing in the river, and the mountain. Black rock,
// lit from its foot by the river and on the faces that look at the fire; streams of lava run down the cone to the river.
const CIN_FAR = `varying vec3 vW,vN;varying float vK;
void main(){vec3 n=normalize(vN);if(dot(n,vW-cameraPosition)>0.)n=-n;float t=uTime,nn=fbm(vW.xz*.05+vW.y*.08),n2=fbm(vW.xz*.42+vW.y*.6),dist=length(vW-cameraPosition);
  vec3 alb=vec3(.055,.05,.05)*(.45+nn)*(.6+.8*n2);alb*=vK>.5?1.:.7+.6*smoothstep(.4,.6,fract(vW.y*.1+nn*1.5));
  vec3 L=vec3(clamp(vW.x,-43.,43.),-.9,max(vW.z,-95.))-vW;float d=length(L);L/=d;float riv=(max(0.,dot(n,L))*.8+.2)*22./(d+5.)*exp(-max(0.,vW.y)*.075);
  vec3 c=alb*vec3(1.,.28,.06)*riv*3.4;
  vec3 L2=vec3(clamp(vW.x,-90.,90.),45.,-104.)-vW;float d2=length(L2);L2/=d2;c+=alb*vec3(1.,.4,.11)*pow(max(0.,dot(n,L2)),1.5)*uGlow*(vK>.5?300.:210.)/(d2+26.);
  c+=alb*vec3(.03,.04,.07)*(.3+.7*max(0.,n.y));
  if(vK>.5){vec2 o=vW.xz-vec2(${CIN_CONE[0]}.,${CIN_CONE[1]}.);float r=length(o),a=atan(o.x,o.y),w=fbm(vec2(a*9.,r*.01));
    float s=abs(fbm(vec2(a*16.+w*2.,r*.007+3.))-.5),on=smoothstep(.25,.55,fbm(vec2(a*5.+7.,1.))),st=smoothstep(.045+.035*on,.0,s)*on*smoothstep(${CIN_CONE[2]}.,${(CIN_CONE[2] * .8).toFixed(1)},r);
    float pu=.55+.45*sin(r*.09-t*1.6+a*30.)*sin(r*.031-t*.7);c+=cinHeat(clamp(st*(.55+.4*pu),0.,1.))*smoothstep(8.,30.,r);
    c+=vec3(2.6,.7,.08)*smoothstep(40.,8.,r)*(.6+.4*n2);}
  c=mix(c,vec3(.03,.008,.006)*(.8+.4*uGlow),1.-exp(-dist*(vK>.5?.0008:.0022)));
  gl_FragColor=vec4(c,1.);}`;
// The sky: black, the glare of the eruption low behind the mountain, and the smoke of it rising there and rolling out overhead, lit from below.
const CIN_SKY = `varying vec3 vD;
void main(){vec3 d=normalize(vD);float e=d.y,az=atan(d.x,-d.z),tow=exp(-az*az*.9),t=uTime;
  vec3 c=mix(vec3(.028,.007,.005),vec3(.003,.003,.007),smoothstep(-.05,.3,e));
  c+=vec3(1.,.22,.04)*tow*exp(-max(e,0.)*3.4)*.42*uGlow;
  vec2 q=d.xz/(max(e,0.)+.3);float n=fbm(q*1.3+vec2(0.,t*.016)),n2=fbm(q*3.1+n*2.4+vec2(0.,t*.03)),wd=.3+1.5*smoothstep(.2,.95,e);
  float pl=max(smoothstep(wd,wd*.35,abs(az)+(n-.5)*.9)*smoothstep(.1,.36,e+n*.2),smoothstep(.42,.78,n*.6+n2*.5)*smoothstep(.25,.7,e)*.75);
  vec3 lit=vec3(1.,.17,.025)*uGlow*(exp(-max(e-.12,0.)*2.4)*1.5*tow+.04)*(.12+1.5*n2*n2)+vec3(.014,.012,.016)*(.4+n2);
  c=mix(c,lit,pl*.96);
  gl_FragColor=vec4(c,1.);}`;
// Fire and smoke on the mountain, drawn on tall sheets that face down the river. kind 0: a fountain. 1: a column of smoke.
// 2: the wall of fire along the fissure at the head of the river. 3: sparks raining down in front of it all.
const CIN_FIRE = `varying vec2 vU;varying vec3 vK;uniform float uB[8];
float spk(vec2 u,float sd,float sp){float o=0.;for(int k=0;k<2;k++){float fk=float(k),row=floor(u.y*13.*sp+fk*.5-uTime*(.5+fk*.4)),v=.3+.8*h21(vec2(row,sd+fk));vec2 q=vec2(u.x*(24.+fk*14.)+row*7.3+sin(uTime*v+row)*.6,u.y*13.*sp+fk*.5-uTime*(.5+fk*.4)),c=floor(q),f=fract(q)-.5;float r=h21(c+sd+fk*9.);f+=(vec2(r,fract(r*17.))-.5)*.6;o+=smoothstep(.16,0.,length(f*vec2(1.,.6)))*step(.9,r);}return o;}
void main(){float t=uTime,sd=vK.z,x=(vU.x-.5)*2.,y=vU.y,A=0.;vec3 c=vec3(0.);
  if(vK.x<.5){float pw=uB[int(vK.y+.5)],top=.55+.45*pw;y/=top;
    float sway=(vn(vec2(y*2.2-t*.8,sd))-.5)*.5*y,w=.07+.46*pow(clamp(y,0.,1.),.7),xx=x-sway;
    float n=vn(vec2(xx*4.5/(.35+y),y*7.-t*5.5+sd*7.))*.6+vn(vec2(xx*11.,y*15.-t*9.+sd))*.4;
    float core=smoothstep(w,w*.1,abs(xx)),jet=smoothstep(.28,.66,core*smoothstep(1.05,.2,y+(n-.5)*.75)*(.5+n));
    float n2=vn(vec2(x*7.+sd,y*5.+t*2.4))*.6+vn(vec2(x*15.,y*12.+t*4.2))*.4,sp=.22+.78*sin(clamp(y,0.,1.)*3.14);
    float veil=smoothstep(1.,.25,abs(x-sway*.5)/sp)*smoothstep(1.05,.45,y)*smoothstep(.4,.76,n2)*smoothstep(0.,.1,y);
    float h=clamp(jet*(1.15-y*.7)*(.75+.35*pw)+veil*.34,0.,1.);
    c=cinHeat(h*.84)*.9+vec3(3.,1.2,.25)*spk(vec2(vU.x+sway*.2,y),sd,1.)*smoothstep(1.25,.1,y)*smoothstep(1.,.3,abs(x)/(sp+.25))*(.6+.6*pw);
    float base=exp(-(x*x*9.+y*y*30.));c+=vec3(3.,1.5,.4)*base*(.8+.4*pw);A=clamp(jet*.62+veil*.25,0.,.85);float ed=smoothstep(1.,.7,abs(x))*smoothstep(1.,.85,vU.y)*smoothstep(0.,.02,vU.y);c*=ed;A*=ed;}
  else if(vK.x<1.5){float dr=y*y*.3,w=.14+.42*y,ts=t*.05;float n=fbm(vec2((x-dr)*1.6/w+sd,y*3.2-ts*2.2)),n2=fbm(vec2((x-dr)*4.2+sd*3.,y*7.-ts*4.)+n*1.5);
    float a=smoothstep(1.,.3,abs(x-dr)/w+(n-.5)*1.1)*smoothstep(0.,.06,y)*smoothstep(1.,.7,y);
    c=mix(vec3(.008,.007,.009),vec3(.04,.03,.03),n2*n2)+vec3(1.7,.3,.035)*pow(1.-y,3.)*(.12+n2*n2*1.3)*(.5+.5*uGlow)+vec3(.5,.07,.01)*smoothstep(.3,-.6,x-dr)*n2*n2*.3*(1.-y);
    A=a*.95;c*=A;}
  else if(vK.x<2.5){float n=vn(vec2(vU.x*60.+sd,y*2.4-t*2.6))*.6+vn(vec2(vU.x*150.,y*6.-t*5.))*.4,hgt=.2+.8*pow(vn(vec2(vU.x*11.+sd,t*.22)),1.5)*(.7+.3*uGlow);
    float f=smoothstep(hgt,hgt*.15,y+(n-.5)*.45)*smoothstep(0.,.05,vU.x)*smoothstep(1.,.95,vU.x);c=cinHeat(clamp(f*(1.-y/hgt*.55)*.78,0.,1.))+vec3(3.,1.2,.25)*spk(vec2(vU.x*4.,y*.7),sd,.6)*smoothstep(1.,.2,y)*smoothstep(0.,.05,vU.x)*smoothstep(1.,.95,vU.x);A=f*.55;}
  else{float s=0.;for(int k=0;k<3;k++){float fk=float(k),sc=46.+fk*38.;vec2 q=vec2(vU.x*sc*1.5+y*14.*(h21(vec2(fk,sd))-.3)+sin(y*9.+fk*2.)*.8,y*sc*.2+t*(.5+.28*fk)+fk*3.7),cc=floor(q),f=fract(q)-.5;float r=h21(cc+fk*7.);f.x+=(r-.5)*.7;
      s+=smoothstep(.13,0.,abs(f.x))*smoothstep(.5,-.1,f.y)*smoothstep(-.5,-.38,f.y)*step(.9,r)*(.45+.55*sin(t*7.+r*40.));}
    float env=smoothstep(1.,.15,y)*smoothstep(0.,.12,vU.x)*smoothstep(1.,.88,vU.x)*(.25+.75*vn(vec2(vU.x*6.+sd,t*.15+y*1.5)));c=vec3(2.6,.95,.18)*s*env*(.6+.4*uGlow);A=0.;}
  gl_FragColor=vec4(c*(.4+.13*uGlow),A);}`;
// A lava bomb: a clot of bright rock.
const CIN_BOMB = `varying vec3 vP;void main(){float n=fbm(vP.xy*2.3+vP.z*1.7+uTime);gl_FragColor=vec4(cinHeat(.6+.4*n),1.);}`;

// The island's own rock: near-black basalt with ash lying on it, lit by the lamps of the game like everything else, and on top of that
// what the lava does to it: a glow where it meets the river, the river's light on every face that looks down or sideways, heat at the bottom of a crater,
// and fine fissures that spread as the island is broken up. Frost or water on it (the marks spells leave) puts the glow out.
function cinRockMat(raft) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8, metalness: 0, flatShading: true, envMapIntensity: .25 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: time, uMark: markU.uMark, uMarkC: markU.uMarkC, uQuake: markU.uQuake, uAlb: { value: albTex }, uStress: CIN.stress, uGlow: CIN.glow });
    s.vertexShader = 'varying vec3 vWP;varying vec2 vR;\n' + (raft ? 'attribute vec2 aR;\n' : GLSL_MARK) + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (raft ? 'vR=aR;vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;' : `transformed.y-=markAt(position.xz).a*${MARK.D.toFixed(2)};vR=vec2(0.);vWP=(modelMatrix*vec4(transformed,1.)).xyz;`));
    s.fragmentShader = 'varying vec3 vWP;varying vec2 vR;uniform highp sampler2DArray uAlb;uniform float uTime,uStress,uGlow;vec4 cMk;float cN,cN2;\n' + CIN_GLSL + GLSL_MARK + s.fragmentShader.replace('#include <map_fragment>', `{vec2 q=vWP.xz+vR.y*37.;cN=fbm(q*.7);cN2=fbm(q*2.6+7.);cMk=${raft ? 'vec4(0.)' : 'markAt(vWP.xz)'};
      vec3 tq=vec3(q*.21+vWP.y*.13,13.);float ro=clamp(dot(texture(uAlb,tq).rgb,vec3(1.))/max(dot(textureLod(uAlb,tq,7.).rgb,vec3(1.)),1e-4),.3,2.2);vec3 c=ro*vec3(.05,.045,.048)*(.5+.9*cN);c=mix(c,vec3(.07,.065,.068)*(.6+.8*cN2),smoothstep(.5,.75,cN2+cN*.3)*.55);
      c*=mix(1.,.2,smoothstep(.12,.55,cMk.r+(cN-.5)*.4));c=mix(c,vec3(.6,.72,.8),smoothstep(.15,.6,cMk.g)*.6);c*=1.-.4*smoothstep(.1,.6,cMk.b);diffuseColor.rgb=c;}`)
      .replace('#include <emissivemap_fragment>', `{vec3 nW=inverseTransformDirection(normal,viewMatrix);vec2 q=vWP.xz+vR.y*37.;float y=vWP.y+.9,cool=1.-smoothstep(.15,.6,max(cMk.g,cMk.b)),dp=cMk.a*${MARK.D.toFixed(2)},id;
      float low=smoothstep(${raft ? '.3' : '.5'},0.,y);vec3 E=vec3(1.15,.15,.012)*low*low*(.4+cN2)*cool;
      E+=diffuseColor.rgb*vec3(1.,.3,.07)*mix(1.,.25+.75*(1.-nW.y),smoothstep(.2,.8,y))*.9*exp(-max(0.,y)*.8);
      float cg=smoothstep(.28,.8,dp+(cN-.5)*.3)*cool*smoothstep(1.,.35,y);E+=vec3(2.8,.6,.05)*cg*(.6+.4*sin(uTime*3.+q.x*5.+q.y*4.))*smoothstep(.25,.6,cN2+cg*.5);
      float cr=cinCell(q*${raft ? '.9' : '.34'}+4.,id),fs=smoothstep(.035,0.,cr)*smoothstep(${raft ? '.75-.6*vR.x,.9-.6*vR.x' : '.82-.5*uStress,.95-.5*uStress'},fbm(q*.13+3.)+id*.25);E+=vec3(2.5,.5,.04)*fs*(.6+.4*sin(uTime*2.+q.x*.7))*cool;
      E+=vec3(1.6,.42,.06)*smoothstep(.76,.97,cMk.r)*smoothstep(.45,.7,vn(vWP.xz*3.1+vec2(0.,uTime*.25)));
      ${raft ? 'E+=vec3(1.6,.26,.03)*vR.x*vR.x*(.2+cN2)*smoothstep(.5,.9,cN2+vR.x*.5);' : ''}
      {vec3 Vd=normalize(vWP-cameraPosition),nG=normalize(mix(nW,vec3(0.,1.,0.),.9)+vec3(cN-.5,0.,cN2-.5)*.8),Rr=reflect(Vd,nG);float fr=.03+.5*pow(1.-max(dot(-Vd,nG),0.),4.),gl=smoothstep(.3,.62,cN+cN2*.4)*(1.-.8*smoothstep(.12,.55,cMk.r)),raz=atan(Rr.x,-Rr.z);
        vec3 env=vec3(1.,.24,.04)*exp(-raz*raz*.8)*exp(-abs(Rr.y-.22)*3.2)*1.7*uGlow*(.6+.4*vn(vec2(raz*6.,Rr.y*9.-uTime*1.3)))+vec3(1.3,.26,.03)*smoothstep(.02,-.35,Rr.y)*(.6+.4*vn(vWP.xz*.6+vec2(uTime*.7,0.)));
        E+=env*fr*(.1+.5*gl);}
      totalEmissiveRadiance+=E;}`); };
  m.customProgramCacheKey = () => raft ? 'cinraft' : 'cinrock'; return m;
}

// ---- building it. Once, the first time it is needed.
function cinGrid(pts, cols, rows, P, N, K, I, kind) { // a sheet of rock from a lattice of points, with its own normals
  const o = P.length / 3, nrm = new Float32Array(pts.length * 3), a = v3(), b = v3(), c = v3();
  const tri = (i, j, k) => { a.set(...pts[i]); b.set(...pts[j]).sub(a); c.set(...pts[k]).sub(a); b.cross(c); for (const q of [i, j, k]) { nrm[q * 3] += b.x; nrm[q * 3 + 1] += b.y; nrm[q * 3 + 2] += b.z; } I.push(o + i, o + j, o + k); };
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const q = j * cols + i; tri(q, q + cols, q + 1); tri(q + 1, q + cols, q + cols + 1); }
  pts.forEach((p, i) => { P.push(...p); const L = Math.hypot(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]) || 1; N.push(nrm[i * 3] / L, nrm[i * 3 + 1] / L, nrm[i * 3 + 2] / L); K.push(kind); });
}
function cinBuild() {
  const C = CIN, g = C.g = new THREE.Group(), NX = C.NX, NZ = C.NZ, vert = 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
  const add = (m, order) => { m.frustumCulled = false; if (order !== undefined) m.renderOrder = order; g.add(m); return m; };
  // the island: a lattice of heights, a point every half metre
  { const H0 = C.H0 = new Float32Array(NX * NZ), pos = new Float32Array(NX * NZ * 3), I = []; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, x = C.X0 + i * C.S, z = C.Z0 + j * C.S; H0[k] = cinH0(x, z); pos[k * 3] = x; pos[k * 3 + 1] = H0[k]; pos[k * 3 + 2] = z; }
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const k = j * NX + i; if (Math.max(H0[k], H0[k + 1], H0[k + NX], H0[k + NX + 1]) < -3.2) continue; I.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1); }
    C.H = H0.slice(); const ge = new THREE.BufferGeometry(), pa = C.pos = new THREE.BufferAttribute(pos, 3); pa.setUsage(THREE.DynamicDrawUsage); ge.setAttribute('position', pa); ge.setIndex(I); const m = add(new THREE.Mesh(ge, cinRockMat(0))); m.receiveShadow = true; C.isle = m;
    // how far the rock reaches either side of the middle at each z: the lanes the rafts keep to
    const lo = new Float32Array(NZ).fill(C.CX), hi = new Float32Array(NZ).fill(C.CX); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (H0[j * NX + i] > C.LY) { const x = C.X0 + i * C.S; lo[j] = Math.min(lo[j], x); hi[j] = Math.max(hi[j], x); }
    const sm = a => a.map((_, i) => { let t = 0, n = 0; for (let k = -8; k <= 8; k++) if (i + k >= 0 && i + k < NZ) { t += a[i + k]; n++; } return t / n; }); C.lo = sm(lo); C.hi = sm(hi); }
  // the river
  { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(150, 480).rotateX(-Math.PI / 2).translate(0, C.LY, 138), cinMat(vert, CIN_LAVA, { uV: C.uv }))); C.lava = m; }
  // banks, stacks and the mountain: one shape
  { const P = [], N = [], K = [], I = [], bank = (x0, dir, offs, hs, sd) => { const z0 = -125, dz = 5, cols = 91, pts = [];
      for (let j = 0; j < offs.length; j++) for (let i = 0; i < cols; i++) { const z = z0 + i * dz, w = 5 * (noise2(z * .03 + sd * 9 + 50, 3) - .5) + 3 * (noise2(z * .11, 7 + sd) - .5), crag = .55 + .9 * noise2(z * .045 + 20, j * .7 + sd * 5) + .35 * noise2(z * .21, j * 1.3 + 9); pts.push([x0 + dir * (offs[j] + w + (j ? 1.5 * (noise2(z * .25 + 3, j * 2.2) - .5) : 0)), j ? hs[j] * crag : hs[j], z + (j ? 2.2 * (noise2(z * .3, j * 3.1) - .5) : 0)]); }
      cinGrid(pts, cols, offs.length, P, N, K, I, 0); };
    bank(-45, -1, [0, 1, 2.2, 4.5, 8, 14, 24, 42, 72], [-3, 6, 13, 21, 28, 33, 36, 31, 20], 1); bank(45, 1, [0, 1.1, 2.5, 5, 9, 15, 26, 44, 72], [-3, 7, 15, 23, 31, 37, 40, 34, 22], 2); /* cliffs: the river runs in a gorge */
    for (const [x, z, r, h] of [[-40, -58, 3, 14], [41, -74, 3.5, 19], [40, -30, 2.5, 9], [-41, 18, 2.6, 10], [41, 40, 3, 12], [-30, -84, 3, 16], [33, -88, 3.4, 22]]) { const pts = []; for (let j = 0; j < 6; j++) for (let i = 0; i <= 9; i++) { const a = -i / 9 * TAU, t = j / 5, rr = r * (1 - t * .78) * (.75 + .5 * hash2(i % 9 + x, j * 3 + z)); pts.push([x + Math.cos(a) * rr + t * r * .5, -3 + (h + 3) * (j === 5 ? 1 : t * (.85 + .3 * hash2(i % 9, j + x))), z + Math.sin(a) * rr]); } cinGrid(pts, 10, 6, P, N, K, I, 0); }
    { const [cx, cz, R, H] = CIN_CONE, pts = [], A = 72, RN = 30; for (let j = 0; j < RN; j++) for (let i = 0; i <= A; i++) { const a = Math.PI * (.12 + .76 * i / A) - Math.PI / 2, t = j / (RN - 1), r = 12 + (R - 12) * Math.pow(t, 1.35), gl = 1 + .16 * Math.sin(a * 23 + r * .01) * t + .22 * (noise2(a * 9, r * .012) - .5), h = (cinConeH(cx + Math.sin(a) * r, cz + Math.cos(a) * r) + 5) * gl * (j ? 1 : .95) - 5; pts.push([cx + Math.sin(a) * r, h, cz + Math.cos(a) * r]); } cinGrid(pts, A + 1, RN, P, N, K, I, 1); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); ge.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); ge.setIndex(I);
    add(new THREE.Mesh(ge, cinMat('attribute float aK;varying vec3 vW,vN;varying float vK;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vK=aK;gl_Position=projectionMatrix*viewMatrix*w;}', CIN_FAR, {}, { side: THREE.DoubleSide }))); }
  // the sky
  { const m = add(new THREE.Mesh(new THREE.SphereGeometry(560, 24, 14), cinMat('varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', CIN_SKY, {}, { side: THREE.BackSide })), -9); m.material.depthWrite = false; C.sky = m; }
  // smoke and fire on the mountain: the smoke first, then the fire in front of it
  { const P = [], U = [], K = [], I = [], quad = (x, y, z, hw, h, kind, i, sd) => { const o = P.length / 3; P.push(x - hw, y, z, x + hw, y, z, x + hw, y + h, z, x - hw, y + h, z); U.push(0, 0, 1, 0, 1, 1, 0, 1); for (let n = 0; n < 4; n++) K.push(kind, i, sd); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    quad(20, CIN_VENT[7][2] - 20, -345, 250, 320, 1, 7, 3.1); quad(-150, 10, -190, 95, 210, 1, 0, 8.3); quad(150, 10, -180, 90, 190, 1, 0, 5.7);
    CIN_VENT.forEach(([x, z, y, hw, h], i) => { if (i > 2 && i < 7) quad(x + h * .12, y + h * .3, z - 3, hw * 1.5, h * 1.6, 1, i, i * 1.7 + .4); });
    for (const i of [7, 5, 6, 3, 4]) { const [x, z, y, hw, h] = CIN_VENT[i]; quad(x, y, z, hw, h, 0, i, i * 2.3 + 1.1); }
    quad(0, -1, -95, 150, 52, 2, 0, 2.2); for (const i of [1, 2, 0]) { const [x, z, y, hw, h] = CIN_VENT[i]; quad(x, y, z, hw, h, 0, i, i * 2.3 + 1.1); }
    quad(0, -1, -86, 135, 200, 3, 0, 4.4);
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); ge.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); ge.setIndex(I);
    add(new THREE.Mesh(ge, cinMat('attribute vec3 aK;varying vec2 vU;varying vec3 vK;void main(){vU=uv;vK=aK;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', CIN_FIRE, { uB: C.ub }, { clear: 1, side: THREE.DoubleSide })), -5); }
  // the air over the river wavers with the heat: one sheet across the river upstream, through which what lies behind is seen a little displaced
  { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(100, 30).translate(0, C.LY + 15, -52), new THREE.ShaderMaterial({ uniforms: { ...elemU }, depthWrite: false, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vU;' + GLSL_ELEM + 'void main(){float k=pow(1.-vU.y,1.2)*smoothstep(0.,.08,vU.x)*smoothstep(1.,.92,vU.x);vec2 q=vec2(vU.x*80.,vU.y*18.-uTime*1.7);gl_FragColor=vec4(behind((vec2(vn(q),vn(q+17.3))-.5)*.013*k,0.).rgb,1.);}' })), -1); m.layers.set(1); C.haze = m; }
  // rafts of crust: one shape, many places
  { const n = 11, P = [], top = [], rim = i => { const a = i / n * TAU, r = .82 + .3 * hash2(i, 4.4); return [Math.cos(a) * r, Math.sin(a) * r]; }, tri = (a, b, c) => P.push(...a, ...b, ...c);
    for (let i = 0; i < n; i++) { const [x0, z0] = rim(i), [x1, z1] = rim((i + 1) % n), y0 = -.04 - .08 * hash2(i, 9), y1 = -.04 - .08 * hash2((i + 1) % n, 9), m0 = [x0 * .55, .02 * hash2(i, 2), z0 * .55], m1 = [x1 * .55, .02 * hash2((i + 1) % n, 2), z1 * .55];
      tri([0, 0, 0], m1, m0); tri(m0, m1, [x1, y1, z1]); tri(m0, [x1, y1, z1], [x0, y0, z0]); tri([x0, y0, z0], [x1, y1, z1], [x1 * .8, -.85, z1 * .8]); tri([x0, y0, z0], [x1 * .8, -.85, z1 * .8], [x0 * .8, -.85, z0 * .8]); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.computeVertexNormals(); const ar = C.ar = new THREE.InstancedBufferAttribute(new Float32Array(26 * 2), 2); ar.setUsage(THREE.DynamicDrawUsage); ge.setAttribute('aR', ar);
    const m = C.raftM = add(new THREE.InstancedMesh(ge, cinRockMat(1), 26)); m.receiveShadow = true; m.count = 0; }
  // lava bombs, and the glow on the ground where one is about to land
  { const ge = new THREE.IcosahedronGeometry(1, 1), m = C.bombM = add(new THREE.InstancedMesh(ge, cinMat('varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', CIN_BOMB), 10)); m.count = 0; }
  g.visible = false; scene.add(g);
  C.hour = { ...HOURS[4], zen: new Col('#030305'), mid: new Col('#2a1612'), hor: new Col('#080405'), sun: new Col('#ff7a2a'), ridge: new Col('#060405'), key: new Col('#ff8444'), keyI: 1.6, sky: new Col('#242a3a'), gnd: new Col('#c8400f'), amb: .6, stars: 0, aur: 0, cloud: new Col('#0c0808'), el: .2, sa: .08, ex: .9, win: 0 };
}
// ---- what is left of the bridge. Cut stone like the gates of the school: one great arch still whole on the island, the stubs of the spans
// that sprang from it reaching out over the river, and tall piers standing in the lava with what they still carry.
function cinProps() {
  const C = CIN, kB = C.kB = pool(one(geo.box, '#fff', 'stone'), stoneMat, 150); C.g.add(kB.m); const col = i => CIN_STONE[(i % 4 + 4) % 4], gz = -12;
  const stub = (P, x, top, dir, R, n, d = 1.3) => { for (let i = 1; i <= n; i++) { const a = i * .3; P.push(body(kB, { x: x + dir * R * (1 - Math.cos(a)), y: top + R * Math.sin(a), z: gz, rz: -dir * a, s: [1.1, 1.2, d], r: .66, c: col(i * 3 + x) })); } };
  for (const [x, z, n, lean, sd] of CIN_PIER) { const y = C.LY - .5, P = []; for (let j = 0; j < n; j++) P.push(body(kB, { x: x + (lean ? j * .05 : 0) + (hash2(j, x) - .5) * .1, y: y + .7 + j * 1.4, z: z + (lean ? j * .06 : 0), ry: (hash2(x, j) - .5) * .12, rx: lean ? .035 : 0, s: [2.4, 1.4, 2.1], r: 1.05, c: col(j + (x | 0)) }));
    if (n > 4) P.push(body(kB, { x: x + (lean ? n * .05 : 0), y: y + .22 + n * 1.4, z: z + (lean ? n * .06 : 0), s: [2.9, .45, 2.5], r: 1.05, c: col(1) })); if (sd) stub(P, x + sd * .9, y + n * 1.4 + .3, sd, 4.4, 3, 1.5); prop('pillar', x, z, { r: 1.25, block: 1.45, h: n * 1.4 + (sd ? 3 : 0), hp: 70 + n * 14, parts: P, cin: 1 }); }
  { const R = 5, n = 6, arch = [], span = { arch, up: 1 }, y0 = Math.min(cinH0(-R, gz), cinH0(R, gz)) - .35, top = y0 + n * 1.15;
    for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; arch.push(body(kB, { x: Math.cos(a) * R, y: top + .1 + Math.sin(a) * R, z: gz, rz: a, s: [1.12, 1.15, 1.5], r: .68, c: col(i * 3) })); }
    for (const s of [-1, 1]) { const P = []; for (let j = 0; j < n; j++) P.push(body(kB, { x: s * R, y: y0 + .575 + j * 1.15, z: gz, ry: (hash2(j, s) - .5) * .06, s: [1.5, 1.15, 1.7], r: .72, c: col(j + s + 4) })); stub(P, s * (R + .5), top + .1, s, 4.6, s < 0 ? 4 : 2, 1.5); prop('gate', s * R, gz, { r: .9, block: 1.05, h: n * 1.15, hp: 130, parts: P, span, cin: 1 }); } }
  for (const g of props) { g.h0 = g.h; for (const b of g.parts) b.fixed = 1; if (g.span) for (const b of g.span.arch) b.fixed = 1; }
}

// ---- sound. The beds (the mountain, the river) are loops, each pass faded in under the end of the last; everything else is a single take.
// All of it goes out through one gain of its own into the game's sound output, so the Sound switch silences it, and it is cut on the pause
// and game-over screens and on leaving.
function cinBus() { const c = snd.ctx; if (!c || !snd.out) return null; if (!CIN.bus || CIN.busC !== c) { CIN.bus = c.createGain(); CIN.bus.connect(snd.out); CIN.busC = c; } return CIN.bus; }
function cinSnd(k, g = 1, at, o = {}) {
  const c = snd.ctx, bus = cinBus(); CIN.plays[k] = (CIN.plays[k] || 0) + 1; if (!c || !bus || !snd.on || game.mode !== 'play' || c.currentTime - (CIN['l' + k] ?? -9) < (o.gap ?? .15)) return; const T = TAKES[k], n = T ? T[Math.random() * T.length | 0] : k, b = snd.buf[n]; if (!b) return;
  let pan = 0; if (at) { const dx = at.x - camera.position.x, dz = at.z - camera.position.z, d = Math.hypot(dx, dz); g *= 1 / (1 + d * (o.fall ?? .04)); if (g < .02) return; pan = clamp((dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (d + 6), -.7, .7); }
  try { const now = CIN['l' + k] = c.currentTime, s = c.createBufferSource(), a = c.createGain(); s.buffer = b; s.playbackRate.value = o.rate || rand(.93, 1.07); a.gain.value = g; s.connect(a); let q = a; if (pan && c.createStereoPanner) { q = c.createStereoPanner(); q.pan.value = pan; a.connect(q); } q.connect(bus); s.start(now); CIN.voices.push(s); s.onended = () => { const i = CIN.voices.indexOf(s); if (i >= 0) CIN.voices.splice(i, 1); }; } catch (e) { }
}
const CIN_FADE = [0, 1].map(d => Float32Array.from({ length: 33 }, (_, i) => Math.sin((d ? 1 - i / 32 : i / 32) * Math.PI / 2)));
function cinBed(k, vol) {
  const c = snd.ctx, b = snd.buf[k], bus = cinBus(); let h = CIN.beds[k]; if (!c) return; const t = c.currentTime;
  if (!(vol > 0) || !snd.on || !bus || !b) { if (h) { CIN.beds[k] = null; try { h.g.gain.setTargetAtTime(0, t, .1); for (const s of h.src) s.stop(t + .6); } catch (e) { } } return; }
  try { if (!h) { const g = c.createGain(); g.gain.value = 0; g.connect(bus); h = CIN.beds[k] = { g, src: [], next: t }; } h.g.gain.setTargetAtTime(vol, t, .5);
    if (t > h.next - .6) { const X = 2, D = b.duration, st = Math.max(t, h.next), s = c.createBufferSource(), e = c.createGain(); s.buffer = b; e.gain.value = 0; e.gain.setValueCurveAtTime(CIN_FADE[0], st, X); e.gain.setValueCurveAtTime(CIN_FADE[1], st + D - X - .05, X); s.connect(e); e.connect(h.g); s.start(st); s.stop(st + D); h.next = st + D - X - .05; h.src.push(s); if (h.src.length > 3) h.src.shift(); } } catch (e) { }
}
function cinQuiet() { cinBed('cinderrumble', 0); cinBed('cinderlava', 0); const c = snd.ctx; for (const s of CIN.voices.splice(0)) try { s.stop(c.currentTime + .05); } catch (e) { } }

// ---- rafts. kind 0 drifts down the river in a lane beside the island; 1 is a slab split from the island; 2 is lava hardened by water or ice, which stays where it is until it melts again.
function cinRaft(o) { const C = CIN; if (C.rafts.length >= 26) { const i = C.rafts.findIndex(r => r.kind === 0 && Math.abs(r.x) > 50); if (i < 0) return null; C.rafts.splice(i, 1); }
  const r = { kind: 0, x: 0, z: 0, r: 2.6, ry: rand(TAU), spin: rand(-.06, .06), vx: 0, vz: C.V, side: 1, off: 0, hp: 0, heat: 0, sink: 0, life: 1e9, ph: rand(TAU), sd: rand(), y: C.LY + .3, up: 0, tilt: 0, ...o }; r.hp = r.max = o.hp || 34 + r.r * 12; C.rafts.push(r); return r; }
function cinLane(r) { const C = CIN, u = clamp((r.z - C.Z0) / C.S, 0, C.NZ - 1), i = u | 0, j = Math.min(C.NZ - 1, i + 1), f = u - i; return r.side < 0 ? C.lo[i] * (1 - f) + C.lo[j] * f - r.off : C.hi[i] * (1 - f) + C.hi[j] * f + r.off; }
function cinDrifter(z, side, near) { const R = near ? rand(2.4, 3.5) : rand(1.6, 3.2), r = cinRaft({ z, side, r: R, off: near ? R * .9 + rand(.15, .55) : R + rand(6, 24) }); if (r) r.x = cinLane(r); return r; }
// A raft takes a heavy blow: a big one cracks in two, a small one founders. Whoever stands on it goes in with it.
function cinRaftBreak(r, quiet) {
  const C = CIN; if (r.sink) return; cinV.set(r.x, r.y + .1, r.z); if (!quiet) { chunks(cinV, 3, .3, 'stone', CIN_ROCK, null, 4); sparks(cinV, 16, 5, { v: v3(0, 3, 0), grav: 6 }); smoke(cinV, 2, '#2a2422', r.r * .6, 1.2); cinSnd('cindercrack', .7, cinV); }
  if (r.r >= 2.3 && r.kind !== 2 && !quiet) { const a = rand(TAU); for (const s of [-1, 1]) cinRaft({ kind: 1, x: r.x + Math.cos(a) * s * r.r * .45, z: r.z + Math.sin(a) * s * r.r * .45, r: r.r * .6, side: r.side, off: r.off + s * r.r * .4, vx: Math.cos(a) * s * .8, vz: C.V + Math.sin(a) * s * .8, heat: .7, hp: 22 }); const i = C.rafts.indexOf(r); if (i >= 0) C.rafts.splice(i, 1); if (r.kind === 0) later(() => C.on && C.rafts.filter(q => q.kind === 0).length < 12 && cinDrifter(-88, r.side, r.off < r.r + 2), 3000); }
  else { r.sink = .001; C.sunk++; }
}
// Water or ice on the lava: steam, and a lid of dark rock that will bear you for a while.
function cinHarden(x, z, R) {
  const C = CIN; cinV.set(x, C.LY + .3, z); vapour(cinV, 9, R * .9, .6, { v: v3(0, 3.2, 0), sp: 1.6, life: 1.7, spread: R * .6, col: CIN_STEAM }); vapour(cinV, 4, R * 1.5, .4, { v: v3(0, 5, 0), sp: 1, life: 2.4, spread: R * .3, col: CIN_STEAM }); cinSnd('cinderhiss', .8, cinV, { gap: .5 });
  const o = C.rafts.find(r => r.kind === 2 && Math.hypot(r.x - x, r.z - z) < r.r * .7 + R * .5 && !r.sink); if (o) { o.life = Math.max(o.life, rand(20, 30)); o.heat = 0; o.hp = o.max; return o; }
  return cinRaft({ kind: 2, x, z, r: clamp(R, 1.5, 3.4), vx: 0, vz: 0, spin: 0, life: rand(20, 30), hp: 28, up: -.35 });
}
function cinRaftShow() { const C = CIN, m = C.raftM, A = C.ar.array, t = time.value; C.rafts.forEach((r, i) => { const w = (r.sink ? r.sink * .5 : 0) + r.tilt * Math.sin(t * 5 + r.ph); cinM.compose(cinV.set(r.x, r.y, r.z), cinQt.setFromEuler(cinE.set(.025 * Math.sin(t * .9 + r.ph) + w, r.ry, .025 * Math.cos(t * 1.1 + r.ph) + w * .6)), cinS3.set(r.r, r.kind === 2 ? .6 : 1, r.r)); m.setMatrixAt(i, cinM); A[i * 2] = Math.max(r.heat, r.kind === 2 ? smooth(4, 0, r.life) : 0, 1 - r.hp / r.max); A[i * 2 + 1] = r.sd; });
  m.count = C.rafts.length; m.instanceMatrix.needsUpdate = true; C.ar.needsUpdate = true; }

// ---- the island gives way
function cinUp(i0, j0, i1, j1) { const C = CIN, a = C.pos.array, NX = C.NX; i0 = clamp(i0, 0, NX - 1); i1 = clamp(i1, 0, NX - 1); j0 = clamp(j0, 0, C.NZ - 1); j1 = clamp(j1, 0, C.NZ - 1); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) a[(j * NX + i) * 3 + 1] = C.H[j * NX + i]; C.pos.clearUpdateRanges(); C.pos.addUpdateRange(j0 * NX * 3, (j1 - j0 + 1) * NX * 3); C.pos.needsUpdate = true; }
// Rock that stands above the level of the island (the ridge) is blasted down towards it, and comes away as rubble.
function cinDig(x, z, R, d) {
  const C = CIN, q = v => Math.round(v / C.S), i0 = q(x - R - C.X0), i1 = q(x + R - C.X0), j0 = q(z - R - C.Z0), j1 = q(z + R - C.Z0); let n = 0;
  for (let j = Math.max(0, j0); j <= Math.min(C.NZ - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(C.NX - 1, i1); i++) { const k = j * C.NX + i, X = C.X0 + i * C.S, Z = C.Z0 + j * C.S, D = Math.hypot(X - x, Z - z) / R; if (D >= 1) continue; const fl = .42 + .3 * hash2(i * 1.3, j * 1.7), h = C.H[k]; if (h <= fl) continue; C.H[k] = Math.max(fl, h - d * (1 - D * D) * (.7 + .6 * hash2(i, j))); n += h - C.H[k]; }
  if (n > .5) { cinUp(i0, j0, i1, j1); C.dug += n; cinV.set(x, cinRock(x, z) + .4, z); chunks(cinV, Math.min(7, 2 + n * .12 | 0), clamp(.25 + d * .25, .25, .6), 'stone', CIN_ROCK, null, 4 + d * 3); smoke(cinV, 3, '#3a3432', 1 + R * .4, 1.4); if (n > 12) { cinSnd('cindercrack', .8, cinV); shake(.2); } }
  return n;
}
// A slab splits from the edge of the island and floats away. Nothing inside the core can go.
function cinSplit(x, z, d0) {
  const C = CIN, T = time.value; if (T < (C.splitT || 0) || cinRock(x, z) < C.LY) return 0; let best = 9, bx = 0, bz = 0;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, c = Math.cos(a), s = Math.sin(a); for (let d = .5; d < Math.min(best, 5.2); d += .5) if (cinRock(x + c * d, z + s * d) + craterAt(x + c * d, z + s * d) < C.LY) { best = d; bx = c; bz = s; break; } }
  if (best > 5) return 0; const rc = clamp(1.9 + d0 * .014 + rand(0, .6), 2, 3.4), cx = x + bx * Math.max(0, best - rc * .6), cz = z + bz * Math.max(0, best - rc * .6), q = v => Math.round(v / C.S), i0 = q(cx - rc * 1.3 - C.X0), i1 = q(cx + rc * 1.3 - C.X0), j0 = q(cz - rc * 1.3 - C.Z0), j1 = q(cz + rc * 1.3 - C.Z0), cut = [];
  for (let j = Math.max(0, j0); j <= Math.min(C.NZ - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(C.NX - 1, i1); i++) { const k = j * C.NX + i, X = C.X0 + i * C.S, Z = C.Z0 + j * C.S; if (C.H[k] <= C.LY || cinCore(X, Z) < 1.08 || Math.hypot(X - cx, Z - cz) > rc * (.85 + .4 * noise2(X * .9 + 7, Z * .9))) continue; cut.push(k); }
  if (cut.length < 8) return 0; C.splitT = T + 1; C.pend.push({ cut, cx, cz, bx, bz, rc, i0, i1, j0, j1, d0, t: 0, T: .5, n: 0 }); cinSnd('cindercrack', 1, cinV.set(cx, 0, cz)); shake(.18); return 1;
}
// First the crack: it runs across the rock behind the slab in half a second, glowing, while the ground shakes.
function cinCrack(s, dt) {
  const C = CIN, a = Math.atan2(s.bz, s.bx) + Math.PI / 2, k0 = s.t / s.T; s.t += dt; const k1 = Math.min(1, s.t / s.T), n1 = Math.floor(k1 * 14);
  for (; s.n <= n1; s.n++) { const u = (s.n / 14 - .5) * 2.2 * s.rc, jag = (hash2(s.n, s.cx) - .5) * .5, X = s.cx - s.bx * (s.rc * .72 + jag) + Math.cos(a) * u, Z = s.cz - s.bz * (s.rc * .72 + jag) + Math.sin(a) * u, y = cinRock(X, Z); if (y < C.LY) continue;
    cinQ.set(X, y + .1, Z); mark('fire', X, Z, .7); sparks(cinQ, 5, 5, { v: v3(0, 4, 0), grav: 8 }); P(cinQ, cinW.set(0, 1.5, 0), { col: '#ffb04a', b: 5, size: rand(.5, .8), life: .3, end: .3 }); }
  trauma = Math.max(trauma, calm ? .03 : .16); return k1 >= 1;
}
// Then it goes: the slab lurches down and away as a raft, and the lava surges up into the gap behind it.
function cinSplitNow(s) {
  const C = CIN, { cx, cz, bx, bz, rc } = s, cut = s.cut.filter(k => C.H[k] > C.LY); if (cut.length < 5) return; let top = 0; for (const k of cut) top += C.H[k]; top /= cut.length;
  for (const k of cut) C.H[k] = -2.4 - 1.2 * hash2(k, 3.3); cinUp(s.i0 - 1, s.j0 - 1, s.i1 + 1, s.j1 + 1); C.splits++; C.stress.value = Math.min(1, C.stress.value + .09);
  const side = cx < C.CX ? -1 : 1, q = v => Math.round(v / C.S), R = Math.sqrt(cut.length * C.S * C.S / Math.PI) * 1.05, r = cinRaft({ kind: 1, x: cx, z: cz, r: clamp(R, 1.3, 3.4), side, vx: bx * 1.6, vz: bz * 1.6, heat: .8, up: clamp(top - C.LY - .3, 0, 3), spin: rand(-.16, .16), tilt: .3 }); if (r) r.off = Math.abs(cx - (side < 0 ? C.lo : C.hi)[clamp(q(cz - C.Z0), 0, C.NZ - 1)]) + r.r * .5 + 1.2;
  const a = Math.atan2(bz, bx) + Math.PI / 2; for (let i = 0; i < 11; i++) { const u = (i / 10 - .5) * 2 * rc; cinQ.set(cx - bx * rc * .7 + Math.cos(a) * u, C.LY + .3, cz - bz * rc * .7 + Math.sin(a) * u); sparks(cinQ, 6, 6, { v: v3(0, 6, 0), grav: 9 });
    for (let n = 0; n < 4; n++) P(cinQ, cinW.set(rand(-1.2, 1.2) - bx, rand(5, 10.5), rand(-1.2, 1.2) - bz), { col: pick(['#ff7a1a', '#ffb04a', '#ff5210']), b: 4.5, size: rand(.22, .5), life: rand(.8, 1.4), grav: 14, end: .5 }); if (i % 3 === 0) smoke(cinQ, 1, '#2a2422', 1.8, 1.4); }
  cinV.set(cx, C.LY + .4, cz); puff('fire', cinV, 14, 5, { spread: rc * .6 }); flash(cinV, '#ff6a20', 90, .7); chunks(cinV.setY(top + .2), 5, .38, 'stone', CIN_ROCK, { x: C.CX, z: C.CZ }, 6); cinSnd('cinderslab', .85, cinV, { gap: .4 }); shake(.5); boom(.3);
  for (const g of props) if (g.cin && !g.dead && cinRock(g.x, g.z) < C.LY && g.y > C.LY) hitProp(g, 1e4, cinQ.set(C.CX, 1, C.CZ), 'earth'); /* an arch whose footing has gone comes down */
}
// Every spell that lands comes here (strike, js/breakables.js). p may be up in the air: only what is low enough touches the ground.
function cinBlast(p, r, sch, dmg) {
  const C = CIN, x = p.x, z = p.z, gy = cinH(x, z), py = p.y ?? gy; if (!(r > 0) || py - gy > Math.max(1.6, r) || Math.abs(x) > 50 || Math.abs(z) > 70) return; const d0 = (dmg || 0) * (TOUGH[sch] || 1);
  if (sch === 'water' || sch === 'ice') { let lx = 0, lz = 0, n = 0; for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i ? Math.sqrt(i / 8) * r * .8 : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (cinLava(X, Z)) { lx += X; lz += Z; n++; } }
    if (n) cinHarden(lx / n, lz / n, clamp(r * (.55 + .05 * n), 1.5, 3.4)); else if (craterAt(x, z) > .3) { cinV.set(x, gy + .2, z); vapour(cinV, 4, r * .6, .5, { v: v3(0, 2.4, 0), life: 1.4, col: CIN_STEAM }); cinSnd('cinderhiss', .5, cinV, { gap: .5 }); } return; }
  if (d0 < 4) return;
  for (const q of [...C.rafts]) { const D = Math.hypot(q.x - x, q.z - z), R = r + q.r * .8; if (D > R || q.sink) continue; q.hp -= d0 * (1 - .5 * D / R); q.heat = Math.max(q.heat, .35); if (q.hp <= 0) cinRaftBreak(q); }
  const h = cinRock(x, z); if (h < C.LY - .3) { if (d0 > 8 && time.value > (C.plopT || 0)) { C.plopT = time.value + .12; cinV.set(x, C.LY + .1, z); sparks(cinV, 10, 5, { v: v3(0, 4, 0), grav: 8 }); for (let i = 0; i < 5; i++) P(cinV, cinQ.set(rand(-2, 2), rand(3, 7), rand(-2, 2)), { col: '#ff7a1a', b: 4, size: rand(.12, .3), life: rand(.6, 1.1), grav: 12, end: .6 }); } return; }
  if (d0 >= 8 && h > 1 + .0) cinDig(x, z, clamp(r * .9, 1.4, 4.5), clamp(d0 * .022, .2, 1.5));
  if (d0 >= 8 && cinCore(x, z) > 1.05) { const k = (Math.round(x / 3) + 40) * 64 + Math.round(z / 3) + 30, E = C.edge ||= new Map(), s = (E.get(k) || 0) + d0; E.set(k, s); if ((d0 >= 24 && r >= 1.5 || s >= 70) && cinSplit(x, z, d0)) E.set(k, 0); }
}
// A crater has just been dug (crater, js/breakables.js): where it goes below the river, the lava wells up into it.
function cinCrater(x, z, r) { const C = CIN; if (cinRock(x, z) < C.LY + .1 && cinRock(x, z) > -3) { cinV.set(x, C.LY + .15, z); sparks(cinV, 8, 3, { v: v3(0, 3, 0), grav: 6 }); puff('fire', cinV, 5, 2, { spread: r * .3 }); } C.stress.value = Math.min(1, C.stress.value + .015); }

// ---- lava bombs
function cinBomb(isle) {
  const C = CIN; if (C.bombs.length >= 10) return; const V = CIN_VENT[Math.random() * 7 | 0], p0 = v3(V[0] + rand(-6, 6), V[2] + V[4] * .35, V[1]); let x, z;
  if (isle) { let n = 0; do { x = player.pos.x + rand(-9, 9); z = player.pos.z + rand(-12, 9); } while (++n < 30 && (cinRock(x, z) < C.LY + .2 || Math.hypot(x - player.pos.x, z - player.pos.z) < 2.2 || props.some(g => Math.hypot(g.x - x, g.z - z) < 2))); if (n >= 30) isle = 0; }
  if (!isle) { let n = 0; do { x = rand(-42, 42); z = Math.random() < .55 ? rand(-60, 6) : rand(6, 120); } while (++n < 20 && !cinLava(x, z)); } /* many of them go right over the island and come down in the river beyond */
  const far = Math.hypot(x - p0.x, z - p0.z), T = isle ? rand(3, 3.6) : 2.6 + far * .017 + rand(0, .8), b = { p0, p1: v3(x, isle ? cinRock(x, z) : C.LY, z), t: 0, T, h: isle ? rand(30, 48) : rand(38, 60) + far * .22, isle, s: isle ? rand(.6, .8) : rand(1.3, 2.6), p: p0.clone() }; C.bombs.push(b);
  if (isle) { rune({ x, z }, 2.4, 'fire', T + .2); cinSnd('cinderwhistle', .85, b.p1, { rate: 2.5 / T, gap: .3 }); } else if (Math.hypot(x - player.pos.x, z - player.pos.z) < 30) cinSnd('cinderwhistle', .4, b.p1, { rate: 2.5 / T, gap: 1.5 });
}
function cinBombLand(b) {
  const C = CIN, p = b.p1; cinV.set(p.x, p.y + .2, p.z); flash(cinV, '#ff6a20', 70, .5);
  if (b.isle) { crater(p.x, p.z, 1.7, .3); mark('fire', p.x, p.z, 2); chunks(cinV, 4, .3, 'stone', CIN_ROCK, null, 6); puff('fire', cinV, 16, 5, { spread: .5 }); sparks(cinV, 22, 8, { v: v3(0, 5, 0), grav: 9 }); smoke(cinV, 4, '#2a2422', 1.6, 1.6); cinSnd('cinderbomb', 1, cinV); boom(.3); shake(.3);
    if (Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 2.5 && player.up < 1.5 && !player.fx.dome) hurtPlayer(7, null, 'fire'); for (const e of near(p, 2.5)) hurt(e, Math.max(1, Math.min(8, e.max * .03)), 'fire', { dot: 1 }); }
  else { const dP = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); sparks(cinV, 30, 10, { v: v3(0, 8, 0), grav: 9 }); /* a fountain of lava where it goes in */
    for (let i = 0; i < 26; i++) { const up = i < 12; P(cinV, cinQ.set(rand(-1, 1) * (up ? 1.4 : 5), up ? rand(11, 19) * Math.sqrt(b.s) : rand(4, 10), rand(-1, 1) * (up ? 1.4 : 5)), { col: pick(['#ff7a1a', '#ffb04a', '#ff5210']), b: 4.5, size: rand(.3, .6) * Math.sqrt(b.s), life: rand(1.2, 2.1), grav: 13, end: .5 }); }
    P(cinV, cinQ.set(0, 2, 0), { col: '#ff9a3a', b: 4.5, size: 2 * b.s, life: .45, end: 2.2 }); smoke(cinV, 4, '#2a2422', 1.8 * b.s, 2.2); cinSnd('cinderbomb', .75, cinV); if (dP < 26) shake(.22 * (1 - dP / 26));
    for (const q of [...C.rafts]) if (Math.hypot(q.x - p.x, q.z - p.z) < q.r + .6) { q.hp -= 40; q.heat = 1; if (q.hp <= 0) cinRaftBreak(q); } }
}

// ---- burnt by the lava: a little harm, and thrown back to the nearest sound rock. Never twice in a breath.
function cinBurn(e, me) {
  const C = CIN, x = me ? player.pos.x : e.x, z = me ? player.pos.z : e.z, [tx, tz] = cinShore(x, z), hop = { x0: x, z0: z, x1: tx, z1: tz, t: 0, T: clamp(Math.hypot(tx - x, tz - z) / 13, .34, .62), burn: 1 };
  cinV.set(x, C.LY + .3, z); puff('fire', cinV, 12, 3.5, { spread: .4 }); sparks(cinV, 14, 5, { v: v3(0, 4, 0), grav: 7 }); smoke(cinV, 2, '#3a3432', 1, 1.2); cinSnd('cinderhiss', .45, cinV, { rate: 1.5, gap: .3 }); C.burns = (C.burns || 0) + 1;
  if (me) { C.safe = time.value + 1.8; C.hop = hop; C.lavaT = 0; hurtPlayer(C.BURN, null, 'fire'); game.wash?.('#5a1a04'); }
  else { e.cinSafe = time.value + 1.8; e.cinHop = hop; e.cinT = 0; e.kx = e.kz = 0; hurt(e, Math.max(1, Math.min(e.max * .05, 40)), 'fire', { dot: 1 }); if (!e.dead && e.m?.mat?.u?.uFlash) e.m.mat.u.uFlash.value = .6; }
}
// Kept in: nobody walks through what is left of the bridge, and nobody goes further than the river is wide. A rival will not walk into the
// lava of his own accord (he can be knocked in), and anything else set down here is set down on rock.
function cinKeep(e, r) {
  if (r) for (const s of solids) { const dx = e.x - s.x, dz = e.z - s.z, L = Math.hypot(dx, dz) || .01; if (L < s.r + r) { e.x = s.x + dx / L * (s.r + r); e.z = s.z + dz / L * (s.r + r); } }
  e.x = clamp(e.x, -40, 40); e.z = clamp(e.z, -46, 50); if (e === player.pos) return;
  if (!e.K) { if (!cinSolid(e.x, e.z)) [e.x, e.z] = cinShore(e.x, e.z); return; }
  if (e.cinHop || e.K.fly || e.y > .05 || e.dead) return; if (cinSolid(e.x, e.z)) { e.cinx = e.x; e.cinz = e.z; return; }
  if (e.cinx === undefined) { [e.x, e.z] = cinShore(e.x, e.z); e.cinx = e.x; e.cinz = e.z; return; }
  if (Math.hypot(e.kx, e.kz) > 3 || !cinSolid(e.cinx, e.cinz)) return; /* knocked off his feet, or what he stood on has gone: in he goes */
  if (cinSolid(e.x, e.cinz)) e.z = e.cinz; else if (cinSolid(e.cinx, e.z)) e.x = e.cinx; else { e.x = e.cinx; e.z = e.cinz; }
}
// Mending: the island whole again, the bridge standing, the river carrying its first rafts. Done at the start of every duel and on leaving.
function cinMend() {
  const C = CIN; held = null; MARK.data.fill(0); markN = 0; markTex.needsUpdate = true; embers.length = fires.length = 0;
  for (let i = bodies.length - 1; i >= 0; i--) { const b = bodies[i]; unsolid(b); if (b.chip) { b.gone = 1; show3(b); bodies.splice(i, 1); } } for (const k of [...CH.stone, ...CH.wood]) { k.n = 0; k.use.length = 0; }
  if (C.H) { C.H.set(C.H0); cinUp(0, 0, C.NX - 1, C.NZ - 1); } C.edge = null; C.pend.length = 0; C.splits = C.dug = C.sunk = 0; C.stress.value = 0; C.splitT = 0; C.hop = null; C.lavaT = 0; C.safe = 0; C.ride = null; C.bombs.length = 0; if (C.bombM) C.bombM.count = 0; C.bombT = rand(2, 4); C.isleT = rand(16, 26); C.burstT = rand(4, 8); C.ub.value.fill(.4); C.em = 0; C.burns = 0;
  C.rafts.length = 0; if (C.lo) { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) cinDrifter(-80 + i * 27 + rand(-5, 5) + (s > 0 ? 11 : 0), s, i % 2 === 0); cinRaftShow(); }
  if (!C.own) return;
  for (const g of C.own.props) { Object.assign(g, { dead: 0, hp: g.max, h: g.h0 }); if (g.span) g.span.up = 1; for (const b of [...g.parts, ...(g.span ? g.span.arch : [])]) { b.gone = 0; b.awake = 0; b.thrown = 0; b.hit = null; b.still = 0; b.cinS = 0; b.fixed = 1; b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.p.copy(b.home.p); b.q.copy(b.home.q); if (!bodies.includes(b)) bodies.push(b); show3(b); } if (g.solid && !solids.includes(g.solid)) solids.push(g.solid); }
}
function enterCinder() {
  const C = CIN; if (HALL.on) return; if (!C.g) cinBuild();
  C.set = {}; for (const [k, l] of [['props', props], ['bodies', bodies], ['solids', solids]]) { C.set[k] = [...l]; l.length = 0; } fires.length = embers.length = 0; MARK.data.fill(0); markTex.needsUpdate = true;
  C.hid = [...arenaMeshes, lake, grassLand, sky].filter(m => m && m.visible); for (const m of C.hid) m.visible = false; C.g.visible = true;
  C.was = { fog: [scene.fog.near, scene.fog.far], hour: HOURS[8], dip: HALL.dip, gate: HALL.GATE }; scene.fog.near = 60; scene.fog.far = 460; HOURS[8] = C.hour; HALL.dip = cinH; HALL.GATE = -1; HALL.on = 1; C.on = 1; C.t = 0;
  if (!C.own) { cinProps(); C.own = { props: [...props], bodies: [...bodies] }; } else { props.push(...C.own.props); bodies.push(...C.own.bodies); }
  cinMend(); hourTo = HALLH; setHour(HALLH, 1); bakeEnv();
}
function leaveCinder() {
  const C = CIN; if (!C.on) return; cinMend(); C.on = 0; HALL.on = 0; cinQuiet(); for (const m of C.hid) m.visible = true; C.g.visible = false; [scene.fog.near, scene.fog.far] = C.was.fog; HOURS[8] = C.was.hour; HALL.dip = C.was.dip; HALL.GATE = C.was.gate;
  for (const k of ['props', 'bodies', 'solids']) { const l = k === 'props' ? props : k === 'bodies' ? bodies : solids; l.length = 0; for (const x of C.set[k]) l.push(x); } if (hourTo === HALLH) hourTo = 0; setHour(hourTo, 1); bakeEnv();
}
// which levels are fought here: every bout of a set that has fire in it and no water, the championships apart
const cinLevel = n => !lvChamp(n) && lvTheme(n).includes('fire') && !lvTheme(n).includes('water');

// ---- every frame
function stepCinder(raw) {
  const C = CIN, T = time.value, frozen = game.mode === 'pause' || game.mode === 'boon', playing = game.mode === 'play', dt = frozen ? 0 : raw * (game.mode === 'over' ? .3 : game.slow), P0 = player.pos, L = C.LY;
  C.sky.position.set(camera.position.x, 0, camera.position.z); cinBed('cinderrumble', playing ? .25 : 0); cinBed('cinderlava', playing ? .2 : 0); if ((!playing || !snd.on) && C.voices.length) cinQuiet(); if (!dt) return; C.t += dt;
  // the mountain: each vent surges and sinks back; now and then one of them lets go
  { const B = C.ub.value; let s = 0; for (let i = 0; i < 8; i++) { B[i] = Math.max(.25 + .2 * Math.sin(T * (.4 + i * .13) + i * 2.1), B[i] - dt * .35); s += B[i]; } C.glow.value = lerp(C.glow.value, .75 + s * .07, 1 - Math.exp(-dt * 4));
    if ((C.burstT -= dt) < 0) { C.burstT = rand(6, 12); const i = Math.random() < .45 ? 0 : Math.random() * 8 | 0; B[i] = 1.25; cinSnd('cindererupt', i === 0 || i === 7 ? .75 : .5, null, { gap: 2 }); if (i < 7) for (let k = 0; k < 3; k++) later(() => C.on && cinBomb(0), 200 + k * 350); if (i === 0) shake(.12); } }
  if ((C.bombT -= dt) < 0) { C.bombT = rand(1, 2.4); cinBomb(0); } if (playing && (C.isleT -= dt) < 0) { C.isleT = rand(17, 30); cinBomb(1); }
  for (let i = C.bombs.length - 1; i >= 0; i--) { const b = C.bombs[i]; b.t += dt; const k = Math.min(1, b.t / b.T); b.p.lerpVectors(b.p0, b.p1, k); b.p.y += 4 * b.h * k * (1 - k); if (k >= 1) { C.bombs.splice(i, 1); cinBombLand(b); continue; }
    b.em = (b.em || 0) + dt * 30; while (b.em > 1) { b.em--; P(b.p, cinQ.set(rand(-.6, .6), rand(-.2, .9), rand(-.6, .6)), { type: 2, mode: 1, b: .55, col: '#3a2c2e', size: rand(1.6, 2.6) * b.s, end: 2.6, life: rand(2.6, 4.2), drag: .5, grav: -.35 }); P(b.p, cinQ.set(rand(-.4, .4), rand(-.4, .4), rand(-.4, .4)), { type: 2, mode: 1, b: 2.2, col: '#c2501a', size: rand(1.2, 1.8) * b.s, end: 1.8, life: rand(.5, .9), drag: .5 }); }
    P(b.p, cinQ.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)), { col: '#ff8a2a', b: 4.5, size: rand(1.5, 2.2) * b.s, life: rand(.25, .5), end: .3 }); if (Math.random() < dt * 25) P(b.p, cinQ.set(rand(-3, 3), rand(-4, 1), rand(-3, 3)), { type: 7, col: '#ffb04a', b: 4.5, size: rand(.08, .16), life: rand(.6, 1.2), grav: 6, end: .4 }); }
  { const m = C.bombM; C.bombs.forEach((b, i) => { cinM.compose(b.p, cinQt.setFromEuler(cinE.set(b.t * 3, b.t * 2, 0)), cinS3.setScalar(b.s)); m.setMatrixAt(i, cinM); }); m.count = C.bombs.length; m.instanceMatrix.needsUpdate = true; }
  // the rafts, and whoever is riding one
  const rideP = P0 && player.up < .08 && !C.hop ? cinRaftAt(P0.x, P0.z) : null, riders = foes.filter(e => !e.dead && !e.K.fly && e.y < .08).map(e => [e, cinRaftAt(e.x, e.z)]); C.ride = rideP;
  for (let i = C.rafts.length - 1; i >= 0; i--) { const r = C.rafts[i], x0 = r.x, z0 = r.z;
    if (r.kind !== 2) { r.vz += (C.V - r.vz) * Math.min(1, dt * .6); r.z += r.vz * dt; if (r.kind === 1 && r.off < r.r + 3 && Math.abs(r.z - C.CZ) < 36) r.off += dt * .5; const xl = cinLane(r); r.vx += ((xl - r.x) * .9 - r.vx) * Math.min(1, dt * 1.2); r.x += r.vx * dt; r.ry += r.spin * dt;
      for (const [px, pz] of CIN_PIER) { const dx = r.x - px, dz = r.z - pz, D = Math.hypot(dx, dz), R = r.r + 1.6; if (D < R) r.x += (dx >= 0 ? 1 : -1) * (R - D) * Math.min(1, dt * 4); }
      for (const o of C.rafts) if (o !== r && o.kind !== 2 && o.z > r.z) { const D = Math.hypot(o.x - r.x, o.z - r.z), R = (o.r + r.r) * .92; if (D < R) r.z -= (R - D) * Math.min(1, dt * 3); }
      if (r.z > 92) { if (r.kind === 0) { const near = r.off < r.r + 2; Object.assign(r, { z: -88, r: near ? rand(2.4, 3.5) : rand(1.6, 3.2), heat: 0, sink: 0 }); r.off = near ? r.r * .9 + rand(.15, .55) : r.r + rand(6, 24); r.hp = r.max = 34 + r.r * 12; r.x = cinLane(r); } else { C.rafts.splice(i, 1); continue; } }
      if (r.z > 39 && !r.sink && (rideP === r || riders.some(q => q[1] === r))) cinRaftBreak(r, 1); /* carried too far: it founders under you */ }
    else if ((r.life -= dt) < 0 && !r.sink) { r.sink = .001; cinV.set(r.x, L + .2, r.z); sparks(cinV, 8, 3, { v: v3(0, 3, 0), grav: 6 }); }
    r.heat = Math.max(0, r.heat - dt * .12); r.tilt *= Math.exp(-dt * 1.6); r.up += (0 - r.up) * Math.min(1, dt * 2.5); if (r.sink) { r.sink += dt * .8; if (r.sink > 1.6) { C.rafts.splice(i, 1); continue; } }
    r.y = L + .3 + r.up + .04 * Math.sin(T * 1.3 + r.ph) - (r.sink ? r.sink * r.sink * .8 : 0);
    const dx = r.x - x0, dz = r.z - z0; if (rideP === r) { P0.x += dx; P0.z += dz; } for (const q of riders) if (q[1] === r) { q[0].x += dx; q[0].z += dz; if (q[0].cinx !== undefined) { q[0].cinx += dx; q[0].cinz += dz; } } }
  for (let i = C.pend.length - 1; i >= 0; i--) if (cinCrack(C.pend[i], dt)) cinSplitNow(C.pend.splice(i, 1)[0]);
  cinRaftShow();
  // the lava rule, for you and for them
  if (playing) { if (C.hop) { const h = C.hop, k = Math.min(1, (h.t += dt) / h.T); P0.x = lerp(h.x0, h.x1, k); P0.z = lerp(h.z0, h.z1, k); player.up = Math.max(.001, 1.5 * 4 * k * (1 - k)); player.vy = 0; player.vx = player.vz = 0; if (Math.random() < dt * 40) puff('fire', cinV.set(P0.x, P0.y - 1.2, P0.z), 1, 1, { size: .3 }); if (k >= 1) { C.hop = null; player.up = .001; player.vy = -1; } }
    else if (player.up < .08 && cinLava(P0.x, P0.z)) { if ((C.lavaT = (C.lavaT || 0) + dt) > .3 && T > C.safe) cinBurn(null, 1); } else C.lavaT = 0; }
  for (const e of foes) { if (e.dead) continue; if (e.cinHop) { const h = e.cinHop, k = Math.min(1, (h.t += dt) / h.T); if (h.raft) { h.x1 = h.raft.x; h.z1 = h.raft.z; } e.x = lerp(h.x0, h.x1, k); e.z = lerp(h.z0, h.z1, k); e.y = Math.max(.06, (h.burn ? 1.5 : .7) * 4 * k * (1 - k)); e.vy = 0; e.kx = e.kz = 0; if (h.burn && Math.random() < dt * 40) puff('fire', cinV.set(e.x, cinH(e.x, e.z) + e.y + .3, e.z), 1, 1, { size: .3 }); if (k >= 1) { e.cinHop = null; e.y = 0; e.cinx = e.x; e.cinz = e.z; } continue; }
    if (e.K.fly || e.y > .08) { e.cinT = 0; continue; } if (cinLava(e.x, e.z)) { if ((e.cinT = (e.cinT || 0) + dt) > .3 && T > (e.cinSafe || 0)) cinBurn(e, 0); continue; } e.cinT = 0;
    // a rival now and then steps onto a raft that is passing, and steps off again before it carries him away
    if (!e.K.duel || e.wind > 0 || helpless(e.st)) continue; const on = cinRaftAt(e.x, e.z), rock = cinRock(e.x, e.z) > L + .02;
    if (on && !rock && on.kind !== 2) { e.cinR = (e.cinR || 0) + dt; if (e.cinR > e.cinStay || on.z > 24 || on.sink) { const [sx, sz] = cinShore(e.x, e.z); if (Math.hypot(sx - e.x, sz - e.z) < 5.5) { e.cinHop = { x0: e.x, z0: e.z, x1: sx, z1: sz, t: 0, T: .4 }; e.cinR = 0; e.cinNext = T + rand(5, 12); } } }
    else { e.cinR = 0; if (T > (e.cinNext ?? (e.cinNext = T + rand(4, 9))) && rock) { e.cinNext = T + rand(1.5, 3); const r = C.rafts.find(q => q.kind === 0 && !q.sink && q.r > 2.3 && q.z > -22 && q.z < 10 && Math.hypot(q.x - e.x, q.z - e.z) < q.r + 2.6); if (r && Math.random() < .5) { e.cinHop = { x0: e.x, z0: e.z, x1: r.x, z1: r.z, raft: r, t: 0, T: .45 }; e.cinStay = rand(2, 4.5); } } } }
  // loose stone that comes down in the river wallows, is carried off, and goes under
  for (let i = bodies.length - 1; i >= 0; i--) { const b = bodies[i]; if (b.fixed || b.gone || b === held) continue;
    if (b.cinS) { b.cinS += dt; b.p.z += C.V * .8 * dt; b.p.y -= dt * (.1 + .25 * b.cinS) * Math.min(1, .4 / b.r + .3); b.q.premultiply(cinQt.setFromEuler(cinE.set(dt * .15, 0, dt * .1))); if (Math.random() < dt * 3) sparks(cinV.set(b.p.x, L + .1, b.p.z), 2, 2, { v: v3(0, 2, 0), grav: 5 }); if (b.cinS > 7 || b.p.y < L - b.r * 1.1) { b.gone = 1; b.cinS = 0; show3(b); if (b.chip) { bodies.splice(i, 1); const u = b.k.use.indexOf(b); if (u >= 0) b.k.use.splice(u, 1); } continue; } show3(b); }
    else if (b.p.y < L + b.r * .72 + .2 && cinRock(b.p.x, b.p.z) < L - .1 && b.v.y <= .5) { b.cinS = .001; b.awake = 0; unsolid(b); b.v.set(0, 0, 0); if (b.r > .3) { cinV.set(b.p.x, L + .1, b.p.z); sparks(cinV, 6, 4, { v: v3(0, 3, 0), grav: 7 }); if (b.r > .6) cinSnd('cinderbomb', .4, cinV, { rate: 1.3, gap: .25 }); } } }
  // embers and ash across everything, and the river spitting
  C.em += dt * 80; while (C.em > 1) { C.em--; const u = Math.random();
    if (u < .42) { const a = rand(TAU), r = 2 + Math.sqrt(Math.random()) * 24; cinV.set(P0.x + Math.cos(a) * r, 0, P0.z + Math.sin(a) * r); cinV.y = Math.max(cinH(cinV.x, cinV.z), L) + rand(.2, 9); P(cinV, cinQ.set(rand(-1.4, 1.4), rand(-.3, 1.8), rand(1.2, 4.5)), { type: 7, col: pick(['#ff7a1a', '#ffb04a', '#ff5210']), b: 4.5, size: rand(.05, .12), end: .4, life: rand(2, 4.5), drag: .15, grav: -.25, turb: 1.3 }); }
    else if (u < .86) { cinV.set(rand(-44, 44), L + rand(1, 34), P0.z - rand(22, 86)); P(cinV, cinQ.set(rand(-2, 2), rand(-2.5, 2.5), rand(3, 9)), { type: 7, col: pick(['#ff7a1a', '#ffb04a', '#ff5210']), b: 4.5, size: rand(.14, .34), end: .4, life: rand(3, 6), drag: .1, grav: rand(-.3, .5), turb: 2 }); } /* far up the river: the same sparks, seen small */
    else { const a = rand(TAU), r = 2 + Math.sqrt(Math.random()) * 20; cinV.set(P0.x + Math.cos(a) * r, rand(1, 9), P0.z + Math.sin(a) * r); P(cinV, cinQ.set(rand(-.5, .5), rand(-.9, -.3), rand(.4, 1.6)), { type: 0, mode: 1, b: .9, col: '#6a5248', size: rand(.05, .1), end: 1, life: rand(3, 5), turb: .8 }); } }
  if (Math.random() < dt * 4) { const a = rand(TAU), r = rand(8, 34); cinV.set(P0.x + Math.cos(a) * r, L + .1, P0.z + Math.sin(a) * r); if (cinLava(cinV.x, cinV.z)) { sparks(cinV, 7, 4, { v: v3(0, 4, 1), grav: 7 }); P(cinV, cinQ.set(0, .5, 0), { col: '#ff9a3a', b: 4, size: rand(.5, .9), life: .35, end: 1.6 }); } }
}

// ---- the hall's switches, handed on. Each of these is the hall's own function (or the game's), turned aside while this place is on.
{ const fa = hallFloorAt, hk = hallKeep, hc = hallCrater, hf = hallFloorHit, hm = hallMend, sh = stepHall, lh = leaveHall, hg = hallGods, cr = crater;
  hallFloorAt = (x, z) => CIN.on ? cinFloorB(x, z) : fa(x, z); hallKeep = (e, r) => CIN.on ? cinKeep(e, r) : hk(e, r); hallCrater = (x, z, r) => CIN.on ? cinCrater(x, z, r) : hc(x, z, r); hallFloorHit = (p, r, sch, dmg) => CIN.on ? cinBlast(p, r, sch, dmg) : hf(p, r, sch, dmg);
  hallMend = () => CIN.on ? cinMend() : hm(); stepHall = raw => CIN.on ? stepCinder(raw) : sh(raw); leaveHall = () => CIN.on ? leaveCinder() : lh(); hallGods = () => { if (!CIN.on) hg(); };
  /* a crater here goes as deep anywhere on the island as it does on open ground: the hall's own rule stops at its ring wall */
  crater = function (x, z, r, depth) { if (!CIN.on) return cr(x, z, r, depth); stamp(x, z, r, (d, i, a) => { d[i + 3] = Math.min(165, d[i + 3] + a * a * depth / MARK.D * 255); }); cinCrater(x, z, r); };
  try { const ho = hallOut; hallOut = p => CIN.on ? p.y < cinFloorB(p.x, p.z) + .05 || Math.abs(p.x) > 90 || p.z < -150 || p.z > 150 || p.y > 120 : ho(p); } catch (e) { } }

/* TEST SHORTCUTS, only where the page sets window.LOCAL_TEST (the private test copy does; the website and the app never do): buttons in Settings that drop you straight into an arena at your current level. */
{ const row = document.querySelector('#set .row'); if (row && typeof playLevel === 'undefined') addEventListener('load', () => 0);
  const cinVisit = (label, flag) => { const b = document.createElement('button'); b.className = 'alt'; b.textContent = label; b.onclick = () => { window[flag] = 1; try { playLevel(lvNow()); } finally { window[flag] = 0; } }; row.append(b); };
  if (row && window.LOCAL_TEST) { cinVisit('Test: Cinder River', 'FORCE_CINDER'); cinVisit('Test: Grand Hall', 'FORCE_HALL'); cinVisit('Test: Tidewater', 'FORCE_AQUA');
    const b = document.createElement('button'); b.className = 'alt'; b.textContent = 'Test: skip 10 levels'; b.onclick = () => { store.set('rank', Math.floor((lvNow() - 1) / 10) * 10 + 11); show('menu'); }; row.append(b); } }
