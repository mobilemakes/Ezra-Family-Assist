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
ICON.build = 'M3 20h18M5 20v-7h6v7M11 13V8h6v12M14 4l4-2 2 4-4 2z';
ICON.god = 'M12 2l2.600 6.800L22 9.500l-5.600 4.800L18 21.500l-6-4-6 4 1.600-7.200L2 9.500l7.400-.7z';
ICON.elem = 'M12 2l10 10-10 10L2 12zM7 7l10 10M17 7L7 17';
const icon = s => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[s]}"/></svg>`;
const DIRV = { R: [1, 0], UR: [1, -1], U: [0, -1], UL: [-1, -1], L: [-1, 0], DL: [-1, 1], D: [0, 1], DR: [1, 1] }, ORDER = ['R', 'UR', 'U', 'UL', 'L', 'DL', 'D', 'DR'];
const gestIcon = g => g === 'T' ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.500"/><circle cx="12" cy="12" r="8.500"/></svg>' : g === 'G' ? '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="16" rx="9" ry="4"/><path d="M12 3v10M9 10l3 3 3-3"/></svg>' : `<svg viewBox="0 0 24 24" style="transform:rotate(${-ORDER.indexOf(g) * 45}deg)"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`;

// ---- you
function heal(n) { if (n <= 0) return; const h = Math.min(player.maxHp, player.hp + n); if (h > player.hp && n > 4) float('+' + Math.round(h - player.hp), null, '#9dffb0', 22); player.hp = h; }
function shield(sch, hp) { buff('shield', 20, { hp, max: hp, col: SCHOOL[sch].c2 }); puff(sch, player.pos.clone().add(v3(0, -.6, 0)), 30, 3, { spread: .8 }); sfx('up', .6); }
const buzz = s => { if (warm.on) return; try { window.Capacitor?.nativePromise?.('Haptics', 'impact', { style: s })?.catch?.(() => {}); } catch {} }; // small taps you can feel, in the iPhone app only
function hurtPlayer(d, by) {
  if (game.mode !== 'play' || player.fx.dash || player.fx.divine) return;
  if (player.fx.thorns && by && !by.dead) give(by, 'freeze', 2);
  const s = player.fx.shield; if (s) { const a = Math.min(s.hp, d); s.hp -= a; d -= a; if (s.hp <= 0) { delete player.fx.shield; sfx('break', .8); } if (d <= 0) { shake(.12); return; } }
  buzz('MEDIUM'); player.hp -= d; hurtK = Math.min(1, hurtK + .3 + d / 40); shake(.2 + d / 60); sfx('thud', .7, null, .12);
  if (by) hitFrom.push({ a: Math.atan2(by.x - player.pos.x, by.z - player.pos.z), t: 1 });
  if (player.hp <= 0) { player.hp = 0; over(); }
}
function setTarget(e) { if (target === e) return; target = e; pulled = 0; if (e) sfx('tap', .35); }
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
  if (game.mode !== 'play' || castT > 0) return; if (handsFull()) { castT = .2; buzz('MEDIUM'); throwAny(g); return; }
  const [sch, own] = spellAt(g), s = SPELLS[sch][own]; if (locked(sch)) { showShop(wareOf(sch)); return; } const t = target && !target.dead && g !== 'G' ? target : null;
  const cost = game.lastCost = isGod(sch) && !game.roam && !game.learn ? s[2] * 2.5 : sch === 'build' ? (standIn(own) || s)[2] : s[2];
  if (player.mana < cost) { say('Not enough mana', 1); sfx('nope', .7); return; }
  if (sch !== school) wear(sch);
  player.mana -= cost; castT = .2; lastDir = DIRV[g] || [0, -.5]; gesture(g, sch, s[2]); buzz(g === 'G' ? 'MEDIUM' : 'LIGHT'); castSound[school](); say(s[4], 0, s[0]); 
  const S = SCHOOL[school], tip = staffTip(); puff(school, tip, 9, 1.4, { size: .06, spread: .02 }); flash(tip, S.c1, 22, .3);
  // a palette can put any spell on any gesture: aim bolts at a tapped spot, and drop area spells where a tapped rock stands
  const a0 = aimPt; if (mine && !t) { if (pt && own !== 'G') aimPt = pt.clone().add(v3(0, 1, 0)); else if (!pt && aimPt) pt = v3(aimPt.x, groundH(aimPt.x, aimPt.z), aimPt.z); }
  s[3](context(t, pt)); aimPt = a0; lesson.cast = g; game.casts = (game.casts || 0) + 1;
  const id = sch + own; if (!known.has(id)) { known.add(id); store.set('known', [...known]); }
}
let swing = 0;
// ---- the cast gesture. The forearm turns about the elbow, which stays out of sight past the edge of the screen.
// A pose is [lift, turn left, tilt, twist of the forearm, wrist forward, then the elbow's own shift right, up, back].
const ELBOW = v3(.2, -.218, .278), armQ = new THREE.Quaternion(), armQ2 = new THREE.Quaternion(), armE = new THREE.Euler(), armX = v3(1, 0, 0);
function armPose(o) {
  const E = v3().copy(ELBOW).applyQuaternion(staff.quaternion).add(staff.position), f = staff.position.clone().sub(E).normalize(), R = armQ.setFromEuler(armE.set(o[0], o[1], o[2], 'YXZ')).multiply(armQ2.setFromAxisAngle(f, o[3]));
  staff.position.sub(E).applyQuaternion(R).add(E); staff.position.x += o[5]; staff.position.y += o[6]; staff.position.z += o[7]; staff.quaternion.premultiply(R).multiply(armQ2.setFromAxisAngle(armX, o[4]));
}
// Each gesture is a row of key poses: [when 0..1, how it gets there (0 eased, 1 gathering speed into the blow, 2 slowing out of it), pose]. Sideways ones are drawn sweeping left and mirrored for the right.
const SWISH = {
  T: [[.22, 0, .12, 0, -.05, 0, .4, 0, 0, .02], [.45, 1, -.08, .05, .05, 0, -.5, 0, 0, -.04], [.66, 2, 0, 0, 0, 0, .15], [1, 0]],
  G: [[.22, 0, .1, .3, -.35, .2, .3], [.42, 0, .12, .32, -.4, .25, .38], [.56, 1, 0, .2, -.2, 0, -.45, 0, 0, -.04], [.7, 2, .02, .1, -.1, 0, .1], [1, 0]],
  U: [[.18, 0, -.1, 0, .2, -.2, -.25], [.26, 0, -.12, 0, .22, -.22, -.28], [.4, 1, .35, .05, -.75, .1, .35], [.56, 2, .25, .03, -.6, .05, .2], [1, 0]],
  D: [[.18, 0, .35, 0, -.7, 0, .5], [.26, 0, .38, 0, -.75, 0, .58], [.4, 1, -.15, .1, .2, -.1, -.6, 0, 0, -.03], [.56, 2, -.05, .05, .1, 0, -.3], [1, 0]],
  S: [[.18, 0, .05, -.35, 0, .6, .1], [.26, 0, .06, -.4, 0, .68, .12], [.4, 1, 0, .45, 0, -.75, -.15], [.56, 2, 0, .3, 0, -.5, -.05], [1, 0]],
  US: [[.18, 0, -.05, -.3, .2, .4, -.1], [.26, 0, -.06, -.33, .22, .45, -.12], [.4, 1, .3, .35, -.6, -.5, .3], [.56, 2, .2, .25, -.45, -.35, .15], [1, 0]],
  DS: [[.18, 0, .35, -.3, -.6, .5, .4], [.26, 0, .38, -.33, -.65, .55, .45], [.4, 1, -.1, .4, .25, -.6, -.5], [.56, 2, -.03, .25, .12, -.4, -.2], [1, 0]],
}, GRAND = {
  T: [[.3, 0, .1, -.3, -.1, .3, .6, 0, 0, .05], [.45, 0, .12, -.33, -.12, .33, .68, 0, 0, .06], [.57, 1, 0, .3, 0, -.2, -.65, 0, 0, -.07], [.7, 2, 0, .2, 0, -.1, -.4, 0, 0, -.03], [1, 0]],
  G: [[.25, 0, .2, .35, -.6, .3, .3], [.6, 0, .25, .38, -.7, .35, .4], [.72, 1, 0, .25, -.2, 0, -.5, 0, 0, -.05], [.84, 2, .03, .12, -.1, 0, .1], [1, 0]],
  U: [[.2, 0, -.1, .1, .2, -.3, -.3], [.34, 0, -.12, .12, .22, -.35, -.35], [.5, 1, .38, .15, -.8, .2, .5], [.72, 0, .34, .12, -.72, .1, .35], [1, 0]],
  D: [[.3, 0, .4, .1, -.82, .1, .6], [.48, 0, .44, .12, -.88, .12, .7], [.6, 1, -.15, .15, .25, -.15, -.7, 0, 0, -.04], [.74, 2, -.05, .08, .12, 0, -.3], [1, 0]],
  S: [[.16, 0, 0, .3, 0, -.4, 0], [.36, 0, .08, -.45, -.1, .75, .15], [.46, 0, .09, -.48, -.11, .8, .17], [.6, 1, 0, .55, 0, -.9, -.2], [.74, 2, 0, .35, 0, -.55, -.05], [1, 0]],
  US: [[.16, 0, .2, .25, -.4, -.3, .2], [.36, 0, -.08, -.4, .22, .5, -.15], [.46, 0, -.09, -.43, .24, .55, -.17], [.6, 1, .4, .4, -.8, -.6, .4], [.76, 2, .3, .3, -.6, -.4, .2], [1, 0]],
  DS: [[.16, 0, -.05, .25, .15, -.3, -.2], [.36, 0, .45, -.35, -.85, .6, .5], [.46, 0, .48, -.38, -.9, .65, .56], [.6, 1, -.12, .45, .25, -.7, -.6, 0, 0, -.03], [.74, 2, -.04, .3, .12, -.45, -.25], [1, 0]],
}, OFFH = { // the other hand, for the greatest spells: where it waits and where the blow takes it. [x, y, z, three turns, how closed]
  T: [[-.17, -.2, -.3, -.2, 3.14, .3, .8], [-.12, -.07, -.5, -.75, 3.14, .25, 0]], G: [[-.15, -.1, -.44, -.45, 3.14, .3, 0], [-.14, -.11, -.38, -.25, 3.14, .3, 1]],
  U: [[-.15, -.26, -.4, -.5, 3.14, .2, .7], [-.17, .0, -.44, -.15, 3.14, .3, 0]], D: [[-.18, .03, -.42, -.3, 3.14, .3, 0], [-.15, -.14, -.42, -1, 3.14, .3, 1]],
  S: [[-.03, -.13, -.4, -.5, 3.14, -.2, .3], [-.25, -.1, -.44, -.6, 3.14, .7, 0]], US: [[-.14, -.22, -.4, -.3, 3.14, .3, .85], [-.19, -.03, -.45, -.5, 3.14, .4, 0]], DS: [[-.19, .01, -.43, -.4, 3.14, .4, 0], [-.12, -.18, -.4, -.8, 3.14, .2, .95]],
}, swish = { t: 9, T: 1, tr: null, k: 'T', amp: 1, mx: 1, tier: 1, at: .5, hit: 1, glow: 0, p: [0, 0, 0, 0, 0, 0, 0, 0], from: [0, 0, 0, 0, 0, 0, 0, 0], o: [0, -1, 0, 0, 0, 0, 0], of: [0, -1, 0, 0, 0, 0, 0], tip: v3(), tipOn: 0 };
// How grand: a tap is a flick of the wrist, a middling spell a full sweep, a costly one a slow wind-up and a hard blow, and the greatest spells the whole arm.
function gesture(g, sch, cost) {
  const W = swish, tier = isGod(sch) ? 4 : g === 'T' || cost < 8 ? 1 : cost < 20 ? 2 : 3, w = clamp((cost - 8) / 32, 0, 1), k = 'TGUD'.includes(g) ? g : g.length < 2 ? 'S' : g[0] + 'S';
  W.from = W.p.slice(); W.of = W.o.slice(); W.up = W.o[1] > -.45; W.t = 0; W.tier = tier; W.k = k; W.tr = (tier > 3 ? GRAND : SWISH)[k]; W.T = [.3, .48, .7, 1][tier - 1] + (tier === 3 ? .2 * w : 0); W.amp = ([.9, .75, .95, 1][tier - 1] + .25 * w * (tier < 4)) * (calm ? .5 : 1); W.mx = g.endsWith('R') ? -1 : 1; W.at = W.tr.find(k => k[1] === 1)[0]; W.hit = 0;
}
function stepOff(u, bl, tau) {
  const W = swish, o = W.o, on = false; /* the second hand is switched off: one wand hand reads better */ if (offHand === 0 || !on && !offHand?.g.visible) return; try { offHand = offHand || makeOffHand(); } catch (e) { offHand = 0; return; } if (!staff.visible) { offHand.g.visible = false; o[1] = -1; return; }
  if (on) { const [A, B] = OFFH[W.k], x = clamp((u - W.at + .14) / .14, 0, 1), e = x * x, hid = (W.up ? 0 : 1 - smooth(.03, .3, u)) + smooth(.8, 1, u), por = camera.aspect < 1; for (let j = 0; j < 7; j++) o[j] = lerp(W.of[j], lerp(A[j], B[j], e) * (por ? [.5, 1, 1.25][j] || 1 : 1) - (j === 1 ? hid * .45 + (por ? .07 : 0) : 0), bl); if (tau > 0) o[2] += Math.exp(-tau * 9) * Math.sin(tau * 26) * .012; }
  else { o[1] -= W.dt * 1.6; if (o[1] < -.6) { offHand.g.visible = false; o[1] = -1; return; } }
  const g = offHand.g; g.visible = true; g.position.set(o[0], o[1], o[2]); g.rotation.set(o[3], o[4], o[5]); curlHand(offHand.H, o[6]);
}
function stepSwish(raw) {
  const W = swish, K = W.tr, p = W.p; W.dt = raw; if (!K || W.t > W.T) { p.fill(0); W.glow *= Math.exp(-raw * 8); W.trail = 0; W.t += raw; stepOff(1, 1, 1); return; } W.t += raw;
  const u = Math.min(1, W.t / W.T); let i = 0; while (K[i][0] < u) i++; const b = K[i], a = i ? K[i - 1] : [0, 0], x = (u - a[0]) / (b[0] - a[0] || 1), e = b[1] === 1 ? x * x * (1.4 + x * -.4) : b[1] === 2 ? 1 - (1 - x) ** 2.5 : x * x * (3 - 2 * x), bl = smooth(0, .09, W.t);
  for (let j = 0; j < 8; j++) p[j] = lerp(W.from[j], (v => j === 1 ? (W.mx < 0 ? Math.max(-.28, -v) : v) * (camera.aspect < 1 ? .6 : 1) : v * (j === 3 ? W.mx : 1))(lerp(a[j + 2] || 0, b[j + 2] || 0, e) * W.amp), bl); // to the right the arm soon leaves the picture, so it turns less that way, and less either way on a tall screen
  const tau = W.t - W.at * W.T; W.glow = (tau < 0 ? .35 * (u / W.at) ** 2 : Math.exp(-tau * 7)) * W.tier / 4; W.trail = W.tier > 1 && b[1] === 1 || tau > 0 && tau < .07;
  if (tau > 0 && W.tier > 2) { const r = Math.exp(-tau * 9) * Math.sin(tau * 26) * (calm ? 0 : .1); p[4] += r; p[7] += r * .25; } // the blow jars the wrist
  stepOff(u, bl, tau);
  if (tau >= 0 && !W.hit) { W.hit = 1; if (W.tier > 2 && !calm) camera.userData.kick = Math.max(camera.userData.kick || 0, W.tier > 3 ? 4 : 2); }
}
const PALICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20L14.500 9.500M17 3l.9 2.600L20.500 6.500l-2.600.9L17 10l-.9-2.600-2.600-.9 2.600-.9zM8 4v3M6.500 5.500h3M19 14v3M17.500 15.500h3"/></svg>';
// The wand takes the colour of the school it is casting.
function wear(s) {
  school = s; const S = SCHOOL[s]; document.documentElement.style.setProperty('--c1', S.c1); document.documentElement.style.setProperty('--c2', S.c2);
  gemMat.color.set(S.c2).multiplyScalar(2.2); halo.material.uniforms.c1.value.set(S.c1); halo.material.uniforms.c2.value.set(S.c2); plaza.material.color.set(S.c1).multiplyScalar(1.5);
}
// 's' is a school, or 'mine' for your own palette.
function setSchool(s, show = true) {
  mine = s === 'mine'; wear(mine ? keyOf(inHand().s.T)[0] : s); $('school').innerHTML = mine ? PALICON : icon(s); $('school').title = mine ? inHand().name : SCHOOL[s].n; $('school').classList.toggle('mine', mine);
  drawPetals(); if (show && game.mode === 'play' && !(game.learn && lesson.i < 6)) { peek(2.4); sfx('up', .35); }
}

