// Opens the game in a browser without a graphics card.
const {chromium}=require('playwright'),fs=require('fs');
exports.open=async(o={})=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:o.v||{width:844,height:390},deviceScaleFactor:1,hasTouch:true});const p=await c.newPage();p.errs=[];
p.on('pageerror',e=>p.errs.push(e.stack.slice(0,400)));p.on('console',m=>{if(['error','warning'].includes(m.type()))p.errs.push(m.text().slice(0,900))});
if(!o.story)await p.addInitScript(()=>{try{(localStorage.setItem('spellwake.story','1'),localStorage.setItem('spellwake.flown','1'))}catch{}});await p.route('**/three.min.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(__dirname+'/node_modules/three/build/three.min.js')}));
await p.route('**/fonts.g*',r=>r.abort());
const http=require('http'),R=require('path').join(__dirname,'..'),T={html:'text/html',js:'text/javascript',json:'application/json',jpg:'image/jpeg',webp:'image/webp',bin:'application/octet-stream'};const sv=http.createServer((q,r)=>{const f=R+decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html');fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'text/plain'});r.end(d)})});await new Promise(k=>sv.listen(0,k));sv.unref();
await p.goto('http://127.0.0.1:'+sv.address().port+'/');await p.waitForFunction(()=>!document.getElementById('load'),null,{timeout:45000}).catch(async()=>console.log('LOAD FAIL',p.errs,await p.evaluate(()=>document.getElementById('loadmsg')?.textContent)));await p.waitForTimeout(300);return{b,p}};
