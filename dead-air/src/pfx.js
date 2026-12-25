// Light, fire, wave, stone and wind: the effects behind every power, drawn in flat animated bands like painted cels.
import * as T from 'three';
import {U,DYN} from './toon.js';
import {solid} from './geo.js';
const Q=new T.PlaneGeometry(1,1),V=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),M=new T.Matrix4();
export const ORB=0,FLAME=1,RING=2,CRACK=3,SLASH=4,GLOW=5,BOLT=6,SPARK=7,GUST=8;
const VS=`varying vec2 v;uniform int mode;uniform float pull;void main(){v=uv*2.-1.;vec4 p;
 if(mode==0){p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));p.z+=pull;}
 else if(mode==1){vec4 w=modelMatrix*vec4(0.,position.y,0.,1.);vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);r=normalize(vec3(r.x,0.,r.z));w.xyz+=r*position.x*length(modelMatrix[0].xyz);p=viewMatrix*w;p.z+=pull;}
 else p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;}`;
const FS=`varying vec2 v;uniform int k;uniform float t,s,time,amt;uniform vec3 c1,c2;
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p+19.19);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+3.7)*.3+n(p*4.3+9.1)*.15;}
void main(){float r=length(v),a=atan(v.y,v.x);vec3 o=vec3(0.);float al=0.;float T=floor(time*24.)/24.+s*7.;
 if(k==0){float g=exp(-r*r*7.);o=c1*g*1.25;float e=0.;for(int i=0;i<4;i++){float f=float(i);float w=a*(1.+f*.5)+T*(3.+f)*(mod(f,2.)*2.-1.);float d=abs(r-(.34+.13*f*.5+.20*(n(vec2(cos(w)*1.7+f*5.,sin(w)*1.7+T*7.))-.5)*2.));e=max(e,smoothstep(.035,.008,d)*step(.40,n(vec2(a*2.+f*9.,T*9.))));}
  float core=smoothstep(.30,.24,r+.05*n(vec2(a*3.,T*12.)));float m=smoothstep(.40,.34,r+.07*n(vec2(a*4.,T*12.)));o+=mix(c1,vec3(1.5),.6)*e;o=mix(o,c1*1.35,m);o=mix(o,vec3(1.9),core);al=max(m,e*.7);}
 else if(k==1){float y=v.y*.5+.5;float q=fb(vec2(v.x*2.3+s*9.,y*2.2-T*3.6))+.25*n(vec2(v.x*7.,y*6.-T*7.));float w=1.-abs(v.x)*(1.05+y*1.3)-y*.95+(q-.55)*1.25*(.35+y);w-=smoothstep(.22,.0,y)*.9+smoothstep(.5,.95,abs(v.x))*1.5+smoothstep(.55,.98,y)*1.3;w*=smoothstep(1.,.6,t);float lo=smoothstep(.0,.06,y+.02);
  float a1=smoothstep(.02,.05,w),a2=smoothstep(.22,.25,w),a3=smoothstep(.46,.49,w);o=c1*a1*.95;o=mix(o,c2,a2);o=mix(o,vec3(1.35,1.25,.95),a3);al=a1*.80*lo;o*=lo;o+=c1*exp(-dot(v,v)*3.)*.14*(1.-t);}
 else if(k==2){float R=pow(t,.55)*.92;float d=(r-R);float w=.13*(1.-t)+.012;float b=n(vec2(a*7.,T*3.+r*5.));float e=smoothstep(w,w*.6,abs(d)+b*w*.7);float tr=smoothstep(.45,.0,-d)*step(d,0.)*(1.-t)*step(.55,n(vec2(a*16.,r*2.-T*2.)));o=mix(c1,vec3(1.7),smoothstep(w*.55,w*.2,abs(d)))*e*1.3+c1*tr*.9;al=e*.85*(1.-t*t);o*=1.-t*t;}
 else if(k==3){float e=0.;for(int i=0;i<9;i++){float f=float(i);float an=f/9.*6.2832+h(vec2(f,s))*.5;vec2 d=vec2(cos(an),sin(an));float x=dot(v,d),y=dot(v,vec2(-d.y,d.x))+(n(vec2(x*7.+f*4.,s*9.))-.5)*.26;float L=(.55+.42*h(vec2(f,s+2.)))*min(1.,t*7.);if(x>0.&&x<L)e=max(e,smoothstep(.034*(1.-x/L)+.006,.0,abs(y)));}
  float f=smoothstep(1.,.55,t);o=mix(c1*1.5,vec3(1.8),smoothstep(.6,1.,e))*smoothstep(.15,.4,e)*f+c1*exp(-r*r*7.)*.35*f;al=smoothstep(.02,.2,e)*f*.9;}
 else if(k==4){float sw=amt*min(1.,t*1.7);float an=mod(a+3.14159-s*6.2832,6.2832);float hd=sw;float tail=smoothstep(hd-3.6,hd,an)*step(an,hd);float th=smoothstep(1.-.42*tail,1.,r)*step(r,.985);float br=step(.30,n(vec2(a*3.+s*3.,r*22.))+tail*.45);float e=th*tail*br*(1.-smoothstep(.65,1.,t));o=mix(c1*1.3,c2*1.2,smoothstep(.55,.9,r));o=mix(o,vec3(1.8),smoothstep(.93,.97,r));o*=e;al=e*.85;}
 else if(k==5){float g=pow(max(1.-r,0.),2.);o=c1*g*(1.-t)*.7;}
 else if(k==6){float x=v.x*.5+.5;float e=0.,g=0.;for(int i=0;i<3;i++){float f=float(i);float off=((n(vec2(x*5.+f*7.,T*31.))-.5)*1.1+(n(vec2(x*17.+f*3.,T*47.))-.5)*.5)*smoothstep(0.,.12,x)*smoothstep(1.,.88,x);float d=abs(v.y-off*(f*.45+.6));e=max(e,smoothstep(.10-.025*f,.03,d)*(f<.5?1.:step(.45,n(vec2(x*3.+f,T*13.)))));g+=exp(-d*7.)*.35;}o=mix(c1*1.2,vec3(1.9),e)*max(e,0.)+c1*g*(1.-abs(v.y));al=e*.9;float f=1.-t*t;o*=f;al*=f;}
 else if(k==7){float e=0.;for(int i=0;i<16;i++){float f=float(i);float an=h(vec2(f,s))*6.2832,sp=.35+.62*h(vec2(f,s+4.));vec2 d=vec2(cos(an),sin(an));float R=sp*(1.-pow(1.-t,2.2));vec2 q=v-d*R+vec2(0.,t*t*.35);float x=dot(q,d),y=dot(q,vec2(-d.y,d.x));e=max(e,smoothstep(.016,.007,abs(y))*smoothstep(.10*(1.-t)+.012,.0,abs(x)));}o=mix(c1,vec3(1.7),e*.7)*e*1.4;al=e*.6;}
 else {float y=v.y+.10*sin(v.x*3.+s*9.);float e=0.;for(int i=0;i<5;i++){float f=float(i);float yy=(f/4.-.5)*1.4+(h(vec2(f,s))-.5)*.2;float w=.05*smoothstep(-1.,-.2,v.x-t*1.2+.5)*smoothstep(1.,.2,v.x);e=max(e,smoothstep(w,w*.4,abs(y-yy*(1.-.4*v.x))));}o=mix(c1,vec3(1.5),.5)*e*(1.-t);al=e*.5*(1.-t);}
 if(al<.004&&max(o.r,max(o.g,o.b))<.004)discard;gl_FragColor=vec4(o,al);}`;
