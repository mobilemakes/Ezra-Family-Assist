export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}, damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);
export const wrapA=a=>{a=(a+Math.PI)%(2*Math.PI);if(a<0)a+=2*Math.PI;return a-Math.PI};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const hash=(x,y,s=0)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export const pick=(a,r)=>a[Math.min(a.length-1,Math.floor(r*a.length))];

// Binary data travels as base64 in JSON, because some static hosts only serve known file types.
export const loadData=async u=>{const s=atob((await(await fetch(u)).json()).data),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b.buffer};