// ---- input: a thumb stick on the left, everything else reads as look, tap or flick
const keys = {}, touch = new Map(), stick = { id: null, x: 0, y: 0, cx: 0, cy: 0 }, pad = $('pad');
const stickHome = () => innerWidth > innerHeight ? [Math.max(92, innerWidth * .13), innerHeight - 104] : [78, innerHeight - 112];
// The spell button. Press it and your spells pop out all round; slide toward one and let go to cast it.
// Letting go in the middle casts the quick spell, or the area spell once the ring round the button has filled.
const FILL = .55, wand = { id: null, t: 0, g: 'T', x0: 0, y0: 0, peek: 0, named: 0 };
const wandHome = () => { const c = $('cast'), r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const onWand = (x, y) => { const [a, b] = wandHome(); return Math.hypot(x - a, y - b) < 54; };
const petal = g => { const [s, o] = spellAt(g), p = SPELLS[s][o]; return `<i style="--k:${p[6] || SCHOOL[s].c2}">${spellPic(s, o)}</i><span>${p[0]}</span>`; };
function drawPetals() { $('petals').innerHTML = ORDER.map((g, i) => { const [x, y] = DIRV[g], k = x && y ? .7071 : 1; return `<div data-g="${g}" style="--x:${(x * k).toFixed(3)};--y:${(y * k).toFixed(3)};--n:${i}">${petal(g)}</div>`; }).join(''); $('heart').innerHTML = petal('T'); }
function openWand(on) { $('cast').classList.toggle('open', on); if (!on) $('cast').classList.remove('names', 'held', 'full'); }
function pointWand(g) {
  if (wand.g === g && wand.said) return; wand.g = g; wand.said = 1; for (const d of $('petals').children) d.classList.toggle('sel', d.dataset.g === g); const [s, o] = spellAt(g), p = SPELLS[s][o]; if (g === 'T' || g === 'G') $('heart').innerHTML = petal(g); $('castname').textContent = p[0]; $('castname').style.color = p[6] || SCHOOL[s].c2; if (g !== 'T') { if (s !== school) wear(s); sfx('tap', .3); }
}
function pressWand(id, x, y) { drawPetals(); Object.assign(wand, { id, t: 0, x0: x, y0: y, said: 0, peek: 0 }); openWand(true); $('cast').classList.add('held'); pointWand('T'); }
function slideWand(x, y) { const dx = x - wand.x0, dy = y - wand.y0; pointWand(Math.hypot(dx, dy) > 24 ? ORDER[(Math.round(Math.atan2(-dy, dx) / (Math.PI / 4)) + 8) % 8] : wand.t > FILL ? 'G' : 'T'); }
function dropWand(cancel) { const g = wand.g; wand.id = null; openWand(false); if (!wheelOpen) game.slow = 1; if (!cancel) castStroke(g); }
function stepWand(raw) {
  if (wand.id === null) { if (wand.peek > 0 && (wand.peek -= raw) <= 0) openWand(false); return; } wand.t += raw; if (wand.t > .22) { $('cast').classList.add('names'); if (!wheelOpen) game.slow = .3; } // time runs slowly while you choose
  if (wand.t > FILL && wand.g === 'T') { pointWand('G'); $('cast').classList.add('full'); } else if (wand.g !== 'G') $('cast').classList.remove('full');
}
function peek(t) { if (wand.id !== null) return; drawPetals(); $('castname').textContent = ''; openWand(true); $('cast').classList.add('names'); wand.peek = t; }
function castStroke(g) {
  if (handsFull()) { cast(g); return; }
  if (g === 'T' && spellAt('T').join('') !== 'buildT' && (!target || target.dead)) { // nothing locked: take the nearest foe you can see
    const f = foes.filter(e => { if (e.dead || e.born < .3) return false; const s = screenOf(mid(e)); return s.front && Math.abs(s.nx) < 1; }).sort((a, b) => mid(a).distanceTo(player.pos) - mid(b).distanceTo(player.pos))[0]; if (f) setTarget(f); // and with no foe about, it flies where you look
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
  if (wand.id === null && onWand(x, y)) { p.mode = 'draw'; pressWand(ev.pointerId, x, y); return; }
  p.mouse = mouse;
  if (inZone && stick.id === null) { stick.id = ev.pointerId; p.mode = 'stick'; stick.cx = x; stick.cy = y; placeStick(); }
});
pad.addEventListener('pointermove', ev => {
  const p = touch.get(ev.pointerId); if (!p) return; const x = ev.clientX, y = ev.clientY, t = performance.now(), dx = x - p.x, dy = y - p.y, D = Math.hypot(x - p.x0, y - p.y0); p.far = Math.max(p.far, D);
  if (p.mode === 'stick') { let sx = (x - stick.cx) / 46, sy = (y - stick.cy) / 46; const L = Math.hypot(sx, sy); if (L > 1) { sx /= L; sy /= L; } stick.x = sx; stick.y = sy; placeStick(); return; }
  if (p.mode === 'draw') { slideWand(x, y); return; }
  if (!p.tm && D > 2) p.tm = t - 8;
  if (p.mode === 'new' && D > 14) { p.mode = p.mouse && D / Math.max(1, t - p.tm) > .5 ? 'flick' : 'look'; } // a finger here always looks; a quick mouse flick also casts
  if (p.mode === 'flick') { p.path.push([x, y]); if (t - p.tm > 480) p.mode = 'look'; }
  if (p.mode === 'look') { const k = .0062; yaw -= dx * k; pitch = clamp(pitch - dy * k * .8, -.9, 1.1); if (target) { pulled += Math.abs(dx); if (pulled > 110) setTarget(null); } }
  p.x = x; p.y = y;
});
function lift(ev) {
  const p = touch.get(ev.pointerId); if (!p) return; touch.delete(ev.pointerId); const held = performance.now() - p.t0;
  if (p.mode === 'stick') { stick.id = null; stick.x = stick.y = 0; placeStick(); if (p.far > 9 || held > 260) return; p.mode = 'new'; }
  if (p.mode === 'draw') { if (wand.id === ev.pointerId) dropWand(ev.type === 'pointercancel'); return; }
  if (ev.type === 'pointercancel') return;
  if (p.mode === 'new' && held < 500) tap(p.x0, p.y0, p.mouse);
  else if (p.mode === 'flick') { const dx = p.x - p.x0, dy = p.y - p.y0; if (Math.hypot(dx, dy) < 34) return; const a = Math.atan2(-dy, dx), g = ORDER[(Math.round(a / (Math.PI / 4)) + 8) % 8]; trails.push({ path: p.path, t: 1 }); cast(g); }
}
pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift); pad.addEventListener('contextmenu', e => e.preventDefault());
for (const t of ['touchstart', 'touchmove']) pad.addEventListener(t, e => e.preventDefault(), { passive: false });
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
const screenOf = p => { const v = p.clone().project(camera); return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight, front: v.z < 1, nx: v.x, ny: v.y }; };
const pxAt = d => innerHeight * .5 / Math.tan(camera.fov * Math.PI / 360) / Math.max(1, d);
// a finger tap only chooses: it works a puzzle piece, locks on to a foe or picks something up. Spells come from the red button alone.
// A mouse click still casts, as there is no thumb on the button.
function tap(x, y, mouse) {
  if (trial.on && tapTrial(x, y, mouse)) return;
  let best = null, b = 1; for (const e of foes) if (!e.dead && e.born > .3) { const m = mid(e), s = screenOf(m); if (!s.front) continue; const R = e.K.h * .5 * e.size * pxAt(m.distanceTo(camera.position)) + 24, d = Math.hypot(s.x - x, s.y - y) / R; if (d < b) { b = d; best = e; } }
  if (best) { lesson.tapped = 1; setTarget(best); if (mouse) cast('T'); return; } if (handsFull()) { cast('U'); return; }
  const lb = pickAt(x, y); if (lb) { grab(lb); return; }
  if (!mouse) return;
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
function wheel(o) { if (wheelOpen && !o) lesson.chose = 1; wheelOpen = o; if (o) openedAt = performance.now(); $('wheel').hidden = !o; game.slow = o ? .1 : 1; if (o) { $('wpals').hidden = game.learn === 1; $('wpals').innerHTML = pals().map(k => `<button data-p="${k}" aria-pressed="${mine && k === palId()}">${esc(recs[k].name)}</button>`).join(''); $('ring').querySelector('.hub span').textContent = inHand().name; $('ring').querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.s === (mine ? 'mine' : school))); } }
const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-s]');
$('school').addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (wheelOpen) { wheel(false); hold = 0; return; } wheel(true); hold = performance.now(); $('school').setPointerCapture(e.pointerId); });
$('school').addEventListener('pointermove', e => { if (hold) { const b = under(e); $('ring').querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); } });
$('school').addEventListener('pointerup', e => { if (!hold) return; hold = 0; const b = under(e); if (b) { setSchool(b.dataset.s); wheel(false); } });
$('school').addEventListener('keydown', e => { if (e.key === 'Enter') wheel(!wheelOpen); });
// the tap that opened the wheel also arrives here as a click, so ignore that one
$('wheel').addEventListener('click', e => { if (performance.now() - openedAt < 300) return; const q = e.target.closest('[data-p]'); if (q) { if (shut(q.dataset.p)) { showShop(q.dataset.p); return; } keep('choice', { pick: q.dataset.p }); setSchool('mine'); wheel(false); return; } if (e.target.closest('#wpals')) return; const b = e.target.closest('[data-s]'); if (b) setSchool(b.dataset.s); wheel(false); });

