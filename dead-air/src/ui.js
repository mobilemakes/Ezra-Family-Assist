import {I} from './input.js';import {SFX} from './audio.js';import {WHO} from './script.js';
import {CELL,HALF,SEA,PLACES,STOPS,avenue,cell,heightAt} from './layout.js';
const $=s=>document.querySelector(s),T={};const later=(k,f,ms)=>{clearTimeout(T[k]);T[k]=setTimeout(f,ms)};
const KEY={use:'E',engage:'F',ok:'Enter',power:'C',leave:'G',lp:'U',hp:'I',lk:'J',hk:'K',guard:'L',super:'O',throw:'H',step:'Q',bike:'R'},TN={use:'Talk',engage:'Fight',leave:'Walk away',guard:'守',throw:'投',super:'極',step:'避',lp:'light 拳',hp:'heavy 拳',lk:'light 蹴',hk:'heavy 蹴'};
export const cap=a=>I.mode=='key'?`<kbd>${KEY[a]}</kbd>`:'';
const flash=(id,html,ms,cls='on')=>{const e=$(id);e.innerHTML=html;e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls);later(id,()=>e.classList.remove(cls),ms)};
let bars=null;
export const ui={
  mode(m){document.body.classList.remove('mroam','mfight','mscene');document.body.classList.add('m'+m);if(m!='roam')$('#area').classList.remove('on');if(m=='scene'){$('#ko').hidden=true;$('#vs').hidden=true}},
  touch(v){document.body.classList.toggle('tch',v);$('#touch').hidden=!v},
  fightOn(f,time){$('#bars').hidden=false;$('#pn').textContent='Ren';$('#en').textContent=f.o.title||f.e.name;$('#clock').textContent=time;bars=[...document.querySelectorAll('#bars .side')].map(s=>({s,d:s.querySelector('.d'),h:s.querySelector('.h'),m:s.querySelector('.met'),mi:s.querySelector('.met i'),p:s.querySelector('.pips'),n:-1}))},
  fightOff(){$('#bars').hidden=true;$('#pow').hidden=true;$('#leave').hidden=true;$('#combo').classList.remove('on');$('#tip').classList.remove('on')},
  fight(f){if(!bars)return;[f.p,f.e].forEach((x,i)=>{const b=bars[i];b.h.style.transform=`scaleX(${Math.max(0,x.hp/x.max)})`;b.d.style.transform=`scaleX(${Math.max(0,x.disp/x.max)})`;b.mi.style.transform=`scaleX(${x.met/100})`;b.m.classList.toggle('full',x.met>=100);b.s.classList.toggle('low',x.hp/x.max<.28);const n=x.bars*10+x.bar;if(b.n!=n){b.n=n;b.p.innerHTML=x.bars>1?Array.from({length:x.bars},(_,k)=>`<i class="${k>=x.bars-x.bar?'x':''}"></i>`).join(''):''}});const l=$('#leave');l.hidden=f.leaveT<=.02||!!f.over;if(!l.hidden)l.firstElementChild.style.transform=`scaleX(${Math.min(1,f.leaveT/.7)})`;const s=$('#touch .f8');s.hidden=f.p.met<100;const w=this.pw,no=!w||f.p.met<w.cost;if(this.no!==no){this.no=no;$('#pow').classList.toggle('dim',no);$('#touch .fp').classList.toggle('dim',no)}},
  // which power is ready: its button on a phone, a small line by the gauge everywhere else
  power(w,more){this.pw=w;this.no=null;const e=$('#pow');e.hidden=!w;for(const b of document.querySelectorAll('.pwb'))b.hidden=!w;if(more!=null)for(const b of document.querySelectorAll('.chg'))b.hidden=!more||!w;if(!w)return;e.innerHTML=`<b style="color:${w.col}">${w.j}</b> ${w.n}`;for(const b of document.querySelectorAll('.pwb')){b.style.setProperty('--pc',w.col);b.innerHTML=`<b>${w.j.slice(0,2)}</b><small>Power</small>`}},
  move(n,j,c,me){const e=$('#mv');e.style.setProperty('--pc',c);e.className=me?'':'e';flash('#mv',`<b>${j}</b><span>${n}</span>`,1000)},
  need(full){flash('#toast',full?'Overdrive needs a full blue gauge.':'Not enough signal. Land some hits, or wait a moment.',1300)},
  combo(n,d){flash('#combo',`${n} hits<small>${d} damage</small>`,900)},word(a,j){flash('#word',`${j} <span style="font-size:.5em">${a.charAt(0)+a.slice(1).toLowerCase()}</span>`,650)},
  go(){flash('#word','始め！',600)},phase(o){flash('#word','まだまだ！',900)},
  super(n,me){const e=$('#sup');e.hidden=false;e.className=me?'':'e';e.querySelector('b').textContent=(WHO[n]||['','闘'])[1];e.querySelector('span').textContent='Overdrive';later('sup',()=>e.hidden=true,900)},
  ko(win){const e=$('#ko');later('ko0',()=>{e.hidden=false;e.querySelector('b').textContent=win?'決着':'敗北';e.querySelector('span').textContent=win?'K.O.':'You\'re down'},260);later('ko',()=>e.hidden=true,2100)},
  vs(a,b){const e=$('#vs');e.hidden=false;const[x,z]=e.querySelectorAll('div');x.innerHTML=`<b>${a[0]}</b><span>${a[1]}</span>`;z.innerHTML=`<b>${b[0]}</b><span>${b[1]}</span>`;later('vs',()=>e.hidden=true,1050)},
  sub(w,t){const e=$('#sub');if(!t){e.hidden=true;return}e.hidden=false;e.querySelector('b').textContent=w?(WHO[w]||[w])[0]:'';e.querySelector('p').textContent=t},
  bark(n,t,ms=3400){this.sub(null,'');const e=$('#sub');e.hidden=false;e.querySelector('b').textContent=n;e.querySelector('p').textContent=t;later('bark',()=>{if(e.querySelector('p').textContent==t)e.hidden=true},ms)},
  card(b,p,clear){const e=$('#card');if(b==null){e.hidden=true;return}e.hidden=false;e.className=clear?'clear':'';e.querySelector('b').textContent=b;e.querySelector('p').textContent=p||''},
  obj(t,ms=7000){const e=$('#obj');if(t!=null)e.textContent=t;e.classList.toggle('on',!!e.textContent);later('obj',()=>e.classList.remove('on'),ms)},
  toast(h,ms=3600){const e=$('#toast');e.innerHTML=h;e.classList.add('on');later('toast',()=>e.classList.remove('on'),ms)},
  tip(h){const e=$('#tip');if(!h){e.classList.remove('on');return}e.innerHTML=h;e.classList.add('on')},
  area(a,b){const e=$('#area');e.querySelector('b').textContent=b;e.querySelector('span').textContent=a;e.classList.add('on');later('area',()=>e.classList.remove('on'),4200)},
  prompt(L){const e=$('#prompt');const h=L.map(([a,t])=>`<span>${cap(a)}${t}</span>`).join(I.mode=='key'?'':' &nbsp; ');if(this._p!==h){this._p=h;if(h)e.innerHTML=h;e.classList.toggle('on',!!h)}if(I.mode=='touch'){const g=a=>L.find(l=>l[0]==a);const f=$('.b1'),u=$('.b2');f.classList.toggle('dim',!g('engage'));u.classList.toggle('dim',!g('use'));e.classList.toggle('on',!!h)}},
  mark(x,y,d,on){const e=$('#mark');e.classList.toggle('on',on);if(on){e.style.transform=`translate(${x|0}px,${y|0}px)`;e.lastElementChild.textContent=d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(1)+' km'}},
  hide(v){$('#hud').style.visibility=v?'hidden':''}
};
// ---- menus: the same list works with stick, keys, mouse and touch
export const menu={on:false,st:[],
  open(title,items,o={}){this.on=true;const m={title,items,i:Math.max(0,items.findIndex(x=>x.f)),o};this.st.push(m);this.draw();I.unlock?.()},
  draw(){const m=this.st.at(-1),e=m.o.el||$('#menu');$('#menu').hidden=!!m.o.el;e.innerHTML=(m.o.el?'':`<h3>${m.title}</h3>`)+(m.o.html||'');m.items.forEach((it,i)=>{const b=document.createElement('button');b.className='it'+(i==m.i?' s':'');b.textContent=typeof it.t=='function'?it.t():it.t;b.onclick=()=>{m.i=i;this.pick()};b.onmouseenter=()=>{if(m.i!=i){m.i=i;this.sel()}};b.addEventListener('touchend',ev=>{ev.preventDefault();m.i=i;this.pick()});e.append(b);it.el=b});if(!m.o.el)e.scrollTop=0},
  sel(){const m=this.st.at(-1);m.items.forEach((x,k)=>x.el.classList.toggle('s',k==m.i));m.items[m.i]?.el.scrollIntoView?.({block:'nearest'})},
  pick(){const m=this.st.at(-1),it=m?.items[m.i];if(!it)return;SFX.sel();if(it.stay){it.f();this.st.at(-1)===m&&(it.el.textContent=typeof it.t=='function'?it.t():it.t)}else it.f?.()},
  back(){const m=this.st.at(-1);if(m?.o.noback)return;SFX.back();this.close()},
  close(){const m=this.st.pop();m?.o.done?.();if(this.st.length)this.draw();else{this.on=false;$('#menu').hidden=true}},
  closeAll(){while(this.st.length)this.st.pop();this.on=false;$('#menu').hidden=true},
  tick(dt){const m=this.st.at(-1);if(!m)return;this.c=(this.c||0)-dt;const y=Math.abs(I.my)>.5?Math.sign(I.my):m.o.el&&Math.abs(I.mx)>.5?Math.sign(I.mx):0;if(!y)this.c=0;else if(this.c<=0&&m.items.length){this.c=.2;m.i=(m.i+y+m.items.length)%m.items.length;this.sel();SFX.tick();}
    if(I.hit.ok&&m.items.length)this.pick();else if(I.hit.back||I.hit.pause||I.mode=='key'&&I.hit.step)this.back()}};
