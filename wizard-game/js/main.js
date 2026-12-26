// You: input, camera, casting, waves, HUD and menus.
const game = { mode: 'menu', wave: 0, score: 0, kills: 0, combos: 0, power: 1, mastery: {}, queue: [], next: 0, rest: 0, slow: 1, wash(c) { washC.set(c); } };
const player = { pos: v3(0, 1.7, 9), vy: 0, up: 0, hp: 100, maxHp: 100, mana: 100, maxMana: 100, regen: 10, speed: 5.4, leech: 0, fx: {} };
let yaw = 0, pitch = .03, school = 'fire', target = null, trauma = 0, castT = 0, hurtK = 0;
const washC = new Col(0), known = new Set(store.get('known', []));
const waiting = []; const later = (f, ms) => waiting.push({ f, t: time.value + ms / 1000 });
const shake = k => { trauma = Math.min(1, trauma + (calm ? k * .2 : k)); };

const ICON = {
  fire: 'M12 3c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.500 1 2 1.600 2C11 9 10.500 6 12 3z', water: 'M12 3.500c3 4 5.500 6.800 5.500 10a5.500 5.500 0 0 1-11 0c0-3.200 2.500-6 5.500-10z', earth: 'M2.500 19l6.500-12 4 7 2-3.500 6.500 8.500z',
  air: 'M3 9h11a2.500 2.500 0 1 0-2.500-2.500M3 13h15a2.500 2.500 0 1 1-2.500 2.500M3 17h7', storm: 'M13 2.500L5.500 14h5.500l-1 7.500L18.500 9.500H13z', ice: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500',
  light: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700', shadow: 'M19.500 14.500A8.200 8.200 0 1 1 9.500 4.500a6.600 6.600 0 0 0 10 10z',
  summon: 'M12 12c-3 0-5.500 3-5 5.500s3 2 5 2 4.500.5 5-2-2-5.500-5-5.500zM5 9.500v1.500M9 5v2.500M15 5v2.500M19 9.500v1.500', alter: 'M12 12c0-1.500 2.500-1.500 2.500.5S11 16 9 13.500 9 7 13 7s7 4 5.500 8S12 21 7 19',
};
const icon = s => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[s]}"/></svg>`;
const DIRV = { R: [1, 0], UR: [1, -1], U: [0, -1], UL: [-1, -1], L: [-1, 0], DL: [-1, 1], D: [0, 1], DR: [1, 1] }, ORDER = ['R', 'UR', 'U', 'UL', 'L', 'DL', 'D', 'DR'];
const gestIcon = g => g === 'T' ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.500"/><circle cx="12" cy="12" r="8.500"/></svg>' : g === 'G' ? '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="16" rx="9" ry="4"/><path d="M12 3v10M9 10l3 3 3-3"/></svg>' : `<svg viewBox="0 0 24 24" style="transform:rotate(${-ORDER.indexOf(g) * 45}deg)"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`;