// ---- overlay canvas: flick trails, damage numbers, health bars, lock ring, off-screen arrows
const ov = $('ov'), ox = ov.getContext('2d'), floats = [], trails = [];
function sizeOv() { const d = Math.min(devicePixelRatio || 1, 2); ov.width = innerWidth * d; ov.height = innerHeight * d; ox.setTransform(d, 0, 0, d, 0, 0); placeStick(); } addEventListener('resize', sizeOv); sizeOv();
function float(txt, p, col, size) { if (floats.length > 40) floats.shift(); floats.push({ txt, p, col, size, t: 0, dx: rand(-14, 14) }); }
function overlay(dt) {
  ox.clearRect(0, 0, innerWidth, innerHeight); drawRush(ox, innerWidth, innerHeight, dt); const W = innerWidth, H = innerHeight, S = SCHOOL[school];
  if (game.mode === 'menu' || story.on) return; if (game.roam) { compass(H); pointers(W, H); } ox.lineCap = ox.lineJoin = 'round'; ox.textAlign = 'center';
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
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; if (f.t > .95) { floats.splice(i, 1); continue; } const s = f.p ? screenOf(f.p) : { x: W / 2, y: H * .72, front: 1 }; if (!s.front) continue; const k = f.t / .95; ox.globalAlpha = 1 - k * k; ox.font = `700 ${f.size * (1 + .5 * Math.max(0, 1 - f.t * 7))}px "Mountains of Christmas",Georgia,serif`; ox.lineWidth = 4; ox.strokeStyle = 'rgba(6,18,30,.75)'; const x = s.x + f.dx * k, y = s.y - 46 * Math.sqrt(k); ox.strokeText(f.txt, x, y); ox.fillStyle = f.col; ox.fillText(f.txt, x, y); }
  ox.globalAlpha = 1; for (const p of touch.values()) if (p.mode === 'flick' || p.mode === 'draw') ribbon(p.path, 1, S);
  for (let i = trails.length - 1; i >= 0; i--) { const t = trails[i]; if ((t.t -= dt * 3) <= 0) { trails.splice(i, 1); continue; } ribbon(t.path, t.t, S); }
}
function ribbon(p, a, S) { if (p.length < 2) return; for (const [w, c, k] of [[20, S.c1, .28], [9, S.c1, .7], [3.5, '#fff', 1]]) { ox.globalAlpha = a * k; ox.strokeStyle = c; for (let i = 1; i < p.length; i++) { ox.lineWidth = w * (.3 + .7 * i / p.length); ox.beginPath(); ox.moveTo(...p[i - 1]); ox.lineTo(...p[i]); ox.stroke(); } } ox.globalAlpha = 1; }
let sayT = 0; function say(t, bad, sub = '') { const e = $('say'); e.innerHTML = sub ? `${t}<small>${sub}</small>` : t; e.className = bad ? 'bad on' : 'on'; sayT = 1.1; }
let bannerT = 0; function banner(a, b = '') { $('banner').innerHTML = `<b>${a}</b><span>${b}</span>`; $('banner').className = 'on'; bannerT = 2.6; }

