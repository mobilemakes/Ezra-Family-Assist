// Chapters two and three. The Long Night: five hearth fires to keep, then the Winter Queen in her palace of ice.
// The Sky Islands: golden rings to fly through, storms to calm, and a dragon at the top. What you have done is kept with the rest of Roam.
const saga = { v: { mode: '', held: [], palace: 0, gate: 0, queen: 0, calm: 0, stars: [], pass: [0, 0, 0], set: 0, isles: [], up: 0, dragon: 0 }, ask: 0, offered: 0, wait: 6, card: '', fires: {}, front: null, gap: 2, snow: 170, hour: null, sun: 0, ring: 0, trail: null, fight: null, mist: 0, g: null };
const CLOUD = 150, FRONTS = [['ember'], ['fen', 'high'], ['mill', 'salt']], HEARTHS = FRONTS.flat();
const ISLES = [ // x, z, height of the top, how wide, who holds it
  { id: 'isle0', n: 'Lantern Rock', x: -150, z: 70, y: 196, r: 30, deep: 34, foes: ['gale', 'gale', 'gloom', 'gloom', 'gale', 'hexer', 'gloom'] },
  { id: 'isle1', n: 'The Hanging Garden', x: 70, z: 215, y: 216, r: 34, deep: 40, foes: ['gale', 'gale', 'wraith', 'gloom', 'wraith', 'gale', 'hexer', 'gale'] },
  { id: 'isle2', n: 'Windy Perch', x: 225, z: -30, y: 236, r: 28, deep: 32, foes: ['gale', 'gale', 'gale', 'gale', 'gale', 'hexer', 'gale', 'gale'] },
  { id: 'isle3', n: 'The Star Tower', x: 40, z: -225, y: 254, r: 34, deep: 42, foes: ['gale', 'hexer', 'wraith', 'gale', 'brute', 'gale', 'hexer', 'wraith', 'gale'] },
  { id: 'peak', n: 'The Dragon’s Crown', x: 0, z: 0, y: 282, r: 44, deep: 62, foes: ['drake'] },
], PEAK = ISLES[4];
const CHAPTERS = [
  { k: 'one', c: '#c4212d', n: 'The Nine Towns', say: 'Dark creatures hold nine towns. Set them free.', at: () => { const n = roam.loaded ? roam.free.size : store.get('roam', null)?.free.length || 0; return n > 8 ? 'Finished' : n ? `${n} of 9 towns saved` : ''; } },
  { k: 'night', c: '#2f7fd0', n: 'The Long Night', say: 'The Winter Queen is awake. Keep five hearth fires burning, then storm her palace of ice.', at: v => v.queen ? 'Finished' : v.palace ? 'The Ice Palace is waiting' : v.held.length ? `${v.held.length} of 5 fires saved` : '' },
  { k: 'sky', c: '#7a4fd0', n: 'The Sky Islands', say: 'Old islands have woken above the clouds. Fly through the storms, and meet what sleeps at the top.', at: v => v.dragon ? 'Finished' : v.isles.length ? `${v.isles.length} of 4 islands saved` : '' },
  { k: 'stars', c: '#d99a1c', star: 1, n: 'Wishing Stars', say: 'Puzzles, chases and races to find between the chapters.', at: v => `${v.stars.length} of 12 stars found` },
];
Object.assign(STORY, {
  night: { end: 52.8, frost: 1, hour: [[-9, NIGHT], [5.6, REDN]], shots: [
    [0, 'ember', [.4, 60, 13], [.2, 40, 6], 17], [6.4, 'castle', [.4, 190, 40], [.15, 150, 26], 46], [14.8, 'abbey', [1.1, 70, 20], [.8, 46, 3], 6, ['wraith', 'hexer', 'wraith', 'hexer', 'wraith']], [21.6, 'spire', [.9, 130, 40], [.4, 104, 30], 30],
    [30.1, 'fort', [2.8, 86, 24], [2.4, 54, 2.8], 3.5, ['brute', 'gloom', 'gloom', 'hexer', 'gloom', 'gloom', 'brute']], [35.3, 'ember', [-2.6, 26, 9], [-2.4, 14, 3.4], 2], [43.3, 'high', [.5, 120, 46], [.2, 74, 26], 16]],
    lines: [[0, 'Oh dear.'], [1.6, 'Christian, wake up.'], [4.2, 'Look at the sky.'], [6.6, 'The northern lights have turned red.'], [11.3, 'The Hollow King was only a servant.'], [14.9, 'The one he served is awake.'], [19.1, 'The Winter Queen.'], [21.9, 'She wants one long night, with no morning, ever again.'], [30.4, 'Her frost army is marching on our towns.'], [35.5, 'In every town there burns a hearth fire.'], [40, 'Do not let it go out.'], [43.5, 'Fly to the red light, my dear.'], [47.7, 'And remember, ice is afraid of fire.']] },
  palace: { end: 19.6, hour: [[-9, REDN]], shots: [[0, 'salt', [.5, 74, 22], [.2, 46, 12], 8], [6.4, 'palace', [.5, 190, 60], [.25, 120, 34], 20], [15.4, 'palace', [.1, 84, 12], [0, 52, 3.4], 13]],
    lines: [[0, 'Five fires, still burning!'], [3.8, 'Well done, my dear.'], [6.5, 'But look, to the north west.'], [11.3, 'Her palace has risen out of the ice.'], [15.5, 'Go, and end this long night.']] },
  dawn: { end: 20, sparks: 5.4, hour: [[-9, REDN], [1.4, DAWN]], shots: [[0, 'palace', [-2.1, 120, 40], [-2.2, 150, 52], 26], [9.2, 'high', [-2.4, 100, 32], [-2.2, 62, 16], 10], [15.9, 'ember', [-2.4, 70, 20], [-2.2, 40, 9], 8]],
    lines: [[0, 'Oh, Christian.'], [2, 'Do you see it?'], [3.7, 'The sun!'], [5.4, 'The longest night is over.'], [9.3, 'The Winter Queen is gone,'], [12.6, 'and every hearth is warm.'], [16.2, 'I am so very proud of you.']] },
  sky: { end: 50.8, shots: [[0, 'ember', [.5, 74, 16], [.3, 60, 9], 40], [9, 'isle0', [.6, 120, 16], [.3, 84, 8], 0], [20.3, 'isle1', [2.2, 130, 34], [1.7, 104, 20], -4], [26.4, 'isle2', [3.6, 120, 26], [3.2, 78, 14], 0], [36, 'isle3', [5.2, 110, 26], [4.8, 74, 12], 2], [42, 'peak', [.2, 170, 40], [-.1, 116, 24], 6]],
    lines: [[0, 'Christian!'], [1.4, 'Look up, my dear. Up, above the clouds.'], [9, 'When the Queen fell, the old sky islands woke.'], [16, 'They have been sleeping for a hundred years.'], [20.4, 'But wild storms hold them, and no one can land.'], [26.5, 'Fly through the golden rings,'], [31.8, 'and each storm will calm.'], [36, 'Then save the islands, one by one.'], [42.2, 'And do be careful.'], [45, 'Something very large is sleeping at the top.']] },
  dragon: { end: 18.4, shots: [[0, 'isle3', [2.4, 100, 26], [2, 76, 16], 2], [8.2, 'peak', [.5, 92, 26], [.15, 34, 7], 4, ['drake'], 0]],
    lines: [[0, 'Every storm is calm, my dear.'], [3.9, 'Well flown!'], [8.3, 'And now... oh my.'], [11.8, 'The dragon is awake.'], [16, 'Be brave, young wizard.']] },
  skyend: { end: 26.4, sparks: 9, shots: [[0, 'peak', [.4, 120, 30], [.1, 88, 16], 12], [9, 'ember', [.6, 62, 18], [.15, 36, 8], 9], [18.3, 'peak', [2.4, 90, 12], [2.1, 150, 34], 14]],
    lines: [[0, 'You did it, Christian.'], [3, 'The dragon is free, and the sky is calm.'], [9.1, 'The land. The night. And the sky.'], [14.9, 'You have saved them all.'], [18.4, 'There has never been a wizard quite like you.'], [23.6, 'Goodnight, my dear.']] },
});

// ---- shared pieces
function sunbeam(col, h = 170, r = 1.5) { // a shaft of light you can see from the far side of the map
  const u = { c: { value: new Col(col) }, a: { value: 1 }, t: markU.uTime }, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18, 1, true).translate(0, h / 2, 0), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vec4 v=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-v.xyz;gl_Position=projectionMatrix*v;}',
    fragmentShader: 'varying vec2 vU;varying vec3 vN,vV;uniform vec3 c;uniform float a,t;void main(){float f=abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(c*a*pow(f,3.2)*.5*pow(1.-vU.y,1.7)*smoothstep(0.,.01,vU.y)*(.85+.15*sin(t*2.+vU.y*30.)),1.);}' }));
  m.renderOrder = 11; m.layers.set(1); m.frustumCulled = false; m.u = u; return m;
}
const chime = (...n) => n.forEach((f, i) => later(() => tone(f, f, .6, 'triangle', .15, .8), i * 110));
const bell = () => { for (let i = 0; i < 4; i++) later(() => { tone(392, 388, 1.6, 'triangle', .22, .8); tone(987, 980, 1.1, 'sine', .08, .6); }, i * 850); };
KINDS.gale = { n: 'Storm Hawk', hp: 34, sp: 8.5, dmg: 7, reach: 15, wind: .6, cd: 2.8, h: 1.3, r: .8, pts: 20, fly: 1, air: 1, size: 1.7, ranged: { sp: 17, col: 'storm' } };
KINDS.drake = { n: 'The Storm Dragon', hp: 1500, sp: 17, dmg: 15, reach: 0, wind: .6, cd: 2, h: 3, mid: .3, r: 2.4, pts: 800, fly: 1, air: 1, size: 3.2, boss: 1 };
KINDS.queen = { ...KINDS.rival, n: 'The Winter Queen', pts: 600, h: 2.05 };
MODELS.gale = MODELS.hawk; SPIRIT_LIGHT.gale = ['#5a6cff', '#e0e4ff']; MODELS.drake = () => ({ ...MODELS.dragon(), hover: 3.3 }); ACTORS.queen = 'lass'; STRIDE.walk.queen = 1.3; ACTOR_OPT.lass ||= { rim: .6 };

// ---- the frost army
const FROSTY = { gloom: 'Frost Goblin', hexer: 'Ice Mage', bat: 'Sleet Pixie', wraith: 'Snow Wraith', brute: 'Frost Giant' };
function frost(e) { e.frost = 1; e.K = { ...e.K, n: FROSTY[e.kind] || e.K.n, ...(e.K.ranged ? { ranged: { ...e.K.ranged, col: 'ice' } } : {}) }; e.m.mat.color?.set('#8fc0ff'); e.m.mat.u.uDisC.value.set('#8fe0ff'); return e; }

