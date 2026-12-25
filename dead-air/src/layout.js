// One map: what is drawn and what blocks movement both come from here.
import {hash,rng,ss,clamp,pick} from './util.js';
export const CELL=100,HALF=2000,SEA=1500;
export const PLACES={
  home:{x:-617,z:46,n:'Ren’s apartment',jp:'自宅'},radio:{x:-50,z:52,n:'Radio van',jp:'電波車'},goro:{x:-850,z:150,n:'Yanagi vacant lot',jp:'柳町'},velvet:{x:150,z:-150,n:'Club Noctiluca',jp:'夜光虫'},iwao:{x:950,z:1352,n:'Pier Nine',jp:'九番埠頭'},shrine:{x:0,z:-1762,n:'Tengu Shrine',jp:'天狗神社'},tower:{x:450,z:-452,n:'Channel 13 tower',jp:'第十三放送塔'},beach:{x:-420,z:1420,n:'Shiokaze Beach',jp:'潮風海岸'},field:{x:-1650,z:-350,n:'Tanabe Fields',jp:'田辺'}};
export const STOPS=[['Yanagi Old Town',-790,12],['Shinkai Crossing',12,110],['Danchi East',1012,-190],['Pier Nine Gate',812,1190],['Shiokaze Beach',-388,1290],['Shrine Steps',14,-1130],['Tanabe Fields',-1590,-388]];
const OPEN={'-1,0':'plaza','-9,1':'lot','1,-2':'court','9,13':'pier','4,-5':'tower','-7,0':'home'};
export const avenue=i=>((i%4)+4)%4==0;
export const roadHalf=i=>avenue(i)?10:5.5;
export function district(i,j){const o=OPEN[i+','+j];if(o)return o;const x=(i+.5)*CELL,z=(j+.5)*CELL;
  if(z>SEA)return'sea';if(z<-1150)return'mount';if(x>350&&x<1600&&z>1050)return'dock';if(z>1300)return'beach';if(x<-1450||z<-850||x>1600)return'field';
  const r=Math.hypot(x,z);if(r<530)return'neon';if(x<-550&&z>-700&&z<750)return'old';if(r<930)return'office';return'apt'}
export const urban=d=>d!='sea'&&d!='mount'&&d!='field'&&d!='beach';
// mountain, stairway and shoreline
const rid=(x,z)=>{let h=0,a=1,f=.0019;for(let k=0;k<4;k++){h+=a*(1-Math.abs(Math.sin(x*f+k*1.7+Math.sin(z*f*.8+k)*1.1)*Math.cos(z*f*1.13-k*2.3)));a*=.5;f*=2.1}return h/1.9};
export const world={deck:false};
export function heightAt(x,z){
  if(world.deck)return Math.hypot(x-450,z+450)<26?DECK:0;
  if(z>SEA-150&&(x<350||x>1600)){return -4.5*ss(SEA-120,SEA+20,z)}if(z>SEA)return -6;
  if(z>-1150)return 0;
  let h=ss(-1150,-1950,z)*210*rid(x,z)+ss(-1150,-1300,z)*10;
  const st=z>-1700?clamp((-1200-z)/500)*70:70;const w=Math.abs(x),pl=Math.hypot(x,(z+1762)*1.05);
  h=st+(h-st)*Math.min(ss(9,46,w+(z<-1700?60:0)),1)*(z<-1700?ss(48,92,pl):1);return h}
