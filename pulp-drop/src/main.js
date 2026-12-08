import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sliceData, volumeCentroid, translateData, dataToGeometry, hullPoints } from './slicer.js';
import { FRUITS, ICE, fruitById, fruitMaterials, fruitMaterial, makeFruitData, makeIceData, makeDecor } from './fruits.js';
import { makeLevel, MODS } from './levels.js';
import { Sfx } from './audio.js';
import { Droplets, Trail } from './fx.js';

const $ = (id) => document.getElementById(id);
const sfx = new Sfx();

// ---------- persistence ----------
const SAVE_KEY = 'pulpdrop.v1';
let save = { level: 1, stars: {} };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.level) save = { level: s.level, stars: s.stars || {}, muted: !!s.muted }; } catch {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };
sfx.muted = !!save.muted;

// ---------- renderer / scene ----------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d5a55');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
const camBase = new THREE.Vector3(), camLook = new THREE.Vector3();
let shake = 0;

scene.add(new THREE.HemisphereLight('#fff1dc', '#2d5f59', 1.1));
const sun = new THREE.DirectionalLight('#fff3e0', 2.4);
sun.position.set(4, 10, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 12, bottom: -7, near: 1, far: 40 });
sun.shadow.bias = -0.0015;
scene.add(sun);
const rim = new THREE.DirectionalLight('#9fe8ff', 0.7);
rim.position.set(-6, 4, -4);
scene.add(rim);