// ---- waves
function startWave(n) {
  if (game.roam || game.learn) return;
  if (game.duel) return startDuel(n);
  game.wave = n; game.rest = 0; hourTo = n - 1; const boss = n % 5 === 0, q = [];
  const count = boss ? 4 + n : Math.min(40, 4 + Math.round(n * 1.7)); const pool = ['gloom', 'gloom', ...(n > 1 ? ['bat', 'gloom'] : []), ...(n > 2 ? ['hexer', 'hexer'] : []), ...(n > 3 ? ['wraith', 'bat'] : []), ...(n > 5 ? ['brute', 'wraith', 'hexer'] : [])];
  for (let i = 0; i < count; i++) q.push(pick(pool)); if (n === 4) q.push('brute'); for (let i = 7; i < n; i += 3) q.push('brute'); if (boss) for (let i = 0; i < Math.min(4, n / 10 + .5 | 0 || 1); i++) q.unshift('king');
  game.queue = q; game.next = 1.8; banner(boss ? 'The Hollow King' : 'Wave ' + n, n === 6 ? 'Champions join them now. Look for the red giants' : n > 6 && !boss ? pick(['Stronger than the last', 'Faster than the last', 'More of them, and angrier']) : boss ? 'He shrugs off curses. Hit him hard.' : ['Dusk over the castle', 'The moon is up', 'Storm light', 'First dawn'][(n - 1) % 4]); sfx('horn', .6); if (n === 1) tips = 0;
}
function spawnNext() { const k = game.queue.shift(); let x, z, g = 0; do { const a = yaw + Math.PI + rand(-1.5, 1.5), r = rand(14, 24); x = player.pos.x + Math.sin(a) * r; z = player.pos.z + Math.cos(a) * r; } while ((Math.hypot(x, z) > 33 || z < -28) && g++ < 60); if (g > 59) { x = rand(-12, 12); z = rand(-12, 12); } spawnFoe(k, x, z); }
const BOONS = [
  ['Deep Well', '25 more mana.', () => { player.maxMana += 25; }], ['Quick Tides', 'Mana returns a quarter faster.', () => { player.regen *= 1.25; }], ['Oakheart', '30 more health, and a full heal.', () => { player.maxHp += 30; player.hp = player.maxHp; }],
  ['Sharp Mind', 'All spells hit 12% harder.', () => { game.power *= 1.12; }], ['Fleet Foot', 'Move 12% faster.', () => { player.speed *= 1.12; }], ['Red Thread', 'Heal 2 for every foe you fell.', () => { player.leech += 2; }],
  ...SCHOOLS.map(s => [SCHOOL[s].n + ' Mastery', `${SCHOOL[s].n} spells hit 35% harder.`, () => { game.mastery[s] = (game.mastery[s] || 1) * 1.35; }, s]),
];
function offerBoon() { const p = BOONS.filter(b => (!game.duel || b[0] !== 'Red Thread') && (!mine || !b[3] || GEST.some(g => spellAt(g)[0] === b[3]))).sort(() => Math.random() - .5).slice(0, 3); game.mode = 'boon'; wheel(false); $('boons').innerHTML = p.map((b, i) => `<button data-b="${i}">${icon(b[3] || school)}<b>${b[0]}</b><span>${b[1]}</span></button>`).join(''); $('boons').onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; p[b.dataset.b][2](); player.hp = Math.min(player.maxHp, player.hp + 25); show(null); game.mode = 'play'; startWave(game.wave + 1); sfx('win', .6); }; $('cleared').textContent = game.duel ? `${rivalOf(game.wave)[0]} yields` : game.roam ? roam.won.endsWith('!') ? roam.won : `${roam.won} is saved` : `Wave ${game.wave} cleared`; show('boon'); }

