// Hand-drawn effects animation: starbursts, rings, smoke puffs, limb smears.
import * as T from 'three';
import {U,FOG} from './toon.js';
import {clamp} from './util.js';
const Q=new T.PlaneGeometry(1,1),V=new T.Vector3();
const mat=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,uniforms:{k:{value:0},t:{value:0},s:{value:0},c:{value:new T.Color()}},vertexShader:'varying vec2 v;uniform float s;void main(){v=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);float a=s*6.28;vec2 q=position.xy*length(modelMatrix[0].xyz);p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*q;p.z+=.5;gl_Position=projectionMatrix*p;}',
fragmentShader:`varying vec2 v;uniform float k,t,s;uniform vec3 c;float h(float n){return fract(sin(n*91.7+s*43.)*4375.5);}
void main(){float r=length(v),a=atan(v.y,v.x);vec4 o=vec4(0.);
 if(k<.5){float i=floor((a+3.1416)/6.2832*17.);float f=fract((a+3.1416)/6.2832*17.);float sp=(1.-abs(f-.5)*2.);float L=(.38+.62*h(i))*(.45+.55*min(t*3.,1.));float R=mix(.16,L,pow(sp,1.6))*(1.-smoothstep(.45,1.,t));float w=step(r,R*.62),m=step(r,R*.86),e=step(r,R);if(e>0.)o=vec4(mix(vec3(.10,.03,.16),mix(c,vec3(1.35),w),m),1.);}
 else if(k<1.5){float R=.42+.55*sqrt(t);float W=.035*(1.-t)*(1.-t)+.004;float d=abs(r-R);if(d<W&&h(floor(a*9.)+floor(t*8.))>t*.85)o=vec4(mix(c,vec3(1.4),step(d,W*.45)),1.);}
 else if(k<2.5){float R=0.;for(int i=0;i<7;i++){float f=float(i);vec2 p=vec2(h(f)-.5,(h(f+9.)-.4)*.7)*1.15*sqrt(t);float q=(.20+.17*h(f+3.))*(1.-t*t);R=max(R,q-length(v-p));}if(R>0.)o=vec4(mix(c*.62,c,step(.035,R+v.y*.04)),.62*(1.-t));}
 else if(k<3.5){float d=abs(v.y)*9.+abs(v.x);float d2=abs(v.x)*9.+abs(v.y);float g=min(d,d2);float z=(1.-t);if(g<z)o=vec4(mix(c,vec3(1.5),step(g,z*.5)),1.);}
 else{float i=floor(v.y*9.+t*20.);float x=abs(v.x);if(x<h(i)*(1.-t)&&h(i+7.)>.35)o=vec4(mix(c,vec3(1.3),step(h(i+3.),.4)),1.);}
 if(o.a<.02)discard;gl_FragColor=o;}`});
export class FX{
  constructor(sc){this.sc=sc;this.pool=[];for(let i=0;i<30;i++){const m=new T.Mesh(Q,mat());m.visible=false;m.frustumCulled=false;m.renderOrder=20;sc.add(m);this.pool.push({m,t:1,d:1})}this.tr=[]}
  put(kind,pos,size,col,dur=.22,vy=0){const p=this.pool.find(p=>!p.m.visible)||this.pool[0];p.m.visible=true;p.m.position.copy(pos);p.m.scale.setScalar(size);p.t=0;p.d=dur;p.vy=vy;const u=p.m.material.uniforms;u.k.value=kind;u.c.value.set(col);u.s.value=kind==2?0:Math.random();u.t.value=0;p.m.material.depthTest=kind==2}
  hit(pos,pow,col){this.put(0,pos,.50+pow*.75,col,.13+pow*.07);this.put(1,pos,.65+pow*1.05,col,.20+pow*.08);if(pow>.7)this.put(3,pos,2.0*pow,'#fff4d8',.14)}
  block(pos){this.put(1,pos,1.2,'#6ae0ff',.2);this.put(3,pos,1.2,'#b8f4ff',.14)}
  dust(pos,s=1){const x=pos.x,y=pos.y,z=pos.z,n=Math.min(5,Math.ceil(s*2));for(let i=0;i<n;i++){const a=i/n*6.283+x,r=n>1?.28*s:0;this.put(2,V.set(x+Math.sin(a)*r,y+.10+Math.random()*.08,z+Math.cos(a)*r),.45+.16*s+Math.random()*.2,'#b9aac4',.34+Math.random()*.2,.35)}}
  static(pos,s=2){this.put(4,pos,s,'#dfe8ff',.3)}
  trail(actor,bone,col,w=.22){const N=14,g=new T.BufferGeometry(),p=new Float32Array(N*6);g.setAttribute('position',new T.BufferAttribute(p,3));const u=new Float32Array(N*4);for(let i=0;i<N;i++){u[i*4]=i/(N-1);u[i*4+1]=0;u[i*4+2]=i/(N-1);u[i*4+3]=1}g.setAttribute('uv',new T.BufferAttribute(u,2));const ix=[];for(let i=0;i<N-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);
    const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{c:{value:new T.Color(col)},a:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform vec3 c;uniform float a;void main(){float w=(1.-v.x)*a;float e=abs(v.y-.5)*2.;if(e>w)discard;gl_FragColor=vec4(mix(c,vec3(1.4),step(e,w*.5)),.92);}'}));m.frustumCulled=false;m.renderOrder=5;this.sc.add(m);const t={m,actor,bone,w,pts:[],on:true,a:1};this.tr.push(t);return t}
  update(dt,cam){
    for(const p of this.pool)if(p.m.visible){p.t+=dt/p.d;p.m.position.y+=(p.vy||0)*dt;p.m.material.uniforms.t.value=Math.floor(p.t*6)/6;if(p.t>=1)p.m.visible=false}
    for(let i=this.tr.length-1;i>=0;i--){const t=this.tr[i];if(t.on)t.pts.unshift(t.actor.bone(t.bone));else t.a-=dt*7;if(t.pts.length>14||!t.on)t.pts.pop();if(t.a<=0||(!t.on&&t.pts.length<2)){this.sc.remove(t.m);t.m.geometry.dispose();t.m.material.dispose();this.tr.splice(i,1);continue}
      const P=t.m.geometry.attributes.position.array,n=t.pts.length;for(let k=0;k<14;k++){const q=t.pts[Math.min(k,n-1)],r=t.pts[Math.min(k+1,n-1)],b=k?t.pts[Math.min(k-1,n-1)]:q;V.subVectors(b,r);const X=cam.position.x-q.x,Y=cam.position.y-q.y,Z=cam.position.z-q.z;let nx=V.y*Z-V.z*Y,ny=V.z*X-V.x*Z,nz=V.x*Y-V.y*X;const l=Math.hypot(nx,ny,nz)||1;const w=t.w/l;P.set([q.x+nx*w,q.y+ny*w,q.z+nz*w,q.x-nx*w,q.y-ny*w,q.z-nz*w],k*6)}t.m.geometry.attributes.position.needsUpdate=true;t.m.material.uniforms.a.value=t.a}
  }
}
