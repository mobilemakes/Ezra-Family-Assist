// The fight: same street, same people. The camera swings side-on and 60 Hz rules take over until someone falls or someone leaves.
import * as T from 'three';
import {CL,Pose} from './anim.js';
import {MV,STY,SUPER,STR,QUICK} from './moves.js';
import {POW,RIVAL} from './powers.js';
import {RING,SPARK,GLOW,ORB,FLAME} from './pfx.js';
import {I,rumble} from './input.js';
import {P} from './post.js';
import {clamp,lerp,damp,ss,wrapA} from './util.js';
import {collide,free,heightAt} from './layout.js';
const V=new T.Vector3(),V2=new T.Vector3(),STEP=1/60,BUF=26;
const BTN=['super','p1','p2','p3','p4','p5','power','throw','step','lp','hp','lk','hk'],PK={p1:'wire',p2:'blaze',p3:'noct',p4:'quake',p5:'gate'};
// How far does this body really reach with this strike, and on which frame? Read from the pose itself, so what you see is what lands.
const RC={},PO=new Pose();
function reachOf(a,name){const id=a.name+name;if(RC[id])return RC[id];const m=MV[name],c=CL[m.clip],f=a.f,kick=/Foot|Leg/.test(m.bn);
  const L=m.clip=='knee'?['leftLowerLeg','rightLowerLeg']:kick?['leftToes','rightToes']:['leftHand','rightHand'];let b={z:-9};const y=a.yaw,sn=Math.sin(y),cs=Math.cos(y);
  for(let k=Math.max(1,c.c-5);k<=Math.min(c.n-2,c.c+5);k++){PO.sample(m.clip,k);PO.h[0]=PO.h[2]=0;PO.apply(f);f.root.updateMatrixWorld(true);for(const n of L){f.bones[n].getWorldPosition(V);const dx=V.x-a.pos.x,dz=V.z-a.pos.z,z=dx*sn+dz*cs,x=dx*cs-dz*sn;if(z>b.z)b={z,x,k,n}}}
  const bn=/Toes/.test(b.n)?b.n.replace('Toes','Foot'):b.n;return RC[id]={d:Math.max(.86,b.z+(kick?.12:.24)),k:b.k,bn,off:clamp(Math.atan2(b.x,Math.max(b.z,.4)),-.5,.5)}}