const mat=()=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{k:{value:0},mode:{value:0},pull:{value:.35},t:{value:0},s:{value:0},amt:{value:6.3},time:U.time,c1:{value:new T.Color()},c2:{value:new T.Color()}}});
export class PFX{
  constructor(sc){
    this.sc=sc;this.pool=[];this.lt=[{t:1,d:1},{t:1,d:1}];
    for(let i=0;i<56;i++){const m=new T.Mesh(Q,mat());m.visible=false;m.frustumCulled=false;m.renderOrder=22;sc.add(m);this.pool.push({m,t:1,d:1,on:false})}
    // slabs of road that a quake throws up
    const g=new T.ConeGeometry(.5,1,5,1),n=g.toNonIndexed();n.computeVertexNormals();const c=new Float32Array(n.attributes.position.count*4);for(let i=0;i<c.length;i+=4){const y=n.attributes.position.getY(i/4)+.5;c[i]=.42+.18*y;c[i+1]=.38+.17*y;c[i+2]=.52+.16*y;c[i+3]=0}n.setAttribute('color',new T.BufferAttribute(c,4));n.translate(0,.5,0);
    const sm=solid();this.rocks=Array.from({length:26},()=>{const m=new T.Mesh(n,sm);m.visible=false;m.castShadow=true;m.frustumCulled=false;sc.add(m);return{m,t:9,d:1,h:1}});
  }
  /** Show one effect. o: col, c2, dur (0 = until released), mode 0 billboard, 1 upright, 2 free; rx/ry/rz, sy, vx/vy/vz, grow, amt, pull */
  put(kind,pos,size,o={}){
    const p=this.pool.find(p=>!p.on)||this.pool.reduce((a,b)=>a.t>b.t?a:b);p.on=true;p.t=0;p.d=o.dur??.4;p.o=o;p.size=size;p.kind=kind;const m=p.m,u=m.material.uniforms;m.visible=true;m.position.copy(pos);m.rotation.set(o.rx||0,o.ry||0,o.rz||0,'YXZ');m.scale.set(size,o.sy??size,size);
    u.k.value=kind;u.mode.value=o.mode??0;u.pull.value=o.pull??.35;u.t.value=0;u.s.value=o.s??Math.random();u.amt.value=o.amt??6.3;u.c1.value.set(o.col||'#ffffff');u.c2.value.set(o.c2||'#ffffff');m.renderOrder=o.mode==2?6:22;return p;
  }
  free(p){if(p){p.on=false;p.m.visible=false}}
  ground(kind,x,y,z,size,o={}){return this.put(kind,V.set(x,y+.06,z),size,{mode:2,rx:-Math.PI/2,rz:Math.random()*6.28,...o})}
  /** lightning from a to b */
  bolt(a,b,w,o={}){const p=this.put(BOLT,V.copy(a).add(b).multiplyScalar(.5),1,{mode:2,dur:.16,...o});this.span(p,a,b,w);return p}
  span(p,a,b,w,cam=this.cam){A.subVectors(b,a);const l=A.length()||.01;A.divideScalar(l);C.copy(cam?.position||V.set(0,5,0)).sub(a);B.crossVectors(C,A).normalize();C.crossVectors(A,B);M.makeBasis(A,B,C);p.m.quaternion.setFromRotationMatrix(M);p.m.position.copy(a).addScaledVector(A,l/2);p.m.scale.set(l,w,1);p.span=true}
  rock(x,y,z,h,delay=0){const r=this.rocks.find(r=>r.t>r.d)||this.rocks[0];r.t=-delay;r.d=.85;r.h=h;r.m.position.set(x,y,z);r.m.rotation.set((Math.random()-.5)*.5,Math.random()*6.3,(Math.random()-.5)*.5);r.m.visible=false}
  light(i,pos,col,rad,dur=.3,pw=1){const l=this.lt[i];l.t=0;l.d=dur;l.pw=pw;l.r=rad;const p=i?DYN.pB:DYN.pA,c=i?DYN.cB:DYN.cA;p.value.set(pos.x,pos.y,pos.z,rad);l.c=new T.Color(col);c.value.copy(l.c).multiplyScalar(pw)}
  update(dt,cam){this.cam=cam;
    for(const p of this.pool)if(p.on){const o=p.o;p.t+=p.d?dt/p.d:0;if(p.t>=1){this.free(p);continue}const m=p.m;m.material.uniforms.t.value=p.t;m.position.x+=(o.vx||0)*dt;m.position.y+=(o.vy||0)*dt;m.position.z+=(o.vz||0)*dt;if(o.grow&&!p.span){const k=1+o.grow*p.t;m.scale.set(p.size*k,(o.sy??p.size)*k,p.size*k)}if(o.spin)m.rotation.z+=o.spin*dt;if(o.on)o.on(p,dt)}
    for(const r of this.rocks)if(r.t<=r.d){r.t+=dt;if(r.t>0){const u=r.t/r.d;r.m.visible=u<1;const k=u<.14?u/.14:u<.6?1:1-(u-.6)/.4;r.m.scale.set(r.h*.55,Math.max(.01,r.h*k*(u<.14?1.12:1)),r.h*.55)}}else r.m.visible=false;
    this.lt.forEach((l,i)=>{if(l.t<1){l.t+=dt/l.d;const k=Math.max(0,1-l.t);(i?DYN.cB:DYN.cA).value.copy(l.c).multiplyScalar(l.pw*k);if(l.t>=1)(i?DYN.pB:DYN.pA).value.w=0}});
  }
}