// ---- you
function heal(n) { if (n <= 0) return; const h = Math.min(player.maxHp, player.hp + n); if (h > player.hp && n > 4) float('+' + Math.round(h - player.hp), null, '#9dffb0', 22); player.hp = h; }
function shield(sch, hp) { buff('shield', 20, { hp, max: hp, col: SCHOOL[sch].c2 }); puff(sch, player.pos.clone().add(v3(0, -.6, 0)), 30, 3, { spread: .8 }); tone(180, 260, .4, 'triangle', .2); }
function hurtPlayer(d, by) {
  if (game.mode !== 'play' || player.fx.dash) return;
  if (player.fx.thorns && by && !by.dead) give(by, 'freeze', 2);
  const s = player.fx.shield; if (s) { const a = Math.min(s.hp, d); s.hp -= a; d -= a; if (s.hp <= 0) { delete player.fx.shield; tone(500, 90, .3, 'square', .1); } if (d <= 0) { shake(.12); return; } }
  player.hp -= d; hurtK = Math.min(1, hurtK + .3 + d / 40); shake(.2 + d / 60); hiss(300, 90, .25, .5, 1, 'lowpass');
  if (by) hitFrom.push({ a: Math.atan2(by.x - player.pos.x, by.z - player.pos.z), t: 1 });
  if (player.hp <= 0) { player.hp = 0; over(); }
}
function setTarget(e) { if (target === e) return; target = e; pulled = 0; if (e) tone(660, 880, .09, 'sine', .08); }
let pulled = 0; const hitFrom = [];
const fwd = () => v3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
function moveDir() { const m = moveVec(); if (Math.hypot(m[0], m[1]) < .25) return null; return v3(m[0] * Math.cos(yaw) + m[1] * Math.sin(yaw), 0, -m[0] * Math.sin(yaw) + m[1] * Math.cos(yaw)).normalize(); }
function aimNow(t) { const o = staffTip(); return { o, d: (t && !t.dead ? mid(t) : aimPt ? aimPt.clone() : assist()).sub(o).normalize() }; }
function assist() { const f = fwd(); let best = null, b = .965; for (const e of foes) if (!e.dead) { const v = mid(e).sub(player.pos), L = v.length(), d = v.normalize().dot(f); if (L < 32 && d > b) { b = d; best = e; } } return best ? mid(best) : player.pos.clone().addScaledVector(f, 22); }
function rayGround(d) { const p = player.pos.clone(); for (let i = 0; i < 70; i++) { p.addScaledVector(d, .5); if (p.y < groundH(p.x, p.z)) break; } const dx = p.x - player.pos.x, dz = p.z - player.pos.z, L = Math.hypot(dx, dz) || 1, D = clamp(L, 2, 22); p.x = player.pos.x + dx / L * D; p.z = player.pos.z + dz / L * D; if (d.y > -.02) { const q = assist(); p.x = q.x; p.z = q.z; const r = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (r > 16) { p.x = lerp(player.pos.x, p.x, 16 / r); p.z = lerp(player.pos.z, p.z, 16 / r); } } p.y = groundH(p.x, p.z); return p; }
function context(t, pt) {
  const a = aimNow(t), feet = v3(player.pos.x, groundH(player.pos.x, player.pos.z), player.pos.z), flat = a.d.clone().setY(0).normalize(), alive = () => foes.filter(e => !e.dead);
  const inCone = (r, cos) => alive().filter(e => { const v = v3(e.x - feet.x, 0, e.z - feet.z); return v.length() < r + e.K.r && v.normalize().dot(flat) > cos; });
  return {
    s: school, tgt: t, o: a.o, dir: a.d, flat, feet, pt: pt || (t ? foot(t) : rayGround(fwd())), cone: inCone, front: r => inCone(r, .35), ahead: d => { const p = { x: feet.x + flat.x * d, z: feet.z + flat.z * d }; keepOut(p, .5, 34); return p; },
    line: (L, w) => alive().filter(e => { const v = mid(e).sub(a.o), u = v.dot(a.d); return u > 0 && u < L && v.addScaledVector(a.d, -u).length() < w + e.K.r; }),
    pickSome: n => t ? [t, ...near(foot(t), 3.5).filter(e => e !== t)].slice(0, Math.max(1, n - 1)) : inCone(24, .5).sort((p, q) => Math.hypot(p.x - feet.x, p.z - feet.z) - Math.hypot(q.x - feet.x, q.z - feet.z)).slice(0, n),
  };
}
let lastDir = [0, -1], aimPt = null;
function cast(g, pt) {
  if (game.mode !== 'play' || castT > 0) return; if (held) { castT = .2; throwHeld(g); return; }
  const [sch, own] = spellAt(g), s = SPELLS[sch][own], t = target && !target.dead && g !== 'G' ? target : null;
  if (player.mana < s[2]) { say('Not enough mana', 1); tone(140, 110, .15, 'square', .06); return; }
  if (sch !== school) wear(sch);
  player.mana -= s[2]; castT = .2; lastDir = DIRV[g] || [0, -.5]; swing = 1; castSound[school](); say(s[4], 0, s[0]); guideT = 0;
  const S = SCHOOL[school], tip = staffTip(); puff(school, tip, 9, 1.4, { size: .06, spread: .02 }); flash(tip, S.c1, 22, .3);
  // a palette can put any spell on any gesture: aim bolts at a tapped spot, and drop area spells where a tapped rock stands
  const a0 = aimPt; if (mine && !t) { if (pt && own !== 'G') aimPt = pt.clone().add(v3(0, 1, 0)); else if (!pt && aimPt) pt = v3(aimPt.x, groundH(aimPt.x, aimPt.z), aimPt.z); }
  s[3](context(t, pt)); aimPt = a0; game.casts = (game.casts || 0) + 1;
  const id = sch + own; if (!known.has(id)) { known.add(id); store.set('known', [...known]); }
}
let swing = 0;
const PALICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20L14.500 9.500M17 3l.9 2.600L20.500 6.500l-2.600.9L17 10l-.9-2.600-2.600-.9 2.600-.9zM8 4v3M6.500 5.500h3M19 14v3M17.500 15.500h3"/></svg>';
// The wand takes the colour of the school it is casting.
function wear(s) {
  school = s; const S = SCHOOL[s]; document.documentElement.style.setProperty('--c1', S.c1); document.documentElement.style.setProperty('--c2', S.c2);
  gemMat.color.set(S.c2).multiplyScalar(2.2); halo.material.uniforms.c1.value.set(S.c1); halo.material.uniforms.c2.value.set(S.c2); plaza.material.color.set(S.c1).multiplyScalar(1.5);
}
// 's' is a school, or 'mine' for your own palette.
function setSchool(s, show = true) {
  mine = s === 'mine'; wear(mine ? keyOf(pal().s.T)[0] : s); $('school').innerHTML = mine ? PALICON + `<b>${esc(pal().name)}</b>` : icon(s) + `<b>${SCHOOL[s].n}</b>`; $('school').classList.toggle('mine', mine);
  if (show) { guideT = 3.2; drawGuide(); tone(500, 750, .15, 'triangle', .08); }
}
let guideT = 0;
function drawGuide() { $('guide').innerHTML = ORDER.map(g => { const [x, y] = DIRV[g], k = x && y ? .8 : 1; return `<span style="--x:${x * k};--y:${y * k}">${gestIcon(g)}${(([s, o]) => SPELLS[s][o][0])(spellAt(g))}</span>`; }).join('') + `<b>${mine ? esc(pal().name) : SCHOOL[school].n}</b>`; }

