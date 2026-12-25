// Cel shading: one flat colour, one hard violet shadow, one hard rim of light. Outlines are an inverted hull.
import * as T from 'three';
export const U={ // shared uniforms, driven by time of day
  sun:{value:new T.Vector3(.4,.8,.5).normalize()}, sunC:{value:new T.Color('#fff')}, shC:{value:new T.Color('#7a6ab0')}, rimC:{value:new T.Color('#ff7ac8')}, rimDir:{value:new T.Vector3(-.8,.25,-.5)},
  fogC:{value:new T.Color('#223')}, fogC2:{value:new T.Color('#446')}, fogD:{value:.0022}, time:{value:0}, night:{value:0}, flash:{value:0}, line:{value:new T.Color('#1a0f26')}, px:{value:1}, wet:{value:0},
  pA:{value:new T.Vector4()}, pB:{value:new T.Vector4()}, cA:{value:new T.Color(0,0,0)}, cB:{value:new T.Color(0,0,0)}, gT:{value:null}, stage:{value:.6}
};
export const DYN={pA:U.pA,pB:U.pB,cA:U.cA,cB:U.cB};
export const FOG=`uniform vec3 fogC,fogC2;uniform float fogD;
uniform vec4 pA,pB;uniform vec3 cA,cB;
// two moving lights for powers: they wash over streets, walls and people alike
vec3 dyn(vec3 p,vec3 n){vec3 o=vec3(0.);if(pA.w>0.){vec3 d=pA.xyz-p;float l=length(d);float k=max(1.-l/pA.w,0.);o+=cA*k*k*(.45+.55*max(dot(n,d/max(l,.01)),0.));}if(pB.w>0.){vec3 d=pB.xyz-p;float l=length(d);float k=max(1.-l/pB.w,0.);o+=cB*k*k*(.45+.55*max(dot(n,d/max(l,.01)),0.));}return o;}
vec3 fogm(vec3 c,vec3 wp,vec3 cam){float d=distance(wp,cam);float f=1.-exp(-pow(d*fogD,1.35));vec3 fc=mix(fogC2,fogC,clamp((wp.y-cam.y)/max(d,1.)*4.+.35,0.,1.));return mix(c,fc,clamp(f,0.,1.));}`;
const V=`varying vec2 vUv;varying vec3 vN;varying vec3 vW;
#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
#include <shadowmap_pars_vertex>
void main(){vUv=uv;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
#include <project_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
vN=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz);vW=(modelMatrix*vec4(transformed,1.)).xyz;}`;
const F=`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec2 vUv;varying vec3 vN;varying vec3 vW;uniform sampler2D map,gT;uniform vec3 sun,sunC,shC,rimC,rimDir,tint,glow;uniform float flash,time,tv,ghost,night,stage;
${FOG}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec4 t=texture2D(map,vUv);if(t.a<.42)discard;
 if(ghost>0.&&h(floor(gl_FragCoord.xy/3.)+floor(time*12.))<ghost)discard;
 vec3 c=t.rgb*tint;vec3 n=normalize(vN);
 if(tv>.5&&t.g>.9&&t.r<.25&&t.b<.3){float l=floor(gl_FragCoord.y/2.);float s=h(vec2(floor(gl_FragCoord.x/3.),l)+floor(time*24.));float b=step(.92,fract(vW.y*3.-time*.7));vec3 q=mix(vec3(.10,.12,.2),vec3(.85,.95,1.),s*.8+b*.4);gl_FragColor=vec4(q*1.5,1.);return;}
 // the atlas alpha is a material code: eyes .69, skin .76, hair .84, gloss .92, cloth 1
 float eye=1.-smoothstep(.70,.74,t.a),hair=smoothstep(.79,.82,t.a)*(1.-smoothstep(.87,.89,t.a)),skin=(1.-eye)*(1.-smoothstep(.79,.81,t.a)),gls=smoothstep(.87,.90,t.a)*(1.-smoothstep(.95,.97,t.a));
 float sm=1.;
 #ifdef USE_SHADOWMAP
 sm=smoothstep(.22,.62,getShadowMask());
 #endif
 vec3 v=normalize(cameraPosition-vW);float ndl=dot(n,sun);
 // a key light that always models the figure, the way a film crew would bring its own lamp
 vec3 key=normalize(sun+v*.55+vec3(0.,.35,0.));float l=mix(ndl,dot(n,key),mix(stage,.86,skin));
 float edge=mix(.05,.10,skin);float lit=smoothstep(.02,.02+edge,l)*mix(sm,mix(1.,sm,.55),stage);lit=mix(lit,mix(.72,1.,sm),eye);
 float soft=smoothstep(-.35,.95,l);
 vec3 warm=mix(vec3(1.),vec3(1.03,.86,.86),skin);float lum=dot(c,vec3(.3,.59,.11));
 vec3 shc=mix(vec3(lum),c,1.22)*mix(shC*1.10,vec3(.74,.66,.84),.35)*warm;
 vec3 ltc=c*mix(sunC,vec3(1.),.45)*(.93+.15*soft);
 vec3 o=mix(shc*(.86+.24*soft),ltc,lit);
 // the edge of a shadow glows a little, as light does through skin and thin cloth
 float term=smoothstep(.0,.02+edge*.6,l)*(1.-smoothstep(.02+edge*.6,.16+edge,l))*sm;o+=c*vec3(.30,.07,.05)*term*(skin*.9+.18);
 // light spilled by the signs nearby
 vec3 L=texture2D(gT,(vW.xz+n.xz*2.2+2000.)/4000.,1.).rgb;float side=.35+.65*smoothstep(-.2,.5,dot(n,normalize(vec3(rimDir.x,.1,rimDir.z))));o+=c*L*night*side*.55+dyn(vW,n)*c;
 // hair: a broken band of light that slides as the head turns
 vec3 hv=normalize(v+key);float an=dot(n,hv);o+=hair*lit*smoothstep(.90,.985,an)*(c*1.1+.05)*.55;
 float hl=smoothstep(.955,.970,dot(n,hv))*lit;o+=hl*(gls*.42+skin*.05)*sunC;
 float fr=1.-max(dot(n,v),0.);float rd=dot(n,normalize(rimDir));float r=smoothstep(.62,.70,fr+.16*rd)*smoothstep(-.05,.35,rd)*(1.-eye);
 vec3 rc=mix(rimC,L*2.2+rimC*.35,clamp(night*dot(L,vec3(.8)),0.,.8));o=mix(o,o*.45+rc*.80,r*mix(.80,.55,skin));
 float r2=smoothstep(.70,.80,fr)*smoothstep(.1,.5,-rd)*(1.-eye);o+=r2*shC*c*.9;
 o=fogm(o,vW,cameraPosition);
 o=mix(o,vec3(1.),flash);o+=glow;
 gl_FragColor=vec4(o,1.);}`;