// ---------- procedural textures ----------
function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}
const woodTex = (base, dark) => canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(${dark},${0.06 + Math.random() * 0.12})`; g.lineWidth = 1 + Math.random() * 3;
    const y = Math.random() * h; g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 4 + (Math.random() - 0.5) * 2);
    g.stroke();
  }
  g.fillStyle = `rgba(${dark},0.5)`;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 10, 5, 0, 0, 7); g.fill(); }
  g.fillStyle = `rgba(${dark},0.35)`; g.fillRect(0, 0, w, 3); g.fillRect(0, h / 2, w, 3);
});
const tileTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, w, h);
  const n = 4, s = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const k = Math.random() * 18 - 9;
    const grd = g.createLinearGradient(i * s, j * s, i * s + s, j * s + s);
    grd.addColorStop(0, `hsl(${172 + k * 0.3},48%,${44 + k * 0.4}%)`); grd.addColorStop(1, `hsl(${174 + k * 0.3},52%,${36 + k * 0.4}%)`);
    g.fillStyle = grd; g.beginPath(); g.roundRect(i * s + 5, j * s + 5, s - 10, s - 10, 10); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.roundRect(i * s + 12, j * s + 10, s * 0.45, 9, 5); g.fill();
  }
}, [10, 8]);
const mats = {
  wall: new THREE.MeshStandardMaterial({ map: woodTex('#c98445', '90,45,15'), roughness: 0.7 }),
  back: new THREE.MeshStandardMaterial({ map: woodTex('#e9a24f', '120,60,10'), roughness: 0.75, color: '#ffd6a0' }),
  trim: new THREE.MeshStandardMaterial({ color: '#ffe2b0', roughness: 0.6 }),
  counter: new THREE.MeshStandardMaterial({ map: woodTex('#8a4f24', '50,20,5'), roughness: 0.6 }),
  tile: new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.4 }),
  brass: new THREE.MeshStandardMaterial({ color: '#d9a640', metalness: 0.8, roughness: 0.3 }),
  steel: new THREE.MeshStandardMaterial({ color: '#c8d4dc', metalness: 0.85, roughness: 0.25 }),
  honey: new THREE.MeshStandardMaterial({ color: '#f2a516', roughness: 0.15, transparent: true, opacity: 0.75 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#dff6ff', roughness: 0.05, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
  glassRim: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, transparent: true, opacity: 0.55 }),
  liquid: new THREE.MeshStandardMaterial({ color: '#ff9a1f', roughness: 0.15, transparent: true, opacity: 0.9 }),
  bomb: new THREE.MeshStandardMaterial({ color: '#1d1f2b', roughness: 0.3, metalness: 0.4, emissive: new THREE.Color('#ff2a10'), emissiveIntensity: 0 }),
  fuse: new THREE.MeshStandardMaterial({ color: '#d8c39a', roughness: 0.9 }),
  spark: new THREE.MeshBasicMaterial({ color: '#ffdd55' }),
};
mats.wall.map.repeat.set(1, 0.5);
mats.hazard = new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex(256, 32, (g, w, h) => {
  g.fillStyle = '#ffc61a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1f2b';
  for (let x = -h; x < w + h; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x + 16 - h, h); g.lineTo(x - h, h); g.fill(); }
}) });

// Static room: tiled wall + counter. Built once.
const room = new THREE.Group();
const wallPlane = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), mats.tile);
wallPlane.position.set(0, 6, -4.2); wallPlane.receiveShadow = true; room.add(wallPlane);
const counter = new THREE.Mesh(new THREE.BoxGeometry(60, 0.6, 9), mats.counter);
counter.receiveShadow = true; room.add(counter);
const counterLip = new THREE.Mesh(new THREE.BoxGeometry(60, 0.18, 0.3), mats.trim);
room.add(counterLip);
scene.add(room);

const droplets = new Droplets(scene);
const trail = new Trail($('trail'));

// ---------- level state ----------
const G = -18;
let RAPIER_READY = false;
let world = null;
let level = null;
let L = null; // derived layout numbers
const levelGroup = new THREE.Group(); scene.add(levelGroup);
let pieces = [];
let kinematics = [];
let state = 'loading';
let moves = 0, timeLeft = 0, juiced = 0, totalVol = 1, juiceColor = new THREE.Color('#ff9a1f');
let colorWeight = 0, lastActivity = 0, outAt = 0, simTime = 0, goldBonus = new Set();
let liquid = null, targetRing = null;

function clearLevel() {
  for (const p of pieces) disposePiece(p);
  pieces = [];
  kinematics = [];
  levelGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  levelGroup.clear();
  droplets.clear();
  if (world) { world.free(); world = null; }
}

function fixedBox(hx, hy, hz, x, y, z, rotZ = 0, friction = 0.4, mesh = null, combineMax = false) {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rotZ);
  const b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z).setRotation(q));
  const cd = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setFriction(friction).setRestitution(0.1);
  if (combineMax) cd.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Max);
  world.createCollider(cd, b);
  if (mesh) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), mesh);
    m.position.set(x, y, z); m.quaternion.copy(q); m.castShadow = m.receiveShadow = true;
    levelGroup.add(m);
    return m;
  }
  return null;
}

function cylZ(r, hz, x, y, kind = 'fixed', matl = mats.brass) {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const b = world.createRigidBody((kind === 'fixed' ? RAPIER.RigidBodyDesc.fixed() : RAPIER.RigidBodyDesc.kinematicPositionBased()).setTranslation(x, y, 0).setRotation(q));
  world.createCollider(RAPIER.ColliderDesc.cylinder(hz, r).setFriction(0.3).setRestitution(0.3), b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hz * 2, 20), matl);
  m.position.set(x, y, 0); m.quaternion.copy(q); m.castShadow = m.receiveShadow = true;
  levelGroup.add(m);
  return { b, m };
}

function buildLevel(n) {
  clearLevel();
  level = makeLevel(n);
  world = new RAPIER.World({ x: 0, y: G, z: 0 });
  world.timestep = 1 / 60;
  if (world.integrationParameters && 'numSolverIterations' in world.integrationParameters) world.integrationParameters.numSolverIterations = 6;

  const has = (m) => level.mods.includes(m);
  const split = has('split');
  const postR = 0.24;
  const g = level.gap;
  const opening = split ? g * 2 + postR * 2 : g; // edge-to-edge opening
  let maxR = 0;
  for (const f of level.fruits) maxR = Math.max(maxR, Math.max(...fruitById(f.id).radii) * f.scale);
  const iceH = g * 0.62 + 0.12;
  maxR = Math.max(maxR, iceH * 1.3);
  const theta = level.angle;
  const Wt = Math.max(maxR * 1.3 + opening / 2, 2.4);
  const len = (Wt - opening / 2) / Math.cos(theta);
  const H = len * Math.sin(theta);
  const D = maxR * 2 + 0.35;
  const T = 0.36;
  const jarR = Math.max(opening / 2 + 0.75, 1.75);
  const jarTop = -0.55, jarBottom = -3.9;
  const paddle = has('paddle');
  const juiceY = paddle ? -2.9 : -1.9;
  L = { g, opening, theta, Wt, len, H, D, T, jarR, jarTop, jarBottom, juiceY, maxR };

  const honey = has('honey');
  const wallFric = honey ? 2.4 : 0.22;
  // Funnel walls
  for (const s of [-1, 1]) {
    const ex = s * opening / 2;
    const dx = s * Math.cos(theta), dy = Math.sin(theta);
    const nx = -s * Math.sin(theta), ny = Math.cos(theta);
    const cx = ex + dx * len / 2 - nx * T / 2, cy = dy * len / 2 - ny * T / 2;
    const rot = s < 0 ? Math.PI - theta : theta;
    fixedBox(len / 2, T / 2, D / 2 + 0.25, cx, cy, 0, rot, wallFric, mats.wall, honey);
    // trim on the front edge
    const trim = new THREE.Mesh(new THREE.BoxGeometry(len, T + 0.06, 0.12), mats.trim);
    trim.position.set(cx, cy, D / 2 + 0.28); trim.rotation.z = rot; levelGroup.add(trim);
    if (honey) {
      const hm = new THREE.Mesh(new THREE.BoxGeometry(len * 0.96, 0.06, D + 0.3), mats.honey);
      hm.position.set(cx + nx * (T / 2 + 0.02), cy + ny * (T / 2 + 0.02), 0); hm.rotation.z = rot; levelGroup.add(hm);
      for (let i = 0; i < 4; i++) {
        const drip = new THREE.Mesh(new THREE.SphereGeometry(0.07 + Math.random() * 0.05, 10, 8), mats.honey);
        const t = 0.2 + Math.random() * 0.7;
        drip.position.set(ex + dx * len * t + nx * 0.2, dy * len * t + ny * 0.12, D / 2 + 0.2);
        drip.scale.y = 1.8; levelGroup.add(drip);
      }
    }
    // side posts + tall invisible guard
    fixedBox(T / 2, 0.8, D / 2 + 0.25, s * (Wt + T / 2), H + 0.6, 0, 0, 0.4, mats.wall);
    fixedBox(T / 2, 4, D / 2 + 0.25, s * (Wt + T / 2), H + 5.4, 0, 0, 0.4);
  }
  // Glass front and back
  const zw = D / 2 + 0.15;
  for (const s of [-1, 1]) fixedBox(Wt + 1, (H + 9.6 - jarBottom) / 2, 0.15, 0, (H + 9.6 + jarBottom) / 2, s * zw, 0, 0.2);
  // Back board, shaped like the funnel
  const sh = new THREE.Shape();
  sh.moveTo(-opening / 2 - 0.3, -0.35); sh.lineTo(opening / 2 + 0.3, -0.35); sh.lineTo(Wt + T, H - 0.1); sh.lineTo(Wt + T, H + 1.4);
  sh.quadraticCurveTo(0, H + 3.2, -Wt - T, H + 1.4); sh.lineTo(-Wt - T, H - 0.1); sh.closePath();
  const board = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.06, bevelSegments: 2 }), mats.back);
  board.position.z = -zw - 0.32; board.receiveShadow = true; levelGroup.add(board);
  const glassFront = new THREE.Mesh(new THREE.PlaneGeometry(2 * Wt + 2 * T, H + 1.3), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.05, roughness: 0, depthWrite: false }));
  glassFront.position.set(0, (H + 1.3) / 2 - 0.1, zw); levelGroup.add(glassFront);

  // Splitter post
  if (split) cylZ(postR, D / 2, 0, -0.05, 'fixed', mats.steel);

  // Pegs on the slopes
  const rnd = mulberry(level.seed);
  for (let i = 0; i < level.pegs; i++) {
    const s = i % 2 ? 1 : -1;
    const t = 0.25 + rnd() * 0.5;
    const ex = s * opening / 2, along = len * t;
    const x = ex + s * Math.cos(theta) * along - s * Math.sin(theta) * 0.42;
    const y = Math.sin(theta) * along + Math.cos(theta) * 0.42;
    cylZ(0.17, D / 2, x, y);
  }

  // Jar (glass) with ring colliders, liquid inside
  const jarH = jarTop - jarBottom;
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(jarR, jarR * 0.94, jarH, 40, 1, true), mats.glass);
  jar.position.y = (jarTop + jarBottom) / 2; levelGroup.add(jar);
  const rimM = new THREE.Mesh(new THREE.TorusGeometry(jarR, 0.07, 10, 48), mats.glassRim);
  rimM.rotation.x = Math.PI / 2; rimM.position.y = jarTop; levelGroup.add(rimM);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(jarR * 0.95, jarR * 0.95, 0.25, 40), mats.glassRim);
  base.position.y = jarBottom + 0.12; levelGroup.add(base);
  liquid = new THREE.Mesh(new THREE.CylinderGeometry(jarR * 0.9, jarR * 0.86, 1, 40), mats.liquid);
  liquid.userData.span = jarH - 0.6; liquid.scale.y = 0.001; liquid.position.y = jarBottom + 0.25; levelGroup.add(liquid);
  targetRing = new THREE.Mesh(new THREE.TorusGeometry(jarR * 0.99, 0.035, 6, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }));
  targetRing.rotation.x = Math.PI / 2; targetRing.position.y = jarBottom + 0.25 + liquid.userData.span * level.target / 100; levelGroup.add(targetRing);
  const segs = 16;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(Math.cos(a) * (jarR + 0.1), (jarTop + jarBottom) / 2, Math.sin(a) * (jarR + 0.1))
      .setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a)));
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.1, jarH / 2, jarR * Math.PI / segs + 0.05), b);
  }
  counter.position.y = jarBottom - 0.3; counterLip.position.set(0, jarBottom - 0.06, 4.35);
  wallPlane.position.z = -zw - 1.6;
  droplets.floorY = jarBottom;

  // Paddle wheel
  if (paddle) {
    const arm = Math.min(jarR - 0.2, opening / 2 + 0.45);
    const cy = -0.5 - arm;
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, cy, 0));
    const grp = new THREE.Group(); grp.position.set(0, cy, 0); levelGroup.add(grp);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a);
      world.createCollider(RAPIER.ColliderDesc.cuboid(arm, 0.07, D / 2 - 0.05).setRotation(q).setRestitution(0.3), b);
      const m = new THREE.Mesh(new THREE.BoxGeometry(arm * 2, 0.14, D - 0.1), mats.steel);
      m.quaternion.copy(q); m.castShadow = true; grp.add(m);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, D, 16), mats.brass); hub.rotation.x = Math.PI / 2; grp.add(hub);
    kinematics.push({ type: 'paddle', b, m: grp, a: 0, speed: 2.2 * (rnd() < 0.5 ? -1 : 1) });
  }
  // Trapdoor gate
  if (has('gate')) {
    const hw = opening / 2 + 0.3;
    const y = -0.55;
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, y, 0));
    world.createCollider(RAPIER.ColliderDesc.cuboid(hw, 0.09, D / 2).setFriction(0.5), b);
    const m = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.18, D), mats.wall);
    m.position.set(0, y, 0); m.castShadow = true; levelGroup.add(m);
    kinematics.push({ type: 'gate', b, m, y, open: -(hw * 2 + 0.2), x: 0, phase: rnd() * 2 });
  }

  // ---- spawn contents ----
  let y = Math.max(0.9, opening * 0.5 + 0.4);
  for (let i = 0; i < level.ice; i++) {
    const hx = iceH * (1 + rnd() * 0.25), hy = iceH * (0.9 + rnd() * 0.3), hz = Math.min(D / 2 - 0.1, iceH * (1 + rnd() * 0.3));
    addPiece({ kind: 'ice', def: ICE, data: makeIceData(hx, hy, hz), pos: new THREE.Vector3((rnd() - 0.5) * 0.6, y + hy, 0),
      quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, (rnd() - 0.5) * 0.6)) });
    y += hy * 2 + 0.4;
  }
  totalVol = 0;
  level.fruits.forEach((f, i) => {
    const def = fruitById(f.id);
    const r = Math.max(...def.radii) * f.scale;
    const x = level.fruits.length > 1 ? (i % 2 ? 1 : -1) * Math.min(Wt - r - 0.1, r * 0.5) : (rnd() - 0.5) * 0.3;
    const p = spawnFruit(def, f.scale, new THREE.Vector3(x, y + r, (rnd() - 0.5) * 0.1), rnd);
    totalVol += p.vol;
    y += r * 2 + 0.25;
  });
  if (level.bomb) {
    const br = level.gap * 0.45; // small enough to drop out
    addBomb(new THREE.Vector3((rnd() < 0.5 ? -1 : 1) * Math.min(Wt - br - 0.2, 1.2), y + br, 0), br);
    y += br * 2 + 0.2;
  }
  if (level.gold) {
    const def = fruitById('gold');
    const sc = Math.max(1, (level.gap * 0.78) / Math.min(...def.radii));
    spawnFruit(def, sc, new THREE.Vector3((rnd() - 0.5) * 1.2, y + 1, 0), rnd, 'gold');
  }

  // Rules state
  moves = level.moves; timeLeft = level.time; juiced = 0; colorWeight = 0; goldBonus = new Set();
  juiceColor.set(fruitById(level.fruits[0].id).juice);
  mats.liquid.color.copy(juiceColor);
  lastActivity = 0; outAt = 0; simTime = 0;
  fitCamera();
  updateHud(true);
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- pieces ----------
function spawnFruit(def, scale, pos, rnd, kind = 'fruit') {
  const data = makeFruitData(def, scale);
  const vc = volumeCentroid(data);
  translateData(data, -vc.c[0], -vc.c[1], -vc.c[2]);
  // Long fruit lies sideways facing the camera; round fruit gets any yaw.
  const long = def.radii[0] > def.radii[1] * 1.1;
  const yaw = long ? (rnd() - 0.5) * 0.5 + (rnd() < 0.5 ? 0 : Math.PI) : rnd() * Math.PI * 2;
  const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(long ? rnd() * Math.PI * 2 : (rnd() - 0.5) * 0.4, yaw, (rnd() - 0.5) * 0.3, 'YXZ'));
  const decor = [];
  const d = makeDecor(def, scale);
  if (d) decor.push({ obj: d.obj, anchor: [d.anchor[0] - vc.c[0], d.anchor[1] - vc.c[1], d.anchor[2] - vc.c[2]] });
  const armor = def.tough || 0;
  return addPiece({ kind, def, data, pos, quat, armor, decor, vol: vc.V, own: armor > 0 });
}

function addPiece({ kind, def, data, pos, quat, linvel, angvel, armor = 0, decor = [], vol, own = false, mats: m }) {
  const materials = m || (own ? [fruitMaterial(def, 'skin', true), fruitMaterial(def, 'flesh')] : fruitMaterials(def));
  const mesh = new THREE.Mesh(dataToGeometry(data), materials);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.position.copy(pos); mesh.quaternion.copy(quat);
  levelGroup.add(mesh);
  const bd = RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation(quat)
    .setCcdEnabled(true).setLinearDamping(0.08).setAngularDamping(0.4);
  const body = world.createRigidBody(bd);
  if (linvel) body.setLinvel(linvel, true);
  if (angvel) body.setAngvel(angvel, true);
  const tune = (cd) => cd.setDensity(kind === 'ice' ? 0.9 : 1).setFriction(kind === 'ice' ? 0.08 : 0.3).setRestitution(0.12);
  try {
    // A hull of a near-flat sliver can fail inside Rapier; fall back to a small ball.
    const cd = RAPIER.ColliderDesc.convexHull(hullPoints(data));
    if (!cd) throw new Error('no hull');
    world.createCollider(tune(cd), body);
  } catch {
    world.createCollider(tune(RAPIER.ColliderDesc.ball(0.08)), body);
  }
  for (const d of decor) { d.obj.position.set(...d.anchor); mesh.add(d.obj); }
  const p = { kind, def, data, mesh, body, armor, decor, vol: vol ?? volumeCentroid(data).V, alive: true };
  mesh.userData.piece = p;
  pieces.push(p);
  return p;
}

function addBomb(pos, r) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), mats.bomb);
  mesh.castShadow = true;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.3, r * 0.25, 12), mats.steel);
  cap.position.y = r * 0.95; mesh.add(cap);
  const fuse = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, r * 1.05, 0), new THREE.Vector3(r * 0.15, r * 1.35, 0), new THREE.Vector3(r * 0.4, r * 1.45, 0.05)]), 8, 0.04, 6), mats.fuse);
  mesh.add(fuse);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mats.spark);
  spark.position.set(r * 0.42, r * 1.47, 0.05); mesh.add(spark);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, r * 0.42, 32, 1, true), mats.hazard);
  mesh.add(band);
  mesh.position.copy(pos);
  levelGroup.add(mesh);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setCcdEnabled(true).setAngularDamping(0.6));
  world.createCollider(RAPIER.ColliderDesc.ball(r).setDensity(1.6).setFriction(0.5).setRestitution(0.2), body);
  const p = { kind: 'bomb', mesh, body, spark, armor: 0, decor: [], vol: 0, alive: true, r };
  mesh.userData.piece = p;
  pieces.push(p);
  return p;
}

function disposePiece(p) {
  p.alive = false;
  if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
  if (p.kind !== 'bomb') p.mesh.geometry.dispose();
  if (p.ownMat) p.mesh.material[0].dispose();
  if (world && p.body && world.getRigidBody(p.body.handle)) world.removeRigidBody(p.body);
}

function removePiece(p) {
  disposePiece(p);
  const i = pieces.indexOf(p);
  if (i >= 0) pieces.splice(i, 1);
}

const _q = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();

function slicePiece(p, n, dw) {
  const t = p.body.translation(), r = p.body.rotation();
  _q.set(r.x, r.y, r.z, r.w); _qi.copy(_q).invert();
  const nl = n.clone().applyQuaternion(_qi);
  const dl = n.x * t.x + n.y * t.y + n.z * t.z + dw;
  const res = sliceData(p.data, nl.x, nl.y, nl.z, dl);
  if (!res) return false;
  const va = volumeCentroid(res.a), vb = volumeCentroid(res.b);
  if (va.V < 2e-4 || vb.V < 2e-4) return false;
  const lv = p.body.linvel(), av = p.body.angvel();
  const tW = new THREE.Vector3(t.x, t.y, t.z);
  const avV = new THREE.Vector3(av.x, av.y, av.z);
  const cap = new THREE.Vector3(...res.capCenter).applyQuaternion(_q).add(tW);
  const q = _q.clone();
  removePiece(p);
  const parts = [];
  for (const [data, vc, sign] of [[res.a, va, 1], [res.b, vb, -1]]) {
    translateData(data, -vc.c[0], -vc.c[1], -vc.c[2]);
    const off = new THREE.Vector3(...vc.c).applyQuaternion(q);
    const pos = tW.clone().add(off);
    const vel = new THREE.Vector3(lv.x, lv.y, lv.z).add(avV.clone().cross(off)).addScaledVector(n, sign * 1.7);
    vel.y += 0.6;
    const spin = avV.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2));
    const decor = [];
    for (const d of p.decor) {
      const side = nl.x * d.anchor[0] + nl.y * d.anchor[1] + nl.z * d.anchor[2] + dl >= 0 ? 1 : -1;
      if (side === sign) decor.push({ obj: d.obj, anchor: [d.anchor[0] - vc.c[0], d.anchor[1] - vc.c[1], d.anchor[2] - vc.c[2]] });
    }
    const np = addPiece({ kind: p.kind, def: p.def, data, pos, quat: q, linvel: vel, angvel: spin, decor, vol: vc.V, mats: p.mesh.material });
    np.ownMat = false;
    parts.push(np);
  }
  // crumbs go straight to the jar as spray
  for (const np of parts) if (np.vol < 0.006 && np.kind !== 'ice') { juice(np, true); }
  droplets.burst(cap, p.def.juice, 26, { speed: 3, up: 1.5, dir: n, size: 0.06 });
  return true;
}

// ---------- slicing input ----------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function rayDir(x, y) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.ray.direction.clone();
}

function performCut(x1, y1, x2, y2) {
  if (state !== 'play') return { hit: 0 };
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 24) return { hit: 0 };
  if (moves <= 0) { toast('No moves left'); return { hit: 0 }; }
  const a = rayDir(x1, y1), b = rayDir(x2, y2);
  const n = new THREE.Vector3().crossVectors(a, b);
  if (n.lengthSq() < 1e-10) return { hit: 0 };
  n.normalize();
  const dw = -n.dot(camera.position);
  const hits = new Set();
  const meshes = pieces.map((p) => p.mesh);
  const steps = Math.ceil(len / 6);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    rayDir(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
    for (const h of raycaster.intersectObjects(meshes, false)) hits.add(h.object.userData.piece);
  }
  if (!hits.size) { sfx.swoosh(); return { hit: 0 }; }
  const bomb = [...hits].find((p) => p.kind === 'bomb');
  if (bomb) { explode(bomb); return { hit: 1, bomb: true }; }
  moves--;
  bumpMoves();
  let cut = 0, cracked = 0;
  for (const p of hits) {
    if (!p.alive) continue;
    if (p.armor > 0) {
      p.armor--;
      cracked++;
      const u = p.mesh.material[0].userData.uniforms;
      u.uCrack.value = 1 - p.armor / (p.def.tough || 1) * 0.65;
      u.uFlash.value = 0.5;
      p.body.applyImpulse({ x: n.x * 2, y: 3, z: 0 }, true);
      const tr = p.body.translation();
      droplets.burst(new THREE.Vector3(tr.x, tr.y, tr.z + 0.5), '#6b4a2a', 14, { speed: 4, up: 2, size: 0.05 });
      if (p.armor === 0) { p.mesh.material[0].userData.cracked = true; }
      continue;
    }
    if (slicePiece(p, n, dw)) cut++;
  }
  lastActivity = simTime;
  if (cut) { sfx.slice(); shake = Math.max(shake, 0.08); }
  if (cracked) { sfx.clank(); shake = Math.max(shake, 0.12); if (!cut) toast('Crack!'); }
  if (!cut && !cracked) sfx.swoosh();
  updateHud();
  return { hit: hits.size, cut, cracked };
}

function explode(bomb) {
  const t = bomb.body.translation();
  const c = new THREE.Vector3(t.x, t.y, t.z);
  droplets.burst(c, '#ffcf3a', 60, { speed: 9, up: 3, size: 0.09 });
  droplets.burst(c, '#ff5a1f', 50, { speed: 7, up: 2, size: 0.1 });
  droplets.burst(c, '#333333', 40, { speed: 6, up: 4, size: 0.12 });
  for (const p of pieces) {
    if (p === bomb) continue;
    const pt = p.body.translation();
    const d = new THREE.Vector3(pt.x - c.x, pt.y - c.y, 0);
    const k = 14 / Math.max(0.6, d.length());
    d.normalize().multiplyScalar(k);
    p.body.setLinvel({ x: d.x, y: d.y + 6, z: 0 }, true);
  }
  removePiece(bomb);
  sfx.boom();
  shake = 0.6;
  lose('Boom!', 'You sliced the bomb.');
}

let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  if (state !== 'play') return;
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY };
  trail.add(e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  trail.add(e.clientX, e.clientY);
  drag.lx = e.clientX; drag.ly = e.clientY;
});
const endDrag = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  performCut(drag.x, drag.y, e.clientX, e.clientY);
  drag = null;
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', (e) => { if (drag && drag.id === e.pointerId) drag = null; });

// ---------- simulation ----------
function juice(p, crumb = false) {
  const t = p.body.translation();
  if (p.kind === 'fruit') {
    juiced += p.vol;
    const c = new THREE.Color(p.def.juice);
    juiceColor.lerp(c, p.vol / (colorWeight + p.vol));
    colorWeight += p.vol;
    mats.liquid.color.copy(juiceColor);
  }
  if (p.kind === 'gold' && !goldBonus.size) {
    goldBonus.add(1);
    moves += 2; toast('+2 moves!'); sfx.bonus(); bumpMoves();
  }
  if (p.kind === 'bomb') { toast('Bomb cleared'); }
  if (p.kind === 'ice' && !crumb) { /* melts away */ }
  const top = liquid.position.y + liquid.scale.y;
  const pos = new THREE.Vector3(t.x, crumb ? t.y : Math.max(top, L.jarBottom + 0.3), t.z);
  const col = p.kind === 'bomb' ? '#444' : p.def.juice;
  droplets.burst(pos, col, crumb ? 8 : 18, { speed: crumb ? 2 : 3.2, up: crumb ? 0.5 : 3.5, size: crumb ? 0.04 : 0.06 });
  if (!crumb) sfx.splash();
  lastActivity = simTime;
  removePiece(p);
}

function stepKinematics(dt) {
  for (const k of kinematics) {
    if (k.type === 'paddle') {
      k.a += k.speed * dt;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), k.a);
      k.b.setNextKinematicRotation(q);
      k.m.quaternion.copy(q);
    } else if (k.type === 'gate') {
      const cyc = (simTime + k.phase) % 4.2; // closed 2.6s, open 1.6s
      const target = cyc < 2.6 ? 0 : k.open;
      k.x += (target - k.x) * Math.min(1, dt * 8);
      k.b.setNextKinematicTranslation({ x: k.x, y: k.y, z: 0 });
      k.m.position.x = k.x;
    }
  }
}

function step(dt) {
  simTime += dt;
  stepKinematics(dt);
  world.step();
  for (let i = pieces.length - 1; i >= 0; i--) {
    const p = pieces[i];
    const t = p.body.translation();
    if (t.y < L.juiceY) juice(p);
    else if (Math.abs(t.x) > 20 || t.y < -12 || t.y > 40) removePiece(p);
  }
  if (state === 'play') {
    const prog = progress();
    if (prog * 100 >= level.target) { win(); return; }
    if (level.time) {
      const before = Math.ceil(timeLeft);
      timeLeft = Math.max(0, timeLeft - dt);
      if (Math.ceil(timeLeft) !== before && timeLeft <= 5 && timeLeft > 0) sfx.tick();
      if (timeLeft <= 0) { lose("Time's up", 'The jar was not full in time.'); return; }
    }
    if (moves <= 0) {
      if (!outAt) outAt = simTime;
      const calm = pieces.every((q) => { const v = q.body.linvel(); return Math.hypot(v.x, v.y, v.z) < 0.25; });
      const wait = kinematics.length ? 5 : 1.8;
      if ((calm && simTime - lastActivity > wait) || simTime - outAt > 10) lose('Out of moves', 'Some fruit is still stuck in the funnel.');
    }
  }
}

const progress = () => Math.min(1, juiced / totalVol);

// ---------- camera ----------
function fitCamera() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  const hudTop = 92, hudBottom = 64;
  const x0 = -(L.Wt + L.T + 0.4), x1 = -x0;
  const y0 = L.jarBottom - 0.2, y1 = L.H + 1.6;
  const usable = (h - hudTop - hudBottom) / h;
  const halfH = (y1 - y0) / 2 / usable;
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(halfH / tanH, (x1 - x0) / 2 / (tanH * camera.aspect)) + L.D / 2;
  const cy = (y0 + y1) / 2 + ((hudBottom - hudTop) / h) * halfH; // centre within usable band
  camLook.set(0, cy, 0);
  camBase.set(0, cy + dist * 0.12, dist);
  camera.position.copy(camBase);
  camera.lookAt(camLook);
  camera.updateProjectionMatrix();
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  trail.resize(w, h, Math.min(2, window.devicePixelRatio || 1));
  if (L) fitCamera();
}
window.addEventListener('resize', resize);

// ---------- HUD ----------
const movesEl = $('moves'), movesBox = $('movesBox');
function bumpMoves() { movesBox.classList.remove('bump'); void movesBox.offsetWidth; movesBox.classList.add('bump'); }
function updateHud(full = false) {
  movesEl.textContent = moves;
  $('movesLabel').textContent = moves === 1 ? 'move' : 'moves';
  movesBox.classList.toggle('low', moves <= 2);
  const pct = Math.floor(progress() * 100);
  $('fill').style.width = pct + '%';
  $('fill').classList.toggle('done', pct >= level.target);
  $('pct').textContent = pct + '%';
  $('bar').setAttribute('aria-valuenow', pct);
  if (full) {
    $('lvlName').textContent = (level.boss ? 'Big squeeze · ' : 'Level ') + level.n;
    $('mark').style.left = level.target + '%';
    const chips = $('chips'); chips.textContent = '';
    for (const m of level.mods) { const s = document.createElement('span'); s.className = 'chip'; s.textContent = MODS[m].name; chips.appendChild(s); }
  }
  const tm = $('timer');
  tm.hidden = !level.time;
  if (level.time) { const s = Math.ceil(timeLeft); tm.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
}

let toastTimer = 0;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 1400);
}

const ov = $('ov');
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k === 'on') e.addEventListener('click', v); else e.setAttribute(k, v); }
  for (const k of kids) e.append(k);
  return e;
};
const MOD_COL = { gold: '#e0a516', pegs: '#b07a2a', ice: '#58a9d8', bomb: '#2a2d3a', salad: '#57c24a', narrow: '#d6361f', paddle: '#6f8796', honey: '#f2a516', split: '#6f8796', gate: '#8a5a2b', clock: '#d6361f' };
const MOD_SYM = { gold: '★', pegs: '●', ice: '❄', bomb: '!', salad: '+', narrow: '↔', paddle: '✣', honey: '≈', split: '|', gate: '⇅', clock: '⏱' };

function showCard(card) { ov.textContent = ''; ov.append(card); ov.hidden = false; const b = card.querySelector('.go'); if (b) b.focus({ preventScroll: true }); }
function hideCard() { ov.hidden = true; ov.textContent = ''; }

function starSvg(on) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); if (on) s.setAttribute('class', 'on');
  s.innerHTML = `<path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2 6.1 20.4l1.3-6.5L2.5 9.3l6.6-.8z" fill="${on ? '#ffc31f' : '#e6d6b8'}" stroke="${on ? '#c77a00' : '#cbb68f'}" stroke-width="1.4" stroke-linejoin="round"/>`;
  return s;
}