// ---- screens
function show(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; $('hud').classList.toggle('off', !!id); if (id) { touch.clear(); wand.id = null; wand.peek = 0; openWand(false); stick.id = null; stick.x = stick.y = 0; placeStick(); } }
function clearField() { calmGod(); for (const e of foes) { scene.remove(e.m.root); e.m.mat.dispose(); if (e.frog) scene.remove(e.frog.root); } foes.length = 0; for (const a of allies) scene.remove(a.m.root); allies.length = 0; for (const s of shots) killMesh(s.mesh); shots.length = 0; for (const z of zones) z.t = 999, z.end = null; for (const w of walls) w.t = 999; for (const f of live) f.dead = 1; for (const o of orbs) if (o.m) killMesh(o.m); orbs.length = 0; waiting.length = 0; sprites.length = 0; target = null; }
function begin(from, duel = from?.duel, open = from?.roam, learn = 0) {
  putBack();
  $('hud').classList.remove('learn');   game.learn = 0; $('lesson').hidden = true;
  game.duel = duel ? 1 : 0; game.roam = open ? 1 : 0;
  audio(); clearField(); leaveHall(); if (open) enterLand(); else { leaveLand(); restoreWorld(); if (duel) { enterHall(); if (typeof warmArena === 'function') warmArena(); /* js/warm.js: an arena of its own is made ready behind a curtain the first time */ } } Object.assign(game, { mode: 'play', score: 0, kills: 0, combos: 0, power: 1, mastery: {}, slow: 1, casts: 0 }); Object.assign(player, { shy: 0, hp: 100, maxHp: 100, mana: 100, maxMana: 100, regen: 10, speed: 5.4, leech: 0, fx: {}, vy: 0, up: 0 });
  if (from) { game.score = from.score; Object.assign(player, from.p); game.power = from.power; game.mastery = from.mastery; } player.pos.set(0, 1.7, 9); yaw = 0; pitch = .02; hurtK = 0; show(null); setSchool(!from || from.mine ? 'mine' : school); if (learn) return startLesson(); if (open) { startRoam(); if (!from && saga.ask) { const k = saga.ask; saga.ask = 0; openChapter(k); } else if (!from && (story.ask || !store.get('story', 0))) startStory(); else if (!from && (lesson.ask || !store.get('flown', 0))) startFlying(); story.ask = lesson.ask = 0; } else startWave(from ? from.wave : 1);
}
function pause() { if (game.mode !== 'play') return; unboost(); lesson.paused = 1; game.mode = 'pause'; wheel(false); $('pause').classList.toggle('land', !!game.roam); show('pause'); askClear(0); $('prog').textContent = game.roam ? '' : howFar(); if (game.roam) { saveRoam(); drawMap(); } } function resume() { putBack(); game.mode = 'play'; show(null); }
function over() { game.mode = 'over'; if (game.roam) return roamOver(); if (game.duel) return duelOver(); $('over').querySelector('h2').textContent = 'Your light goes out'; const best = store.get('best', { wave: 0, score: 0 }), nb = game.score > best.score; if (nb) store.set('best', { wave: game.wave, score: game.score }); $('result').innerHTML = `<dl><div><dt>Wave</dt><dd>${game.wave}</dd></div><div><dt>Score</dt><dd>${game.score.toLocaleString()}</dd></div><div><dt>Foes felled</dt><dd>${game.kills}</dd></div><div><dt>Combos</dt><dd>${game.combos}</dd></div></dl><p>${nb ? 'Your best run so far.' : `Your best is ${best.score.toLocaleString()}, on wave ${best.wave}.`} You have cast ${known.size} of the 130 spells.</p>`; sfx('lose', .8); wheel(false); show('over'); }
function duelOver() { const won = game.wave - 1, old = store.get('duel', 0), nb = won > old; if (nb) store.set('duel', won); $('over').querySelector('h2').textContent = `${rivalOf(game.wave)[0]} wins`; $('result').innerHTML = `<dl><div><dt>Rivals beaten</dt><dd>${won}</dd></div><div><dt>Clashes and combos</dt><dd>${game.combos}</dd></div></dl><p>${nb ? 'Your longest winning run so far.' : old ? `Your longest winning run is ${old}.` : 'Tip: keep moving, and stun a rival who starts to mend.'}</p>`; sfx('lose', .8); wheel(false); show('over'); }
function roamOver() { if (raid.siege) leftFire(raid.siege); roam.stats = null; saveRoam(); roam.stats = store.get('roam', null); $('over').querySelector('h2').textContent = 'You fall'; $('result').innerHTML = `<dl><div><dt>Towns saved</dt><dd>${roam.free.size} of ${toFree().length}</dd></div><div><dt>Foes felled</dt><dd>${game.kills}</dd></div></dl><p>You wake at the last safe place you stood. Everything you broke and every town you saved stays as it is.</p>`; sfx('lose', .8); wheel(false); show('over'); }
function toMenu() { clearField(); leaveHall(); if (game.roam) { saveRoam(); roam.stats = store.get('roam', null); leaveLand(); game.roam = 0; } clearLesson(); game.mode = 'menu'; hourTo = 0; menuInfo(); song('menu'); show('menu'); }
function menuInfo() { menuPal(); const fresh = !store.get('learned', 0); $('learn').classList.toggle('first', fresh); $('learn').textContent = 'Learn'; }
function howFar() { // your progress, on the pause screen: only what belongs to the mode you are in
  if (game.learn) return ''; if (game.duel) { const d = store.get('duel', 0); return `Rival ${game.wave}${d ? `. Your best run: ${d} beaten` : ''}`; }
  const b = store.get('best', null); return `Wave ${game.wave}${b ? `. Your best: wave ${b.wave}, ${b.score.toLocaleString()} points` : ''}`;
}
function book(s = school) { $('tabs').innerHTML = [...SCHOOLS, 'god', 'elem', 'build'].map(k => `<button data-k="${k}" aria-pressed="${k === s}" style="--k:${SCHOOL[k].c2}">${icon(k)}<span>${SCHOOL[k].n}</span></button>`).join(''); $('list').innerHTML = GEST.map(g => { const p = SPELLS[s][g]; return `<li class="${known.has(s + g) ? 'got' : ''}" style="--k:${SCHOOL[s].c2}"><i title="${GNAME[g]}">${SPELLS[s][g][5] ? spellPic(s, g) : gestIcon(g)}</i><div><b>${p[4]}</b><p><strong>${p[0]}.</strong> ${p[1]}</p><small>${SPELLS[s][g][5] ? 'Put it on any palette' : GNAME[g]}. ${p[2]} mana${known.has(s + g) ? '. Cast' : ''}</small></div></li>`; }).join(''); $('count').textContent = `${known.size} of 130 cast`; $('list').scrollTop = 0; }
$('tabs').onclick = e => { const b = e.target.closest('[data-k]'); if (b) book(b.dataset.k); };
for (const b of document.querySelectorAll('[data-do]')) b.addEventListener('click', () => { audio(); sfx('tap', .5); ({ learn: () => begin(null, 0, 0, 1), skip: () => game.learn === 2 ? endFlying() : endLesson(1), play: () => begin(null, 0), duel: () => begin(null, 1), roam: goRoam, again: () => begin(null, game.duel, game.roam), resume, menu: toMenu, pause, book: () => { book(); show('book'); }, back: () => { drawPal(); show('pal'); }, pal: () => openPal(game.mode === 'menu' ? 'menu' : 'pause'), paldone: () => { saveName(); if (mine) setSchool('mine', false); menuInfo(); show(palFrom); }, unpick: () => show('pal'), palnew: newPal, shuffle: shufflePal, paldel: deletePal, sound: () => { snd.on = !snd.on; store.set('sound', snd.on); soundLabel(); }, music: () => { snd.music = !snd.music; store.set('music', snd.music); soundLabel(); if (snd.music) song(songFor()); }, next: () => { snd.music || (snd.music = true, store.set('music', true), soundLabel()); song(songFor(), 1); }, set: () => { setFrom = game.mode === 'menu' ? 'menu' : 'pause'; show('set'); }, setdone: () => show(setFrom), story: () => { story.ask = 1; goRoam(); }, saga: () => { sagaFrom = game.mode === 'menu' ? 'menu' : 'pause'; drawSaga(); show('saga'); }, sagadone: () => show(sagaFrom), chgo: () => { show(null); game.mode = 'play'; const c = saga.card; c.k ? openTrial(c) : openChapter(c); }, chno: () => { show(null); game.mode = 'play'; notNow(); }, fly: () => { lesson.ask = 1; store.set('story', 1); goRoam(); } })[b.dataset.do](); });
// shaping the land takes a moment the first time, so say so before the work starts
function goRoam() { loadFolk(); if (snd.ctx && (story.ask || !store.get('story', 0))) loadStory('intro'); if (LAND.h) return begin(null, 0, 1); banner('Shaping the land'); const b = document.querySelectorAll('[data-do=roam]'); b.forEach(x => { x.disabled = true; x.firstChild.textContent = 'Shaping the land'; }); setTimeout(() => { begin(null, 0, 1); b.forEach(x => { x.disabled = false; x.firstChild.textContent = 'Roam'; }); }, 60); }
let setFrom = 'menu';
const soundLabel = () => { for (const [k, on] of [['sound', snd.on], ['music', snd.music]]) document.querySelectorAll(`[data-do=${k}]`).forEach(b => b.setAttribute('aria-checked', !!on)); volumes(); }; snd.on = store.get('sound', true); snd.music = store.get('music', true); soundLabel();
addEventListener('pointerup', () => { audio(); if (snd.music && !snd.now) song(songFor()); else if (snd.music && snd.el && snd.el.paused && !document.hidden) snd.el.play().catch(() => 0); }, true); // browsers only let music start after a touch
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); snd.el?.pause(); snd.ctx?.suspend(); } else { snd.ctx?.resume(); if (snd.music && snd.now) snd.el?.play().catch(() => 0); } });

