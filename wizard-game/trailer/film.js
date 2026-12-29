// Films the trailer's scenes, frame by frame: node film.js width height step scene...   (step 1 = every frame, 12 = a quick look)
const fs=require('fs'),L=require('./lib');const[W,H,ST]=process.argv.slice(2,5).map(Number),ids=process.argv.slice(5),SH=require('./shots.js');
(async()=>{for(const id of ids){const t0=Date.now(),D=`frames/${id}`;fs.mkdirSync(D,{recursive:true});const{b,p}=await L.open({v:{width:W,height:H}});
try{await p.evaluate(async()=>{window.requestAnimationFrame=()=>0;snd.ctx=null;window.AudioContext=window.webkitAudioContext=undefined;const cv=renderer.domElement;for(const e of document.querySelectorAll('body *'))if(e!==cv&&!e.contains(cv))e.style.setProperty('display','none','important');
let s=7;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
window.LOG=[];window.FN=-1;window.sfx0=sfx;sfx=(k,g=1,at,gap=.06)=>{if(FN<0)return;if(at){const d=Math.hypot(at.x-camera.position.x,at.z-camera.position.z);g*=1/(1+d*.09)}const l=LOG.findLast(q=>q[1]===k);if(g<.03||l&&(FN-l[0])/30<gap)return;LOG.push([FN,k,+g.toFixed(3)])};
window.roamOn=async()=>{goRoam();for(let i=0;i<300&&!(game.roam&&game.mode==='play');i++)await new Promise(r=>setTimeout(r,60));if(game.learn)endFlying();roam.tips=null;raid.next=1e9;saga.offered=1;saga.v.stars=TRIALS.map(t=>t.id);saga.v.pass=[1,1,1];run(.3)};
window.run=(s,f)=>{for(let i=0;i<s*30;i++){keepUp();tick(1/30);if(f)f(i)}};
window.keepUp=()=>{player.mana=player.maxMana=200;player.hp=player.maxHp;raid.next=1e9;if(game.mode==='boon'){show(null);game.mode='play'}};
window.goAt=(x,z,y=1.7)=>{goTo(x,z);if(y!==1.7){roam.fly=1;player.pos.y=landH(x,z)+y}stream(1)};
window.faceTo=(m,dy=0)=>{yaw=Math.atan2(player.pos.x-m.x,player.pos.z-m.z);pitch=Math.atan2(m.y+dy-player.pos.y,Math.hypot(m.x-player.pos.x,m.z-player.pos.z))};
window.mkfoe=(k,d,s=0,hp)=>{const f=[-Math.sin(yaw),-Math.cos(yaw)],r=[Math.cos(yaw),-Math.sin(yaw)],e=spawnFoe(k,player.pos.x+f[0]*d+r[0]*s,player.pos.z+f[1]*d+r[1]*s);if(e){e.born=3;if(hp)e.hp=e.max=hp}return e};
window.castAt=(sch,g,e)=>{if(e)setTarget(e);setSchool(sch,false);player.mana=200;castT=0;cast(g)};
window.ahead=(d,s=0)=>{const x=player.pos.x-Math.sin(yaw)*d+Math.cos(yaw)*s,z=player.pos.z-Math.cos(yaw)*d-Math.sin(yaw)*s;return v3(x,landH(x,z),z)}});
const n=await p.evaluate(async src=>{window.S=(0,eval)('('+src+')');await S.setup();return Math.round(S.len*30)},SH[id]);
for(let i=0;i<n;i++){if(i%30===0)console.log(id,i+'/'+n,((Date.now()-t0)/1000|0)+'s');const cap=i%ST===0;await p.evaluate(([i,cap])=>{FN=i;keepUp();S.step?.(i/30,i);tick(1/30);S.cam?.(i/30,i);if(cap){render();const g=renderer.getContext();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4))}},[i,cap]);if(cap)await p.screenshot({path:`${D}/${String(i/ST).padStart(4,'0')}.jpg`,type:'jpeg',quality:ST>1?80:94,timeout:400000})}
fs.writeFileSync(`${D}/sfx.json`,JSON.stringify(await p.evaluate(()=>LOG)));
}catch(e){console.log(id,'ERR',e.message.slice(0,700));process.exitCode=1}
console.log(id,((Date.now()-t0)/1000|0)+'s',p.errs.filter(x=>!/GL Driver|deprec|ReadPix|Failed to load/.test(x)).slice(0,2).join('|'));await b.close()}process.exit(process.exitCode)})()
