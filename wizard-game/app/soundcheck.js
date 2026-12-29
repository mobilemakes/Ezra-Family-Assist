// Only for the simulator run in iphone.yml, never in the app people get: plays music, effects and the storyteller and writes how loud each one really is.
(() => {
  const box = document.createElement('pre'); box.style.cssText = 'position:fixed;left:8px;top:60px;z-index:999;margin:0;padding:8px;background:#000c;color:#fff;font:13px/1.5 monospace;white-space:pre-wrap;max-width:92vw'; document.body.append(box);
  const say = t => { box.textContent += t + '\n'; }, wait = t => new Promise(r => setTimeout(r, t));
  const loud = async (c, n) => { const a = c.createAnalyser(), d = new Float32Array(2048); a.fftSize = 2048; n.connect(a); let m = 0; for (let i = 0; i < 25; i++) { a.getFloatTimeDomainData(d); for (const x of d) m = Math.max(m, Math.abs(x)); await wait(60); } n.disconnect(a); return m.toFixed(4); };
  (async () => {
    while (document.getElementById('load') || typeof song !== 'function') await wait(300);
    try { audio(); await wait(600); say(`mixer ${snd.ctx.state}, app ${shop.on}`); song('menu'); await wait(6000); say(`music: ${await loud(snd.ctx, snd.mus)}`); } catch (e) { say('music failed: ' + e); }
    try { const got = () => SFX.filter(k => snd.buf[k]).length, n0 = got(), t0 = performance.now(); while (got() < SFX.length && performance.now() - t0 < 45000) await wait(250); const n = got(), miss = SFX.filter(k => !snd.buf[k]); sfx('boom', 1); rumble(2, .8); say(`effects: ${n0} ready at first, ${n} of ${SFX.length} after ${((performance.now() - t0) / 1000).toFixed(1)} s more, ${await loud(snd.ctx, snd.out)}${miss.length ? ', missing ' + miss.slice(0, 6).join(' ') : ''}`); } catch (e) { say('effects failed: ' + e); }
    try { const b = await loadStory('intro'), s = snd.ctx.createBufferSource(), g = snd.ctx.createGain(); s.buffer = b; s.connect(g); g.connect(snd.ctx.destination); s.start(); say(`voice: ${b.duration.toFixed(0)} s, ${await loud(snd.ctx, g)}`); s.stop(); } catch (e) { say('voice failed: ' + e); }
  })();
})();
