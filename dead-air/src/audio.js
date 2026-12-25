// Everything you hear except the voices is synthesised live: a small FM + analogue-style studio with an adaptive score.
let C,master,music,sfx,vox,rev,dly,noise,N2;const lv={music:.55,sfx:.8,vox:1};
export const A={on:false,mode:null,int:0};
const mtof=m=>440*Math.pow(2,(m-69)/12);
export function startAudio(){if(C){C.resume?.();return}try{C=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  const lim=C.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=8;lim.release.value=.16;lim.connect(C.destination);master=C.createGain();master.gain.value=.9;master.connect(lim);
  const g=v=>{const n=C.createGain();n.gain.value=v;n.connect(master);return n};music=g(lv.music);sfx=g(lv.sfx);vox=g(lv.vox);
  const L=C.sampleRate*2.1|0,b=C.createBuffer(2,L,C.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,2.6)}rev=C.createConvolver();rev.buffer=b;const rg=C.createGain();rg.gain.value=.34;rev.connect(rg);rg.connect(music);
  dly=C.createDelay(1);dly.delayTime.value=.33;const fb=C.createGain();fb.gain.value=.36;const df=C.createBiquadFilter();df.type='lowpass';df.frequency.value=2600;dly.connect(df);df.connect(fb);fb.connect(dly);df.connect(music);
  noise=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;A.on=true;amb();setInterval(tick,60)}