// ---- input: a thumb stick on the left, everything else reads as look, tap or flick
const keys = {}, touch = new Map(), stick = { id: null, x: 0, y: 0, cx: 0, cy: 0 }, pad = $('pad');
const stickHome = () => innerWidth > innerHeight ? [Math.max(92, innerWidth * .13), innerHeight - 104] : [78, innerHeight - 112];
// The scribble pad reads the shape of a stroke, never its speed: a dot, a loop, or one of eight directions.
const onScrib = (x, y) => { const r = $('scrib').getBoundingClientRect(); return x > r.left - 6 && x < r.right + 6 && y > r.top - 6; };
function readStroke(path) {
  let turn = 0, a0 = null, q = path[0], far = 0; const [x0, y0] = q, [x1, y1] = path.at(-1);
  for (const p of path) { far = Math.max(far, Math.hypot(p[0] - x0, p[1] - y0)); if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 7) continue; const a = Math.atan2(p[1] - q[1], p[0] - q[0]); if (a0 !== null) turn += angDiff(a, a0); a0 = a; q = p; }
  if (far < 13) return 'T'; if (Math.abs(turn) > 4.2) return 'G'; if (Math.hypot(x1 - x0, y1 - y0) < 20) return null;
  return ORDER[(Math.round(Math.atan2(y0 - y1, x1 - x0) / (Math.PI / 4)) + 8) % 8];
}
function castStroke(g) {
  if (held) { cast(g); return; }
  if (g === 'T' && (!target || target.dead)) { // nothing locked: take the nearest foe you can see
    const f = foes.filter(e => { if (e.dead || e.born < .3) return false; const s = screenOf(mid(e)); return s.front && Math.abs(s.nx) < 1; }).sort((a, b) => mid(a).distanceTo(player.pos) - mid(b).distanceTo(player.pos))[0]; if (!f) { say('No foe in sight', 1); return; } setTarget(f);
  }
  cast(g, g === 'G' && target && !target.dead ? foot(target) : undefined);
}
function moveVec() { let x = stick.x + ((keys.KeyD || 0) - (keys.KeyA || 0)), y = stick.y + ((keys.KeyS || 0) - (keys.KeyW || 0)); const L = Math.hypot(x, y); return L > 1 ? [x / L, y / L] : [x, y]; }
function placeStick() { const [hx, hy] = stick.id === null ? stickHome() : [stick.cx, stick.cy]; $('stick').style.transform = `translate(${hx}px,${hy}px)`; $('knob').style.transform = `translate(${stick.x * 44}px,${stick.y * 44}px)`; $('stick').classList.toggle('on', stick.id !== null); }
pad.addEventListener('pointerdown', ev => {
  audio(); if (game.mode !== 'play') return; ev.preventDefault(); try { pad.setPointerCapture(ev.pointerId); } catch { }
  const x = ev.clientX, y = ev.clientY, [hx, hy] = stickHome(), mouse = ev.pointerType === 'mouse';
  const inZone = mouse ? Math.hypot(x - hx, y - hy) < 70 : x < innerWidth * .42 && y > innerHeight * (innerWidth > innerHeight ? .35 : .55);
  const p = { x0: x, y0: y, x, y, t0: performance.now(), tm: 0, mode: 'new', path: [[x, y]], far: 0 }; touch.set(ev.pointerId, p);
  if (onScrib(x, y)) { p.mode = 'draw'; $('scrib').classList.add('on'); return; }
  p.mouse = mouse;
  if (inZone && stick.id === null) { stick.id = ev.pointerId; p.mode = 'stick'; stick.cx = x; stick.cy = y; placeStick(); }
});
pad.addEventListener('pointermove', ev => {
  const p = touch.get(ev.pointerId); if (!p) return; const x = ev.clientX, y = ev.clientY, t = performance.now(), dx = x - p.x, dy = y - p.y, D = Math.hypot(x - p.x0, y - p.y0); p.far = Math.max(p.far, D);
  if (p.mode === 'stick') { let sx = (x - stick.cx) / 46, sy = (y - stick.cy) / 46; const L = Math.hypot(sx, sy); if (L > 1) { sx /= L; sy /= L; } stick.x = sx; stick.y = sy; placeStick(); return; }
  if (p.mode === 'draw') { p.path.push([x, y]); p.x = x; p.y = y; const g = readStroke(p.path); if (g && g !== p.g) { p.g = g; guideT = 0; const [s, o] = spellAt(g); if (s !== school) wear(s); say(SPELLS[s][o][4], 0, SPELLS[s][o][0]); } sayT = 9; return; }
  if (!p.tm && D > 2) p.tm = t - 8;
  if (p.mode === 'new' && D > 14) { p.mode = p.mouse && D / Math.max(1, t - p.tm) > .5 ? 'flick' : 'look'; } // a finger here always looks; a quick mouse flick also casts
  if (p.mode === 'flick') { p.path.push([x, y]); if (t - p.tm > 480) p.mode = 'look'; }
  if (p.mode === 'look') { const k = .0062; yaw -= dx * k; pitch = clamp(pitch - dy * k * .8, -.9, 1.1); if (target) { pulled += Math.abs(dx); if (pulled > 110) setTarget(null); } }
  p.x = x; p.y = y;
});
function lift(ev) {
  const p = touch.get(ev.pointerId); if (!p) return; touch.delete(ev.pointerId); const held = performance.now() - p.t0;
  if (p.mode === 'stick') { stick.id = null; stick.x = stick.y = 0; placeStick(); if (p.far > 9 || held > 260) return; p.mode = 'new'; }
  if (p.mode === 'draw') { $('scrib').classList.remove('on'); sayT = 0; if (ev.type === 'pointercancel') return; const g = readStroke(p.path); trails.push({ path: p.path, t: 1 }); if (g) castStroke(g); return; }
  if (ev.type === 'pointercancel') return;
  if (p.mode === 'new' && held < 500) tap(p.x0, p.y0);
  else if (p.mode === 'flick') { const dx = p.x - p.x0, dy = p.y - p.y0; if (Math.hypot(dx, dy) < 34) return; const a = Math.atan2(-dy, dx), g = ORDER[(Math.round(a / (Math.PI / 4)) + 8) % 8]; trails.push({ path: p.path, t: 1 }); cast(g); }
}
pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift); pad.addEventListener('contextmenu', e => e.preventDefault());
for (const t of ['touchstart', 'touchmove']) pad.addEventListener(t, e => e.preventDefault(), { passive: false });
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
const screenOf = p => { const v = p.clone().project(camera); return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight, front: v.z < 1, nx: v.x, ny: v.y }; };
const pxAt = d => innerHeight * .5 / Math.tan(camera.fov * Math.PI / 360) / Math.max(1, d);
function tap(x, y) {
  let best = null, b = 1; for (const e of foes) if (!e.dead && e.born > .3) { const m = mid(e), s = screenOf(m); if (!s.front) continue; const R = e.K.h * .5 * e.size * pxAt(m.distanceTo(camera.position)) + 24, d = Math.hypot(s.x - x, s.y - y) / R; if (d < b) { b = d; best = e; } }
  if (best) { setTarget(best); cast('T'); return; } if (held) { cast('U'); return; }
  const lb = pickAt(x, y); if (lb) { grab(lb); return; }
  const dir = v3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(camera).sub(camera.position).normalize(), hp = propAtScreen(dir); if (hp) { setTarget(null); aimPt = hp; cast('T'); aimPt = null; return; }
  cast('G', rayGround(v3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(camera).sub(camera.position).normalize()));
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape') { if (game.mode === 'play') pause(); else if (game.mode === 'pause') resume(); return; }
  if (game.mode !== 'play') return; audio(); keys[e.code] = 1;
  if (/^Digit/.test(e.code)) { setSchool(SCHOOLS[(+e.code[5] + 9) % 10]); wheel(false); }
  if (e.code === 'KeyQ' || e.code === 'KeyE') turnSchool(e.code === 'KeyE' ? 1 : -1);
  if (e.code === 'KeyF') mount();
  if (e.code === 'KeyR') { setSchool('mine'); wheel(false); }
  if (e.code === 'Tab') { e.preventDefault(); const l = foes.filter(f => !f.dead); if (l.length) setTarget(l[(l.indexOf(target) + 1) % l.length]); }
});
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
pad.addEventListener('wheel', e => { if (game.mode === 'play' && Math.abs(e.deltaY) > 8 && time.value - wheelAt > .15) { wheelAt = time.value; turnSchool(e.deltaY > 0 ? 1 : -1); } }, { passive: true }); let wheelAt = 0;

// your palette first, then the ten schools, round and round
function turnSchool(d) { const l = ['mine', ...SCHOOLS]; setSchool(l[(l.indexOf(mine ? 'mine' : school) + d + 11) % 11]); }

