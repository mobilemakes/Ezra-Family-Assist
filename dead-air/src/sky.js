// Sky, sea and time of day. Palettes were sampled from the reference pool (see references.html).
import * as T from 'three';
import {U,FOG} from './toon.js';
import {clamp,lerp,ss} from './util.js';
const K={ // Golden Gai + Yoshitoshi moon | Satoyama dusk + Hokusai pink sky | Mishima mist | Tokyo Tower noon
 night:{top:'#0a0f30',mid:'#232b74',hor:'#8a4a98',sunC:'#d2cdf6',shC:'#5c52a2',rim:'#ff6ab4',fog:'#221d52',fog2:'#46357c',c1:'#33357a',c2:'#7258a8',n:1,d:.0024,dir:[.45,.62,.5]},
 dusk:{top:'#36478a',mid:'#cf6d8c',hor:'#ffcb8c',sunC:'#ffe6c2',shC:'#93689f',rim:'#ffb26a',fog:'#b8788f',fog2:'#eaa588',c1:'#8a5a94',c2:'#ffb08a',n:.62,d:.0019,dir:[-.72,.42,.45]},
 dawn:{top:'#5c79b4',mid:'#c9b3cc',hor:'#ffe3c2',sunC:'#fff0dc',shC:'#8f8ab8',rim:'#ffd2b0',fog:'#c3b2c8',fog2:'#ecd3c4',c1:'#a398bc',c2:'#ffe2d0',n:.3,d:.0024,dir:[.7,.45,.42]},
 day:{top:'#2f6cc4',mid:'#7db8ee',hor:'#dcecf6',sunC:'#ffffff',shC:'#8b92c6',rim:'#fff4d8',fog:'#9dc0e8',fog2:'#cfe1f1',c1:'#b9cdea',c2:'#ffffff',n:0,d:.0013,dir:[.42,.78,.46]}};
const T0=[[0,'night'],[4.3,'night'],[5.7,'dawn'],[7.6,'day'],[15.8,'day'],[17.9,'dusk'],[18.9,'dusk'],[20.2,'night'],[24,'night']];
for(const k in K)for(const p in K[k])if(typeof K[k][p]=='string')K[k][p]=new T.Color(K[k][p]);
const S={top:{value:new T.Color()},mid:{value:new T.Color()},hor:{value:new T.Color()},c1:{value:new T.Color()},c2:{value:new T.Color()},moon:{value:new T.Vector3(-.35,.42,-.84).normalize()},sunP:{value:new T.Vector3()},red:{value:0},cov:{value:.5}};
export const Sky=S;const ca=new T.Color();
export function setTime(h,o={}){h=((h%24)+24)%24;let i=0;while(T0[i+1][0]<=h&&i<T0.length-2)i++;const a=K[T0[i][1]],b=K[T0[i+1][1]],t=ss(T0[i][0],T0[i+1][0],h);const L=(u,k)=>u.value.copy(a[k]).lerp(b[k],t);
  L(S.top,'top');L(S.mid,'mid');L(S.hor,'hor');L(S.c1,'c1');L(S.c2,'c2');L(U.sunC,'sunC');L(U.shC,'shC');L(U.rimC,'rim');L(U.fogC,'fog');L(U.fogC2,'fog2');U.fogD.value=lerp(a.d,b.d,t);U.night.value=lerp(a.n,b.n,t);U.sun.value.set(lerp(a.dir[0],b.dir[0],t),lerp(a.dir[1],b.dir[1],t),lerp(a.dir[2],b.dir[2],t)).normalize();
  if(o.red){S.red.value=o.red;ca.set('#7a1030');S.mid.value.lerp(ca,o.red*.7);S.hor.value.lerp(ca.set('#ff4050'),o.red*.6);U.fogC2.value.lerp(ca.set('#702048'),o.red*.6)}else S.red.value=0;
  const sa=(h-6)/12*Math.PI;S.sunP.value.set(Math.cos(sa),Math.sin(sa)*.8,.25).normalize();U.wet.value=U.night.value}
