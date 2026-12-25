// Kagerō City, 1987. Four square kilometres, all of it standing at once so nothing pops in.
import * as T from 'three';
import {U,FOG} from './toon.js';
import {Kit,LIT,lu,solid,LG} from './geo.js';
import {CELL,HALF,SEA,DECK,PLACES,STOPS,avenue,roadHalf,district,urban,cell,cellAt,heightAt,addBlock,free} from './layout.js';
import {facades,shops,signs,VERT,HORZ,signColor} from './paint.js';
import {rng,hash,ss,clamp,lerp,damp} from './util.js';
import {makeSky,makeSea} from './sky.js';
const REG=500,rk=(x,z)=>Math.floor((x+3000)/REG)+','+Math.floor((z+3000)/REG);
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),S=new T.Vector3(),C=new T.Color();
export const W={props:[],glow:null,cars:[],regions:{}};
const CODE={neon:0,office:1,old:2,apt:3,dock:4,beach:5,field:6,mount:7,sea:8,plaza:9,lot:10,court:11,pier:12,tower:13,home:14};
function noiseTex(){const s=256,d=new Uint8Array(s*s*4),R=rng(9);const lay=[];for(let o=0;o<4;o++){const g=8<<o,a=new Float32Array(g*g);for(let i=0;i<a.length;i++)a[i]=R();lay.push([g,a])}
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){let v=0,w=.5;for(const[g,a]of lay){const fx=x/s*g,fy=y/s*g,i=fx|0,j=fy|0,u=fx-i,t=fy-j,su=u*u*(3-2*u),sv=t*t*(3-2*t),q=(p,r)=>a[(r%g)*g+p%g];v+=w*((q(i,j)*(1-su)+q(i+1,j)*su)*(1-sv)+(q(i,j+1)*(1-su)+q(i+1,j+1)*su)*sv);w*=.5}const k=(y*s+x)*4;d[k]=v/.94*255;d[k+1]=R()*255;d[k+2]=d[k];d[k+3]=255}
  const t=new T.DataTexture(d,s,s);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
