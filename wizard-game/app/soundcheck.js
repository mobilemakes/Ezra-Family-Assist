// Only for the simulator run in iphone.yml, never in the app people get: starts the music both ways and writes how loud each one really is.
(() => {
  const box = document.createElement('pre'); box.style.cssText = 'position:fixed;left:8px;top:60px;z-index:999;margin:0;padding:8px;background:#000c;color:#fff;font:13px/1.5 monospace;white-space:pre-wrap;max-width:92vw'; document.body.append(box);
  const say = t => { box.textContent += t + '\n'; }, wait = t => new Promise(r => setTimeout(r, t));
  const loud = async (c, n) => { const a = c.createAnalyser(), d = new Float32Array(2048); a.fftSize = 2048; n.connect(a); let m = 0; for (let i = 0; i < 25; i++) { a.getFloatTimeDomainData(d); for (const x of d) m = Math.max(m, Math.abs(x)); await wait(60); } n.disconnect(a); return m.toFixed(4); };
  (async () => {
    while (document.getElementById('load') || typeof song !== 'function') await wait(300);
    try { audio(); await wait(600); say(`mixer ${snd.ctx.state}, app ${shop.on}`); song('menu'); await wait(6000); say(`new way: ${await loud(snd.ctx, snd.mus)}`); } catch (e) { say('new way failed: ' + e); }
    try { await wait(500); const n = SFX.filter(k => snd.buf[k]).length; sfx('boom', 1); rumble(2, .8); say(`effects: ${n} of ${SFX.length} ready, ${await loud(snd.ctx, snd.out)}`); } catch (e) { say('effects failed: ' + e); }
    try {
      const e = new Audio(), g = snd.ctx.createGain(); snd.ctx.createMediaElementSource(e).connect(g); g.connect(snd.ctx.destination);
      const b = await (await fetch('assets/music/magistar.mp3')).blob(); e.src = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }));
      await Promise.race([e.play().then(() => say('old way: started'), x => say('old way refused: ' + x)), wait(4000)]); await wait(2000); say(`old way: ${await loud(snd.ctx, g)}, at ${e.currentTime.toFixed(1)} s, error ${e.error?.code || 'none'}`); e.pause();
    } catch (e) { say('old way failed: ' + e); }
  })();
})();