// ---- school wheel: tap to open, or press, slide and let go
$('ring').innerHTML = `<button data-s="mine" class="hub" style="--x:0;--y:0;--k:#ffe3c2">${PALICON}<span></span></button>` + SCHOOLS.map((s, i) => { const a = i / 10 * TAU - Math.PI / 2; return `<button data-s="${s}" style="--x:${Math.cos(a).toFixed(3)};--y:${Math.sin(a).toFixed(3)};--k:${SCHOOL[s].c2}" aria-label="${SCHOOL[s].n}">${icon(s)}<span>${SCHOOL[s].n}</span></button>`; }).join('');
let wheelOpen = false, hold = 0;
let openedAt = 0;
function wheel(o) { wheelOpen = o; if (o) openedAt = performance.now(); $('wheel').hidden = !o; game.slow = o ? .1 : 1; if (o) { $('ring').querySelector('.hub span').textContent = pal().name; $('ring').querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.s === (mine ? 'mine' : school))); } }
const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-s]');
$('school').addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (wheelOpen) { wheel(false); hold = 0; return; } wheel(true); hold = performance.now(); $('school').setPointerCapture(e.pointerId); });
$('school').addEventListener('pointermove', e => { if (hold) { const b = under(e); $('ring').querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); } });
$('school').addEventListener('pointerup', e => { if (!hold) return; hold = 0; const b = under(e); if (b) { setSchool(b.dataset.s); wheel(false); } });
$('school').addEventListener('keydown', e => { if (e.key === 'Enter') wheel(!wheelOpen); });
// the tap that opened the wheel also arrives here as a click, so ignore that one
$('wheel').addEventListener('click', e => { if (performance.now() - openedAt < 300) return; const b = e.target.closest('[data-s]'); if (b) setSchool(b.dataset.s); wheel(false); });

// ---- overlay canvas: flick trails, damage numbers, health bars, lock ring, off-screen arrows
const ov = $('ov'), ox = ov.getContext('2d'), floats = [], trails = [];
function sizeOv() { const d = Math.min(devicePixelRatio || 1, 2); ov.width = innerWidth * d; ov.height = innerHeight * d; ox.setTransform(d, 0, 0, d, 0, 0); placeStick(); } addEventListener('resize', sizeOv); sizeOv();
function float(txt, p, col, size) { if (floats.length > 40) floats.shift(); floats.push({ txt, p, col, size, t: 0, dx: rand(-14, 14) }); }
function overlay(dt) {
  ox.clearRect(0, 0, innerWidth, innerHeight); const W = innerWidth, H = innerHeight, S = SCHOOL[school];
  if (game.mode === 'menu') return; if (game.roam) compass(H); ox.lineCap = ox.lineJoin = 'round'; ox.textAlign = 'center';
  for (const e of foes) if (!e.dead && e.born > .6) {
    const m = mid(e), s = screenOf(m), d = m.distanceTo(camera.position), px = pxAt(d);
    if (s.front && Math.abs(s.nx) < 1.05 && Math.abs(s.ny) < 1.1) {
      if ((e.hp < e.max || e === target) && !e.K.boss && !e.K.duel) { const w = clamp(px * 1.1, 26, 90), y = s.y - e.K.h * .5 * e.size * px - 14; ox.fillStyle = 'rgba(8,20,30,.6)'; ox.fillRect(s.x - w / 2 - 1, y - 1, w + 2, 6); ox.fillStyle = e === target ? S.c2 : '#ff8a6a'; ox.fillRect(s.x - w / 2, y, w * e.hp / e.max, 4); }
      if (e === target) { const R = clamp(e.K.h * .5 * e.size * px + 12, 24, 200); ox.strokeStyle = S.c2; ox.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const a = time.value * 1.1 + i * TAU / 4; ox.beginPath(); ox.arc(s.x, s.y, R, a, a + .9); ox.stroke(); } }
    } else if (d < 26 || e === target) { // where the danger is
      const a = angDiff(Math.atan2(e.x - player.pos.x, e.z - player.pos.z), Math.atan2(-Math.sin(yaw), -Math.cos(yaw))), x = W / 2 - Math.sin(a) * W * .4, y = H / 2 - Math.cos(a) * H * .3; ox.save(); ox.translate(x, y); ox.rotate(-a); ox.fillStyle = e.wind > 0 ? '#ff5a4a' : 'rgba(255,214,170,.75)'; ox.beginPath(); ox.moveTo(0, -9); ox.lineTo(7, 6); ox.lineTo(-7, 6); ox.fill(); ox.restore();
    }
  }
  if (!target) { ox.strokeStyle = 'rgba(255,255,255,.75)'; ox.lineWidth = 2; ox.beginPath(); ox.arc(W / 2, H / 2, 4, 0, TAU); ox.stroke(); }
  for (let i = hitFrom.length - 1; i >= 0; i--) { const h = hitFrom[i]; if ((h.t -= dt * 1.3) <= 0) { hitFrom.splice(i, 1); continue; } const a = -Math.PI / 2 - angDiff(h.a, Math.atan2(-Math.sin(yaw), -Math.cos(yaw))); ox.strokeStyle = `rgba(255,70,60,${h.t * .8})`; ox.lineWidth = 8; ox.beginPath(); ox.arc(W / 2, H / 2, Math.min(W, H) * .3, a - .28, a + .28); ox.stroke(); }
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; if (f.t > .95) { floats.splice(i, 1); continue; } const s = f.p ? screenOf(f.p) : { x: W / 2, y: H * .72, front: 1 }; if (!s.front) continue; const k = f.t / .95; ox.globalAlpha = 1 - k * k; ox.font = `700 ${f.size * (1 + .5 * Math.max(0, 1 - f.t * 7))}px Grenze,Georgia,serif`; ox.lineWidth = 4; ox.strokeStyle = 'rgba(6,18,30,.75)'; const x = s.x + f.dx * k, y = s.y - 46 * Math.sqrt(k); ox.strokeText(f.txt, x, y); ox.fillStyle = f.col; ox.fillText(f.txt, x, y); }
  ox.globalAlpha = 1; for (const p of touch.values()) if (p.mode === 'flick' || p.mode === 'draw') ribbon(p.path, 1, S);
  for (let i = trails.length - 1; i >= 0; i--) { const t = trails[i]; if ((t.t -= dt * 3) <= 0) { trails.splice(i, 1); continue; } ribbon(t.path, t.t, S); }
}
function ribbon(p, a, S) { if (p.length < 2) return; for (const [w, c, k] of [[20, S.c1, .28], [9, S.c1, .7], [3.5, '#fff', 1]]) { ox.globalAlpha = a * k; ox.strokeStyle = c; for (let i = 1; i < p.length; i++) { ox.lineWidth = w * (.3 + .7 * i / p.length); ox.beginPath(); ox.moveTo(...p[i - 1]); ox.lineTo(...p[i]); ox.stroke(); } } ox.globalAlpha = 1; }
let sayT = 0; function say(t, bad, sub = '') { const e = $('say'); e.innerHTML = sub ? `${t}<small>${sub}</small>` : t; e.className = bad ? 'bad on' : 'on'; sayT = 1.1; }
let bannerT = 0; function banner(a, b = '') { $('banner').innerHTML = `<b>${a}</b><span>${b}</span>`; $('banner').className = 'on'; bannerT = 2.6; }

