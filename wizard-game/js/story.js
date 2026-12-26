// The story: an old storyteller's voice over a flight across the land when Roam first starts, and a few words when every town is saved. It can always be skipped.
const story = { on: 0, t: 0, i: -1, shot: null, buf: {}, ask: 0 };
// Each shot: [starts at (s), place, [angle, distance, height] from, the same to, height looked at]. Each line: [starts at (s), caption].
const STORY = {
  intro: { end: 76.6, count: [55.2, 68.6], foes: 5, shots: [
    [0, 'ember', [.5, 62, 15], [.12, 30, 6], 5], [11, 'high', [2.4, 95, 30], [1.7, 62, 17], 4], [21.6, 'castle', [.2, 215, 62], [-.25, 150, 38], 16], [27.4, 'abbey', [1.2, 78, 26], [.8, 56, 15], 6], [29.8, 'fort', [2.8, 92, 30], [2.4, 66, 18], 5],
    [37.8, 'camp', [.9, 24, 7], [.45, 12.5, 3.4], 1.2], [44.6, 'gate', [-.9, 120, 34], [-.5, 76, 20], 9], [51.4, 'fen', [.3, 78, 24], [.7, 48, 11], 4], [55, 'spire', [.9, 130, 40], [.2, 92, 26], 14], [68.8, 'ember', [-.7, 90, 34], [-.2, 44, 9], 6]],
    lines: [[0, 'Ah, there you are, Christian.'], [3.2, 'Come closer, dear.'], [5.4, 'I have waited a long, long time for you.'], [11.5, 'This was once a gentle land.'], [15.7, 'Every window glowed, and every door stood open.'], [22.1, 'Then the dark creatures came.'], [25.4, 'They took the castle.'], [27.7, 'They took the abbey.'], [30, 'They took the old fort.'], [33.2, 'Nine towns, all fallen into shadow.'], [38.6, 'But you have a wand, my dear.'], [42, 'And that changes everything.'], [45, 'Fly to each town.'], [47.6, 'Defeat every enemy you find there,'], [51.6, 'and civility will be restored.'], [55.5, 'Look to the top of your screen.'], [58.9, 'That is how many towns you have saved.'], [62.9, 'Save all nine, and the whole land is free.'], [69.4, 'Now, up on your broom, young wizard.'], [73.6, 'And do wrap up warm.']] },
  end: { end: 15.6, count: [0, 9], sparks: 1, shots: [[0, 'castle', [.3, 190, 50], [-.1, 150, 40], 18], [5.6, 'ember', [.6, 62, 18], [.15, 34, 8], 9]],
    lines: [[0, 'You did it, Christian!'], [2.5, 'All nine towns are saved,'], [5.8, 'and the lamps are lit once more.'], [9.7, 'I always knew you would.'], [12.6, 'Merry Christmas, my dear.']] },
};
function loadStory(k) { // the voice, fetched ahead of time; the captions tell the story without it
  return story.buf[k] ||= fetch(`assets/voice/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => snd.ctx.decodeAudioData(b)).catch(() => { delete story.buf[k]; return null; });
}
const savedLine = () => `${roam.free.size} of ${toFree().length} towns saved`;
async function startStory(k = 'intro') {
  const id = Math.random(); clearField(); clearFolk(); wheel(false); target = null; $('banner').className = $('say').className = '';
  Object.assign(story, { on: k, id, t: -1e9, i: -1, line: -1, end: 0, look: 0, back: { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw, pitch, hp: player.hp } }); game.mode = 'intro'; roam.fly = 0; broom.visible = false; $('broom').classList.remove('on'); held = null; player.vx = player.vz = player.vy = player.up = 0;
  $('story').hidden = false; $('curtain').className = 'on'; $('cap').textContent = ''; $('hud').classList.add('story'); $('hud').classList.remove('count'); show(null); stowShot();
  const b = await Promise.race([snd.ctx ? loadStory(k) : null, new Promise(r => setTimeout(r, 6000))]); if (story.id !== id || !story.on) return;
  story.t = -.5; if (b && snd.ctx) { const s = story.src = snd.ctx.createBufferSource(); s.buffer = b; if (!snd.vox) { snd.vox = snd.ctx.createGain(); snd.vox.connect(snd.ctx.destination); } snd.vox.gain.value = snd.on ? 1 : 0; s.connect(snd.vox); story.t0 = snd.ctx.currentTime + .5; s.start(story.t0); snd.duck = .34; volumes(); }
}
function stowShot() { for (const e of foes) { scene.remove(e.m.root); e.m.mat.dispose(); } foes.length = 0; }
function nextShot(S) {
  const s = story.shot = S.shots[++story.i], p = story.p = placeOf(s[1]); $('where').textContent = p.n; stowShot(); placeShot(0); stream(1); if (S.foes === story.i) for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 2.5 + i * .8, e = spawnFoe(i % 3 === 2 ? 'hexer' : 'gloom', p.x + Math.sin(a) * r, p.z + Math.cos(a) * r); e.K = { ...e.K, sp: 0, dmg: 0 }; e.cd = 1e9; }
}
function placeShot(k) { const s = story.shot, p = story.p, A = s[2], B = s[3], a = lerp(A[0], B[0], k), r = lerp(A[1], B[1], k), P = player.pos; P.set(p.x + Math.sin(a) * r, 0, p.z + Math.cos(a) * r); P.y = Math.max(p.y + lerp(A[2], B[2], k), landH(P.x, P.z) + 3); const dx = p.x - P.x, dz = p.z - P.z; yaw = Math.atan2(-dx, -dz); pitch = clamp(Math.atan2(p.y + s[4] - P.y, Math.hypot(dx, dz)), -1.1, .8); }
function stepStory(raw) {
  const S = STORY[story.on]; player.fx.divine = { t: 1 }; story.t = story.t > -10 && story.src && snd.ctx.state === 'running' ? snd.ctx.currentTime - story.t0 : story.t + raw; const t = story.t; if (t < -10) return;
  const L = S.shots, next = L[story.i + 1], from = L[story.i]?.[0] ?? 0, to = next ? next[0] : S.end;
  if (story.i < 0 || next && t >= next[0]) { nextShot(S); $('curtain').className = ''; }
  else { placeShot(clamp((t - from) / (to - from), 0, 1)); if (t > to - .45) $('curtain').className = 'on'; }
  if ((story.look -= raw) < 0) { story.look = .2; stream(); } stepBlocks(raw); stepLights(raw); lights.pts.material.uniforms.uPx.value = innerHeight * renderer.getPixelRatio() * projK(); stepFolk(raw, raw);
  let n = -1; while (S.lines[n + 1]?.[0] <= t) n++; if (n !== story.line) { story.line = n; $('cap').textContent = S.lines[n]?.[1] || ''; $('cap').classList.remove('in'); void $('cap').offsetWidth; $('cap').classList.add('in'); }
  $('hud').classList.toggle('count', t >= S.count[0] && t < S.count[1]);
  if (S.sparks && (story.boom = (story.boom || 0) - raw) < 0) { story.boom = rand(.22, .6); const f = fwd(), c = player.pos.clone().addScaledVector(f, rand(38, 60)).setY(player.pos.y + rand(3, 14)).add(v3(rand(-22, 22), 0, rand(-22, 22))), col = pick(['#ff4a4a', '#5dff8a', '#ffd35a', '#fff4dc', '#7fd0ff']); for (let i = 0; i < 110; i++) { const a = rand(TAU), u = rand(-1, 1), q = Math.sqrt(1 - u * u), v = rand(9, 12); P(c, v3(Math.cos(a) * q * v, u * v, Math.sin(a) * q * v), { type: 0, b: 3.4, col, size: rand(.8, 1.3), end: .15, life: rand(1.3, 2.2), drag: .9, grav: 1.5 }); } sfx('boom', .25, null, .3); }
  if (t > S.end) endStory();
}
function endStory() {
  if (!story.on) return; const k = story.on, b = story.back; story.on = 0; if (story.src) { const s = story.src; story.src = null; snd.vox.gain.setTargetAtTime(0, snd.ctx.currentTime, .08); setTimeout(() => { try { s.stop(); } catch { /* already over */ } }, 400); } snd.duck = 1; volumes();
  store.set('story', 1); clearField(); clearFolk(); delete player.fx.divine; $('cap').textContent = ''; $('hud').classList.remove('story', 'count'); goTo(b.x, b.z); player.pos.y = Math.max(player.pos.y, b.y); yaw = b.yaw; pitch = b.pitch; player.hp = b.hp; roam.last = roam.here = null; game.mode = 'play'; tipT = 0; $('curtain').className = ''; setTimeout(() => { if (!story.on) $('story').hidden = true; }, 700);
  if (k === 'end') { banner('Every town is saved', 'The land is yours to roam. Thank you, Christian.'); later(() => { if (game.mode === 'play' && game.roam) offerBoon(); }, 3200); }
}
$('skipstory').addEventListener('click', endStory);
addEventListener('keydown', e => { if (story.on && ['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); endStory(); } }, true);