class F{ // one fighter
  constructor(a,o){Object.assign(this,{a,sty:o.sty||'punk',max:o.hp||100,hp:o.hp||100,bars:o.bars||1,bar:0,met:o.met||0,pow:o.pow||1,ai:o.ai,name:o.name,st:'free',t:0,mv:null,hit:0,air:0,vy:0,kx:0,kz:0,guard:0,gT:99,comb:0,combD:0,buf:null,bufT:0,ko:false,orb:null,ob:0,inv:0,rush:0,str:{},sn:0});this.S=STY[this.sty];this.disp=this.hp;a.stance=this.S.st;a.gait='walk'}
  set(st){this.st=st;this.t=0}
  reach(n){return reachOf(this.a,n)}
}
export class Fight{
  constructor(g,npc,o={}){ // g: {fx,pfx,sfx,ui,cam,player}
    this.g=g;this.o=o;this.p=new F(g.player,{sty:'ren',hp:o.php||100,met:Math.max(50,g.save.met||0),pow:o.ppow||1,name:'REN'});this.e=new F(npc,{...o,ai:o.ai??.4,met:20});
    this.acc=0;this.time=0;this.stop=0;this.slow=1;this.slowT=0;this.over=0;this.leaveT=0;this.intro=o.quick?.7:1.1;this.shake=0;this.think=30;this.plan=null;this.shots=[];this.cur=g.cur||'wire';
    for(const n of new Set([...Object.values(STR).flat(),'lunge','side']))this.p.reach(n);for(const n of new Set([...Object.values(this.e.S).filter(v=>MV[v]),'lunge','side']))this.e.reach(n);
    const dx=npc.pos.x-g.player.pos.x,dz=npc.pos.z-g.player.pos.z;this.ang=Math.atan2(dx,dz);const c=g.cam.position,mx=(npc.pos.x+g.player.pos.x)/2,mz=(npc.pos.z+g.player.pos.z)/2;
    // pick the side with open air, preferring wherever the camera already is
    const pr=s=>{const nx=Math.cos(this.ang)*s,nz=-Math.sin(this.ang)*s;let sc=(c.x-mx)*nx+(c.z-mz)*nz>0?2.5:0;for(let d=1;d<8;d++)if(free(mx+nx*d,mz+nz*d,.5))sc+=1;else break;return sc};this.side=pr(1)>=pr(-1)?1:-1;this.seen={hits:0,maxc:0,press:0,made:0};
    P.fx.bars=0;g.sfx.fightStart?.();npc.act=null;npc.custom=null;g.player.act=null;npc.cross(.2);g.player.cross(.2);
  }
  other(f){return f===this.p?this.e:this.p}
  dist(){return Math.hypot(this.e.a.pos.x-this.p.a.pos.x,this.e.a.pos.z-this.p.a.pos.z)}
  // ---- strikes
  begin(f,name,sup){const m=MV[name],me=f===this.p,R=f.reach(name);f.mv=m;f.mvn=name;f.did=false;f.sup=sup;f.R=R;
    f.st0=sup?m.st:me?QUICK[name]||m.st:Math.round(m.st*(1.5-.45*f.ai)+(m.p>.7?5:0));f.far=this.dist();
    f.a.cross(sup?.05:me?.045:.08);const c=CL[m.clip],from=Math.max(0,R.k-6-f.st0*.18),end=Math.min(c.n-1,R.k+17);
    f.a.custom=p=>{const k=f.t+(this.stop>0?0:this.acc*60),q=f.st0;let t;if(k<q){const u=k/q;t=lerp(from,R.k,u*u*(1.6-.6*u))}else if(k<q+m.ac)t=R.k+(k-q)*.2;else t=lerp(R.k+m.ac*.2,end,ss(0,1,(k-q-m.ac)/(m.rc*1.05)));p.sample(m.clip,t);p.h[0]=p.h[2]=0};
    f.set('atk');this.g.sfx.whoosh?.(m.p);if(f.tr)f.tr.on=false;f.tr=this.g.fx.trail(f.a,R.bn,f.S.col,.09+m.p*.13);if(m.p>.55&&!sup&&Math.random()<.7)this.g.sfx.shout?.(f.a.f.sex,m.p,f.a.name);f.a.shout=m.p>.5?.8:.3;
    if(me&&!sup)this.seen.made++;if(f.far>R.d+.9)this.g.fx.dust(f.a.pos,.8);
    if(!me&&!sup&&m.p>.7){this.g.pfx.put(GLOW,f.a.bone(R.bn),1.1,{col:'#ff5a5a',dur:.3});this.g.pfx.put(SPARK,f.a.bone(R.bn),.9,{col:'#ffd0a0',dur:.3})}}
  idle(f){if(f.tr){f.tr.on=false;f.tr=null}f.a.shout=0;f.mv=null;f.pw=null;f.rush=0;f.str={};f.sn=0;f.set('free');f.a.cross(.13);f.a.custom=null}
  // ---- powers
  cast(f,k){const w=POW[k];if(!w)return false;if(f.met<w.cost){if(f===this.p){this.g.sfx.no?.();this.g.ui.need?.()}return false}
    if(f.tr){f.tr.on=false;f.tr=null}f.met-=w.cost;f.mv=null;f.pw=w;f.pk=k;f.set('pow');f.a.aura(1,w.col);f.wait=f===this.p?0:Math.round(26-12*f.ai);w.start(this,f);f.a.shout=1;this.g.sfx.shout?.(f.a.f.sex,1,f.a.name);if(f===this.p){this.cur=k;this.g.used?.(k);this.o.tutor?.did?.('power')}this.g.ui.move?.(w.n,w.j,w.col,f===this.p);
    const c=f.a.bone('chest');this.g.pfx.put(RING,c,2.4,{col:w.col,dur:.35});this.g.pfx.light(0,c,w.col,9,.4,1);return true}
  endPow(f){f.pw?.stop?.(this,f);f.pw=null;f.rush=0;f.a.aura(0)}
  shoot(f,o){const t=this.other(f).a,a=Math.atan2(t.pos.x-o.x,t.pos.z-o.z);const s={f,dx:Math.sin(a),dz:Math.cos(a),t:0,...o,y:o.y,fx:this.g.pfx.put(ORB,V.set(o.x,o.y,o.z),o.size,{col:o.col,dur:0})};this.shots.push(s)}
  tickShots(){for(const s of[...this.shots]){s.t++;s.x+=s.dx*s.sp*STEP;s.z+=s.dz*s.sp*STEP;const o=this.other(s.f),gy=heightAt(s.x,s.z);s.y+=(gy+1.15-s.y)*.12;s.fx.m.position.set(s.x,s.y,s.z);V.set(s.x,s.y,s.z);this.g.pfx.light(0,V,s.col,8,.25,1);
      if(s.t%2==0)this.g.pfx.bolt(V,V2.set(s.x-s.dx*(1+Math.random()*.6)+(Math.random()-.5)*.7,s.y+(Math.random()-.5)*.8,s.z-s.dz*(1+Math.random()*.6)+(Math.random()-.5)*.7),.28,{col:s.col,dur:.1});
      const d=Math.hypot(o.a.pos.x-s.x,o.a.pos.z-s.z);let end=s.t>70||!free(s.x,s.z,.1);if(!end&&d<s.r&&o.inv<=0&&o.st!='down'&&o.st!='getup'&&o.a.pos.y<s.y+.4){this.connect(s.f,o,s.m,V.clone());end=true}
      if(end){this.g.pfx.put(SPARK,V.set(s.x,s.y,s.z),2.6,{col:s.col,dur:.4});this.g.pfx.put(RING,V,2.2,{col:s.col,dur:.3});this.g.pfx.free(s.fx);this.shots.splice(this.shots.indexOf(s),1)}}}
  // ---- reading the player
  press(b){const f=this.p;this.seen.press++;f.buf={b,x:I.mx*(this.scr||1),y:I.my,g:I.down.guard};f.bufT=BUF}
  input(f){const i={x:I.mx*(this.scr||1),y:I.my,btn:null,guard:!!I.down.guard};if(this.g.auto){const a=this.g.auto(this,f);if(a.btn)f.buf={b:a.btn,x:a.x,y:a.y,g:a.guard},f.bufT=BUF;return a}
    // guard held and a flick of the stick is a dodge
    const m=Math.hypot(I.mx,I.my);if(i.guard&&m>.7&&!this.flick){f.buf={b:'step',x:i.x,y:i.y};f.bufT=8}this.flick=m>.4;return i}
  brain(f){const o=this.p,d=this.dist(),L=f.ai,i={x:0,y:0,btn:null,guard:false};this.think-=1;
    if(this.o.tutor&&this.o.tutor.passive)return{x:d>2.2?1:0,y:0,btn:null,guard:false};
    if(o.st=='down'||o.st=='getup'||o.inv>0){i.x=d<2.1?-1:0;i.y=f.ob;return i}
    // react to what the player throws
    if(o.st=='atk'&&o.t==2+Math.round((1-L)*4)&&d<2.6){const r=Math.random();if(r<.08+L*.42)this.plan={k:'guard',t:16+Math.random()*14|0};else if(r<.10+L*.5&&L>.5)this.plan={k:'step',t:1}}
    if(this.shots.length&&this.shots[0].f===o&&this.shots[0].t==6&&Math.random()<.12+L*.45)this.plan=Math.random()<.5?{k:'step',t:1}:{k:'guard',t:26};
    const my=RIVAL[f.sty];
    if(this.think<=0||!this.plan){this.think=20+Math.random()*(46-L*28)|0;const r=Math.random();
      if(f.met>=100&&d<1.9&&r<.25+L*.3)this.plan={k:'btn',b:'super'};
      else if(my&&f.met>=45&&Math.random()<.16+L*.2+(f.bar?.1:0))this.plan={k:'pow',b:my[Math.random()*my.length|0]};
      else if(d>2.6)this.plan=r<.74+L*.1?{k:'go'}:r<.92?{k:'orb'}:{k:'btn',b:'fhp'};
      else if(d>1.75)this.plan=r<.34+L*.3?{k:'btn',b:['fhp','flp','fhk','flk'][Math.random()*4|0]}:r<.66?{k:'go'}:r<.84?{k:'orb'}:{k:'back'};
      else this.plan=r<.34+L*.42?{k:'btn',b:f.S.ai[Math.random()*f.S.ai.length|0]}:r<.44+L*.38&&o.gT>30&&o.guard?{k:'btn',b:'throw'}:r<.86?{k:'back'}:{k:'guard',t:20};
      if(this.plan.k=='orb')f.ob=Math.random()<.5?-1:1}
    const p=this.plan;if(p.k=='go')i.x=1;else if(p.k=='back')i.x=-1;else if(p.k=='orb'){i.y=f.ob;i.x=.2}else if(p.k=='guard'){i.guard=true;if(--p.t<=0)this.plan=null}else if(p.k=='step'){i.btn='step';i.y=Math.random()<.5?-1:1;this.plan=null}else if(p.k=='pow'){i.btn=p.b;i.pow=1;this.plan={k:'hold'}}else if(p.k=='btn'){i.btn=p.b;this.plan={k:'hold'};if(p.b!='throw'&&p.b!='super')f.follow=Math.random()<.3+L*.5?1+(Math.random()*(1+L*2.2)|0):0}
    if(f.st=='atk'&&f.did&&f.follow>0&&f.mv.c){const k=Object.keys(f.mv.c);i.btn=k[Math.random()*k.length|0];f.follow--}
    if(i.btn){f.buf={b:i.btn,x:i.x,y:i.y,pow:i.pow};f.bufT=11}return i}
  /** Turn a buffered press into a move, as soon as the body is able. Returns true if one began. */
  tryAct(f){const B=f.buf;if(!B)return false;if(f.bufT--<=0){f.buf=null;return false}
    const me=f===this.p,atk=f.st=='atk',m=f.mv,on=atk&&!f.sup;
    // a strike that touched something can be cut short at once; one that missed has to come back first
    const link=on&&(f.did?f.t>=f.st0+2:f.t>=f.st0+m.ac+(me?3:6));if(!(f.st=='free'||link||me&&f.st=='block'&&f.t>6))return false;
    const b=B.b,take=()=>{f.buf=null;f.guard=0;return true};
    if(b=='super'){f.buf=null;if(f.met>=100)return this.sup(f);if(me){this.g.sfx.no?.();this.g.ui.need?.(1)}return false}
    if(b=='power'||PK[b]||B.pow){f.buf=null;let k=B.pow?b:PK[b]||this.cur;if(me&&!this.g.knows(k)){this.g.sfx.no?.();return false}return this.cast(f,k)}
    if(b=='step'){f.set('step');f.pw=null;f.mv=null;if(f.tr){f.tr.on=false;f.tr=null}f.a.cross(.06);f.a.custom=null;f.sd=B.y<-.2?-1:B.y>.2?1:Math.abs(B.x||0)>.3?0:(Math.random()<.5?-1:1);f.sx=f.sd?0:Math.sign(B.x);f.inv=13;this.g.sfx.whoosh?.(.2);this.g.fx.dust(f.a.pos,.7);return take()}
    if(b=='throw'||me&&B.g&&(b=='lp'||b=='hp')){f.set('grab');f.mv=null;f.a.cross(.06);f.a.custom=p=>{p.sample('lunge',lerp(5,13,clamp(f.t/9)));p.h[0]=p.h[2]=0};return take()}
    if(me){const L=STR[b];if(!L)return take()&&false;if(f.sn>=6)return false;const d=this.dist(),far=d>f.reach(L[Math.min(f.str[b]||0,L.length-1)]).d+2.1;
      if(far&&f.st=='free'){f.set('dash');f.next=b;this.g.sfx.whoosh?.(.4);this.g.fx.dust(f.a.pos,1);return take()}
      const n=L[(f.str[b]||0)%L.length];const s={...f.str,[b]:(f.str[b]||0)+1},c=f.sn+1;this.begin(f,n);f.str=s;f.sn=c;return take()}
    // rivals: raw button codes from their own style sheet
    if(atk){const n=m.c?.[b];if(!f.did||!n)return false;this.begin(f,n);return take()}
    const n=f.S[b];if(n){this.begin(f,n);return take()}f.buf=null;return false}
  sup(f){f.met=0;f.set('sup');f.sN=-1;f.sHit=0;f.inv=999;this.supBy=f;this.supT=0;this.stop=0;f.a.custom=null;f.a.stance=f.S.st;f.a.mood='Angry';f.a.aura(1,f.S.col);this.g.sfx.super?.(f.a.f.sex,f.a.name);this.g.ui.super(f.a.name,f===this.p);P.fx.line=f.S.col;return true}
  dmg(f,o,m,mul=1){const sc=Math.max(.3,Math.pow(.88,o.combN||0));let d=m.dmg*mul*f.pow*sc;if(o===this.p)d*=this.o.dmgIn||.62;o.hp-=d;o.combN=(o.combN||0)+1;o.combD=(o.combD||0)+d;f.met=Math.min(100,f.met+Math.min(m.dmg,16)*.85);o.met=Math.min(100,o.met+m.dmg*.7);if(f===this.p){this.seen.hits++;this.seen.maxc=Math.max(this.seen.maxc,o.combN);if(o.combN>1)this.g.ui.combo(o.combN,Math.round(o.combD))}
    if(o.hp<=0){if(o.bar<o.bars-1){o.bar++;o.hp=o.max;o.phase=1;this.phase(o)}else{o.hp=0;return true}}return false}
  phase(o){o.inv=80;this.slowT=.5;this.slow=.25;this.stop=8;P.fx.impact=2;this.impT=.1;o.a.aura(1,o.S.col);this.g.after?.(1.2,()=>o.st!='pow'&&o.a.aura(0));o.met=Math.max(o.met,70);o.ai=Math.min(1,o.ai+.12);this.g.ui.phase?.(o);this.o.onPhase?.(this)}
  land(f){ // does the active limb connect?
    const o=this.other(f),d=this.dist(),me=f===this.p;if(d>f.R.d+(me?.42:.26)+(o.st=='air'?.3:0))return;const to=Math.atan2(o.a.pos.x-f.a.pos.x,o.a.pos.z-f.a.pos.z);if(Math.abs(wrapA(to-f.a.yaw))>(me?1.2:.8))return;
    if(o.inv>0||o.st=='down'||o.st=='getup'||o.st=='thrown'||o.ko)return;f.did=true;this.connect(f,o,f.mv,this.contact(f,o))}
  // the limb, pulled onto the surface of whoever it struck
  contact(f,o){const h=f.a.bone(f.R.bn).clone(),dx=h.x-o.a.pos.x,dz=h.z-o.a.pos.z,l=Math.hypot(dx,dz)||1,r=.17;h.x=o.a.pos.x+dx/l*Math.min(l,r);h.z=o.a.pos.z+dz/l*Math.min(l,r);h.y=clamp(h.y,o.a.pos.y+.25,o.a.pos.y+o.a.f.height*.97);return h}
  connect(f,o,m,at){const air=o.st=='air';if(o.inv>0||o.st=='down'||o.st=='getup'||o.ko)return;
    if(o.guard&&!air&&!m.ub&&(o.st=='free'||o.st=='block')){
      if(o.gT<10&&f.st=='atk'){this.g.fx.block(at);this.g.fx.put(3,at,3.6,'#ffffff',.25);this.g.pfx.put(RING,at,2.6,{col:'#bff4ff',dur:.35});o.met=Math.min(100,o.met+22);f.set('stun');f.hs=o.teach?46:42;f.a.custom=null;f.a.hit('high',1,1);this.stop=11;this.slow=.35;this.slowT=.28;this.g.sfx.parry?.();P.fx.flash=.35;this.g.ui.word('PARRY','見切り');rumble(.3,.9,110);o.a.cross(.05);if(o===this.p)this.o.tutor?.did?.('parry');return}
      o.set('block');o.hs=m.bs;o.a.hit('mid',.45);o.gd=(o.gd??1)-(m.gb||.09)-m.p*.05;this.push(f,o,Math.abs(m.kb)*.6);this.stop=4+m.p*3|0;this.g.fx.block(at);this.g.pfx.put(SPARK,at,1.3,{col:'#9aeaff',dur:.25});this.g.sfx.block?.(m.p);rumble(.1,.3,60);if(o===this.p)this.o.tutor?.did?.('guard');if(o.gd<=0){o.gd=1;o.set('stun');o.hs=54;o.guard=0;o.a.custom=null;this.g.ui.word('GUARD BREAK','崩し');this.g.sfx.break?.();this.g.fx.hit(at,1,'#8affff');this.stop=12}return}
    // big men swing through light hits; so does anyone in the middle of a power
    const tough=o.S.armor&&o.st=='atk'&&o.mv.p>=.8&&o.t<o.st0&&!f.sup&&!o.arm||o.st=='pow'&&o===this.p&&o.t<26&&m.p<.9;
    if(tough){o.arm=true;this.dmg(f,o,m,.5);if(o.hp<=0){this.kill(f,o);return}o.a.f.flash(.7);o.fl=.08;this.stop=6;this.g.fx.hit(at,.4,'#5ac8ff');this.g.sfx.hit?.(.3);return}
    const ctr=(o.st=='atk'&&!o.did||o.st=='pow')&&!air;if(o.st=='pow')this.endPow(o);const dead=this.dmg(f,o,m,ctr?1.25:1);if(ctr&&m.p>.4)this.g.ui.word('COUNTER','返し');this.impact(f,o,m,at,ctr,dead)}
  push(f,o,k){const d=Math.atan2(o.a.pos.x-f.a.pos.x,o.a.pos.z-f.a.pos.z);o.kx=Math.sin(d)*k;o.kz=Math.cos(d)*k}
  impact(f,o,m,at,ctr,dead){const pw=m.p,col=f.pw?.col||f.S.col,G=this.g;if(o.tr){o.tr.on=false;o.tr=null}o.a.shout=0;o.mv=null;o.guard=0;o.arm=false;o.rush=0;o.str={};o.sn=0;
    G.fx.hit(at,pw+(ctr?.25:0),col);G.pfx.put(SPARK,at,1.0+pw*1.3,{col:'#fff0c0',dur:.3+pw*.15});G.pfx.light(1,at,m.shock?'#5ae4ff':'#ffd9a0',3+pw*3,.14,.25+pw*.35);if(pw>.8)G.pfx.put(RING,at,1.4+pw*1.0,{col,dur:.3});
    G.sfx.hit?.(pw,m.lv);if(pw>.4)G.sfx.pain?.(o.a.f.sex,pw);this.stop=Math.round(5+pw*8+(ctr?4:0));this.shake=Math.max(this.shake,.05+pw*.18);rumble(.3+pw*.6,.4,80+pw*90);o.a.f.flash(.30+pw*.2);o.fl=.035;o.a.mood='Sorrow';o.md=.5;
    if(m.shock){o.shock=44;G.sfx.zap(.7)}if(m.burn){o.burn=70;o.burnC=m.burn}
    if(pw>=.8&&!f.sup||dead){P.fx.impact=dead||ctr?2:pw>=.9?1:0;this.impT=dead?.12:.035;const s=V.copy(at).project(G.cam);P.fx.cx=s.x*.5+.5;P.fx.cy=s.y*.5+.5;P.fx.speed=1;P.fx.line='#ffffff';if(this.impT&&!dead){this.slow=.45;this.slowT=.10}}
    if(dead){this.kill(f,o);return}
    const air=o.st=='air';if(m.up&&!air||air||m.kd){const n=o.combN||1;this.push(f,o,(m.kd&&!air?m.kb*.8:air?(m.kd?3.4:1.0):m.kb));o.vy=m.up?(air?Math.max(3,m.up*.8-n*.3):m.up):air?(m.kd?2.4:Math.max(1.6,4-n*.28)):3.1;this.launch(o,m.kd&&!m.up)}
    else{o.set('hurt');o.hs=m.hs+(ctr?8:0);this.push(f,o,m.kb);o.a.cross(.04);o.a.custom=null;o.a.stance=o.S.st;o.a.hit(m.lv,.75+pw*.95,/right/.test(f.R?.bn||'')?1:-1)}}
  launch(o,hard){const was=o.st=='air';o.set('air');o.hard=hard;if(!was){o.a.cross(.06);o.ft=2}o.a.custom=p=>{p.sample('fall_back',clamp(o.ft,0,30));const k=clamp((o.a.pos.y-o.gy)/1);p.h[0]=p.h[2]=0;p.h[1]=lerp(p.h[1],Math.max(p.h[1],.52),k);p.rot('leftUpperArm',0,0,k*.5);p.rot('rightUpperArm',0,0,-k*.5)}}
  kill(f,o){this.endPow(o);o.ko=true;o.vy=4;this.push(f,o,4.6);this.launch(o,true);this.over=.001;this.win=f===this.p;this.slow=.16;this.slowT=1.0;this.stop=16;this.g.sfx.ko?.();this.g.ui.ko(this.win)}
  leave(){if(this.over||this.gone)return;this.gone=true;this.finish('left')}
  finish(r){if(this.done)return;this.done=r;for(const s of this.shots)this.g.pfx.free(s.fx);this.shots=[];for(const f of[this.p,this.e]){this.endPow(f);if(f.tr)f.tr.on=false;f.a.f.flash(0);f.a.f.ghost(0);f.a.shout=0;f.a.mood=null;f.a.pos.y=f.gy??f.a.pos.y;if(f.st!='down'||!f.ko){f.a.cross(.25);f.a.custom=null}f.a.stance=null}this.g.save.met=Math.round(this.p.met);P.fx.speed=0;P.fx.impact=0;this.g.onEnd(r,this)}
  step(){const p=this.p,e=this.e;this.time+=STEP;
    if(this.intro>0){this.intro-=STEP;for(const f of[p,e]){f.gy=heightAt(f.a.pos.x,f.a.pos.z);f.a.pos.y=f.gy}const d=this.dist();const want=2.1;const k=(want-d)*.07,dx=(e.a.pos.x-p.a.pos.x)/d,dz=(e.a.pos.z-p.a.pos.z)/d;p.a.pos.x-=dx*k*.5;p.a.pos.z-=dz*k*.5;e.a.pos.x+=dx*k*.5;e.a.pos.z+=dz*k*.5;for(const f of[p,e]){collide(f.a.pos);this.face(f,.15);f.a.speed=0}if(this.intro<=0){this.g.ui.go?.();this.g.sfx.go?.()}return}
    if(this.supBy)return this.supStep();this.tickShots();
    for(const f of[p,e]){const o=this.other(f),a=f.a,me=f===p;f.t++;f.gy=heightAt(a.pos.x,a.pos.z);if(f.inv>0&&f.inv<900)f.inv--;f.gd=Math.min(1,(f.gd??1)+.0011);if(!this.over)f.met=Math.min(100,f.met+(me?.075:.045));if(f.md>0&&(f.md-=STEP)<=0)a.mood=me?null:'Angry';
      if(f.shock>0){f.shock--;if(f.shock%5==0){const c=a.bone('chest');this.g.pfx.bolt(V.copy(c).add(V2.set((Math.random()-.5)*1.1,(Math.random()-.5)*1.7,(Math.random()-.5)*.6)),V2.set(c.x+(Math.random()-.5)*1.1,c.y+(Math.random()-.5)*1.7,c.z+(Math.random()-.5)*.6),.3,{col:'#5ae4ff',dur:.12});this.g.pfx.light(1,c,'#5ae4ff',5,.12,.7);a.hit(Math.random()<.5?'high':'mid',.4,Math.random()<.5?1:-1)}}
      if(f.burn>0){f.burn--;if(f.burn%5==0){const c=a.bone(['chest','spine','head','leftUpperLeg'][f.burn/5&3]);this.g.pfx.put(FLAME,c,.75,{sy:1.1,mode:1,col:f.burnC.col,c2:f.burnC.c2,dur:.4});this.g.pfx.light(1,c,f.burnC.col,5,.2,.6)}}
      if(f.st!='hurt'&&f.st!='air'&&f.st!='thrown'&&f.st!='down'&&f.st!='stun')if(f.combN){f.combT=(f.combT||0)+1;if(f.combT>14){f.combN=0;f.combD=0;f.combT=0}}
      a.speed=0;let vx=0,vz=0;const d=this.dist(),dir=Math.atan2(o.a.pos.x-a.pos.x,o.a.pos.z-a.pos.z);
      if(this.over){if(f.st=='atk'&&f.t>f.st0+f.mv.ac+f.mv.rc||f.st=='dash')this.idle(f);f.guard=0}
      else{const i=me?this.input(f):this.brain(f);
        // guarding cuts the tail off your own strikes
        if(me&&i.guard&&f.st=='atk'&&!f.sup&&f.t>f.st0+f.mv.ac+2&&!f.buf)this.idle(f);
        if(f.st=='free'){const g=i.guard;if(g&&!f.guard){f.gT=0;a.cross(.05)}f.guard=g?1:0;f.gT++;a.stance=g?'guard':f.S.st}else if(f.st=='block')f.gT=99;else f.guard=0;
        const did=this.tryAct(f);
        if(!did&&f.st=='free'&&!f.guard){const fw=i.x>0?(d>3?5.2:3.1):2.4;let k=i.x*fw;if(d<.95&&k>0)k=0;const y=i.y*2.1*(me?this.scrY||1:1);vx=Math.sin(dir)*k+Math.cos(dir)*y;vz=Math.cos(dir)*k-Math.sin(dir)*y;const v=Math.hypot(vx,vz);if(v>.2){a.gait=i.x<-.2?'walk_back':'walk';a.speed=v}else a.gait='walk'}}
      if(f.st=='atk'){const m=f.mv;if(f.t<=f.st0+1&&!f.sup){ // close the last metre so the limb arrives where the body is
          const left=Math.max(1,f.st0-f.t),gap=d-f.R.d,mx=me?2.6:.7+.7*f.ai;f.gone??=0;if(f.t==1)f.gone=0;let v=clamp(gap/left*60,-2.4,me?19:9);if(f.gone>=mx&&v>0)v=0;f.gone+=Math.max(0,v)*STEP;vx+=Math.sin(dir)*v;vz+=Math.cos(dir)*v;if(f.t<f.st0*(me?1:.75))this.face(f,.35,f.R.off)}
        if(f.t>=f.st0&&f.t<f.st0+m.ac&&!f.did)this.land(f);if(f.t==f.st0+m.ac+2&&f.tr){f.tr.on=false;f.tr=null}if(f.t>f.st0+m.ac+m.rc)this.idle(f)}
      else if(f.st=='dash'){a.speed=9;vx=Math.sin(dir)*9.5;vz=Math.cos(dir)*9.5;this.face(f,.5);if(d<2.7||f.t>40){const b=f.next;f.set('free');f.buf={b,x:0,y:0};f.bufT=4;this.tryAct(f)}}
      else if(f.st=='pow'){if(f.wait>0){f.wait--;f.t--;if(f.wait%5==0)this.g.pfx.put(RING,a.bone('chest'),2.2,{col:f.pw.col,dur:.3});this.face(f,.3);if(f.wait==0)f.t=0}else{const w=f.pw;this.face(f,f.pk=='quake'&&f.t>22?0:.3);w.tick(this,f,o,f.t);if(f.rush){vx+=Math.sin(dir)*f.rush;vz+=Math.cos(dir)*f.rush}if(f.pw&&f.t>w.end){this.endPow(f);this.idle(f)}}}
      else if(f.st=='grab'){if(f.t<9&&d>1){vx=Math.sin(dir)*Math.min(9,(d-1)*20);vz=Math.cos(dir)*Math.min(9,(d-1)*20)}if(f.t==9&&d<1.6&&o.st!='air'&&o.st!='down'&&o.st!='getup'&&o.inv<=0){if(!me&&(I.down.throw||p.buf&&p.buf.g)||me&&Math.random()<e.ai*.16&&!this.o.tutor){this.g.ui.word('BREAK','抜け');this.push(f,o,3);this.push(o,f,3);this.idle(f);this.g.sfx.block?.(.6);this.g.fx.block(o.a.bone('chest'))}else this.toss(f,o)}if(f.t>28)this.idle(f)}
      else if(f.st=='step'){const k=1-f.t/16;if(f.sx){vx=Math.sin(dir)*f.sx*7*k;vz=Math.cos(dir)*f.sx*7*k}else{const y=f.sd*(me?this.scrY||1:1)*6.6*k;vx=Math.cos(dir)*y;vz=-Math.sin(dir)*y}a.speed=2;a.lc=null;if(f.t>=16)this.idle(f)}
      else if(f.st=='block'){if(f.t>=f.hs)f.set('free')}
      else if(f.st=='hurt'||f.st=='stun'){if(f.st=='stun')a.sp.hdZ[0]=Math.sin(f.t*.2)*.2;if(f.t>=f.hs)this.idle(f)}
      else if(f.st=='air'||f.st=='thrown'){f.vy-=(f.st=='air'?14.5+(f.combN||0)*.5:14)*STEP;a.pos.y+=f.vy*STEP;f.ft=Math.min(f.vy>0?12:24,f.ft+(f.vy>0?.42:.8));if(a.pos.y<=f.gy&&f.vy<0){a.pos.y=f.gy;this.g.fx.dust(a.pos,1.5);this.g.sfx.thud?.(f.hard?1:.6);this.shake=Math.max(this.shake,.08);if(f.hard&&!f.bn){f.bn=true;f.vy=2.1;f.kx*=.6;f.kz*=.6}else{f.bn=false;f.set('down');f.combT=0}}}
      else if(f.st=='down'){f.ft=Math.min(30,f.ft+.8);if(f.ko){f.kx*=.9;f.kz*=.9}else if(f.t>(me?18:34)){f.set('getup');f.inv=60;a.cross(.12);const n=CL.getup.n;a.custom=q=>{q.sample('getup',lerp(n*.1,n-1,ss(0,1,f.t/(me?44:62))));q.h[0]=q.h[2]=0}}}
      else if(f.st=='getup'){if(f.t>=(me?44:62)){this.idle(f);f.inv=me?18:3;f.combN=0;f.combD=0}}
      const fr=f.st=='air'?.992:.86;a.pos.x+=(vx+f.kx)*STEP;a.pos.z+=(vz+f.kz)*STEP;f.kx*=fr;f.kz*=fr;const wall=collide(a.pos,.42);if(wall&&f.st=='air'&&Math.hypot(f.kx,f.kz)>2.2&&!f.wl){f.wl=true;f.kx*=-.25;f.kz*=-.25;f.vy=Math.max(f.vy,2.6);this.g.fx.hit(a.bone('chest'),.6,'#e8dcff');this.g.sfx.thud?.(1);this.shake=.2;this.stop=6}if(f.st=='free')f.wl=false;
      if(f.st=='free'||f.st=='block')this.face(f,.26);if(f.st!='air'&&f.st!='thrown')a.pos.y=f.gy;
      if(f.S.glitch&&f.st=='free'&&!this.over&&Math.random()<.004&&f!==p){this.g.fx.static(a.bone('chest'),2.6);const s=Math.random()<.5?1:-1,A=dir+Math.PI+s*1.9;const nx=o.a.pos.x+Math.sin(A)*1.9,nz=o.a.pos.z+Math.cos(A)*1.9;if(free(nx,nz,.6)){a.pos.x=nx;a.pos.z=nz;a.lastPos.copy(a.pos);this.g.fx.static(V.set(nx,1.3+f.gy,nz),2.6);this.g.sfx.static?.()}}
    }
    // bodies don't overlap
    const d=this.dist();if(d<.72&&![p,e].some(f=>['down','air','pow'].includes(f.st))){const k=(.72-d)/2,dx=(e.a.pos.x-p.a.pos.x)/(d||1),dz=(e.a.pos.z-p.a.pos.z)/(d||1);p.a.pos.x-=dx*k;p.a.pos.z-=dz*k;e.a.pos.x+=dx*k;e.a.pos.z+=dz*k}
    if(!this.over){if(d>9.5&&p.st=='free')return this.leave();if(I.down.leave){this.leaveT+=STEP;if(this.leaveT>.7)return this.leave()}else this.leaveT=Math.max(0,this.leaveT-STEP*3)}
    else{this.over+=STEP;if(this.over>2.3)this.finish(this.win?'win':'lose')}
  }
  toss(f,o){if(o.st=='pow')this.endPow(o);f.set('atk');f.mv=MV.rising;f.st0=6;f.R=f.reach('jab');f.did=true;f.t=8;f.a.cross(.06);const c=CL.over;f.a.custom=p=>{p.sample('over',lerp(3,c.c+9,ss(0,1,(f.t-8)/26)));p.h[0]=p.h[2]=0};o.guard=0;const dead=this.dmg(f,o,{dmg:19,p:.8});const A=f.a.yaw+Math.PI;o.a.pos.x=f.a.pos.x+Math.sin(f.a.yaw)*.6;o.a.pos.z=f.a.pos.z+Math.cos(f.a.yaw)*.6;o.kx=Math.sin(A)*4.2;o.kz=Math.cos(A)*4.2;o.vy=3.9;this.launch(o,true);this.stop=5;this.g.sfx.whoosh?.(1);this.g.sfx.pain?.(o.a.f.sex,.8);if(o===this.e)this.o.tutor?.did?.('throw');if(dead){this.kill(f,o);o.kx=Math.sin(A)*4}}
  supStep(){const f=this.supBy,o=this.other(f);this.supT++;const T0=54,list=SUPER[f.sty],n=list.length;for(const x of[f,o])x.gy=heightAt(x.a.pos.x,x.a.pos.z);
    if(this.supT<T0){P.fx.speed=.55;P.fx.cx=.5;P.fx.cy=.5;f.a.speed=0;if(this.supT%6==1){const c=f.a.bone('chest');this.g.pfx.put(FLAME,V.set(c.x,c.y-.2,c.z),1.7,{sy:2.7,mode:1,col:f.S.col,c2:'#fff0c0',dur:.36,pull:-.4});this.g.pfx.light(0,c,f.S.col,9,.3,1.1)}return}
    if(this.supT==T0){P.fx.speed=0;if(this.dist()>4.2||o.inv>0||o.st=='down'||o.st=='getup'){this.supWh=true}else{if(o.st=='pow')this.endPow(o);o.inv=0;o.guard=0;o.a.custom=null;o.set('hurt');o.hs=999;o.a.pos.y=o.gy;this.g.fx.dust(f.a.pos,1.2)}this.begin(f,list[0],true);f.sN=0;f.t=5;this.place(f,o);return}
    f.t++;const m=f.mv;this.face(f,.5,f.R.off);if(!this.supWh)this.face(o,.5);
    if(f.t==f.st0&&!this.supWh){const last=f.sN==n-1,at=this.contact(f,o);this.dmg(f,o,{dmg:last?14:7,p:1});if(o.hp<=0&&!last)o.hp=.5;this.g.fx.hit(at,last?1.5:.7,f.S.col);this.g.pfx.put(SPARK,at,last?4.5:2.4,{col:'#fff0c0',dur:.4});this.g.pfx.put(RING,at,last?5:2.4,{col:f.S.col,dur:.35});this.g.pfx.light(1,at,f.S.col,last?14:8,.25,1.1);this.g.sfx.hit?.(last?1:.65);o.a.f.flash(.6);o.fl=.05;o.a.hit(f.sN%2?'high':'mid',1.1,f.sN%2?1:-1);this.stop=last?14:4;this.shake=last?.3:.1;P.fx.speed=.7;P.fx.line=f.S.col;P.fx.impact=last?2:0;this.impT=.1;const d=Math.atan2(o.a.pos.x-f.a.pos.x,o.a.pos.z-f.a.pos.z);for(const x of[f,o]){x.a.pos.x+=Math.sin(d)*.16;x.a.pos.z+=Math.cos(d)*.16;collide(x.a.pos)}rumble(.8,.8,90);
      if(last){this.end(f);this.push(f,o,5);if(o.hp<=.5&&o.bar>=o.bars-1){o.hp=0;this.kill(f,o)}else{o.vy=6.2;o.hs=0;this.launch(o,true)}return}}
    if(f.t>=f.st0+4&&f.sN<n-1){f.sN++;this.begin(f,list[f.sN],true);f.t=Math.round(f.st0*.5);this.place(f,o)}
    else if(f.t>f.st0+m.ac+m.rc)this.end(f),this.idle(f)}
  // stand exactly one strike away
  place(f,o){if(this.supWh)return;const d=Math.atan2(o.a.pos.x-f.a.pos.x,o.a.pos.z-f.a.pos.z),D=f.R.d;f.a.pos.x=o.a.pos.x-Math.sin(d)*D;f.a.pos.z=o.a.pos.z-Math.cos(d)*D}
  end(f){this.supBy=null;this.supWh=false;f.inv=0;f.sup=false;f.a.aura(0);f.a.mood=null;P.fx.speed=0;f.did=true}
  face(f,k,off=0){const o=this.other(f);const t=Math.atan2(o.a.pos.x-f.a.pos.x,o.a.pos.z-f.a.pos.z)-off;f.a.setYaw(f.a.yaw+wrapA(t-f.a.yaw)*k)}
  update(dt){ // real dt; returns the time scale for the rest of the world
    if(this.done)return 1;if(this.impT>0&&(this.impT-=dt)<=0){P.fx.impact=0;if(!this.supBy)P.fx.speed=0}P.fx.flash=Math.max(0,P.fx.flash-dt*5);
    // take presses here, once per rendered frame, so none can fall between two ticks of the rules
    if(!this.over)for(const b of BTN)if(I.hit[b]){this.press(b);break}
    for(const f of[this.p,this.e]){if(f.fl>0&&(f.fl-=dt)<=0)f.a.f.flash(0);f.disp=damp(f.disp,f.hp,f.disp>f.hp?3:9,dt)}
    if(this.slowT>0&&(this.slowT-=dt)<=0)this.slow=1;this.acc+=dt*this.slow;let n=0;while(this.acc>=STEP&&n<5&&!this.done){this.acc-=STEP;n++;if(this.stop>0)this.stop--;else this.step()}if(n==5)this.acc=0;
    return this.stop>0?0:this.slow}
  /** after the bodies are posed: whoever was just hit shudders for as long as time stands still */
  after(){if(this.stop>1)for(const f of[this.p,this.e])if(f.st=='hurt'||f.st=='air'||f.st=='block'){const h=f.a.f.bones.hips;h.position.x+=Math.sin(this.stop*3.1)*.022;h.position.z+=Math.cos(this.stop*2.7)*.014}}
  camera(dt,cam){ // side-on, damped, swings in from wherever exploration left it
    const p=this.p.a,e=this.e.a,d=this.dist();const mx=(p.pos.x+e.pos.x)/2,mz=(p.pos.z+e.pos.z)/2,gy=Math.max(this.p.gy||0,this.e.gy||0),hy=Math.max(p.pos.y,e.pos.y)-gy;const want=Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z);if(d>.6)this.ang+=wrapA(want-this.ang)*(1-Math.exp(-3.2*dt));
    const tall=cam.aspect<1,pow=this.p.st=='pow'||this.e.st=='pow';
    let A=this.ang+Math.PI/2*this.side-this.side*.16,dist=clamp(2.75+d*.62+hy*.7+(pow?.5:0),3.3,8.4),y=1.18+hy*.42,ly=1.08+hy*.5,fov=38,roll=0,fx=mx,fz=mz;
    if(this.intro>0){const k=clamp(this.intro/1.1);A-=this.side*k*.9;dist*=1-k*.2;y-=k*.45}
    if(this.supBy){const f=this.supBy,u=this.supT/54;if(u<1){A=f.a.yaw+this.side*(1.05-u*.25)*(f===this.p?1:-1);dist=1.95-u*.35;fx=f.a.pos.x;fz=f.a.pos.z;y=1.5;ly=1.52;fov=46;roll=.12}else{A+=this.side*.35;dist*=.86;y=.95;roll=.05}}
    else if(this.over){const f=this.win?this.p:this.e,u=clamp(this.over/2.2);A+=this.side*(.5*u);dist=lerp(dist,3.4,ss(0,.6,u));y=lerp(y,.75,u);ly=lerp(ly,1.25,u)}
    const cut=this.supBy&&this.supT<3;// how far back the camera can sit at an angle, and whether a wall would cut across either fighter
    const room=a=>{let D=dist;for(let q=.8;q<=dist;q+=.3)if(!free(fx+Math.sin(a)*q,fz+Math.cos(a)*q,.25)){D=Math.max(1.3,q-.35);break}const X=fx+Math.sin(a)*D,Z=fz+Math.cos(a)*D;let bad=0;for(const f of[p,e])for(const[w,c]of[[1,1.8],[1.9,.9]]){const x=mx+(f.pos.x-mx)*w-X,z=mz+(f.pos.z-mz)*w-Z;for(let u=.12;u<.94;u+=.12)if(!free(X+x*u,Z+z*u,.12)){bad+=c;break}}return{D,s:D-bad}};
    let D=dist;if(this.supBy)D=room(A).D;else{const sd=this.side,opt=o=>this.over?A+o*sd:this.ang+Math.PI/2*sd-sd*.16+o*sd,q=this.wall||0;let b=room(opt(q)),bo=q;if(b.s<dist*.85||q)for(const o of[0,.25,-.25,.5,-.5,.75,-.75]){const r=room(opt(o));if(r.s>b.s+(o?.5:-.2)){b=r;bo=o}}
      if(b.s<dist*.7&&(this.flipT||0)<this.time){const o=room(this.ang-Math.PI/2*sd+sd*.16);if(o.s>b.s+.8){this.side=-sd;this.flipT=this.time+2.5;b=o;bo=0}}this.wall=bo;if(this.intro<=0||bo){A=this.over?A+bo*this.side:this.ang+Math.PI/2*this.side-this.side*.16+bo*this.side}D=b.D}
    if(D<dist)fov=clamp(2*Math.atan(Math.tan(fov*Math.PI/360)*dist/D)*180/Math.PI,fov,78);
    const c=this.camC??={x:cam.position.x,y:cam.position.y,z:cam.position.z,lx:mx,ly:gy+1.3,lz:mz,f:cam.fov,r:0};const k=cut?1:1-Math.exp(-(this.intro>0?5.2:this.over?3:9)*dt);const tx=fx+Math.sin(A)*D,tz=fz+Math.cos(A)*D,ty=Math.max(gy,heightAt(tx,tz))+y;c.x+=(tx-c.x)*k;c.y+=(ty-c.y)*k;c.z+=(tz-c.z)*k;const k2=cut?1:1-Math.exp(-11*dt);c.lx+=(fx-c.lx)*k2;c.ly+=(gy+ly-c.ly)*k2;c.lz+=(fz-c.lz)*k2;c.f+=(fov-c.f)*k;c.r+=(roll-c.r)*k;
    this.shake=Math.max(0,this.shake-dt*.7);const s=this.shake,h=()=>(Math.random()-.5)*s;cam.position.set(c.x+h(),c.y+h(),c.z+h());cam.fov=c.f*(tall?1.45:1);cam.updateProjectionMatrix();if(I.mode=='touch'&&!tall){cam.projectionMatrix.elements[8]+=.17;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}cam.lookAt(c.lx+h()*.5,c.ly+h()*.5,c.lz);cam.rotateZ(c.r);
    // which way is "toward the opponent" on screen
    V.setFromMatrixColumn(cam.matrixWorld,0);const dx=e.pos.x-p.pos.x,dz=e.pos.z-p.pos.z;const s1=V.x*dx+V.z*dz;if(Math.abs(s1)>.25*d)this.scr=s1>0?1:-1;this.scr??=1;const px=Math.cos(want),pz=-Math.sin(want);const cx=mx-c.x,cz=mz-c.z;this.scrY=px*cx+pz*cz>0?-1:1}
}