// ---- waves
function startWave(n) {
  if (game.roam) return;
  if (game.duel) return startDuel(n);
  game.wave = n; game.rest = 0; hourTo = n - 1; const boss = n % 5 === 0, q = [];
  const count = boss ? 4 + n / 5 : Math.min(22, 4 + Math.round(n * 1.6)); const pool = ['gloom', 'gloom', ...(n > 1 ? ['bat', 'gloom'] : []), ...(n > 2 ? ['hexer', 'hexer'] : []), ...(n > 3 ? ['wraith', 'bat'] : []), ...(n > 5 ? ['brute', 'wraith', 'hexer'] : [])];
  for (let i = 0; i < count; i++) q.push(pick(pool)); if (n === 4) q.push('brute'); if (boss) q.unshift('king');
  game.queue = q; game.next = 1.8; banner(boss ? 'The Hollow King' : 'Wave ' + n, boss ? 'He shrugs off curses. Hit him hard.' : ['Dusk over the castle', 'The moon is up', 'Storm light', 'First dawn'][(n - 1) % 4]); tone(196, 196, 1.2, 'triangle', .2, .8); tone(294, 294, 1.4, 'triangle', .15, .8); if (n === 1) tips = 0;
}
function spawnNext() { const k = game.queue.shift(); let x, z, g = 0; do { const a = yaw + Math.PI + rand(-1.5, 1.5), r = rand(14, 24); x = player.pos.x + Math.sin(a) * r; z = player.pos.z + Math.cos(a) * r; } while ((Math.hypot(x, z) > 33 || z < -28) && g++ < 60); if (g > 59) { x = rand(-12, 12); z = rand(-12, 12); } spawnFoe(k, x, z); }
const BOONS = [
  ['Deep Well', '25 more mana.', () => { player.maxMana += 25; }], ['Quick Tides', 'Mana returns a quarter faster.', () => { player.regen *= 1.25; }], ['Oakheart', '30 more health, and a full heal.', () => { player.maxHp += 30; player.hp = player.maxHp; }],
  ['Sharp Mind', 'All spells hit 12% harder.', () => { game.power *= 1.12; }], ['Fleet Foot', 'Move 12% faster.', () => { player.speed *= 1.12; }], ['Red Thread', 'Heal 2 for every foe you fell.', () => { player.leech += 2; }],
  ...SCHOOLS.map(s => [SCHOOL[s].n + ' Mastery', `${SCHOOL[s].n} spells hit 35% harder.`, () => { game.mastery[s] = (game.mastery[s] || 1) * 1.35; }, s]),
];
function offerBoon() { const p = BOONS.filter(b => (!game.duel || b[0] !== 'Red Thread') && (!mine || !b[3] || GEST.some(g => spellAt(g)[0] === b[3]))).sort(() => Math.random() - .5).slice(0, 3); game.mode = 'boon'; wheel(false); $('boons').innerHTML = p.map((b, i) => `<button data-b="${i}">${icon(b[3] || school)}<b>${b[0]}</b><span>${b[1]}</span></button>`).join(''); $('boons').onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; p[b.dataset.b][2](); player.hp = Math.min(player.maxHp, player.hp + 25); show(null); game.mode = 'play'; startWave(game.wave + 1); tone(523, 784, .5, 'triangle', .2, .8); }; $('cleared').textContent = game.duel ? `${rivalOf(game.wave)[0]} yields` : game.roam ? `${roam.won} is free` : `Wave ${game.wave} cleared`; show('boon'); }