export function drawMap(p,yaw,o,tapes,bosses){const c=$('#map canvas'),S=1100;c.width=S;c.height=S;const x=c.getContext('2d'),k=v=>(v+HALF)/(2*HALF)*S;x.fillStyle='#2f4a4a';x.fillRect(0,0,S,S);x.fillStyle='#23405a';x.fillRect(0,k(1450),S,S);x.fillStyle='#d8b88a';x.fillRect(0,k(1300),S,k(1450)-k(1300));x.fillStyle='#8a8494';x.fillRect(k(350),k(1050),k(1600)-k(350),k(1500)-k(1050));
  for(let z=-1990;z<-1150;z+=20)for(let q=-2000;q<2000;q+=20){const h=heightAt(q,z);x.fillStyle=`hsl(165 22% ${20+Math.floor(h/26)*4}%)`;x.fillRect(k(q),k(z),S/200+1,S/200+1)}
  const col={neon:'#a8447a',office:'#5a6aa0',old:'#a06a4a',apt:'#7a7a9a',dock:'#7a7484',plaza:'#c8609a',lot:'#b8905a',court:'#c8509a',pier:'#7a7484',tower:'#c84a4a',home:'#a06a4a'};for(let j=-12;j<15;j++)for(let i=-20;i<20;i++){const e=cell(i,j);if(e.d=='field'){x.fillStyle=(i+j)%2?'#5a7a4a':'#6a8a50';x.fillRect(k(i*100+4),k(j*100+4),S*92/4000,S*92/4000)}else if(col[e.d]){x.fillStyle='#4a4460';x.fillRect(k(i*100),k(j*100),S/40+1,S/40+1);x.fillStyle=col[e.d];for(const b of e.b)x.fillRect(k(b.x-b.w/2),k(b.z-b.d/2),b.w/4000*S,b.d/4000*S)}}
  x.fillStyle='rgba(255,243,226,.4)';for(let i=-14;i<=16;i++)if(avenue(i))x.fillRect(k(i*100)-1,k(-1100),2.5,k(1300)-k(-1100));for(let j=-11;j<=13;j++)if(avenue(j))x.fillRect(k(-1450),k(j*100)-1,k(1600)-k(-1450),2.5);
  x.textAlign='center';const dot=(X,Z,c,t,r=7)=>{x.fillStyle='#120a20';x.beginPath();x.arc(k(X),k(Z),r+3,0,7);x.fill();x.fillStyle=c;x.beginPath();x.arc(k(X),k(Z),r,0,7);x.fill();if(t){x.font='21px Rock';x.lineWidth=5;x.strokeStyle='#120a20';x.strokeText(t,k(X),k(Z)-15);x.fillStyle='#fff3e2';x.fillText(t,k(X),k(Z)-15)}};
  for(const[n,X,Z]of STOPS)dot(X,Z,'#ffc94a','',4);for(const q of['home','goro','velvet','iwao','shrine','tower','beach','field'])dot(PLACES[q].x,PLACES[q].z,bosses[q]?'#5ce6ff':'#fff3e2',PLACES[q].n.replace('Ren’s apartment','Home'),6);if(o&&o.x!=null)dot(o.x,o.z,'#ff3b52','',10);
  x.save();x.translate(k(p.x),k(p.z));x.rotate(-yaw+Math.PI);x.fillStyle='#fff';x.strokeStyle='#120a20';x.lineWidth=4;x.beginPath();x.moveTo(0,-17);x.lineTo(11,12);x.lineTo(0,6);x.lineTo(-11,12);x.closePath();x.stroke();x.fill();x.restore();$('#map p').textContent=o?.t||'';$('#map').hidden=false}
export const hideMap=()=>$('#map').hidden=true,mapOn=()=>!$('#map').hidden;
