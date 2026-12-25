// Loads baked characters: quantised mesh + painted cel atlas, builds a skinned figure.
import {loadData} from './util.js';
import * as T from 'three';
import {toon,outline} from './toon.js';
const cache={};
const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
// atlas scale: the main cast keeps full detail, passers-by share a smaller one
const CROWD=new Set(['punk','boxer','karate','aero','salary','office','aloha','youth']);export const TEX={hero:1,crowd:.75};
export async function loadChar(n){
  return cache[n]??=(async()=>{
    const [h,b,im]=await Promise.all([fetch(`chars/${n}.json`).then(r=>r.json()),loadData(`chars/${n}.data.json`),img(`chars/${n}.webp`)]);
    let src=im;const k=CROWD.has(n)?TEX.crowd:TEX.hero;if(k<1){const c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);src=c}
    const map=new T.Texture(src);map.flipY=false;map.colorSpace=T.NoColorSpace;map.anisotropy=8;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
    const G={};
    for(const [g,m] of Object.entries(h.meshes)){
      const geo=new T.BufferGeometry(),A=(C,[o,c])=>new C(b,o,c);
      const q=A(Int16Array,m.pos),p=new Float32Array(q.length),s=m.scale/32767;for(let i=0;i<q.length;i++)p[i]=q[i]*s;
      const nn=A(Int8Array,m.nrm),nr=new Float32Array(m.n*3),ol=new Float32Array(m.n);for(let i=0;i<m.n;i++){nr[i*3]=nn[i*4]/127;nr[i*3+1]=nn[i*4+1]/127;nr[i*3+2]=nn[i*4+2]/127;ol[i]=nn[i*4+3]/127}
      geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('normal',new T.BufferAttribute(nr,3));geo.setAttribute('ol',new T.BufferAttribute(ol,1));
      geo.setAttribute('uv',new T.BufferAttribute(A(Uint16Array,m.uv),2,true));geo.setAttribute('skinIndex',new T.BufferAttribute(A(Uint8Array,m.j),4));geo.setAttribute('skinWeight',new T.BufferAttribute(A(Uint8Array,m.w),4,true));
      geo.setIndex(new T.BufferAttribute(A(Uint16Array,m.idx),1));
      if(m.mor){geo.morphAttributes.position=m.mor.map(r=>{const d=A(Int16Array,r),f=new Float32Array(d.length);for(let i=0;i<d.length;i++)f[i]=d[i]*.08/32767;return new T.BufferAttribute(f,3)});geo.morphTargetsRelative=true}
      geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.2);G[g]=geo;
    }
    return {h,G,map};
  })();
}
export class Figure{
  constructor(d,o={}){
    this.d=d;this.root=new T.Group();this.bones={};this.rest={};const L=[],P=d.h.bones;
    P.forEach(([n,p,w],i)=>{const b=new T.Bone();b.name=n;L.push(b);this.bones[n]=b;if(p>=0){L[p].add(b);const q=P[p][2];b.position.set(w[0]-q[0],w[1]-q[1],w[2]-q[2])}else b.position.set(...w);this.rest[n]=b.position.clone()});
    this.root.add(L[0]);this.root.updateMatrixWorld(true);this.skel=new T.Skeleton(L);this.meshes=[];this.mats=[];this.lines=[];
    for(const [g,geo] of Object.entries(d.G)){
      const m=toon(d.map,{tv:d.h.name=='producer',side:T.DoubleSide});const s=new T.SkinnedMesh(geo,m);s.bind(this.skel,new T.Matrix4());s.castShadow=o.shadow??true;s.receiveShadow=g=='body';s.boundingSphere=geo.boundingSphere.clone();this.root.add(s);this.meshes.push(s);this.mats.push(m);
      if(o.line!==false){const lm=outline(d.map,o.lw);const l=new T.SkinnedMesh(geo,lm);l.bind(this.skel,new T.Matrix4());l.boundingSphere=geo.boundingSphere.clone();l.renderOrder=1;this.root.add(l);this.lines.push(l);if(s.morphTargetInfluences)l.morphTargetInfluences=s.morphTargetInfluences}
      if(g=='face')this.face=s;
    }
    this.hipY=P[0][2][1];this.height=d.h.height;this.sex=d.h.sex;
    this.m={};d.h.morphs.forEach((n,i)=>this.m[n]=i);
  }
  morph(n,v){if(this.face)this.face.morphTargetInfluences[this.m[n]]=v}
  flash(v){for(const m of this.mats)m.uniforms.flash.value=v}
  ghost(v){for(const m of this.mats)m.uniforms.ghost.value=v;for(const l of this.lines)l.material.uniforms.ghost.value=v}
  aura(v,c){for(const l of this.lines){l.material.uniforms.glow.value=v;if(c)l.material.uniforms.gc.value.set(c)}}
}