export const DECK=152;
const C={};
export function cell(i,j){const k=i+','+j;if(C[k])return C[k];const d=district(i,j),R=rng((i*7349)^(j*9151)^0x5a),b=[],x0=i*CELL+roadHalf(i)+3.6,x1=(i+1)*CELL-roadHalf(i+1)-3.6,z0=j*CELL+roadHalf(j)+3.6,z1=(j+1)*CELL-roadHalf(j+1)-3.6;
  const add=(x,z,w,dp,h,st,o={})=>b.push({x,z,w,d:dp,h,st,seed:R()*999|0,c:R(),roof:o.roof||0,...o});
  const row=(ax,s,lo,hi,dp,hf,st,gap)=>{const a=ax=='x'?x0:z0+dp+1.5,e=ax=='x'?x1:z1-dp-1.5;let p=a;while(p<e-6){let w=lo+R()*(hi-lo);if(e-p-w<lo)w=e-p;const h=hf(),D=dp*(.86+R()*.14),q=p+w/2;const t=typeof st=='function'?st():st;if(ax=='x')add(q,s<0?z0+D/2:z1-D/2,w-.25,D,h,t,{f:s<0?'n':'s'});else add(s<0?x0+D/2:x1-D/2,q,D,w-.25,h,t,{f:s<0?'w':'e'});p+=w+(R()<gap?2.6:0)}};
  if(d=='neon'){const H=()=>13+R()*R()*46;const S=()=>R()<.62?2:R()<.6?0:1;row('x',-1,9,16,17,H,S,.22);row('x',1,9,16,17,H,S,.22);row('z',-1,9,15,16,H,S,.2);row('z',1,9,15,16,H,S,.2);add((x0+x1)/2,(z0+z1)/2,30,28,30+R()*40,0)}
  else if(d=='office'){const n=R();const H=()=>28+R()*78;if(n<.35){add((x0+x1)/2,(z0+z1)/2,(x1-x0)*.72,(z1-z0)*.62,H()+20,R()<.6?5:0)}else{for(const[a,c]of[[0,0],[1,0],[0,1],[1,1]])if(R()<.93)add(x0+(x1-x0)*(.24+a*.52),z0+(z1-z0)*(.24+c*.52),30+R()*6,30+R()*6,H(),R()<.45?5:R()<.7?0:2)}}
  else if(d=='old'){const H=()=>5.6+R()*1.6;const z=(z0+z1)/2;row('x',-1,8,13,14,H,3,.25);row('x',1,8,13,14,H,3,.25);for(const s of[-1,1]){let p=x0+2;while(p<x1-9){const w=8+R()*4;add(p+w/2,z+s*9.5,w-.4,13,5.4+R()*1.6,3,{f:s<0?'s':'n'});p+=w+(R()<.2?2.4:0)}}b.forEach(o=>{o.roof=1})}
  else if(d=='apt'){const n=3;for(let k=0;k<n;k++)add((x0+x1)/2,z0+8+k*(z1-z0-16)/(n-1),58+R()*12,11,[16.5,19.8,29.7,33][R()*4|0],1,{f:'s'})}
  else if(d=='dock'){if(R()<.55){add(x0+22,(z0+z1)/2,34,60,10+R()*4,4,{roof:1});add(x1-20,(z0+z1)/2,28,52,9+R()*3,4,{roof:1})}else for(let a=0;a<3;a++)for(let c=0;c<5;c++)if(R()<.8){const n=1+(R()*3.4|0);add(x0+14+a*24,z0+9+c*15,12.2,2.5*2,2.6*n,6,{n})}}
  else if(d=='field'){if(R()<.14)add(x0+20+R()*30,z0+20+R()*30,14,10,6,3,{roof:1})}
  else if(d=='beach'){if(R()<.4&&j==13)add(x0+20+R()*30,z0+12,12,7,3.6,3,{roof:1})}
  else if(d=='plaza'||d=='lot'||d=='court'||d=='home'){const H=()=>d=='lot'?6+R():d=='home'?7+R()*2:14+R()*24;const S=()=>d=='lot'||d=='home'?3:2;row('x',-1,9,14,14,H,S,0);row('z',-1,9,14,13,H,S,0);if(d!='plaza')row('z',1,9,14,13,H,S,0);if(d=='lot'||d=='home')b.forEach(o=>o.roof=1)}
  return C[k]={i,j,d,b,x0,x1,z0,z1,R:R()}}
export const cellAt=(x,z)=>cell(Math.floor(x/CELL),Math.floor(z/CELL));
const EXTRA=[];export const addBlock=(x,z,w,d)=>EXTRA.push({x,z,w,d});
export function collide(p,r=.38){ // push a circle out of every wall it touches
  if(world.deck){const dx=p.x-450,dz=p.z+435,d=Math.hypot(dx,dz);if(d>7.6){p.x=450+dx/d*7.6;p.z=-435+dz/d*7.6;return true}return false}
  const i=Math.floor(p.x/CELL),j=Math.floor(p.z/CELL);const f=o=>{const hw=o.w/2+r,hd=o.d/2+r,dx=p.x-o.x,dz=p.z-o.z;if(Math.abs(dx)<hw&&Math.abs(dz)<hd){if(hw-Math.abs(dx)<hd-Math.abs(dz))p.x=o.x+Math.sign(dx||1)*hw;else p.z=o.z+Math.sign(dz||1)*hd;return true}};
  let h=false;if(Math.abs(p.z)<1700||p.z>0)for(const o of cell(i,j).b)h=f(o)||h;for(const o of EXTRA)h=f(o)||h;
  p.x=clamp(p.x,-HALF+20,HALF-20);p.z=clamp(p.z,-1815,(p.x>350&&p.x<1600)?SEA-4:SEA-51);
  if(p.z<-1190){const w=p.z<-1712?34:p.z<-1690?9+(-1690-p.z)*1.1:9;p.x=clamp(p.x,-w,w)}return h}
export function free(x,z,r=.5){if(world.deck)return true;const c=cellAt(x,z);for(const o of c.b)if(Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)return false;return true}