export const setVol=(k,v)=>{lv[k]=v;const n={music,sfx,vox}[k];if(n)n.gain.setTargetAtTime(v,C.currentTime,.05)};
export const suspend=v=>{if(C)v?C.suspend():C.resume()};
const env=(t,a,p,d,s,r,o)=>{const g=C.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.setTargetAtTime(p*s,t+a,d);g.gain.setTargetAtTime(.0001,o,r);return g};
const osc=(ty,f,t,e,det=0)=>{const o=C.createOscillator();o.type=ty;o.frequency.value=f;o.detune.value=det;o.start(t);o.stop(e);return o};
const nz=(t,d,type,f,q,v,out,f2)=>{const s=C.createBufferSource();s.buffer=noise;s.loop=true;const b=C.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;const g=C.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(out);s.start(t,Math.random());s.stop(t+d+.02);return g};
// ---- instruments
const ins={
  kick(t,v=1){const o=osc('sine',150,t,t+.32);o.frequency.setValueAtTime(155,t);o.frequency.exponentialRampToValueAtTime(43,t+.11);const g=C.createGain();g.gain.setValueAtTime(.95*v,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(music);nz(t,.02,'highpass',2500,1,.25*v,music)},
  snare(t,v=1){nz(t,.2,'bandpass',1900,.6,.6*v,music);const g=nz(t,.16,'highpass',900,.5,.3*v,music);g.connect(rev);const o=osc('triangle',205,t,t+.14);o.frequency.exponentialRampToValueAtTime(120,t+.1);const h=C.createGain();h.gain.setValueAtTime(.5*v,t);h.gain.exponentialRampToValueAtTime(.001,t+.13);o.connect(h);h.connect(music);h.connect(rev)},
  hat(t,v=1,l=.045){nz(t,l,'highpass',8200,.8,.17*v,music)},
  tom(t,n,v=1){const o=osc('sine',mtof(n),t,t+.4);o.frequency.setValueAtTime(mtof(n)*1.6,t);o.frequency.exponentialRampToValueAtTime(mtof(n),t+.12);const g=C.createGain();g.gain.setValueAtTime(.6*v,t);g.gain.exponentialRampToValueAtTime(.001,t+.36);o.connect(g);g.connect(music);g.connect(rev)},
  bass(t,n,d,v=1){const f=mtof(n),e=t+d+.12,g=env(t,.004,.34*v,.12,.55,.03,t+d),l=C.createBiquadFilter();l.type='lowpass';l.Q.value=5;l.frequency.setValueAtTime(1500*v,t);l.frequency.exponentialRampToValueAtTime(240,t+.2);osc('sawtooth',f,t,e).connect(l);osc('square',f/2,t,e,4).connect(l);l.connect(g);g.connect(music)},
  pad(t,ns,d,v=1){const e=t+d+1.2,g=env(t,d*.3,.05*v,.8,.85,.35,t+d),l=C.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(600,t);l.frequency.linearRampToValueAtTime(1700,t+d*.6);for(const n of ns)for(const x of[-9,8])osc('sawtooth',mtof(n),t,e,x).connect(l);l.connect(g);g.connect(music);g.connect(rev)},
  ep(t,n,d,v=1){const f=mtof(n),e=t+d+1,c=osc('sine',f,t,e),m=osc('sine',f*14,t,e),m2=osc('sine',f,t,e,3),mg=C.createGain(),mg2=C.createGain();mg.gain.setValueAtTime(f*1.2*v,t);mg.gain.exponentialRampToValueAtTime(1,t+.09);mg2.gain.setValueAtTime(f*1.3*v,t);mg2.gain.exponentialRampToValueAtTime(f*.1,t+.9);m.connect(mg);mg.connect(c.frequency);m2.connect(mg2);mg2.connect(c.frequency);const g=env(t,.004,.17*v,.5,.25,.12,t+d);c.connect(g);g.connect(music);g.connect(rev);g.connect(dly)},
  lead(t,n,d,v=1){const f=mtof(n),e=t+d+.4,l=C.createBiquadFilter();l.type='lowpass';l.frequency.value=3400;l.Q.value=1.5;const lfo=osc('sine',5.6,t,e),lg=C.createGain();lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.011,t+Math.min(d,.35)+.1);lfo.connect(lg);const g=env(t,.014,.105*v,.2,.75,.07,t+d);for(const[ty,x]of[['sawtooth',-7],['sawtooth',7],['square',0]]){const o=osc(ty,f,t,e,x);lg.connect(o.frequency);o.connect(l)}l.connect(g);g.connect(music);g.connect(dly);g.connect(rev)},
  arp(t,n,d,v=1){const g=env(t,.003,.075*v,.07,.12,.04,t+d),l=C.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(4200,t);l.frequency.exponentialRampToValueAtTime(700,t+.18);const e=t+d+.25;osc('sawtooth',mtof(n),t,e,5).connect(l);osc('square',mtof(n),t,e,-5).connect(l);l.connect(g);g.connect(music);g.connect(dly)},
  gtr(t,n,d,v=1){const w=C.createWaveShaper(),cv=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;cv[i]=Math.tanh(x*7)}w.curve=cv;const e=t+d+.2,p=C.createGain();p.gain.value=.3;for(const x of[0,7,12])osc('sawtooth',mtof(n+x),t,e,x?4:-4).connect(p);p.connect(w);const l=C.createBiquadFilter();l.type='lowpass';l.frequency.value=2700;const g=env(t,.003,.10*v,.3,.6,.02,t+d);w.connect(l);l.connect(g);g.connect(music)},
  bell(t,n,v=1){const f=mtof(n),c=osc('sine',f,t,t+3),m=osc('sine',f*3.5,t,t+3),mg=C.createGain();mg.gain.setValueAtTime(f*2*v,t);mg.gain.exponentialRampToValueAtTime(f*.02,t+1.6);m.connect(mg);mg.connect(c.frequency);const g=C.createGain();g.gain.setValueAtTime(.12*v,t);g.gain.exponentialRampToValueAtTime(.0008,t+2.8);c.connect(g);g.connect(rev);g.connect(music)}
};
// ---- score. Kaoru's motif is hidden in every cue.
const F=[41,[57,60,64,67]],G=[43,[59,62,65,67]],Em=[40,[55,59,62,64]],Am=[45,[57,60,64,69]],Dm=[38,[57,62,65,69]],Bb=[46,[58,62,65,69]],Cc=[36,[55,60,64,67]],E7=[40,[56,59,62,68]],A7=[45,[55,61,64,69]];
const MOT=[[0,76,3],[3,74,1],[4,72,2],[6,74,4],[10,67,4],[16,71,2],[18,72,2],[20,74,2],[22,71,2],[24,69,7]]; // over F G Em Am, half-bars
const S={
  title:{bpm:84,ch:[F,G,Em,Am],dr:0,f(b,s,t,c,q){if(s==0){ins.pad(t,c[1],q*15,1.1);ins.bass(t,c[0],q*6,.7)}if(s%4==2)ins.ep(t,c[1][(s>>2)%4]+12,q*2,.5);mot(b,s,t,q,'lead',.8)}},
  roam:{bpm:100,ch:[F,G,Em,Am,F,G,Cc,A7],f(b,s,t,c,q){if(s==0)ins.pad(t,c[1],q*15,.8);if([0,3,6,10,13].includes(s))ins.bass(t,c[0]+(s==10?12:s==13?7:0),q*1.7,.8);if([2,5,8,11].includes(s))c[1].slice(1).forEach(n=>ins.ep(t,n,q*1.4,.36));if(b%16>=8){if(b%16>=12&&s%2==0)ins.arp(t,c[1][(s>>1)%4]+12,q,.6);if(b%32>=24)mot(b,s,t,q,'lead',.42)}if(b>=4){if(s%8==0)ins.kick(t,.72);if(s%8==4)ins.snare(t,.42);if(s%2==0)ins.hat(t,s%4==2?.9:.4)}}},
  quiet:{bpm:72,ch:[Am,F,Cc,G],f(b,s,t,c,q){if(s==0){ins.pad(t,c[1],q*15,.7);ins.bass(t,c[0],q*8,.4)}if(s%8==4&&b%2)ins.bell(t,c[1][(b+s)%4]+12,.45)}},
  fight:{bpm:142,ch:[Am,Am,F,G,Am,Am,Dm,E7],f(b,s,t,c,q){ins.bass(t,c[0]+(s%4==2?12:0),q*.8,s%2?.7:1);if(s%4==0)ins.kick(t);if(s%8==4)ins.snare(t);ins.hat(t,s%2?.35:.7);if([0,3,6,8,11,14].includes(s))ins.gtr(t,c[0]+12,q*1.6,.62);if(b%8>=4&&s%2==0)ins.arp(t,c[1][(s>>1)*3%4]+12,q,.8);const R=[[0,69],[2,72],[3,74],[6,76],[8,74],[10,72],[12,74],[14,69]],r=R.find(r=>r[0]==s);if(r&&b%8<4&&b>=2)ins.lead(t,r[1]+(b%2?0:0)+(c==F?-4:c==G?-2:0),q*1.7,.62);if(s==0&&b%4==0)ins.pad(t,c[1],q*30,.6)}},
  boss:{bpm:156,ch:[Dm,Bb,Cc,A7],f(b,s,t,c,q){ins.bass(t,c[0]+(s%8==6?12:0),q*.75,1);if(s%4==0||s==14)ins.kick(t);if(s%8==4)ins.snare(t,1.1);if(b%4==3&&s>=12)ins.tom(t,50-(s-12)*3);ins.hat(t,s%2?.4:.8);if([0,2,3,6,8,10,11,14].includes(s))ins.gtr(t,c[0]+12,q*1.2,.8);if(s%2==0)ins.arp(t,c[1][[0,2,1,3][(s>>1)%4]]+12,q,.85);if(b%8>=4){const R=[[0,81],[3,79],[4,77],[6,76],[8,77],[11,74],[12,76]],r=R.find(r=>r[0]==s);if(r)ins.lead(t,r[1]+(c==Bb?0:c==Cc?-1:0),q*2,.6)}if(s==0)ins.pad(t,c[1],q*15,.7)}},
  final:{bpm:148,ch:[F,G,Em,Am],f(b,s,t,c,q){ins.bass(t,c[0]+(s%4==2?12:0),q*.8,1);if(s%4==0)ins.kick(t);if(s%8==4)ins.snare(t,1.05);if(b%8==7&&s>=8)ins.tom(t,52-(s-8)*2,.8);ins.hat(t,s%2?.4:.8);if([0,3,6,8,11,14].includes(s))ins.gtr(t,c[0]+12,q*1.5,.62);if(s==0)ins.pad(t,c[1],q*15,1);if(s%2==0)ins.arp(t,c[1][(s>>1)%4]+12,q,.6);if(b%8>=4)mot(b,s,t,q,'lead',.95,12-12)}},
  sad:{bpm:66,ch:[F,G,Em,Am],f(b,s,t,c,q){if(s==0){ins.pad(t,c[1],q*15,.75);ins.bass(t,c[0],q*10,.4)}if(s%4==0)ins.ep(t,c[1][(s>>2)%4],q*3,.5);if(b%8>=0)mot(b,s,t,q,'ep',.8)}},
  dread:{bpm:60,ch:[Dm,Dm,Bb,A7],f(b,s,t,c,q){if(s==0){ins.pad(t,[c[0]+12,c[0]+13,c[0]+19],q*15,1);ins.bass(t,c[0]-0,q*12,.8)}if(s==8)ins.bell(t,c[1][0]+13,.4)}},
  end:{bpm:96,ch:[F,G,Em,Am,F,G,Cc,Cc],f(b,s,t,c,q){if(s==0)ins.pad(t,c[1],q*15,1.1);if([0,3,6,10,13].includes(s))ins.bass(t,c[0]+(s==10?12:0),q*1.7,.8);if([2,5,8,11].includes(s))c[1].slice(1).forEach(n=>ins.ep(t,n,q*1.4,.4));if(b>=4){if(s%8==0)ins.kick(t,.8);if(s%8==4)ins.snare(t,.6);if(s%2==0)ins.hat(t,.6);if(s%2==0)ins.arp(t,c[1][(s>>1)%4]+12,q,.6)}mot(b,s,t,q,b%8<4?'ep':'lead',.8)}}
};
function mot(b,s,t,q,i,v){const p=(b%4)*8+s/2;for(const[a,n,d]of MOT)if(a*1==p)ins[i](t,n,d*q*2*.92,v)}
let cur=null,next=null,step=0,nt=0;
export function setMusic(m){if(A.mode===m)return;A.mode=m;next=m;if(!C)return}
function tick(){if(!C||C.state!='running')return;if(next!==cur){cur=next;step=0;nt=C.currentTime+.08;if(music){music.gain.cancelScheduledValues(C.currentTime);music.gain.setTargetAtTime(lv.music,C.currentTime,.05)}}const s=S[cur];if(!s)return;const q=60/s.bpm/4;if(nt<C.currentTime-.3)nt=C.currentTime+.05;while(nt<C.currentTime+.18){const b=step>>4,st=step&15;s.f(b,st,nt+(st%2?q*.04:0),s.ch[b%s.ch.length],q);nt+=q;step++}}
export const duck=v=>{if(music)music.gain.setTargetAtTime(lv.music*v,C.currentTime,.12)};
// ---- ambience: city hum, surf, crickets, engine
let am={};function amb(){const mk=(type,f,q)=>{const s=C.createBufferSource();s.buffer=noise;s.loop=true;const b=C.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=C.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(sfx);s.start();return{g,b}};am.city=mk('lowpass',260,.4);am.sea=mk('lowpass',900,.3);am.wind=mk('bandpass',480,.9);am.st=mk('highpass',1800,.3);
  const c=C.createGain();c.gain.value=0;c.connect(sfx);const o=C.createOscillator();o.type='triangle';o.frequency.value=4300;const l=C.createOscillator();l.type='square';l.frequency.value=17;const lg=C.createGain();lg.gain.value=.5;l.connect(lg);const m=C.createGain();m.gain.value=.5;lg.connect(m.gain);o.connect(m);m.connect(c);o.start();l.start();am.cri={g:c};
  const e=C.createOscillator();e.type='sawtooth';e.frequency.value=50;const e2=C.createOscillator();e2.type='square';e2.frequency.value=25;const ef=C.createBiquadFilter();ef.type='lowpass';ef.frequency.value=500;const eg=C.createGain();eg.gain.value=0;e.connect(ef);e2.connect(ef);ef.connect(eg);eg.connect(sfx);e.start();e2.start();am.eng={g:eg,e,e2,ef}}