// ---- the lesson: seven small things to try, one at a time, in the quiet of the courtyard
const lesson = { i: 0, t: 0, ok: 0 };
const coarse = matchMedia('(pointer:coarse)').matches;
const LESSON = [
  [coarse ? 'Push the left stick to walk' : 'Walk with W, A, S and D', 'Take a few steps.', () => lesson.walk > 4, 'stick'],
  ['Drag anywhere to look around', 'Turn until you have seen the courtyard.', () => lesson.turn > 1.4],
  ['Press the red button and let go', 'That casts your quick spell. Try it on the practice goblin.', () => lesson.cast === 'T', 'cast'],
  ['Press it and keep holding', 'Your spells pop out around it. Slide toward one, then let go.', () => ORDER.includes(lesson.cast), 'cast'],
  ['Now hold it without sliding', 'When the ring has filled, let go. That is your big area spell.', () => lesson.cast === 'G', 'cast'],
  ['Tap the goblin', 'You lock on to it, and every spell follows.', () => lesson.tapped, null],
  ['Open your spells at the top', 'Choose another kind of magic, or stay with your palette.', () => lesson.chose, 'school'],
];
// ---- the flying lesson, the first time you roam: spells, the broom, and where the menus are
const FLYING = [
  [...LESSON[0].slice(0, 1), 'Drag anywhere else to look around.', LESSON[0][2], 'stick'],
  ['Cast a spell: press the red button', 'Press and let go for a quick one.', () => lesson.cast === 'T', 'cast'],
  ['Now press it, slide, and let go', 'Eight more spells pop out around it. Pick any one.', () => ORDER.includes(lesson.cast), 'cast'],
  ['You can fly! Tap your broom', coarse ? 'It is the button marked Fly, on the right.' : 'Or press F.', () => roam.fly, 'broom'],
  [coarse ? 'Push the stick and look up' : 'Hold W and look up', 'You fly wherever you look. Climb above the roofs.', () => player.up > 14 || lesson.air > 70, 'stick'],
  ['Hold Boost to go faster', coarse ? 'Slide the same thumb to steer.' : 'Or hold Shift.', () => lesson.boost > .9, 'boost'],
  ['Tap the broom again to land', 'You float down softly, from any height.', () => !roam.fly && player.up < .4, 'broom'],
  ['More magic: tap the wand', 'Pick a school, or tap the middle to keep your own ten.', () => lesson.chose, 'school'],
  ['Last one: tap Pause', 'Your map, fast travel and Spellbook live there. Then keep playing.', () => lesson.paused, 'pausebtn'],
];
function startFlying() { game.learn = 2; lesson.list = FLYING; roam.tips = null; $('tip').textContent = ''; Object.assign(lesson, { i: store.get('learned', 0) > 1 ? 2 : -1, t: 0, ok: 0 }); $('lesson').hidden = false; $('hud').classList.add('learn'); wand.peek = 0; openWand(false); nextLesson(); }
function endFlying() { store.set('flown', 1); clearLesson(); raid.next = Math.max(raid.next, 60); const p = nextPlace(); banner(p ? 'Now save a town!' : 'Off you go!', p ? `${p.n} is the nearest. Follow the diamonds along the top.` : ''); bannerT = 5; }
function clearLesson() { $('hud').classList.remove('learn'); for (const e of document.querySelectorAll('.here')) e.classList.remove('here'); $('lesson').hidden = true; wheel(false); game.learn = 0; setSchool(mine ? 'mine' : school, false); }
function startLesson() { game.learn = 1; setSchool('mine', false); lesson.list = LESSON; game.queue = []; game.wave = 1; hourTo = 3; Object.assign(lesson, { i: -1, t: 0, ok: 0 }); tips = 99; $('tip').textContent = ''; $('lesson').hidden = false; $('hud').classList.add('learn'); wand.peek = 0; openWand(false); nextLesson(); }
function nextLesson() { const L = lesson.list[++lesson.i]; Object.assign(lesson, { paused: 0, boost: 0, air: 0, t: 0, ok: 0, walk: 0, turn: 0, cast: null, tapped: 0, chose: 0, yaw, x: player.pos.x, z: player.pos.z }); for (const e of document.querySelectorAll('.here')) e.classList.remove('here'); if (!L) return game.learn === 2 ? endFlying() : endLesson(); $('lesson').classList.remove('ok'); $('lt').textContent = L[0]; $('ls').textContent = L[1]; $('ldots').innerHTML = lesson.list.map((_, i) => `<i class="${i < lesson.i ? 'did' : i === lesson.i ? 'now' : ''}"></i>`).join(''); if (L[3]) $(L[3]).classList.add('here'); if (game.learn === 1 && lesson.i === 5) setTarget(null); }
function stepLesson(dt, raw) {
  player.mana = Math.max(player.mana, 60); divine(1); lesson.t += raw; lesson.walk += Math.min(.3, Math.hypot(player.pos.x - lesson.x, player.pos.z - lesson.z)); if (roam.was && roam.fly) lesson.boost += raw; if (roam.fly) lesson.air += Math.hypot(player.pos.x - lesson.x, player.pos.z - lesson.z); lesson.x = player.pos.x; lesson.z = player.pos.z; lesson.turn += Math.abs(angDiff(yaw, lesson.yaw)); lesson.yaw = yaw;
  if (game.learn === 2) { raid.next = Math.max(raid.next, 30); roam.wander = Math.max(roam.wander, 20); }
  if (game.learn === 1 && lesson.i > 1 && lesson.t > .3 && !foes.some(e => !e.dead) && !fields.length) { const a = yaw + Math.PI, x = player.pos.x + Math.sin(a) * 8, z = player.pos.z + Math.cos(a) * 8, e = spawnFoe('gloom', clamp(x, -22, 22), clamp(z, -20, 24)); e.K = { ...e.K, n: 'Practice goblin', sp: 0, dmg: 0 }; e.cd = 1e9; e.hp = e.max = 260; e.practice = 1; }
  if (game.learn === 1) for (const e of foes) { e.cd = 1e9; e.wind = 0; e.hp = Math.min(e.max, e.hp + raw * 60); }
  if (lesson.ok) { if ((lesson.ok -= raw) <= 0) nextLesson(); } else if (lesson.t > .5 && lesson.list[lesson.i][2]()) { lesson.ok = 1.1; $('lesson').classList.add('ok'); $('lt').textContent = pick(['Well done!', 'Wonderful!', 'Just like that!', 'You have it!']); $('ls').textContent = ''; sfx('win', .7); }
}
function endLesson(skip) { store.set('learned', skip ? 1 : 2); clearLesson(); if (skip) return toMenu(); game.mode = 'over'; clearField(); show('ready'); }

const TIPS = [['Press the spell button, slide to a spell, and let go', () => game.casts > 0], ['Tap a foe to lock on to it', () => target || game.kills > 1], ['Hold the spell button until its ring fills for an area spell', () => [...known].some(k => k.endsWith('G')) || tipT > 9], ['Tap a loose rock to lift it, then use the spell button to throw', () => game.lifts > 0 || tipT > 9], ['Drag anywhere else to look around', () => tipT > 5], ['The button at the top changes your spells', () => !mine || tipT > 9]]; let tips = 99, tipT = 0;

