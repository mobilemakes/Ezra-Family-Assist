// A living figure: blends captured motion, adds springs for cloth and hair, hit reactions, faces and lip flaps.
import * as T from 'three';
import {Figure} from './chars.js';
import {CL,Pose} from './anim.js';
import {clamp,lerp,damp,wrapA} from './util.js';
const E=new T.Euler(),Q=new T.Quaternion(),V=new T.Vector3(),V2=new T.Vector3();
const TMP=new Pose(),TMP2=new Pose();
const FING=['Thumb','Index','Middle'],SEG=['Proximal','Intermediate','Distal'];
export class Actor{
  constructor(data,o={}){
    this.f=new Figure(data,o);this.name=data.h.name;this.pos=this.f.root.position;this.yaw=0;this.vel=new T.Vector3();this.speed=0;
    this.p=new Pose();this.from=new Pose();this.fade=0;this.fadeT=.001;this.phase=Math.random();this.t=Math.random()*9;this.fps=o.fps||0;this.acc=9;
    this.gait=o.gait||'walk';this.act=null;this.idle=o.idle||'idle';this.stance=null;this.fist=0;this.fistT=0;
    this.sp={};for(const k of['spX','spZ','chX','chY','hdX','hdY','hdZ','lgX','arX'])this.sp[k]=[0,0];
    this.cloth={hair:[0,0,0,0],coat:[0,0,0,0]};this.pv=new T.Vector3();this.lastPos=this.pos.clone();
    this.blink=1+Math.random()*3;this.talk=0;this.mood=null;this.moodW=0;this.look=null;this.lookY=0;this.lookX=0;this.y=0;this.lean=0;this.pitch=0;this.scale=1;this.air=null;this.setYaw(0);this.visible=true;
  }
  get root(){return this.f.root}
  setYaw(a){this.yaw=a;this.f.root.rotation.y=a}
  cross(t){this.from.copy(this.p);this.fade=this.fadeT=t}
  // play a one-shot clip; opt: rate, from, to, hold, up (upper body only), done
  play(clip,o={}){this.cross(o.fade??.12);this.act={clip,t:o.from??0,to:o.to??CL[clip].n-1,rate:o.rate??1,hold:o.hold,up:o.up,loop:o.loop,done:o.done,xz:o.xz??false};return this.act}
  stop(f=.18){if(this.act){this.cross(f);this.act=null}}
  aura(v,c){this.f.aura(v,c)}
  kick(k,v){this.sp[k][1]+=v}
  hit(level,pow,side=1){if(level=='high'){this.kick('hdX',-16*pow);this.kick('hdY',12*pow*side);this.kick('chX',-7*pow);this.kick('chY',7*pow*side)}else if(level=='low'){this.kick('lgX',9*pow);this.kick('spX',8*pow)}else{this.kick('spX',14*pow);this.kick('chX',10*pow);this.kick('hdX',8*pow);this.kick('arX',6*pow)}}
  update(dt,force){
    this.t+=dt;this.fade=Math.max(0,this.fade-dt);const v=V.copy(this.pos).sub(this.lastPos).divideScalar(Math.max(dt,.001));this.lastPos.copy(this.pos);if(v.lengthSq()>900)v.set(0,0,0);this.vel.lerp(v,.35);
    for(const k in this.sp){const s=this.sp[k];s[1]+=(-s[0]*170-s[1]*13)*dt;s[0]=clamp(s[0]+s[1]*dt,-1.1,1.1)}
    if(this.act){const a=this.act;a.t+=dt*30*a.rate;if(a.t>=a.to){if(a.loop)a.t=a.t-a.to+(a.loop===true?0:a.loop);else{a.t=a.to;if(!a.hold){const d=a.done;this.stop();d&&d()}else if(a.done){const d=a.done;a.done=null;d()}}}}
    const sp=this.speed;let gc=this.gait,rate;
    if(sp>.1){const w=CL[gc].sp*this.f.hipY,r=CL.run.sp*this.f.hipY,s=CL.sprint.sp*this.f.hipY;const c=sp<w*1.7?gc:sp<r*1.6?'run':'sprint';if(c!=this.lc){if(this.lc&&!this.act)this.cross(.16);this.lc=c}rate=sp/(CL[c].sp*this.f.hipY)/(CL[c].n/30);this.phase=(this.phase+dt*Math.min(rate,2.6)+1)%1}else this.lc=null;
    this.acc+=dt;const step=this.fps?1/this.fps:0;if(!force&&this.acc<step)return;const ad=this.acc;this.acc=step?this.acc%step:0;
    this.pose(Math.min(ad,.1));
  }
  pose(dt){
    const p=this.p,f=this.f,a=this.act;
    if(this.custom){this.custom(p,dt)}
    else if(a&&!a.up){p.sample(a.clip,a.t);if(!a.xz){p.h[0]=0;p.h[2]=0}}
    else{
      if(this.lc){p.sample(this.lc,this.phase*CL[this.lc].n);if(this.lc=='sprint'){p.rot('spine',.16,0,0)}if(this.stance){TMP.sample(this.stance,0);p.mix(TMP,.85,0)}}
      else if(this.stance){p.sample(this.stance,0);const b=Math.sin(this.t*7.4);p.h[1]+=b*.010-.006;p.h[0]=p.h[2]=0;p.rot('chest',b*.02+.02,0,0);p.rot('leftLowerArm',0,b*.03,0);p.rot('rightLowerArm',0,-b*.03,0)}
      else{p.sample(this.idle,this.t*30);p.h[0]=p.h[2]=0;p.rot('chest',Math.sin(this.t*1.7)*.012,0,0)}
      if(a&&a.up){TMP.sample(a.clip,a.t);p.mix(TMP,1,0)}
    }
    const s=this.sp;if(Math.abs(s.spX[0])+Math.abs(s.hdX[0])+Math.abs(s.hdY[0])+Math.abs(s.chX[0])+Math.abs(s.lgX[0])>.01){p.rot('spine',s.spX[0],0,s.spZ[0]);p.rot('chest',s.chX[0],s.chY[0],0);p.rot('neck',s.hdX[0]*.5,s.hdY[0]*.5,0);p.rot('head',s.hdX[0]*.6,s.hdY[0]*.6,s.hdZ[0]);p.rot('leftUpperArm',s.arX[0]*.4,0,0);p.rot('rightUpperArm',s.arX[0]*.4,0,0);if(s.lgX[0]>0){p.rot('leftUpperLeg',-s.lgX[0]*.7,0,0);p.rot('leftLowerLeg',s.lgX[0]*1.2,0,0);p.h[1]-=s.lgX[0]*.09}}
    // look at something
    let ty=0,tx=0;if(this.look&&!a){V2.copy(this.look);if(this.look.isActorHead)V2.y=0;const dx=this.look.x-this.pos.x,dz=this.look.z-this.pos.z;ty=clamp(wrapA(Math.atan2(dx,dz)-this.yaw),-1.1,1.1);const d=Math.hypot(dx,dz);tx=clamp(-Math.atan2((this.look.y||0)-(this.pos.y+this.f.height*.9),Math.max(d,.5)),-.4,.4)}
    this.lookY=damp(this.lookY,ty,7,dt);this.lookX=damp(this.lookX,tx,7,dt);if(Math.abs(this.lookY)>.01||Math.abs(this.lookX)>.01){p.rot('neck',this.lookX*.4,this.lookY*.4,0);p.rot('head',this.lookX*.6,this.lookY*.55,0)}
    if(this.fade>0){const k=1-this.fade/this.fadeT,e=k*k*(3-2*k);TMP2.copy(p);p.copy(this.from).mix(TMP2,e);this.p=p}
    p.apply(f);
    // fingers
    this.fist=damp(this.fist,(this.stance||this.fistT)?1:.28,18,dt);const c=this.fist*1.45;if(c!==this.fc){this.fc=c;for(const[sd,sg]of[['left',-1],['right',1]])for(const n of FING)for(const g of SEG){const b=f.bones[sd+n+g];if(n=='Thumb')b.rotation.set(0,sg*c*.35,sg*c*.1);else b.rotation.set(0,0,sg*c*(g=='Proximal'?.9:1.05))}}
    // cloth and hair springs react to body velocity in local space
    const sy=Math.sin(this.yaw),cy=Math.cos(this.yaw),lz=this.vel.x*sy+this.vel.z*cy,lx=this.vel.x*cy-this.vel.z*sy,ly=this.vel.y;
    E.setFromQuaternion(f.bones.hips.quaternion,'YXZ');const hp=clamp(E.x,-1.3,1.3),hy=E.y;const g=(n,tx,tz,K,D)=>{const c=this.cloth[n];const st=Math.min(dt,.04);for(let i=0;i<Math.ceil(dt/.04);i++){c[2]+=((tx-c[0])*K-c[2]*D)*st;c[3]+=((tz-c[1])*K-c[3]*D)*st;c[0]=clamp(c[0]+c[2]*st,-1.9,1.9);c[1]=clamp(c[1]+c[3]*st,-1.2,1.2)}return c};
    const w=Math.sin(this.t*2.3)*.05+Math.sin(this.t*5.1)*.03;
    let q=g('hair',clamp(lz*.13+clamp(-ly*.1,-.3,1),-.5,1.25)+w,clamp(-lx*.12,-.8,.8),60,7);for(const[n,m]of[['hair1',.55],['hair2',.35],['hair3',.3]])f.bones[n].rotation.set(q[0]*m,0,q[1]*m);
    q=g('coat',clamp(lz*.11+clamp(-ly*.12,-.2,1.2),-.4,1.1)+w,clamp(-lx*.1,-.7,.7),70,8);const th=(f.bones.leftUpperLeg.quaternion.x*2)*-1,tr=(f.bones.rightUpperLeg.quaternion.x*2)*-1;
    f.bones.coatBL.rotation.set(Math.max(q[0]-hp*.5,-th*.8*.5-.05),0,q[1]+.05);f.bones.coatBR.rotation.set(Math.max(q[0]-hp*.5,-tr*.8*.5-.05),0,q[1]-.05);f.bones.coatFL.rotation.set(Math.min(q[0]*.35-hp*.4,-clamp(th,0,1.5)*.9),0,q[1]*.7+.08);f.bones.coatFR.rotation.set(Math.min(q[0]*.35-hp*.4,-clamp(tr,0,1.5)*.9),0,q[1]*.7-.08);
    // face: blinks on their own clock, mouth flaps on threes like the old shows
    this.blink-=dt;if(this.blink<-.13)this.blink=1.6+Math.random()*4;f.morph('Blink',this.shut?1:this.blink<0?1:0);
    if(this.talk>0){this.talk-=dt;const k=Math.floor(this.t*9)%4;f.morph('A',k==1?.85:0);f.morph('O',k==3?.6:0);f.morph('I',k==2?.45:0)}else{f.morph('A',this.shout||0);f.morph('O',0);f.morph('I',0)}
    if(this.mood){this.moodW=damp(this.moodW,1,10,dt)}else this.moodW=damp(this.moodW,0,10,dt);for(const m of['Angry','Joy','Sorrow','Surprised'])f.morph(m,m==(this.mood||this.lm)?this.moodW*.9:0);if(this.mood)this.lm=this.mood;
  }
  bone(n,v=new T.Vector3()){return this.f.bones[n].getWorldPosition(v)}
  dispose(sc){sc.remove(this.f.root);this.f.skel.dispose();for(const m of this.f.mats)m.dispose();for(const l of this.f.lines)l.material.dispose()}
}
