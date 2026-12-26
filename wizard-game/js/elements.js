// Fire, water and ice. Fire and smoke are 3D fluid simulations baked into flipbooks. Water and ice bend the
// real picture behind them: the solid world is drawn first, copied to `sceneT` (depth in alpha), then these go on top.
const bookTex = n => { const t = new THREE.Texture(ASSET.img[n]); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; t.needsUpdate = true; return t; };
const elemU = { ...skyU, tG: { value: sceneT.texture }, uRes: sceneRes, uKeyC: { value: now.key }, uKeyI: keyI };
const GLSL_ELEM = GLSL_SKY + `
uniform sampler2D tG;uniform vec2 uRes;uniform vec3 uKeyC;uniform float uKeyI;
vec3 envC(vec3 d){vec3 c=photo(uSkyA,d,uSkyK.xy,2.);if(uSkyM>.001)c=mix(c,photo(uSkyB,d,uSkyK.zw,2.),uSkyM);c*=uSkyT*uSkyX;return mix(c,uRidge*.35+uHor*.12,smoothstep(.06,-.12,d.y));}
vec3 lightC(){return uKeyC*uKeyI*.055+uMid*.55;}
vec4 behind(vec2 o,float lod){vec2 s=gl_FragCoord.xy/uRes;vec4 g=textureLod(tG,clamp(s+o,.003,.997),lod);if(g.a<1./gl_FragCoord.w)g=textureLod(tG,s,lod);return g;}
float cells(vec2 p,out float id){vec2 n=floor(p),f=p-n;float a=8.,b=8.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(i,j),c=n+g;float d=length(g+vec2(h21(c),h21(c+31.7))-f);if(d<a){b=a;a=d;id=h21(c+5.);}else b=min(b,d);}return b-a;}
`;
const WM = { blob: 0, column: 1, jet: 2, wave: 3, pool: 4, whirl: 5, bubble: 6, pulse: 7, twist: 8 };
function waterMat(shape) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...elemU, m: { value: WM[shape] }, k: { value: 0 }, a: { value: 1 }, ph: { value: rand(50) } }, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: `varying vec2 vU;varying vec3 vN,vW,vO;uniform float uTime,ph;uniform int m;
      void main(){vU=uv;vec3 p=position,n=normal;float t=uTime+ph;
        if(m==0){float w=sin(p.x*4.+t*11.)*.5+sin(p.y*5.-t*13.)*.5+sin(p.z*3.+t*9.)*.6;p*=1.+.13*w;float tail=smoothstep(.3,-1.,p.z);p.xy*=1.-.72*tail;p.z*=1.+.9*tail;}
        if(m==1){float s=1.+.10*sin(p.y*17.-t*15.+p.x*3.)+.07*sin(p.y*31.-t*23.+p.z*5.);p.xz*=s*(.62+.5*pow(p.y,3.)+.35*pow(1.-p.y,6.));}
        if(m==2){float s=1.+.22*sin(p.z*46.-t*38.)+.14*sin(p.z*83.-t*51.+p.x*3.);p.xy*=s*(.10+1.25*smoothstep(0.,.45,p.z));}
        if(m==3){p+=n*(.10*sin(p.x*2.3+t*3.)+.07*sin(p.x*4.9-t*5.+p.y*4.));}
        if(m==6){p*=1.+.025*sin(p.y*4.+t*3.)+.02*sin(p.x*5.-t*2.3);}
        if(m==8){p.xz*=1.+.09*sin(p.y*13.-t*7.+atan(p.z,p.x)*3.);}
        vO=p;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec2 vU;varying vec3 vN,vW,vO;uniform float k,a,ph;uniform int m;` + GLSL_ELEM + `
      float surf(vec2 q){return vn(q)*.6+vn(q*2.3+9.)*.3+vn(q*4.9+4.)*.13;}
      vec2 rings(vec2 p,float t){vec2 g=vec2(0.);for(int i=0;i<3;i++){vec2 q=p*(.9+.35*float(i))+float(i)*7.3,c=floor(q);float r=h21(c+float(i)),s=fract(t*.8+r);vec2 o=fract(q)-.5-(vec2(r,h21(c+3.))-.5)*.4;float d=length(o);g+=normalize(o+1e-4)*sin((d-s*.42)*42.)*smoothstep(.09,0.,abs(d-s*.42))*(1.-s)*smoothstep(.5,.4,d);}return g;}
      void main(){
        vec3 V=normalize(cameraPosition-vW),N=normalize(vN);float t=uTime+ph,A=a,foam=0.,thick=.5,D=1./gl_FragCoord.w;vec2 q=vU-.5;float r=length(q)*2.,an=atan(q.y,q.x);if(dot(N,V)<0.)N=-N;
        if(m==4||m==5||m==7){vec2 g=vec2(0.);
          if(m==4){g=rings(vW.xz,t)*.55+.10*vec2(vn(vW.xz*3.+t*.7)-.5,vn(vW.xz*3.-t*.6+9.)-.5);float e=r+.22*fbm(vW.xz*1.6+ph);A*=smoothstep(1.,.94,e);thick=.25*smoothstep(1.02,.55,e);g+=normalize(q+1e-4)*smoothstep(.8,1.,e)*.35;}
          else if(m==5){float l=log(r+.06),w=an*3.+l*7.+t*5.,b=fbm(vec2(an*1.27+l*2.2+t*1.7,l*3.+t*.9));g=normalize(q+1e-4)*(-.55/(r*2.6+.5)+.22*cos(w))+vec2(-q.y,q.x)*.3*cos(w);foam=smoothstep(.42,.66,b+.13*sin(w)+.10*(vn(vec2(an*9.,l*12.+t*4.))-.5))*smoothstep(0.,.25,r)*.75+smoothstep(.72,.98,r+.18*vn(vec2(an*5.,t*2.)))*.6;A*=smoothstep(1.,.93,r+.1*vn(vec2(an*4.,t)));thick=1.3*(1.-r)+.25;}
          else {float e=.86,b=smoothstep(.3,e,r)*smoothstep(1.,e,r);g=normalize(q+1e-4)*b*3.*(1.-k);A*=b*(1.-k);thick=0.;}
          N=normalize(vec3(-g.x,1.,-g.y));
          if(m==7){vec4 b=behind(-(mat3(viewMatrix)*N).xy*.10/max(D*.12,1.),0.);gl_FragColor=vec4(b.rgb*A*1.06,A);return;}
        }else if(m!=6){
          vec2 f=m==0?vec2(vO.x+vO.y*1.3,vO.z*1.2+t*3.)*2.6:m==1?vec2(vO.x*7.5+vO.z*3.1,vW.y*1.25-t*10.+vO.z*4.7):m==2?vec2(vU.x*4.,vW.x*1.7+vW.z*1.7+vW.y-t*17.):m==8?vec2(vO.x*3.2+vO.z*1.3+t*.6,vU.y*4.+t*1.2+vO.z*2.6):vec2(vU.x*17.,vU.y*7.+t*2.1);
          float h=surf(f),K=m==3?.15:m==2?.05:m==0?.05:.13;vec2 fx=dFdx(f),fy=dFdy(f);float hx=(surf(f+fx)-h)*K,hy=(surf(f+fy)-h)*K;
          vec3 sx=dFdx(vW),sy=dFdy(vW),R1=cross(sy,N),R2=cross(N,sx);float det=dot(sx,R1);N=normalize(abs(det)*N-sign(det)*(hx*R1+hy*R2)+1e-7*N);
          if(m==0)thick=.35;
          if(m==1){float e=abs(dot(normalize(vN),V));foam=smoothstep(.42,.80,h+.22*vU.y+.25*pow(1.-vU.y,5.))*(.35+.65*vn(f*4.));A*=.9*smoothstep(1.0,.40,vU.y+.55*(1.-h))*smoothstep(.02,.32,e+.4*(h-.4));thick=1.3;}
          if(m==2){foam=.30+.6*smoothstep(.45,.72,h+vU.y*.2);thick=.6;}
          if(m==8){foam=smoothstep(.52,.70,h+.18*vU.y);A*=smoothstep(1.,.7,vU.y+.4*(1.-h))*.92;thick=.9;}
          if(m==3){float cr=smoothstep(.62,1.,vU.y+.42*(h-.5));foam=max(cr,smoothstep(.10,.0,vU.y-.2*(h-.4)))*(.6+.6*vn(f*3.));foam+=.6*smoothstep(.52,.70,vn(vec2(vU.x*95.,vU.y*4.+t*2.6))*.5+h*.35+.25*vn(vec2(vU.x*30.,vU.y*9.+t*3.)))*smoothstep(.1,.8,vU.y);thick=2.1-1.3*vU.y;A*=smoothstep(0.,.05,vU.x+.04*(h-.5))*smoothstep(1.,.95,vU.x+.04*(h-.5));}
        }
        if(dot(N,V)<0.)N=reflect(N,V);float nv=max(dot(N,V),0.),F=.02+.98*pow(1.-nv,5.);vec3 Rf=reflect(-V,N),nV=mat3(viewMatrix)*N,L=lightC();
        if(m==6){float th=1.6+vO.y*1.4+1.5*fbm(vO.xy*1.5+t*.25);vec3 ir=.5+.5*cos(6.283*(th/max(nv,.25)*vec3(1.,1.22,1.5)*.55));float e=pow(1.-nv,2.6);vec3 b=behind(-nV.xy*.03*pow(1.-nv,2.),0.).rgb;vec3 c=b*(1.-.35*e)+envC(Rf)*(.05+.75*e)+ir*L*e*.8;c+=uSunC*pow(max(dot(Rf,uSunD),0.),500.)*24.;gl_FragColor=vec4(c*A,A);return;}
        vec4 g=behind(-nV.xy*(.035+.05*thick)*clamp(6./D,.25,1.5),.6);
        vec3 c=g.rgb*exp(-thick*vec3(1.15,.55,.40))+L*vec3(.040,.105,.125)*(1.-exp(-thick*1.6));
        float back=pow(max(dot(-V,uSunD),0.),3.);c+=uKeyC*uKeyI*vec3(.012,.05,.045)*back*thick;
        c=mix(c,envC(Rf),F);float s=max(dot(Rf,uSunD),0.);c+=uSunC*(pow(s,420.)*22.+pow(s,60.)*.35);
        foam=clamp(foam,0.,1.);c=mix(c,L*(.95+.5*max(dot(N,uSunD),0.)),foam*.88);
        float edge=m<4||m==8?smoothstep(0.,.25,g.a-D):1.;A*=mix(1.,edge,m==0||m==2?0.:.8);
        if(A<.004)discard;gl_FragColor=vec4(c*A,A);}`,
  });
  m.userData.own = true; return m;
}
// Clear ice with frost at the root, cracks sunk below the surface and split light at the edges.
const iceMat = new THREE.ShaderMaterial({ uniforms: elemU, transparent: true,
  vertexShader: 'attribute float fr;varying float vF;varying vec3 vN,vW,vO;void main(){vF=fr;vO=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: 'varying float vF;varying vec3 vN,vW,vO;' + GLSL_ELEM + `
    float inner(vec3 p){float id,e=cells(p.xz*3.1+p.y*vec2(1.7,2.3),id);return smoothstep(.05,0.,e)*(.35+.65*id);}
    void main(){vec3 V=normalize(cameraPosition-vW),G=normalize(vN),N=G;float D=1./gl_FragCoord.w;
      vec2 w=vW.xy*9.+vW.z*7.;N=normalize(N+.16*vec3(vn(w)-.5,vn(w+31.)-.5,vn(w+57.)-.5));if(dot(N,V)<0.)N=-N;
      float nv=max(dot(N,V),0.),F=.03+.97*pow(1.-nv,4.);vec3 Rf=reflect(-V,N),nV=mat3(viewMatrix)*N,L=lightC();vec2 o=-nV.xy*.075*clamp(5./D,.3,1.6);
      vec3 b=vec3(behind(o*.86,1.2).r,behind(o,1.2).g,behind(o*1.16,1.2).b);
      vec3 c=b*vec3(.46,.72,.86)+L*vec3(.045,.12,.165);
      float cr=inner(vO-V*.05)*.55+inner(vO*1.7-V*.16+4.)*.35,cl=smoothstep(.45,.8,fbm(vO.xz*3.+vO.y*2.));
      float rime=clamp(vF*1.15+.5*(fbm(vW.xy*6.+vW.z*5.)-.5)+.20,0.,1.);
      float dif=.45+.55*max(dot(N,uSunD),0.)+.35*pow(max(dot(-V,uSunD),0.),2.);
      c=mix(c,L*vec3(.80,.93,1.)*dif,clamp(cr*.75+cl*.30+rime*rime*.9,0.,.95));
      c=mix(c,envC(Rf)*1.1,F*(1.-.6*rime));float s=max(dot(Rf,uSunD),0.);c+=uSunC*(pow(s,240.)*20.+pow(s,30.)*.3)*(1.-.5*rime);
      vec2 gl=floor(vW.xy*70.+vW.z*50.);c+=L*step(.992,h21(gl))*rime*2.5*(.5+.5*sin(uTime*3.+h21(gl+2.)*40.));
      gl_FragColor=vec4(c,1.);}` });
// Six-sided crystals: lean, taper, then a chiselled point.
function crystals(list) {
  const pos = [], fr = [];
  for (const [x, z, h, r, lx, lz, tw = 0, both = 0] of list) {
    const ring = (u, k) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU + tw, q = r * k * (.82 + .3 * hash2(i + x * 9, tw * 5 + z)); return [x + Math.cos(a) * q + lx * u * h, u * h, z + Math.sin(a) * q + lz * u * h]; });
    const a = ring(both ? .3 : 0, both ? .9 : 1), b = ring(.72, .82), T = [x + lx * h + r * .18, h, z + lz * h], F = y => clamp(1 - y / h * 2.3, 0, 1) * (both ? 0 : 1);
    const tri3 = (...p) => { for (const q of p) { pos.push(...q); fr.push(F(q[1])); } };
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tri3(a[i], b[i], a[j]); tri3(a[j], b[i], b[j]); tri3(b[i], T, b[j]); if (both) tri3(a[i], a[j], [x, 0, z]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('fr', new THREE.Float32BufferAttribute(fr, 1)); g.computeVertexNormals(); return g;
}
const iceGeo = {
  spikeI: crystals([[0, 0, 1, .21, .05, .03, .3], [.24, .08, .66, .14, .34, .1, 1], [-.22, .1, .58, .13, -.38, .12, 2], [.05, -.24, .5, .12, .06, -.42, .7], [-.12, -.16, .74, .11, -.18, -.24, 1.6], [.16, .26, .36, .10, .3, .5, .2], [-.3, -.12, .3, .09, -.6, -.2, 2.4]]),
  shard: crystals([[0, 0, 3, .3, 0, 0, .3, 1], [.14, .06, 2.1, .16, .04, .02, 1, 1], [-.12, .1, 1.8, .15, -.05, .03, 2, 1]]).translate(0, -1.6, 0).rotateX(Math.PI / 2),
  collar: crystals(Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU + hash2(i, 4) * .4, c = Math.cos(a), s = Math.sin(a), q = .42 + .22 * hash2(i, 1); return [c * q, s * q, .55 + .75 * hash2(i, 2), .11 + .09 * hash2(i, 3), c * (.05 + .3 * hash2(i, 5)), s * (.05 + .3 * hash2(i, 5)), i]; })),
};
const iceMesh = g => { const m = new THREE.Mesh(iceGeo[g], iceMat); m.layers.set(1); m.renderOrder = 4; return m; };
// Ground: a skin of molten rock, or a sheet of black ice.
function skinMat(kind) {
  const m = new THREE.ShaderMaterial({ uniforms: { ...elemU, k: { value: 0 }, a: { value: 1 }, ph: { value: rand(50) } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'varying vec2 vU;varying vec3 vW;uniform float k,a,ph;' + GLSL_ELEM + (kind === 'lava' ? `
      float hot(vec2 p){float id,t=uTime*.16;vec2 w=p+vec2(fbm(p*.8+t),fbm(p*.8-t+7.))*1.1;float e=cells(w*1.15,id),f=fbm(p*3.+t);return clamp(smoothstep(.30,.0,e-.12*f)+.45*smoothstep(.62,.8,fbm(w*1.3-t*1.4)),0.,1.);}
      void main(){vec2 p=vW.xz;float r=length(vU-.5)*2.,e=r+.24*fbm(p*1.9+ph),A=a*smoothstep(1.02,.94,e);if(A<.004)discard;float h=hot(p),n=fbm(p*7.);vec3 L=lightC();
        vec2 g=vec2(fbm(p*7.+vec2(.12,0.))-n,fbm(p*7.+vec2(0.,.12))-n)*5.;vec3 N=normalize(vec3(-g.x,1.,-g.y));
        vec3 rock=vec3(.045,.038,.036)*(.5+n)*L*(1.+1.6*max(dot(N,uSunD),0.));h=h*smoothstep(1.02,.7,e)*(.88+.12*sin(uTime*2.+p.x*2.));
        vec3 c=rock+vec3(2.6,.42,.045)*pow(h,1.3)+vec3(3.4,1.9,.55)*pow(h,4.5);gl_FragColor=vec4(c*A,A);}` : `
      void main(){vec2 p=vW.xz;vec3 V=normalize(cameraPosition-vW);float r=length(vU-.5)*2.,e=r+.26*fbm(p*1.8+ph),A=a*smoothstep(1.02,.90,e);if(A<.004)discard;float id,id2;
        vec2 off=V.xz/max(V.y,.25);float c1=cells(p*.75+fbm(p*2.)*.35,id),c2=cells((p-off*.09)*1.5+fbm(p*3.)*.4+3.,id2),deep=smoothstep(.45,.75,fbm((p-off*.16)*2.2));
        vec3 N=normalize(vec3((vn(p*2.3)-.5)*.10+(id-.5)*.05,1.,(vn(p*2.3+9.)-.5)*.10+(id2-.5)*.03)),Rf=reflect(-V,N),L=lightC();float F=.04+.96*pow(1.-max(dot(N,V),0.),4.);
        vec3 b=behind(N.xz*.05,1.6).rgb*vec3(.26,.44,.54),c=b+L*vec3(.03,.085,.12);c=mix(c,L*vec3(.72,.88,1.),clamp(smoothstep(.035,.0,c1)*.85+smoothstep(.06,0.,c2)*.38+deep*.30+.25*smoothstep(.5,.75,fbm(p*5.)),0.,.9));
        c=mix(c,envC(Rf),F);c+=uSunC*pow(max(dot(Rf,uSunD),0.),300.)*12.;float frost=smoothstep(.62,1.,e+.3*(fbm(p*9.)-.5));c=mix(c,L*vec3(.85,.95,1.),frost*.85);gl_FragColor=vec4(c*A,A);}`) });
  m.userData.own = true; return m;
}

// ---- flipbook sprites: fireballs, flames, splashes, smoke. Sorted back to front every frame.
const SK = { burst: 0, flame: 1, splash: 2, smoke: 3 }, SMAX = 360, sprites = [];
const sg = new THREE.InstancedBufferGeometry(), SA = {}; sg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); sg.setIndex([0, 1, 2, 0, 2, 3]);
for (const n of ['iP', 'iA', 'iC']) sg.setAttribute(n, SA[n] = new THREE.InstancedBufferAttribute(new Float32Array(SMAX * 4), 4).setUsage(THREE.DynamicDrawUsage)); sg.instanceCount = 0;
const spriteMesh = new THREE.Mesh(sg, new THREE.ShaderMaterial({
  uniforms: { ...elemU, tB: { value: bookTex('burst') }, tF: { value: bookTex('flame') }, tS: { value: bookTex('splash') } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  // iP: place, half size. iA: kind, frame, turn, opacity. iC: tint, heat
  vertexShader: 'attribute vec4 iP,iA,iC;varying vec2 vQ;varying vec4 vA,vC;varying float vZ,vS,vR;void main(){vQ=position.xy;vA=iA;vC=iC;vS=iP.w;vR=iA.z;float c=cos(iA.z),s=sin(iA.z);vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=mat2(c,s,-s,c)*position.xy*iP.w;vZ=-v.z;gl_Position=projectionMatrix*v;}',
  fragmentShader: 'varying vec2 vQ;varying vec4 vA,vC;varying float vZ,vS,vR;uniform sampler2D tB,tF,tS;' + GLSL_ELEM + `
    vec2 cell(float f,float n){vec2 u=clamp(vec2(vQ.x*.5+.5,.5-vQ.y*.5),.006,.994);return (vec2(mod(f,n),floor(f/n))+u)/n;}
    vec3 heat(float h){return vec3(3.6,.62,.055)*pow(h,1.5)+vec3(3.4,2.2,.55)*pow(h,4.)+vec3(1.,1.4,1.5)*pow(h,9.);}
    void main(){float kd=vA.x,soft=clamp((texture2D(tG,gl_FragCoord.xy/uRes).a-vZ)/(vS*.35+.05),0.,1.)*smoothstep(.5,2.3,vZ),fr=fract(vA.y),f0=floor(vA.y);vec3 L=lightC();
      if(kd<1.5||kd>2.5){vec3 x,y;float f1=kd>.5&&kd<1.5?mod(f0+1.,36.):min(f0+1.,35.);vec2 a=cell(f0,6.),b=cell(f1,6.);if(kd>.5&&kd<1.5){x=texture2D(tF,a).rgb;y=texture2D(tF,b).rgb;}else{x=texture2D(tB,a).rgb;y=texture2D(tB,b).rgb;}
        x=mix(x,y,fr);float A=x.g*vA.w*soft;if(A<.003&&x.r<.01)discard;vec3 c;
        if(kd>2.5){float l=pow(x.b,1.25);c=vC.rgb*L*(l*1.5+x.g*.28);gl_FragColor=vec4(c*vA.w*soft,A);return;}
        c=heat(x.r*vC.w)+vC.rgb*(L*.5+.12*x.r)*pow(x.b,1.25);gl_FragColor=vec4(c*vA.w*soft,A*.92);return;}
      vec3 x=mix(texture2D(tS,cell(f0,4.)).rgb,texture2D(tS,cell(min(f0+1.,15.),4.)).rgb,fr);float A=x.r*vA.w*mix(soft,1.,.4);if(A<.004)discard;vec2 n=x.gb*2.-1.;n.y=-n.y;n*=1.4;vec3 nv=normalize(vec3(n,.75)),N=normalize(nv*mat3(viewMatrix)),V=normalize(vec3(0.,0.,1.)*mat3(viewMatrix)),Rf=reflect(-V,N);
      vec3 c=behind(-nv.xy*.05,.8).rgb*vec3(.72,.86,.9),R=envC(Rf);float F=.10+.9*pow(1.-nv.z,3.);c=mix(c,R*1.15+L*.12,F);c=mix(c,L*.95,.22+.25*smoothstep(8.,15.,vA.y));c+=uSunC*pow(max(dot(Rf,uSunD),0.),60.)*5.;gl_FragColor=vec4(c*A,A*.95);}`,
}));
spriteMesh.frustumCulled = false; spriteMesh.renderOrder = 19; spriteMesh.layers.set(1); scene.add(spriteMesh);
// {k kind, p, v, size, grow, life, grav, drag, rot, spin, col, a opacity, heat, f0, f1, stay()}
function spr(k, p, o = {}) {
  const cap = quality < .7 ? 170 : SMAX; if (sprites.length >= cap) { const i = sprites.findIndex(s => !s.stay); if (i < 0) return; sprites.splice(i, 1); }
  const s = { k: SK[k], p: p.clone(), v: o.v ? o.v.clone() : v3(), size: 1, grow: 1, life: 1, grav: 0, drag: 1, rot: 0, spin: 0, a: 1, heat: 1, t: 0, f0: 0, f1: k === 'splash' ? 15 : 35, off: rand(36), ...o }; s.p = p.clone(); s.v = o.v ? o.v.clone() : v3(); s.c = _c.set(o.col || (k === 'smoke' ? '#8a8480' : '#8d8078')).clone(); sprites.push(s); return s;
}
function stepSprites(dt) { for (let i = sprites.length - 1; i >= 0; i--) { const s = sprites[i]; s.t += dt; if (s.t >= s.life || s.stay && !s.stay(s)) { sprites.splice(i, 1); continue; } s.v.multiplyScalar(Math.exp(-s.drag * dt)); s.v.y -= s.grav * dt; s.p.addScaledVector(s.v, dt); s.rot += s.spin * dt; } }
const _cd = v3();
function flushSprites() {
  camera.getWorldDirection(_cd); for (const s of sprites) s.z = s.t < 0 ? 0 : (s.p.x - camera.position.x) * _cd.x + (s.p.y - camera.position.y) * _cd.y + (s.p.z - camera.position.z) * _cd.z; const L = sprites.filter(s => s.z > .1).sort((a, b) => b.z - a.z);
  L.forEach((s, i) => { const q = s.t / s.life, sz = s.size * lerp(1, s.grow, 1 - (1 - q) * (1 - q)), up = s.k === 1 ? .82 : s.k === 2 ? .70 : 0, a = s.a * (s.k === 0 ? smooth(1, .38, q) : s.k === 2 ? 1 : smooth(0, Math.min(.12, .25 / s.life), q) * smooth(1, s.k === 3 ? .45 : 1 - Math.min(.35, .4 / s.life), q));
    SA.iP.setXYZW(i, s.p.x, s.p.y + sz * up, s.p.z, sz); SA.iA.setXYZW(i, s.k, s.k === 1 ? (s.off + s.t * 24) % 36 : Math.min(lerp(s.f0, s.f1, q), s.k === 2 ? 14.99 : 34.99), s.rot, a); SA.iC.setXYZW(i, s.c.r, s.c.g, s.c.b, s.heat); });
  sg.instanceCount = L.length; for (const n in SA) { SA[n].clearUpdateRanges(); SA[n].addUpdateRange(0, L.length * 4); SA[n].needsUpdate = L.length > 0; }
}
const chance = x => (x | 0) + (Math.random() < x % 1 ? 1 : 0);
const sparks = (p, n, sp, o = {}) => { for (let i = 0; i < n; i++) P(at(p, .2), rndDir(sp * rand(.4, 1)).add(o.v || v3(0, 1, 0)), { type: 7, col: pick(['#ff7a1a', '#ffb04a', '#ff5210']), b: 5, size: rand(.05, .11), end: .3, life: rand(.5, 1.4), grav: o.grav ?? 1.5, drag: 1.4, turb: .35 }); };
const vapour = (p, n, s, a, o = {}) => { for (let i = 0; i < n; i++) spr('smoke', at(p, o.spread ?? s * .4), { v: rndDir(o.sp ?? .6).add(o.v || v3()), size: s * rand(.7, 1.2), grow: 1.9, life: rand(.8, 1.5) * (o.life || 1), a, rot: rand(TAU), spin: rand(-.3, .3), col: o.col || '#dfe9ee', f0: rand(8, 14), f1: rand(26, 35), drag: 1.4, grav: o.grav ?? -.15 }); };
smoke = (pos, n, col = '#6a6470', s = 1.4, v = 1.5) => { for (let i = chance(n * .75); i > 0; i--) spr('smoke', at(pos, .4), { v: rndDir(v), size: s * rand(.75, 1.25), grow: 2, life: rand(.9, 1.9), a: .75, rot: rand(TAU), spin: rand(-.35, .35), col, f0: rand(8, 14), f1: rand(28, 35), drag: 1.5, grav: -.5 }); };
Object.assign(ELEM, {
  fire(pos, n, speed, o) {
    const s = o.size || .5, v = o.v || v3(0, .8, 0); if (s < .12) return sparks(pos, n, speed, { v });
    if (speed <= 1.6 && !o.end) { for (let i = chance(n * .22); i > 0; i--) spr('flame', at(pos, o.spread ?? .15).add(v3(0, -s * .5, 0)), { v: v.clone().multiplyScalar(.35), size: s * rand(.6, 1.05), life: rand(.5, .95), rot: rand(-.15, .15), drag: .5 }); return sparks(pos, chance(n * .12), speed, { v }); }
    for (let i = chance(n * .34); i > 0; i--) spr('burst', at(pos, o.spread ?? .15), { v: rndDir(speed * rand(.15, .5)).add(v), size: s * rand(.8, 1.3) * (o.end ? .38 : 1), grow: o.end ? 4.4 : 1.7, life: (o.life || .65) * rand(.8, 1.25), rot: rand(TAU), spin: rand(-1, 1), f0: rand(3, 7), f1: rand(24, 31), drag: o.drag ?? 1.5, grav: o.grav === 0 ? 0 : -1.6 }); sparks(pos, chance(n * .3), speed, { v });
  },
  water(pos, n, speed, o) {
    const s = o.size || .22, v = o.v || v3(0, speed * .35, 0); for (let i = 0; i < n; i++) P(at(pos, o.spread ?? .15), rndDir(speed * rand(.3, 1)).add(v), { type: 6, col: '#eaf6fa', b: .8, mode: .85, size: s * rand(.12, .34), end: .7, life: (o.life || .8) * rand(.7, 1.2), grav: o.grav === 0 ? 1 : 10, drag: .3 });
    if (s < .12) return; for (let i = chance(n >= 6 ? 1 + n / 22 : n * .16); i > 0; i--) spr('splash', at(pos, o.spread ?? .15).add(v3(0, -.25, 0)), { v: v.clone().multiplyScalar(.5), size: (.35 + speed * .13 + s) * rand(.7, 1.15), life: rand(.45, .75), rot: rand(-.5, .5), drag: 1, grav: 1 }); vapour(pos, chance(n * .06), .35 + s, .22);
  },
  ice(pos, n, speed, o) {
    const s = o.size || .24, v = o.v || v3(); for (let i = 0; i < n; i++) P(at(pos, o.spread ?? .15), rndDir(speed * rand(.3, 1)).add(v), i % 3 ? { type: 4, col: pick(['#d6eef8', '#a9d4e8', '#f4fcff']), b: .75, mode: .8, size: s * rand(.2, .7), end: .7, life: rand(.5, 1), grav: o.grav === 0 ? 1 : 9, drag: .5 } : { type: 0, col: '#eaf8ff', b: 1.6, mode: .5, size: rand(.03, .07), end: .6, life: rand(.8, 1.8), grav: .5, drag: 1.8, turb: .5 });
    if (s > .12) vapour(pos, chance(n * .11), .4 + s, .26, { v: v.clone().multiplyScalar(.5), grav: .3, col: '#e2f0f8' });
  },
});
const pulse = (p, r, life = .5) => { const m = new THREE.Mesh(fxGeo.flat, waterMat('pulse')); m.layers.set(1); m.renderOrder = 9; m.position.copy(p); m.position.y += .3; fx(m, life, k => { const e = 1 - Math.pow(1 - k, 3); m.scale.set(.2 + r * e * 1.15, 1, .2 + r * e * 1.15); U(m, k); }); };
Object.assign(BLAST, {
  fire(q, r) {
    const c = q.clone().add(v3(0, r * .28, 0)); pulse(q, r * 1.3); spr('burst', c, { size: r * .95, grow: 1.45, life: 1.15, v: v3(0, .9, 0), rot: rand(-.4, .4) }); const n = Math.min(6, 2 + r | 0);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(.6), d = v3(Math.cos(a), rand(.1, .6), Math.sin(a)); spr('burst', c.clone().addScaledVector(d, r * .32), { v: d.multiplyScalar(r * 1.1), size: r * rand(.42, .62), grow: 1.6, life: rand(.75, 1.25), rot: rand(TAU), spin: rand(-.6, .6), drag: 2.6, f0: rand(0, 3) }); }
    if (r > 1.6) for (let i = 0; i < 4; i++) { const a = rand(TAU), e = Math.sqrt(Math.random()) * r * .7, g = v3(q.x + Math.cos(a) * e, 0, q.z + Math.sin(a) * e); g.y = groundH(g.x, g.z) - .08; spr('flame', g, { size: rand(.35, .7), life: rand(1.2, 2.6) }); }
    sparks(c, 10 + r * 6 | 0, r * 2.6, { v: v3(0, 3, 0), grav: 5 }); for (let i = 0; i < 2; i++) spr('smoke', c.clone().add(v3(0, r * .4, 0)), { v: v3(rand(-.4, .4), 1.6, rand(-.4, .4)), size: r * .55, grow: 1.9, life: 2.2, a: .3, col: '#6a625e', rot: rand(TAU), f0: 12, f1: 35, t: -.35 });
  },
  water(q, r) { pulse(q, r * 1.3, .6); spr('splash', q, { size: r * .95, life: .95 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rand(1), d = v3(Math.cos(a), 0, Math.sin(a)); spr('splash', q.clone().addScaledVector(d, r * .5), { v: d.multiplyScalar(r * .5), size: r * rand(.4, .62), life: rand(.6, .85), rot: -d.x * .2 }); } ELEM.water(q.clone().add(v3(0, .3, 0)), 14 + r * 7 | 0, r * 2.1, { size: .3, v: v3(0, r * 1.1, 0), spread: r * .3 }); vapour(q.clone().add(v3(0, .5, 0)), 4, r * .5, .32); },
  ice(q, r) { pulse(q, r * 1.2, .5); const n = 7; for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(.5), d = v3(Math.cos(a), .12, Math.sin(a)); vapour(q.clone().add(v3(0, .25, 0)), 1, r * .36, .42, { v: d.multiplyScalar(r * 1.7), sp: .2, spread: .2, grav: .1, col: '#e2f0f8', life: 1.2 }); } ELEM.ice(q.clone().add(v3(0, .4, 0)), 18 + r * 6 | 0, r * 2.4, { size: .1, v: v3(0, r * .9, 0), spread: r * .25 }); },
});
const jetGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 48, true).translate(0, .5, 0).rotateX(Math.PI / 2);
const elemMesh = (g, m, order = 9) => { const o = new THREE.Mesh(g, m); o.layers.set(1); o.renderOrder = order; return o; };
// A bolt's body: a wobbling slug of water, or a white-hot core wrapped in live fire.
function boltMesh(s) {
  if (s.sch === 'water') return elemMesh(fxGeo.orb, waterMat('blob')); if (s.sch === 'air') { const m = airMesh('blob', fxGeo.orb); m.userData.k = 1.5; return m; }
  const m = fxMesh('orb', fxGeo.orb, ...colors(s.sch)); if (s.sch === 'fire') { m.userData.k = .42; for (const o of [0, 1]) spr('burst', s.pos, { size: s.r * (o ? 1.9 : 2.5), life: .5, f0: 5, f1: 13, rot: rand(TAU), spin: o ? 5 : -4, stay: q => { if (!shots.includes(s)) return false; q.p.copy(s.pos); q.v.set(0, 0, 0); if (q.t > .42) q.t = .05; return true; } }); } return m;
}
// Standing flames that belong to a wall or a pool.
const hearth = (own, p, size, alive) => spr('flame', p, { size, life: 1e3, stay: q => { if (own.t > own.time) return false; if (own.t > own.time - .6) q.a = Math.max(0, (own.time - own.t) / .6); return true; } });
// A breaking wave, bent round a barrel, crest leaning the way it runs.
function waveGeo() { const g = new THREE.PlaneGeometry(13, 1, 48, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), s = p.getY(i) + .5, k = 1 - .30 * Math.pow(Math.abs(x) / 6.5, 2.2), a = lerp(4.75, .95, s), R = 1.65 * k; p.setXYZ(i, x, (1.75 + Math.sin(a) * 1.65) * k, .4 + Math.cos(a) * R * (s < .5 ? 1.25 : 1) - Math.abs(x) * .12); } g.computeVertexNormals(); return g; }
// Frozen foes stand in a collar of ice that bursts when the hold breaks.
function encase(e) { let f; const m = iceMesh('collar'); f = fx(m, 60, () => { const on = e.st.freeze && !e.dead; if (!on) { f && (f.dead = 1); e.ice = null; ELEM.ice(foot(e).add(v3(0, .6, 0)), 16, 4, { size: .3 }); return; } m.position.set(e.x, baseH(e) + e.y - .08, e.z); m.rotation.y = e.m.ph; const s = Math.max(.8, e.K.r * 1.5) * e.size, h = e.K.h * .62 * e.size * smooth(0, .18, f ? f.t : 0) + .02; m.scale.set(s, h, s); }); e.ice = f; }