export function toon(map,o={}){
  return new T.ShaderMaterial({vertexShader:V,fragmentShader:F,lights:true,side:o.side??T.FrontSide,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),map:{value:map},sun:U.sun,sunC:U.sunC,shC:U.shC,rimC:U.rimC,rimDir:U.rimDir,fogC:U.fogC,fogC2:U.fogC2,fogD:U.fogD,time:U.time,night:U.night,gT:U.gT,stage:U.stage,...DYN,flash:{value:0},tint:{value:new T.Color(o.tint||'#fff')},tv:{value:o.tv?1:0},glow:{value:new T.Color(0,0,0)},ghost:{value:0}}});
}
export function outline(map,w=.0042){
  return new T.ShaderMaterial({side:T.BackSide,uniforms:{map:{value:map},w:{value:w},line:{value:U.line.value},fogC:U.fogC,fogC2:U.fogC2,fogD:U.fogD,glow:{value:0},gc:{value:new T.Color('#fff')},ghost:{value:0},time:U.time},
  vertexShader:`attribute float ol;uniform float w;varying vec2 vUv;varying vec3 vW;
#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
void main(){vUv=uv;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
vec4 p=modelViewMatrix*vec4(transformed,1.);vec3 n=normalize(normalMatrix*objectNormal);float d=clamp(-p.z*.30,.55,5.);
p.xyz+=n*w*d*ol;vW=(modelMatrix*vec4(transformed,1.)).xyz;gl_Position=projectionMatrix*p;if(ol<.05)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`uniform sampler2D map;uniform vec3 line,gc;uniform float glow,ghost,time;varying vec2 vUv;varying vec3 vW;${FOG}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec4 t=texture2D(map,vUv);if(t.a<.42)discard;if(ghost>0.&&h(floor(gl_FragCoord.xy/3.)+floor(time*12.))<ghost)discard;
vec3 c=mix(line,t.rgb*.26+line*.30,.62);c=mix(c,gc*1.6,glow);gl_FragColor=vec4(fogm(c,vW,cameraPosition),1.);}`});
}
