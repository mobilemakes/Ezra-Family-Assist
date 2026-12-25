module.exports=async({page,run,shot,ev})=>{await run(1);await shot('a1');await ev(()=>{[...document.querySelectorAll('#tm .it')].find(b=>b.textContent=='New game').click()});await run(3);await shot('a2');
for(let i=0;i<6;i++){await run(1.2);await shot('a'+(3+i));await ev(()=>{G.I.hit.ok=true});await run(.1)}
console.log(await ev(()=>G.state))}