// ---- screens
function show(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; $('hud').classList.toggle('off', !!id); if (id) { touch.clear(); $('scrib').classList.remove('on'); stick.id = null; stick.x = stick.y = 0; placeStick(); } }
function clearField() { for (const e of foes) { scene.remove(e.m.root); e.m.mat.dispose(); if (e.frog) scene.remove(e.frog.root); } foes.length = 0; for (const a of allies) scene.remove(a.m.root); allies.length = 0; for (const s of shots) killMesh(s.mesh); shots.length = 0; for (const z of zones) z.t = 999, z.end = null; for (const w of walls) w.t = 999; for (const f of live) f.dead = 1; for (const o of orbs) if (o.m) killMesh(o.m); orbs.length = 0; waiting.length = 0; sprites.length = 0; target = null; }
function begin(from, duel = from?.duel, open = from?.roam) {
  game.duel = duel ? 1 : 0; game.roam = open ? 1 : 0;
  audio(); clearField(); if (open) enterLand(); else { leaveLand(); restoreWorld(); } Object.assign(game, { mode: 'play', score: 0, kills: 0, combos: 0, power: 1, mastery: {}, slow: 1, casts: 0 }); Object.assign(player, { hp: 100, maxHp: 100, mana: 100, maxMana: 100, regen: 10, speed: 5.4, leech: 0, fx: {}, vy: 0, up: 0 });
  if (from) { game.score = from.score; Object.assign(player, from.p); game.power = from.power; game.mastery = from.mastery; } player.pos.set(0, 1.7, 9); yaw = 0; pitch = .02; hurtK = 0; show(null); setSchool(!from || from.mine ? 'mine' : school); if (open) startRoam(); else startWave(from ? from.wave : 1);
}
function pause() { if (game.mode !== 'play') return; game.mode = 'pause'; wheel(false); $('pause').classList.toggle('land', !!game.roam); show('pause'); if (game.roam) { saveRoam(); drawMap(); } } function resume() { game.mode = 'play'; show(null); }
function over() { game.mode = 'over'; if (game.roam) return roamOver(); if (game.duel) return duelOver(); $('over').querySelector('h2').textContent = 'Your light goes out'; const best = store.get('best', { wave: 0, score: 0 }), nb = game.score > best.score; if (nb) store.set('best', { wave: game.wave, score: game.score }); $('result').innerHTML = `<dl><div><dt>Wave</dt><dd>${game.wave}</dd></div><div><dt>Score</dt><dd>${game.score.toLocaleString()}</dd></div><div><dt>Foes felled</dt><dd>${game.kills}</dd></div><div><dt>Combos</dt><dd>${game.combos}</dd></div></dl><p>${nb ? 'Your best run so far.' : `Your best is ${best.score.toLocaleString()}, on wave ${best.wave}.`} You have cast ${known.size} of the 100 spells.</p>`; tone(220, 55, 1.6, 'sawtooth', .15, .8); wheel(false); show('over'); }
function duelOver() { const won = game.wave - 1, old = store.get('duel', 0), nb = won > old; if (nb) store.set('duel', won); $('over').querySelector('h2').textContent = `${rivalOf(game.wave)[0]} wins`; $('result').innerHTML = `<dl><div><dt>Rivals beaten</dt><dd>${won}</dd></div><div><dt>Clashes and combos</dt><dd>${game.combos}</dd></div></dl><p>${nb ? 'Your longest winning run so far.' : old ? `Your longest winning run is ${old}.` : 'Tip: keep moving, and stun a rival who starts to mend.'}</p>`; tone(220, 55, 1.6, 'sawtooth', .15, .8); wheel(false); show('over'); }
function roamOver() { roam.stats = null; saveRoam(); roam.stats = store.get('roam', null); $('over').querySelector('h2').textContent = 'You fall'; $('result').innerHTML = `<dl><div><dt>Places freed</dt><dd>${roam.free.size} of ${toFree().length}</dd></div><div><dt>Foes felled</dt><dd>${game.kills}</dd></div></dl><p>You wake at the last safe place you stood. Everything you broke or freed stays as it is.</p>`; tone(220, 55, 1.6, 'sawtooth', .15, .8); wheel(false); show('over'); }
function toMenu() { clearField(); if (game.roam) { saveRoam(); roam.stats = store.get('roam', null); leaveLand(); game.roam = 0; } game.mode = 'menu'; hourTo = 0; menuInfo(); show('menu'); }
function menuInfo() { menuPal(); const b = store.get('best', null); const d = store.get('duel', 0); $('best').textContent = [b && `Best swarm: wave ${b.wave}, ${b.score.toLocaleString()} points.`, d && `Best duel run: ${d} beaten.`, (k => k && `${k.free.length} places freed in the open world.`)(store.get('roam', null)), known.size && `${known.size} of 100 spells cast.`].filter(Boolean).join(' '); }
let bookFrom = 'menu';
function book(s = school) { $('tabs').innerHTML = SCHOOLS.map(k => `<button data-k="${k}" aria-pressed="${k === s}" style="--k:${SCHOOL[k].c2}">${icon(k)}<span>${SCHOOL[k].n}</span></button>`).join(''); $('list').innerHTML = GEST.map(g => { const p = SPELLS[s][g]; return `<li class="${known.has(s + g) ? 'got' : ''}" style="--k:${SCHOOL[s].c2}"><i title="${GNAME[g]}">${gestIcon(g)}</i><div><b>${p[4]}</b><p><strong>${p[0]}.</strong> ${p[1]}</p><small>${GNAME[g]}. ${p[2]} mana${known.has(s + g) ? '. Cast' : ''}</small></div></li>`; }).join(''); $('count').textContent = `${known.size} of 100 cast`; $('list').scrollTop = 0; }
$('tabs').onclick = e => { const b = e.target.closest('[data-k]'); if (b) book(b.dataset.k); };
for (const b of document.querySelectorAll('[data-do]')) b.addEventListener('click', () => { audio(); ({ play: () => begin(null, 0), duel: () => begin(null, 1), roam: goRoam, again: () => begin(null, game.duel, game.roam), resume, menu: toMenu, pause, book: () => { bookFrom = game.mode === 'menu' ? 'menu' : 'pause'; book(); show('book'); }, back: () => { menuInfo(); show(bookFrom); }, pal: () => openPal(game.mode === 'menu' ? 'menu' : 'pause'), paldone: () => { saveName(); if (mine) setSchool('mine', false); menuInfo(); show(palFrom); }, unpick: () => show('pal'), palnew: newPal, shuffle: shufflePal, paldel: deletePal, sound: () => { snd.on = !snd.on; if (snd.out) snd.out.gain.value = snd.on ? .55 : 0; store.set('sound', snd.on); soundLabel(); } })[b.dataset.do](); });
// shaping the land takes a moment the first time, so say so before the work starts
function goRoam() { loadFolk(); if (LAND.h) return begin(null, 0, 1); banner('Shaping the land'); const b = document.querySelectorAll('[data-do=roam]'); b.forEach(x => { x.disabled = true; x.firstChild.textContent = 'Shaping the land'; }); setTimeout(() => { begin(null, 0, 1); b.forEach(x => { x.disabled = false; x.firstChild.textContent = 'Roam'; }); }, 60); }
const soundLabel = () => document.querySelectorAll('[data-do=sound]').forEach(b => { b.textContent = snd.on ? 'Sound on' : 'Sound off'; }); snd.on = store.get('sound', true); soundLabel();
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); snd.ctx?.suspend(); } else snd.ctx?.resume(); });

const TIPS = [['Swipe on the pad to cast', () => game.casts > 0], ['Tap a foe to lock on to it', () => target || game.kills > 1], ['Draw a circle on the pad for an area spell', () => [...known].some(k => k.endsWith('G')) || tipT > 9], ['Tap a loose rock to lift it, then swipe to throw', () => game.lifts > 0 || tipT > 9], ['Drag anywhere else to look around', () => tipT > 5], ['The round button opens every school, with your palette in the middle', () => !mine || tipT > 9]]; let tips = 99, tipT = 0;