// ---- the hearth fires
const logGeo = new THREE.CylinderGeometry(.16, .19, 2.2, 8);
function hearthOf(id) {
  if (saga.fires[id]) return saga.fires[id]; const p = placeOf(id), x = p.x - 5.6, z = p.z - 4.6, y = landH(x, z), g = new THREE.Group(), F = saga.fires[id] = { id, p, x, z, y, hearth: 1, hp: 100, lit: 1, on: 0, left: [], fl: [], re: 0, t: 0, time: 1e9, g };
  g.position.set(x, y, z); const ring = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; ring.push([geo.rock, '#8d877c', { p: [Math.sin(a) * 1.75, .16, Math.cos(a) * 1.75], r: [a, a * 3, 0], s: [.42, .34, .38], m: 'stone' }]); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ring.push([logGeo, '#4a3020', { p: [Math.sin(a) * .5, .85, Math.cos(a) * .5], r: [-Math.cos(a) * .5, 0, Math.sin(a) * .5], m: 'bark' }]); } ring.push([geo.ball, '#ff6a1a', { p: [0, .22, 0], s: [1.2, .22, 1.2], g: 2.6 }]);
  const m = new THREE.Mesh(mergeParts(ring), propMat); m.castShadow = m.receiveShadow = true; g.add(m); g.add(F.beam = sunbeam('#ff3a1a')); scene.add(g); return F;
}
function stepFires(raw) { // seen in the Long Night and in its stories
  const on = !LAND.sky && (saga.v.mode === 'night' || ['night', 'palace', 'dawn'].includes(story.on)); if (!on && !saga.lit) return; saga.lit = on;
  for (const id of HEARTHS) {
    const F = hearthOf(id), d = Math.hypot(F.x - player.pos.x, F.z - player.pos.z), near = on && d < 130; F.g.visible = on; if (!on) { for (const s of F.fl) s.life = 0; F.fl.length = 0; continue; }
    F.beam.visible = !story.on && F.on > 0 && d > 26; F.beam.u.a.value = .9 + .5 * Math.sin(time.value * 4); const k = F.lit ? .45 + .55 * F.hp / 100 : 0;
    if (near && k && !(F.fl.length && sprites.includes(F.fl[0]))) F.fl = [[0, 0, 2.6], [.55, .3, 1.9], [-.5, .35, 1.9], [.1, -.55, 1.8]].map(([a, b, s]) => { const q = hearth(F, v3(F.x + a, F.y + .25, F.z + b), s, 1) || sprites.at(-1); if (q) q.s0 = s; return q; }).filter(Boolean);
    if (!near || !k) { for (const s of F.fl) s.life = 0; F.fl.length = 0; } for (const s of F.fl) s.size = s.s0 * k;
    if (near && k) { if (Math.random() < raw * 14 * k) P(v3(F.x + rand(-.6, .6), F.y + 1, F.z + rand(-.6, .6)), v3(rand(-.4, .4), rand(2, 4), rand(-.4, .4)), { type: 0, col: '#ffa040', b: 3, size: .09, life: rand(1, 2.2), grav: -.6, turb: 1.4 }); if (d < 60 && (F.glow = (F.glow || 0) - raw) < 0) { F.glow = .28; flash(v3(F.x, F.y + 1.4, F.z), '#ff8a3a', 55 * k, .6); } }
    else if (near && Math.random() < raw * 5) smoke(v3(F.x, F.y + .8, F.z), 1, '#8a8a90', 1.1, .5);
  }
}
const ARMY = [['gloom', 'gloom', 'gloom', 'bat', 'gloom', 'bat', 'hexer', 'gloom', 'brute'], ['gloom', 'gloom', 'bat', 'gloom', 'hexer', 'gloom', 'bat', 'wraith', 'gloom', 'hexer', 'brute'], ['gloom', 'bat', 'gloom', 'hexer', 'gloom', 'wraith', 'bat', 'gloom', 'brute', 'hexer', 'wraith', 'gloom', 'brute']];
function burnLow(F, dmg) { if (F.lit) { F.hp -= dmg * .035; if (F.hp <= 0) fireOut(F); else if (Math.random() < .3) smoke(v3(F.x, F.y + 1.4, F.z), 1, '#dfe9ee', 1, .8); } }
function fireOut(F) { F.hp = 0; F.lit = 0; F.re = 0; vapourPuff(F); hiss(2400, 300, 1.2, .5); tone(220, 90, .9, 'triangle', .2, .7); banner('The fire has gone out', 'Cast a fire spell on it, or stand beside it'); bannerT = 4; }
function vapourPuff(F) { smoke(v3(F.x, F.y + 1, F.z), 14, '#dfe9ee', 2, 2); }
function relight1(F) { F.lit = 1; F.hp = 55; puff('fire', v3(F.x, F.y + 1, F.z), 40, 6); flash(v3(F.x, F.y + 1, F.z), '#ff8a3a', 90, .7); banner('The fire is lit again', 'Now keep it burning'); chime(523, 659, 784); }
function stoke(p, r) { for (const id in saga.fires) { const F = saga.fires[id]; if (!F.on || Math.hypot(F.x - p.x, F.z - p.z) > r + 3.2 || F.fed > time.value) continue; F.fed = time.value + 1; if (!F.lit) { relight1(F); continue; } if (F.hp < 98) { F.hp = Math.min(100, F.hp + 9); float('+9', v3(F.x, F.y + 2.6, F.z), '#ffc23a', 24); puff('fire', v3(F.x, F.y + 1, F.z), 14, 3); } } }
function siegeAt(F) {
  raid.p = F.p; raid.siege = F; raid.t = 0; raid.hurt = 0; raid.a = Math.atan2(player.pos.x - F.p.x, player.pos.z - F.p.z) + rand(-1, 1); raid.left = F.left; raid.n = F.left.length; game.wave = 3 + saga.v.held.length; banner('Protect the hearth fire', `${F.p.n} is under attack`); bannerT = 3.4;
}
function leftFire(F) { F.left = [...raiders().map(e => e.kind), ...raid.left]; for (const e of raiders()) e.dead = 5; raid.p = raid.siege = null; raid.left = []; F.hp = Math.max(F.hp, 30); F.lit = 1; }
function keptFire(F) { raid.p = raid.siege = null; raid.left = []; raid.calm = 40; F.on = 0; F.hp = 100; saga.v.held.push(F.id); game.score += 500; heal(60); player.mana = player.maxMana; roam.at = [player.pos.x, player.pos.z]; saveRoam(); const n = 5 - saga.v.held.length; banner(`${F.p.n} is warm and safe`, n ? `${n} more ${n > 1 ? 'fires' : 'fire'} to save` : 'All five fires are burning'); chime(523, 659, 784, 1047); for (const f of folk) if (f.p === F.p) f.hail = rand(.5, 4); }
function stepNight(dt, raw) {
  const v = saga.v, P = player.pos;
  if (v.held.length < 5) {
    if (!saga.front) { if ((saga.gap -= dt) > 0) return; const i = FRONTS.findIndex(l => l.some(id => !v.held.includes(id))), l = saga.front = FRONTS[i].filter(id => !v.held.includes(id)); for (const id of l) { const F = hearthOf(id); Object.assign(F, { on: 1, hp: 100, lit: 1, left: [...ARMY[i]], warn: 0 }); } bell(); const [a, b] = l.map(id => placeOf(id).n); banner(b ? 'Two fires need you' : `${a} is under attack`, b ? `${a} and ${b}. Save one, then race to the other` : 'Fly to the red light'); bannerT = 4.5; return; }
    for (const id of saga.front) { const F = saga.fires[id]; if (!F.on) continue; const d = Math.hypot(F.p.x - P.x, F.p.z - P.z);
      if (raid.siege !== F) { if (F.hp > 18) F.hp -= dt * .4; if (d < F.p.r + 100 && !raid.p && !roam.act) siegeAt(F); }
      else if (!F.lit) { if (Math.hypot(F.x - P.x, F.z - P.z) < 3.4 && player.up < 2) { if (Math.random() < dt * 20) puff('fire', v3(F.x, F.y + .6, F.z), 2, 1.5); if ((F.re += dt) > 1.6) relight1(F); } }
      if (F.lit && F.warn < 2 && F.hp < [50, 25][F.warn] && !(bannerT > 0)) { F.warn++; say(F.warn > 1 ? 'Hurry!' : 'The fire is getting low', 1, `${F.p.n}’s fire is burning down`); sayT = 2.4; tone(440, 330, .5, 'triangle', .14); }
    }
    if (saga.front.every(id => !saga.fires[id].on)) { saga.front = null; saga.gap = 6; if (v.held.length > 4) { saga.gap = 4; if (snd.ctx) loadStory('palace'); } }
  } else if (!v.palace && !raid.p && !roam.act && (saga.gap -= dt) < 0) { v.palace = 1; saveRoam(); startStory('palace'); }
}