// ---- frame
let last = performance.now(), slowN = 0, backN = 0, topQ = 1, triedUp = 0, avg = 16;
function frame(t) {
  requestAnimationFrame(frame); if (warm.on) { last = t; return; } /* getting ready behind the loading screen or an arena's curtain (js/warm.js) */ const raw = Math.min(.1, (t - last) / 1000 || .016); last = t; avg += (raw * 1000 - avg) * .05;
  if (avg > 27) { if (++slowN > 50 && quality > (avg > 36 ? .5 : .75)) { quality -= .14; slowN = 0; avg = 18; resize(); if (quality < .7) setShadows(false); backN = 0; if (triedUp) { topQ = quality; triedUp = 0; } } } else { slowN = 0; backN = avg < 18.5 && quality < topQ ? backN + 1 : 0; if (backN > 600) { backN = 0; triedUp = 1; quality = Math.min(1, quality + .14); if (quality >= .7) setShadows(true); resize(); } } // a warm phone may slow for a moment: give the picture back once it is quick again
  tick(Math.min(.05, raw)); render();
}
const bars = { k: 0, el: null };
function tick(raw) {
  const playing = game.mode === 'play', frozen = game.mode === 'pause' || game.mode === 'boon', hit = impact.t > 0 && !frozen ? (impact.t -= raw, smooth(.03, .4, impact.t / impact.T) * smooth(1, .93, impact.t / impact.T)) : 0, dt = raw * (frozen ? .0 : game.mode === 'over' ? .3 : game.slow) * (1 - .94 * hit); time.value += frozen ? raw * .3 : dt;
  if (hit || bars.k) { camera.userData.kick = Math.min(camera.userData.kick || 0, -(camera.aspect < 1 ? 26 : 20) * hit); bars.k = hit; (bars.el ||= document.body.appendChild(Object.assign(document.createElement('div'), { style: 'position:fixed;inset:0;pointer-events:none;z-index:5;box-sizing:border-box;border:0 solid #000' }))).style.borderWidth = (hit * 9).toFixed(2) + 'vh 0'; trauma = Math.max(trauma, .25 * hit);
    const e = impact.e; if (e && !e.dead) impact.p = mid(e); const q = impact.p; if (hit && q) { const dx = q.x - camera.position.x, dz = q.z - camera.position.z, dy = q.y - camera.position.y; let a = Math.atan2(-dx, -dz) - yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < 1.2) { const k = 1 - Math.exp(-raw * 7 * hit); yaw += a * k; pitch += (clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1, 1) - pitch) * k; } } } // heavy impact: time all but stops and the eye closes in, then lets go
  setHour(hourTo, 1 - Math.exp(-raw * .55)); stepEnv(time.value); if (HALL.on) stepHall(raw); plaza.material.opacity = (hourTo === 1 ? .12 : .08) + .04 * Math.sin(time.value * 1.5); lanterns.forEach((m, i) => { m.position.y = Math.sin(time.value * .7 + i * 2) * .16; });
  for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].t <= time.value && !frozen) { const w = waiting.splice(i, 1)[0]; w.f(); }
  const p = player;
  if (story.on) stepStory(raw);
  if (playing) {
    castT -= raw; p.mana = Math.min(p.maxMana, p.mana + p.regen * dt * (p.fx.cold ? .4 : 1)); for (const k in p.fx) if ((p.fx[k].t -= dt) <= 0) { delete p.fx[k]; }
    if (target && !target.dead && ![...touch.values()].some(q => q.mode === 'look')) { const m = mid(target), dx = m.x - p.pos.x, dz = m.z - p.pos.z, k = 1 - Math.exp(-raw * 5); yaw += angDiff(Math.atan2(-dx, -dz), yaw) * k; pitch += (clamp(Math.atan2(m.y - p.pos.y, Math.hypot(dx, dz)) + (HALL.on ? .07 : -.03), -.7, .7) - pitch) * k; }
    if (keys.ArrowLeft) yaw += raw * 2.2; if (keys.ArrowRight) yaw -= raw * 2.2; if (keys.ArrowUp) pitch = Math.min(1.1, pitch + raw * 1.4); if (keys.ArrowDown) pitch = Math.max(-.9, pitch - raw * 1.4);
    if (game.roam) roamMove(dt, raw, moveVec(), p.speed * (p.fx.haste ? 1.55 : 1)); else if (roam.air) airMove(dt, raw, moveVec()); else {
    const m = moveVec(), sp = p.speed * (p.fx.haste ? 1.55 : 1), sy = Math.sin(yaw), cy = Math.cos(yaw); p.vx = lerp(p.vx || 0, (m[0] * cy + m[1] * sy) * sp, Math.min(1, dt * 11)); p.vz = lerp(p.vz || 0, (-m[0] * sy + m[1] * cy) * sp, Math.min(1, dt * 11));
    p.pos.x += p.vx * dt; p.pos.z += p.vz * dt; if (p.fx.dash) { p.pos.x += p.fx.dash.v.x * dt; p.pos.z += p.fx.dash.v.z * dt; puff('air', p.pos.clone().add(v3(0, -.8, 0)), 2, 1); } keepOut(p.pos, .45, ARENA);
    if (p.vy || p.up > 0) { p.up += p.vy * dt; p.vy -= 17 * dt; if (p.up <= 0) { p.up = 0; p.vy = 0; if (p.fx.slam) { delete p.fx.slam; burst(v3(p.pos.x, 0, p.pos.z), { sch: 'air', r: 5.5, dmg: 26, push: 14, lift: 6 }); } } }
    p.pos.y = groundH(p.pos.x, p.pos.z) + 1.7 + p.up; if (sea.on) p.pos.y = Math.max(p.pos.y, seaY + .68);
    }
    if (game.learn === 1) stepLesson(dt, raw); else if (game.roam) { stepSaga(dt, raw); stepRoam(dt, raw); if (game.learn) stepLesson(dt, raw); if (roam.tips?.length && !(bannerT > 0) && !trial.on) { tipT += raw; $('tip').textContent = roam.tips[0]; if (tipT > 7) { roam.tips.shift(); tipT = 0; } } else $('tip').textContent = ''; } else {
    // waves
    game.next -= dt; const alive = foes.filter(f => !f.dead).length; if (game.queue.length && game.next <= 0 && alive < 6 + Math.min(6, game.wave / 2)) { spawnNext(); game.next = rand(.7, 1.9) / (1 + game.wave * .09); }
    if (!game.queue.length && !foes.length && game.next < 0) { game.rest += dt; if (game.rest > 1.4) offerBoon(); }
    if (tips < TIPS.length) { tipT += raw; $('tip').textContent = foes.length ? TIPS[tips][0] : ''; if (foes.length && TIPS[tips][1]()) { tips++; tipT = 0; } } else $('tip').textContent = '';
    }
  }
  if (!frozen) { const fdt = dt * (p.fx.slowtime ? .22 : 1); stepBuilder(dt, raw); stepFoes(fdt); stepAllies(dt); stepShots(dt); stepZones(dt); stepWalls(dt); stepOrbs(dt); stepFx(dt); stepWisps(dt); stepSprites(dt); stepGod(dt, raw); stepElem(dt, raw); if (mending.length) stepMend(dt); stepWorld(dt, raw); }
  stepLamps(raw); if (target?.dead) setTarget(null);
  // it is always snowing a little
  if (!frozen && !HALL.on) for (let n = raw * (game.roam ? saga.snow : game.mode === 'menu' ? 60 : 85); n > 0; n--) if (n > 1 || Math.random() < n) { const a = rand(TAU), r = 1.5 + Math.sqrt(Math.random()) * 19, q = v3(p.pos.x + Math.cos(a) * r, 0, p.pos.z + Math.sin(a) * r); q.y = Math.max(groundH(q.x, q.z), p.pos.y - 2) + rand(2, 10); P(q, v3(rand(-.2, .9), rand(-1.5, -.8), rand(-.3, .5)), { type: 0, mode: 1, b: 1, col: '#ffffff', size: rand(.06, .14), end: 1, life: rand(4, 6), turb: .7 }); }
  camera.position.copy(p.pos); if (game.roam && playing) camera.position.y += roam.sink; stride = lerp(stride, roam.fly || p.up > .3 ? 0 : Math.min(1.5, Math.hypot(p.vx || 0, p.vz || 0) / 5), 1 - Math.exp(-raw * 8)); glide = lerp(glide, roam.fly ? 1 : 0, 1 - Math.exp(-raw * 3)); const walk = stride; bob += raw * 9 * walk; // footsteps only on the ground; on the broom, a slow sway
  if (game.mode === 'menu') { const a = time.value * .045; camera.position.set(Math.sin(a * .7) * 3, 2.3, 12); camera.rotation.set(.1, Math.sin(a) * .22, 0, 'YXZ'); player.pos.copy(camera.position); p.vx = p.vz = 0; }
  else { trauma = Math.max(0, trauma - raw * 1.7); const k = trauma * trauma * .06, u = time.value * 40; if (!calm) camera.position.y += Math.sin(bob * 2) * .035 * walk; camera.rotation.set(pitch + Math.sin(u) * k, yaw + Math.sin(u * 1.3) * k, Math.sin(u * .9) * k * .7 - (limb.bank = lerp(limb.bank, moveVec()[0] * .012 + (calm ? 0 : clamp(moveVec()[0] * .045 - limb.wy * .035, -.09, .09) * glide), 1 - Math.exp(-raw * 5))), 'YXZ'); }
  const kick = camera.userData.kick || 0; camera.userData.kick = kick * Math.exp(-raw * 7); const fov = (camera.aspect > 1 ? 62 : 80) + kick; if (Math.abs(fov - camera.fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  swing = Math.max(0, swing - raw * 3.4); const s = Math.sin(swing * Math.PI), [lx, ly] = lastDir, por = camera.aspect < 1; staff.visible = game.mode !== 'menu' && !story.on; stepHold(raw, walk); { const H = limb.p, q = 1 - s * .6; staff.position.set((por ? .1 : .2) + lx * s * .07 + H[0] * q, (por ? -.13 : -.125) - ly * s * .06 + H[1] * q, -.42 - s * .08 + H[2] * q); staff.rotation.set(-.78 - s * .2 * (ly < 0 ? 1 : -1) + H[3] * q, H[4] * q, .3 - lx * s * .55 + H[5] * q); stepSwish(raw); armPose(swish.p); }
  gem.rotation.y = time.value * 2; halo.scale.setScalar(.011 + s * .03 + swish.glow * .05 + Math.sin(time.value * 5) * .0015); camera.updateMatrixWorld(true);
  { const W = swish, tip = staffTip(), S = SCHOOL[school]; if (W.trail && W.tipOn && staff.visible) for (let i = 0, n = 2 + W.tier * 2; i < n; i++) P(v3().lerpVectors(W.tip, tip, (i + Math.random()) / n), rndDir(.05), { col: i % 3 ? S.c1 : S.c2, size: rand(.012, .02) * (2 + W.tier), life: rand(.25, .5), end: 0, b: 2.4, drag: 2 }); W.tip.copy(tip); W.tipOn = W.trail; } // the tip draws its path in sparks
  { // rack focus: your target first, else the nearest foe in view, else the middle distance
    let e = target && !target.dead ? target : null; if (!e) { let b = 26; const f = fwd(); for (const o of foes) if (!o.dead && o.born > .3) { const v = mid(o).sub(player.pos), L = v.length(); if (L < b && v.dot(f) / L > .8) { b = L; e = o; } } }
    if (game.roam && !e) { let b = 11; const f = fwd(); for (const o of folk) { const v = v3(o.x, o.y + 1.4, o.z).sub(player.pos), L = v.length(); if (L < b && v.dot(f) / L > .9) { b = L; lens.folk = L; } } if (b === 11) lens.folk = 0; }
    lens.to = game.mode === 'menu' ? 40 : story.on ? clamp(story.p ? (foes.length ? mid(foes[0]).distanceTo(player.pos) + 4 : Math.hypot(story.p.x - player.pos.x, story.p.z - player.pos.z)) : 60, 8, 90) : e ? clamp(mid(e).distanceTo(player.pos), 1.6, 40) : game.roam ? Math.max(1.4, lens.folk || (roam.fly ? 30 : 13)) : 14; lens.f = 1 / lerp(1 / lens.f, 1 / lens.to, 1 - Math.exp(-raw * 5)); }
  sky.position.copy(camera.position); const sd = skyU.uSunD.value; key.target.position.set(p.pos.x, LAND.on ? Math.max(landH(p.pos.x, p.pos.z), p.pos.y - 12) : 0, p.pos.z - 4); { const T = 40 / 2048; key.target.position.x = Math.round(key.target.position.x / T) * T; key.target.position.z = Math.round(key.target.position.z / T) * T; } key.position.copy(key.target.position).add(v3(sd.x, Math.max(sd.y, .36), sd.z).normalize().multiplyScalar(66)); grassU.uFeet.value.copy(p.pos); fill.target.position.copy(key.target.position); fill.position.copy(fill.target.position).add(v3(Math.sin(yaw) * 10 - Math.cos(yaw) * 7, 9, Math.cos(yaw) * 10 + Math.sin(yaw) * 7)); 
  hurtK = Math.max(0, hurtK - raw * 1.8); washC.multiplyScalar(Math.exp(-raw * 4)); const O = pOut.uniforms; O.hurt.value = hurtK; O.low.value = game.mode !== 'menu' && p.hp < 30 ? .25 + .1 * Math.sin(time.value * 5) : 0; O.wash.value.copy(washC);
  flushParticles(); flushSprites(); overlay(raw); hud(raw);
}
let bob = 0, stride = 0, glide = 0;
// The arm has weight: it hangs back when you turn, swings with each stride, breathes when you stand, and rides the air when you fly.
const limb = { s: [0, 0, 0, 0, 0, 0], v: [0, 0, 0, 0, 0, 0], p: [0, 0, 0, 0, 0, 0], y: 0, x: 0, wy: 0, wx: 0, vy: 0, bank: 0, step: 0 };
const drift = (t, a) => Math.sin(t * .83 + a) * .5 + Math.sin(t * 1.37 + a * 2.1) * .3 + Math.sin(t * 2.11 + a * 3.7) * .2;
function stepHold(raw, walk) {
  const p = player, t = time.value, m = calm ? .25 : 1, dt = Math.min(raw, .05); if (!dt) return; let dy = yaw - limb.y, dx = pitch - limb.x; limb.y = yaw; limb.x = pitch; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); if (Math.abs(dy) > .6) dy = 0; if (Math.abs(dx) > .6) dx = 0;
  const e = 1 - Math.exp(-dt * 14); limb.wy = lerp(limb.wy, clamp(dy / dt, -4, 4), e); limb.wx = lerp(limb.wx, clamp(dx / dt, -3, 3), e);
  const sy = Math.sin(yaw), cy = Math.cos(yaw), vx = p.vx || 0, vz = p.vz || 0, side = clamp(vx * cy - vz * sy, -16, 16), ahead = clamp(-vx * sy - vz * cy, -20, 26), vy = clamp(p.vy || 0, -12, 12), b = roam.boost || 0, g = glide, air = g ? 0 : clamp(vy, -9, 9);
  // where the arm wants to be: behind the turn, behind the push, tucked in at speed
  const T = [limb.wy * .015 - side * (.0022 + .0014 * g), -limb.wx * .012 - air * .004 - g * (.006 + .012 * b) - vy * .0016 * g, ahead * (g ? .0011 : .0016) + b * .022 * g, -limb.wx * .07 + air * .012 + vy * .010 * g + .05 * b * g, limb.wy * .075 - side * .006, limb.wy * .05 - side * (.012 + .002 * g)];
  if (g > .05) { const w = g * (.7 + .5 * b), u = t * (1 + .35 * b); T[0] += drift(u, 1) * .011 * w; T[1] += drift(u, 2) * .014 * w; T[2] += drift(u, 5) * .008 * w; T[3] += drift(u, 3) * .055 * w; T[4] += drift(u, 6) * .03 * w; T[5] += drift(u, 4) * .075 * w; }
  const K = [70, 62, 80, 60, 60, 52], C = [11.5, 10.5, 13, 9.5, 10, 8.5], n = dt > .02 ? 3 : 2, h = dt / n; for (let k = 0; k < n; k++) for (let i = 0; i < 6; i++) { limb.v[i] += ((T[i] * m - limb.s[i]) * K[i] - limb.v[i] * C[i]) * h; limb.s[i] += limb.v[i] * h; }
  // every footfall jolts the wrist a little; landing from a jump does so more
  const st = Math.floor(bob / Math.PI); if (st !== limb.step) { limb.step = st; if (walk > .15) { limb.v[1] -= .055 * walk * m * rand(.8, 1.2); limb.v[3] -= .22 * walk * m; limb.v[5] += (st % 2 ? .16 : -.16) * walk * m; } } if (limb.vy < -4 && vy > -1 && !g) { limb.v[1] -= Math.min(.5, -limb.vy * .045) * m; limb.v[3] -= .9 * m; } limb.vy = vy;
  // the stride itself: a lazy figure of eight with a rolling wrist, and breath underneath
  const w = walk * m, B = bob, i = (1 - Math.min(1, walk)) * (1 - g) * m, br = Math.sin(t * 1.45), o = [Math.sin(B) * .015 * w + drift(t * .7, 8) * .0025 * i, -Math.cos(B * 2 + .5) * .0075 * w + Math.sin(B) * .003 * w + br * .0032 * i, Math.sin(B + .9) * .010 * w, Math.cos(B * 2 + 1.1) * .028 * w + br * .010 * i, Math.sin(B - .4) * .030 * w + drift(t * .6, 9) * .010 * i, -Math.sin(B - .3) * .050 * w + drift(t * .55, 7) * .014 * i];
  for (let k = 0; k < 6; k++) limb.p[k] = limb.s[k] + o[k];
  const c = staff.userData.cloth, wind = .06 + .16 * Math.min(1, Math.hypot(ahead, side) / 14) * (.4 + .6 * g) + .12 * b * g; c.uSway.value.set(-limb.v[0] * .10, -limb.v[1] * .10 + .01, .02 + ahead * .0008); c.uWind.value.set(drift(t * 1.6, 3) * wind * .22, drift(t * 2, 5) * wind * .16, wind * .20);
}
function stepOrbs(dt) { for (let i = orbs.length - 1; i >= 0; i--) { const o = orbs[i]; o.t += dt; if (!o.m) { o.m = fxMesh('orb', fxGeo.orb, ...(o.gold ? ['#ffa81a', '#fff0a0'] : ['#ff3a5a', '#ffd0c0'])); o.m.scale.setScalar(.14); scene.add(o.m); } const g = groundH(o.p.x, o.p.z) + .35; if (o.t < .7) { o.v.y -= 11 * dt; } else { const d = player.pos.clone().add(v3(0, -.5, 0)).sub(o.p); o.v.lerp(d.normalize().multiplyScalar(5 + o.t * 6), Math.min(1, dt * 6)); } o.p.addScaledVector(o.v, dt); if (o.p.y < g) { o.p.y = g; o.v.y = Math.abs(o.v.y) * .4; } o.m.position.copy(o.p); if (o.t > .7 && o.p.distanceTo(player.pos) < 1.3) { if (o.gold) { game.score += 25; player.mana = Math.min(player.maxMana, player.mana + 6); } else heal(o.hp); sfx('gulp', .5); killMesh(o.m); orbs.splice(i, 1); } } }
let hudN = 0, seenKills = 0;
function hud(raw) {
  if (game.kills > seenKills && player.leech) heal((game.kills - seenKills) * player.leech); seenKills = game.kills;
  if ((sayT -= raw) < 0) $('say').className = ''; if ((bannerT -= raw) < 0) $('banner').className = ''; stepWand(raw); stepSound(raw);
  if (hudN++ % 4) return; const p = player, s = p.fx.shield; $('hp').style.transform = `scaleX(${p.hp / p.maxHp})`; $('mp').style.transform = `scaleX(${p.mana / p.maxMana})`; $('sh').style.transform = `scaleX(${s ? s.hp / s.max : 0})`; $('hpn').textContent = Math.ceil(p.hp); $('mpn').textContent = Math.floor(p.mana);
  const left = (game.roam ? roam.queue : game.queue).length + foes.filter(f => !f.dead).length; if (game.roam) { $('wave').textContent = roam.here?.n || (LAND.sky ? 'Above the clouds' : 'The Wilds'); const foe = raid.p ? `${raid.left.length + raiders().length} raiders` : roam.act ? `${left} ${left === 1 ? 'enemy' : 'enemies'} left${roam.act.down > .04 ? `, ${Math.floor(roam.act.down * 100)}% down` : ''}` : ''; const L = sagaLine(); $('left').innerHTML = L ? L[0] : `<b>${roam.free.size}</b> of ${toFree().length} towns saved`; $('score').textContent = L ? L[1] : foe; } else $('wave').textContent = game.wave ? `${game.duel ? 'Duel' : 'Wave'} ${game.wave}` : ''; if (!game.roam) $('left').textContent = game.duel ? '' : left ? `${left} left` : 'Clear'; if (!game.roam) $('score').textContent = game.duel ? '' : game.score.toLocaleString();
  const b = foes.find(f => (f.K.boss || f.K.duel) && !f.dead); $('boss').hidden = !b || game.duel && bannerT > 0; if (b) $('bname').textContent = b.K.n, $('bhp').style.transform = `scaleX(${b.hp / b.max})`;
  const F = { cold: 'Drained', dome: 'Dome', divine: 'Protected', hidden: 'Hidden', haste: 'Swift', slowtime: 'Time warp', thorns: 'Frost' }; $('buffs').textContent = Object.keys(F).filter(k => p.fx[k]).map(k => `${F[k]} ${Math.ceil(p.fx[k].t)}`).join('  ');
}
setSchool('mine', false); menuInfo(); show('menu'); /* the loading screen goes in assets.js, once the scripts after this one have drawn the opening screen */
const hot = window.claude?.hot; hot?.snapshot?.(() => ['play', 'pause', 'boon'].includes(game.mode) ? { wave: game.wave, duel: game.duel, roam: game.roam, score: game.score, power: game.power, mastery: game.mastery, school, mine, p: { hp: Math.max(40, player.hp), maxHp: player.maxHp, maxMana: player.maxMana, regen: player.regen, speed: player.speed, leech: player.leech } } : {});
const boot = d => { if (d && d.wave) { school = d.school; begin(d); pause(); } }; hot?.ready ? hot.ready(boot) : boot(hot?.data);
requestAnimationFrame(frame); linkCloud();