// ---- frame
let last = performance.now(), slowN = 0, fastN = 0, avg = 16;
function frame(t) {
  requestAnimationFrame(frame); const raw = Math.min(.1, (t - last) / 1000 || .016); last = t; avg += (raw * 1000 - avg) * .05;
  if (avg > 27) { if (++slowN > 50 && quality > (avg > 36 ? .5 : .75)) { quality -= .14; slowN = 0; avg = 18; resize(); if (quality < .7) key.castShadow = false; } } else slowN = 0;
  tick(Math.min(.05, raw)); render();
}
function tick(raw) {
  const playing = game.mode === 'play', frozen = game.mode === 'pause' || game.mode === 'boon', dt = raw * (frozen ? .0 : game.mode === 'over' ? .3 : game.slow); time.value += frozen ? raw * .3 : dt;
  setHour(hourTo, 1 - Math.exp(-raw * .55)); stepEnv(time.value); plaza.material.opacity = (hourTo === 1 ? .12 : .08) + .04 * Math.sin(time.value * 1.5); candles.forEach((m, i) => { m.position.y = Math.sin(time.value * .7 + i * 2) * .16; });
  for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].t <= time.value && !frozen) { const w = waiting.splice(i, 1)[0]; w.f(); }
  const p = player;
  if (playing) {
    castT -= raw; p.mana = Math.min(p.maxMana, p.mana + p.regen * dt * (p.fx.cold ? .4 : 1)); for (const k in p.fx) if ((p.fx[k].t -= dt) <= 0) { delete p.fx[k]; }
    if (target && !target.dead && ![...touch.values()].some(q => q.mode === 'look')) { const m = mid(target), dx = m.x - p.pos.x, dz = m.z - p.pos.z, k = 1 - Math.exp(-raw * 5); yaw += angDiff(Math.atan2(-dx, -dz), yaw) * k; pitch += (clamp(Math.atan2(m.y - p.pos.y, Math.hypot(dx, dz)) - .03, -.7, .7) - pitch) * k; }
    if (keys.ArrowLeft) yaw += raw * 2.2; if (keys.ArrowRight) yaw -= raw * 2.2; if (keys.ArrowUp) pitch = Math.min(1.1, pitch + raw * 1.4); if (keys.ArrowDown) pitch = Math.max(-.9, pitch - raw * 1.4);
    if (game.roam) roamMove(dt, raw, moveVec(), p.speed * (p.fx.haste ? 1.55 : 1)); else {
    const m = moveVec(), sp = p.speed * (p.fx.haste ? 1.55 : 1), sy = Math.sin(yaw), cy = Math.cos(yaw); p.vx = lerp(p.vx || 0, (m[0] * cy + m[1] * sy) * sp, Math.min(1, dt * 11)); p.vz = lerp(p.vz || 0, (-m[0] * sy + m[1] * cy) * sp, Math.min(1, dt * 11));
    p.pos.x += p.vx * dt; p.pos.z += p.vz * dt; if (p.fx.dash) { p.pos.x += p.fx.dash.v.x * dt; p.pos.z += p.fx.dash.v.z * dt; puff('air', p.pos.clone().add(v3(0, -.8, 0)), 2, 1); } keepOut(p.pos, .45, ARENA);
    if (p.vy || p.up > 0) { p.up += p.vy * dt; p.vy -= 17 * dt; if (p.up <= 0) { p.up = 0; p.vy = 0; if (p.fx.slam) { delete p.fx.slam; burst(v3(p.pos.x, 0, p.pos.z), { sch: 'air', r: 5.5, dmg: 26, push: 14, lift: 6 }); } } }
    p.pos.y = groundH(p.pos.x, p.pos.z) + 1.7 + p.up;
    }
    if (game.roam) { stepRoam(dt, raw); if (roam.tips?.length) { tipT += raw; $('tip').textContent = roam.tips[0]; if (tipT > 7) { roam.tips.shift(); tipT = 0; } } else $('tip').textContent = ''; } else {
    // waves
    game.next -= dt; const alive = foes.filter(f => !f.dead).length; if (game.queue.length && game.next <= 0 && alive < 6 + Math.min(4, game.wave / 2)) { spawnNext(); game.next = rand(.7, 1.9) / (1 + game.wave * .05); }
    if (!game.queue.length && !foes.length && game.next < 0) { game.rest += dt; if (game.rest > 1.4) offerBoon(); }
    if (tips < TIPS.length) { tipT += raw; $('tip').textContent = foes.length ? TIPS[tips][0] : ''; if (foes.length && TIPS[tips][1]()) { tips++; tipT = 0; } } else $('tip').textContent = '';
    }
  }
  if (!frozen) { const fdt = dt * (p.fx.slowtime ? .22 : 1); stepFoes(fdt); stepAllies(dt); stepShots(dt); stepZones(dt); stepWalls(dt); stepOrbs(dt); stepFx(dt); stepSprites(dt); stepWorld(dt, raw); }
  stepLamps(raw); if (target?.dead) setTarget(null);
  // air: fireflies, petals, embers
  for (let i = 0; i < 2; i++) if (Math.random() < raw * 22 && !frozen) { const a = rand(TAU), r = rand(3, 20), q = v3(p.pos.x + Math.cos(a) * r, 0, p.pos.z + Math.sin(a) * r), y = groundH(q.x, q.z); i ? P(q.setY(y + rand(2, 6)), v3(rand(.4, 1.2), -.5, rand(.1, .6)), { type: 5, mode: 1, b: .9, col: pick(['#ffb48c', '#e8843c', '#ffd8c0']), size: .13, end: 1, life: 6, turb: 1.4 }) : P(q.setY(y + rand(.3, 2.4)), rndDir(.25), { col: pick(['#ffe08a', '#9fffd0']), size: .13, end: .6, life: 4, turb: 1.1, b: 2.6 }); }
  camera.position.copy(p.pos); const walk = Math.hypot(p.vx || 0, p.vz || 0) / 5; bob += raw * 9 * walk;
  if (game.mode === 'menu') { const a = time.value * .045; camera.position.set(Math.sin(a * .7) * 3, 2.3, 12); camera.rotation.set(.1, Math.sin(a) * .22, 0, 'YXZ'); player.pos.copy(camera.position); p.vx = p.vz = 0; }
  else { trauma = Math.max(0, trauma - raw * 1.7); const k = trauma * trauma * .06, u = time.value * 40; if (!calm) camera.position.y += Math.sin(bob * 2) * .035 * walk; camera.rotation.set(pitch + Math.sin(u) * k, yaw + Math.sin(u * 1.3) * k, Math.sin(u * .9) * k * .7 - moveVec()[0] * .012, 'YXZ'); }
  const kick = camera.userData.kick || 0; camera.userData.kick = kick * Math.exp(-raw * 7); const fov = (camera.aspect > 1 ? 62 : 80) + kick; if (Math.abs(fov - camera.fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  swing = Math.max(0, swing - raw * 3.4); const s = Math.sin(swing * Math.PI), [lx, ly] = lastDir, por = camera.aspect < 1; staff.visible = game.mode !== 'menu'; staff.position.set((por ? .1 : .2) + lx * s * .07 + Math.sin(bob) * .006 * walk, (por ? -.13 : -.125) - ly * s * .06 + Math.abs(Math.cos(bob)) * .008 * walk, -.42 - s * .08); staff.rotation.set(-.78 - s * .2 * (ly < 0 ? 1 : -1), 0, .3 - lx * s * .55);
  gem.rotation.y = time.value * 2; halo.scale.setScalar(.011 + s * .03 + Math.sin(time.value * 5) * .0015); camera.updateMatrixWorld(true);
  { // rack focus: your target first, else the nearest foe in view, else the middle distance
    let e = target && !target.dead ? target : null; if (!e) { let b = 26; const f = fwd(); for (const o of foes) if (!o.dead && o.born > .3) { const v = mid(o).sub(player.pos), L = v.length(); if (L < b && v.dot(f) / L > .8) { b = L; e = o; } } }
    if (game.roam && !e) { let b = 11; const f = fwd(); for (const o of folk) { const v = v3(o.x, o.y + 1.4, o.z).sub(player.pos), L = v.length(); if (L < b && v.dot(f) / L > .9) { b = L; lens.folk = L; } } if (b === 11) lens.folk = 0; }
    lens.to = game.mode === 'menu' ? 40 : e ? clamp(mid(e).distanceTo(player.pos), 1.6, 40) : game.roam ? Math.max(1.4, lens.folk || 34) : 14; lens.f = 1 / lerp(1 / lens.f, 1 / lens.to, 1 - Math.exp(-raw * 5)); }
  sky.position.copy(camera.position); const sd = skyU.uSunD.value; key.target.position.set(p.pos.x, LAND.on ? Math.max(landH(p.pos.x, p.pos.z), p.pos.y - 12) : 0, p.pos.z - 4); { const T = 40 / 2048; key.target.position.x = Math.round(key.target.position.x / T) * T; key.target.position.z = Math.round(key.target.position.z / T) * T; } key.position.copy(key.target.position).add(v3(sd.x, Math.max(sd.y, .36), sd.z).normalize().multiplyScalar(66)); grassU.uFeet.value.copy(p.pos); fill.target.position.copy(key.target.position); fill.position.copy(fill.target.position).add(v3(Math.sin(yaw) * 10 - Math.cos(yaw) * 7, 9, Math.cos(yaw) * 10 + Math.sin(yaw) * 7)); 
  hurtK = Math.max(0, hurtK - raw * 1.8); washC.multiplyScalar(Math.exp(-raw * 4)); const O = pOut.uniforms; O.hurt.value = hurtK; O.low.value = game.mode !== 'menu' && p.hp < 30 ? .25 + .1 * Math.sin(time.value * 5) : 0; O.wash.value.copy(washC);
  flushParticles(); flushSprites(); overlay(raw); hud(raw);
}
let bob = 0;
function stepOrbs(dt) { for (let i = orbs.length - 1; i >= 0; i--) { const o = orbs[i]; o.t += dt; if (!o.m) { o.m = fxMesh('orb', fxGeo.orb, ...(o.gold ? ['#ffa81a', '#fff0a0'] : ['#ff3a5a', '#ffd0c0'])); o.m.scale.setScalar(.14); scene.add(o.m); } const g = groundH(o.p.x, o.p.z) + .35; if (o.t < .7) { o.v.y -= 11 * dt; } else { const d = player.pos.clone().add(v3(0, -.5, 0)).sub(o.p); o.v.lerp(d.normalize().multiplyScalar(5 + o.t * 6), Math.min(1, dt * 6)); } o.p.addScaledVector(o.v, dt); if (o.p.y < g) { o.p.y = g; o.v.y = Math.abs(o.v.y) * .4; } o.m.position.copy(o.p); if (o.t > .7 && o.p.distanceTo(player.pos) < 1.3) { if (o.gold) { game.score += 25; player.mana = Math.min(player.maxMana, player.mana + 6); } else heal(o.hp); tone(880, 1320, .15, 'sine', .1); killMesh(o.m); orbs.splice(i, 1); } } }
let hudN = 0, seenKills = 0;
function hud(raw) {
  if (game.kills > seenKills && player.leech) heal((game.kills - seenKills) * player.leech); seenKills = game.kills;
  if ((sayT -= raw) < 0) $('say').className = ''; if ((bannerT -= raw) < 0) $('banner').className = ''; guideT -= raw; $('guide').className = guideT > 0 && game.mode === 'play' && !wheelOpen ? 'on' : '';
  if (hudN++ % 4) return; const p = player, s = p.fx.shield; $('hp').style.transform = `scaleX(${p.hp / p.maxHp})`; $('mp').style.transform = `scaleX(${p.mana / p.maxMana})`; $('sh').style.transform = `scaleX(${s ? s.hp / s.max : 0})`; $('hpn').textContent = Math.ceil(p.hp); $('mpn').textContent = Math.floor(p.mana);
  const left = game.queue.length + foes.filter(f => !f.dead).length; if (game.roam) { $('wave').textContent = roam.here?.n || 'The Wilds'; $('left').textContent = raid.p ? `${raid.left.length + raiders().length} raiders` : roam.act ? `${roam.queue.length + foes.filter(f => !f.dead).length} left` : `${roam.free.size} of ${toFree().length} freed`; $('score').textContent = game.score.toLocaleString(); } else $('wave').textContent = game.wave ? `${game.duel ? 'Duel' : 'Wave'} ${game.wave}` : ''; if (!game.roam) $('left').textContent = game.duel ? '' : left ? `${left} left` : 'Clear'; if (!game.roam) $('score').textContent = game.duel ? '' : game.score.toLocaleString();
  const b = foes.find(f => (f.K.boss || f.K.duel) && !f.dead); $('boss').hidden = !b || game.duel && bannerT > 0; if (b) $('bname').textContent = b.K.n, $('bhp').style.transform = `scaleX(${b.hp / b.max})`;
  const F = { cold: 'Drained', dome: 'Dome', hidden: 'Hidden', haste: 'Swift', slowtime: 'Time warp', thorns: 'Frost' }; $('buffs').textContent = Object.keys(F).filter(k => p.fx[k]).map(k => `${F[k]} ${Math.ceil(p.fx[k].t)}`).join('  ');
}
setSchool('mine', false); menuInfo(); show('menu'); $('load').remove();
const hot = window.claude?.hot; hot?.snapshot?.(() => ['play', 'pause', 'boon'].includes(game.mode) ? { wave: game.wave, duel: game.duel, roam: game.roam, score: game.score, power: game.power, mastery: game.mastery, school, mine, p: { hp: Math.max(40, player.hp), maxHp: player.maxHp, maxMana: player.maxMana, regen: player.regen, speed: player.speed, leech: player.leech } } : {});
const boot = d => { if (d && d.wave) { school = d.school; begin(d); pause(); } }; hot?.ready ? hot.ready(boot) : boot(hot?.data);
requestAnimationFrame(frame); linkCloud();
