// Cel shading: one flat colour, one hard violet shadow, one hard rim of light. Outlines are an inverted hull.
import * as T from 'three';
export const U={ // shared uniforms, driven by time of day
  sun:{value:new T.Vector3(.4,.8,.5).normalize()}, sunC:{value:new T.Color('#fff')}, shC:{value:new T.Color('#7a6ab0')}, rimC:{value:new T.Color('#ff7ac8')}, rimDir:{value:new T.Vector3(-.8,.25,-.5)},
  fogC:{value:new T.Color('#223')}, fogC2:{value:new T.Color('#446')}, fogD:{value:.0022}, time:{value:0}, night:{value:0}, flash:{value:0}, line:{value:new T.Color('#1a0f26')}, px:{value:1}, wet:{value:0}
};
export const FOG=`uniform vec3 fogC,fogC2;uniform float fogD;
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
varying vec2 vUv;varying vec3 vN;varying vec3 vW;uniform sampler2D map;uniform vec3 sun,sunC,shC,rimC,rimDir,tint,glow;uniform float flash,gloss,time,tv,ghost;
${FOG}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec4 t=texture2D(map,vUv);if(t.a<.45)discard;
 if(ghost>0.&&h(floor(gl_FragCoord.xy/3.)+floor(time*12.))<ghost)discard;
 vec3 c=t.rgb*tint;vec3 n=normalize(vN);
 if(tv>.5&&t.g>.9&&t.r<.25&&t.b<.3){float l=floor(gl_FragCoord.y/2.);float s=h(vec2(floor(gl_FragCoord.x/3.),l)+floor(time*24.));float b=step(.92,fract(vW.y*3.-time*.7));vec3 q=mix(vec3(.10,.12,.2),vec3(.85,.95,1.),s*.8+b*.4);gl_FragColor=vec4(q*1.5,1.);return;}
 float sm=1.;
 #ifdef USE_SHADOWMAP
 sm=getShadowMask();
 #endif
 float l=dot(n,sun);float lit=smoothstep(.02,.055,l)*smoothstep(.35,.5,sm);
 vec3 v=normalize(cameraPosition-vW);
 vec3 o=c*mix(mix(shC,sunC,.24),sunC*1.04,lit);
 float hl=smoothstep(.965,.972,dot(n,normalize(sun+v)))*lit*gloss;o+=hl*.35*sunC;
 float fr=1.-max(dot(n,v),0.);float r=smoothstep(.60,.64,fr+.18*dot(n,normalize(rimDir)))*smoothstep(-.1,.25,dot(n,normalize(rimDir)));
 o=mix(o,o*.35+rimC*.85,r*.85);
 o=fogm(o,vW,cameraPosition);
 o=mix(o,vec3(1.),flash);o+=glow;
 gl_FragColor=vec4(o,1.);}`;
export function toon(map,o={}){
  return new T.ShaderMaterial({vertexShader:V,fragmentShader:F,lights:true,side:o.side??T.FrontSide,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),map:{value:map},sun:U.sun,sunC:U.sunC,shC:U.shC,rimC:U.rimC,rimDir:U.rimDir,fogC:U.fogC,fogC2:U.fogC2,fogD:U.fogD,time:U.time,flash:{value:0},tint:{value:new T.Color(o.tint||'#fff')},gloss:{value:o.gloss??0},tv:{value:o.tv?1:0},glow:{value:new T.Color(0,0,0)},ghost:{value:0}}});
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
void main(){vec4 t=texture2D(map,vUv);if(t.a<.45)discard;if(ghost>0.&&h(floor(gl_FragCoord.xy/3.)+floor(time*12.))<ghost)discard;
vec3 c=mix(line,t.rgb*.22+line*.35,.55);c=mix(c,gc*1.6,glow);gl_FragColor=vec4(fogm(c,vW,cameraPosition),1.);}`});
}
