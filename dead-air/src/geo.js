// Tiny mesh kit: build props from boxes, tubes and prisms with painted vertex colours (alpha = glow).
import * as T from 'three';
import {U,FOG,DYN} from './toon.js';
const C=new T.Color(),M=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),V=new T.Vector3(),S=new T.Vector3(1,1,1),P=new T.Vector3(),N3=new T.Matrix3();
export class Kit{
  constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
  add(g,col,glow,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){E.set(rx,ry,rz);Q.setFromEuler(E);M.compose(P.set(x,y,z),Q,S.set(sx,sy,sz));N3.getNormalMatrix(M);const b=this.p.length/3,a=g.attributes.position,n=g.attributes.normal;C.set(col);for(let k=0;k<a.count;k++){V.fromBufferAttribute(a,k).applyMatrix4(M);this.p.push(V.x,V.y,V.z);V.fromBufferAttribute(n,k).applyMatrix3(N3).normalize();this.n.push(V.x,V.y,V.z);this.c.push(C.r,C.g,C.b,glow||0)}const I=g.index;if(I)for(let k=0;k<I.count;k++)this.i.push(b+I.getX(k));else for(let k=0;k<a.count;k++)this.i.push(b+k);return this}
  box(x,y,z,w,h,d,c,gl=0,rx=0,ry=0,rz=0){return this.add(BOX,c,gl,x,y,z,rx,ry,rz,w,h,d)}
  cyl(x,y,z,r,h,c,gl=0,rx=0,ry=0,rz=0,seg=10,rt=r){const k=seg+'_'+(rt/r).toFixed(2);return this.add(CY[k]??=new T.CylinderGeometry(rt/r,1,1,seg),c,gl,x,y,z,rx,ry,rz,r,h,r)}
  ball(x,y,z,r,c,gl=0,sy=1,d=1){return this.add(IC[d]??=new T.IcosahedronGeometry(1,d),c,gl,x,y,z,0,x*3,0,r,r*sy,r)}
  bar(a,b,t,c,gl=0,t2=t){const d=V.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length();const ry=Math.atan2(d.x,d.z),rx=-Math.asin(d.y/l);E.set(rx,ry,0,'YXZ');Q.setFromEuler(E);const e=new T.Euler().setFromQuaternion(Q);return this.box((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,t,t2,l,c,gl,e.x,e.y,e.z)}
  poly(pts,d,x,y,z,c,gl=0,ry=0){const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return this.add(g,c,gl,x,y,z,0,ry,0)}
  // a smooth body pulled through rounded sections: st=[[z, halfWidth, y0, y1], ...], col(z,angle)->[colour,alpha]
  loft(st,col,x=0,y=0,z=0,ry=0,m=20,pw=.42){const n=st.length,pos=[],ix=[],cl=[];const f=(v)=>Math.sign(v)*Math.pow(Math.abs(v),pw);for(let i=0;i<n;i++){const[a,w,y0,y1]=st[i];for(let j=0;j<=m;j++){const t=j/m*Math.PI*2;pos.push(w*f(Math.cos(t)),(y0+y1)/2+(y1-y0)/2*f(Math.sin(t)),a);cl.push(col(a,t))}}
    for(let i=0;i<n-1;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;ix.push(a,a+1,b,b,a+1,b+1)}
    const cap=(i,fl)=>{const b=pos.length/3,[a,w,y0,y1]=st[i];pos.push(0,(y0+y1)/2,a);cl.push(col(a,0));for(let j=0;j<=m;j++){const o=(i*(m+1)+j)*3;pos.push(pos[o],pos[o+1],pos[o+2]);cl.push(cl[i*(m+1)+j])}for(let j=0;j<m;j++)fl?ix.push(b,b+j+2,b+j+1):ix.push(b,b+j+1,b+j+2)};cap(0,1);cap(n-1,0);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const b=this.c.length;this.add(g,'#fff',0,x,y,z,0,ry,0);cl.forEach(([c,a],i)=>{C.set(c);this.c.splice(b+i*4,4,C.r,C.g,C.b,a||0)});return this}
  // foliage: many small clumps whose normals all point away from the crown, so light falls across it as one soft mass
  crown(x,y,z,r,sy,n,c,seed=1,det=1){let q=seed;const R=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){const u=R()*2-1,t=R()*6.283,k=Math.sqrt(1-u*u),d=r*(.45+.42*R()),b=this.n.length;const px=x+k*Math.cos(t)*d,py=y+u*d*sy,pz=z+k*Math.sin(t)*d;this.ball(px,py,pz,r*(.34+R()*.2),c,0,.85,det);for(let j=b;j<this.n.length;j+=3){let ax=this.p[j]-x,ay=(this.p[j+1]-y)/sy+r*.25,az=this.p[j+2]-z;const l=Math.hypot(ax,ay,az)||1;const m=.62;ax=ax/l*m+this.n[j]*(1-m);ay=ay/l*m+this.n[j+1]*(1-m);az=az/l*m+this.n[j+2]*(1-m);const h=Math.hypot(ax,ay,az)||1;this.n[j]=ax/h;this.n[j+1]=ay/h;this.n[j+2]=az/h}}return this}
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,4));g.setIndex(this.i);g.computeBoundingSphere();return g}
}
const BOX=new T.BoxGeometry(1,1,1),CY={},IC={};
export const LIT=`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec3 sun,sunC,shC;uniform float night,time;${FOG}
float shm(){
#ifdef USE_SHADOWMAP
return smoothstep(.22,.62,getShadowMask());
#else
return 1.;
#endif
}
vec3 cel(vec3 c,vec3 n,float s){float l=dot(n,sun);return c*mix(shC,sunC,smoothstep(.02,.06,l)*s)*(n.y>.6?1.04:1.);}`;
export const lu=()=>({...T.UniformsUtils.clone(T.UniformsLib.lights),...DYN,sun:U.sun,sunC:U.sunC,shC:U.shC,night:U.night,time:U.time,fogC:U.fogC,fogC2:U.fogC2,fogD:U.fogD});
export const LG=U.gT;
export function solid(o={}){return new T.ShaderMaterial({lights:true,side:o.side??T.FrontSide,transparent:!!o.trans,depthWrite:!o.trans,uniforms:{...lu(),sway:{value:o.sway||0},tile:{value:o.tile||0},lamp:{value:1},gT:LG,leaf:{value:o.leaf||0}},vertexColors:false,vertexShader:`attribute vec4 color;varying vec4 vC;varying vec3 vN,vW,vL;uniform float time,sway;
#include <common>
#include <shadowmap_pars_vertex>
void main(){vC=color;vL=position;
#ifdef USE_INSTANCING_COLOR
if(min(color.r,min(color.g,color.b))>.985)vC.rgb=instanceColor;
#endif
vec3 objectNormal=normal;
#include <defaultnormal_vertex>
vec3 transformed=position;
#ifdef USE_INSTANCING
if(sway>0.)transformed.x+=sin(time*1.6+instanceMatrix[3].x+instanceMatrix[3].z)*position.y*position.y*sway;
#endif
vec4 worldPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
worldPosition=instanceMatrix*worldPosition;
#endif
worldPosition=modelMatrix*worldPosition;vW=worldPosition.xyz;gl_Position=projectionMatrix*viewMatrix*worldPosition;
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
#include <shadowmap_vertex>
#endif
vN=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz);}`,fragmentShader:LIT+`varying vec4 vC;varying vec3 vN,vW,vL;uniform float tile,lamp,leaf;uniform sampler2D gT;
float hh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)+.1);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=vC.rgb;if(tile>0.){float w=fract(vL.x*tile);c*=w<.16?.62:w<.5?1.08:.95;}
float gls=clamp(-vC.a,0.,1.);vec3 v=normalize(cameraPosition-vW);float D=distance(cameraPosition,vW);
if(leaf>0.&&vL.y>leaf){float k=vn(vL*9.+vW.x*.3),k2=vn(vL*3.4);float fr=max(dot(n,v),0.);if(D<70.&&fr<.34&&k<.52)discard;float hl=smoothstep(-.3,.9,n.y+(k-.5)*1.5);c*=mix(.72,1.42,smoothstep(.38,.62,hl*.7+k2*.3));c=mix(c,c*vec3(1.25,1.12,.7),step(.66,k)*step(.55,hl));c=c*1.35+vec3(.02,.05,.02);}
vec3 o=cel(c,n,shm());o+=dyn(vW,n)*c;vec3 L=texture2D(gT,(vW.xz+n.xz*1.5+2000.)/4000.,1.).rgb;o+=c*L*night*(leaf>0.?1.7:.85)*smoothstep(16.,2.,vW.y);if(gls>0.){vec3 r=reflect(-v,n);float fr=pow(1.-max(dot(n,v),0.),3.);vec3 env=mix(fogC2*.7,mix(fogC2,sunC,.35),smoothstep(-.05,.5,r.y));env=mix(env,vec3(1.),smoothstep(.86,.9,r.y)*.25);vec3 L2=texture2D(gT,(vW.xz+r.xz*7.+2000.)/4000.,1.5).rgb;env+=L2*night*(1.-smoothstep(.0,.6,abs(r.y-.15)))*1.5;o=mix(o,env,gls*(.16+.62*fr));o+=sunC*smoothstep(.955,.975,dot(r,sun))*gls*.6;}
float g=max(vC.a,0.)*mix(.45,1.,night)*lamp;o=mix(o,c*(1.+.75*g),g);gl_FragColor=vec4(fogm(o,vW,cameraPosition),${o.trans?'.35*max(vC.a,0.)*night':'1.'});}`})}