function titleCard() {
  state = 'title';
  const lvl = save.level;
  const total = Object.values(save.stars).reduce((a, b) => a + b, 0);
  const card = el('div', { class: 'card' },
    el('h1', { class: 'logo' }, 'Pulp', el('span', {}, 'Drop')),
    el('p', {}, 'Swipe to slice the fruit. Drop every piece through the gap and fill the jar.'),
    el('div', { class: 'row' }, el('button', { class: 'go', on: () => { sfx.unlock(); startLevel(lvl, true); } }, lvl > 1 ? 'Play level ' + lvl : 'Play')),
  );
  if (lvl > 1) {
    card.append(el('p', { class: 'fine' }, `${total} stars collected`));
    card.querySelector('.row').append(el('button', { class: 'go alt', on: () => { save.level = 1; save.stars = {}; persist(); titleCard(); } }, 'Restart'));
  }
  showCard(card);
}

function introCard() {
  state = 'intro';
  const names = [...new Set(level.fruits.map((f) => fruitById(f.id).name))];
  const fresh = FRUITS.find((f) => !f.bonus && f.unlock === level.n);
  const items = [];
  for (const f of level.fruits) {
    const d = fruitById(f.id);
    if (d.tough && !items.some((i) => i.k === d.id)) items.push({ k: d.id, col: '#6b4a2a', sym: '⛨', name: d.name + ' shell', desc: `Tough skin: takes ${d.tough + 1} slices to crack open.` });
  }
  for (const m of level.mods) items.push({ k: m, col: MOD_COL[m], sym: MOD_SYM[m], name: MODS[m].name, desc: MODS[m].desc });
  const list = el('ul', { class: 'list' });
  for (const it of items) list.append(el('li', {}, el('span', { class: 'dot', style: `background:${it.col}` }, it.sym), el('span', {}, el('b', {}, it.name), it.desc)));
  const sub = level.boss ? 'Big squeeze' : fresh ? 'New fruit: ' + fresh.name : level.title || names.join(' + ');
  const card = el('div', { class: 'card' },
    el('h3', {}, sub),
    el('h1', {}, 'Level ' + level.n),
    el('div', { class: 'stats' },
      el('div', { class: 'stat' }, el('b', {}, String(level.moves)), el('small', {}, 'moves')),
      el('div', { class: 'stat' }, el('b', {}, level.target + '%'), el('small', {}, 'to fill')),
      ...(level.time ? [el('div', { class: 'stat' }, el('b', {}, level.time + 's'), el('small', {}, 'on the clock'))] : [])),
  );
  if (items.length) card.append(list);
  else if (level.n === 1) card.append(el('p', {}, 'Swipe across the fruit to slice it. Pieces thinner than the gap fall into the jar.'));
  card.append(el('div', { class: 'row' }, el('button', { class: 'go', on: play }, 'Slice!')));
  showCard(card);
}

