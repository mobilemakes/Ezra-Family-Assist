// People. They keep to pavements and crossings, arrive and leave out of sight, and any of them can be fought.
import * as T from 'three';
import {Actor} from './actor.js';
import {loadChar} from './chars.js';
import {avenue,roadHalf,district,heightAt,free,urban,collide,world,cellAt} from './layout.js';
import {clamp,wrapA,pick,damp} from './util.js';
import {FN,FF,TALK} from './script.js';
const K={neon:['salary','office','youth','aero','punk','boxer','youth','office','punk'],old:['karate','punk','youth','salary','aloha','boxer'],office:['salary','office','boxer','salary','office','karate'],apt:['youth','office','aero','salary','punk'],dock:['boxer','aloha','punk','karate'],beach:['aloha','aero','youth','boxer'],field:['karate','youth','aloha','boxer'],mount:['karate','karate','aero','boxer']};
const G={salary:'walk_quick',office:'walk_f',youth:'walk',aero:'walk_f',punk:'walk_cool',boxer:'walk_macho',karate:'walk',aloha:'walk_cool'};
export const FIGHTER=new Set(['punk','boxer','karate','aero']);
export const TITLE={punk:'Street punk',boxer:'Boxer',karate:'Karateka',aero:'Aerobics star',salary:'Salaryman',office:'Office worker',aloha:'Beach bum',youth:'Skater'};
const F=new T.Frustum(),M=new T.Matrix4(),SP=new T.Sphere(new T.Vector3(),1.6);
export class Crowd{
  constructor(sc,q){this.sc=sc;this.q=q;this.L=[];this.t=0;this.kinds={};this.max=q.low?13:26;this.fill=.8;this.used=0}
  async load(k){return this.kinds[k]??=await loadChar(k)}
  node(x,z){const f=v=>{const i=Math.round(v/100),s=Math.sign(v-i*100)||1;return[i,s]};return{x:f(x),z:f(z)}}
  xy(n){return[n.x[0]*100+n.x[1]*(roadHalf(n.x[0])+1.9),n.z[0]*100+n.z[1]*(roadHalf(n.z[0])+1.9)]}
  next(n,from){const o=[];for(const ax of['x','z'])for(const d of[-1,1]){const[i,s]=n[ax],m={x:n.x,z:n.z};const cross=s!=d;m[ax]=cross?[i,d]:[i+d,-d];if(from&&m.x+''==from.x+''&&m.z+''==from.z+'')continue;const[X,Z]=this.xy(m);const D=district(Math.floor(X/100),Math.floor(Z/100));if(!urban(D)||Z>1300)continue;o.push([m,cross?.28:1,cross])}if(!o.length)return null;let r=Math.random()*o.reduce((a,b)=>a+b[1],0);for(const e of o)if((r-=e[1])<=0)return e;return o[0]}
  seen(x,y,z,cam){SP.center.set(x,y+1,z);return F.intersectsSphere(SP)}
  async spawn(p,cam){if(this.busy)return;this.busy=true;try{
    const A=Math.random()*6.283,r=this.fill>0?9+Math.random()*50:38+Math.random()*44;let x=p.x+Math.sin(A)*r,z=p.z+Math.cos(A)*r,n=null,pv=null;const d0=district(Math.floor(x/100),Math.floor(z/100));if(d0=='sea'||Math.abs(x)>1950)return;let idle=false;
    if(urban(d0)&&z<1296&&!(d0=='pier'&&Math.random()<.5)){const a=this.node(x,z);if(Math.random()<.22){idle=true;[x,z]=this.xy(a);const s=Math.random()<.5;if(s)x=a.x[0]*100+a.x[1]*(roadHalf(a.x[0])+2.8),z+=Math.random()*20*a.z[1];else z=a.z[0]*100+a.z[1]*(roadHalf(a.z[0])+2.2),x+=(7+Math.random()*16)*a.x[1]}else{const e=this.next(a);if(!e||e[2])return;const u=Math.random(),q=this.xy(a),w=this.xy(e[0]);x=q[0]+(w[0]-q[0])*u;z=q[1]+(w[1]-q[1])*u;n=e[0];pv=a}}
    else{idle=true;if(d0=='mount'){x=(Math.random()-.5)*7;z=clamp(z,-1690,-1160)}if(z>1438)z=1425-Math.random()*70;if(!free(x,z,1))return}
    F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const y=heightAt(x,z);if(this.fill<=0){if(this.seen(x,y,z,cam)&&Math.hypot(x-p.x,z-p.z)<74)return;if(Math.hypot(x-p.x,z-p.z)<26)return}else if(Math.hypot(x-p.x,z-p.z)<6)return;for(const e of this.L)if(Math.hypot(e.a.pos.x-x,e.a.pos.z-z)<5)return;
    let kind=pick(K[d0]||K[{plaza:'neon',court:'neon',lot:'old',home:'old',pier:'dock',tower:'office'}[d0]]||K.neon,Math.random());const same=this.L.filter(e=>e.kind==kind).length;if(same>2)return;const D=await this.load(kind);if(this.off)return;
    this.add(kind,D,x,y,z,{next:n,prev:pv,idle})}finally{this.busy=false}}
  add(kind,D,x,y,z,o={}){const a=new Actor(D,{fps:this.fps??0,gait:G[kind]||'walk',shadow:!this.q.low||undefined});a.pos.set(x,y,z);a.lastPos.copy(a.pos);a.setYaw(o.yaw??Math.random()*6.28);if(o.idle)a.idle=Math.random()<.5?'idle':'idle2';this.sc.add(a.root);const f=a.f.sex=='f';const e={a,kind,name:pick(f?FF:FN,Math.random()),fighter:FIGHTER.has(kind),v:kind=='salary'?1.75:1.35+Math.random()*.3,mood:0,...o};this.L.push(e);return e}
  drop(e){this.L.splice(this.L.indexOf(e),1);e.a.dispose(this.sc)}
  clear(){this.fill=.8;for(const e of[...this.L])this.drop(e)}
  near(p,yaw,r=2.9){let b=null,s=9;for(const e of this.L){if(e.busy||e.down)continue;const dx=e.a.pos.x-p.x,dz=e.a.pos.z-p.z,d=Math.hypot(dx,dz);if(d>r)continue;const k=d+Math.abs(wrapA(Math.atan2(dx,dz)-yaw))*.8;if(k<s){s=k;b=e}}return b}
  update(dt,p,cam,o={}){this.t-=dt;if(!o.frozen&&this.fill>0){this.fill-=dt;this.t=0}if(!o.frozen&&this.t<=0&&this.L.length<(o.max??this.max)){this.t=.12;this.spawn(p,cam)}
    F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    for(const e of[...this.L]){const a=e.a,dx=a.pos.x-p.x,dz=a.pos.z-p.z,d=Math.hypot(dx,dz);const vis=this.seen(a.pos.x,a.pos.y,a.pos.z,cam);if(!e.keep&&!e.busy&&(d>125||d>88&&!vis)){this.drop(e);continue}
      a.root.visible=vis||d<6;const near=d<26;for(const l of a.f.lines)l.visible=near;for(const m of a.f.meshes)m.castShadow=d<17;if(e.busy)continue;a.speed=0;
      if(e.down){e.down-=dt;if(e.down<=0){e.down=0;a.custom=null;a.play('getup',{rate:1.5,from:14,fade:.2})}}
      else if(!a.act&&e.next&&!o.frozen){const[X,Z]=this.xy(e.next),gx=X-a.pos.x,gz=Z-a.pos.z,g=Math.hypot(gx,gz);if(g<.5){const n=this.next(e.next,e.prev);if(n){e.prev=e.next;e.next=n[0]}else{const t=e.prev;e.prev=e.next;e.next=t}}
        let v=e.v;const wt=Math.atan2(gx,gz);if(d<1.7&&Math.abs(wrapA(Math.atan2(-dx,-dz)-wt))<.9)v=0;for(const q of this.L)if(q!==e&&!q.down){const qx=q.a.pos.x-a.pos.x,qz=q.a.pos.z-a.pos.z,qd=Math.hypot(qx,qz);if(qd<1.3&&Math.abs(wrapA(Math.atan2(qx,qz)-wt))<.7&&e.a.pos.x+e.a.pos.z<q.a.pos.x+q.a.pos.z)v=0}
        if(v){a.setYaw(a.yaw+wrapA(wt-a.yaw)*Math.min(1,dt*7));a.pos.x+=Math.sin(wt)*v*dt;a.pos.z+=Math.cos(wt)*v*dt;a.speed=v}}
      a.pos.y=heightAt(a.pos.x,a.pos.z);a.look=d<6.5&&!e.down?o.head:null;
      if((e.idle||e.fighter&&d<3)&&d<4.5&&!e.next&&!e.down)a.setYaw(a.yaw+wrapA(Math.atan2(-dx,-dz)-a.yaw)*Math.min(1,dt*2.4));
      if(vis||d<20)a.update(dt)}}
}
export const talkLine=(e,post)=>pick(post?TALK.day:TALK[e.fighter?'fighter':e.kind]||TALK.fighter,Math.random());