export function ambience(o){if(!C)return;const T=C.currentTime;const s=(k,v)=>am[k].g.gain.setTargetAtTime(v,T,.3);s('city',o.city*.16);s('sea',o.sea*(.13+.09*Math.sin(T*.55)));s('wind',o.wind*.09);s('cri',o.cri*.012);am.st.g.gain.setTargetAtTime((o.stat||0)*.2,T,.05);const v=o.eng;am.eng.g.gain.setTargetAtTime(v==null?0:.075+.03*v,T,.08);if(v!=null){const f=38+v*95+((v*5)%1)*16;am.eng.e.frequency.setTargetAtTime(f,T,.05);am.eng.e2.frequency.setTargetAtTime(f/2,T,.05);am.eng.ef.frequency.setTargetAtTime(380+v*1500,T,.06)}}
// ---- one-shots
const G_=(v,t,d,out=sfx)=>{const g=C.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);g.connect(out);return g};
const ok=f=>(...a)=>{if(C&&C.state=='running')try{return f(C.currentTime,...a)}catch{}};
const tone=(t,ty,f,f2,d,v)=>{const o=osc(ty,f,t,t+d);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);const g=G_(v,t,d);o.connect(g);return g};
export const SFX={
  whoosh:ok((t,p=.5)=>nz(t,.12+p*.12,'bandpass',900+Math.random()*300,1.4,.16+p*.22,sfx,2600-p*1100)),
  hit:ok((t,p=.5)=>{nz(t,.05+p*.05,'highpass',1400,.6,.5+p*.4,sfx);nz(t,.10+p*.16,'lowpass',2600,1.2,.8+p*.6,sfx,240);tone(t,'square',190+Math.random()*30,46,.10+p*.16,.36+p*.34);tone(t,'sine',120,36,.16+p*.26,.7*p+.25);if(p>.75){nz(t+.012,.35,'bandpass',700,.5,.5,sfx,120);tone(t+.01,'sawtooth',70,28,.4,.4)}}),
  block:ok((t,p=.5)=>{nz(t,.06,'bandpass',2600,2,.5,sfx);tone(t,'triangle',520,210,.1,.3);tone(t,'sine',140,60,.12,.4)}),
  parry:ok(t=>{for(const f of[1960,2637,3520])tone(t,'sine',f,f*.995,.7,.13);nz(t,.05,'highpass',5000,1,.5,sfx);tone(t,'square',900,1800,.06,.12)}),
  break:ok(t=>{for(let i=0;i<6;i++)nz(t+i*.03,.08,'bandpass',3400-i*380,5,.5,sfx);tone(t,'sawtooth',300,50,.4,.3)}),
  thud:ok((t,p=1)=>{tone(t,'sine',95,34,.26,.75*p);nz(t,.18,'lowpass',420,.7,.7*p,sfx,90)}),
  ko:ok(t=>{SFX.hit(1);tone(t+.05,'sawtooth',110,27,1.4,.4);nz(t+.03,1.3,'lowpass',1800,.4,.6,sfx,90);for(const f of[220,277,330])tone(t+.1,'triangle',f,f*.5,1.5,.09)}),
  super:ok(t=>{nz(t,.8,'bandpass',300,2.2,.7,sfx,5200);tone(t,'sawtooth',70,720,.75,.22);for(let i=0;i<8;i++)tone(t+.08*i,'square',mtof(69+i*3),null,.09,.09);tone(t+.8,'sine',90,30,.7,.7);nz(t+.8,.4,'lowpass',3000,.5,.7,sfx,100)}),
  static:ok(t=>{for(let i=0;i<4;i++)nz(t+i*.05,.05,'highpass',900+Math.random()*3000,.7,.34,sfx)}),
  fightStart:ok(t=>{nz(t,.5,'bandpass',400,1.3,.55,sfx,3800);tone(t+.16,'square',330,330,.1,.10);tone(t+.24,'square',494,494,.22,.12);tone(t+.12,'sine',80,34,.5,.6)}),
  go:ok(t=>{for(const f of[523,784,1046])tone(t,'sawtooth',f,f,.24,.07);SFX.hit(.6)}),
  charge:ok((t,p=.5)=>{nz(t,.34,'bandpass',300+p*500,3,.4,sfx,1800+p*2600);tone(t,'sawtooth',90+p*120,420+p*500,.32,.10)}),
  zap:ok((t,p=1)=>{for(let i=0;i<5;i++)nz(t+i*.028,.035,'highpass',1800+Math.random()*3800,.8,.5*p,sfx);tone(t,'sawtooth',1900,120,.22,.16*p);tone(t,'square',240,60,.20,.18*p);nz(t+.05,.35,'bandpass',4200,3,.16*p,sfx,900)}),
  fire:ok((t,p=1)=>{nz(t,.75,'lowpass',380,.8,.85*p,sfx,2400);nz(t+.05,.6,'bandpass',900,.7,.45*p,sfx,240);tone(t,'sine',110,42,.5,.45*p);for(let i=0;i<6;i++)nz(t+.1+Math.random()*.5,.02,'highpass',2500,1,.22,sfx)}),
  wave:ok((t,p=1)=>{nz(t,.34,'bandpass',500,2,.55*p,sfx,4800);tone(t,'triangle',520*p,1560*p,.24,.18);tone(t+.03,'sine',780*p,2080*p,.3,.12);tone(t,'sine',120,50,.2,.3)}),
  quake:ok((t,p=1)=>{tone(t,'sine',72,24,.95,1*p);nz(t,.9,'lowpass',900,.6,.95*p,sfx,70);for(let i=0;i<7;i++){nz(t+.05+i*.055,.09,'lowpass',1500-i*120,1.4,.5*p,sfx,160);tone(t+.05+i*.055,'square',90-i*5,34,.07,.2)}}),
  wind:ok((t,p=1)=>{nz(t,.5,'bandpass',2600,1.6,.5*p,sfx,420);nz(t+.12,.4,'bandpass',600,1.2,.4*p,sfx,3600);for(const f of[1175,1760])tone(t,'sine',f,f*1.01,.6,.05)}),
  no:ok(t=>tone(t,'square',150,120,.12,.12)),tick:ok(t=>tone(t,'square',1240,1240,.03,.05)),sel:ok(t=>{tone(t,'square',880,880,.05,.07);tone(t+.05,'square',1320,1320,.09,.07)}),back:ok(t=>tone(t,'square',660,440,.09,.07)),
  step:ok((t,v=1,k='hard')=>{nz(t,.045,'bandpass',k=='sand'?500:k=='wood'?700:1700,1.1,.09*v,sfx);tone(t,'sine',k=='wood'?150:100,60,.05,.11*v)}),
  coin:ok(t=>{tone(t,'sine',1567,1567,.08,.13);tone(t+.07,'sine',2093,2093,.3,.13)}),can:ok(t=>{tone(t,'triangle',240,90,.12,.4);nz(t+.12,.2,'highpass',5200,1,.3,sfx)}),horn:ok(t=>{for(const f of[392,494])tone(t,'square',f,f,.38,.05)}),
  start:ok(t=>{for(let i=0;i<3;i++)nz(t+i*.13,.09,'lowpass',700,1,.5,sfx);tone(t+.4,'sawtooth',50,170,.3,.2)}),
  mem:ok(t=>{[76,74,72,67].forEach((n,i)=>ins.bell(t+i*.17,n+12,.7))}),tv:ok(t=>{tone(t,'sine',11000,9000,.5,.04);nz(t,.35,'highpass',2000,.5,.35,sfx);tone(t,'sine',60,60,.6,.3)}),
  shout:ok((t,s,p,n)=>grunt(s,0,n)),pain:ok((t,s,p)=>grunt(s,1)),
};
const GR={};let lastG=0;export async function loadGrunts(list){for(const k of list)try{const b=await(await fetch('audio/'+k+'.mp3')).arrayBuffer();GR[k]=await C.decodeAudioData(b)}catch{}}
function grunt(s,pain){const t=C.currentTime;if(t-lastG<.28)return;const L=Object.keys(GR).filter(k=>k.startsWith((s=='f'?'f':'m')+(pain?'p':'a')));if(!L.length)return;lastG=t;const o=C.createBufferSource();o.buffer=GR[L[Math.random()*L.length|0]];o.playbackRate.value=.94+Math.random()*.14;const g=C.createGain();g.gain.value=pain?.6:.75;o.connect(g);g.connect(vox);o.start()}
let vs=null;const VC={};
export const preVoice=id=>VC[id]??=fetch('audio/v/'+id+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&C?C.decodeAudioData(b):null).catch(()=>null);
export async function voice(id,radio){stopVoice();if(!C)return 0;const my=voice.n=(voice.n||0)+1;const b=await preVoice(id);if(!b||voice.n!=my)return 0;const o=C.createBufferSource();o.buffer=b;if(radio){const h=C.createBiquadFilter();h.type='bandpass';h.frequency.value=1500;h.Q.value=.8;const g=C.createGain();g.gain.value=1.7;o.connect(h);h.connect(g);g.connect(vox)}else o.connect(vox);o.start();vs=o;return b.duration}
export function stopVoice(){voice.n=(voice.n||0)+1;try{vs?.stop()}catch{}vs=null}