function play() { hideCard(); state = 'play'; lastActivity = simTime; }

function startLevel(n, intro = true) {
  buildLevel(n);
  if (intro) introCard(); else play();
}

function win() {
  state = 'won';
  const ratio = level.time ? timeLeft / level.time : moves / level.moves;
  const stars = ratio >= 0.3 ? 3 : ratio >= 0.12 ? 2 : 1;
  save.stars[level.n] = Math.max(save.stars[level.n] || 0, stars);
  save.level = Math.max(save.level, level.n + 1);
  persist();
  sfx.win();
  toast('Squeezed!');
  setTimeout(() => {
    if (state !== 'won') return;
    const card = el('div', { class: 'card' },
      el('h3', {}, 'Level ' + level.n),
      el('h1', {}, ['Nice squeeze', 'Juicy!', 'Fresh pressed!'][stars - 1]),
      el('div', { class: 'stars' }, starSvg(stars >= 1), starSvg(stars >= 2), starSvg(stars >= 3)),
      el('div', { class: 'stats' },
        el('div', { class: 'stat' }, el('b', {}, Math.floor(progress() * 100) + '%'), el('small', {}, 'juice')),
        el('div', { class: 'stat' }, el('b', {}, level.time ? Math.ceil(timeLeft) + 's' : String(moves)), el('small', {}, level.time ? 'to spare' : 'moves left'))),
      el('div', { class: 'row' },
        el('button', { class: 'go alt', on: () => startLevel(level.n, false), 'aria-label': 'Replay level' }, 'Replay'),
        el('button', { class: 'go', on: () => startLevel(level.n + 1, true) }, 'Next level')));
    showCard(card);
  }, 1300);
}

