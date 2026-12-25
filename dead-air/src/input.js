// Keyboard, mouse, controller and touch all feed one set of actions.
export const I={mx:0,my:0,cx:0,cy:0,down:{},hit:{},rel:{},mode:'key',held:{},touch:false,wheel:0};
const KEY={KeyU:'lp',KeyI:'hp',KeyJ:'lk',KeyK:'hk',KeyL:'guard',KeyO:'super',KeyH:'throw',KeyF:'engage',KeyE:'use',KeyG:'leave',KeyR:'bike',Space:'jump',ShiftLeft:'sprint',ShiftRight:'sprint',KeyM:'map',Tab:'map',Escape:'pause',Enter:'ok',KeyP:'pause',KeyQ:'step',KeyC:'power',Digit1:'p1',Digit2:'p2',Digit3:'p3',Digit4:'p4',Digit5:'p5'};
const PAD={0:['lk','jump','ok'],1:['hk','use','back'],2:['lp','engage'],3:['hp','bike'],4:['guard'],5:['mod'],6:['leave'],7:['sprint','super'],8:['map'],9:['pause'],11:['step']};
const keys={},src={};let locked=false,mdx=0,mdy=0,tdx=0,tdy=0;const st={x:0,y:0,on:false};
const press=(a,s)=>{src[a]??={};if(!src[a][s]){src[a][s]=1;if(!I.down[a]){I.down[a]=true;I.hit[a]=true;I.held[a]=0}}},release=(a,s)=>{if(src[a]?.[s]){delete src[a][s];if(!Object.keys(src[a]).length){I.down[a]=false;I.rel[a]=true}}};
export function initInput(el,onMode){
  const mode=m=>{if(I.mode!=m){I.mode=m;onMode?.(m)}};I.setMode=mode;
  addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey)return;mode('key');keys[e.code]=1;const a=KEY[e.code];if(a){press(a,'k'+e.code);e.preventDefault()}if(/Arrow/.test(e.code))e.preventDefault()});
  addEventListener('keyup',e=>{keys[e.code]=0;const a=KEY[e.code];if(a)release(a,'k'+e.code)});
  addEventListener('blur',()=>{for(const k in keys)keys[k]=0;for(const a in src)for(const s in src[a])release(a,s)});
  let drag=false;el.addEventListener('mousedown',e=>{if(I.touch)return;mode('key');drag=true;if(document.pointerLockElement){press('lp','m');press('engage','m')}else if(I.wantLock)try{const p=el.requestPointerLock();p&&p.catch&&p.catch(()=>{})}catch{}});
  addEventListener('mouseup',()=>{drag=false;release('lp','m');release('engage','m')});
  addEventListener('mousemove',e=>{if(I.touch)return;if(document.pointerLockElement||drag){mdx+=e.movementX;mdy+=e.movementY}});
  I.unlock=()=>{try{document.pointerLockElement&&document.exitPointerLock()}catch{}};
  // touch: left thumb is a floating stick, right side drags the camera
  let sid=null,cid=null,ox=0,oy=0,lx=0,ly=0;const knob=document.getElementById('knob'),base=document.getElementById('stick');
  el.addEventListener('touchstart',e=>{I.touch=true;mode('touch');for(const t of e.changedTouches){if(t.clientX<innerWidth*.45&&sid===null){sid=t.identifier;ox=t.clientX;oy=t.clientY;st.on=true;base.style.cssText=`left:${ox-60}px;top:${oy-60}px;opacity:1`}else if(cid===null){cid=t.identifier;lx=t.clientX;ly=t.clientY}}e.preventDefault()},{passive:false});
  addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===sid){let dx=(t.clientX-ox)/52,dy=(t.clientY-oy)/52;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}st.x=dx;st.y=dy;knob.style.transform=`translate(${dx*42}px,${dy*42}px)`}else if(t.identifier===cid){tdx+=t.clientX-lx;tdy+=t.clientY-ly;lx=t.clientX;ly=t.clientY}}},{passive:true});
  const end=e=>{for(const t of e.changedTouches){if(t.identifier===sid){sid=null;st.on=false;st.x=st.y=0;base.style.opacity=0;knob.style.transform=''}if(t.identifier===cid)cid=null}};addEventListener('touchend',end);addEventListener('touchcancel',end);
  document.querySelectorAll('[data-act]').forEach(b=>{const A=b.dataset.act.split(' ');b.addEventListener('touchstart',e=>{I.touch=true;mode('touch');A.forEach(a=>press(a,'t'));b.classList.add('on');e.preventDefault();e.stopPropagation()},{passive:false});const up=e=>{A.forEach(a=>release(a,'t'));b.classList.remove('on')};b.addEventListener('touchend',up);b.addEventListener('touchcancel',up);b.addEventListener('mousedown',e=>{e.stopPropagation();A.forEach(a=>press(a,'t'))});b.addEventListener('mouseup',up);b.addEventListener('mouseleave',up)});
}
const FACE={2:'p2',3:'p3',0:'p4',1:'p5'};let modUsed=false;
const pb={};
export function pollInput(dt){
  let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),y=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}
  I.cx=mdx*.0024+tdx*.0062;I.cy=mdy*.0024+tdy*.0056;mdx=mdy=tdx=tdy=0;if(st.on){x=st.x;y=st.y}
  let gp=null;try{gp=[...navigator.getGamepads()].find(g=>g&&g.connected)}catch{}
  if(gp){const dz=v=>Math.abs(v)<.18?0:(v-Math.sign(v)*.18)/.82;const gx=dz(gp.axes[0]||0),gy=dz(gp.axes[1]||0),rx=dz(gp.axes[2]||0),ry=dz(gp.axes[3]||0);
    if(gx||gy){x=gx;y=gy;I.setMode('pad')}if(rx||ry){I.cx+=rx*Math.abs(rx)*3.2*dt;I.cy+=ry*Math.abs(ry)*2.2*dt;I.setMode('pad')}
    if(gp.buttons[12]?.pressed)y=-1;if(gp.buttons[13]?.pressed)y=1;if(gp.buttons[14]?.pressed)x=-1;if(gp.buttons[15]?.pressed)x=1;
    for(const b in PAD){const d=gp.buttons[b]?.pressed;if(d&&!pb[b]){I.setMode('pad');if(b==5)modUsed=false;if(gp.buttons[5]?.pressed&&FACE[b]){modUsed=true;press(FACE[b],'g'+b)}else PAD[b].forEach(a=>press(a,'g'+b))}if(!d&&pb[b]){PAD[b].forEach(a=>release(a,'g'+b));if(FACE[b])release(FACE[b],'g'+b);if(b==5&&!modUsed)I.hit.power=true}pb[b]=d}I.pad=gp}
  I.mx=x;I.my=y;for(const a in I.down)if(I.down[a])I.held[a]=(I.held[a]||0)+dt;
}
export const endInput=()=>{I.hit={};I.rel={}};
export function rumble(s,w,ms){try{I.mode=='pad'&&I.pad?.vibrationActuator?.playEffect('dual-rumble',{duration:ms,strongMagnitude:s,weakMagnitude:w});I.mode=='touch'&&navigator.vibrate?.(ms*.3)}catch{}}