export function makeSky(scene){
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{...S,night:U.night,time:U.time,fogC2:U.fogC2,fogC:U.fogC},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform vec3 top,mid,hor,c1,c2,moon,sunP,fogC,fogC2;uniform float night,time,red,cov;
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p+19.19);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 cl(float a,float y){vec2 q=vec2(a*2.6+time*.0016,y*5.2);return vec3(fb(q*vec2(1.3,.55)+1.7),fb(q*vec2(3.4,3.)+vec2(0.,-time*.003)),fb(q*vec2(3.4,3.)+vec2(.16,-.20)));}
void main(){vec3 v=normalize(d);float y=v.y;float a=atan(v.x,-v.z);
 float g=clamp(y,0.,1.);vec3 c=mix(hor,mid,smoothstep(0.,.16,g+(n(vec2(a*3.,y*22.))-.5)*.025));c=mix(c,top,smoothstep(.10,.62,g));
 float st=h(floor(v.xz/(abs(y)+.25)*230.));vec2 sf=fract(v.xz/(abs(y)+.25)*230.)-.5;c+=step(.9965,st)*smoothstep(.32,.0,length(sf))*night*smoothstep(.08,.4,y)*(.6+.4*sin(time*3.+st*900.))*1.3;
 float md=dot(v,moon);vec3 mc=mix(vec3(1.,.96,.84),vec3(1.,.32,.30),red);float disc=smoothstep(.9965,.9968,md);float cr=fb(v.xy*46.+3.);c+=mc*pow(max(md,0.),90.)*.34*night;c=mix(c,mc*(1.18-.22*step(.52,cr)),disc*smoothstep(.2,.6,night));
 float sd=dot(v,sunP);c+=vec3(1.,.72,.45)*pow(max(sd,0.),26.)*.5*(1.-night)*step(-.1,sunP.y);c=mix(c,vec3(1.3,1.16,.9),smoothstep(.9982,.9985,sd)*(1.-night*.8)*smoothstep(-.02,.02,y));
 // towering cumulus painted in three flat values
 vec3 k=cl(a,y);float sw=smoothstep(2.5,3.14159,abs(a));if(sw>0.)k=mix(k,cl(a-sign(a)*6.28318,y),sw*.5);float base=k.x,edge=k.y;float tall=smoothstep(.34,.0,y-base*.42+.02)*smoothstep(-.01,.05,y);
 float m1=smoothstep(.50,.515,base*.6+edge*.52*tall+tall*.12);float m2=smoothstep(.02,.03,edge-k.z+.03);
 vec3 cc=mix(c1,c2,m2);cc=mix(cc,mix(c1,hor,.55),smoothstep(.14,.0,y));c=mix(c,cc,m1*tall*.94);
 float ci=smoothstep(.56,.60,fb(vec2(v.x/(y+.18)*1.1+time*.004,v.z/(y+.18)*3.4)))*smoothstep(.22,.5,y);c=mix(c,mix(c,c2,.45),ci*.8);
 // ink-wash mountains, three layers deep, open to the sea on the south
 float land=smoothstep(.25,.62,abs(abs(a)-3.14159));for(int i=0;i<3;i++){float f=float(i);float r=(.10-.024*f)*(.4+fb(vec2(a*(2.6+f*1.9)+f*9.,f)))*land;float e=smoothstep(r+.0014,r-.0014,y);c=mix(c,mix(mix(mid,fogC2,.35+.3*f),top,.36-.05*f)*(.92-.06*f),e);}
 c=mix(c,fogC2,smoothstep(.022,-.02,y));gl_FragColor=vec4(c,1.);}`});
  const s=new T.Mesh(new T.SphereGeometry(10,48,32),m);s.frustumCulled=false;s.renderOrder=-10;scene.add(s);return s}
export function makeSea(scene,SEA){
  const m=new T.ShaderMaterial({uniforms:{...S,night:U.night,time:U.time,fogC:U.fogC,fogC2:U.fogC2,fogD:U.fogD,sunC:U.sunC},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;w.y+=sin(w.x*.05+w.z*.08)*.0;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:`varying vec3 w;uniform vec3 top,mid,hor,moon,sunP,c2;uniform float night,time;${FOG}
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p+19.19);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float D=distance(w,cameraPosition);vec2 p=w.xz;float a=n(p*vec2(.09,.24)+vec2(time*.12,-time*.38)),b=n(p*vec2(.31,.8)+vec2(-time*.2,-time*.55));float q=a*.65+b*.35;vec3 deep=mix(vec3(.10,.30,.42),vec3(.05,.09,.24),night);vec3 c=mix(deep,mix(top,mid,.5),.35+.25*smoothstep(0.,400.,D));c=mix(c,c*1.32+.02,smoothstep(.52,.54,q));c=mix(c,c*.78,smoothstep(.40,.38,q));
 vec3 v=normalize(w-cameraPosition);vec3 r=reflect(v,normalize(vec3((a-.5)*.5,1.,(b-.5)*.9)));float g=smoothstep(.986,.992,dot(r,moon))*night+smoothstep(.97,.98,dot(r,sunP))*(1.-night)*step(0.,sunP.y);c=mix(c,vec3(1.,.95,.82)*1.15,g*.9);
 float s=w.z-${(SEA-56).toFixed(1)}-sin(time*.55+w.x*.03)*2.6-n(w.xz*.12)*5.;float dock=step(350.,w.x)*step(w.x,1600.);float foam=(smoothstep(0.,.6,s)-smoothstep(1.4,2.2,s))+(smoothstep(6.,6.5,s)-smoothstep(6.9,7.8,s))*step(.35,n(p*.3+time*.1));if(dock<.5){c=mix(c,vec3(.93,.96,1.)*mix(1.,.62,night),clamp(foam,0.,1.));if(s<0.)discard;}
 gl_FragColor=vec4(fogm(c,w,cameraPosition),1.);}`});
  const g=new T.PlaneGeometry(9000,3600,1,1);g.rotateX(-Math.PI/2);const s=new T.Mesh(g,m);s.position.set(0,-2.1,SEA-90+1800);scene.add(s);return s}
