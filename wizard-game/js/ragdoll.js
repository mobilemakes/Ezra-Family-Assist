// Bodies have weight. Whatever throws a creature about (a shove, a slam, a hand that swings it) is read from how its body actually moves:
// when it is flung faster than it could run, or is off the ground, it goes limp. The trunk tumbles the way it is travelling, arms and legs
// trail behind every change of speed on springs of their own, the head lolls, and on the ground it lies where it fell before it gets up.
const RAG = { limbs: [['spine_02', -.35, 0], ['neck_01', -.5, 0], ['head', -.5, 0], ['upperarm_l', -1.1, 1], ['upperarm_r', -1.1, -1], ['lowerarm_l', -.9, 0], ['lowerarm_r', -.9, 0], ['thigh_l', .9, .35], ['thigh_r', .9, -.35], ['calf_l', .8, 0], ['calf_r', .8, 0]], idx: {} },
  rq = [0, 1, 2, 3].map(() => new THREE.Quaternion()), rv = [0, 1, 2, 3, 4].map(() => new THREE.Vector3()), UPY = new THREE.Vector3(0, 1, 0);
function ragOf(m) {
  const n = ACTORS[m.rk]; if (!n) return null; const names = RAG.idx[n] ||= actorKit(n).j.bones.map(b => b[0]), head = m.bones[names.indexOf('head')];
  return m.rag = { k: 0, p: m.root.position.clone(), v: v3(), a: v3(), q: new THREE.Quaternion(), w: v3(), down: 0, y0: m.parts.body.position.y, h: actorKit(n).j.heads[names.indexOf('head')][1] * .55, air: 0,
    L: RAG.limbs.map(([nm, g, splay]) => ({ b: m.bones[names.indexOf(nm)], g, splay, s: v3(), sv: v3(), f: rand(.8, 1.25) })).filter(l => l.b), head };
}
function limp(m, kind, dead) {
  const R = m.rag || (m.rag !== null ? ragOf(m) : null); if (!R) { m.rag = null; return; }
  const dt = clamp(time.value - (R.t ?? time.value), 0, .05); R.t = time.value; if (dt < 1e-4) { if (R.k > .01) ragPose(m, R); return; }
  const p = m.root.position, v = rv[0].copy(p).sub(R.p).divideScalar(dt); R.p.copy(p); if (v.lengthSq() > 120 * 120) { v.set(0, 0, 0); R.v.set(0, 0, 0); } // put somewhere else, not thrown
  const a = rv[1].copy(v).sub(R.v).divideScalar(dt); R.v.copy(v); R.a.lerp(a, 1 - Math.exp(-dt * 18)); const vh = Math.hypot(v.x, v.z), up = p.y - m.hover - groundH(p.x, p.z) - (R.base = Math.min(R.base ?? 9, p.y - m.hover - groundH(p.x, p.z))), air = up > .45 || Math.abs(v.y) > 5;
  const want = dead ? 0 : Math.max(clamp((vh - 7.5) / 5, 0, 1), air ? 1 : 0); R.k += (want - R.k) * (1 - Math.exp(-dt * (want > R.k ? 16 : R.down > 0 ? .1 : 7))); R.air = air; R.g = (R.g || 0) + ((air ? 0 : 1) - (R.g || 0)) * (1 - Math.exp(-dt * 12));
  if (R.k < .01 && !R.down) { if (R.live) { R.live = 0; R.q.identity(); R.w.set(0, 0, 0); m.parts.body.quaternion.identity(); m.parts.body.position.set(0, R.y0, 0); for (const l of R.L) { l.s.set(0, 0, 0); l.sv.set(0, 0, 0); } } return; } R.live = 1;
  // the trunk: in the air it turns end over end the way it is going; on the ground it is thrown onto its back and lies there
  if (air) { const sp = Math.min(9, (vh + Math.abs(v.y) * .5) * .32), ax = rv[2].set(v.z, 0, -v.x); if (ax.lengthSq() < .01) ax.set(1, 0, 0); ax.normalize().multiplyScalar(sp); R.w.lerp(ax, 1 - Math.exp(-dt * 3)); R.down = .3; }
  else if (vh > 7 && R.k > .3) { const ax = rv[2].set(v.z, 0, -v.x).normalize(), cur = rv[3].set(0, 1, 0).applyQuaternion(R.q), tilt = Math.acos(clamp(cur.y, -1, 1)); R.w.lerp(ax.multiplyScalar(tilt < 1.35 ? 7 : 0), 1 - Math.exp(-dt * 10)); R.down = Math.max(R.down, .18); }
  else { R.w.multiplyScalar(Math.exp(-dt * 9)); if (R.down > 0) { R.down -= dt; const cur = rv[3].set(0, 1, 0).applyQuaternion(R.q), flat = rv[2].set(cur.x, 0, cur.z); if (flat.lengthSq() < .02) flat.set(1, 0, 0); flat.normalize(); const ax = rv[4].crossVectors(cur, flat), need = Math.acos(clamp(cur.dot(flat), -1, 1)); if (need > .02 && ax.lengthSq() > 1e-6) R.q.premultiply(rq[0].setFromAxisAngle(ax.normalize(), need * (1 - Math.exp(-dt * 12)))); } else R.q.slerp(rq[0].identity(), 1 - Math.exp(-dt * 11)); } // lie flat, then get up
  const wl = R.w.length(); if (wl > .01) R.q.premultiply(rq[0].setFromAxisAngle(rv[2].copy(R.w).divideScalar(wl), wl * dt)).normalize();
  // limbs: each is a weight on a spring, left behind by every change of speed and dragged by the air
  const drive = rv[2].copy(R.a).multiplyScalar(.012).addScaledVector(v, .02); drive.y *= .6; if (drive.lengthSq() > 2.2) drive.setLength(1.5);
  for (const l of R.L) { const K = 70 * l.f, C = 7; l.sv.addScaledVector(l.s, -K * dt).addScaledVector(l.sv, -C * dt).addScaledVector(drive, l.g * K * dt); l.s.addScaledVector(l.sv, dt); if (l.s.lengthSq() > 2.6) l.s.setLength(1.6); }
  ragPose(m, R);
}
function ragPose(m, R) { // lay the tumble and the swings over whatever the animation has just posed
  const k = R.down > 0 ? Math.max(R.k, Math.min(1, R.down * 3)) : R.k, body = m.parts.body, rw = m.root.getWorldQuaternion(rq[1]), c = rv[3].set(0, R.h, 0);
  body.quaternion.copy(rw).invert().multiply(rq[2].identity().slerp(R.q, Math.min(1, k * 1.5))).multiply(rw); body.position.copy(c).sub(rv[4].copy(c).applyQuaternion(body.quaternion)); body.position.y += R.y0 - (R.h - .24) * (1 - Math.abs(rv[4].set(0, 1, 0).applyQuaternion(R.q).y)) * Math.min(1, k * 1.5) * (R.g || 0); body.updateMatrixWorld(true); // on the ground it lies on the ground, not at the height of its middle
  const t = time.value; for (const l of R.L) { const pw = l.b.parent.getWorldQuaternion(rq[1]), s = l.s, ang = s.length() * k, ax = rv[4].set(s.z, 0, -s.x);
    if (ang > .004 && ax.lengthSq() > 1e-8) l.b.quaternion.premultiply(rq[2].copy(pw).invert().multiply(rq[3].setFromAxisAngle(ax.normalize(), ang)).multiply(pw));
    if (l.splay && R.air) { const fw = rv[4].set(0, 0, 1).applyQuaternion(m.root.getWorldQuaternion(rq[3])); l.b.quaternion.premultiply(rq[2].copy(pw).invert().multiply(rq[3].setFromAxisAngle(fw, l.splay * k * (.55 + .35 * Math.sin(t * 9 * l.f + l.splay * 3)))).multiply(pw)); } }
}
{ const pose = poseActor, make = makeActor; poseActor = function (m, t, speed, strike, kind, size, dead) { pose(m, t, speed, strike, kind, size, dead); if (m.rk) limp(m, kind, dead); }; makeActor = function (kind) { const m = make(kind); m.rk = kind; return m; }; }
