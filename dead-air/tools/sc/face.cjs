// close-ups of the cast: K=names T=time; NAME=output
module.exports=async({page,run,shot,ev})=>{const K=(process.env.K||'ren,goro,velvet,hakuun').split(',');
await ev(async([K,t])=>{G.save={...G.save,ch:1,wins:1,taught:1,t,x:-14,z:86,yaw:2.2};G.place();document.getElementById('title').classList.add('go');G.menu.closeAll();G.P.fx.vhs=0;G.state='roam';G.ui.mode('roam');G.ui.hide(true);document.getElementById('touch').style.display='none';G.crowd.clear();G.crowd.off=1;G.crowd.fill=0;G.crowd.max=0;
 const B=G.player.pos;window.cast=[];for(let i=0;i<K.length;i++){let a;if(K[i]=='ren')a=G.player;else{a=new G.Actor(await G.loadChar(K[i]),{});G.scene.add(a.root)}a.pos.set(B.x+(i-(K.length-1)/2)*.95,0,B.z);a.lastPos.copy(a.pos);a.setYaw(.25);cast.push(a)}
 G.state='wait';G.player.speed=0;},[K,+(process.env.T||22)]);
 await run(1);
 const v=async(n,y,d,f)=>{await ev(([y,d,f])=>{for(const a of cast){a.speed=0;for(let i=0;i<30;i++)a.update(1/30,true)}const p=G.player.pos,mx=(cast[0].pos.x+cast.at(-1).pos.x)/2;G.cam.position.set(mx+.2,y,p.z+d);G.cam.fov=f;G.cam.updateProjectionMatrix();G.cam.lookAt(mx,y-.02,p.z)},[y,d,f]);await shot(n)};
 await v((process.env.NAME||'cast')+'_full',1.05,4.6,34);await v((process.env.NAME||'cast')+'_face',1.5,2.6,24);
 console.log(await ev(()=>JSON.stringify({c:cast.map(a=>[a.name,a.f.meshes.map(m=>m.geometry.index.count/3|0)]),tex:cast[0].f.d.map.image.width,info:G.R?.info?.render})))}