function lose(title, why) {
  if (state !== 'play') return;
  state = 'lost';
  sfx.lose();
  setTimeout(() => {
    if (state !== 'lost') return;
    const card = el('div', { class: 'card' },
      el('h3', {}, 'Level ' + level.n),
      el('h1', {}, title),
      el('p', {}, why),
      el('div', { class: 'stats' },
        el('div', { class: 'stat' }, el('b', {}, Math.floor(progress() * 100) + '%'), el('small', {}, 'juice')),
        el('div', { class: 'stat' }, el('b', {}, level.target + '%'), el('small', {}, 'needed'))),
      el('div', { class: 'row' }, el('button', { class: 'go', on: () => startLevel(level.n, false) }, 'Try again')));
    showCard(card);
  }, title === 'Boom!' ? 1400 : 700);
}

$('bRestart').addEventListener('click', () => { sfx.unlock(); if (level && state !== 'loading') startLevel(level.n, false); });
function soundIcon() { $('wave').style.display = sfx.muted ? 'none' : ''; $('bSound').setAttribute('aria-label', sfx.muted ? 'Sound off' : 'Sound on'); }
$('bSound').addEventListener('click', () => { sfx.unlock(); sfx.muted = !sfx.muted; save.muted = sfx.muted; persist(); soundIcon(); });
soundIcon();
window.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && !ov.hidden) { const b = ov.querySelector('.go'); if (b && document.activeElement !== b) { e.preventDefault(); b.click(); } }
  if (e.key === 'r' && state === 'play') startLevel(level.n, false);
});

