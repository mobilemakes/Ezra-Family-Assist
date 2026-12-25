// The fight: same street, same people. The camera swings side-on and 60 Hz rules take over until someone falls or someone leaves.
import * as T from 'three';
import {CL} from './anim.js';
import {MV,STY,SUPER} from './moves.js';
import {I,rumble} from './input.js';
import {P} from './post.js';
import {clamp,lerp,damp,ss,wrapA} from './util.js';
import {collide,free,heightAt} from './layout.js';
const V=new T.Vector3(),V2=new T.Vector3(),STEP=1/60;
class F{ // one fighter
  constructor(a,o){Object.assign(this,{a,sty:o.sty||'punk',max:o.hp||100,hp:o.hp||100,bars:o.bars||1,bar:0,met:o.met||0,pow:o.pow||1,ai:o.ai,name:o.name,st:'free',t:0,mv:null,hit:0,air:0,vy:0,kx:0,kz:0,guard:0,gT:99,comb:0,combD:0,buf:null,bufT:0,ko:false,orb:0,inv:0,ghost:o.max||0});this.S=STY[this.sty];this.disp=this.hp;a.stance=this.S.st;a.gait='walk'}
  set(st){this.st=st;this.t=0}
}
export class Fight{
  constructor(g,npc,o={}){ // g: {fx,sfx,ui,cam,player}
    this.g=g;this.o=o;this.p=new F(g.player,{sty:'ren',hp:o.php||100,met:g.save.met||0,pow:o.ppow||1,name:'REN'});this.e=new F(npc,{...o,ai:o.ai??.4});this.acc=0;this.time=0;this.stop=0;this.slow=1;this.slowT=0;this.over=0;this.leaveT=0;this.intro=o.quick?.95:1.3;this.shake=0;this.think=0;this.plan=null;this.wants=0;this.trails=[];
    const dx=npc.pos.x-g.player.pos.x,dz=npc.pos.z-g.player.pos.z;this.ang=Math.atan2(dx,dz);const c=g.cam.position,mx=(npc.pos.x+g.player.pos.x)/2,mz=(npc.pos.z+g.player.pos.z)/2;
    // pick the side with open air, preferring wherever the camera already is
    const pr=s=>{const nx=Math.cos(this.ang)*s,nz=-Math.sin(this.ang)*s;let sc=(c.x-mx)*nx+(c.z-mz)*nz>0?2.5:0;for(let d=1;d<8;d++)if(free(mx+nx*d,mz+nz*d,.5))sc+=1;else break;return sc};this.side=pr(1)>=pr(-1)?1:-1;this.camA=null;this.cd=6;this.seen={hits:0,maxc:0};
    P.fx.bars=0;g.sfx.fightStart?.();npc.act=null;npc.custom=null;g.player.act=null;npc.cross(.2);g.player.cross(.2);
  }
  other(f){return f===this.p?this.e:this.p}
  dist(){return Math.hypot(this.e.a.pos.x-this.p.a.pos.x,this.e.a.pos.z-this.p.a.pos.z)}
  begin(f,name,sup){const m=MV[name];f.mv=m;f.mvn=name;f.did=false;f.sup=sup;f.a.cross(sup?.05:.075);const c=CL[m.clip],spd=1;f.from=Math.max(0,c.c-7-m.st*.12);f.a.custom=p=>{const k=f.t,q=m.st*spd;let t;if(k<q){const u=k/q;t=lerp(f.from,c.c,u<.45?u*.55:.2475+Math.pow((u-.45)/.55,1.5)*.7525)}else if(k<q+m.ac)t=c.c+(k-q)*.32;else t=lerp(c.c+m.ac*.32,Math.min(c.n-1,c.c+19),ss(0,1,(k-q-m.ac)/m.rc)*.92+.0);p.sample(m.clip,t);p.h[0]=p.h[2]=0};f.set('atk');this.g.sfx.whoosh?.(m.p);const t=this.g.fx.trail(f.a,m.bn,f.S.col,.10+m.p*.13);f.tr&&(f.tr.on=false);f.tr=t;if(m.p>.55&&!sup&&Math.random()<.75)this.g.sfx.shout?.(f.a.f.sex,m.p,f.a.name);f.a.shout=m.p>.5?.8:.3}
  idle(f){if(f.tr){f.tr.on=false;f.tr=null}f.a.shout=0;f.mv=null;f.set('free');f.a.cross(.13);f.a.custom=null}
  input(f){ // player's intent as {x,y,btn}
    const right=this.side>0?1:-1;const i={x:I.mx*this.scr,y:I.my,btn:null,guard:I.down.guard};if(this.g.auto)return this.g.auto(this,f);for(const b of['super','throw','step','lp','hp','lk','hk'])if(I.hit[b]){i.btn=b;break}return i}
  brain(f){const o=this.p,d=this.dist(),L=f.ai,i={x:0,y:0,btn:null,guard:false};this.think-=1;
    if(this.o.tutor&&this.o.tutor.passive){return{x:d>2.2?1:0,y:0,btn:null,guard:false}}
    if(o.st=='down'||o.st=='getup'||o.inv>0){i.x=d<2.1?-1:0;i.y=f.orb;return i}
    // react to what the player throws
    if(o.st=='atk'&&o.t==5+Math.round((1-L)*7)&&d<2.3){const r=Math.random();if(r<.18+L*.5)this.plan={k:'guard',t:18+Math.random()*14|0};else if(r<.24+L*.6&&L>.45)this.plan={k:'step',t:1}}
    if(this.think<=0||!this.plan){this.think=16+Math.random()*(34-L*20)|0;const r=Math.random();if(f.met>=100&&d<1.7&&r<.3+L*.4)this.plan={k:'btn',b:'super'};else if(d>2.35)this.plan=r<.72+L*.1?{k:'go'}:r<.9?{k:'orb'}:{k:'btn',b:'fhp',go:1};else if(d>1.75)this.plan=r<.38+L*.25?{k:'btn',b:['fhp','flp','fhk','flk'][Math.random()*4|0]}:r<.7?{k:'go'}:r<.85?{k:'orb'}:{k:'back'};else this.plan=r<.42+L*.42?{k:'btn',b:f.S.ai[Math.random()*f.S.ai.length|0]}:r<.52+L*.38&&o.gT>30&&o.guard?{k:'btn',b:'throw'}:r<.86?{k:'back'}:{k:'guard',t:20};if(this.plan.k=='orb')f.orb=Math.random()<.5?-1:1}
    const p=this.plan;if(p.k=='go')i.x=1;else if(p.k=='back')i.x=-1;else if(p.k=='orb'){i.y=f.orb;i.x=.2}else if(p.k=='guard'){i.guard=true;if(--p.t<=0)this.plan=null}else if(p.k=='step'){i.btn='step';i.y=Math.random()<.5?-1:1;this.plan=null}else if(p.k=='btn'){i.btn=p.b;i.raw=true;this.plan={k:'hold'};if(p.b!='throw'&&p.b!='super')f.follow=Math.random()<.35+L*.5?1+(Math.random()*(1+L*2.2)|0):0}
    if(f.st=='atk'&&f.did&&f.follow>0&&f.mv.c){const k=Object.keys(f.mv.c);i.btn=k[Math.random()*k.length|0];i.chain=true;f.follow--}return i}
  tryAct(f,i){const s=f.S;let b=i.btn;if(b){f.buf={b,x:i.x,y:i.y,raw:i.raw};f.bufT=11}if(f.bufT>0)f.bufT--;else f.buf=null;const B=f.buf;if(!B)return false;const o=this.other(f);
    if(f.st=='atk'){const m=f.mv;if(f.did&&!f.sup&&m.c&&f.t>=m.st+2&&f.t<m.st+m.ac+13){if(B.b=='super'&&f.met>=100){f.buf=null;return this.sup(f)}const n=m.c[B.b];if(n){f.buf=null;this.begin(f,n);return true}}return false}
    if(f.st!='free')return false;f.buf=null;
    if(B.b=='super'){if(f.met>=100)return this.sup(f);if(f===this.p)this.g.sfx.no?.();return false}
    if(B.b=='throw'){f.set('grab');f.mv=null;f.a.cross(.08);f.a.custom=p=>{p.sample('lunge',lerp(6,13,clamp(f.t/11)))};return true}
    if(B.b=='step'){f.set('step');f.sd=B.y<-.2?-1:B.y>.2?1:(Math.random()<.5?-1:1);f.sx=Math.abs(B.x)>.4&&Math.abs(B.y)<.3?Math.sign(B.x):0;f.inv=11;this.g.sfx.whoosh?.(.2);this.g.fx.dust(f.a.pos,.7);return true}
    let k=B.b;if(!B.raw)k=(B.x>.45?'f':B.x<-.45?'b':B.y>.55?'d':'')+k;const n=s[k]||s[B.b];if(n){if(f===this.p&&this.g.locked?.(k)){this.begin(f,s[B.b])}else this.begin(f,n);return true}}
  sup(f){const o=this.other(f);f.met=0;f.set('sup');f.sN=-1;f.sHit=0;f.inv=999;this.supBy=f;this.supT=0;this.stop=0;f.a.custom=null;f.a.stance=f.S.st;f.a.mood='Angry';f.a.aura(1,f.S.col);this.g.sfx.super?.(f.a.f.sex,f.a.name);this.g.ui.super(f.a.name,f===this.p);P.fx.line=f.S.col;return true}
  dmg(f,o,m,mul=1){const sc=Math.max(.28,Math.pow(.86,o.combN||0));let d=m.dmg*mul*f.pow*sc;if(o===this.p)d*=this.o.dmgIn||.72;o.hp-=d;o.combN=(o.combN||0)+1;o.combD=(o.combD||0)+d;f.met=Math.min(100,f.met+m.dmg*.95);o.met=Math.min(100,o.met+m.dmg*.7);if(f===this.p){this.seen.hits++;this.seen.maxc=Math.max(this.seen.maxc,o.combN);if(o.combN>1)this.g.ui.combo(o.combN,Math.round(o.combD))}else if(o.combN>1)this.g.ui.comboE?.(o.combN);
    if(o.hp<=0){if(o.bar<o.bars-1){o.bar++;o.hp=o.max;o.phase=1;this.phase(o)}else{o.hp=0;return true}}return false}
  phase(o){o.inv=80;this.slowT=.5;this.slow=.25;this.stop=8;P.fx.impact=2;this.impT=.1;o.a.aura(1,o.S.col);o.met=Math.max(o.met,60);o.ai=Math.min(1,o.ai+.12);this.g.ui.phase?.(o);this.o.onPhase?.(this)}
  land(f){ // does the active limb connect?
    const o=this.other(f),m=f.mv,d=this.dist();if(d>m.r+(o.air>0||o.a.pos.y>o.gy+.1?.35:0))return;const to=Math.atan2(o.a.pos.x-f.a.pos.x,o.a.pos.z-f.a.pos.z);if(Math.abs(wrapA(to-f.a.yaw))>.75)return;f.did=true;if(o.inv>0||o.st=='down'||o.st=='getup'||o.st=='thrown'||o.ko)return;
    const at=f.a.bone(m.bn);const air=o.st=='air';
    if(o.guard&&!air&&(o.st=='free'||o.st=='block')){
      if(o.gT<9){this.g.fx.block(at);this.g.fx.put(3,at,3.6,'#ffffff',.25);o.met=Math.min(100,o.met+18);f.set('stun');f.hs=o.teach?46:36;f.a.custom=null;f.a.hit('high',1,1);this.stop=11;this.slow=.35;this.slowT=.28;this.g.sfx.parry?.();P.fx.flash=.5;this.g.ui.word('PARRY','見切り');rumble(.3,.9,110);o.a.cross(.05);if(o===this.p)this.o.tutor?.did?.('parry');return}
      o.set('block');o.hs=m.bs;o.a.hit('mid',.35);o.gd=(o.gd??1)-(m.gb||.09)-m.p*.05;this.push(f,o,m.kb*.55);this.stop=4+m.p*3|0;this.g.fx.block(at);this.g.sfx.block?.(m.p);rumble(.1,.3,60);if(o===this.p)this.o.tutor?.did?.('guard');if(o.gd<=0){o.gd=1;o.set('stun');o.hs=54;o.guard=0;o.a.custom=null;this.g.ui.word('GUARD BREAK','崩し');this.g.sfx.break?.();this.g.fx.hit(at,1,'#8affff');this.stop=12}return}
    if(o.S.armor&&o.st=='atk'&&o.mv.p>=.8&&o.t<o.mv.st&&!f.sup&&!o.arm){o.arm=true;this.dmg(f,o,m,.5);o.a.f.flash(1);o.fl=.08;this.stop=8;this.g.fx.hit(at,.4,'#5ac8ff');this.g.sfx.hit?.(.3);return}
    const ctr=o.st=='atk'&&!o.did&&!air;const dead=this.dmg(f,o,m,ctr?1.25:1);if(ctr&&m.p>.4)this.g.ui.word('COUNTER','返し');this.impact(f,o,m,at,ctr,dead)}
  push(f,o,k){const d=Math.atan2(o.a.pos.x-f.a.pos.x,o.a.pos.z-f.a.pos.z);o.kx=Math.sin(d)*k;o.kz=Math.cos(d)*k}
  impact(f,o,m,at,ctr,dead){const pw=m.p;if(o.tr){o.tr.on=false;o.tr=null}o.a.shout=0;o.mv=null;o.guard=0;o.arm=false;this.g.fx.hit(at,pw+(ctr?.25:0),f.S.col);this.g.sfx.hit?.(pw,m.lv);if(pw>.5)this.g.sfx.pain?.(o.a.f.sex,pw);this.stop=Math.round(4+pw*8+(ctr?4:0));this.shake=Math.max(this.shake,.05+pw*.16);rumble(.3+pw*.6,.4,80+pw*90);o.a.f.flash(.9);o.fl=.05;o.a.mood='Sorrow';o.md=.5;
    if(pw>=.8&&!f.sup||dead){P.fx.impact=dead||ctr?2:1;this.impT=dead?.13:.05;const s=V.copy(at).project(this.g.cam);P.fx.cx=s.x*.5+.5;P.fx.cy=s.y*.5+.5;P.fx.speed=1;P.fx.line='#ffffff'}
    if(dead){this.kill(f,o);return}
    const air=o.st=='air';if(m.up&&!air||air||m.kd){const n=o.combN||1;this.push(f,o,(m.kd&&!air?m.kb*.8:air?(m.kd?3.4:1.15):m.kb));o.vy=m.up?(air?Math.max(2.2,5.4-n*.35):m.up):air?(m.kd?2.2:Math.max(1.2,3.5-n*.28)):2.9;this.launch(o,m.kd&&!m.up)}
    else{o.set('hurt');o.hs=m.hs+(ctr?8:0);this.push(f,o,m.kb);o.a.cross(.05);o.a.custom=null;o.a.hit(m.lv,.45+pw*.75,f.a.bone(m.bn,V2).y&&m.bn[0]=='r'?1:-1)}}
  launch(o,hard){const was=o.st=='air';o.set('air');o.hard=hard;if(!was){o.a.cross(.07);o.ft=2}o.a.custom=p=>{p.sample('fall_back',clamp(o.ft,0,30));const k=clamp((o.a.pos.y-o.gy)/1);p.h[0]=p.h[2]=0;p.h[1]=lerp(p.h[1],Math.max(p.h[1],.52),k);p.rot('leftUpperArm',0,0,k*.5);p.rot('rightUpperArm',0,0,-k*.5)}}
  kill(f,o){o.ko=true;o.vy=3.6;this.push(f,o,4);this.launch(o,true);this.over=.001;this.win=f===this.p;this.slow=.16;this.slowT=1.0;this.stop=16;this.g.sfx.ko?.();this.g.ui.ko(this.win)}
  leave(){if(this.over||this.gone)return;this.gone=true;this.finish('left')}
  finish(r){if(this.done)return;this.done=r;for(const f of[this.p,this.e]){if(f.tr)f.tr.on=false;f.a.aura(0);f.a.f.flash(0);f.a.shout=0;f.a.mood=null;f.a.pos.y=f.gy??f.a.pos.y;if(f.st!='down'||!f.ko){f.a.cross(.25);f.a.custom=null}f.a.stance=null}this.g.save.met=Math.round(this.p.met*.6);P.fx.speed=0;P.fx.impact=0;this.g.onEnd(r,this)}
  step(){const p=this.p,e=this.e;this.time+=STEP;
    if(this.intro>0){this.intro-=STEP;for(const f of[p,e]){f.gy=heightAt(f.a.pos.x,f.a.pos.z);f.a.pos.y=f.gy}const d=this.dist();const want=2.5;const k=(want-d)*.05,dx=(e.a.pos.x-p.a.pos.x)/d,dz=(e.a.pos.z-p.a.pos.z)/d;p.a.pos.x-=dx*k*.5;p.a.pos.z-=dz*k*.5;e.a.pos.x+=dx*k*.5;e.a.pos.z+=dz*k*.5;for(const f of[p,e]){collide(f.a.pos);this.face(f,.15);f.a.speed=0}if(this.intro<=0){this.g.ui.go?.();this.g.sfx.go?.()}return}
    if(this.supBy)return this.supStep();
    for(const f of[p,e]){const o=this.other(f),a=f.a;f.t++;f.gy=heightAt(a.pos.x,a.pos.z);if(f.inv>0&&f.inv<900)f.inv--;f.gd=Math.min(1,(f.gd??1)+.0011);if(f.md>0&&(f.md-=STEP)<=0)a.mood=f===p?null:'Angry';
      if(f.st!='hurt'&&f.st!='air'&&f.st!='thrown'&&f.st!='down')if(f.combN){f.combT=(f.combT||0)+1;if(f.combT>14){f.combN=0;f.combD=0;f.combT=0}}
      a.speed=0;let vx=0,vz=0;const d=this.dist(),dir=Math.atan2(o.a.pos.x-a.pos.x,o.a.pos.z-a.pos.z);
      if(this.over){if(f.st=='atk'&&f.t>f.mv.st+f.mv.ac+f.mv.rc)this.idle(f);f.guard=0}
      else{const i=f===p?this.input(f):this.brain(f);this.in=f===p?i:this.in;
        const can=f.st=='free';if(can){const g=i.guard;if(g&&!f.guard){f.gT=0;a.cross(.06)}f.guard=g?1:0;f.gT++;a.stance=g?'guard':f.S.st}else if(f.st=='block'){f.gT=99}else f.guard=0;
        const did=this.tryAct(f,i);
        if(!did&&f.st=='free'){const sp=f.guard?.35:1;const fw=i.x>0?2.5:1.95;let k=i.x*fw*sp;if(d<.78&&k>0)k=0;const y=i.y*1.55*sp*(f===p?this.scrY:1);vx=Math.sin(dir)*k+Math.cos(dir)*y;vz=Math.cos(dir)*k-Math.sin(dir)*y;const v=Math.hypot(vx,vz);if(v>.2){a.gait=i.x<-.2?'walk_back':'walk';a.speed=v}else a.gait='walk'}}
      if(f.st=='atk'){const m=f.mv;if(f.t<=m.st){const k=m.step/m.st*60*(d>.95?1:0);vx+=Math.sin(a.yaw)*k;vz+=Math.cos(a.yaw)*k;if(f.t<m.st*.7)this.face(f,.2)}if(f.t>=m.st&&f.t<m.st+m.ac&&!f.did)this.land(f);if(f.t==m.st+m.ac&&f.tr){f.tr.on=false;f.tr=null}if(f.t>m.st+m.ac+m.rc)this.idle(f)}
      else if(f.st=='grab'){if(f.t==11&&d<1.35&&o.st!='air'&&o.st!='down'&&o.st!='getup'&&o.inv<=0&&o.st!='atk'){if(o===p&&I.hit.throw||o===e&&Math.random()<e.ai*.22){this.g.ui.word('BREAK','抜け');this.push(f,o,3);this.push(o,f,3);this.idle(f);this.g.sfx.block?.(.6);this.g.fx.block(o.a.bone('chest'))}else this.toss(f,o)}else if(f.t>11&&f.t<14){vx=Math.sin(dir)*2;vz=Math.cos(dir)*2}if(f.t>34)this.idle(f)}
      else if(f.st=='step'){const k=1-f.t/16;if(f.sx){vx=Math.sin(dir)*f.sx*6.4*k;vz=Math.cos(dir)*f.sx*6.4*k}else{const y=f.sd*(f===p?this.scrY:1)*5.6*k;vx=Math.cos(dir)*y;vz=-Math.sin(dir)*y}a.speed=2;a.lc=null;if(f.t>=16)this.idle(f)}
      else if(f.st=='block'){if(f.t>=f.hs){f.set('free')}}
      else if(f.st=='hurt'||f.st=='stun'){if(f.st=='stun'){a.sp.hdZ[0]=Math.sin(f.t*.2)*.2}if(f.t>=f.hs)this.idle(f)}
      else if(f.st=='air'||f.st=='thrown'){f.vy-=(f.st=='air'?13.5+(f.combN||0)*.6:14)*STEP;a.pos.y+=f.vy*STEP;f.ft=Math.min(f.vy>0?12:24,f.ft+(f.vy>0?.42:.8));if(a.pos.y<=f.gy&&f.vy<0){a.pos.y=f.gy;this.g.fx.dust(a.pos,1.5);this.g.sfx.thud?.(f.hard?1:.6);this.shake=Math.max(this.shake,.08);if(f.hard&&!f.bn){f.bn=true;f.vy=2.1;f.kx*=.6;f.kz*=.6}else{f.bn=false;f.set('down');f.combT=0}}}
      else if(f.st=='down'){f.ft=Math.min(30,f.ft+.8);if(f.ko){f.kx*=.9;f.kz*=.9}else if(f.t>(f===p?24:34)){f.set('getup');f.inv=70;a.cross(.12);const cl='getup',n=CL[cl].n;a.custom=q=>{q.sample(cl,lerp(n*.1,n-1,ss(0,1,f.t/62)));q.h[0]=q.h[2]=0}}}
      else if(f.st=='getup'){if(f.t>=62){this.idle(f);f.inv=18;f.combN=0;f.combD=0}}
      const fr=f.st=='air'?.992:.86;a.pos.x+=(vx+f.kx)*STEP;a.pos.z+=(vz+f.kz)*STEP;f.kx*=fr;f.kz*=fr;const wall=collide(a.pos,.42);if(wall&&f.st=='air'&&Math.hypot(f.kx,f.kz)>2.2&&!f.wl){f.wl=true;f.kx*=-.25;f.kz*=-.25;f.vy=Math.max(f.vy,2.6);this.g.fx.hit(a.bone('chest'),.6,'#e8dcff');this.g.sfx.thud?.(1);this.shake=.2;this.stop=6}if(f.st=='free')f.wl=false;
      if(f.st=='free'||f.st=='block')this.face(f,.22);if(f.st!='air'&&f.st!='thrown')a.pos.y=f.gy;
      if(f.S.glitch&&f.st=='free'&&!this.over&&Math.random()<.004&&f!==p){this.g.fx.static(a.bone('chest'),2.6);const s=Math.random()<.5?1:-1,A=dir+Math.PI+s*1.9;const nx=o.a.pos.x+Math.sin(A)*1.9,nz=o.a.pos.z+Math.cos(A)*1.9;if(free(nx,nz,.6)){a.pos.x=nx;a.pos.z=nz;a.lastPos.copy(a.pos);this.g.fx.static(V.set(nx,1.3+f.gy,nz),2.6);this.g.sfx.static?.()}}
    }
    // bodies don't overlap
    const d=this.dist();if(d<.72&&e.st!='down'&&p.st!='down'&&e.st!='air'&&p.st!='air'){const k=(.72-d)/2,dx=(e.a.pos.x-p.a.pos.x)/(d||1),dz=(e.a.pos.z-p.a.pos.z)/(d||1);p.a.pos.x-=dx*k;p.a.pos.z-=dz*k;e.a.pos.x+=dx*k;e.a.pos.z+=dz*k}
    if(!this.over){if(d>8.5)return this.leave();if(I.down.leave){this.leaveT+=STEP;if(this.leaveT>.7)return this.leave()}else this.leaveT=Math.max(0,this.leaveT-STEP*3)}
    else{this.over+=STEP;if(this.over>2.3)this.finish(this.win?'win':'lose')}
  }
  toss(f,o){f.set('atk');f.mv=MV.rising;f.did=true;f.t=8;f.a.cross(.06);const c=CL.over;f.a.custom=p=>{p.sample('over',lerp(3,c.c+9,ss(0,1,(f.t-8)/26)));p.h[0]=p.h[2]=0};o.guard=0;const dead=this.dmg(f,o,{dmg:17,p:.8});const A=f.a.yaw+Math.PI;o.a.pos.x=f.a.pos.x+Math.sin(f.a.yaw)*.6;o.a.pos.z=f.a.pos.z+Math.cos(f.a.yaw)*.6;o.kx=Math.sin(A)*4.2;o.kz=Math.cos(A)*4.2;o.vy=3.9;this.launch(o,true);this.stop=5;this.g.sfx.whoosh?.(1);this.g.sfx.pain?.(o.a.f.sex,.8);if(o===this.e)this.o.tutor?.did?.('throw');if(dead){this.kill(f,o);o.kx=Math.sin(A)*4}}
  supStep(){const f=this.supBy,o=this.other(f);this.supT++;const T0=58,list=SUPER[f.sty],n=list.length;for(const x of[f,o]){x.gy=heightAt(x.a.pos.x,x.a.pos.z)}
    if(this.supT<T0){P.fx.speed=.55;P.fx.cx=.5;P.fx.cy=.5;f.a.speed=0;return}
    if(this.supT==T0){P.fx.speed=0;if(this.dist()>3.4||o.inv>0||o.st=='down'||o.st=='getup'){this.supWh=true}else{o.inv=0;o.guard=0;o.a.custom=null;o.set('hurt');o.hs=999;const d=Math.atan2(o.a.pos.x-f.a.pos.x,o.a.pos.z-f.a.pos.z);f.a.pos.x=o.a.pos.x-Math.sin(d)*1.05;f.a.pos.z=o.a.pos.z-Math.cos(d)*1.05;o.a.pos.y=o.gy;this.g.fx.dust(f.a.pos,1.2)}this.begin(f,list[0],true);f.sN=0;f.t=5;return}
    f.t++;const m=f.mv;this.face(f,.5);if(!this.supWh)this.face(o,.5);
    if(f.t==m.st&&!this.supWh){const last=f.sN==n-1;const at=f.a.bone(m.bn);const dead=this.dmg(f,o,{dmg:last?14:7,p:1})&&true;if(o.hp<=0&&!last)o.hp=.5;this.g.fx.hit(at,last?1.5:.7,f.S.col);this.g.sfx.hit?.(last?1:.65);o.a.f.flash(1);o.fl=.05;o.a.hit(f.sN%2?'high':'mid',.8,f.sN%2?1:-1);this.stop=last?14:4;this.shake=last?.3:.1;P.fx.speed=.7;P.fx.line=f.S.col;P.fx.impact=last?2:0;this.impT=.1;const d=Math.atan2(o.a.pos.x-f.a.pos.x,o.a.pos.z-f.a.pos.z);for(const x of[f,o]){x.a.pos.x+=Math.sin(d)*.16;x.a.pos.z+=Math.cos(d)*.16;collide(x.a.pos)}rumble(.8,.8,90);
      if(last){this.end(f);this.push(f,o,5);if(o.hp<=.5&&o.bar>=o.bars-1){o.hp=0;this.kill(f,o)}else{o.vy=6.2;o.hs=0;this.launch(o,true)}return}}
    if(f.t>=m.st+4&&f.sN<n-1){f.sN++;this.begin(f,list[f.sN],true);f.t=Math.round(MV[list[f.sN]].st*.5)}
    else if(f.t>m.st+m.ac+m.rc)this.end(f),this.idle(f)}
  end(f){this.supBy=null;this.supWh=false;f.inv=0;f.sup=false;f.a.aura(0);f.a.mood=null;P.fx.speed=0;f.did=true}
  face(f,k){const o=this.other(f);const t=Math.atan2(o.a.pos.x-f.a.pos.x,o.a.pos.z-f.a.pos.z);f.a.setYaw(f.a.yaw+wrapA(t-f.a.yaw)*k)}
  update(dt){ // real dt; returns the time scale for the rest of the world
    if(this.done)return 1;if(this.impT>0&&(this.impT-=dt)<=0){P.fx.impact=0;if(!this.supBy)P.fx.speed=0}P.fx.flash=Math.max(0,P.fx.flash-dt*5);
    for(const f of[this.p,this.e]){if(f.fl>0&&(f.fl-=dt)<=0)f.a.f.flash(0);f.disp=damp(f.disp,f.hp,f.disp>f.hp?3:9,dt)}
    if(this.slowT>0&&(this.slowT-=dt)<=0)this.slow=1;let s=dt*this.slow;this.acc+=s;let n=0;while(this.acc>=STEP&&n<5&&!this.done){this.acc-=STEP;n++;if(this.stop>0){this.stop--;if(this.p.st!='sup'&&!this.over){const i=this.input(this.p);if(i.btn){this.p.buf={b:i.btn,x:i.x,y:i.y};this.p.bufT=12}}}else this.step();for(const k in I.hit)if(k!='pause')delete I.hit[k]}if(n==5)this.acc=0;
    return this.stop>0?0:this.slow}
  camera(dt,cam){ // side-on, damped, swings in from wherever exploration left it
    const p=this.p.a,e=this.e.a,d=this.dist();const mx=(p.pos.x+e.pos.x)/2,mz=(p.pos.z+e.pos.z)/2,gy=Math.max(this.p.gy||0,this.e.gy||0),hy=Math.max(p.pos.y,e.pos.y)-gy;const want=Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z);if(d>.6)this.ang+=wrapA(want-this.ang)*(1-Math.exp(-3.2*dt));
    let A=this.ang+Math.PI/2*this.side,dist=clamp(3.3+d*.74+hy*.7,3.9,8.4),y=1.32+hy*.42,ly=1.16+hy*.5,fov=40,roll=0,fx=mx,fz=mz;
    if(this.intro>0){const k=clamp(this.intro/1.2);A-=this.side*k*.9;dist*=1-k*.25;y-=k*.55}
    if(this.supBy){const f=this.supBy,u=this.supT/58;if(u<1){A=f.a.yaw+this.side*(1.05-u*.25)*(f===this.p?1:-1);dist=1.95-u*.35;fx=f.a.pos.x;fz=f.a.pos.z;y=1.5;ly=1.52;fov=46;roll=.12}else{A+=this.side*.35;dist*=.86;y=.95;roll=.05}}
    else if(this.over){const f=this.win?this.p:this.e,u=clamp(this.over/2.2);A+=this.side*(.5*u);dist=lerp(dist,3.6,ss(0,.6,u));y=lerp(y,.75,u);ly=lerp(ly,1.25,u)}
    const cut=this.supBy&&this.supT<3;let D=dist;for(let q=.8;q<=dist;q+=.4)if(!free(fx+Math.sin(A)*q,fz+Math.cos(A)*q,.25)){D=Math.max(1.6,q-.4);break}
    const c=this.camC??={x:cam.position.x,y:cam.position.y,z:cam.position.z,lx:mx,ly:gy+1.3,lz:mz,f:cam.fov,r:0};const k=cut?1:1-Math.exp(-(this.intro>0?4.2:this.over?3:9)*dt);const tx=fx+Math.sin(A)*D,tz=fz+Math.cos(A)*D,ty=Math.max(gy,heightAt(tx,tz))+y;c.x+=(tx-c.x)*k;c.y+=(ty-c.y)*k;c.z+=(tz-c.z)*k;const k2=cut?1:1-Math.exp(-11*dt);c.lx+=(fx-c.lx)*k2;c.ly+=(gy+ly-c.ly)*k2;c.lz+=(fz-c.lz)*k2;c.f+=(fov-c.f)*k;c.r+=(roll-c.r)*k;
    this.shake=Math.max(0,this.shake-dt*.7);const s=this.shake,h=()=>(Math.random()-.5)*s;cam.position.set(c.x+h(),c.y+h(),c.z+h());cam.fov=c.f*(cam.aspect<1?1.35:1);cam.updateProjectionMatrix();cam.lookAt(c.lx+h()*.5,c.ly+h()*.5,c.lz);cam.rotateZ(c.r);
    // which way is "toward the opponent" on screen
    V.setFromMatrixColumn(cam.matrixWorld,0);const dx=e.pos.x-p.pos.x,dz=e.pos.z-p.pos.z;const s1=V.x*dx+V.z*dz;if(Math.abs(s1)>.25*d)this.scr=s1>0?1:-1;this.scr??=1;const px=Math.cos(want),pz=-Math.sin(want);const cx=mx-c.x,cz=mz-c.z;this.scrY=px*cx+pz*cz>0?-1:1}
}