// ---- the Winter Queen
function queenly(e) {
  const lv = 4 + (roam.free.size >> 1); rank(e, lv, 'The Winter Queen', '#b4d6ff', ['ice', 'ice', 'storm', 'shadow']); e.hp = e.max *= 1.2; e.size = 1.5; e.frost = 1; e.brain = queenMind; e.stage = 0; e.spec = 7; saga.v.gate = 1; e.m.mat.u.uDisC.value.set('#8fe0ff'); setTarget(e); banner('The Winter Queen', 'Ice is afraid of fire'); bannerT = 3.6; tone(196, 98, 2, 'sawtooth', .14, .9); chime(988, 784, 622);
  const b = ASSET.actor[ACTORS.queen], hb = b.bones.findIndex(q => q[0] === 'head'), h = b.heads[hb], top = b.eyes?.[0] ? b.eyes[0][1] + .085 : h[1] + .2, z = b.eyes?.[0] ? b.eyes[0][2] - .085 : h[2]; e.m.crownAt = [hb, top - h[1], z - h[2]]; crown(e.m);
}
function crown(m) { const [hb, y, z] = m.crownAt, p = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, H = i ? .16 + .09 * ((i * 5) % 3) / 2 + .1 * Math.max(0, Math.cos(a)) : .36; p.push([geo.spike, '#cfeaff', { p: [Math.sin(a) * .098, 0, Math.cos(a) * .115], r: [Math.cos(a) * .22, 0, -Math.sin(a) * .22], s: [.05, H, .05], g: .5, m: 'plain', flat: 1 }]); } p.push([geo.torus, '#e4f4ff', { r: [Math.PI / 2, 0, 0], s: [.102, .118, .1], g: .3, m: 'plain' }]); const c = new THREE.Mesh(mergeParts(p), solidMat); c.position.set(0, y, z); m.bones[hb].add(c);
  const f = []; for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 2.7, L = .5 - .16 * Math.abs(a) + (i % 2 ? 0 : .1); f.push([geo.spike, i % 2 ? '#a9dcff' : '#e8f7ff', { p: [Math.sin(a) * .13, y - .3 + Math.cos(a) * .06, z - .13], r: [-.35, 0, -a], s: [.05, L, .025], g: .55, m: 'plain', flat: 1 }]); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f.push([geo.spike, '#d4efff', { p: [s * (.13 + i * .045), y - .42 - i * .012, z - .02], r: [0, 0, -s * (.5 + i * .3)], s: [.045, .2 - i * .02, .045], g: .5, m: 'plain', flat: 1 }]); const k = new THREE.Mesh(mergeParts(f), solidMat); m.bones[hb].add(k); m.mat.color?.set('#c4e2ff');
}
function queenMind(e, dt, q) {
  const k = e.hp / e.max; if (Math.random() < dt * 26) { const a = rand(TAU), r = rand(.6, 1.7); P(v3(e.x + Math.sin(a) * r, baseH(e) + rand(.1, 3), e.z + Math.cos(a) * r), v3(Math.cos(a) * 2, rand(-.2, .7), -Math.sin(a) * 2), { type: 3, col: pick(['#bfe6ff', '#ffffff', '#8fc8ff']), b: 2.2, size: rand(.15, .4), life: 1.2 }); } if ((e.glow = (e.glow || 0) - dt) < 0) { e.glow = .25; flash(mid(e).add(v3(Math.sin(e.face) * 1.4, .7, Math.cos(e.face) * 1.4)), '#a8dcff', 16, .5); }
  if (e.shell) {
    e.guard = 9; e.face += angDiff(Math.atan2(player.pos.x - e.x, player.pos.z - e.z), e.face) * Math.min(1, dt * 4); e.wind = 0;
    if (Math.random() < dt * 8) puff('ice', mid(e), 2, 1.4);
    if (!foes.some(f => f.court && !f.dead)) { e.shell = 0; e.guard = 0; e.st.stun = 3.6; ELEM.ice(mid(e), 60, 9, { size: .5 }); flash(mid(e), '#9fe0ff', 90, .6); boom(.5); shake(.4); banner('Her shield is broken', 'Strike now!'); chime(659, 880, 1175); setTarget(e); } return 0;
  }
  if (e.stage < 2 && k < (e.stage ? .34 : .68)) {
    e.stage++; e.shell = 1; delete e.st.freeze; const l = e.stage > 1 ? ['gloom', 'wraith', 'hexer', 'gloom', 'brute'] : ['gloom', 'hexer', 'gloom', 'bat']; l.forEach((n, i) => { const a = i / l.length * TAU + rand(.5), f = frost(spawnFoe(n, e.x + Math.sin(a) * 6, e.z + Math.cos(a) * 6)); f.home = e.home; f.court = 1; });
    const m = fxMesh('dome', fxGeo.dome, '#6fd0ff', '#ffffff'); let f; f = fx(m, 1e3, () => { if (f && (e.dead || !e.shell)) f.dead = 1; m.position.copy(mid(e)); m.scale.setScalar(2.1 + .06 * Math.sin(time.value * 5)); U(m, .2, 1.3); }); banner('Her ice shield is up', 'Defeat her guards to break it'); bannerT = 3.6; setTarget(null); tone(300, 900, .8, 'triangle', .16, .8); return 0;
  }
  if ((e.spec -= dt) < 0 && !(e.wind > 0)) { // a star of ice races out across the snow
    e.spec = rand(8, 11) - e.stage * 1.5; const n = 5 + e.stage, a0 = e.face; e.lunge = .3; tone(1200, 400, .7, 'triangle', .12, .8); for (let i = 0; i < n; i++) for (let j = 1; j < 7; j++) { const a = a0 + i / n * TAU; later(() => { if (!e.dead) omen(e.x + Math.sin(a) * j * 3, e.z + Math.cos(a) * j * 3, 1.5, 'ice', e.K.dmg * 1.2, .8, e); }, j * 130); }
  }
  return duelist(e, dt, q);
}
function queenDown(p) { roam.act = null; saga.v.queen = 1; saga.v.mode = ''; saga.v.gate = 0; game.score += 2500; heal(200); player.mana = player.maxMana; roam.at = [player.pos.x, player.pos.z]; saveRoam(); banner('The Winter Queen is gone', ''); if (snd.ctx) loadStory('dawn'); shake(.4); ELEM.ice(v3(player.pos.x, player.pos.y, player.pos.z), 30, 9, { size: .3 }); void p; later(() => { if (game.roam && game.mode === 'play') startStory('dawn'); }, 2400); }