// ---------- loop ----------
let last = performance.now(), acc = 0;
const FIXED = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (world && state !== 'loading') {
    acc += dt;
    let n = 0;
    while (acc >= FIXED && n < 3) { step(FIXED); acc -= FIXED; n++; }
    if (n === 3) acc = 0;
    for (const p of pieces) {
      const t = p.body.translation(), r = p.body.rotation();
      p.mesh.position.set(t.x, t.y, t.z); p.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      if (p.kind === 'bomb') { p.spark.scale.setScalar(0.7 + Math.random() * 0.8); }
      else if (p.mesh.material[0].userData.uniforms) { const u = p.mesh.material[0].userData.uniforms.uFlash; if (u.value > 0) u.value = Math.max(0, u.value - dt * 2); }
    }
    // liquid level eases toward progress
    const target = Math.max(0.001, progress() * liquid.userData.span);
    liquid.scale.y += (target - liquid.scale.y) * Math.min(1, dt * 4);
    liquid.visible = liquid.scale.y > 0.02;
    liquid.position.y = L.jarBottom + 0.25 + liquid.scale.y / 2;
    if (state === 'play' || state === 'won') updateHud();
  }
  droplets.update(dt);
  if (shake > 0) {
    shake = Math.max(0, shake - dt * 1.5);
    camera.position.set(camBase.x + (Math.random() - 0.5) * shake, camBase.y + (Math.random() - 0.5) * shake, camBase.z);
  } else camera.position.copy(camBase);
  trail.draw();
  renderer.render(scene, camera);
}

// ---------- boot ----------
(async function boot() {
  await RAPIER.init();
  RAPIER_READY = true;
  resize();
  buildLevel(save.level);
  $('load').remove();
  state = 'title';
  titleCard();
  requestAnimationFrame(frame);
})().catch((e) => { $('load').textContent = 'Could not start the game: ' + (e && e.message ? e.message : e); });

// Test hooks (harmless in play): window.__pulp
window.__pulp = {
  get state() { return state; },
  info: () => ({ level: level && level.n, moves, progress: progress(), pieces: pieces.length, target: level && level.target, mods: level && level.mods, state }),
  start: (n) => { startLevel(n, false); },
  cut: (x1, y1, x2, y2) => performCut(x1, y1, x2, y2),
  project: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); const r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  layout: () => L,
  fruitPositions: () => pieces.filter((p) => p.kind !== 'bomb').map((p) => { const t = p.body.translation(); return [t.x, t.y, t.z, p.kind, p.vol, p.armor]; }),
};
