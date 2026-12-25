// The "photographed cel" look: bloom, red halation, 12 fps grain, gate weave, speed lines and impact frames.
import * as T from 'three';
export const P={fx:{speed:0,cx:.5,cy:.5,impact:0,flash:0,desat:0,bars:0,shake:0,vhs:0,fade:0,line:'#ffffff',static:0,grain:1,look:1}};
export function makePost(r,q){
  const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter};let A,B=[],W,H;const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2)),sc=new T.Scene();sc.add(quad);quad.frustumCulled=false;
  const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mk=(fs,u)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 v;'+fs,uniforms:u,depthTest:false,depthWrite:false});
  const bright=mk('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2)c+=min(texture2D(t,v+px*vec2(i,j)).rgb,vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.82,1.35,l),1.);}',{t:{value:null},px:{value:new T.Vector2()}});
  const blur=mk('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new T.Vector2()}});
  const U={t:{value:null},b1:{value:null},b2:{value:null},time:{value:0},res:{value:new T.Vector2()},speed:{value:0},c:{value:new T.Vector2(.5,.5)},impact:{value:0},flash:{value:0},desat:{value:0},bars:{value:0},vhs:{value:0},fade:{value:0},stat:{value:0},grain:{value:1},look:{value:1},line:{value:new T.Color('#fff')}};
  const comp=mk(`uniform sampler2D t,b1,b2;uniform vec2 res,c;uniform float time,speed,impact,flash,desat,bars,vhs,fade,stat,grain,look;uniform vec3 line;
float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p+19.19);return fract(p.x*p.y);}
void main(){float fr=floor(time*12.);vec2 u=v;float as=res.x/res.y;
 u+=vec2(h(vec2(fr,1.))-.5,h(vec2(fr,2.))-.5)*.0011*look;
 if(vhs>0.){float ln=floor(v.y*240.);u.x+=(h(vec2(ln,fr))-.5)*.012*vhs+sin(v.y*9.+time*3.)*.004*vhs;if(h(vec2(floor(v.y*18.),fr))>.965)u.x+=.05*vhs;}
 vec2 q=u-.5;float ca=(.0011*look+vhs*.004)*dot(q,q)*4.;vec3 o=vec3(texture2D(t,u+q*ca).r,texture2D(t,u).g,texture2D(t,u-q*ca).b);
 vec3 g1=texture2D(b1,u).rgb,g2=texture2D(b2,u).rgb;o+=g1*.42+g2*vec3(.62,.34,.42)*.85;
 o=o/(1.+max(max(o.r,max(o.g,o.b))-1.,0.));o=pow(max(o,0.),vec3(.97));
 float l=dot(o,vec3(.3,.59,.11));
 vec3 gr=mix(o,o*vec3(1.04,.985,.95)+vec3(.018,.006,.03)*(1.-l),look);o=mix(gr,vec3(l),desat);
 if(speed>0.){vec2 d=(v-c)*vec2(as,1.);float a=atan(d.y,d.x),r=length(d);float n=h(vec2(floor(a*42.),fr))*.65+h(vec2(floor(a*97.),fr))*.35;float s=smoothstep(.60,.80,n)*smoothstep(.25,.75,r+n*.18);o=mix(o,line,s*speed*.8);}
 if(impact>0.){float e=l+ (h(floor(v*res/3.)+fr)-.5)*.12;vec3 bw=vec3(step(impact>1.5?.30:.46,e));if(impact>1.5)bw=1.-bw;vec3 k=mix(vec3(.07,.02,.10),vec3(1.,.97,.90),bw);o=k;}
 float n=h(gl_FragCoord.xy*.73+fr*17.31)-.5;o+=n*.055*grain*(1.-l*.45);
 float sp=h(vec2(fr,7.));vec2 dp=vec2(h(vec2(fr,3.)),h(vec2(fr,4.)));if(sp>.86&&length((v-dp)*vec2(as,1.))<.0016)o+=.35*grain;
 o*=1.-dot(q,q)*.62*look;
 if(vhs>0.){o*=.93+.07*sin(v.y*res.y*1.6);}
 if(stat>0.){float s=h(floor(v*vec2(320.*as,240.))+fr*3.1);o=mix(o,vec3(s*.9,s*.95,s),stat*step(h(vec2(floor(v.y*60.),fr)),stat*1.2));}
 o=mix(o,vec3(1.),flash);o*=1.-fade;if(abs(v.y-.5)>.5-bars*.105)o=vec3(.012,.008,.02);
 gl_FragColor=vec4(o,1.);}`,U);
  const f=(m,t)=>{quad.material=m;r.setRenderTarget(t);r.render(sc,cam)};
  P.size=(w,h)=>{W=Math.max(2,w|0);H=Math.max(2,h|0);A?.dispose();B.forEach(b=>b.dispose());A=new T.WebGLRenderTarget(W,H,{...o,samples:q.msaa});B=[4,4,10,10].map(k=>new T.WebGLRenderTarget(Math.max(2,W/k|0),Math.max(2,H/k|0),{...o,depthBuffer:false}));U.res.value.set(W,H)};
  P.render=(scene,camera,time)=>{
    r.setRenderTarget(A);r.render(scene,camera);bright.uniforms.t.value=A.texture;bright.uniforms.px.value.set(1.5/W,1.5/H);f(bright,B[0]);
    const go=(s,d,x,y)=>{blur.uniforms.t.value=s.texture;blur.uniforms.d.value.set(x/d.width,y/d.height);f(blur,d)};go(B[0],B[1],1,0);go(B[1],B[0],0,1);go(B[0],B[3],1,0);go(B[3],B[2],0,1);go(B[2],B[3],1.8,0);go(B[3],B[2],0,1.8);
    const x=P.fx;U.t.value=A.texture;U.b1.value=B[0].texture;U.b2.value=B[2].texture;U.time.value=time;U.speed.value=x.speed;U.c.value.set(x.cx,x.cy);U.impact.value=x.impact;U.flash.value=x.flash;U.desat.value=x.desat;U.bars.value=x.bars;U.vhs.value=x.vhs;U.fade.value=x.fade;U.stat.value=x.static;U.grain.value=x.grain;U.look.value=x.look;U.line.value.set(x.line);f(comp,null)};
  return P;
}