export function makeWorld(scene,q,R0){
  const facT=facades(),shopT=shops(),signT=signs(),noise=noiseTex();W.signT=signT;W.sky=makeSky(scene);W.sea=makeSea(scene,SEA);
  // light map: every sign and lamp stains the street around it
  const GS=q.low?1024:2048,gc=document.createElement('canvas');gc.width=gc.height=GS;const gx=gc.getContext('2d',{willReadFrequently:true});gx.fillStyle='#000';gx.fillRect(0,0,GS,GS);gx.globalCompositeOperation='lighter';const gp=v=>(v+HALF)/(2*HALF)*GS;
  const glow=(x,z,col,r,a)=>{const g=gx.createRadialGradient(gp(x),gp(z),0,gp(x),gp(z),r/(2*HALF)*GS);const c='#'+C.set(col).getHexString();g.addColorStop(0,c);g.addColorStop(1,'#000');gx.globalAlpha=a;gx.fillStyle=g;const d=r/(2*HALF)*GS;gx.fillRect(gp(x)-d,gp(z)-d,d*2,d*2)};
  // gather everything per 500 m region
  const REGS={},reg=(x,z)=>REGS[rk(x,z)]??={b:[],r:[],s:[],p:{},x:Math.floor((x+3000)/REG)*REG-3000+REG/2,z:Math.floor((z+3000)/REG)*REG-3000+REG/2};
  const put=(k,x,y,z,ry=0,s=1,col=null,sy=s,sz=s)=>{(reg(x,z).p[k]??=[]).push([x,y,z,ry,s,col,sy,sz])};
  const sign=(x,y,z,ry,w,h,t,rect,c,g=1)=>{reg(x,z).s.push([x,y,z,ry,w,h,t,rect,Math.random()<.05?1:0,g]);if(g>.5)glow(x+Math.sin(ry)*2,z+Math.cos(ry)*2,c,w>5?19:12,.42)};
  const vR=i=>[(i%16)*128/2048,1-512/2048,128/2048,512/2048],hR=i=>[(i%4)*.25,1-(512+((i/4|0)+1)*128)/2048,.25,.0625],bR=i=>[(i%4)*.25,1-(1024+((i/4|0)+1)*512)/2048,.25,.25];
  const TINT={old:['#c8a88c','#b89880','#d8c0a4','#a88a7c'],neon:['#e8e0ea','#d0c4dc','#f0dcd0','#c4d0e0','#e4c8d4','#b8b4cc'],office:['#dfe2ea','#c8ccd8','#e8dcd4'],apt:['#efe6dc','#e4dce4','#dfe8e4'],dock:['#c0b4b0','#a8b4bc','#c89c88'],box:['#c8483a','#3a6aa8','#d89038','#4a8a68','#8a4a7a','#b8b8b8']};
  const roofC=['#4a5878','#5a4a62','#6a4844','#3f5a68'];
  for(let j=-21;j<15;j++)for(let i=-20;i<20;i++){
    const c=cell(i,j),d=c.d,R=rng((i*331)^(j*7177)^77),near=urban(d);
    for(const b of c.b){
      const T1=TINT[b.st==6?'box':d=='plaza'||d=='court'?'neon':d=='lot'||d=='home'||d=='field'||d=='beach'?'old':TINT[d]?d:'office'];b.tint=T1[b.c*T1.length|0];reg(b.x,b.z).b.push(b);
      if(b.roof){reg(b.x,b.z).r.push([b,roofC[b.seed%4]]);continue}
      const faceZ=b.f=='n'?-1:b.f=='s'?1:0,faceX=b.f=='w'?-1:b.f=='e'?1:0;
      if((d=='neon'||d=='plaza'||d=='court')&&b.f){ // vertical blades, horizontals and roof boards
        const nx=faceX,nz=faceZ,ex=b.x+nx*b.w/2,ez=b.z+nz*b.d/2,len=nx?b.d:b.w;let n=R()<.85?1+(R()*2.2|0):0;for(let k=0;k<n;k++){const i=R()*16|0,h=5+R()*3.2,w=h/4,o=(R()-.5)*(len-2),y=4.6+R()*Math.max(0,Math.min(b.h-h-5,12))+h/2;const col=signColor(i);sign(ex+nx*(w/2+.25)+(nx?0:o),y,ez+nz*(w/2+.25)+(nz?0:o),nx?0:Math.PI/2,w,h,.32,vR(i),col)}
        if(R()<.62){const i=R()*12|0,w=Math.min(len*.8,7.5);const col=signColor(i*3+1);sign(ex+nx*.2,5.2+R()*1.2,ez+nz*.2,Math.atan2(nx,nz),w,w/4,.3,hR(i),col)}
        if(b.h<42&&R()<.42){const i=R()*8|0,w=Math.min(len*.9,9+R()*4);sign(b.x+nx*(b.w/2-1),b.h+w/2+1.4,b.z+nz*(b.d/2-1),Math.atan2(nx,nz),w,w,.5,bR(i),['#ff8a8a','#ff5060','#a05aff','#d0d0ff','#ffd0a0','#ff8a4a','#ffd24a','#ff5aa8'][i]);put('frame',b.x+nx*(b.w/2-1.5),b.h,b.z+nz*(b.d/2-1.5),Math.atan2(nx,nz),w,null,1.6,1)}}
      if(b.st!=6&&b.h>9){const k=R();if(k<.45)put('tank',b.x+(R()-.5)*b.w*.4,b.h,b.z+(R()-.5)*b.d*.4,R()*6);put('acr',b.x+(R()-.5)*b.w*.5,b.h,b.z+(R()-.5)*b.d*.5,(R()*4|0)*Math.PI/2);if(R()<.5)put('ant',b.x+(R()-.5)*b.w*.5,b.h,b.z+(R()-.5)*b.d*.5,R()*3,.8+R()*.6);if(b.h>50)put('beacon',b.x,b.h,b.z)}
      if(b.f&&near&&b.st!=4&&b.st!=6)for(let k=0;k<2;k++)if(R()<.55){const o=(R()-.5)*(faceX?b.d:b.w)*.8;put('ac',b.x+faceX*(b.w/2+.2)+(faceX?0:o),d=='neon'?4.4+R()*Math.min(b.h-6,9):.45+R()*2.4,b.z+faceZ*(b.d/2+.2)+(faceZ?0:o),Math.atan2(faceX,faceZ))}
    }
    // street furniture along the south and east kerbs of every block
    if(near||d=='beach'&&j==13){
      const X0=i*CELL+roadHalf(i),X1=(i+1)*CELL-roadHalf(i+1),Z0=j*CELL+roadHalf(j),Z1=(j+1)*CELL-roadHalf(j+1),lc=d=='dock'||d=='pier'?'#ffb45a':d=='old'||d=='lot'||d=='home'?'#ffd9a0':'#dfe6ff';
      const big=d=='neon'||d=='office'||d=='plaza'||d=='court'||d=='tower'||d=='dock'||d=='pier'||d=='beach'||d=='apt';
      for(let k=0;k<3;k++){const x=X0+8+k*(X1-X0-16)/2;if(big){put('lamp',x,0,Z0+.7,Math.PI);glow(x,Z0-1.5,lc,15,.42);if(k!=1||avenue(j+1)){put('lamp',x,0,Z1-.7,0);glow(x,Z1+1.5,lc,15,.42)}}}
      if(d=='old'||d=='apt'||d=='lot'||d=='home'||d=='neon'&&!avenue(j)){for(let k=0;k<3;k++){const x=X0+14+k*(X1-X0-22)/2;if(d!='neon'){put('pole',x,0,Z1-.6);if(d!='apt'){glow(x,Z1+1,lc,13,.4)}}}if(d!='neon')put('wire',X0+14,0,Z1-.6,0,(X1-X0-22)/2/30),put('wire',X0+14+(X1-X0-22)/2,0,Z1-.6,0,(X1-X0-22)/2/30)}
      if(big&&avenue(i)&&d!='dock'&&d!='pier')for(let k=0;k<5;k++)put('tree',X0+.9,0,Z0+9+k*(Z1-Z0-18)/4,R()*6,.85+R()*.35,['#3f7a52','#4a8a58','#356a50'][R()*3|0]);
      if(d=='neon'||d=='old'||d=='plaza'||d=='lot'||d=='office'||d=='home'||d=='court')for(let k=0;k<2;k++)if(R()<.6){const x=X0+7+R()*(X1-X0-14),z=Z0+3.05;put('vend',x,0,z,Math.PI,1,R()<.5?'#d8303a':'#2f6ab8');glow(x,z-1.4,'#cfe8ff',8,.5);W.props.push({k:'vend',x,z:z-1})}
      if(d=='neon'||d=='plaza'||d=='old')for(let k=0;k<3;k++)if(R()<.5)put('bikes',X0+8+R()*(X1-X0-16),0,Z1-.9,R()<.5?0:Math.PI);
      if((d=='old'||d=='neon')&&R()<.7)for(let k=0;k<4;k++){const x=X0+6+R()*(X1-X0-12);put('lantern',x,2.7,Z1-3.35,0,1);glow(x,Z1-2.6,'#ff6a3a',6,.4)}
      if(d=='plaza'||d=='neon'&&R()<.3)put('phone',X0+5,0,Z1-1.1,Math.PI),glow(X0+5,Z1-1,'#d8ffe8',7,.5);
      if(R()<.5&&d!='dock')put('bin',X0+10+R()*60,0,Z1-.7);
    }
    if(d=='dock'||d=='pier')for(let k=0;k<4;k++){const x=i*CELL+20+(k%2)*56,z=j*CELL+24+(k>>1)*50;if(free(x,z,2)&&z<1490){put('lamp',x,0,z,k*1.6,1.15);glow(x,z,'#ffa04a',30,.5)}}
    if(d=='field'){const n=R()*5|0;for(let k=0;k<n;k++){const x=i*CELL+10+R()*80,z=j*CELL+10+R()*80;if(free(x,z,3))put('tree',x,0,z,R()*6,1+R()*.7,['#3a6a48','#4a7a4a'][R()*2|0])}if(R()<.5)put('pole',i*CELL+8,0,j*CELL+50),0}
    if(d=='beach'&&j==13)for(let k=0;k<3;k++)put('palm',i*CELL+14+k*34,0,j*CELL+9.4,R()*6,.9+R()*.4);
    if(d=='court'||d=='tower'||d=='apt')for(let k=0;k<5;k++){const x=i*CELL+18+R()*66,z=j*CELL+18+R()*66;if(free(x,z,2)&&Math.hypot(x-450,z+450)>40&&Math.hypot(x-150,z+150)>17)put('tree',x,0,z,R()*6,.7+R()*.4,'#3f7a52')}
  }
  // cedars on the mountain
  const R=rng(5);for(let n=0;n<(q.low?1700:3600);n++){const near=n%3==0,bk=n%5==1,x=bk?(R()-.5)*330:near?(R()<.5?-1:1)*(14+R()*90):(R()-.5)*3900,z=bk?-1800-R()*150:near?-1165-R()*640:-1180-R()*900;if(Math.abs(x)<13&&z>-1730||Math.hypot(x,z+1762)<40)continue;put('cedar',x,heightAt(x,z)-.4,z,R()*6,.75+R()*.7,['#24493f','#2d5746','#1f4240','#386048'][R()*4|0])}
  // ---- ground
  const N=40,dm=new Uint8Array(N*N*4);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4;dm[k]=CODE[district(i-20,j-20)]*16;dm[k+3]=255}const dT=new T.DataTexture(dm,N,N);dT.needsUpdate=true;
  const gT=new T.CanvasTexture(gc);gT.flipY=false;gT.colorSpace=T.NoColorSpace;LG.value=gT;gT.generateMipmaps=true;gT.minFilter=T.LinearMipmapLinearFilter;W.gx=gx;const gd=gx.getImageData(0,0,GS,GS).data;W.lightAt=(x,z,c)=>{const i=clamp(gp(x)|0,0,GS-1),j=clamp(gp(z)|0,0,GS-1),k=(j*GS+i)*4;return c.setRGB(gd[k]/255,gd[k+1]/255,gd[k+2]/255)};
  const gm=new T.ShaderMaterial({lights:true,uniforms:{...lu(),dT:{value:dT},gT:{value:gT},nT:{value:noise},wet:U.wet,top:{value:null},rimC:U.rimC},vertexShader:`varying vec3 vW,vN;
#include <common>
#include <shadowmap_pars_vertex>
void main(){vec3 objectNormal=normal;
#include <defaultnormal_vertex>
vec4 worldPosition=modelMatrix*vec4(position,1.);vW=worldPosition.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*worldPosition;
#include <shadowmap_vertex>
}`,fragmentShader:LIT+`varying vec3 vW,vN;uniform sampler2D dT,gT,nT;uniform float wet;uniform vec3 rimC;
float nz(vec2 p){return texture2D(nT,p).r;}
float ln(float d,float w){float a=fwidth(d)*.75;return 1.-smoothstep(w-a,w+a,abs(d));}
vec3 gl(vec2 p,float l){return texture2D(gT,(p+2000.)/4000.,l).rgb;}
void main(){vec2 p=vW.xz;float D=distance(vW,cameraPosition);float n1=nz(p*.013),n2=nz(p*.11),n3=nz(p*.9);float near=1.-smoothstep(30.,90.,D);
 vec2 ci=floor(p/100.);float code=floor(texture2D(dT,(ci+20.5)/40.).r*255./16.+.5);bool inn=abs(p.x)<2000.&&abs(p.y)<2000.;if(!inn)code=6.;
 vec2 ri=floor(p/100.+.5),hw=mix(vec2(5.5),vec2(10.),vec2(mod(ri.x,4.)==0.?1.:0.,mod(ri.y,4.)==0.?1.:0.));vec2 off=p-ri*100.,rd=abs(off)-hw;float e=min(rd.x,rd.y);
 float urb=(code<5.||code>8.)?1.:0.;bool road=e<0.&&vW.y>-.4&&vW.y<.3&&p.y>-1150.&&p.y<1306.;if(road&&inn&&code>=5.&&code<=7.&&min(abs(p.x)-1450.,0.)==0.&&false)road=false;
 vec3 c;float w=0.;
 if(road){c=mix(vec3(.335,.325,.40),vec3(.39,.375,.44),step(.5,n1*.6+n2*.4));c*=1.-.10*step(.62,n3)*near;c=mix(c,vec3(.27,.26,.34),ln(nz(p*.021)-.5,.0028)*near*step(.6,n1)*.7);w=smoothstep(.47,.56,n1*.7+n2*.3);
  vec3 wh=vec3(.86,.84,.86)*(.88+.12*step(.4,n3));bool ax=rd.x<0.,az=rd.y<0.;
  if(ax!=az){vec2 a=ax?off.xy:off.yx;float h=ax?hw.x:hw.y,s=ax?rd.y:rd.x;float al=ax?p.y:p.x;float body=step(6.,s);float av=step(8.,h);
   float m=0.;m+=ln(a.x,.075)*(av>.5?1.:step(.5,fract(al/8.)))*body;if(av>.5)m+=ln(abs(a.x)-h*.5,.07)*step(.55,fract(al/9.))*body;m+=ln(abs(a.x)-h+.45,.07)*body;m+=ln(s-5.4,.18)*step(a.x*(ax?-1.:1.)*sign(s<50.?(ax?off.y:off.x):1.),0.);
   float z=step(1.1,s)*step(s,4.3)*urb;float zb=fract(a.x/.95);m=mix(m,smoothstep(.0,.03,zb)*(1.-smoothstep(.5,.53,zb))*step(abs(a.x),h-.5),z);
   c=mix(c,av>.5&&abs(a.x)<.2&&body>.5?vec3(.95,.74,.35):wh,clamp(m,0.,1.)*(urb>.5?1.:.45));}
 }else if(urb>.5&&e<3.6&&vW.y>-.4){vec2 t=fract(p/ .9);float g=max(step(t.x,.045),step(t.y,.045))*near;float ch=mod(floor(p.x/.9)+floor(p.y/.9),2.);c=mix(vec3(.60,.565,.62),vec3(.655,.62,.665),mix(.5,ch,near));if(code==2.||code==10.||code==14.)c=mix(vec3(.55,.52,.54),vec3(.60,.565,.575),step(.5,n2));c*=1.-.24*g;c*=1.-.08*step(.6,n1);
  float ea=fwidth(e);float k=1.-smoothstep(.24-ea,.24+ea,e);c=mix(c,vec3(.80,.78,.82),k);c*=1.-.35*(1.-smoothstep(0.,.05+ea,e));if(code==0.||code==9.){float ty=ln(e-2.2,.16);c=mix(c,vec3(.93,.76,.28)*(.9+.1*step(.5,fract(p.x*6.)*fract(p.y*6.)*2.)),ty);}w=.35*smoothstep(.5,.6,n1);
 }else if(code<1.5||code==3.||code==9.||code==11.||code==13.){float g=max(ln(fract(p.x/3.)-.5,.008),ln(fract(p.y/3.)-.5,.008))*near;c=mix(vec3(.53,.50,.58),vec3(.585,.555,.62),step(.5,n1*.5+n2*.5))*(1.-.3*g);if(code==3.&&n1>.52)c=mix(vec3(.33,.50,.34),vec3(.40,.57,.36),step(.5,n2));
   if(code==11.){float r=length(p-vec2(150.,-150.));c=mix(c,mix(vec3(.30,.18,.42),vec3(.42,.26,.55),step(.5,fract(r*.25))),step(r,17.));c=mix(c,vec3(1.,.45,.75),ln(r-17.,.12));}
   if(code==13.){float r=length(p-vec2(450.,-450.));c=mix(c,vec3(.68,.62,.66),step(fract(r*.12),.06));}
   if(code==9.){float a=mod(floor(p.x/4.)+floor(p.y/4.),2.);c=mix(c,c*vec3(1.12,.98,.95),a);}w=.4*smoothstep(.5,.62,n1);}
 else if(code==2.||code==10.||code==14.){c=mix(vec3(.60,.50,.43),vec3(.68,.575,.49),step(.5,n1*.4+n2*.6));c=mix(c,vec3(.42,.50,.32),step(.63,n2)*step(.5,n1));c*=1.-.12*step(.66,n3)*near;}
 else if(code==4.||code==12.){vec2 t=fract(p/7.5);float g=max(step(t.x,.012),step(t.y,.012));c=mix(vec3(.50,.48,.53),vec3(.56,.535,.575),step(.5,n1*.5+n2*.5))*(1.-.3*g*near);c=mix(c,vec3(.44,.34,.33),step(.64,n2)*.5);float y=ln(p.y-1488.,.12)+ln(p.y-1486.,.12)*step(.4,fract((p.x+p.y)*.4));c=mix(c,vec3(.95,.72,.25),clamp(y,0.,1.));w=smoothstep(.5,.6,n1)*.9;}
 else if(code==5.||code==8.||p.y>1306.){c=mix(vec3(.86,.74,.60),vec3(.92,.82,.68),step(.5,n1*.4+n2*.6));float r=sin(p.y*2.2+n2*9.+p.x*.3);c*=1.-.07*step(.55,r)*near;float wl=smoothstep(-.9,-1.6,vW.y);c=mix(c,vec3(.55,.46,.44),wl);w=wl*.8;}
 else{ // paddies
  vec2 f=fract(p/25.)-.5;float ri2=max(abs(f.x),abs(f.y));float k=hash2(floor(p/25.));
  if(ri2>.462)c=mix(vec3(.46,.42,.32),vec3(.42,.50,.30),step(.5,n2));else if(k<.34){c=vec3(.36,.38,.42);w=1.;}else{vec3 a=k<.7?vec3(.34,.56,.28):vec3(.74,.66,.34);float rw=step(.45,fract(p.x*1.4+n2*.3));c=mix(a*.8,a*1.06,mix(.5,rw,near));}}
 vec3 nn=normalize(vN);float s=shm();vec3 o=cel(c,nn.y>.95?vec3(0.,1.,0.):nn,s);
 vec3 L=gl(p,1.);o+=c*L*night*.72+L*night*.03;
 w*=wet;if(w>.02&&D<260.){vec3 v=normalize(vW-cameraPosition);vec2 d=normalize(v.xz+1e-5);float sl=max(-v.y,.03)/max(length(v.xz),.05);vec3 r=vec3(0.);float jt=(nz(p*vec2(.35))-.5)*2.4;vec2 sd=vec2(-d.y,d.x)*jt;
  for(int i=0;i<6;i++){float t=2.5+float(i*i)*1.7+float(i)*2.;float hh=t*sl;r+=gl(p+d*t+sd*(.3+t*.03),1.+float(i)*.35)*smoothstep(.6,2.5,hh)*smoothstep(15.,6.,hh);}
  r=r*.34*(.72+.42*step(.52,nz(vec2(dot(p,vec2(-d.y,d.x))*.9,dot(p,d)*.05))))+fogC2*.10;r=min(r*.8,vec3(.34));float fr=.35+.65*pow(1.-clamp(-v.y,0.,1.),3.);float hard=smoothstep(.35,.5,w);o=mix(o,o*.55+r,hard*fr);}
 else if(w>.02)o=mix(o,fogC2,w*.4);
 gl_FragColor=vec4(fogm(o,vW,cameraPosition),1.);}`.replace('void main(){vec2 p','float hash2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\nvoid main(){vec2 p'),extensions:{}});delete gm.uniforms.top;
  const add=(g,m,cast,rec)=>{const o=new T.Mesh(g,m);o.castShadow=!!cast;o.receiveShadow=!!rec;scene.add(o);return o};
  const grid=(xs,zs,f)=>{const p=[],ix=[];for(const z of zs)for(const x of xs)p.push(x,f(x,z),z);const w=xs.length;for(let j=0;j<zs.length-1;j++)for(let i=0;i<w-1;i++){const a=j*w+i;ix.push(a,a+w,a+1,a+1,a+w,a+w+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g};
  const ran=(a,b,s)=>{const o=[];for(let v=a;v<b-1e-6;v+=s)o.push(v);o.push(b);return o};
  add(grid([-4200,-2000,0,2000,4200],[-1150,0,1350],()=>0),gm,0,1);add(grid([-4200,-2000,-1200,-400,350],ran(1350,1600,5),heightAt),gm,0,1);add(grid([1600,2000,4200],ran(1350,1600,5),heightAt),gm,0,1);add(grid([350,1600],[1350,1500],()=>0),gm,0,1);W.gm=gm;
  // mountain with a stairway
  {const xs=[...ran(-2600,-120,q.low?26:16),...ran(-100,-14,5),-9.2,-8.8,-5,0,5,8.8,9.2,...ran(14,100,5),...ran(120,2600,q.low?26:16)],zs=[...ran(-2700,-1830,16),...ran(-1820,-1150,q.low?6:4)];const g=grid(xs,zs,(x,z)=>heightAt(x,z)-(Math.abs(x)<9.3&&z<-1195&&z>-1702?.06:0));
   const mm=new T.ShaderMaterial({lights:true,uniforms:{...lu(),nT:{value:noise}},vertexShader:gm.vertexShader,fragmentShader:LIT+`varying vec3 vW,vN;uniform sampler2D nT;void main(){vec2 p=vW.xz;float n1=texture2D(nT,p*.012).r,n2=texture2D(nT,p*.12).r;vec3 n=normalize(vN);vec3 c=mix(vec3(.27,.43,.30),vec3(.36,.53,.34),step(.5,n1*.5+n2*.5));c=mix(c,vec3(.47,.42,.43),step(n.y,.6)*step(.56,n2));float D=distance(vW,cameraPosition),near=1.-smoothstep(30.,100.,D);
   if(abs(p.x)<9.&&p.y<-1150.&&p.y>-1702.){float ax=abs(p.x);if(ax<4.6){float s=fract(p.y/1.1);c=mix(vec3(.60,.57,.62),vec3(.67,.64,.67),step(.5,n2));c*=mix(1.,s<.16?.60:s<.3?1.12:1.,near);n=vec3(0.,1.,0.);}else if(ax<5.2)c=vec3(.42,.40,.46);else c=mix(vec3(.33,.45,.30),vec3(.46,.40,.33),step(.55,n2));}
   else if(length((p-vec2(0.,-1762.))*vec2(1.,1.05))<48.){float g=max(step(fract(p.x/1.6),.03),step(fract(p.y/1.6),.03))*near;c=mix(vec3(.66,.62,.62),vec3(.72,.68,.66),step(.5,n1*.5+n2*.5));if(abs(p.x)<4.5)c=mix(vec3(.60,.58,.64),vec3(.65,.63,.67),step(.5,n2))*(1.-.3*g);n=vec3(0.,1.,0.);}
   gl_FragColor=vec4(fogm(cel(c,n,shm()),vW,cameraPosition),1.);}`});add(g,mm,0,1)}
  // ---- buildings
  const box=new T.BoxGeometry(1,1,1);box.translate(0,.5,0);
  const bm=new T.ShaderMaterial({uniforms:{...lu(),fT:{value:facT},sT:{value:shopT},nT:{value:noise},gT:{value:gT}},vertexShader:`attribute vec4 a0,a1;attribute vec3 a2;attribute float a3;varying vec2 uvm;varying vec3 vW,vN,vT;flat varying float vS,vK,vH,vL;varying vec2 vE;void main(){vec3 d=vec3(a1.x,a0.z,a1.y);vec3 p=position*d;vW=vec3(p.x+a0.x,p.y+a3,p.z+a0.y);vN=normal;vS=a1.z;vK=a0.w+dot(normal,vec3(1.,2.,3.));vT=a2;vH=a0.z;vec2 h=vec2(abs(normal.x)>.5?p.z*sign(-normal.x):p.x*sign(normal.z),p.y);vL=abs(normal.x)>.5?d.z:d.x;uvm=vec2(h.x+vL*.5,h.y);vE=normal.y>.5?abs(position.xz)*d.xz:vec2(0.);vL=normal.y>.5?min(d.x,d.z):vL;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`precision highp sampler2DArray;varying vec2 uvm,vE;varying vec3 vW,vN,vT;flat varying float vS,vK,vH,vL;uniform sampler2DArray fT,sT;uniform sampler2D nT,gT;uniform vec3 sun,sunC,shC;uniform float night,time;${FOG}
float h2(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p+19.19);return fract(p.x*p.y);}
void main(){vec3 c;float e=0.;float st=floor(vS+.5);float n=texture2D(nT,vW.xz*.02+vW.y*.013).r;
 if(vN.y>.5){c=mix(vec3(.50,.48,.55),vec3(.56,.53,.60),step(.5,n))*vT;}
 else{vec2 bay=st==5.?vec2(3.2,3.6):st==1.?vec2(5.6,3.3):st==3.?vec2(3.,2.9):st==4.?vec2(5.,5.):st==6.?vec2(2.6,2.6):vec2(3.7,3.4);
  float nb=max(1.,floor(vL/bay.x+.5)),nf=max(1.,floor(vH/bay.y+.5));vec2 g=vec2(uvm.x/vL*nb,uvm.y/vH*nf);vec2 id=floor(g),f=fract(g);vec2 dx=dFdx(g),dy=dFdy(g);float r=h2(id+vK*.37),r2=h2(id*1.7+vK);
  float lit=step(r,.10+.42*night*(st==5.?.7:1.));float v=lit*2.+step(.5,r2);if(st==5.)v=lit>.5?3.:floor(r2*3.);if(st==4.||st==6.)v=st==4.&&id.y>=nf-1.?3.:floor(r2*3.);if(st==3.&&false)v=0.;
  vec4 t=textureGrad(fT,vec3(f,st*4.+v),dx,dy);c=t.rgb*mix(vec3(1.),vT,st==5.?.25:st==6.?1.:.85);e=t.a;
  bool shop=(st==0.||st==2.||st==5.||st==3.&&fract(vK*.31)<.4)&&vW.y<4.3&&vL>5.;if(shop){float fh=min(4.3,vH*.62);float ns=max(1.,floor(vL/6.4+.5));vec2 q=vec2(uvm.x/vL*ns,uvm.y/fh);if(q.y<1.){float k=floor(h2(vec2(floor(q.x),vK))*12.);vec4 u=textureGrad(sT,vec3(fract(q.x),q.y,k),dFdx(q),dFdy(q));c=u.rgb;e=u.a*(.45+.55*step(.25,h2(vec2(vK,floor(q.x)+3.))));}}
  c*=.9+.16*step(.45,texture2D(nT,vec2(uvm.x*.03+vK,vW.y*.02)).r);c*=mix(.80,1.,smoothstep(0.,5.,uvm.y));if(vH-uvm.y<.5&&st!=6.)c*=1.16;}
 float l=dot(vN,sun);vec3 o=c*mix(shC,sunC,smoothstep(.02,.06,l));float key=max(.30,1.-night*.62);o*=key+(1.-key)*.55;vec3 L=texture2D(gT,(vW.xz+vN.xz*3.+2000.)/4000.,2.).rgb;o+=c*L*night*.9*smoothstep(20.,3.,vW.y);
 o=mix(o,c*1.32,e*smoothstep(.12,.7,night)*.96);o=fogm(o,vW,cameraPosition);gl_FragColor=vec4(o,1.);}`});
  const ig=(base,n)=>{const g=new T.InstancedBufferGeometry();g.index=base.index;for(const k in base.attributes)g.setAttribute(k,base.attributes[k]);g.instanceCount=n;return g};
  const sbox=new T.BoxGeometry(1,1,1);
  const sm=new T.ShaderMaterial({uniforms:{...lu(),map:{value:signT}},vertexShader:`attribute vec4 iR;attribute vec3 iK;varying vec2 u;varying vec3 vW,vN;varying float f,fl,gz;void main(){f=abs(normal.z);vec2 q=uv;u=iR.xy+q*iR.zw;fl=iK.x;gz=iK.y;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`uniform sampler2D map;uniform vec3 sunC,shC,sun;uniform float night,time;varying vec2 u;varying vec3 vW,vN;varying float f,fl,gz;${FOG}
void main(){vec3 c=texture2D(map,u).rgb;if(f<.5)c=vec3(.22,.18,.28);float k=1.;if(fl>.5){float t=floor(time*12.);k=step(.22,fract(sin(t*12.98+vW.x)*4375.5));}vec3 o=c*mix(shC,sunC,step(0.,dot(vN,sun)));float g=max(c.r,max(c.g,c.b));if(f>.5)o=mix(o*.8,c*(.72+.85*g)*mix(.45,1.,k),smoothstep(.1,.7,night)*.96*gz+.12);gl_FragColor=vec4(fogm(o,vW,cameraPosition),1.);}`});
  // ---- props
  const P=props();const pm=solid(),tm=solid({sway:.0016}),rm=solid({tile:2.6}),lm=solid({trans:1,side:T.DoubleSide});W.lamp=pm.uniforms.lamp;
  const roof=new Kit().poly([[-.56,0],[0,.46],[.56,0],[.5,-.04],[0,.38],[-.5,-.04]],1.1,0,0,0,'#ffffff').geo();{const w=new Kit().poly([[-.5,0],[0,.42],[.5,0]],.98,0,0,0,'#d8c4a8').geo();W._gable=w}
  const inst=(g,m,list,f,cast,rec)=>{const o=new T.InstancedMesh(g,m,list.length);list.forEach((e,i)=>f(o,e,i));o.computeBoundingSphere();o.castShadow=cast;o.receiveShadow=rec;return o};
  for(const k in REGS){const r=REGS[k],G=new T.Group();r.g=G;r.near=new T.Group();G.add(r.near);scene.add(G);
    if(r.b.length){const n=r.b.length,a0=new Float32Array(n*4),a1=new Float32Array(n*4),a2=new Float32Array(n*3),a3=new Float32Array(n);r.b.forEach((b,i)=>{a0.set([b.x,b.z,b.h,b.seed],i*4);a1.set([b.w,b.d,b.st,0],i*4);C.set(b.tint);a2.set([C.r,C.g,C.b],i*3);a3[i]=b.y||0});const g=ig(box,n);g.setAttribute('a0',new T.InstancedBufferAttribute(a0,4));g.setAttribute('a1',new T.InstancedBufferAttribute(a1,4));g.setAttribute('a2',new T.InstancedBufferAttribute(a2,3));g.setAttribute('a3',new T.InstancedBufferAttribute(a3,1));g.boundingSphere=new T.Sphere(new T.Vector3(r.x,40,r.z),390);G.add(new T.Mesh(g,bm))}
    if(r.r.length){const f=(o,[b,c],i)=>{const al=b.w>b.d;Q.setFromEuler(E.set(0,al?Math.PI/2:0,0));const sp=al?b.d:b.w,ln=al?b.w:b.d;M.compose(V.set(b.x,b.h,b.z),Q,S.set(sp,sp*(b.st==4?.45:.85),ln));o.setMatrixAt(i,M);o.setColorAt(i,C.set(c))};G.add(inst(roof,rm,r.r,f,false,false),inst(W._gable,pm,r.r,(o,[b,c],i)=>{f(o,[b,c],i);o.setColorAt(i,C.set('#c8b090'))},false,false))}
    if(r.s.length){const g=ig(sbox,r.s.length),iR=new Float32Array(r.s.length*4),iK=new Float32Array(r.s.length*3);const o=new T.InstancedMesh(g,sm,r.s.length);r.s.forEach((s,i)=>{Q.setFromEuler(E.set(0,s[3],0));M.compose(V.set(s[0],s[1],s[2]),Q,S.set(s[4],s[5],s[6]));o.setMatrixAt(i,M);iR.set(s[7],i*4);iK.set([s[8],s[9],0],i*3)});g.setAttribute('iR',new T.InstancedBufferAttribute(iR,4));g.setAttribute('iK',new T.InstancedBufferAttribute(iK,3));o.computeBoundingSphere();G.add(o)}
    for(const n in r.p){const L=r.p[n],far=n=='cedar'||n=='frame'||n=='tank'||n=='beacon'||n=='tree'||n=='palm';const f=(o,e,i)=>{Q.setFromEuler(E.set(0,e[3],0));M.compose(V.set(e[0],e[1],e[2]),Q,S.set(e[4],e[6],e[7]));o.setMatrixAt(i,M);o.setColorAt(i,C.set(e[5]||'#ffffff'))};const o=inst(P[n],n=='tree'||n=='cedar'||n=='palm'?tm:pm,L,f,!far||n=='tree'||n=='palm',false);(far?G:r.near).add(o);if(n=='lamp'&&!q.low)r.near.add(inst(P.cone,lm,L,f,false,false))}
  }
  W.regs=Object.values(REGS);
  landmarks(scene,pm,rm,signT,{glow,sign:(x,y,z,ry,w,h,rect,g=1)=>{const o=new T.InstancedMesh(ig(sbox,1),sm,1);Q.setFromEuler(E.set(0,ry,0));M.compose(V.set(x,y,z),Q,S.set(w,h,.3));o.setMatrixAt(0,M);o.geometry.setAttribute('iR',new T.InstancedBufferAttribute(new Float32Array(rect),4));o.geometry.setAttribute('iK',new T.InstancedBufferAttribute(new Float32Array([0,g,0]),3));o.frustumCulled=false;scene.add(o)},vR,hR,bR});
  gT.needsUpdate=true;traffic(scene,pm,lm,q);return W;
}
function props(){const K=()=>new Kit(),o={};
  {const k=K().cyl(0,3.6,0,.07,7.2,'#6a6880',0,0,0,0,8,.05).cyl(0,.35,0,.13,.7,'#55526c').bar([0,7.1,0],[0,7.45,1.9],.08,'#6a6880').box(0,7.4,2.1,.3,.14,.8,'#7a7890').box(0,7.31,2.1,.24,.05,.7,'#fff2d8',1);o.lamp=k.geo();o.cone=new Kit().cyl(0,3.7,2.1,2.7,7.2,'#ffe9c0',.5,0,0,0,14,.18).geo()}
  {const k=K().cyl(0,4.4,0,.14,8.8,'#8a8290',0,0,0,0,8,.10);for(const y of[8.2,7.5])k.box(0,y,0,.1,.1,1.9,'#6a5a60');for(const z of[-.8,-.3,.3,.8])k.cyl(0,8.35,z,.05,.18,'#e8e4e0',0,0,0,0,6);k.cyl(.32,6.7,0,.27,.8,'#9a98a4',0,0,0,0,10).box(.05,5.4,.55,.08,.06,1.1,'#7a7890').box(.05,5.33,1.1,.22,.12,.5,'#fff0c8',1).box(-.16,2.1,0,.05,.9,.3,'#e8d040');o.pole=k.geo()}
  {const k=K();for(const z of[-.8,-.3,.3,.8])for(const y of[8.45]){let a=[0,y,z];for(let i=1;i<=8;i++){const t=i/8,b=[30*t,y-Math.sin(t*Math.PI)*.75-(z>.5?.1:0),z];k.bar(a,b,.025,'#1c1428');a=b}}let a=[0,6.3,0];for(let i=1;i<=8;i++){const t=i/8,b=[30*t,6.3-Math.sin(t*Math.PI)*.6,0];k.bar(a,b,.05,'#1c1428');a=b}o.wire=k.geo()}
  {const k=K().cyl(0,1.3,0,.12,2.6,'#5a4448',0,0,0,0,7,.08).bar([0,2.2,0],[.7,3.2,.2],.08,'#5a4448').bar([0,2.2,0],[-.6,3.1,-.3],.08,'#5a4448').ball(0,3.7,0,1.35,'#ffffff',0,.82).ball(.9,3.3,.3,.9,'#ffffff',0,.8).ball(-.85,3.35,-.4,.95,'#ffffff',0,.8).ball(.1,4.45,-.2,.85,'#ffffff',0,.8);o.tree=k.geo()}
  {const k=K().cyl(0,1,0,.22,2,'#4a3440',0,0,0,0,6);for(let i=0;i<5;i++)k.cyl(0,2.4+i*1.75,0,2.1-i*.38,2.5,'#ffffff',0,.03*i,i,0,7,.05);o.cedar=k.geo()}
  {const k=K();let a=[0,0,0];for(let i=1;i<=6;i++){const b=[Math.sin(i*.25)*.9,i*1.15,0];k.bar(a,b,.24-i*.015,'#8a6a5a');a=b}for(let i=0;i<9;i++){const t=i/9*6.28;let p=a.slice();for(let s=1;s<=4;s++){const n=[a[0]+Math.sin(t)*s*.72,a[1]+.5*Math.sin(s*.95)+(s>2?-(s-2)*.42:0),a[2]+Math.cos(t)*s*.72];k.bar(p,n,.5-s*.09,'#4a8a5a',0,.06);p=n}}o.palm=k.geo()}
  {const k=K().box(0,.95,0,1.05,1.9,.75,'#ffffff').box(0,1.25,.385,.92,1.0,.02,'#eef6ff',.95).box(0,.42,.385,.7,.24,.03,'#1c1630').box(.36,.72,.39,.14,.22,.03,'#c8c8d0').box(0,1.82,.385,.94,.1,.02,'#ffffff');const cc=['#d8303a','#f0a030','#3a8a4a','#3a6ab8','#e8e0d0','#6a3a2a'];for(let r=0;r<3;r++)for(let i=0;i<7;i++)k.cyl(-.39+i*.13,1.0+r*.31,.41,.045,.17,cc[(i*2+r*3)%6],.55,0,0,0,8);o.vend=k.geo()}
  o.tank=K().cyl(0,3.1,0,1.25,2.4,'#b8b0b8',0,0,0,0,12).cyl(0,4.5,0,1.32,.5,'#9a90a0',0,0,0,0,12,.1).box(.8,1,.8,.12,2,.12,'#5a4a5a').box(-.8,1,.8,.12,2,.12,'#5a4a5a').box(.8,1,-.8,.12,2,.12,'#5a4a5a').box(-.8,1,-.8,.12,2,.12,'#5a4a5a').geo();
  o.acr=K().box(0,.7,0,2.2,1.4,1.4,'#b0a8b4').cyl(-.5,1.42,0,.42,.06,'#4a4458',0,0,0,0,12).cyl(.55,1.42,0,.42,.06,'#4a4458',0,0,0,0,12).box(3.2,1.3,1.5,2.4,2.6,2.6,'#a89ea8').geo();
  o.ant=K().cyl(0,2.4,0,.04,4.8,'#4a4458',0,0,0,0,5).box(0,4.4,0,1.6,.04,.04,'#4a4458').box(0,3.9,0,1.2,.04,.04,'#4a4458').box(-.6,4.4,0,.04,.04,.9,'#4a4458').box(.1,4.4,0,.04,.04,.7,'#4a4458').box(.6,4.4,0,.04,.04,.5,'#4a4458').geo();
  o.beacon=K().cyl(0,3,0,.12,6,'#8a8094').ball(0,6.2,0,.38,'#ff3a4a',1).geo();
  o.ac=K().box(0,.3,.02,.8,.58,.34,'#cfc8cc').cyl(-.12,.3,.2,.22,.02,'#5a5468',0,Math.PI/2,0,0,12).geo();
  o.frame=K().box(-.42,.05,0,.02,.1,.4,'#4a4058').box(.42,.05,0,.02,.1,.4,'#4a4058').box(0,.6,-.3,.9,.03,.2,'#4a4058').geo();
  {const k=K();for(let i=0;i<4;i++){const x=i*.55-.8,c=['#c84a4a','#4a7ab8','#d8d0c8','#3a3a4a'][i];for(const z of[-.45,.45])k.add(new T.TorusGeometry(.3,.028,5,14),'#2a2436',0,x,.32,z,0,Math.PI/2,.0);k.bar([x,.35,-.4],[x,.72,-.12],.04,c).bar([x,.72,-.12],[x,.75,.3],.04,c).bar([x,.35,.45],[x,.92,.32],.035,c).bar([x,.35,0],[x,.72,.3],.04,c).box(x,.85,-.14,.13,.06,.24,'#2a2430').box(x,.95,.32,.46,.03,.03,'#8a8898').box(x,.75,.55,.3,.2,.24,'#a8a4b0')}o.bikes=k.geo()}
  o.lantern=K().cyl(0,0,0,.21,.5,'#ff5a34',.95,0,0,0,10).ball(0,0,0,.29,'#ff6a3c',.95,.95,1).cyl(0,.3,0,.13,.06,'#241420').cyl(0,-.29,0,.13,.06,'#241420').geo();
  o.phone=K().box(0,2.3,0,1,.14,1,'#e8e8f0').box(0,2.2,0,.9,.06,.9,'#f0fff4',1).box(-.47,1.12,-.47,.06,2.2,.06,'#a8a8b8').box(.47,1.12,-.47,.06,2.2,.06,'#a8a8b8').box(-.47,1.12,.47,.06,2.2,.06,'#a8a8b8').box(.47,1.12,.47,.06,2.2,.06,'#a8a8b8').box(0,.06,0,1,.12,1,'#8a8898').box(0,1.35,-.25,.42,.5,.26,'#4aa86a',.35).box(-.12,1.45,-.08,.08,.36,.08,'#2a6a40').geo();
  o.bin=K().cyl(0,.42,0,.26,.84,'#6a8a9a',0,0,0,0,10).cyl(0,.86,0,.28,.06,'#4a6878').geo();return o}
export const toriiKit=(k,x,y,z,s,c='#d2431f',ry=0)=>{const q=(a,b,d,w,h,l,col)=>k.box(x+a*s,y+b*s,z+d*s,w*s,h*s,l*s,col);k.cyl(x-1.9*s,y+2.2*s,z,.2*s,4.4*s,c,0,0,0,.03).cyl(x+1.9*s,y+2.2*s,z,.2*s,4.4*s,c,0,0,0,-.03).cyl(x-1.95*s,y+.25*s,z,.27*s,.5*s,'#1c1424').cyl(x+1.95*s,y+.25*s,z,.27*s,.5*s,'#1c1424');q(0,3.45,0,4.7,.28,.22,c);q(0,4.35,0,5.4,.3,.34,c);q(0,4.6,0,5.9,.2,.5,'#1f1628');q(0,3.9,0,.5,.62,.12,'#1f1628');q(0,3.9,.07,.36,.46,.03,'#e8c060')};
function landmarks(scene,pm,rm,signT,A){const add=(k,sh=true)=>{const m=new T.Mesh(k.geo(),pm);m.castShadow=sh;m.receiveShadow=true;scene.add(m);return m};
  { // Channel 13 tower, after the lattice of the Tokyo Tower reference photo
    const k=new Kit(),X=450,Z=-450,H=262,w=y=>2.2+31*Math.pow(1-y/H,2.35)+(y<20?0:0),n=20;const Y=[];for(let i=0;i<=n;i++)Y.push(H*(1-Math.pow(1-i/n,1.35)));
    for(let i=0;i<n;i++){const a=Y[i],b=Y[i+1],wa=w(a),wb=w(b),c=(i%4)<2||i<8&&i>2?'#e2502c':'#f4ece6',t=Math.max(.35,1.7-i*.09);for(const[sx,sz]of[[1,1],[1,-1],[-1,-1],[-1,1]]){k.bar([X+sx*wa,a,Z+sz*wa],[X+sx*wb,b,Z+sz*wb],t,c);const tx=sz,tz=-sx;if(i>0){k.bar([X+sx*wa,a,Z+sz*wa],[X+tx*wa,a,Z+tz*wa],t*.5,c);k.bar([X+sx*wa,a,Z+sz*wa],[X+tx*wb,b,Z+tz*wb],t*.36,c);k.bar([X+tx*wa,a,Z+tz*wa],[X+sx*wb,b,Z+sz*wb],t*.36,c)}else k.bar([X+sx*wa,a+4,Z+sz*wa],[X+(sx+tx)/2*wb,b,Z+(sz+tz)/2*wb],t*.7,c)}}
    k.cyl(X,DECK-1.6,Z,23.5,3,'#ece4e4',0,0,0,0,32).cyl(X,DECK-.06,Z,23,.12,'#8a7a98',0,0,0,0,40).cyl(X,DECK-.6,Z,23.6,.5,'#ff4a5a',1,0,0,0,40).cyl(X,DECK+.03,Z+15,7.9,.06,'#a898b4',0,0,0,0,40).cyl(X,DECK+.05,Z+15,5,.06,'#c83a4c',0,0,0,0,40).cyl(X,DECK+.07,Z+15,4.75,.06,'#a898b4',0,0,0,0,40).cyl(X,DECK-4.4,Z,14,3,'#c8bcc4',0,0,0,0,24);for(let i=0;i<44;i++){const a=i/44*6.283,b=(i+1)/44*6.283;const p=[X+Math.sin(a)*22.8,0,Z+Math.cos(a)*22.8],r=[X+Math.sin(b)*22.8,0,Z+Math.cos(b)*22.8];k.bar([p[0],DECK,p[2]],[p[0],DECK+1.15,p[2]],.08,'#f0e8ea');for(const y of[.6,1.15])k.bar([p[0],DECK+y,p[2]],[r[0],DECK+y,r[2]],.06,'#f0e8ea')}
    for(let i=0;i<6;i++)k.cyl(X,H-70+i*11,Z,3.6-i*.4,.8,'#ff3a4a',1,0,0,0,14);k.cyl(X,H+17,Z,.7,36,'#f4ece6',0,0,0,0,8,.2).ball(X,H+36,Z,1.6,'#ff3a4a',1);
    k.box(X,3.4,Z,26,6.8,22,'#b8aab8').box(X,7,Z,28,.6,24,'#e2502c').box(X,2.6,Z+11.1,9,5,.3,'#ffe0b0',.9).box(X,5.9,Z+11.3,14,1.1,.2,'#ff3a4a',1);W.tower=add(k,false);W.tower.geometry.boundingSphere.radius=400;addBlock(X,Z,26,22);A.sign(X,10.5,Z+12,0,22,5.5,A.hR(0));A.glow(X,Z+20,'#ff4a5a',55,.6);A.glow(X,Z,'#ff4a5a',90,.35)}
  { // shrine: main hall, big torii, a tunnel of small ones, lanterns, the wall of names
    const k=new Kit(),y=70,Z=-1788;k.box(0,y+.5,Z,20,1,13,'#8a8494').box(0,y+1.1,Z,17,.3,11,'#7a4a34').box(0,y+3.1,Z-1,14,4,7.4,'#e8d8c0');for(const x of[-7.6,-3,3,7.6])for(const z of[-4.6,4.6])k.cyl(x,y+3,Z+z,.26,4,'#c8401e');for(let i=-3;i<4;i++)k.box(i*1.9,y+2.9,Z+2.75,1.6,3.2,.08,'#ffdc9a',.85),k.box(i*1.9,y+2.9,Z+2.82,.07,3.2,.05,'#4a2420'),k.box(i*1.9,y+2.9,Z+2.82,1.6,.07,.05,'#4a2420');
    const rf=new Kit();for(const s of[1,-1])for(let i=0;i<6;i++){const t0=i/6,t1=(i+1)/6,f=t=>[Z+s*8.6*t,y+9.6-4.7*Math.pow(t,.68)+Math.max(0,t-.7)*1.1];const a=f(t0),b=f(t1);rf.bar([0,a[1],a[0]],[0,b[1],b[0]],22,'#3f5a5c',0,.35)}k.box(0,y+9.8,Z,22.6,.6,.7,'#2a3c44');k.box(-11.1,y+10.4,Z,.4,1.4,.5,'#d8a840').box(11.1,y+10.4,Z,.4,1.4,.5,'#d8a840');const rr=new T.Mesh(rf.geo(),rm);scene.add(rr);k.poly([[-4.4,0],[0,3.4],[4.4,0]],15,0,y+5.2,Z,'#b8381c',0,Math.PI/2);k.cyl(0,y+4.6,Z+5.1,.28,9,'#e8dcc0',0,0,0,Math.PI/2,8);for(const x of[-3,-1,1,3])k.box(x,y+4,Z+5.15,.34,.7,.04,'#ffffff');
    toriiKit(k,0,70,-1714,2.0);for(let i=0;i<112;i++){const z=-1246-i*3.9;if(z>-1690)toriiKit(k,0,heightAt(0,z)-.1,z,i%14==0?1.2:.98,i%3?'#d2431f':'#c23a1a')}toriiKit(k,0,0,-1176,2.5);
    for(let i=0;i<14;i++)for(const s of[-1,1]){const z=-1204-i*35,x=s*5.6,h=heightAt(x,z);k.box(x,h+.6,z,.34,1.2,.34,'#8a8494').box(x,h+1.45,z,.62,.55,.62,'#ffcf7a',.95).box(x,h+1.85,z,.95,.2,.95,'#6a6478').cyl(x,h+2.05,z,.34,.3,'#6a6478',0,0,0,0,4,.05);A.glow(x,z,'#ffb050',11,.5)}for(const s of[-1,1])for(let i=0;i<5;i++){const x=s*13,z=-1730-i*11;k.box(x,y+.6,z,.34,1.2,.34,'#8a8494').box(x,y+1.45,z,.62,.55,.62,'#ffcf7a',.95).box(x,y+1.85,z,.95,.2,.95,'#6a6478');A.glow(x,z,'#ffb050',14,.6)}
    k.box(20,y+1.6,-1764,.3,3.2,9,'#6a4434').box(20,y+3.4,-1764,1.4,.2,10,'#3f5a5c');for(let r=0;r<4;r++)for(let i=0;i<13;i++)k.box(19.8,y+.7+r*.72,-1768+i*.66,.06,.56,.42,(r*7+i)%5?'#d8b888':'#b8946a');addBlock(0,Z,20,13);addBlock(20,-1764,.6,9);add(k,false)}
  { // Pier Nine: gantry cranes, a sleeping freighter, bollards
    const k=new Kit();for(const X of[720,905,1130,1390]){const c=X==905?'#e8743a':'#d89a3a',z=1476;for(const dx of[-9,9])for(const dz of[-10,10])k.box(X+dx,13,z+dz,1.1,26,1.1,c);for(const dx of[-9,9])k.box(X+dx,26,z,1.2,1.6,22,c),k.bar([X+dx,2,z-10],[X+dx,25,z+10],.5,c);k.box(X-3,30,z+16,1.2,1.8,72,c).box(X+3,30,z+16,1.2,1.8,72,c).bar([X,44,z-6],[X,31,z+50],.35,c).bar([X,44,z-6],[X,31,z-19],.35,c).box(X,37,z-6,1.4,14,1.4,c).box(X,27.4,z+20,4,3,4,'#e8e0d8').box(X,27.4,z+22.1,3.4,1.6,.1,'#ffe0a0',1).ball(X,45,z-6,.5,'#ff3a4a',1);for(const dx of[-9,9])for(const dz of[-10,10])addBlock(X+dx,z+dz,1.6,1.6)}
    const sx=1050,sz=1524;k.poly([[-92,9],[92,9],[104,14],[96,-5],[-88,-5],[-96,8]],24,sx,0,sz,'#39304e').poly([[-88,-2],[96,-2],[95.5,-5],[-87,-5]],24.4,sx,0,sz,'#a83a34').box(sx,9.6,sz,186,1,25,'#c8b8b8').box(sx-72,17,sz,20,15,20,'#efe6e4').box(sx-72,25.5,sz,24,2.4,22,'#e0d4d4').cyl(sx-78,30,sz,2.6,9,'#d8743a').cyl(sx-78,32.4,sz,2.7,2,'#2a2034');for(let r=0;r<3;r++)for(let i=0;i<9;i++)k.box(sx-72+(i-4)*2.1,13.6+r*4,sz-10.1,1.1,1.1,.1,'#ffe6a8',(i*5+r*3)%4?1:0);const cc=['#c8483a','#3a6aa8','#d89038','#4a8a68','#8a4a7a'];for(let i=0;i<9;i++)for(let r=0;r<3;r++)for(let h=0;h<(i*3+r)%3+1;h++)k.box(sx-40+i*13.4,11.4+h*2.7,sz-7+r*6.6,12.2,2.6,5.6,cc[(i*2+r+h*3)%5]);
    for(let x=360;x<1600;x+=22)k.cyl(x,.35,1497.5,.32,.7,'#2a2438',0,0,0,0,8);k.box(975,-3,1501,1250,6.4,2,'#6a6274');add(k,false);
    const p=new Kit(),a=PLACES.iwao;p.box(a.x+14,1.3,a.z+4,12.2,2.6,5,'#c8483a').box(a.x+14,3.9,a.z+4,12.2,2.6,5,'#3a6aa8').box(a.x-15,1.3,a.z+10,5,2.6,12.2,'#4a8a68').box(a.x+2,.35,a.z+15,3,.7,.9,'#8a6a4a').box(a.x+1.4,.8,a.z+15,.42,.18,.3,'#b83a3a').box(a.x+2.6,.8,a.z+15,.42,.18,.3,'#3a5ab8');addBlock(a.x+14,a.z+4,12.4,5);addBlock(a.x-15,a.z+10,5,12.4);addBlock(a.x+2,a.z+15,3,1);add(p)}
  { // Yanagi lot: sewer pipes from every after-school fight in every manga
    const k=new Kit(),a=PLACES.goro;const pipe=(x,y,z,l)=>{k.add(new T.CylinderGeometry(.95,.95,l,18,1,true),'#9a929a',0,x,y,z,0,0,Math.PI/2);k.add(new T.CylinderGeometry(.78,.78,l,18,1,true),'#4a4258',0,x,y,z,0,0,Math.PI/2);for(const s of[-1,1])k.add(new T.RingGeometry(.78,.95,18),'#b8b0b4',0,x+s*l/2,y,z,0,s*Math.PI/2,0)};pipe(a.x+3,.95,a.z+14,4.4);pipe(a.x+3,.95,a.z+16,4.4);pipe(a.x+3,2.6,a.z+15,4.4);addBlock(a.x+3,a.z+15,4.6,4);k.box(a.x-14,1.2,a.z+20,9,2.4,.2,'#a08268').box(a.x+18,1.2,a.z+20,14,2.4,.2,'#a08268');for(let i=0;i<9;i++)k.cyl(a.x-10+i%3*.5,.25,a.z+12+(i/3|0)*.5,.24,.5,'#6a4a3a');const m=new T.Mesh(k.geo(),pm);m.material=pm;m.castShadow=true;scene.add(m)}
  { // Club Noctiluca
    const k=new Kit(),a=PLACES.velvet,z=a.z-23;k.box(a.x,6,z,30,12,14,'#2c1c48').box(a.x,12.2,z,31,.6,15,'#ff4aa0',1).box(a.x,4.4,z+7.1,30.2,.18,.2,'#ff4aa0',1).box(a.x,2,z+7.1,5,4,.3,'#ffb0e0',.9).box(a.x,4.1,z+8.6,7,.25,3.4,'#4ae6ff',1);for(let i=-3;i<4;i++)if(i)k.cyl(a.x+i*4,2.2,z+7.6,.3,4.4,'#8a5ac8',.4);for(let i=0;i<26;i++){const t=i/26*6.283;k.ball(a.x+Math.sin(t)*17,.25,a.z+Math.cos(t)*17,.16,'#8affea',1,1,1)}k.cyl(a.x+9,.5,z+10,.24,1,'#c8a0e0').cyl(a.x+9,1.02,z+10,.36,.12,'#ff4aa0').cyl(a.x+10.4,.5,z+10,.24,1,'#c8a0e0').cyl(a.x+10.4,1.02,z+10,.36,.12,'#ff4aa0');addBlock(a.x,z,30,14);add(k);A.sign(a.x,8.6,z+7.4,0,20,5,A.hR(6));A.sign(a.x-11,17,z+6,0,9,9,A.bR(7));A.glow(a.x,a.z,'#ff4aa0',40,.75);A.glow(a.x,a.z-10,'#4ae6ff',24,.5)}
  { // Shinkai crossing: Natsuki's radio van and the street screen
    const k=new Kit(),a=PLACES.radio;const vx=a.x-6,vz=a.z-16;van(k,vx,vz);addBlock(vx,vz,5,2.3);add(k);const sc=new Kit();sc.box(-52,13,96.2,20,.8,1.2,'#3a3050').box(-52,25.4,96.2,20,.8,1.2,'#3a3050').box(-62,19,96.2,.8,13,1.2,'#3a3050').box(-42,19,96.2,.8,13,1.2,'#3a3050').cyl(-60,6.4,96.6,.5,13,'#4a4062').cyl(-44,6.4,96.6,.5,13,'#4a4062').box(-52,19,96.8,19.6,12,.5,'#2a2240');add(sc);addBlock(-60,96.6,1.2,1.2);addBlock(-44,96.6,1.2,1.2);
    const c=document.createElement('canvas');c.width=384;c.height=232;const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;const m=new T.Mesh(new T.PlaneGeometry(19,11.6),new T.MeshBasicMaterial({map:t,fog:false}));m.position.set(-52,19.2,96.1);m.rotation.y=Math.PI;scene.add(m);W.screen={c,x:c.getContext('2d'),t,last:-1};A.glow(-52,84,'#a8c8ff',34,.6)}
  { // the elevated line
    const k=new Kit(),X=-400;for(let z=-1120;z<=1290;z+=34){if(Math.abs((z/100)-Math.round(z/100))*100<14)continue;k.box(X,4.2,z,1.5,8.4,1.5,'#a49aa8').box(X,8.4,z,7.5,1,1.8,'#a49aa8');addBlock(X,z,1.7,1.7)}k.box(X,9.4,90,8.4,1.1,2440,'#b4a8b4').box(X-4.1,10.4,90,.3,1.2,2440,'#c4b8c0').box(X+4.1,10.4,90,.3,1.2,2440,'#c4b8c0');const m=add(k,false);m.frustumCulled=false;
    const t=new Kit();for(let i=0;i<5;i++){const z=i*17;t.box(0,1.9,z,2.9,2.9,16.4,'#e8e2e4').box(0,1.5,z,2.96,.7,16.42,'#e0782a').box(0,3.42,z,2.4,.2,16,'#8a8494').box(0,.3,z,2.5,.5,15,'#3a3248');for(let w=-3;w<4;w++)t.box(0,2.55,z+w*2.15,2.98,.85,1.5,'#ffeec0',1)}t.box(0,2.5,-8.25,2.2,1,.1,'#3a4a6a').box(-.9,1.2,-8.3,.4,.3,.1,'#fff8e0',1).box(.9,1.2,-8.3,.4,.3,.1,'#fff8e0',1);const tr=new T.Mesh(t.geo(),pm);tr.position.set(X,9.95,0);scene.add(tr);W.train=tr}
  { // night-bus stops
    const k=new Kit();for(const[n,x,z]of STOPS){const y=heightAt(x,z);k.cyl(x,y+1.3,z,.05,2.6,'#e8e4ea').cyl(x,y+2.55,z,.34,.06,'#f0a030',.7,Math.PI/2).cyl(x,y+2.55,z,.24,.08,'#ffffff',.8,Math.PI/2).box(x,y+1.7,z,.44,.7,.06,'#f4f0e8',.5).box(x+1.6,y+.45,z,1.6,.08,.4,'#3a6aa8').box(x+1,y+.2,z,.08,.42,.36,'#8a8898').box(x+2.2,y+.2,z,.08,.42,.36,'#8a8898');A.glow(x,z,'#ffd890',9,.5)}add(k)}
  { // beach: a lifeguard chair, boats, a bonfire ring; home: stairs and a red mailbox
    const k=new Kit(),b=PLACES.beach;for(const[x,z,r]of[[-30,-18,.3],[-22,-15,.1],[60,-20,-.2]]){const X=b.x+x,ZZ=b.z+z,h=heightAt(X,ZZ);k.poly([[-2.6,.9],[2.8,1.1],[2.1,.1],[-2,.05]],1.3,X,h,ZZ,'#4a7aa0',0,r+1.4)}for(let i=0;i<8;i++){const t=i/8*6.28;k.ball(b.x+Math.sin(t)*1.1,heightAt(b.x,b.z)+.1,b.z+Math.cos(t)*1.1,.28,'#6a6474')}k.bar([b.x-.6,-.4,b.z],[b.x+.5,.0,b.z+.2],.16,'#5a3a30').bar([b.x+.4,-.4,b.z-.5],[b.x-.3,.05,b.z+.3],.16,'#5a3a30').ball(b.x,-.15,b.z,.26,'#ff9a3a',1,1.6);const h=PLACES.home;k.cyl(h.x+3,.6,h.z+3,.22,1.2,'#d8303a').ball(h.x+3,1.2,h.z+3,.23,'#d8303a',0,.6);add(k);A.glow(b.x,b.z,'#ff8a3a',22,.8)}
}
const van=(k,x,z)=>{k.box(x,1.25,z,4.4,1.5,1.9,'#f0b030').box(x-.3,2.15,z,3.7,.6,1.8,'#f6ece0').box(x,.62,z,4.5,.3,1.95,'#3a3248').box(x+1.62,2.0,z,.7,.62,1.72,'#3a4a78').box(x-.5,2.05,z+.93,2.3,.5,.05,'#3a4a78').box(x-.5,2.05,z-.93,2.3,.5,.05,'#3a4a78').box(x+2.22,1.1,z+.6,.06,.26,.34,'#fff4d0',.9).box(x+2.22,1.1,z-.6,.06,.26,.34,'#fff4d0',.9).box(x-.4,1.3,z,2.6,.28,1.95,'#e0503a');for(const dx of[-1.35,1.35])for(const dz of[-.9,.9])k.cyl(x+dx,.36,z+dz,.36,.24,'#1c1628',0,Math.PI/2,0,0,14).cyl(x+dx,.36,z+dz*1.02,.18,.25,'#c8c4d0',0,Math.PI/2,0,0,10);k.cyl(x-1.2,4.6,z,.05,4.6,'#d8d4e0',0,0,0,0,6);for(let i=0;i<4;i++)k.box(x-1.2,4.4+i*.6,z,1.4-i*.25,.04,.04,'#d8d4e0');k.cyl(x+.5,2.75,z,.42,.2,'#e8e4ea',0,.7,0,0,14,.1)};
// ---- traffic
const CARS=[['#e8e4ea',0],['#c83038',0],['#2a3a6a',0],['#1f1c2a',0],['#f0c040',1],['#e8e4ea',2],['#4a8a7a',0]];
export function carGeo(kind,c){const k=new Kit(),d='#2a2438',g='#38467a';if(kind==2){k.box(0,.95,1.05,1.5,1.2,1.1,c).box(0,1.35,1.55,1.36,.55,.1,g).box(0,.75,-.7,1.5,.3,2.4,'#b8b4c0').box(0,1,-1.88,1.5,.4,.06,c).box(.73,1,-.7,.05,.4,2.4,c).box(-.73,1,-.7,.05,.4,2.4,c)}
  else{k.box(0,.66,0,1.7,.46,4.3,c).box(0,.42,0,1.74,.16,4.36,d);k.poly([[-1.35,0],[-.85,.5],[.55,.5],[1.05,0]],1.5,0,.88,-.15,g,0,-Math.PI/2).poly([[-.9,.0],[-.82,.08],[.5,.08],[.58,0]],1.44,0,1.36,-.15,c,0,-Math.PI/2).box(0,.92,1.3,1.6,.08,1.5,c).box(0,.93,-1.75,1.6,.1,.8,c);if(kind==1)k.box(0,1.52,-.1,.6,.16,.22,'#ffb040',1).box(0,.72,0,1.72,.14,4.32,'#d84030');}
  const F=kind==2?1.62:2.16,B=kind==2?-1.92:-2.16;for(const s of[-1,1])k.box(s*.58,.72,F,.36,.16,.05,'#fff6d8',1).box(s*.58,.72,B,.4,.16,.05,'#ff2a3a',1);for(const z of kind==2?[1.1,-1.2]:[1.32,-1.32])for(const s of[-1,1])k.cyl(s*.76,.32,z,.32,.22,'#1c1628',0,0,0,Math.PI/2,14).cyl(s*.79,.32,z,.17,.2,'#d0ccd8',0,0,0,Math.PI/2,10);return k.geo()}
function traffic(scene,pm,lm,q){const n=q.low?12:22,beam=new Kit();for(const s of[-.58,.58])beam.add(new T.ConeGeometry(1.5,9,12,1,true),'#fff0c8',.42,s,.66,6.5,-Math.PI/2+.05);const bg=beam.geo();
  for(let i=0;i<n;i++){const[c,k]=CARS[i%CARS.length];const m=new T.Mesh(W['cg'+i%CARS.length]??=carGeo(k,c),pm);m.castShadow=true;if(!q.low){m.add(new T.Mesh(bg,lm))}m.visible=false;scene.add(m);W.cars.push({m,on:false,v:0,ax:0,dir:1,line:0,s:0,want:9+i%5*1.2})}}
const carPos=c=>{const L=avenue(c.line)?c.dir*(c.lane?2.6:7.2):c.dir*2.8;return c.ax?[c.s,c.line*100-L]:[c.line*100+L,c.s]}; // keep left
export function updateWorld(dt,time,p,cam,o={}){
  for(const r of W.regs){const d=Math.max(Math.abs(p.x-r.x),Math.abs(p.z-r.z))-REG/2;r.near.visible=d<230}
  const t=W.train;t.position.z=((time*24)%4200)-2100;t.visible=Math.abs(t.position.z)<1300;t.position.z=clamp(t.position.z,-1500,1400);
  for(const c of W.cars){
    if(!c.on){if(o.noCars||world_quiet(p)||Math.random()>dt*2.5)continue;c.ax=Math.random()<.5?1:0;const u=c.ax?p.z:p.x,s=c.ax?p.x:p.z;let l=Math.round(u/100)+(Math.random()*5|0)-2;if(Math.random()<.55)l=Math.round(l/4)*4;c.line=l;c.dir=Math.random()<.5?1:-1;c.lane=Math.random()<.5;c.s=s-c.dir*(170+Math.random()*60);const[x,z]=carPos(c);if(Math.abs(x)>1900||z<-840||z>1290||x<-1440){continue}V.set(x-cam.position.x,0,z-cam.position.z);let bad=false;for(const e of W.cars)if(e.on&&Math.hypot(e.m.position.x-x,e.m.position.z-z)<16)bad=true;if(bad)continue;c.on=true;c.v=c.want;c.m.visible=true}
    let v=c.want*(avenue(c.line)?1.35:1);const[x,z]=carPos(c),fx=c.ax?c.dir:0,fz=c.ax?0:c.dir;const block=(X,Z,r)=>{const dx=X-x,dz=Z-z,f=dx*fx+dz*fz,l=Math.abs(dx*fz-dz*fx);if(f>0&&f<r+c.v*1.1&&l<1.9)v=Math.min(v,Math.max(0,(f-4.6)*.9))};
    block(p.x,p.z,8);for(const e of o.walkers||[])block(e.x,e.z,7);for(const e of W.cars)if(e!==c&&e.on)block(e.m.position.x,e.m.position.z,9);
    if(v<.6&&!c.honk&&o.honk&&Math.hypot(p.x-x,p.z-z)<9){c.honk=6;o.honk(x,z)}c.honk=Math.max(0,(c.honk||0)-dt);
    c.v=damp(c.v,v,v<c.v?5:1.2,dt);c.s+=c.dir*c.v*dt;const[nx,nz]=carPos(c);c.m.position.set(nx,Math.sin(time*9+c.s)*.008*Math.min(1,c.v),nz);c.m.rotation.y=c.ax?(c.dir>0?Math.PI/2:-Math.PI/2):(c.dir>0?0:Math.PI);
    if(Math.hypot(nx-p.x,nz-p.z)>250||Math.abs(nx)>1960||nz>1296||nz<-1100){c.on=false;c.m.visible=false}}
  const s=W.screen,fr=Math.floor(time*12);if(s&&fr!=s.last&&Math.hypot(p.x+52,p.z-90)<260){s.last=fr;drawScreen(s,time,o.signal||0)}
}
const world_quiet=p=>p.z<-1000;
export function drawScreen(s,time,sig){const x=s.x,w=s.c.width,h=s.c.height;const n=Math.floor(time/7)%3;if(sig<1){const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,['#2a2a8a','#8a2a6a','#1a5a7a'][n]);g.addColorStop(1,['#ff8a9a','#ffb04a','#8affd8'][n]);x.fillStyle=g;x.fillRect(0,0,w,h);x.textAlign='center';x.fillStyle='#fff';x.font='64px Dela Gothic One';x.fillText(['今夜も','陽炎市','深夜放送'][n],w/2+Math.sin(time*2)*8,120);x.font='26px Dela Gothic One';x.fillText(['KAZE COLA','KAGERO CITY 1987','CH 13  AM 3:00'][n],w/2,176);x.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<7;i++)x.fillRect((time*90+i*70)%(w+60)-60,200+i*3,50,2)}
  if(sig>0){for(let i=0;i<900;i++){const v=Math.random()*255|0;x.fillStyle=`rgba(${v},${v},${v+20},${sig})`;x.fillRect(Math.random()*w,Math.random()*h,22,3)}if(sig>=1){x.fillStyle='#ff3a5a';x.font='110px Dela Gothic One';x.textAlign='center';x.fillText('13',w/2+(Math.random()-.5)*8,150)}}x.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<h;y+=4)x.fillRect(0,y,w,1);s.t.needsUpdate=true}
