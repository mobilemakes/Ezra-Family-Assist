// Tiny mesh kit: build props from boxes, tubes and prisms with painted vertex colours (alpha = glow).
import * as T from 'three';
import {U,FOG} from './toon.js';
const C=new T.Color(),M=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),V=new T.Vector3(),S=new T.Vector3(1,1,1),P=new T.Vector3(),N3=new T.Matrix3();
export class Kit{
  constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
  add(g,col,glow,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){E.set(rx,ry,rz);Q.setFromEuler(E);M.compose(P.set(x,y,z),Q,S.set(sx,sy,sz));N3.getNormalMatrix(M);const b=this.p.length/3,a=g.attributes.position,n=g.attributes.normal;C.set(col);for(let k=0;k<a.count;k++){V.fromBufferAttribute(a,k).applyMatrix4(M);this.p.push(V.x,V.y,V.z);V.fromBufferAttribute(n,k).applyMatrix3(N3).normalize();this.n.push(V.x,V.y,V.z);this.c.push(C.r,C.g,C.b,glow||0)}const I=g.index;if(I)for(let k=0;k<I.count;k++)this.i.push(b+I.getX(k));else for(let k=0;k<a.count;k++)this.i.push(b+k);return this}
  box(x,y,z,w,h,d,c,gl=0,rx=0,ry=0,rz=0){return this.add(BOX,c,gl,x,y,z,rx,ry,rz,w,h,d)}
  cyl(x,y,z,r,h,c,gl=0,rx=0,ry=0,rz=0,seg=10,rt=r){const k=seg+'_'+(rt/r).toFixed(2);return this.add(CY[k]??=new T.CylinderGeometry(rt/r,1,1,seg),c,gl,x,y,z,rx,ry,rz,r,h,r)}
  ball(x,y,z,r,c,gl=0,sy=1,d=1){return this.add(IC[d]??=new T.IcosahedronGeometry(1,d),c,gl,x,y,z,0,x*3,0,r,r*sy,r)}
  bar(a,b,t,c,gl=0,t2=t){const d=V.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length();const ry=Math.atan2(d.x,d.z),rx=-Math.asin(d.y/l);E.set(rx,ry,0,'YXZ');Q.setFromEuler(E);const e=new T.Euler().setFromQuaternion(Q);return this.box((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,t,t2,l,c,gl,e.x,e.y,e.z)}
  poly(pts,d,x,y,z,c,gl=0,ry=0){const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return this.add(g,c,gl,x,y,z,0,ry,0)}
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
return smoothstep(.35,.5,getShadowMask());
#else
return 1.;
#endif
}
vec3 cel(vec3 c,vec3 n,float s){float l=dot(n,sun);return c*mix(shC,sunC,smoothstep(.02,.06,l)*s)*(n.y>.6?1.04:1.);}`;
export const lu=()=>({...T.UniformsUtils.clone(T.UniformsLib.lights),sun:U.sun,sunC:U.sunC,shC:U.shC,night:U.night,time:U.time,fogC:U.fogC,fogC2:U.fogC2,fogD:U.fogD});
export const LG={value:null};
export function solid(o={}){return new T.ShaderMaterial({lights:true,side:o.side??T.FrontSide,transparent:!!o.trans,depthWrite:!o.trans,uniforms:{...lu(),sway:{value:o.sway||0},tile:{value:o.tile||0},lamp:{value:1},gT:LG},vertexColors:false,vertexShader:`attribute vec4 color;varying vec4 vC;varying vec3 vN,vW,vL;uniform float time,sway;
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
vN=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz);}`,fragmentShader:LIT+`varying vec4 vC;varying vec3 vN,vW,vL;uniform float tile,lamp;uniform sampler2D gT;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=vC.rgb;if(tile>0.){float w=fract(vL.x*tile);c*=w<.16?.62:w<.5?1.08:.95;}
vec3 o=cel(c,n,shm());vec3 L=texture2D(gT,(vW.xz+n.xz*1.5+2000.)/4000.,1.).rgb;o+=c*L*night*.85*smoothstep(16.,2.,vW.y);float g=vC.a*mix(.45,1.,night)*lamp;o=mix(o,c*(1.+.75*g),g);gl_FragColor=vec4(fogm(o,vW,cameraPosition),${o.trans?'.35*vC.a*night':'1.'});}`})}
