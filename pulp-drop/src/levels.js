// Endless, seeded level generator. Level n always builds the same layout.
import { FRUITS, fruitById } from './fruits.js';

export const MODS = {
  gold:    { unlock: 3,  name: 'Golden apple', desc: 'Juice the golden apple for +2 moves.' },
  pegs:    { unlock: 4,  name: 'Pegs',         desc: 'Chunks snag on the pegs. Cut them smaller.' },
  ice:     { unlock: 5,  name: 'Ice blocks',   desc: 'Ice clogs the funnel. Slice it away; it is not juice.' },
  bomb:    { unlock: 9,  name: 'Bomb',         desc: 'Never slice the bomb. Let it drop out.' },
  salad:   { unlock: 7,  name: 'Fruit salad',  desc: 'More than one fruit to squeeze.' },
  narrow:  { unlock: 11, name: 'Narrow gap',   desc: 'The gap is tight. Slice thin.' },
  paddle:  { unlock: 12, name: 'Paddle wheel', desc: 'A wheel under the gap bats chunks back up.' },
  honey:   { unlock: 15, name: 'Honey walls',  desc: 'Sticky walls. Small pieces slide, big ones stick.' },
  split:   { unlock: 17, name: 'Splitter',     desc: 'A post splits the gap in two.' },
  gate:    { unlock: 19, name: 'Trapdoor',     desc: 'A trapdoor opens and shuts under the gap.' },
  clock:   { unlock: 22, name: 'Beat the clock', desc: 'Fill the jar before time runs out.' },
};

const GAP_DEVICES = ['paddle', 'split', 'gate'];

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeLevel(n) {
  const rng = mulberry32(n * 7919 + 1337);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const boss = n % 10 === 0;
  const pool = FRUITS.filter((f) => !f.bonus && f.unlock <= n);

  // A newly unlocked fruit stars in its own level.
  let main = FRUITS.find((f) => !f.bonus && f.unlock === n) || pick(pool);
  if (boss) main = pick(pool.filter((f) => f.big)) || main;

  // Modifiers
  const mods = [];
  const fresh = Object.keys(MODS).find((k) => MODS[k].unlock === n);
  if (fresh) mods.push(fresh);
  let want = n < 4 ? 0 : n < 12 ? 1 : n < 25 ? (rng() < 0.5 ? 1 : 2) : n < 40 ? 2 : 2 + (rng() < 0.4 ? 1 : 0);
  if (boss) want = Math.max(1, want - 1);
  const unlocked = Object.keys(MODS).filter((k) => MODS[k].unlock <= n);
  let guard = 0;
  while (mods.length < want && guard++ < 40) {
    const k = pick(unlocked);
    if (mods.includes(k)) continue;
    if (boss && (k === 'narrow' || k === 'salad')) continue;
    if (GAP_DEVICES.includes(k) && mods.some((m) => GAP_DEVICES.includes(m))) continue;
    if (k === 'narrow' && mods.includes('split')) continue;
    if (k === 'split' && mods.includes('narrow')) continue;
    mods.push(k);
  }

  // Geometry
  let gap = Math.max(0.62, 0.92 - n * 0.005) * (0.94 + rng() * 0.12);
  if (mods.includes('narrow')) gap *= 0.8;
  const angle = (38 + rng() * 14) * (Math.PI / 180);
  const scale = (1.12 + Math.min(0.18, n * 0.005)) * (boss ? 1.2 : 1) * (0.95 + rng() * 0.1);

  const fruits = [{ id: main.id, scale }];
  if (mods.includes('salad')) {
    const extra = n >= 25 && rng() < 0.4 ? 2 : 1;
    fruits[0].scale *= 0.85;
    for (let i = 0; i < extra; i++) fruits.push({ id: pick(pool).id, scale: scale * 0.8 });
  }
  // Every whole fruit must be too fat to fall through untouched.
  for (const f of fruits) {
    const def = fruitById(f.id);
    const minR = Math.min(...def.radii) * f.scale;
    if (minR * 2 < gap * 1.45) f.scale *= (gap * 1.45) / (minR * 2);
  }

  const ice = mods.includes('ice') ? 1 + (n > 20 && rng() < 0.5 ? 1 : 0) : 0;
  const pegs = mods.includes('pegs') ? 2 + Math.floor(rng() * 3) : 0;
  const bomb = mods.includes('bomb') ? 1 : 0;

  // Move budget: slabs needed to get the fruit through the gap, plus extras.
  let moves = 0;
  for (const f of fruits) {
    const def = fruitById(f.id);
    const dia = Math.max(...def.radii) * 2 * f.scale;
    moves += Math.ceil(dia / (gap * 0.9)) * 2 + 1 + (def.tough || 0);
  }
  moves += 4 + ice * 2 + (fruits.length - 1) * 2 + (pegs ? 2 : 0) + (mods.includes('honey') ? 4 : 0) + (mods.includes('paddle') ? 3 : 0) + (mods.includes('narrow') ? 5 : 0) + (mods.includes('gate') ? 1 : 0)
    + (mods.includes('split') ? 2 : 0) + bomb + (boss ? 2 : 0);
  if (n <= 5) moves += 4 - Math.floor(n / 2);
  if (n > 5) moves *= 1.2;
  moves = Math.max(8, Math.round(moves));

  const target = Math.min(90, 78 + Math.floor(n * 0.4));
  const time = mods.includes('clock') ? Math.round(25 + moves * 2.6) : 0;

  return {
    n, boss, fruits, mods, gap, angle, moves, target, time, ice, pegs, bomb,
    gold: mods.includes('gold'),
    seed: Math.floor(rng() * 1e9),
    title: boss ? 'Big squeeze' : fresh ? MODS[fresh].name : FRUITS.find((f) => !f.bonus && f.unlock === n) ? 'New fruit' : '',
  };
}