// ---- the islands: how they are shaped, for the eye and for the feet
const edgeOf = (I, x, z) => I.r * (.8 + .4 * tn(x * 1.7 + I.r * 3.1 + 9, z * 1.7 + I.y * .37 + 9)); // x, z: a direction
function topAt(I, x, z, d, e) { return I.y + (tn(x / 9 + 50, z / 9 + 50) - .5) * 2.2 * smooth(3, 12, d) - smooth(.7, 1, d / e) * 1.7; }
function skyFloor(x, z, lip = 0) { for (const I of ISLES) { const dx = x - I.x, dz = z - I.z, d = Math.hypot(dx, dz); if (d > I.r * 1.25 + lip) continue; const e = edgeOf(I, dx / (d || 1), dz / (d || 1)); if (d < e + lip) return topAt(I, x, z, Math.min(d, e), e); } return null; }
const treadY = (x, z, feet) => { if (!LAND.sky) return groundH(x, z); const y = skyFloor(x, z, 0); return y !== null && feet > y - 3 ? y : landH(x, z); };
const skyOpen = () => saga.v.mode === 'sky' || saga.v.dragon || saga.v.mode === 'stars' && saga.v.set > 1, skyCap = P => skyOpen() ? 350 : Math.min(landH(P.x, P.z) + 95, CLOUD - 14);
const stormOn = (I, i = ISLES.indexOf(I)) => saga.v.mode === 'stars' ? false : i < 4 ? i >= saga.v.calm : !saga.v.up;
function skyKeep(e, r) { // round the rock, never through it, and no way into a storm
  const me = e.isVector3; for (const I of ISLES) { const dx = e.x - I.x, dz = e.z - I.z, d = Math.hypot(dx, dz) || .01; if (d > I.r + 40) continue; const R = edgeOf(I, dx / d, dz / d);
    if (!me) { if (!e.K?.fly && d < I.r + 9 && d > R - 2) { e.x = I.x + dx / d * (R - 2); e.z = I.z + dz / d * (R - 2); } }
    else { const feet = e.y - 1.7, dep = I.y - feet; if (stormOn(I) && Math.abs(dep) < 58 && d < I.r + 15) { e.x = I.x + dx / d * (I.r + 15); e.z = I.z + dz / d * (I.r + 15); if (!(saga.gust > time.value)) { saga.gust = time.value + 1.6; shake(.35); hiss(300, 1200, .7, .5); say('The storm is too strong', 1, saga.v.calm < 4 ? 'Fly through the golden rings' : 'Save every island first'); sayT = 2; } } else if (dep > 2.6 && dep < I.deep) { const q = R * Math.pow(1 - Math.pow(dep / I.deep, 1.5), .8) + r + .6; if (d < q) { e.x = I.x + dx / d * q; e.z = I.z + dz / d * q; } } }
    for (const s of I.solid || []) { const ax = e.x - s.x, az = e.z - s.z, L = Math.hypot(ax, az) || .01, y = me ? e.y - 1.7 : I.y; if (L < s.r + r && y < I.y + s.h && y > I.y - 3) { e.x = s.x + ax / L * (s.r + r); e.z = s.z + az / L * (s.r + r); } }
  }
}
function isleMesh(I) {
  const P0 = [], idx = [], A = 64, rows = [], add = f => { const s = P0.length / 3; for (let i = 0; i <= A; i++) { const a = i % A / A * TAU; P0.push(...f(Math.sin(a), Math.cos(a), edgeOf(I, Math.sin(a), Math.cos(a)), a)); } rows.push(s); };
  for (let j = 0; j <= 16; j++) add((x, z, e) => { const d = e * j / 16; return [x * d, topAt(I, I.x + x * d, I.z + z * d, d, e) - I.y, z * d]; }); const top = rows.length;
  for (let j = 1; j <= 15; j++) add((x, z, e) => { const f = j / 15, w = tn(x * 3.2 + 20 + f * 2.2, z * 3.2 + 20 + I.r) * .5 + tn(x * 9 + 40, z * 9 + 40 + f * 5) * .2, d = e * Math.pow(1 - Math.pow(f, 1.5), .8) * (.72 + w * .85 * smooth(0, .15, f) + .3 * (1 - smooth(0, .15, f))); return [x * d, -1.7 - I.deep * f * (.78 + .44 * tn(x * 2.6 + 70, z * 2.6 + I.y)), z * d]; });
  const face = (a, b) => { for (let r = a; r < b; r++) for (let i = 0; i < A; i++) { const p = rows[r] + i, q = rows[r + 1] + i; idx.push(p, q, p + 1, p + 1, q, q + 1); } }; const mk = (a, b) => { idx.length = 0; face(a, b); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P0.length / 3 * 2), 2)); g.setIndex([...idx]); g.computeVertexNormals(); return g; };
  return [[mk(0, top - 1), '#8f8a72', { m: 'cliff' }], [mk(top - 1, rows.length - 1), '#a0907e', { m: 'cliff' }]];
}
const cube = new THREE.BoxGeometry(1, 1, 1), drumG = new THREE.CylinderGeometry(.5, .56, 1, 14);
function dress(I, i) { // what stands on each island. Things under 6 m from the middle are left out, so there is room to land
  const p = [], rnd = seeded(i + 61), S = I.solid = [], H = (x, z) => skyFloor(I.x + x, I.z + z, 3) - I.y, col = ['#c8c0ac', '#b8b09c', '#d0c8b4'], at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
  const pillar3 = (x, z, h, r = .55) => { const y = H(x, z); for (let k = 0; k * 1.3 < h; k++) p.push([drumG, col[k % 3], { p: [x + rnd(-.03, .03), y + .65 + k * 1.3, z], r: [0, rnd(TAU), 0], s: [r * 2, 1.3, r * 2], m: 'stone' }]); p.push([cube, col[0], { p: [x, y + .1, z], s: [r * 3, .5, r * 3], m: 'stone' }], [cube, col[1], { p: [x, y + Math.ceil(h / 1.3) * 1.3 + .15, z], s: [r * 2.8, .35, r * 2.8], m: 'stone' }]); S.push({ x: I.x + x, z: I.z + z, r: r + .3, h: h + 1 }); return y + Math.ceil(h / 1.3) * 1.3 + .3; };
  if (i === 0) for (let k = 0; k < 7; k++) { const [x, z] = at(k / 7 * TAU, 13 + (k % 2) * 3), t = pillar3(x, z, 3.4, .3); p.push([geo.ball, '#ffb347', { p: [x, t + .5, z], s: .34, g: 7, m: 'plain' }], [cube, '#2c3138', { p: [x, t + .95, z], s: [.8, .12, .8] }]); for (const [u, w] of [[-.34, -.34], [.34, -.34], [-.34, .34], [.34, .34]]) p.push([cube, '#2c3138', { p: [x + u, t + .45, z + w], s: [.07, 1, .07] }]); }
  if (i === 1) { for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, [x, z] = at(a, 15), h = 3.4 + rnd(1.6), y = H(x, z); p.push([geo.rock, '#9a958a', { p: [x, y + h * .45, z], r: [0, a, 0], s: [.9, h * .62, .5], m: 'stone' }]); S.push({ x: I.x + x, z: I.z + z, r: 1, h }); } for (let k = 0; k < 150; k++) { const [x, z] = at(rnd(TAU), Math.sqrt(rnd()) * 24), c = ['#ff6a9a', '#ffd35a', '#8fd0ff', '#ffffff', '#c78aff'][k % 5], y = H(x, z); p.push([geo.ball, c, { p: [x, y + .34, z], s: [.13, .1, .13], g: .5, m: 'plain' }], [cube, '#3f6a3a', { p: [x, y + .16, z], s: [.025, .34, .025], m: 'plain' }]); } }
  if (i === 2) { for (const s of [-1, 1]) { const t = pillar3(s * 3.4 + 9, -9, 7.8, .7); if (s > 0) p.push([cube, col[0], { p: [9, t + .4, -9], s: [9.6, 1, 1.7], m: 'stone' }], [cube, col[2], { p: [9, t + 1.1, -9], s: [8, .5, 1.5], m: 'stone' }]); } for (let k = 0; k < 5; k++) { const [x, z] = at(k * 1.26 + 2, 17), y = H(x, z); p.push([geo.cyl, '#6b5238', { p: [x, y + 3, z], s: [.12, 6, .12], m: 'wood' }]); for (let j = 0; j < 3; j++) p.push([cube, ['#c4212d', '#f3c95e', '#1f7a3c'][(k + j) % 3], { p: [x + .75, y + 5.4 - j * .55, z], s: [1.5 - j * .3, .46, .05], m: 'cloth' }]); } }
  if (i === 3) { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, [x, z] = at(a, 14.5), t = pillar3(x, z, k === 3 ? 3 : 7.6, .6); if (k !== 3 && k !== 2) { const b = a + TAU / 20, [u, w] = at(b, 14); p.push([cube, col[k % 3], { p: [u, 8.5 + H(x, z) * .5, w], r: [0, b, 0], s: [9.4, .9, 1.4], m: 'stone' }]); } void t; } for (let k = 0; k < 3; k++) p.push([geo.torus, '#c9a04a', { p: [0, 15, 0], r: [k * 1.05 + .3, k * .9, 0], s: [4.4 - k * .9, 4.4 - k * .9, 1.4], g: .35 }]); p.push([geo.ball, '#9fd8ff', { p: [0, 15, 0], s: 1.1, g: 3, m: 'plain' }]); }
  if (i === 4) { for (let k = 0; k < 13; k++) { const a = k / 13 * TAU + .1, e = edgeOf(I, Math.sin(a), Math.cos(a)), [x, z] = at(a, e * .86), h = 11 + rnd(9), y = H(x, z); p.push([geo.spike, '#6f6660', { p: [x, y - 1.5, z], r: [-Math.cos(a) * .32, a, Math.sin(a) * .32], s: [3.2, h, 2.6], flat: 1, m: 'cliff' }]); S.push({ x: I.x + x, z: I.z + z, r: 2, h: h * .7 }); }
    for (let k = 0; k < 260; k++) { const b = k % 3, [cx, cz] = [[18, -14], [-19, 10], [8, 22]][b], q = Math.sqrt(rnd()) * 4.6, a = rnd(TAU), x = cx + Math.sin(a) * q, z = cz + Math.cos(a) * q, h = 1.7 * (1 - q / 4.8); p.push([k % 9 ? geo.cyl : geo.blob, k % 11 ? '#e8b23a' : ['#ff3a5a', '#3affa0', '#5a9aff'][k % 3], { p: [x, H(x, z) + h * rnd(.7, 1), z], r: [rnd(-.6, .6), 0, rnd(-.6, .6)], s: k % 9 ? [.3, .06, .3] : [.24, .24, .24], g: k % 11 ? .25 : 1.2, m: 'metal' }]); } for (const [x, z] of [[18, -14], [-19, 10], [8, 22]]) p.push([geo.ball, '#b8862a', { p: [x, H(x, z) - .4, z], s: [4.4, 1.9, 4.4], g: .08, m: 'metal' }]); }
  for (let k = 0; k < 9; k++) { const a = rnd(TAU), f = rnd(.12, .7), e = edgeOf(I, Math.sin(a), Math.cos(a)) * Math.pow(1 - Math.pow(f, 1.5), .8), c = ['#7fe0ff', '#c79aff', '#8fffd0'][(k + i) % 3], h = rnd(1.6, 4); for (let j = 0; j < 3; j++) p.push([geo.spike, c, { p: [Math.sin(a + j * .05) * e * .95, -I.deep * f * .9 - 2 + j * .4, Math.cos(a + j * .05) * e * .95], r: [Math.cos(a) * (1.9 + j * .25), 0, -Math.sin(a) * (1.9 + j * .25)], s: [.42, h * (1 - j * .22), .42], g: 1.5, m: 'plain', flat: 1 }]); }
  const trees = []; for (let k = 0; k < 60 && trees.length < [7, 9, 3, 6, 0][i]; k++) { const [x, z] = at(rnd(TAU), rnd(.5, .86) * I.r); if (S.some(s => Math.hypot(s.x - I.x - x, s.z - I.z - z) < 3.4) || trees.some(t => Math.hypot(t.x - x, t.z - z) < 4)) continue; const s = rnd(1.1, 2.1); trees.push({ x, z, y: H(x, z) - .15, s, a: rnd(TAU), pine: i !== 1 || k % 2 }); S.push({ x: I.x + x, z: I.z + z, r: .32 * s + .25, h: 4 * s }); }
  return [p, trees];
}
const cloudU = { uTime: markU.uTime, uC: { value: new THREE.Vector2() }, uSunD: skyU.uSunD, uHor: skyU.uHor, uKey: { value: now.key }, uMid: skyU.uMid };
function buildSky() {
  if (saga.g) return; const g = saga.g = new THREE.Group(), mat = creatureMat({ rim: .25, tile: .32, bump: 1.4, world: 1 }), deco = creatureMat({ rim: .2, tile: .8, bump: 1.2, world: 1 }); g.visible = false; scene.add(g);
  { // the sea of clouds
    const p = [], idx = [], A = 150, R = 96; for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const r = 484 * Math.pow(j / R, 2.1), a = i / A * TAU; p.push(Math.sin(a) * r, 0, Math.cos(a) * r); if (j < R && i < A) { const k = j * (A + 1) + i; idx.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(idx);
    const N = GLSL_NOISE + 'uniform float uTime;float bil(vec2 p){return sqrt(abs(vn(p)*2.-1.)+.02);}float ch(vec2 p){p+=uTime*vec2(.9,.4);float a=fbm(p*.0085),b=bil(p*.021+a*2.),c=bil(p*.05+b);return (a-.5)*40.+b*17.+c*6.-12.;}';
    saga.cloud = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: cloudU, side: THREE.DoubleSide, vertexShader: N + `uniform vec2 uC;varying vec3 vW;void main(){vec3 w=vec3(position.x+uC.x,0.,position.z+uC.y);w.y=${(CLOUD - 14).toFixed(1)}+ch(w.xz);vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: N + `varying vec3 vW;uniform vec3 uSunD,uHor,uKey,uMid;void main(){vec2 e=vec2(1.6,0.);vec2 p=vW.xz;float d=length(vW-cameraPosition);float f1=fbm(p*.09+uTime*.02),f2=fbm(p*.09+vec2(.14,0.)+uTime*.02),f3=fbm(p*.09+vec2(0.,.14)+uTime*.02);float h=ch(p);vec3 n=normalize(vec3(h-ch(p+e)+(f1-f2)*9.,1.6,h-ch(p+e.yx)+(f1-f3)*9.));
      vec3 V=normalize(vW-cameraPosition);float l=clamp(dot(n,normalize(uSunD+vec3(0.,.25,0.)))*.75+.25,0.,1.),s=pow(max(dot(V,uSunD),0.),5.),k=smoothstep(-14.,24.,h);
      vec3 sh=vec3(.40,.36,.60)+uMid*.10,li=mix(uKey,vec3(1.,.95,.95),.7)*1.12;vec3 c=mix(sh,li,l*(.45+.55*k));c+=uKey*s*(.35+.5*k)*(1.-n.y*.5);c=mix(c,uHor*1.02,smoothstep(150.,470.,d));gl_FragColor=vec4(c,1.);}` })); saga.cloud.frustumCulled = false; saga.cloud.renderOrder = -5; g.add(saga.cloud);
  }
  const rocks = [], rnd = seeded(77); for (let i = 0; i < 46; i++) { const a = rnd(TAU), r = 60 + rnd(260), s = rnd(1.2, 5), y = rnd(178, 285), x = Math.sin(a) * r, z = Math.cos(a) * r; if (ISLES.some(I => Math.hypot(I.x - x, I.z - z) < I.r + 34)) continue; rocks.push([geo.rock, '#9a8c7c', { p: [x, y, z], r: [rnd(TAU), rnd(TAU), 0], s: [s, s * .8, s], m: 'cliff' }]); } g.add(new THREE.Mesh(mergeParts(rocks), mat));
  const trees = []; ISLES.forEach((I, i) => {
    const m = new THREE.Mesh(mergeParts(isleMesh(I)), mat), [parts, t] = dress(I, i), o = new THREE.Mesh(mergeParts(parts), deco); for (const k of [m, o]) { k.position.set(I.x, I.y, I.z); k.castShadow = k.receiveShadow = true; g.add(k); } I.m = m; for (const q of t) trees.push({ ...q, x: q.x + I.x, y: q.y + I.y, z: q.z + I.z });
    const u = { t: markU.uTime, a: { value: 1 }, f: { value: 0 }, H: { value: 118 } }; const s = I.storm = new THREE.Group(); s.position.set(I.x, I.y, I.z); s.u = u; for (const [r, w] of [[I.r + 11, .5], [I.r + 14.5, -.34]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * .86, 118, 72, 10, true), new THREE.ShaderMaterial({ uniforms: { ...u, w: { value: w } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vP;uniform float t,a,f,w,H;' + GLSL_NOISE + 'void main(){float y=vP.y/H+.5,g=atan(vP.x,vP.z)+t*w+y*1.6*sign(w);vec2 q=vec2(g*2.546,y*7.);g=abs(fract(g/6.28318)*2.-1.);vec2 p=vec2(g*8.,y*7.+t*.06);float n=fbm(p),m=fbm(p*2.6+n*2.);float k=smoothstep(.3,.56,n+(m-.5)*.45)*smoothstep(0.,.2,y)*smoothstep(1.,.75,y)*a;if(k<.004)discard;vec3 c=mix(vec3(.10,.09,.17),vec3(.62,.55,.68),smoothstep(.25,.7,m+(n-.5)*.7));c+=vec3(.7,.75,1.4)*f*smoothstep(.4,.7,n);gl_FragColor=vec4(c,k*.93);}' })); c.renderOrder = 9; c.layers.set(1); s.add(c); } g.add(s);
    I.beam = sunbeam('#ffd873', 120, 1.3); I.beam.position.set(I.x, I.y, I.z); I.beam.visible = false; g.add(I.beam);
  });
  for (const [k, gm] of [[0, stoneMat], [1, null]]) for (const pine of [1, 0]) { const l = trees.filter(t => !!t.pine === !!pine), K = pine ? KIT.pine : KIT.oak, m = new THREE.InstancedMesh(K[k], gm || K[2], l.length); l.forEach((t, i) => { tmpM.makeRotationY(t.a); tmpM.scale(tmpS.set(t.s, t.s, t.s)); tmpM.setPosition(t.x, t.y, t.z); m.setMatrixAt(i, tmpM); m.setColorAt(i, new Col(k ? pine ? '#4a6838' : '#e08aa8' : '#fff')); }); m.castShadow = true; m.frustumCulled = false; g.add(m); }
  const ringG = new THREE.TorusGeometry(6, .3, 14, 72), rm = () => new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#fff', fog: false, transparent: true })); saga.rings = [0, 1, 2].map(() => { const m = rm(), h = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.ShaderMaterial({ uniforms: { t: markU.uTime, a: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t,a;void main(){float r=length(u),g=atan(u.y,u.x);gl_FragColor=vec4(vec3(1.,.72,.25)*a*(pow(r,5.)*.5+.09*(1.+sin(g*5.+r*12.-t*3.))*r),1.);}' })); h.layers.set(1); h.renderOrder = 8; m.add(h); m.h = h; m.visible = false; scene.add(m); return m; });
}
const veil = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: '#d8d2e0', side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); veil.renderOrder = 60; veil.layers.set(1); veil.visible = false; veil.frustumCulled = false; camera.add(veil);

// ---- up through the clouds and down again
const landBits = () => [...rings.map(r => r.m), ...roamPools.map(k => k.m), ...BM.map(k => k.m), grassLand, lake, lights.pts];
function enterSky() {
  buildSky(); LAND.sky = skyFloor; skyU.uHigh.value = 1; for (const m of landBits()) m.visible = false; saga.g.visible = true; swap(props, []); swap(solids, []); saga.loose = [...bodies]; swap(bodies, []); struct.close = []; held = null; clearFolk(); for (const e of foes) e.dead ||= 5; roam.act = null; roam.queue.length = 0; roam.here = roam.last = null; if (raid.siege) leftFire(raid.siege); setTarget(null);
}
function leaveSky() { if (!LAND.sky) return; LAND.sky = null; skyU.uHigh.value = 0; for (const m of landBits()) m.visible = true; saga.g.visible = false; swap(bodies, saga.loose || []); for (const e of foes) e.dead ||= 5; saga.fight = null; roam.at0 = null; roam.here = roam.last = null; for (const m of saga.rings) m.visible = false; if (LAND.on) { stream(1); if (!game.duel) raid.next = Math.max(raid.next, 60); } }
function altitude() { // which world you are in, how thick the cloud is round you, and the light
  if (!LAND.on) return; const y = player.pos.y, open = skyOpen() || story.on; if (!LAND.sky && y > CLOUD && open) enterSky(); else if (LAND.sky && (y < CLOUD - 3 || !open)) leaveSky();
  const night = saga.v.mode === 'night' && !story.on || story.on === 'palace' || story.on === 'night' && saga.hour === REDN, h = LAND.sky ? SKYH : saga.hour ?? (saga.v.mode === 'night' ? REDN : saga.sun ? DAWN : NIGHT), quick = LAND.sky || hourTo === SKYH || story.on; if (hourTo !== h) { hourTo = h; if (LAND.sky || saga.wasSky) setHour(h, 1); } saga.wasSky = !!LAND.sky; if (quick && story.on) setHour(h, .02);
  const m = open ? Math.exp(-Math.pow((y - CLOUD) / 13, 2)) : 0; saga.mist = m; veil.visible = m > .01; veil.material.opacity = Math.min(1, m * 1.15); veil.material.color.copy(now.hor).lerp(FOGW, .35);
  const f = LAND.sky ? [130, 900] : night ? [38, 360] : [85, 560]; scene.fog.near = lerp(scene.fog.near, f[0], .03); scene.fog.far = lerp(scene.fog.far, f[1], .03); saga.snow = LAND.sky ? 0 : night ? 330 : 170; if (LAND.sky) { scene.fog.near = f[0]; scene.fog.far = f[1]; cloudU.uC.value.set(player.pos.x, player.pos.z); }
}
const FOGW = new Col('#e6e0ea');

// ---- golden rings
function layTrail() { // from the last island, or from Emberwick, to the next one, then round it
  const i = saga.v.calm, E = ISLES[i], B = i ? ISLES[i - 1] : null, S = B ? v3(B.x, B.y + 6, B.z) : v3(0, landH(0, 0) + 10, 0), d = v3(E.x - S.x, 0, E.z - S.z).normalize(), side = v3(-d.z, 0, d.x), R = E.r + 23, a0 = Math.atan2(S.x - E.x, S.z - E.z), T = v3(E.x + Math.sin(a0) * R, E.y + 5, E.z + Math.cos(a0) * R); if (B) S.addScaledVector(d, B.r + 16); const n = i ? 5 : 7, l = [];
  for (let k = 1; k <= n; k++) { const t = k / (n + .6), q = S.clone().lerp(T, t); if (i) q.addScaledVector(side, Math.sin(t * TAU) * 24).setY(q.y + Math.sin(t * 9.4) * 6); else q.addScaledVector(side, Math.sin(t * TAU * 1.1) * 62 * Math.sin(t * Math.PI)).addScaledVector(d, -40 * Math.sin(t * Math.PI)); l.push(q); }
  for (let k = 1; k <= 3; k++) { const a = a0 + k * 1.15; l.push(v3(E.x + Math.sin(a) * R, E.y + 6 + [0, 7, -3][k - 1], E.z + Math.cos(a) * R)); } saga.trail = l; saga.trailOf = i; saga.ring = 0; saga.from = S;
}
const ringOn = () => saga.v.mode === 'sky' && saga.v.calm < 4 && saga.v.isles.length === saga.v.calm && saga.trailOf === saga.v.calm && saga.ring < saga.trail.length;
function stepRings(raw) {
  const v = saga.v; if (v.mode === 'sky' && v.calm < 4 && v.isles.length === v.calm && saga.trailOf !== v.calm) { buildSky(); layTrail(); } if (!saga.rings) return; const on = (ringOn() || trial.race) && !story.on;
  saga.rings.forEach((m, k) => { const q = on && saga.trail[saga.ring + k]; m.visible = !!q; if (!q) return; const a = saga.trail[saga.ring + k - 1] || saga.from, b = saga.trail[saga.ring + k + 1] || q.clone().multiplyScalar(2).sub(a); m.position.copy(q); m.lookAt(b.clone().sub(a).add(q)); m.scale.setScalar(k ? 1 : 1 + .05 * Math.sin(time.value * 5)); m.material.color.set('#ffb52e').multiplyScalar(k ? .8 : 2.6); m.material.opacity = k ? .5 : 1; m.h.material.uniforms.a.value = k ? .2 : .6; });
  if (!on) return; const q = saga.trail[saga.ring], me = player.pos, r0 = saga.last || me.clone(), seg = me.clone().sub(r0), u = clamp(q.clone().sub(r0).dot(seg) / (seg.lengthSq() || 1), 0, 1), d = r0.addScaledVector(seg, u).distanceTo(q); saga.last = me.clone();
  if (Math.random() < raw * 16) { const a = rand(TAU), m = saga.rings[0], w = v3(Math.cos(a) * 6, Math.sin(a) * 6, 0).applyQuaternion(m.quaternion).add(q); P3(w); }
  if (d < 7.4) { const n = saga.trail.length, s = saga.ring++; roam.tips = null; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, w = v3(Math.cos(a) * 6, Math.sin(a) * 6, 0).applyQuaternion(saga.rings[0].quaternion); P(q.clone().add(w), w.clone().multiplyScalar(.7).add(v3(player.vx || 0, player.vy || 0, player.vz || 0).multiplyScalar(.6)), { type: 3, col: '#ffcf5a', b: 3, size: .7, life: .9, drag: 1.2 }); }
    roam.burst = Math.max(roam.burst, 1); tone(392 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][s % 10] / 12), 392 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][s % 10] / 12), .7, 'triangle', .2, .8); sfx('win', .4); game.score += 25; player.mana = Math.min(player.maxMana, player.mana + 15);
    if (saga.ring >= n && trial.race) return winTrial();
    if (saga.ring >= n) { v.calm++; saga.last = null; saveRoam(); banner('The storm is calm', `Now save ${ISLES[v.calm - 1].n}`); bannerT = 3.6; chime(523, 659, 784, 1047); if (snd.ctx && v.calm > 3) loadStory('dragon'); } else float(`${saga.ring} of ${n}`, q.clone(), '#ffd873', 30); }
}
const P3 = w => P(w, v3(rand(-.5, .5), rand(-.6, .2), rand(-.5, .5)), { type: 3, col: '#ffd060', b: 2.4, size: .4, life: 1.1 });

// ---- above the clouds
function stepSights(raw) { // things that move whoever is watching: storms, hearths, the friendly dragon
  stepFires(raw); if (LAND.sky) for (const I of ISLES) { const on = stormOn(I) && story.on !== 'skyend' && !(story.on === 'dragon'), u = I.storm.u; u.a.value = clamp(u.a.value + (on ? raw : -raw * .5), 0, 1); I.storm.visible = u.a.value > .01; u.f.value *= Math.exp(-raw * 7); I.beam.visible = !on && !story.on && saga.v.isles.includes(I.id) && Math.hypot(I.x - player.pos.x, I.z - player.pos.z) > 60;
    if (on && Math.random() < raw * .5) { u.f.value = 1.4; const d = Math.hypot(I.x - player.pos.x, I.z - player.pos.z); if (d < 190) { const a = Math.atan2(player.pos.x - I.x, player.pos.z - I.z) + rand(-1, 1), p = v3(I.x + Math.sin(a) * (I.r + 14), I.y + rand(10, 50), I.z + Math.cos(a) * (I.r + 14)); lightning(p, p.clone().add(v3(rand(-14, 14), rand(-60, -30), rand(-14, 14))), 'storm', .35, .4); sfx('storm', .35, p, 1.5); } } }
  stepPal(raw);
}
function stepSky2(dt, raw) {
  const P = player.pos, v = saga.v; if ((roam.tick -= raw) < 0) { roam.tick = .2; stream(); let h = null; for (const I of ISLES) if (Math.hypot(I.x - P.x, I.z - P.z) < I.r + 8 && Math.abs(P.y - I.y) < 40 && !stormOn(I)) h = I; if (h !== roam.here) { roam.here = h; if (h && roam.last !== h) { roam.last = h; if (h !== PEAK || v.dragon) banner(h.n, v.isles.includes(h.id) || v.dragon ? 'Calm at last' : 'Defeat every enemy to save it'); sfx('win', .5); } } }
  if (!roam.fly && player.up > 13 && P.y - 1.7 < ISLES[0].y + 100) { mount(true); player.vy = Math.max(player.vy, -4); say('Your broom catches you', 0, 'Land on an island, not on a cloud'); sayT = 2.4; }
  const c = v.isles.length, I = v.mode !== 'sky' ? null : c < 4 ? v.calm > c ? ISLES[c] : null : v.up && !v.dragon ? PEAK : null; let F = saga.fight; const d = I ? Math.hypot(I.x - P.x, I.z - P.z) : 1e9, alive = foes.filter(e => !e.dead).length;
  if (F && (F.I !== I || d > I.r + 150)) { for (const e of foes) e.dead ||= 5; saga.fight = F = null; }
  if (I && !F && d < I.r + 62 && Math.abs(P.y - I.y) < 70) { F = saga.fight = { I, left: [...I.foes], next: .5 }; game.wave = 4 + c; if (I === PEAK) game.wave = 6; }
  if (F) { if ((F.next -= dt) < 0 && F.left.length && alive < 6) { const k = F.left.shift(); F.next = rand(.5, 1.5); let x, z, g = 0; do { const a = rand(TAU), r = KINDS[k].air ? I.r + rand(4, 16) : rand(5, I.r * .66); x = I.x + Math.sin(a) * r; z = I.z + Math.cos(a) * r; } while (g++ < 30 && !KINDS[k].air && Math.hypot(x - P.x, z - P.z) < 7); const e = spawnFoe(k, x, z); if (KINDS[k].air) e.alt = I.y + rand(8, 16); if (k === 'drake') wakeDrake(e); }
    if (!F.left.length && !foes.length) { saga.fight = null; if (I === PEAK) drakeDone(); else isleSaved(I); } }
  for (const e of foes) if (!e.dead) { if (e.alt !== undefined && !e.brain) { const flo = skyFloor(e.x, e.z, 1), want = Math.max((roam.fly ? P.y - .6 : P.y + 2.4) + Math.sin(time.value * 1.3 + e.m.ph) * 1.6, (flo ?? -99) + 1.6); e.alt = lerp(e.alt, want, 1 - Math.exp(-dt * 1.4)); if (Math.hypot(e.x - P.x, e.z - P.z) > 80) { const a = rand(TAU); e.x = P.x + Math.sin(a) * 34; e.z = P.z + Math.cos(a) * 34; e.alt = P.y + 8; puff('storm', mid(e), 16, 4); } } }
  if (Math.random() < raw * 5) { const a = rand(TAU), r = rand(4, 24); P0dust(v3(P.x + Math.sin(a) * r, P.y + rand(-4, 7), P.z + Math.cos(a) * r)); }
  if (c > 3 && !v.up && !F && v.mode === 'sky' && (saga.gap -= dt) < 0) { v.up = 1; saveRoam(); startStory('dragon'); }
  if ((roam.saveT += raw) > 25) { roam.saveT = 0; saveRoam(); }
}
const P0dust = p => P(p, v3(rand(-.5, .5), rand(-.2, .3), rand(-.5, .5)), { type: 0, col: '#ffe6b0', b: 1.6, size: rand(.05, .11), life: rand(2, 4), turb: .8, end: .6 });
function isleSaved(I) { const v = saga.v; v.isles.push(I.id); game.score += 750; heal(80); player.mana = player.maxMana; saga.gap = 4; saveRoam(); roam.won = I.n; const n = 4 - v.isles.length; banner(`${I.n} is saved`, n ? 'Follow the golden rings to the next one' : 'That was the last storm'); bannerT = 3.6; chime(523, 659, 784, 1047); if (n) later(() => { if (game.mode === 'play' && game.roam && !story.on) offerBoon(); }, 2800); }

// ---- the dragon: it circles, it swoops, and when it lands you have your chance
function wakeDrake(e) {
  const lv = roam.free.size; e.hp = e.max = 950 * Math.pow(1.075, lv + saga.v.isles.length); e.K = { ...e.K, dmg: 11 + lv * .9 }; e.x = PEAK.x; e.z = PEAK.z; e.alt = groundH(e.x, e.z); e.brain = drakeMind; e.vel = v3(0, 6, 0); e.mode = 'circle'; e.mt = 0; e.ang = rand(TAU); e.shot = 3; e.go = 0; e.m.mat.color.set('#a890d8'); e.m.mat.u.uDisC.value.set('#ffd873'); banner('The Storm Dragon', 'Strike when it lands'); bannerT = 4; setTarget(e); roar(e);
}
const roar = e => { sfx('roar', 1); shake(.35); tone(90, 45, 1.4, 'sawtooth', .22, .8); void e; };
const jaws = e => v3(e.x + Math.sin(e.face) * 7.4, e.alt + 5 - Math.sin(e.tiltX || 0) * 6, e.z + Math.cos(e.face) * 7.4);
function drakeMind(e, dt) {
  const P = player.pos, rage = e.hp < e.max * .5, sp = rage ? 23 : 18, pos = v3(e.x, e.alt, e.z), go = (m, s = 0) => { e.mode = m; e.mt = 0; e.sub = s; }; e.mt += dt; let to, v = sp; e.soft = 0;
  if (rage && !e.told2) { e.told2 = 1; roar(e); banner('The dragon is furious', 'Storm hawks answer its call'); for (let i = 0; i < 3; i++) { const h = spawnFoe('gale', e.x + rand(-9, 9), e.z + rand(-9, 9)); h.alt = e.alt + 6; } }
  if (e.mode === 'circle') {
    e.ang += dt * sp / 44; to = v3(PEAK.x + Math.sin(e.ang) * 44, PEAK.y + 13 + 5 * Math.sin(e.ang * 2), PEAK.z + Math.cos(e.ang) * 44);
    if ((e.shot -= dt) < 0) { e.shot = rage ? 1.5 : 2.2; const o = jaws(e), d = P.clone().add(v3((player.vx || 0) * .5, -.6, (player.vz || 0) * .5)).sub(o); shoot({ pos: o, dir: d, speed: 27, dmg: e.K.dmg, sch: 'fire', r: .6, foe: 1, by: e, life: 5, onEnd: q => { if (LAND.sky && q.pos.y < PEAK.y + 5 && P.distanceTo(q.pos) > 1) blastAt(q.pos, 2.8, 'fire', e.K.dmg * .7, e); } }); flash(o, '#ff8a2a', 90, .4); sfx('fire2', .8, o); }
    if (e.mt > (rage ? 6.5 : 8)) { e.go = (e.go + 1) % 3; if (e.go) { go('swoop'); e.aim = P.clone(); e.dir = v3(P.x - e.x, 0, P.z - e.z).normalize(); roar(e); say('Here it comes!', 1, 'Move out of the way'); sayT = 1.8; if (skyFloor(P.x, P.z)) for (let i = -2; i < 3; i++) { const x = P.x + e.dir.x * i * 4.4, z = P.z + e.dir.z * i * 4.4; if (skyFloor(x, z) !== null) omen(x, z, 2.5, 'fire', e.K.dmg * 1.2, Math.max(.9, v3(x - e.x, 0, z - e.z).length() / 34), e); } } else go('land'); }
  } else if (e.mode === 'swoop') {
    v = sp * 1.75; if (!e.sub) { to = e.aim.clone().add(v3(0, 2.5, 0)).addScaledVector(e.dir, 4); if ((e.aim.x - e.x) * e.dir.x + (e.aim.z - e.z) * e.dir.z < 2) { e.sub = 1; e.mt = 0; } } else { to = pos.clone().addScaledVector(e.dir, 30).setY(PEAK.y + 24); if (e.mt > 2) { e.ang = Math.atan2(e.x - PEAK.x, e.z - PEAK.z); e.shot = 1.6; go('circle'); } }
    const o = jaws(e), w = P.clone().sub(o), L = w.length(), f = e.vel.clone().normalize(); if (!e.sub && L < 30) { for (let i = 0; i < 3; i++) puff('fire', o, 1, 1, { v: f.clone().add(rndDir(.16)).multiplyScalar(rand(26, 38)), life: .6, size: 1.6, grav: 0, end: 1.9 }); if (L < 13 && w.dot(f) / L > .72 && !(e.bite > time.value)) { e.bite = time.value + .45; player.fx.dome || hurtPlayer(e.K.dmg * .9, e); } }
  } else { // down on the snow, tired, and open to you
    const g = groundH(PEAK.x, PEAK.z); to = v3(PEAK.x, g, PEAK.z); if (!e.sub) { v = Math.min(sp, 4 + pos.distanceTo(to) * .9); if (pos.distanceTo(to) < 1.4) { e.sub = 1; e.mt = 0; e.swept = 0; boom(.5); shake(.4); shock(v3(PEAK.x, g, PEAK.z), 9, 'air'); smoke(v3(PEAK.x, g + .5, PEAK.z), 14, '#e8edf4', 2.6, 6); banner('The dragon has landed', 'Strike now!'); setTarget(e); } }
    else { e.soft = 1.7; v = 0; e.x = lerp(e.x, PEAK.x, dt * 4); e.z = lerp(e.z, PEAK.z, dt * 4); e.alt = lerp(e.alt, g, dt * 5); e.vel.multiplyScalar(Math.exp(-dt * 5)); e.face += angDiff(Math.atan2(P.x - e.x, P.z - e.z), e.face) * Math.min(1, dt * 1.6); if (e.mt > 2.6 + e.swept * 3 && e.swept < 2) { e.swept++; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; omen(e.x + Math.sin(a) * 8, e.z + Math.cos(a) * 8, 2.2, 'storm', e.K.dmg, 1.2, e); } } if (e.mt > 8.5) { e.vel.set(0, 12, 0); e.ang = e.face; e.shot = 2.4; roar(e); smoke(v3(e.x, g + .5, e.z), 12, '#e8edf4', 2.6, 7); go('circle'); } }
  }
  if (v) { const w = to.sub(pos); if (w.length() > .01) e.vel.lerp(w.setLength(v), 1 - Math.exp(-dt * (e.mode === 'land' ? 2.6 : 1.9))); e.x += e.vel.x * dt; e.z += e.vel.z * dt; e.alt = Math.max(e.alt + e.vel.y * dt, (skyFloor(e.x, e.z, 3) ?? -99) + (e.mode === 'land' ? 0 : 1)); const f0 = e.face, h = Math.hypot(e.vel.x, e.vel.z); if (h > 2) e.face += angDiff(Math.atan2(e.vel.x, e.vel.z), e.face) * Math.min(1, dt * 3.4); e.tiltZ = lerp(e.tiltZ || 0, clamp(-angDiff(e.face, f0) / Math.max(dt, .001) * .5, -.7, .7), dt * 3); e.tiltX = lerp(e.tiltX || 0, -Math.atan2(e.vel.y, Math.max(h, 5)) * .8, dt * 3); } else { e.tiltX = lerp(e.tiltX || 0, 0, dt * 4); e.tiltZ = lerp(e.tiltZ || 0, 0, dt * 4); }
  e.kx = e.kz = 0; e.y = 0; return v;
}
function drakeDone() { const v = saga.v; v.dragon = 1; v.mode = ''; game.score += 5000; heal(300); player.mana = player.maxMana; saveRoam(); banner('The storm is broken', 'The dragon is free'); for (let i = 0; i < 90; i++) P(v3(PEAK.x + rand(-9, 9), PEAK.y + rand(1, 12), PEAK.z + rand(-9, 9)), v3(rand(-3, 3), rand(2, 9), rand(-3, 3)), { type: 3, col: '#ffd873', b: 3, size: .8, life: rand(1, 2.6), drag: .8 }); chime(523, 659, 784, 1047, 1319); if (snd.ctx) loadStory('skyend'); later(() => { if (game.roam && game.mode === 'play') startStory('skyend'); }, 2600); }
// freed, it keeps you company in the air, but only if you ask for it on the pause screen
function stepPal(raw) {
  const on = saga.v.dragon && LAND.on && (story.on === 'skyend' && LAND.sky || !story.on && roam.fly && saga.escort); let D = saga.pal; if (!on && !D?.root.visible) return; if (!D) { D = saga.pal = makeModel('drake'); D.mat.color.set('#ffe0a0'); D.pos = player.pos.clone().add(v3(30, 14, 30)); D.vel = v3(); scene.add(D.root); }
  D.root.visible = !!on; if (!on) return; D.t = (D.t || 0) + raw; const P = player.pos, f = v3(-Math.sin(yaw), 0, -Math.cos(yaw)), s = v3(-f.z, 0, f.x), a = D.t * .45, V = Math.hypot(player.vx || 0, player.vz || 0), to = story.on ? v3(PEAK.x + Math.sin(a) * 40, PEAK.y + 20 + 4 * Math.sin(a * 2), PEAK.z + Math.cos(a) * 40) : V > 6 ? P.clone().addScaledVector(f, 30).addScaledVector(s, 7 + 5 * Math.sin(a)).setY(P.y + 5 + 2.5 * Math.sin(a * 1.7)) : P.clone().add(v3(Math.sin(a) * 30, 7, Math.cos(a) * 30)); if (D.pos.distanceTo(P) > 160 && !story.on) D.pos.copy(P).addScaledVector(f, -40).setY(P.y + 20);
  const w = to.sub(D.pos), L = w.length(); D.vel.lerp(w.setLength(Math.min(58, L * 1.5 + 3)), 1 - Math.exp(-raw * 2)); D.pos.addScaledVector(D.vel, raw); const lo = (LAND.sky ? skyFloor(D.pos.x, D.pos.z, 4) ?? -99 : landH(D.pos.x, D.pos.z)) + 7; D.pos.y = Math.max(D.pos.y, lo); const h = Math.hypot(D.vel.x, D.vel.z), f0 = D.face ?? 0; D.face = f0 + angDiff(Math.atan2(D.vel.x, D.vel.z), f0) * Math.min(1, raw * 2.6); D.bank = lerp(D.bank || 0, clamp(-angDiff(D.face, f0) / Math.max(raw, .001) * .6, -.8, .8), raw * 3); D.root.position.copy(D.pos); D.root.rotation.set(-Math.atan2(D.vel.y, Math.max(h, 6)) * .7, D.face, D.bank, 'YXZ'); D.root.scale.setScalar(1.7); pose(D, time.value, 0); if (Math.random() < raw * 8) P3(D.pos.clone().add(v3(rand(-3, 3), rand(-1, 1), rand(-3, 3))));
}

// ---- the thread of the story
function stepSaga(dt, raw) {
  altitude(); stepSights(raw); stepRings(raw); stepTrials(dt, raw); const v = saga.v;
  if (v.mode === 'night' && !LAND.sky) stepNight(dt, raw);
  if (!v.mode && !game.learn && !roam.act && !raid.p && !saga.offered && !saga.fight) { const s = i => (gate(i) ? starsOf(i).length > 4 - STARS_ASKED : !v.pass[i] && starsOf(i).length) && 'stars' + i, k = !v.queen ? toFree().every(p => roam.free.has(p.id)) && (s(0) || 'night') : !v.dragon ? s(1) || 'sky' : s(2); if (k && (saga.wait -= raw) < 0) offerChapter(k); }
}
// In the app the star puzzles open the next chapter: three of each four, so one that is too hard never stops the story. On the website any chapter can be picked.
const STARS_ASKED = 3, gate = i => shop.on && i < 2;
function shutBy(k) { // what still has to be done before a chapter opens, or '' when it is open
  if (!shop.on || k !== 'night' && k !== 'sky' || begun(k) || saga.v.mode === k) return ''; const i = k === 'night' ? 0 : 1, got = 4 - starsOf(i).length;
  if (i ? !saga.v.queen : (begun('one') || 0) < toFree().length) return i ? 'Finish The Long Night first' : 'Save all nine towns first'; return got < STARS_ASKED ? `Find ${STARS_ASKED} Wishing Stars to open this: ${got} so far` : '';
}
function notNow() { if (typeof saga.card !== 'string') return; const s = saga.card.startsWith('stars') && saga.card[5]; if (s && !gate(+s)) { saga.v.pass[s] = 1; saga.wait = 14; saveRoam(); } else saga.wait = 240; } // asked again after some roaming
function offerChapter(k) { if (k.startsWith('stars')) { const i = +k[5]; saga.card = k; $('chnum').textContent = 'Between chapters'; $('chname').textContent = 'Wishing Stars'; $('chsay').textContent = `Four stars are hidden ${['round Emberwick', 'across the land', 'on the sky islands'][i]}. Each one has a puzzle or a chase. ${gate(i) ? `Find any ${STARS_ASKED} to open the next chapter.` : 'Every star goes on the tree in Emberwick.'}`; game.mode = 'boon'; wheel(false); show('chap'); chime(659, 784, 1047); return; }
  const i = CHAPTERS.findIndex(c => c.k === k), c = CHAPTERS[i]; saga.card = k; if (snd.ctx) loadStory(k); $('chnum').textContent = `Chapter ${['one', 'two', 'three'][i]}`; $('chname').textContent = c.n; $('chsay').textContent = c.say; game.mode = 'boon'; wheel(false); show('chap'); chime(392, 523, 659); }
// How far into a chapter you are, and putting one chapter (and only that one) back to its first page.
const begun = k => { const v = saga.v; return k === 'one' ? roam.loaded ? roam.free.size : store.get('roam', null)?.free?.length : k === 'night' ? v.held.length || v.palace || v.queen : k === 'sky' ? v.calm || v.isles.length || v.dragon : v.stars.length; };
function overAgain(k) {
  const v = saga.v; if (raid.siege) leftFire(raid.siege); if (v.mode === k) v.mode = '';
  if (k === 'one') { v.mode = ''; roam.free.clear(); roam.won = null; if (LAND.sky) goTo(0, 16); freshLand(1); stream(1); }
  if (k === 'night') { Object.assign(v, { held: [], palace: 0, gate: 0, queen: 0 }); saga.sun = 0; }
  if (k === 'sky') Object.assign(v, { calm: 0, isles: [], up: 0, dragon: 0 });
  if (k === 'stars') { Object.assign(v, { stars: [], pass: [0, 0, 0], set: 0 }); dressTree(); }
}
function openChapter(k) {
  if (saga.over === k) { endTrial(); overAgain(k); if (k === 'one') { saga.over = 0; clearLesson(); saga.offered = 0; saga.hour = null; raid.p = null; roam.act = null; roam.queue.length = 0; saga.front = saga.fight = null; clearField(); if (roam.fly) mount(false); goTo(0, 16); yaw = 0; pitch = .05; saveRoam(); return startStory(); } } saga.over = 0;
  const v = saga.v; endTrial(); clearLesson(); store.set('story', 1); saga.offered = 1; saga.hour = null; if (raid.siege) leftFire(raid.siege); raid.p = null; roam.act = null; roam.queue.length = 0; saga.front = saga.fight = null; saga.gap = 2; clearField();
  if (k === 'one') { v.mode = ''; saga.offered = 0; saga.wait = 40; if (LAND.sky) goTo(...roam.at); if (roam.fly) mount(false); saveRoam(); const p = nextPlace(); banner(p ? 'The Nine Towns' : 'Every town is saved', p ? `${p.n} is the nearest. Follow the diamonds along the top.` : 'The land is yours to roam'); return; }
  if (k.startsWith('stars')) { const due = v.dragon ? 2 : v.queen ? 1 : 0, i = k[5] ? +k[5] : starsOf(due).length ? due : Math.max(0, [0, 1, 2].findIndex(q => starsOf(q).length)); if (LAND.sky && i < 2) goTo(...roam.at); if (roam.fly) mount(false); v.set = i; v.mode = starsOf(i).length ? 'stars' : ''; saveRoam(); banner('Wishing Stars', !v.mode ? 'You have them all. Play any one again at its stone' : i > 1 ? 'Fly up through the clouds to the islands' : 'Follow the gold marks to the nearest one'); bannerT = 4; return; }
  if (k === 'night') { if (v.queen) Object.assign(v, { held: [], palace: 0, gate: 0, queen: 0 }); const fresh = !v.held.length && !v.palace; v.mode = 'night'; saga.sun = 0; saga.fires.ember && HEARTHS.forEach(id => Object.assign(hearthOf(id), { on: 0, hp: 100, lit: 1 })); if (LAND.sky) goTo(0, 16); if (!fresh) { saveRoam(); nightWord(); return; } for (const B of structs) if (B.id.startsWith('palace:')) B.fresh = 1; if (roam.broken) for (const q in roam.broken) if (q.startsWith('palace:')) delete roam.broken[q]; }
  else { if (v.dragon) Object.assign(v, { calm: 0, isles: [], up: 0, dragon: 0 }); const fresh = !v.calm; v.mode = 'sky'; saga.trailOf = -1; if (!fresh) { saveRoam(); perch(); return; } }
  if (roam.fly) mount(false); goTo(0, 16); yaw = 0; pitch = .05; startStory(k);
}
function nightWord() { const v = saga.v; banner(v.palace ? 'The Ice Palace' : 'The Long Night', v.palace ? 'It stands to the north west' : `${v.held.length} of 5 fires saved`); }
function perch() { const v = saga.v, I = ISLES[v.isles.length - 1] || v.calm && ISLES[0]; if (!I) { goTo(0, 16); return; } buildSky(); roam.fly = 0; broom.visible = false; $('broom').classList.remove('on'); broomLabel(); player.pos.set(I.x, topAt(I, I.x, I.z, 0, 1) + 1.7, I.z); player.vx = player.vy = player.vz = player.up = 0; roam.sink = roam.sinkV = 0; altitude(); setHour(SKYH, 1); const n = v.isles.length < 4 ? ISLES[v.isles.length] : PEAK; yaw = Math.atan2(I.x - n.x, I.z - n.z); if (v.isles.length) banner(I.n, v.isles.length < 4 ? 'Follow the golden rings' : 'The dragon is waiting'); }
function sagaStart() { raid.siege = null; saga.front = saga.fight = null; saga.gap = 2.5; saga.wait = 6; saga.trailOf = -1; saga.last = null; const m = saga.v.mode; if (m === 'sky' && (saga.v.isles.length || saga.v.calm) && !saga.ask) perch(); altitude(); setHour(hourTo, 1); }
function sagaOff() { saga.offered = 0; saga.sun = 0; for (const id in saga.fires) { saga.fires[id].g.visible = false; for (const s of saga.fires[id].fl) s.life = 0; } if (saga.pal) saga.pal.root.visible = false; if (saga.rings) for (const m of saga.rings) m.visible = false; veil.visible = false; hourTo = 0; endTrial(); for (const t of TRIALS) if (t.g) t.g.visible = false; if (treeStars) for (const m of treeStars) m.visible = false; }
function sagaAfter(k) {
  const v = saga.v; saga.wait = 9; if (k === 'end' || k === 'skyend') saga.offered = 0; const again = (t, s) => { roam.won = t; banner(t, s); bannerT = 4.5; later(() => { if (game.mode === 'play' && game.roam) offerBoon(); }, 4200); };
  if (k === 'night') { saga.gap = 1.2; roam.tips = ['Frost creatures melt in fire. Cast fire on the hearth to build it up.', 'Hold Boost on your broom to race between towns.']; }
  if (k === 'palace') { banner('The Ice Palace', 'Follow the blue light to the north west'); bannerT = 4.5; }
  if (k === 'dawn') { saga.offered = 0; saga.wait = 14; saga.sun = 1; again('The long night is over!', 'Every fire is burning, and the sun is up'); }
  if (k === 'sky') { saga.last = null; roam.tips = ['Tap your broom, then fly through the golden rings.']; banner('Follow the golden rings', 'They climb above the clouds'); bannerT = 4.5; }
  if (k === 'dragon') { banner('The Dragon’s Crown', 'Fly to the highest island'); bannerT = 4.5; }
  if (k === 'skyend') again('The sky is free!', 'Want the dragon to fly with you? Pause to call it');
  roam.here = roam.last = PLACES.find(p => !p.wild && Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < p.r) || null; if (LAND.sky && !roam.fly && player.up > 4) mount(true); saveRoam();
}

// ---- what the screen tells you
function sagaGoals() { // [name, where, colour], the first is the most pressing
  const v = saga.v, l = []; if (v.mode === 'night') { if (saga.front) for (const id of saga.front) { const F = saga.fires[id]; if (F?.on) l.push([F.p.n, v3(F.x, F.y + 3, F.z), '#ff7a3a', F]); } else if (v.palace && !v.queen) { const p = placeOf('palace'); l.push([p.n, v3(p.x, p.y + 14, p.z), '#7fd0ff']); } l.sort((a, b) => a[3] && b[3] ? a[1].distanceTo(player.pos) - b[1].distanceTo(player.pos) : 0); }
  if (trial.race) return [['Golden ring', saga.trail[saga.ring], '#ffd060']]; if (trial.on) { if (trial.on.k === 'lambs') for (const L of trial.lambs) L.led || L.home || l.push(['Lamb', v3(L.x, L.m.position.y + 1.6, L.z), '#9fe0ff']); return l.sort((a, b) => a[1].distanceTo(player.pos) - b[1].distanceTo(player.pos)).slice(0, 1); }
  if (v.mode === 'stars') { for (const t of starsOf(v.set)) l.push([t.n, v3(t.x, siteOf(t) + 3.4, t.z), '#ffd060']); l.sort((a, b) => a[1].distanceTo(player.pos) - b[1].distanceTo(player.pos)); return l.slice(0, 2); }
  if (v.mode === 'sky') { if (ringOn()) l.push(['Golden ring', saga.trail[saga.ring], '#ffd060']); else { const c = v.isles.length, I = c < 4 ? v.calm > c && ISLES[c] : v.up && PEAK; if (I) l.push([I.n, v3(I.x, I.y + 4, I.z), '#ffd060']); } } return l;
}
const sagaMarks = () => sagaGoals().map(([n, p, col]) => ({ n, x: p.x, z: p.z, r: 0, col }));
function pointers(W, H) { // an arrow to the next thing, wherever it is, and a small mark on it when it is in view
  if (story.on || roam.act || bannerT > 0 && !roam.fly) return; ox.textAlign = 'center'; for (const [n, p, col, F] of sagaGoals()) { const d = p.distanceTo(player.pos); if (d < (n === 'Golden ring' ? 9 : n === 'Lamb' || saga.v.mode === 'stars' ? 7 : 34) || F && raid.siege === F) continue; const s = screenOf(p); ox.save(); ox.fillStyle = col; ox.strokeStyle = 'rgba(6,18,30,.7)'; ox.lineWidth = 3;
    if (s.front && Math.abs(s.nx) < .9 && Math.abs(s.ny) < .86) { const y = s.y - (n === 'Golden ring' ? 0 : 16), r = 7; ox.beginPath(); ox.moveTo(s.x, y - r); ox.lineTo(s.x + r, y); ox.lineTo(s.x, y + r); ox.lineTo(s.x - r, y); ox.closePath(); ox.stroke(); ox.fill(); ox.font = '600 16px "Mountains of Christmas",Georgia,serif'; const t = F ? `${Math.round(d / 5) * 5} m, fire ${Math.ceil(F.hp)}%` : `${Math.round(d / 5) * 5} m`; ox.strokeText(t, s.x, y + 24); ox.fillText(t, s.x, y + 24); }
    else { const q = p.clone().sub(camera.position).applyQuaternion(camera.quaternion.clone().invert()), a = Math.atan2(q.y, q.x), x = W / 2 + Math.cos(a) * Math.min(W * .36, 210), y = H * .46 - Math.sin(a) * Math.min(H * .28, 190); ox.translate(x, y); ox.rotate(-a); ox.beginPath(); ox.moveTo(17, 0); ox.lineTo(-9, 11); ox.lineTo(-4, 0); ox.lineTo(-9, -11); ox.closePath(); ox.stroke(); ox.fill(); }
    ox.restore(); }
}
function sagaLine() {
  const v = saga.v; if (trial.on) return KIND[trial.on.k].line(); if (v.mode === 'stars') return [`<b>${v.stars.length}</b> of 12 stars`, '']; if (LAND.sky && v.mode !== 'sky') return ['', '']; if (v.mode === 'night') { const F = raid.siege; return v.palace ? ['Storm the palace', foes.some(e => e.kind === 'queen') ? '' : roam.act ? `${roam.queue.length + foes.filter(f => !f.dead).length} enemies` : ''] : [`<b>${v.held.length}</b> of 5 fires saved`, F ? F.lit ? `Fire ${Math.ceil(F.hp)}%, ${raid.left.length + raiders().length} enemies` : 'The fire is out!' : '']; }
  if (v.mode === 'sky') { const F = saga.fight; return [`<b>${v.isles.length}</b> of 4 islands saved`, F ? F.I === PEAK ? '' : `${F.left.length + foes.filter(f => !f.dead).length} enemies left` : ringOn() ? `Ring ${saga.ring + 1} of ${saga.trail.length}` : '']; } return null;
}
// Where you are in the story, for the pause screen.
function chapterLine() { const v = saga.v, c = CHAPTERS.find(c => c.k === v.mode) || (!v.queen && !v.dragon || roam.free.size < toFree().length) && CHAPTERS[0], at = c && c.at(v); return !c ? v.dragon ? 'Every chapter finished' : 'The Long Night: finished' : c.k === 'one' ? savedLine() : at ? `${c.n}: ${at.toLowerCase()}` : c.n; }
let sagaFrom = 'menu';
const LOCK = '<svg viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-label="Locked"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/></svg>';
function drawSaga() { const s = !roam.loaded && store.get('roam', null)?.saga; if (s) saga.v = { ...saga.v, ...s }; $('sagas').innerHTML = CHAPTERS.map((c, i) => { const shut = shutBy(c.k); return `<div${begun(c.k) ? ' class="part"' : shut ? ' class="shut"' : ''}><button data-c="${c.k}"${shut ? ' disabled' : ''}><i style="background:${c.c}">${shut ? LOCK : c.star ? '★' : i + 1}</i><b>${c.n}</b><span>${shut || c.at(saga.v) || c.say}</span></button>${begun(c.k) ? `<button class="over" data-o="${c.k}">Start over</button>` : ''}</div>`; }).join(''); }
$('sagas').onclick = e => {
  const o = e.target.closest('[data-o]'), b = o || e.target.closest('[data-c]'); if (!b) return; audio(); sfx('tap', .5); saga.over = 0;
  if (o && !o.classList.contains('sure')) { for (const x of $('sagas').querySelectorAll('.sure')) { x.classList.remove('sure'); x.textContent = 'Start over'; } o.classList.add('sure'); o.textContent = 'Sure? Tap again'; clearTimeout(saga.sure); saga.sure = setTimeout(() => { o.classList.remove('sure'); o.textContent = 'Start over'; }, 4000); return; }
  const k = b.dataset.c || b.dataset.o; if (o) saga.over = k; if (game.mode === 'menu') { if (k === 'one' && !store.get('story', 0)) return goRoam(); saga.ask = k; if (snd.ctx && k !== 'one') loadStory(k); goRoam(); } else { show(null); game.mode = 'play'; openChapter(k); } };
