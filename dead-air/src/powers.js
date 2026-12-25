// The powers. Ren hears the dead channel, so he can pull it out of the air; each champion he frees teaches him another.
import * as T from 'three';
import {ORB,FLAME,RING,CRACK,SLASH,GLOW,SPARK,GUST} from './pfx.js';
import {clamp,lerp,ss} from './util.js';
import {free,heightAt} from './layout.js';
const V=new T.Vector3(),W=new T.Vector3(),H=new T.Vector3();
const chest=(a,k=.62)=>H.set(a.pos.x,a.pos.y+a.f.height*k,a.pos.z);
const fwd=(a,d,y=0)=>V.set(a.pos.x+Math.sin(a.yaw)*d,a.pos.y+y,a.pos.z+Math.cos(a.yaw)*d);
const clip=(f,name,at)=>{f.a.cross(.07);f.a.custom=p=>{p.sample(name,at(f.t));p.h[0]=p.h[2]=0}};
// clip time that winds up slowly, then snaps through the strike
const strike=(c0,hit,end,st,len)=>t=>t<st?lerp(c0,hit-5,ss(0,st,t)):t<st+4?lerp(hit-5,hit,(t-st)/4):lerp(hit,end,ss(0,1,(t-st-4)/len));
export const POW={
  wire:{key:1,n:'Live Wire',j:'電光',col:'#5ae4ff',c2:'#ffffff',cost:25,end:44,how:'a bolt from the dead channel that shocks whoever it hits',
    start(F,f){clip(f,'cross',strike(2,10,18,16,22));F.g.sfx.charge(.5)},
    tick(F,f,o,t){const P=F.g.pfx,h=f.a.bone('rightHand');
      if(t==1)f.orb=P.put(ORB,h,.25,{col:this.col,dur:0});
      if(f.orb){f.orb.m.position.copy(h);const s=.25+.55*clamp(t/18);f.orb.m.scale.set(s,s,s);P.light(0,h,this.col,7,.2,.9);if(t%4==0)P.put(SPARK,h,.9,{col:this.col,dur:.25})}
      if(t==20){P.free(f.orb);f.orb=null;F.shoot(f,{x:h.x,y:h.y,z:h.z,sp:14,r:.62,size:1.05,col:this.col,m:{dmg:15,p:.75,lv:'mid',hs:46,bs:16,kb:1.2,shock:1}});P.put(GLOW,h,2.6,{col:this.col,dur:.22});P.put(RING,h,1.5,{col:this.col,dur:.25});F.shake=Math.max(F.shake,.08);F.g.sfx.zap(1)}},
    stop(F,f){F.g.pfx.free(f.orb);f.orb=null},
    world(g){const p=g.player,s=fwd(p,.7,1.35).clone();g.pfx.put(GLOW,s,2.4,{col:this.col,dur:.2});g.sfx.zap(1);p.play('cross',{from:5,rate:1.5,fade:.06});(g.shots??=[]).push({x:s.x,y:s.y,z:s.z,dx:Math.sin(p.yaw),dz:Math.cos(p.yaw),t:0,fx:g.pfx.put(ORB,s,1.05,{col:this.col,dur:0})})}},
  blaze:{key:2,from:'goro',n:'Yanagi Charge',j:'柳町特攻',col:'#ff5a1e',c2:'#ffc23a',cost:35,end:50,how:'a burning rush that carries your fist across the lot',
    start(F,f){clip(f,'lunge',strike(1,13,24,14,26));F.g.sfx.charge(.4);f.hitp=false},
    tick(F,f,o,t){const P=F.g.pfx,a=f.a;
      if(t<34&&t%2==0){P.put(FLAME,V.set(a.pos.x+(Math.random()-.5)*.3,a.pos.y+.75,a.pos.z+(Math.random()-.5)*.3),1.0,{sy:1.55,mode:1,col:this.col,c2:this.c2,dur:.32,pull:-.25});P.light(0,chest(a),this.col,9,.25,1.1)}
      if(t==10)F.g.sfx.fire(1);
      const D=f.reach('lunge').d;f.vx=0;if(t>=12&&t<30&&!f.hitp){const d=F.dist();if(d>D+.1)f.rush=Math.min(15,(d-D)*60);if(t%3==0){const y=heightAt(a.pos.x,a.pos.z);P.put(FLAME,V.set(a.pos.x,y+.45,a.pos.z),1.1,{sy:1.1,mode:1,col:this.col,c2:this.c2,dur:.75});P.ground(CRACK,a.pos.x,y,a.pos.z,1.8,{col:this.col,dur:.9})}}else f.rush=0;
      if(t>=17&&t<32&&!f.hitp&&F.dist()<D+.5){f.hitp=true;f.rush=0;const at=a.bone('rightHand').clone();for(let i=0;i<7;i++)P.put(FLAME,V.copy(at).add(W.set((Math.random()-.5)*.9,(Math.random()-.3)*.9,(Math.random()-.5)*.9)),0.8+Math.random()*.6,{sy:1.4,mode:1,col:this.col,c2:this.c2,dur:.3+Math.random()*.25});P.put(RING,at,2.3,{col:this.col,dur:.35});P.put(SPARK,at,3.6,{col:'#ffd060',dur:.55});F.g.sfx.fire(1.3);F.connect(f,o,{dmg:23,p:1,lv:'mid',hs:34,bs:18,kb:6.5,kd:1,gb:.35,burn:this},at)}},
    stop(F,f){f.rush=0},
    world(g){g.dash={t:0,d:.5,v:27,k:this};g.sfx.fire(1);g.player.cross(.08);g.player.custom=p=>{p.sample('lunge',12);p.h[0]=p.h[2]=0}}},
  noct:{key:3,from:'velvet',n:'Noctiluca Spin',j:'夜光旋風',col:'#ff4ab4',c2:'#6af0ff',cost:35,end:62,how:'a ring of neon that hits all round you and lifts',
    start(F,f){clip(f,'spin',t=>lerp(3,50,ss(0,1,(t-4)/54)));F.g.sfx.charge(.7);f.hn=0},
    tick(F,f,o,t){const P=F.g.pfx,a=f.a;P.light(0,chest(a),t%16<8?this.col:this.c2,8,.2,.9);
      f.rush=t<28&&F.dist()>1.5?Math.min(17,(F.dist()-1.3)*26):0;
      if([12,20,28].includes(t)){const i=(t-12)/8;P.put(SLASH,chest(a,.46+i*.10),4.3+i*.5,{mode:2,rx:-Math.PI/2+(i-1)*.22,ry:(i-1)*.3,col:i%2?this.c2:this.col,c2:i%2?this.col:this.c2,dur:.42,amt:6.2,s:Math.random()});P.put(SPARK,chest(a),4,{col:i%2?this.c2:this.col,dur:.5});F.g.sfx.wave(.6+i*.25);
        if(F.dist()<2.55)F.connect(f,o,i==2?{dmg:11,p:.95,lv:'mid',hs:40,bs:16,kb:2.2,up:7,gb:.2}:{dmg:6,p:.45,lv:'mid',hs:26,bs:12,kb:-.9},o.a.bone('chest').clone())}
      if(t==9){const y=a.pos.y;P.ground(RING,a.pos.x,y,a.pos.z,6,{col:this.col,dur:.6});P.ground(RING,a.pos.x,y,a.pos.z,4.4,{col:this.c2,dur:.75})}},
    world(g){g.leap?.(11.5);const p=g.player;g.sfx.wave(1);g.pfx.ground(RING,p.pos.x,p.pos.y,p.pos.z,7,{col:this.col,dur:.6});g.pfx.put(SLASH,chest(p,.4),4,{mode:2,rx:-Math.PI/2,col:this.col,c2:this.c2,dur:.5});g.trail={t:0,d:1.4,k:this}}},
  quake:{key:4,from:'iwao',n:'Pier Nine Hammer',j:'九番槌',col:'#ffb03a',c2:'#fff0b0',cost:35,end:64,how:'a blow to the ground that rips the road up in a line; guarding will not save them',
    start(F,f){clip(f,'over',strike(1,10,18,20,32));F.g.sfx.charge(.25);f.wv=null},
    tick(F,f,o,t){const P=F.g.pfx,a=f.a;if(t<20&&t%3==0)P.put(SPARK,a.bone('rightHand'),1,{col:this.col,dur:.3});
      if(t==24){f.wv={d:.7,x:a.pos.x,z:a.pos.z,s:Math.sin(a.yaw),c:Math.cos(a.yaw),hit:false};const q=fwd(a,.75),y=heightAt(q.x,q.z);P.ground(CRACK,q.x,y,q.z,6.5,{col:this.col,dur:1.3});P.ground(RING,q.x,y,q.z,6,{col:this.c2,dur:.5});F.g.fx.dust(q,2);F.shake=.34;F.stop=5;F.g.sfx.quake(1);P.light(1,fwd(a,1,.6),this.col,11,.5,1.2)}
      const w=f.wv;if(w&&w.d<8.4){w.d+=.27;w.n=(w.n||0)+1;const X=w.x+w.s*w.d,Z=w.z+w.c*w.d,y=heightAt(X,Z);if(!free(X,Z,.2)){w.d=99;return}if(w.n%2==0){for(let i=-1;i<2;i++)P.rock(X+w.c*i*.42+(Math.random()-.5)*.2,y-.05,Z-w.s*i*.42,(i?.7:1.25)+Math.random()*.4);P.ground(CRACK,X,y,Z,2.2,{col:this.col,dur:.9});F.shake=Math.max(F.shake,.12);if(w.n%4==0)F.g.fx.dust(V.set(X,y,Z),1.4)}
        if(!w.hit&&Math.hypot(o.a.pos.x-X,o.a.pos.z-Z)<.8&&o.a.pos.y<o.gy+.5){w.hit=true;F.connect(f,o,{dmg:20,p:1,lv:'low',hs:40,bs:18,kb:1.6,up:8.2,ub:1},o.a.bone('leftFoot').clone())}}},
    world(g){const p=g.player;p.play('over',{from:4,rate:1.3,fade:.06});g.after(.22,()=>{const y=p.pos.y;const q=fwd(p,.8);g.pfx.ground(CRACK,q.x,y,q.z,9,{col:this.col,dur:1.6});g.pfx.ground(RING,q.x,y,q.z,13,{col:this.c2,dur:.7});for(let i=0;i<22;i++){const a=i/22*6.283,r=1.6+Math.random()*2.4;g.pfx.rock(q.x+Math.sin(a)*r,y-.05,q.z+Math.cos(a)*r,.6+Math.random()*.9,r*.04)}g.fx.dust(q,3);g.sfx.quake(1);g.shakeW=.4;g.pfx.light(1,q.setY(y+.8),this.col,14,.6,1.2);g.scare(9)})}},
  gate:{key:5,from:'hakuun',n:'Empty Gate Kick',j:'空門蹴',col:'#bfe6ff',c2:'#ffffff',cost:30,end:46,how:'you are not there, and then you are behind them',
    start(F,f){F.g.sfx.wind(1);f.inv=18;f.a.cross(.04);f.a.custom=p=>{p.sample('side',lerp(2,8,clamp(f.t/14)));p.h[0]=p.h[2]=0};f.hitp=false},
    tick(F,f,o,t){const P=F.g.pfx,a=f.a;if(t<=8)a.f.ghost(clamp(t/6)*.98);
      if(t==1)for(let i=0;i<4;i++)P.put(GUST,chest(a,.25+i*.2),2.2,{col:this.col,dur:.35,vx:Math.sin(a.yaw)*3,vz:Math.cos(a.yaw)*3});
      if(t==10){const D=f.reach('side').d;for(const k of[0,.6,-.6,1.2,-1.2,3.14]){const A=o.a.yaw+Math.PI+k,x=o.a.pos.x+Math.sin(A)*D,z=o.a.pos.z+Math.cos(A)*D;if(free(x,z,.45)){a.pos.x=x;a.pos.z=z;break}}a.pos.y=heightAt(a.pos.x,a.pos.z);a.lastPos.copy(a.pos);F.face(f,1);P.ground(RING,a.pos.x,a.pos.y,a.pos.z,2.6,{col:this.col,dur:.4});clip(f,'side',q=>lerp(8,16,ss(10,18,q))+Math.max(0,q-18)*.45)}
      if(t>10&&t<=16)a.f.ghost((16-t)/6*.9);
      if(t==18){a.f.ghost(0);P.put(SLASH,chest(a,.6),3.6,{mode:2,ry:a.yaw,col:this.col,c2:this.c2,dur:.36,amt:3.6,s:.2});P.put(GUST,fwd(a,1.2,1.1),4,{col:this.c2,dur:.4});F.g.sfx.wave(1);if(F.dist()<2.5){F.shake=.2;F.connect(f,o,{dmg:20,p:.95,lv:'high',hs:40,bs:14,kb:6,kd:1},a.bone('rightFoot').clone())}}},
    stop(F,f){f.a.f.ghost(0)},
    world(g){const p=g.player;for(let i=0;i<4;i++)g.pfx.put(GUST,chest(p,.25+i*.2),2.6,{col:this.col,dur:.4});g.sfx.wind(1);let k=2;for(let d=2;d<=15;d+=.5){if(!free(p.pos.x+Math.sin(p.yaw)*d,p.pos.z+Math.cos(p.yaw)*d,.5))break;k=d}if(k>2){p.pos.x+=Math.sin(p.yaw)*k;p.pos.z+=Math.cos(p.yaw)*k}p.pos.y=heightAt(p.pos.x,p.pos.z);p.lastPos.copy(p.pos);g.pfx.ground(RING,p.pos.x,p.pos.y,p.pos.z,3,{col:this.col,dur:.45});g.pfx.light(0,chest(p),this.col,8,.35,.8);p.f.ghost(.9);g.after(.08,()=>p.f.ghost(.5));g.after(.16,()=>p.f.ghost(0))}}
};
export const ORDER=['wire','blaze','noct','quake','gate'];
/** which power each rival fights with */
export const RIVAL={goro:['blaze'],velvet:['noct'],iwao:['quake'],hakuun:['gate'],producer:['wire','gate'],kaoru:ORDER};
export const known=done=>ORDER.filter(k=>!POW[k].from||done[POW[k].from]);
