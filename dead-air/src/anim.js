// Motion library: real motion capture retargeted to the cast. Pose = 22 joint quaternions + hip position.
import {loadData} from './util.js';
import * as T from 'three';
export const CL={};export let BN=[];
const Q=new T.Quaternion(),Q2=new T.Quaternion(),E=new T.Euler();
export async function loadMotion(){
  const [j,b]=await Promise.all([fetch('anim/motion.json').then(r=>r.json()),loadData('anim/motion.data.json')]);
  BN=j.bones;for(const [n,c] of Object.entries(j.clips)){c.q=new Int16Array(b,c.o,c.n*88);c.h=new Int16Array(b,c.o+c.n*176,c.n*3);c.name=n;CL[n]=c}
}
export class Pose{
  constructor(){this.q=new Float32Array(88);this.h=new Float32Array(3);for(let i=3;i<88;i+=4)this.q[i]=1;this.h[1]=1}
  copy(p){this.q.set(p.q);this.h.set(p.h);return this}
  sample(n,t){const c=CL[n];let a=Math.floor(t),f=t-a,b;if(c.loop){a=((a%c.n)+c.n)%c.n;b=(a+1)%c.n}else{if(a>=c.n-1){a=c.n-1;f=0}if(a<0){a=0;f=0}b=Math.min(a+1,c.n-1)}
    const q=c.q,o=this.q,A=a*88,B=b*88;
    for(let i=0;i<88;i+=4){let x=q[A+i],y=q[A+i+1],z=q[A+i+2],w=q[A+i+3],X=q[B+i],Y=q[B+i+1],Z=q[B+i+2],W=q[B+i+3];const s=x*X+y*Y+z*Z+w*W<0?-1:1;
      x+=(X*s-x)*f;y+=(Y*s-y)*f;z+=(Z*s-z)*f;w+=(W*s-w)*f;const l=1/Math.sqrt(x*x+y*y+z*z+w*w);o[i]=x*l;o[i+1]=y*l;o[i+2]=z*l;o[i+3]=w*l}
    for(let i=0;i<3;i++)this.h[i]=(c.h[a*3+i]+(c.h[b*3+i]-c.h[a*3+i])*f)/8000;return this}
  // blend toward p by k; lo/hi masks let legs and torso play different clips
  mix(p,k,kLeg=k){const o=this.q,b=p.q;for(let j=0;j<22;j++){const w=(j==0||j>=14)?kLeg:k;if(w<=0)continue;const i=j*4;const s=o[i]*b[i]+o[i+1]*b[i+1]+o[i+2]*b[i+2]+o[i+3]*b[i+3]<0?-1:1;let x=o[i]+(b[i]*s-o[i])*w,y=o[i+1]+(b[i+1]*s-o[i+1])*w,z=o[i+2]+(b[i+2]*s-o[i+2])*w,v=o[i+3]+(b[i+3]*s-o[i+3])*w;const l=1/Math.sqrt(x*x+y*y+z*z+v*v);o[i]=x*l;o[i+1]=y*l;o[i+2]=z*l;o[i+3]=v*l}
    for(let i=0;i<3;i++)this.h[i]+=(p.h[i]-this.h[i])*kLeg;return this}
  // post-rotate a joint in its parent's space (hit reactions, look-at, breathing)
  rot(n,x,y,z){const j=BN.indexOf(n)*4;E.set(x,y,z);Q.setFromEuler(E);Q2.fromArray(this.q,j);Q2.premultiply(Q);Q2.toArray(this.q,j);return this}
  apply(f,xz=true){const B=f.bones;for(let j=0;j<22;j++)B[BN[j]].quaternion.fromArray(this.q,j*4);const r=f.hipY;B.hips.position.set(xz?this.h[0]*r:0,this.h[1]*r,xz?this.h[2]*r:0)}
}
