// Three hundred wands to earn. Duel stars unlock them one by one; the one in your hand changes how the wand looks and gives one small bonus.
// Every wand is put together from a short grammar of turned parts (pommel, handle, collar, shaft, tip) with rules for every size, so that
// none comes out ugly: the same list of parts makes the 3D wand in your hand and the small painted picture on its card.
const WD_N = 300, WD_TIP = .332, WD_H0 = -.146, WD_H1 = -.004, WD_S0 = .024, WD_GRIP = [.0116, .0168];
const WD_TIER = [['Common', '#d9d2c0'], ['Fine', '#7fe096'], ['Rare', '#6fb8ff'], ['Epic', '#cf9bff'], ['Legendary', '#ffc94a']];
/* materials: [name, colour, tone (w warm, p pale, d dark)] */
const WD_WOOD = [['Oak', '#6a4c2c', 'w'], ['Ash', '#8a7652', 'p'], ['Yew', '#74401f', 'w'], ['Cherry', '#5c2418', 'w'], ['Walnut', '#3e2a1e', 'w'], ['Ebony', '#1c181a', 'd'], ['Birch', '#9c9076', 'p'], ['Rosewood', '#46191c', 'w'], ['Driftwood', '#6c675e', 'p'], ['Maple', '#8a6638', 'w'], ['Willow', '#665e3a', 'p'], ['Hazel', '#705430', 'w'], ['Rowan', '#522d1b', 'w'], ['Blackthorn', '#262022', 'd'], ['Cedar', '#683a26', 'w'], ['Holly', '#a39c88', 'p']];
const WD_BONE = [['Bone', '#8c846e', 'p'], ['Ivory', '#9c9684', 'p'], ['Horn', '#3a2e24', 'd'], ['Antler', '#94836a', 'p']];
const WD_METAL = { Silver: '#c0c5d0', Gold: '#a07c32', Bronze: '#6a4a26', Iron: '#3e3e46', Copper: '#6e3a22', Brass: '#7c6632' };
const WD_STONE = [['Obsidian', '#1b181f', 'd', .1, 0], ['Jade', '#2f6c4a', 'w', .2, .05], ['Amethyst', '#5e3884', 'd', .14, .12], ['Quartz', '#b0aebc', 'p', .12, .08], ['Moonstone', '#8e9cb6', 'p', .16, .16], ['Amber', '#9a5c14', 'w', .14, .14]];
const WD_ACC = { w: ['Bronze', 'Copper', 'Brass', 'Gold'], p: ['Brass', 'Bronze', 'Iron', 'Silver', 'Gold'], d: ['Iron', 'Brass', 'Copper', 'Silver', 'Gold'], Silver: ['Gold', 'Iron'], Gold: ['Silver', 'Iron'], Bronze: ['Gold', 'Copper'], Iron: ['Silver', 'Gold', 'Copper'], Copper: ['Bronze', 'Brass'], Obsidian: ['Silver', 'Gold'], Jade: ['Gold', 'Bronze'], Amethyst: ['Silver', 'Gold'], Quartz: ['Silver', 'Gold'], Moonstone: ['Silver'], Amber: ['Gold', 'Bronze'] };
const WD_HIDE = { w: ['#3a2416', '#5a3a22', '#4a1a18', '#7a5230', '#1e3a2a'], p: ['#5a3a22', '#7a5230', '#26262c', '#1c2a4a', '#1e3a2a'], d: ['#1c1a1e', '#4a1a18', '#1c2a4a', '#3a2416', '#3a3a40'] };
/* the colour of a wand's own stones and glow, from what it is good at */
const WD_GEM = { fire: '#ff5a1e', water: '#2a7cff', ice: '#8fe0ff', storm: '#a48aff', earth: '#7ab03a', air: '#bff0de', light: '#ffe07a', shadow: '#8a3ad0', hp: '#e8304a', mana: '#3a5cff', regen: '#28c8b0', speed: '#ffb020', all: '#f4f0ff' };
const WD_VAL = { sch: [4, 6, 8, 10, 12], hp: [5, 8, 12, 16, 20], mana: [5, 8, 12, 16, 20], regen: [4, 6, 8, 10, 12], speed: [2, 3, 4, 5, 6], all: [1, 2, 3, 4, 5] };
const WD_WORD = {
  fire: ['Ember', 'Cinder', 'Kindle', 'Hearth', 'Flare', 'Scorch', 'Blaze', 'Spark', 'Smoulder', 'Bonfire', 'Torch', 'Furnace'], water: ['Tide', 'Brook', 'Rain', 'Ripple', 'Mist', 'Current', 'Spring', 'Eddy', 'Dew', 'Cascade', 'Harbour', 'Lagoon'],
  ice: ['Frost', 'Rime', 'Icicle', 'Sleet', 'Snowdrift', 'Glacier', 'Hoarfrost', 'Flurry', 'Hail', 'Winter', 'Snowfall', 'Floe'], storm: ['Thunder', 'Squall', 'Tempest', 'Bolt', 'Crackle', 'Flash', 'Rumble', 'Stormcloud', 'Levin', 'Thunderclap'],
  earth: ['Root', 'Moss', 'Loam', 'Bramble', 'Pebble', 'Boulder', 'Acorn', 'Hollow', 'Burrow', 'Quarry', 'Thicket', 'Fern'], air: ['Zephyr', 'Breeze', 'Feather', 'Gust', 'Whistle', 'Skylark', 'Updraft', 'Drift', 'Kite', 'Sigh', 'Whirl', 'Gossamer'],
  light: ['Dawn', 'Sunbeam', 'Glimmer', 'Lantern', 'Daybreak', 'Gleam', 'Candle', 'Morning', 'Radiance', 'Sunrise', 'Beacon'], shadow: ['Dusk', 'Gloom', 'Midnight', 'Shade', 'Umbra', 'Raven', 'Nightfall', 'Eclipse', 'Murk', 'Twilight', 'Moth', 'Owl'],
  hp: ['Keeper', 'Warden', 'Bulwark', 'Shelter', 'Anchor', 'Guardian', 'Haven', 'Oath', 'Rampart', 'Shield'], mana: ['Well', 'Font', 'Dream', 'Reverie', 'Muse', 'Wellspring', 'Trove', 'Riddle', 'Wonder', 'Fathom'],
  regen: ['Flow', 'Stream', 'Pulse', 'Breath', 'Renewal', 'Murmur', 'Lull', 'Rhythm', 'Echo', 'Hum', 'Rill', 'Respite'], speed: ['Swallow', 'Hare', 'Dart', 'Dash', 'Sprint', 'Gallop', 'Quickstep', 'Kestrel', 'Courser', 'Swift'], all: ['Sage', 'Crown', 'Marvel', 'Oracle', 'Wisdom', 'Zenith', 'Paragon', 'Sovereign', 'Majesty', 'Laurel'],
};
const WD_OF = { fire: ['Embers', 'Cinders', 'Flame'], water: ['Tides', 'Rain', 'Mist'], ice: ['Frost', 'Winter', 'Snow'], storm: ['Thunder', 'Storms', 'Lightning'], earth: ['Roots', 'Stone', 'Moss'], air: ['Winds', 'Feathers', 'Breezes'], light: ['Dawn', 'Morning', 'Sunlight'], shadow: ['Dusk', 'Midnight', 'Shadows'], hp: ['Oaths', 'Shelter', 'Courage'], mana: ['Dreams', 'Wonder', 'Riddles'], regen: ['Echoes', 'Breath', 'Murmurs'], speed: ['Haste', 'Swiftness', 'the Hare'], all: ['Sages', 'Crowns', 'Marvels'] };
/* words that sit well in front of a shape: Ember Twig, Swift Reed */
const WD_ADJ = { fire: ['Ember', 'Cinder', 'Hearth', 'Spark', 'Flame'], water: ['Tide', 'Rain', 'Mist', 'Brook', 'River'], ice: ['Frost', 'Rime', 'Snow', 'Winter', 'Icicle'], storm: ['Thunder', 'Storm', 'Squall', 'Tempest', 'Lightning'], earth: ['Moss', 'Root', 'Stone', 'Bramble', 'Acorn'], air: ['Wind', 'Feather', 'Breeze', 'Zephyr', 'Cloud'], light: ['Dawn', 'Sun', 'Lantern', 'Candle', 'Morning'], shadow: ['Dusk', 'Shadow', 'Midnight', 'Raven', 'Gloom'], hp: ['Stout', 'Hardy', 'Steadfast', 'Warding', 'Faithful'], mana: ['Dreaming', 'Deep', 'Wishing', 'Musing', 'Brimming'], regen: ['Humming', 'Murmuring', 'Restful', 'Lulling', 'Patient'], speed: ['Swift', 'Fleet', 'Darting', 'Nimble', 'Brisk'], all: ['Wise', 'Noble', 'Grand', 'Crowned', 'Learned'] };
const WD_FORM = { straight: ['Quill', 'Taper', 'Switch', 'Wand'], knot: ['Twig', 'Bough', 'Thorn', 'Sprig'], bamboo: ['Reed', 'Cane', 'Stalk'], ribbed: ['Spindle', 'Wand', 'Taper'], bow: ['Crescent', 'Arc', 'Sickle'], sweep: ['Crook', 'Talon', 'Hook'], wave: ['Tendril', 'Vine', 'Ribbon'], twist: ['Spiral', 'Twist', 'Coil', 'Helix'], facet: ['Shard', 'Spire', 'Prism', 'Splinter'] };
const wdSm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const wdNeed = k => k < 4 ? 2 * k : 5 * k - 9; /* stars needed for wand k: 0, 2, 4, 6, then every five: 11, 16 ... 1486 for the last */
const wdStarsNow = () => Object.values(lvStars()).reduce((a, b) => a + (+b || 0), 0);
function wdOpenN(s = wdStarsNow()) { let n = 1; while (n < WD_N && wdNeed(n) <= s) n++; return n; }

// ---- the designs. A design is a handful of choices; wdParts turns it into shapes.
function wdMake(tier, R, gem) {
  const k = a => a[Math.floor(R() * a.length)], wt = o => { let t = 0, x; for (const q in o) t += o[q]; x = R() * t; for (const q in o) if ((x -= o[q]) < 0) return q; return Object.keys(o)[0]; };
  const fam = wt([{ wood: 86, bone: 14 }, { wood: 62, bone: 16, metal: 22 }, { wood: 40, bone: 12, metal: 24, stone: 24 }, { wood: 24, bone: 8, metal: 28, stone: 40 }][tier]), d = { fam, tier, gem };
  let tone, key;
  if (fam === 'wood') { const m = k(WD_WOOD); d.mat = m[0]; d.sm = { c: m[1], m: 'wood', rough: .46 }; key = tone = m[2]; }
  else if (fam === 'bone') { const m = k(WD_BONE); d.mat = m[0]; d.sm = { c: m[1], m: 'plain', rough: m[0] === 'Horn' ? .3 : .42 }; key = tone = m[2]; }
  else if (fam === 'metal') { const n = k(tier > 1 ? ['Silver', 'Bronze', 'Iron', 'Copper', 'Gold'] : ['Silver', 'Bronze', 'Iron', 'Copper']); d.mat = n; d.sm = { c: WD_METAL[n], m: 'metal', rough: n === 'Iron' ? .5 : .32 }; key = n; tone = n === 'Silver' ? 'p' : n === 'Iron' ? 'd' : 'w'; }
  else { const m = k(WD_STONE); d.mat = m[0]; d.sm = { c: m[1], m: 'plain', rough: m[3], g: m[4] + (tier > 2 ? .1 : 0) }; key = m[0]; tone = m[2]; }
  const acc = k(WD_ACC[key].filter(n => tier > 0 || !['Silver', 'Gold'].includes(n)).slice(tier > 1 ? -3 : 0)); d.acc = acc; d.am = { c: WD_METAL[acc], m: 'metal', rough: acc === 'Iron' ? .5 : .3 };
  d.shaft = wt({ wood: { straight: 20, knot: 16, bamboo: 10, ribbed: 14, bow: 14, sweep: 14, twist: tier ? 18 : 0, wave: tier ? 12 : 0, facet: tier > 1 ? 7 : 0 }, bone: { straight: 22, ribbed: 22, bow: 16, sweep: 16, twist: tier ? 20 : 0, knot: d.mat === 'Antler' ? 30 : 0 }, metal: { straight: 18, ribbed: 20, twist: 30, facet: 22, wave: 10 }, stone: { facet: 48, twist: 20, straight: 16, ribbed: 16 } }[fam]);
  if (d.shaft === 'bamboo' && !['p', 'd'].includes(tone) && d.mat !== 'Maple' && d.mat !== 'Hazel') d.shaft = 'straight';
  d.handle = wt({ wood: { turned: 30, rings: 22, bulb: 18, wrap: tier ? 22 : 10, hex: tier ? 10 : 0 }, bone: { rings: 30, turned: 25, wrap: 30, bulb: 15 }, metal: { wrap: 40, turned: 25, rings: 20, hex: 15 }, stone: { turned: 30, hex: 25, wrap: 25, rings: 20 } }[fam]);
  /* what the handle is made of: the same stuff a shade darker, a dark wood, the accent metal, or a strap of leather over a plain core */
  const dark = k(tone === 'd' ? [['Walnut', '#2e1e14'], ['Rosewood', '#3a1418']] : [['Ebony', '#1c181a'], ['Walnut', '#2e1e14'], ['Blackthorn', '#241e20']]), shade = (c, f) => '#' + new Col(c).multiplyScalar(f).getHexString();
  if (fam === 'wood' || fam === 'bone') d.hm = R() < (fam === 'wood' ? .62 : .45) ? { c: shade(d.sm.c, fam === 'wood' ? (tone === 'd' ? .72 : .56) : .8), m: d.sm.m, rough: .4 } : { c: dark[1], m: 'wood', rough: .4 };
  else if (fam === 'metal') d.hm = ['rings', 'hex'].includes(d.handle) ? (d.mat === 'Copper' ? { c: '#5aa890', m: 'plain', rough: .8 } : { c: shade(d.sm.c, .7), m: 'metal', rough: .45 }) : { c: dark[1], m: 'wood', rough: .4 };
  else d.hm = R() < .55 ? { c: shade(d.am.c, .85), m: 'metal', rough: .4 } : { c: dark[1], m: 'wood', rough: .4 };
  if (d.handle === 'wrap') { d.cord = R() < .35; d.wm = { c: k(WD_HIDE[tone]), m: 'leather', rough: d.cord ? .8 : .6 }; d.turns = d.cord ? 13 : Math.round(R(8, 10.4)); if (fam !== 'wood' && fam !== 'bone') d.hm = tier ? d.am : d.hm; }
  d.hv = R() < .5 ? 1 : 0;
  d.collar = wt([{ ring: 35, double: 30, stack: 35 }, { ring: 28, double: 25, stack: 27, cup: 20 }, { ring: 20, double: 20, stack: 18, cup: 20, gems: 22 }, { ring: 14, double: 18, stack: 14, cup: 22, gems: 32 }][tier]);
  d.pommel = wt([{ ball: 60, cap: 40 }, { ball: 40, cap: 35, gem: 25 }, { ball: 20, cap: 25, gem: 30, claw: 25 }, { ball: 10, cap: 20, gem: 35, claw: 35 }][tier]);
  d.tip = wt([{ plain: 80, band: 20 }, { plain: 45, band: 30, flare: 25 }, { plain: 20, band: 20, flare: 20, claw: 40 }, { claw: 45, cage: 35, flare: 20 }][tier]);
  d.pmetal = tier > 0 && R() < .4 ? 1 : 0; /* a ball pommel of metal, not of the handle's stuff */
  const slim = fam === 'metal' || fam === 'stone';
  d.rh = R(.0128, .0142); d.r0 = slim ? R(.0078, .0092) : R(.0084, .0102); d.r1 = R(.004, .005) + (['twist', 'facet', 'bamboo'].includes(d.shaft) ? .0006 : 0); if (d.shaft === 'bamboo') { d.r0 = R(.0076, .0086); d.r1 = d.r0 * R(.66, .74); }
  d.sx = R() < .5 ? 1 : -1; d.ph = R(6.283); d.rx = R(.0166, .0186);
  if (d.shaft === 'bow') d.bend = R(.009, .014); if (d.shaft === 'sweep') d.bend = R(.012, .019); if (d.shaft === 'wave') d.bend = R(.0065, .0095); if (d.shaft === 'knot') { d.bend = .0021; d.knots = [...Array(3 + Math.floor(R(2)))].map((_, j, a) => [(j + .5 + R(-.28, .28)) / a.length * .82 + .06, R(.16, .3), R(6.283)]); }
  if (d.shaft === 'twist') { d.n = k([3, 3, 4]); d.tw = Math.round(R(4, 6.4)) + (d.n < 4 ? 1 : 0); }
  if (d.shaft === 'facet') { d.sides = k(fam === 'wood' ? [6, 8] : [5, 6, 6, 8]); d.spin = k([0, 0, 1, 2]) * Math.PI / d.sides * 2 * d.sx; }
  if (d.shaft === 'bamboo') d.nodes = 5 + Math.floor(R(2)); if (d.shaft === 'ribbed') d.ribs = 5 + Math.floor(R(4));
  const veinOk = !['twist', 'knot', 'bamboo'].includes(d.shaft);
  if (tier === 3) d.glow = veinOk && R() < .6 ? 'vein' : 'bands'; else if (tier === 2 && R() < .16) d.glow = 'bands';
  if (!d.glow && tier > 0 && !['bamboo', 'knot', 'ribbed', 'twist'].includes(d.shaft) && R() < [0, .28, .5, .4][tier]) d.bands = 1 + Math.floor(R(2));
  d.gk = tier > 2 ? .55 : .25; d.sig = [d.mat, d.shaft, d.handle, d.collar, d.pommel, d.tip, d.hm.c, d.acc, d.wm ? d.wm.c : '', d.glow || d.bands || ''].join('|');
  return d;
}
/* the eight greatest are drawn by hand: [name, what it is good at, second gift, design] */
const WD_BEST = [
  ['Hearthfire Sceptre', 'fire', 'hp', { fam: 'metal', mat: 'Gold', sm: { c: '#a07c32', m: 'metal', rough: .3 }, am: { c: '#6a4a26', m: 'metal', rough: .32 }, acc: 'Bronze', hm: { c: '#3a1418', m: 'wood', rough: .38 }, shaft: 'twist', n: 3, tw: 6, handle: 'turned', collar: 'gems', pommel: 'claw', tip: 'cage', glow: 'bands' }],
  ['Deepwater Crook', 'water', 'mana', { fam: 'stone', mat: 'Moonstone', sm: { c: '#7e9cc4', m: 'plain', rough: .14, g: .22 }, am: { c: '#c0c5d0', m: 'metal', rough: .28 }, acc: 'Silver', hm: { c: '#c0c5d0', m: 'metal', rough: .34 }, wm: { c: '#1c2a4a', m: 'leather', rough: .6 }, turns: 9, shaft: 'sweep', bend: .019, handle: 'wrap', collar: 'cup', pommel: 'gem', tip: 'claw', glow: 'vein' }],
  ['Longwinter Spire', 'ice', 'regen', { fam: 'stone', mat: 'Quartz', sm: { c: '#a8b8c8', m: 'plain', rough: .1, g: .2 }, am: { c: '#c0c5d0', m: 'metal', rough: .28 }, acc: 'Silver', hm: { c: '#9aa2b0', m: 'metal', rough: .36 }, shaft: 'facet', sides: 6, spin: 2.094, handle: 'hex', collar: 'double', pommel: 'gem', tip: 'claw', glow: 'bands' }],
  ['Stormglass Helix', 'storm', 'speed', { fam: 'stone', mat: 'Obsidian', sm: { c: '#1b181f', m: 'plain', rough: .08, g: 0 }, am: { c: '#c0c5d0', m: 'metal', rough: .28 }, acc: 'Silver', hm: { c: '#c0c5d0', m: 'metal', rough: .34 }, wm: { c: '#26262c', m: 'leather', rough: .6 }, turns: 10, shaft: 'twist', n: 4, tw: 5, handle: 'wrap', collar: 'gems', pommel: 'claw', tip: 'cage', glow: 'bands' }],
  ['Worldroot Bough', 'earth', 'hp', { fam: 'wood', mat: 'Oak', sm: { c: '#644626', m: 'wood', rough: .5 }, am: { c: '#a07c32', m: 'metal', rough: .3 }, acc: 'Gold', hm: { c: '#2e1e14', m: 'wood', rough: .42 }, shaft: 'knot', bend: .0026, knots: [[.14, .26, 1], [.36, .2, 3.4], [.58, .28, 5.2], [.8, .18, 2.2]], handle: 'bulb', collar: 'gems', pommel: 'claw', tip: 'claw', glow: 'bands' }],
  ['Daybreak Lantern', 'light', 'regen', { fam: 'bone', mat: 'Ivory', sm: { c: '#9c9684', m: 'plain', rough: .36 }, am: { c: '#a07c32', m: 'metal', rough: .28 }, acc: 'Gold', hm: { c: '#a07c32', m: 'metal', rough: .34 }, shaft: 'bow', bend: .012, handle: 'rings', collar: 'cup', pommel: 'gem', tip: 'cage', glow: 'vein' }],
  ['Midnight Sovereign', 'shadow', 'mana', { fam: 'wood', mat: 'Ebony', sm: { c: '#231d21', m: 'wood', rough: .34 }, am: { c: '#c0c5d0', m: 'metal', rough: .28 }, acc: 'Silver', hm: { c: '#c0c5d0', m: 'metal', rough: .34 }, wm: { c: '#2a1a3c', m: 'leather', rough: .6 }, turns: 9, shaft: 'wave', bend: .0085, handle: 'wrap', collar: 'gems', pommel: 'claw', tip: 'claw', glow: 'vein', veins: 2 }],
  ['Crown of Wonders', 'all', 'hp', { fam: 'stone', mat: 'Amethyst', sm: { c: '#6a4298', m: 'plain', rough: .1, g: .24 }, am: { c: '#a07c32', m: 'metal', rough: .28 }, acc: 'Gold', hm: { c: '#a07c32', m: 'metal', rough: .34 }, shaft: 'facet', sides: 8, spin: 1.571, handle: 'turned', collar: 'gems', pommel: 'claw', tip: 'cage', glow: 'vein', veins: 2 }]];
const WANDS = (() => {
  const out = [], hash = n => { const s = Math.sin(n * 91.345 + 7.7) * 43758.5453; return s - Math.floor(s); }, best = [75, 120, 160, 195, 225, 252, 276, 299], R0 = seeded(4711);
  /* rarity: exactly 120 / 90 / 55 / 27 / 8, the rarer ones mostly later */
  const rest = [...Array(WD_N).keys()].filter(i => i && !best.includes(i)), tier = { 0: 0 }, slots = []; [[119, .75], [90, 1.1], [55, 1.6], [27, 2.4]].forEach(([n, e], t) => { for (let j = 0; j < n; j++) slots.push([Math.pow((j + .5) / n, 1 / e) + (hash(t * 131 + j) - .5) * .02, t]); }); slots.sort((a, b) => a[0] - b[0]).forEach((q, r) => tier[rest[r]] = q[1]); for (const i of best) tier[i] = 4;
  /* what each is good at: an even deck, shuffled once */
  const deck = []; for (const s of LSCH) for (let j = 0; j < 21; j++) deck.push(s); for (const [q, n] of [['hp', 32], ['mana', 32], ['regen', 24], ['speed', 24], ['all', 19]]) for (let j = 0; j < n; j++) deck.push(q); for (let j = deck.length - 1; j > 0; j--) { const q = Math.floor(R0() * (j + 1));[deck[j], deck[q]] = [deck[q], deck[j]]; }
  const names = new Set(), sigs = new Set(), say = ([q, v]) => LSCH.includes(q) ? `${SCHOOL[q].n} spells +${v}%` : q === 'hp' ? `Health +${v}` : q === 'mana' ? `Mana +${v}` : q === 'regen' ? `Mana returns ${v}% faster` : q === 'speed' ? `Move ${v}% faster` : `All spells +${v}%`, val = (q, t) => WD_VAL[LSCH.includes(q) ? 'sch' : q][t];
  out.push({ i: 0, name: 'First Wand', tier: 0, bonus: [], line: 'The wand you began with', d: { fam: 'wood', tier: 0, gem: '#ffb04a', mat: 'Oak', sm: { c: '#6e4326', m: 'wood', rough: .5 }, hm: { c: '#3a2014', m: 'wood', rough: .4 }, am: { c: '#c9a04a', m: 'metal', rough: .3 }, acc: 'Gold', shaft: 'straight', handle: 'turned', collar: 'ring', pommel: 'ball', tip: 'plain', rh: .0138, r0: .0102, r1: .0044, rx: .0188, sx: 1, ph: 0, hv: 0 } });
  for (let i = 1; i < WD_N; i++) {
    const t = tier[i], b = best.indexOf(i), main = b < 0 ? deck[i - 1] : WD_BEST[b][1], bonus = [[main, val(main, t)]]; let d, name;
    if (b >= 0 || (t === 3 && hash(i * 3.1) < .5)) { const R = seeded(i * 733 + 5), o = ['hp', 'mana', 'regen', 'speed'].filter(q => q !== main), q = b < 0 ? o[Math.floor(R() * o.length)] : WD_BEST[b][2]; bonus.push([q, val(q, t - 2)]); }
    for (let a = 0; a < 60 && !name; a++) { /* draw again until the design and the name are both new */
      const R = seeded(i * 7919 + a * 104729 + 13); if (b < 0) { d = wdMake(t, R, WD_GEM[main]); if (sigs.has(d.sig)) continue; }
      else { d = wdMake(3, R, WD_GEM[main]); Object.assign(d, { bend: 0, bands: 0, veins: 1, knots: null, wm: null, cord: 0, n: 0, spin: 0 }, WD_BEST[b][3], { tier: 4, gk: .7, pmetal: 1 }); d.r0 = Math.min(d.r0, .009); name = WD_BEST[b][0]; break; }
      const k = a => a[Math.floor(R() * a.length)], w = k(WD_WORD[main]), f = k(WD_FORM[d.shaft]), x = R(), n = x < .46 ? `${d.mat} ${w}` : x < .8 || t < 1 ? `${k(WD_ADJ[main])} ${f}` : `${f} of ${k(WD_OF[main])}`; if (!names.has(n) && n.length < 20 && !/^Iron (Crown|Shield)|^Silver (Dart|Dash|Swift)|^Gold Rush/.test(n)) name = n;
    }
    names.add(name); sigs.add(d.sig); out.push({ i, name, tier: t, bonus, line: bonus.map(say).join(' · '), d });
  }
  return out;
})();

// ---- shapes. Everything is a tube swept along a line with a radius at every ring: a turned handle, a ball, a claw's prong.
function wdBend(d) { /* where the middle of the shaft is at height y */
  const A = d.bend || 0, L = WD_TIP - WD_S0, s = d.sx || 1, p = d.ph || 0, f = { bow: u => [A * Math.sin(Math.PI * u) ** 2, 0], sweep: u => [A * u * u * (3 - 2 * u), 0], wave: u => [A * Math.sin(6.283 * u) * Math.sin(Math.PI * u) * 1.25, 0], knot: u => { const e = Math.sin(Math.PI * u); return [A * e * (Math.sin(8 * u + p) * .7 + Math.sin(14 * u + p * 2) * .3), A * e * (Math.sin(7 * u + p * 3) * .65 + Math.sin(12 * u + p) * .35)]; } }[d.shaft];
  return y => { if (!A || !f || y <= WD_S0) return [0, 0]; const q = f(Math.min(1, (y - WD_S0) / L)); return [q[0] * s, q[1]]; };
}
function wdSect(B, o) { /* a length of the wand's own body between two heights, with beads and grooves: f = [[height, half width, depth, soft]] */
  const ys = [], n = o.n || 8, f = o.f || [], h = 5e-4; for (let i = 0; i <= n; i++) ys.push(lerp(o.y0, o.y1, i / n));
  for (const [c, w, , soft] of f) for (let i = 0; i <= 4; i++) { const y = c - w * (soft ? 1.7 : 1) * Math.cos(i * Math.PI / 4); if (y > o.y0 && y < o.y1) ys.push(y); }
  ys.sort((a, b) => a - b); const rings = [];
  for (let i = 0; i < ys.length; i++) { const y = ys[i]; if (i && y - ys[i - 1] < 4e-5) continue; let r = o.r((y - o.y0) / (o.y1 - o.y0), y); for (const [c, w, dp, soft] of f) { const s = (y - c) / w; if (soft) r += dp * Math.exp(-s * s * 2.2); else if (Math.abs(s) < 1) r += dp * Math.sqrt(1 - s * s); }
    const a = B(y - h), b = B(y + h), c = B(y), T = v3(b[0] - a[0], 2 * h, b[1] - a[1]).normalize(); rings.push([c[0], y, c[1], Math.max(r, 1e-5), (y - o.y0) / (o.y1 - o.y0), T.x, T.y, T.z]); }
  return { ...o, rings };
}
function wdPath(pts, o) { /* a thin tube through free points [x, y, z, radius] */
  const rings = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], T = v3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); return [p[0], p[1], p[2], p[3], i / (pts.length - 1), T.x, T.y, T.z]; }); return { ...o, rings, cap: [1, 1] };
}
function wdTube(p) { /* the triangles of one part, with normals that stay smooth on round things and crisp at edges */
  const R = p.rings, N = p.N || 14, pos = [], V = [], U = v3(1, 0, 0), W = v3(), T = v3(), cap = p.cap || [1, 1];
  for (let i = 0; i < R.length; i++) { const r = R[i]; T.set(r[5], r[6], r[7]); if (!i && Math.abs(T.x) > .9) U.set(0, 0, 1); U.addScaledVector(T, -U.dot(T)).normalize(); W.crossVectors(T, U); const ring = [], sp = p.spin ? p.spin * r[4] : 0;
    for (let j = 0; j < N; j++) { const a = j / N * 6.2832 + sp, q = r[3] * (p.mod ? p.mod(a - sp, r[4]) : 1), c = Math.cos(a) * q, s = Math.sin(a) * q; ring.push([r[0] + U.x * c + W.x * s, r[1] + U.y * c + W.y * s, r[2] + U.z * c + W.z * s]); } V.push(ring); }
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < N; j++) { const a = V[i][j], b = V[i][(j + 1) % N], c = V[i + 1][j], e = V[i + 1][(j + 1) % N]; tri(a, b, c); tri(b, e, c); }
  if (cap[0]) { const c = R[0]; for (let j = 0; j < N; j++) tri([c[0], c[1], c[2]], V[0][(j + 1) % N], V[0][j]); } if (cap[1]) { const c = R.at(-1), L = V.at(-1); for (let j = 0; j < N; j++) tri([c[0], c[1], c[2]], L[j], L[(j + 1) % N]); }
  const n = pos.length / 9, fn = new Float32Array(n * 3), un = new Float32Array(n * 3), at = new Map(), nor = new Float32Array(pos.length), ck = Math.cos((p.flat ? 8 : 52) * Math.PI / 180), key = i => Math.round(pos[i] * 2e5) + ',' + Math.round(pos[i + 1] * 2e5) + ',' + Math.round(pos[i + 2] * 2e5);
  for (let f = 0; f < n; f++) { const i = f * 9, ax = pos[i + 3] - pos[i], ay = pos[i + 4] - pos[i + 1], az = pos[i + 5] - pos[i + 2], bx = pos[i + 6] - pos[i], by = pos[i + 7] - pos[i + 1], bz = pos[i + 8] - pos[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, L = Math.hypot(x, y, z) || 1; fn.set([x, y, z], f * 3); un.set([x / L, y / L, z / L], f * 3); for (let v = 0; v < 3; v++) { const q = key(i + v * 3), l = at.get(q); if (l) l.push(f); else at.set(q, [f]); } }
  for (let f = 0; f < n; f++) for (let v = 0; v < 3; v++) { const i = f * 9 + v * 3; let x = 0, y = 0, z = 0; for (const g of at.get(key(i))) if (un[f * 3] * un[g * 3] + un[f * 3 + 1] * un[g * 3 + 1] + un[f * 3 + 2] * un[g * 3 + 2] > ck) { x += fn[g * 3]; y += fn[g * 3 + 1]; z += fn[g * 3 + 2]; } const L = Math.hypot(x, y, z); if (L > 0) nor.set([x / L, y / L, z / L], i); else nor.set([un[f * 3], un[f * 3 + 1] || 1, un[f * 3 + 2]], i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g;
}
function wdParts(d) { /* every part of a wand, bottom to top */
  const P = [], B = wdBend(d), rh = d.rh, r0 = d.r0, r1 = d.r1, hm = d.hm, am = d.am, sm = d.sm, gm = { c: d.gem, m: 'plain', rough: .1, g: d.gk || .25 }, st = d.shaft, hd = d.handle, tip = d.tip, flat = st === 'facet';
  const yE = tip === 'flare' ? .3262 : .3268, L = yE - WD_S0, cl = (r, y) => y > -.134 && y < -.014 ? clamp(r, WD_GRIP[0], WD_GRIP[1]) : r;
  /* the plain radius of the body at every height, before any beads: handle, then a neck, then the taper of the shaft */
  const hr = { turned: u => rh * (.97 + .12 * Math.sin(Math.PI * Math.pow(u, .75))), rings: u => rh * (1.05 - .07 * u), bulb: u => rh * (.94 + .19 * Math.exp(-(((u - .22) / .2) ** 2)) + .05 * Math.exp(-(((u - .96) / .1) ** 2))), hex: u => rh * (1.13 - .06 * u), wrap: () => rh * .98 }[hd];
  const sr = u => { let r = lerp(r0, r1, u) + (flat ? 0 : 4e-4 * Math.sin(Math.PI * u)); if (st === 'knot') for (const [c, b] of d.knots) r *= 1 + b * .55 * Math.exp(-(((u - c) / .034) ** 2)); if (tip === 'flare') r += r1 * .8 * wdSm(.93, 1, u) ** 1.6; return r; };
  const rb = y => y <= WD_H1 ? cl(hr(clamp((y - WD_H0) / (WD_H1 - WD_H0), 0, 1)), y) : y < WD_S0 ? lerp(hr(1), r0, wdSm(WD_H1, WD_S0, y)) : sr(Math.min(1, (y - WD_S0) / L));
  const S = o => P.push(wdSect(B, { N: 14, cap: [1, 1], ...o })), ring = (y, w, h, mt, o = {}) => S({ y0: y - w, y1: y + w, n: 1, r: (u, yy) => rb(yy) + 2e-4, f: [[y, w, h]], ...mt, k: 'ring', cap: [0, 0], ...o });
  const ball = (x, y, z, r, mt, N = 10, o = {}) => P.push({ ...wdPath([...Array(9)].map((_, i) => { const a = i / 8 * Math.PI; return [x, y - Math.cos(a) * r, z, Math.max(1e-5, Math.sin(a) * r)]; }), { N, ...mt, k: 'stone', z, ...o }), cap: [0, 0] });
  const prongs = (n, y0, y1, Ra, Rc, Rb, t0, t1, a0, bx, mt) => { for (let j = 0; j < n; j++) { const a = a0 + j / n * 6.2832, pts = []; for (let i = 0; i <= 9; i++) { const s = i / 9, Rr = (1 - s) * (1 - s) * Ra + 2 * s * (1 - s) * Rc + s * s * Rb; pts.push([bx[0] + Math.cos(a) * Rr, lerp(y0, y1, s), bx[1] + Math.sin(a) * Rr, lerp(t0, t1, s)]); } P.push(wdPath(pts, { N: 5, ...mt, k: 'prong', z: Math.sin(a) })); } };
  /* pommel */
  const rhb = rb(WD_H0), pm = d.pmetal ? am : hm;
  if (d.pommel === 'ball') { const ry = .0128; S({ y0: -.1583 - ry, y1: -.1455, n: 12, N: 18, r: (u, y) => { const e = d.rx * Math.sqrt(Math.max(1e-9, 1 - ((y + .1583) / ry) ** 2)); return y > -.1583 ? Math.max(rhb * .86, e) : e; }, f: [[-.1583 - ry * .82, ry * .18, 0], [-.1583 - ry * .5, ry * .2, 0], [-.148, .0024, 0]], ...pm, k: 'pommel' }); ring(-.1468, .0022, .0014, d.tier ? am : hm); }
  if (d.pommel === 'cap') { const R = rhb + .0017; S({ y0: -.1668, y1: -.1452, n: 6, N: 18, r: (u, y) => y > -.158 ? R : R * Math.sqrt(Math.max(1e-6, 1 - ((-.158 - y) / .0088) ** 2)), f: [[-.1476, .002, .0012], [-.1625, .0044, 0], [-.166, .0008, 0]], ...am, k: 'pommel' }); }
  if (d.pommel === 'gem') { S({ y0: -.1575, y1: -.1452, n: 5, N: 18, r: (u, y) => rhb + .0014 + .0022 * (1 - u) ** 2, f: [[-.1475, .002, .0011], [-.1562, .0013, .0009]], ...am, k: 'pommel' }); P.push({ ...wdPath([[0, -.1792, 0, 2e-4], [0, -.1655, 0, .0122], [0, -.1612, 0, .0122], [0, -.155, 0, .008]], { N: 8, flat: 1, ...gm, k: 'cut', z: 0 }) }); }
  if (d.pommel === 'claw') { ring(-.1474, .0024, .0018, am); ball(0, -.1612, 0, .0113, gm, 14); prongs(4, -.1475, -.1722, rhb * .92, .0196, .0052, .0017, .0008, .785, [0, 0], am); }
  /* handle */
  const y0 = WD_H0, y1 = WD_H1, hy = u => lerp(y0, y1, u);
  if (hd === 'turned') S({ y0, y1, n: 14, r: (u, y) => rb(y), f: [[y0 + .0065, .0024, .0012], [y1 - .0125, .002, .001], [y1 - .0052, .0024, .0013]], ...hm, k: 'handle' });
  if (hd === 'rings') S({ y0, y1, n: 10, r: (u, y) => rb(y), f: [...Array(5)].map((_, j) => [hy(.16 + j * .17), .0024, d.hv ? .0011 : -.0011]), ...hm, k: 'handle' });
  if (hd === 'bulb') S({ y0, y1, n: 20, r: (u, y) => rb(y), f: [[y1 - .006, .0022, .0011]], ...hm, k: 'handle' });
  if (hd === 'hex') { S({ y0: y0 + .007, y1: y1 - .007, n: 3, N: 6, flat: 1, r: (u, y) => rb(y), ...hm, k: 'handle', pat: { t: 'fc', N: 6, spin: 0 } }); for (const y of [y0 + .0035, y1 - .0035]) S({ y0: y - .0037, y1: y + .0037, n: 2, r: () => rb(y) * .93, f: [[y, .0036, .0012]], ...(d.tier ? am : hm), k: 'ring' }); }
  if (hd === 'wrap') { const T = d.turns, a = d.cord ? .085 : .1, band = s => d.cord ? Math.sin(Math.PI * s) : Math.sqrt(Math.min(1, 6 * Math.min(s, 1 - s)));
    S({ y0: y0 + .008, y1: y1 - .008, n: Math.round(T * (d.cord ? 4 : 6)), N: 12, r: () => rh * .935, mod: (th, u) => { const s = T * u + th / 6.2832; return 1 + a * band(s - Math.floor(s)) * wdSm(0, .05, u) * wdSm(1, .95, u); }, ...d.wm, k: 'handle', pat: { t: 'tw', n: 1, tw: T, a: d.cord ? .5 : .32 } });
    for (const [ya, yb, yc] of [[y0, y0 + .009, y0 + .0054], [y1 - .009, y1, y1 - .0054]]) S({ y0: ya, y1: yb, n: 2, r: () => rh, f: [[yc, .0034, .0013]], ...hm, k: 'ring' }); }
  /* collar: the neck from handle to shaft, and what sits on it */
  S({ y0: y1, y1: WD_S0 + .001, n: 8, r: (u, y) => rb(y), ...(d.collar === 'stack' ? hm : sm), cap: [1, 0], k: 'neck' });
  if (d.collar === 'ring') ring(.008, .0048, .003, am);
  if (d.collar === 'double') { ring(.0028, .003, .0027, am); ring(.0185, .0024, .002, am); }
  if (d.collar === 'stack') { ring(.0022, .0042, .0036, hm); ring(.0108, .0031, .0026, hm); ring(.0176, .0023, .0018, hm); if (d.tier) ring(.0222, .0013, .0011, am); }
  if (d.collar === 'cup') S({ y0: -.0036, y1: .0145, n: 10, N: 18, r: u => hr(1) + .0007 + .0048 * Math.pow(u, 1.8), f: [[-.0014, .002, .0011]], ...am, k: 'cup' });
  if (d.collar === 'gems') { S({ y0: .0005, y1: .0155, n: 2, N: 18, r: (u, y) => rb(y) + .0012, f: [[.008, .0074, .0016]], ...am, k: 'ring' }); const n = 6, Rr = rb(.008) + .0026; for (let j = 0; j < n; j++) { const a = (j + .25) / n * 6.2832; ball(Math.cos(a) * Rr, .008, Math.sin(a) * Rr, .0027, gm, 7); } }
  /* shaft */
  const f = [], dome = tip !== 'flare' && !flat; if (dome) f.push([yE - r1 * .5, r1 * .5, 0]);
  if (st === 'bamboo') for (let j = 0; j < d.nodes; j++) { const y = WD_S0 + L * (j + .55) / (d.nodes + .25); f.push([y, .002, .001], [y + .0033, .0012, -.0004]); }
  if (st === 'ribbed') for (let j = 0; j < d.ribs; j++) f.push([WD_S0 + .012 + j * .0105, .0023, .0012 * (1 - .5 * j / d.ribs)]);
  if (st === 'knot') for (const [c] of d.knots) f.push([WD_S0 + L * c, .012, 0, 1]);
  const env = u => wdSm(0, .07, u) * wdSm(1, .9, u), shaft = { y0: WD_S0, y1: yE, r: (u, y) => sr(u) * (dome && y > yE - r1 ? Math.sqrt(Math.max(1e-6, 1 - ((y - yE + r1) / r1) ** 2)) : flat ? 1 - .5 * wdSm(.975, 1, u) : 1), f, ...sm, k: 'shaft', n: 22, N: 12, cap: [0, 1] };
  if (['bow', 'sweep', 'wave'].includes(st)) shaft.n = 40; if (st === 'knot') { shaft.n = 40; shaft.mod = (th, u) => { let q = 1; for (const [c, b, a] of d.knots) q += b * .5 * Math.exp(-(((u - c) / .03) ** 2)) * Math.cos(th - a); return q; }; }
  if (st === 'twist') { const n = d.n, a = n > 3 ? .2 : .24, tw = d.tw * d.sx; shaft.n = d.tw * 8; shaft.N = n * 6; shaft.mod = (th, u) => 1 - a * env(u) * (1 - Math.abs(Math.cos((n * th + 6.2832 * tw * u) / 2))); /* round strands with a crisp groove between, like rope */ shaft.pat = { t: 'tw', n, tw: d.tw, a: .4 }; }
  if (flat) { shaft.N = d.sides; shaft.flat = 1; shaft.spin = d.spin; shaft.n = d.spin ? 22 : 8; shaft.pat = { t: 'fc', N: d.sides, spin: d.spin }; }
  S(shaft);
  const yu = u => WD_S0 + L * u;
  if (d.bands) for (const u of d.bands > 1 ? [.3, .6] : [.42]) ring(yu(u), .003, .0009, am, flat ? { N: d.sides, flat: 1, spin: 0 } : {});
  if (d.glow === 'bands') for (const u of [.24, .5, .76]) ring(yu(u), .0017, .0007, { ...gm, g: 1 }, { k: 'glow' });
  if (d.glow === 'vein') for (let v = 0; v < (d.veins || 1); v++) { const pts = [], turns = 1.75 * d.sx; for (let i = 0; i <= 44; i++) { const u = .05 + .86 * i / 44, y = yu(u), c = B(y), a = d.ph + v * Math.PI + 6.2832 * turns * u, Rr = sr(u) * (flat ? .88 : 1) - 5e-4; pts.push([c[0] + Math.cos(a) * Rr, y, c[1] + Math.sin(a) * Rr, 9e-4 * Math.min(1, i / 3, (44 - i) / 3) + 1e-4]); } P.push(wdPath(pts, { N: 5, ...gm, g: 1, k: 'vein' })); }
  /* tip */
  const tb = B(WD_TIP);
  if (tip === 'band') ring(.305, .0034, .0011, am, flat ? { N: d.sides, flat: 1 } : {});
  if (tip === 'flare' && d.tier) S({ y0: .3236, y1: .3266, n: 2, r: (u, y) => rb(y) + 1e-4, f: [[.3251, .0015, .0007]], ...am, k: 'ring', ...(flat ? { N: d.sides, flat: 1 } : {}) });
  if (tip === 'claw') { ring(.3065, .0024, .0013, am); prongs(3, .3075, .3418, rb(.3075), .0138, .0052, .0012, .0006, d.ph, tb, am); }
  if (tip === 'cage') { ring(.3065, .0024, .0013, am); prongs(4, .3075, .3548, rb(.3075), .0196, .0004, .001, .0008, .785, tb, am); ball(tb[0], .3556, tb[1], .0019, am, 8, { k: 'ring' }); }
  return P;
}
const wdLit = c => { const k = new THREE.Color(c), h = {}; k.getHSL(h); return '#' + k.setHSL(h.h, Math.min(1, h.s * 1.25), Math.min(.93, h.l < .12 ? h.l * 1.15 : h.l * 1.55 + .03)).getHexString(); }; /* the scene's dusk light greys every colour, so the wand in the hand is painted brighter to look like its picture */
function wdGeo(W) { const list = wdParts(W.d).map(p => [wdTube(p), wdLit(p.c), { m: p.m, rough: p.rough, g: p.g }]), g = mergeParts(list, 'wood'); for (const l of list) l[0].dispose(); return g; }
const wdTipOf = W => { const b = wdBend(W.d)(WD_TIP); return [b[0], WD_TIP, b[1]]; };

// ---- the wand in your hand, and what it gives. A bonus is folded into your numbers once when a run begins and taken out again whenever
// the run is saved, so nothing ever stacks; spell power is not folded in at all, it is worked out at every hit.
const wd = { cur: 0, on: null, k: null, geo0: staffBody.geometry, made: -1, io: null };
function wdGift(W = WANDS[wd.cur]) { const o = { hp: 0, mana: 0, regen: 1, speed: 1, k: { all: 1 } }; for (const [q, v] of W.bonus) { if (q === 'hp' || q === 'mana') o[q] += v; else if (q === 'regen' || q === 'speed') o[q] *= 1 + v / 100; else o.k[q] = 1 + v / 100; } return o; }
function wdFold(s, full) { /* s = 1: put the bonus into the player's numbers. s = -1: take it out again */
  if (s > 0 === !!wd.on) return; const b = s > 0 ? wdGift() : wd.on, p = player; p.maxHp += s * b.hp; p.maxMana += s * b.mana; p.regen = s > 0 ? p.regen * b.regen : p.regen / b.regen; p.speed = s > 0 ? p.speed * b.speed : p.speed / b.speed;
  if (s > 0 && full) { p.hp += b.hp; p.mana += b.mana; } p.hp = Math.min(p.hp, p.maxHp); p.mana = Math.min(p.mana, p.maxMana); wd.on = s > 0 ? b : null;
}
function wdEquip(i, quiet) {
  i = clamp(i | 0, 0, WD_N - 1); if (i >= wdOpenN()) i = 0; const W = WANDS[i], run = game.mode !== 'menu' && wd.on; if (run) wdFold(-1); wd.cur = i; wd.k = wdGift(W).k; if (run) wdFold(1); if (!quiet) store.set('wand', i);
  if (staffBody.geometry !== wd.geo0) staffBody.geometry.dispose(); staffBody.geometry = i ? wdGeo(W) : wd.geo0; const t = i ? wdTipOf(W) : [0, WD_TIP, 0]; gem.position.set(...t); halo.position.set(...t); wdGem();
}
function wdGem() { const W = WANDS[wd.cur]; if (wd.cur && W.d.gem) { const c = new THREE.Color(W.d.gem), h = {}; c.getHSL(h); c.setHSL(h.h, 1, .5); gemMat.color.copy(c).multiplyScalar(1.5); halo.material.uniforms.c1.value.copy(c); halo.material.uniforms.c2.value.copy(c).multiplyScalar(1.3); } gem.scale.setScalar(wd.cur ? 1.7 : 1); } /* the crystal at the tip and the glow round it are the wand's own colour, whatever spell is chosen */
{ const bg = begin, hu = hurt, sv = saveRoam; const we = wear; wear = function (x) { const r = we.apply(this, arguments); wdGem(); return r; };
  begin = function (from, duel, open, learn) { wd.on = null; $('wnew').hidden = true; const r = bg.apply(this, arguments); if (from && from.p && from.p.maxHp !== undefined && !(game.roam && roam.stats)) wd.on = wdGift(); /* a run picked up where it stopped already has the bonus in its numbers */ else wdFold(1, 1); return r; };
  hurt = function (e, d, sch, o) { const k = wd.k; if (k && sch && d > 0) d *= (k[sch] || 1) * k.all; return hu(e, d, sch, o); };
  saveRoam = function () { const on = wd.on; if (on) wdFold(-1); try { return sv.apply(this, arguments); } finally { if (on) wdFold(1); } }; }

// ---- the picture of a wand, painted from the same parts. The long plain middle of the shaft is drawn a little shorter so the rest can be bigger.
const wdY = y => y < .03 ? y : y < .3 ? .03 + (y - .03) * .62 : .1974 + (y - .3), wdRGB = (c, f = 1, a = 1, lift = 1) => { const m = i => { const v = Math.min(1, parseInt(c.slice(i, i + 2), 16) / 255 * f); return Math.round((1 - (1 - v) / lift) * 255); }; return `rgba(${m(1)},${m(3)},${m(5)},${a})`; };
function wdDraw(cv, W, lock) {
  const WK = 1.4, x = cv.getContext('2d'), w = cv.width, h = cv.height, d = W.d, parts = wdParts(d).map((p, i) => ({ p, z: p.z || 0, i })).sort((a, b) => a.z - b.z || a.i - b.i), ang = Math.atan2(h, w), len = .445, s = Math.hypot(w, h) * .92 / len, tip = wdTipOf(W); tip[0] *= WK;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.translate(w / 2, h / 2); x.rotate(Math.PI / 2 - ang); x.scale(s, -s); x.translate(-tip[0] * .5, -.0365); x.lineJoin = x.lineCap = 'round';
  const edge = (R, a) => R.map((r, i) => { const p = R[Math.max(0, i - 1)], q = R[Math.min(R.length - 1, i + 1)]; let dx = q[0] - p[0], dy = wdY(q[1]) - wdY(p[1]); const l = Math.hypot(dx, dy) || 1; return [(r[0] + dy / l * r[3] * a) * WK, wdY(r[1]) - dx / l * r[3] * a]; });
  const band = (R, a, b) => { const A = edge(R, a), Bq = edge(R, b); x.beginPath(); A.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); for (let i = Bq.length - 1; i >= 0; i--) x.lineTo(Bq[i][0], Bq[i][1]); x.closePath(); };
  if (!lock) { const g = x.createRadialGradient(tip[0], wdY(tip[1]), 0, tip[0], wdY(tip[1]), .05); g.addColorStop(0, wdRGB(d.gem, 1, .5)); g.addColorStop(.4, wdRGB(d.gem, 1, .16)); g.addColorStop(1, wdRGB(d.gem, 1, 0)); x.fillStyle = g; x.beginPath(); x.arc(tip[0], wdY(tip[1]), .05, 0, 7); x.fill(); }
  for (const { p } of parts) { const R = p.rings, c = p.c, glow = (p.g || 0) > .5, metal = p.m === 'metal', gemmy = p.m === 'plain' && p.rough < .25, hi = glow ? 0 : metal ? .5 : gemmy ? .55 : p.m === 'leather' ? .1 : p.m === 'wood' ? .2 : .3;
    if (p.k === 'vein') { x.strokeStyle = wdRGB(c, 1, 1, 1.7); x.lineWidth = .0019; x.shadowColor = wdRGB(c); x.shadowBlur = lock ? 0 : w * .035; let on = 0; x.beginPath(); R.forEach((r, i) => { const front = r[2] - wdBend(d)(r[1])[1] > -.0015; if (front && on) x.lineTo(r[0] * WK, wdY(r[1])); else if (front) x.moveTo(r[0] * WK, wdY(r[1])); on = front; }); x.stroke(); x.shadowBlur = 0; continue; }
    x.save(); if (p.k === 'pommel' || p.k === 'handle' || p.k === 'shaft') { x.shadowColor = '#0009'; x.shadowBlur = w * .03; x.shadowOffsetY = w * .018; } if (glow && !lock) { x.shadowColor = wdRGB(c); x.shadowBlur = w * .05; }
    band(R, -1, 1); x.fillStyle = glow ? wdRGB(c, 1, 1, 1.5) : wdRGB(c, metal ? .95 : gemmy ? 1.2 : 1.35); x.fill(); x.restore(); if (glow) continue;
    x.save(); band(R, -1, 1); x.clip(); band(R, .15, 1.1); x.fillStyle = '#0000002e'; x.fill(); band(R, .5, 1.1); x.fillStyle = '#00000040'; x.fill(); band(R, .8, 1.1); x.fillStyle = '#00000038'; x.fill(); band(R, -1.1, -.84); x.fillStyle = '#00000026'; x.fill();
    band(R, -.7, -.12); x.fillStyle = `rgba(255,255,255,${hi * .45})`; x.fill(); band(R, -.56, -.3); x.fillStyle = `rgba(255,255,255,${hi})`; x.fill(); if (metal || gemmy) { band(R, .42, .6); x.fillStyle = `rgba(255,255,255,${hi * .35})`; x.fill(); }
    const P = p.pat, at = (u, a) => { let i = 1; while (i < R.length - 1 && R[i][4] < u) i++; const A = R[i - 1], Bq = R[i], t = clamp((u - A[4]) / ((Bq[4] - A[4]) || 1), 0, 1); return [(lerp(A[0], Bq[0], t) + lerp(A[3], Bq[3], t) * a) * WK, wdY(lerp(A[1], Bq[1], t))]; };
    if (P && P.t === 'tw') { const gap = P.n / (2 * P.tw), step = 1 / P.tw / Math.max(1, P.n > 2 ? P.n / 2 : 1); for (const [off, col, lw] of [[0, `rgba(0,0,0,${P.a})`, .28], [.24, `rgba(255,255,255,${P.a * .4})`, .2]]) { x.strokeStyle = col; for (let u0 = -gap; u0 < 1; u0 += step) { x.beginPath(); x.lineWidth = R[Math.floor(R.length / 2)][3] * lw; for (let j = 0; j <= 6; j++) { const u = u0 + gap * (j / 6) + off * step, q = at(clamp(u, 0, 1), Math.cos(Math.PI * j / 6) * (d.sx || 1)); j ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); } x.stroke(); } } }
    if (P && P.t === 'fc') { for (let j = 0; j < P.N; j++) { x.beginPath(); let on = 0; for (let i = 0; i <= 12; i++) { const u = i / 12, a = j / P.N * 6.2832 + .26 + (P.spin || 0) * u, front = Math.sin(a) > .05, q = at(u, Math.cos(a)); if (front && on) x.lineTo(q[0], q[1]); else if (front) x.moveTo(q[0], q[1]); on = front; } x.strokeStyle = '#ffffff5a'; x.lineWidth = R[0][3] * .13; x.stroke(); } }
    if (p.k === 'cut') { const a = R[1], b = R[0]; x.beginPath(); x.moveTo((a[0] - a[3]) * WK, wdY(a[1])); x.lineTo(b[0] * WK, wdY(b[1])); x.lineTo((a[0] + a[3]) * WK, wdY(a[1])); x.moveTo((a[0] - a[3] * .35) * WK, wdY(a[1])); x.lineTo(b[0] * WK, wdY(b[1])); x.lineTo((a[0] + a[3] * .4) * WK, wdY(a[1])); x.strokeStyle = '#ffffff66'; x.lineWidth = .0007; x.stroke(); }
    x.restore(); band(R, -1, 1); x.strokeStyle = '#00000066'; x.lineWidth = .0007; x.stroke(); }
  if (!lock) { const [tx, , ] = tip, ty = wdY(tip[1]), r = .0085; x.shadowColor = wdRGB(d.gem); x.shadowBlur = w * .07; x.fillStyle = wdRGB(d.gem, 1, 1, 2.4); x.beginPath(); x.moveTo(tx, ty + r * 1.25); x.lineTo(tx + r * .8, ty); x.lineTo(tx, ty - r * 1.25); x.lineTo(tx - r * .8, ty); x.closePath(); x.fill(); x.shadowBlur = 0; x.fillStyle = '#ffffffb0'; x.beginPath(); x.moveTo(tx, ty + r * 1.25); x.lineTo(tx - r * .8, ty); x.lineTo(tx, ty); x.closePath(); x.fill(); }
  else { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#254438f2'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
}

// ---- the Wands screen, the button that opens it, and the card that tells you of a new one after a duel
function wdCard(W, open, s) { const n = wdNeed(W.i) - s; return `<button class="wc t${W.tier}${open ? '' : ' lock'}${W.i === wd.cur ? ' on' : ''}" data-i="${W.i}"><canvas width="0" height="0"></canvas><b>${W.name}</b><span>${open ? W.line : `${n} more star${n > 1 ? 's' : ''}`}</span></button>`; }
function wdNow() { const W = WANDS[wd.cur], n = wdOpenN(), s = wdStarsNow(), N = $('wnow'); N.className = 't' + W.tier; N.querySelector('b').textContent = W.name; N.querySelector('i').textContent = WD_TIER[W.tier][0]; N.querySelector('span').textContent = W.line; N.querySelector('em').textContent = n < WD_N ? `Next wand at ${wdNeed(n)} ★` : 'You have them all'; wdDraw(N.querySelector('canvas'), W); $('wcount').innerHTML = `${n} / ${WD_N}<small>★ ${s}</small>`; }
function wdScreen() {
  const s = wdStarsNow(), n = wdOpenN(s), G = $('wgrid'); $('wnew').hidden = true;
  if (wd.made !== s) { /* cards are rebuilt only when the stars have changed; a picture is painted when its card scrolls near, and let go when it is far away again */
    wd.made = s; G.innerHTML = WANDS.map(W => wdCard(W, W.i < n, s)).join(''); wd.io?.disconnect(); wd.io = new IntersectionObserver(es => { for (const e of es) { const c = e.target.firstChild, i = +e.target.dataset.i; if (e.isIntersecting && !c.width) { c.width = 220; c.height = 176; wdDraw(c, WANDS[i], i >= n); } else if (!e.isIntersecting && c.width) c.width = c.height = 0; } }, { root: G, rootMargin: '500px' }); for (const c of G.children) wd.io.observe(c); }
  for (const c of G.children) c.classList.toggle('on', +c.dataset.i === wd.cur); wdNow(); $('wandsdot').hidden = true; store.set('wlook', n); show('wands'); G.children[wd.cur].scrollIntoView({ block: 'center' });
}
function wdLadder() { /* on the road screen: is there a wand you have not been told about? The card stays until you play or look at your wands */
  const n = wdOpenN(), seen = store.get('wseen', 1), C = $('wnew'); $('wandsdot').hidden = n <= store.get('wlook', 1); if (n <= seen) return;
  const W = WANDS[n - 1], more = n - seen - 1; store.set('wseen', n); C.className = 't' + W.tier; C.hidden = false; C.querySelector('small').textContent = more ? `${more + 1} new wands` : W.tier ? `New ${WD_TIER[W.tier][0]} wand` : 'New wand'; C.querySelector('b').textContent = W.name; C.querySelector('span').textContent = W.line;
  const b = C.querySelector('button'); b.disabled = false; b.textContent = 'Equip'; b.dataset.i = W.i; wdDraw(C.querySelector('canvas'), W);
}
{ const S = document.createElement('div'); S.className = 'screen'; S.id = 'wands'; S.hidden = true;
  S.innerHTML = '<header><h2>Wands</h2><span id="wcount"></span><button class="alt wback">Back</button></header><div id="wnow"><canvas width="300" height="240"></canvas><p><small>In your hand</small><b></b><i></i><span></span><em></em></p></div><div id="wgrid"></div>'; document.body.appendChild(S);
  const css = document.createElement('style'); css.textContent = '#wands{background:#0c2b1ff5;gap:10px}#wands header{display:flex;align-items:center;gap:12px}#wands h2{font-size:clamp(32px,8.5vw,50px);margin-right:auto}#wcount{font-size:22px;color:var(--sand);text-align:right;line-height:1}#wcount small{display:block;font-size:16px;color:var(--gold);margin-top:3px}#wands header .alt{background:#ffffff14;padding:0 18px;white-space:nowrap}'
    + '.t0{--k:#d9d2c0}.t1{--k:#7fe096}.t2{--k:#6fb8ff}.t3{--k:#cf9bff}.t4{--k:#ffc94a}'
    + '#wnow{display:flex;align-items:center;gap:12px;padding:6px 14px 6px 6px;border-radius:18px;background:radial-gradient(circle at 12% 50%,color-mix(in srgb,var(--k) 26%,#0000),#0000 60%),#06201699;box-shadow:0 0 0 2px var(--gold);flex:none}#wnow canvas{width:110px;height:88px;flex:none}#wnow p{margin:0;display:grid;gap:1px;line-height:1.1;min-width:0}#wnow small{font-size:14px;color:var(--gold)}#wnow b{font-size:24px;color:var(--sand)}#wnow i{font-style:normal;font-size:15px;color:var(--k)}#wnow span{font-size:17px}#wnow em{font-style:normal;font-size:14px;opacity:.7}'
    + '#wgrid{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;align-content:start;padding:3px;margin:0 -3px;scrollbar-width:none}'
    + '.wc{position:relative;display:grid;justify-items:center;align-content:start;gap:2px;padding:4px 4px 8px;border-radius:14px;background:radial-gradient(circle at 50% 34%,color-mix(in srgb,var(--k) 20%,#0000),#0000 70%),#ffffff0f;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--k) 45%,#0000);line-height:1.05;min-height:150px;touch-action:pan-y;contain:content}.wc canvas{width:100%;aspect-ratio:5/4;display:block}.wc b{font-size:15px;color:var(--k);text-wrap:balance;text-align:center}.wc span{font-size:13px;font-weight:600;text-align:center;text-wrap:balance;opacity:.92}'
    + '.wc.lock{background:#00000033;box-shadow:inset 0 0 0 1.5px #ffffff14}.wc.lock b{opacity:.55}.wc.lock span{color:var(--gold);opacity:.8}.wc.on{box-shadow:inset 0 0 0 3px var(--gold),0 0 14px #f3c95e66;background:radial-gradient(circle at 50% 34%,color-mix(in srgb,var(--k) 30%,#0000),#0000 70%),#f3c95e24}.wc.on::after{content:"Equipped";position:absolute;left:50%;top:-1px;transform:translateX(-50%);padding:2px 9px 3px;border-radius:0 0 9px 9px;background:var(--gold);color:#3a1208;font-size:12px;font-weight:700}.wc:not(.lock):active{background-color:#ffffff2e}'
    + '#wnew{display:flex;align-items:center;gap:8px;padding:3px 8px 3px 3px;border-radius:16px;background:radial-gradient(circle at 12% 50%,color-mix(in srgb,var(--k) 36%,#0000),#0000 60%),#071f16f2;box-shadow:0 0 0 2px var(--gold),0 0 22px #f3c95e55;animation:wnew .5s cubic-bezier(.2,1.4,.4,1) both;text-align:left;width:min(100%,360px);box-sizing:border-box}#wnew[hidden]{display:none}#ladder #wnew canvas{position:static;width:64px;height:51px;flex:none}#wnew p{margin:0;display:grid;line-height:1.08;min-width:0;flex:1}#wnew small{font-size:12px;color:var(--k);letter-spacing:.05em;text-transform:uppercase}#wnew b{font-size:18px;color:var(--sand)}#wnew span{font-size:13.5px;font-weight:600}#wnew button{flex:none;min-height:40px;padding:0 14px;border-radius:20px;background:var(--gold);color:#3a1208;font-weight:700;font-size:17px}#wnew button:disabled{background:#ffffff1f;color:#fff}@keyframes wnew{from{transform:scale(.7);opacity:0}}'
    + '.wbtn{position:relative}.wdot{position:absolute;right:calc(50% - 22px);top:0;width:11px;height:11px;border-radius:50%;background:var(--red);box-shadow:0 0 0 2px var(--gold)}.wdot[hidden]{display:none}'
    + '@media(orientation:landscape){#ladder .lbot:has(#wnew:not([hidden])){display:flex;flex-wrap:wrap;justify-content:center}#wnew{width:auto;max-width:340px}}'
    + '@media(max-height:500px){#wands{display:grid;grid-template:auto 1fr/minmax(190px,25%) 1fr;gap:8px 16px}#wands header{flex-wrap:wrap;gap:4px 10px}#wands h2{font-size:32px;flex-basis:100%}#wcount{text-align:left;margin-right:auto;font-size:19px}#wands header .alt{min-height:40px}#wnow{grid-area:2/1;flex-direction:column;text-align:center;padding:6px 8px 10px;gap:2px;align-self:start}#wnow canvas{width:min(100%,170px);height:auto;aspect-ratio:5/4}#wnow p{justify-items:center}#wnow b{font-size:21px}#wgrid{grid-area:1/2/3/3}}';
  document.head.appendChild(css);
  S.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; audio(); if (b.classList.contains('wback')) { sfx('tap', .5); show('menu'); return; } if (!b.dataset.i) return; if (b.classList.contains('lock')) { sfx('nope', .4); return; } wdEquip(+b.dataset.i); sfx('up', .5); for (const c of $('wgrid').children) c.classList.toggle('on', c === b); wdNow(); });
  /* the road screen: a round wand button beside the spellbook, and a card above the buttons for a newly earned wand */
  const L = ladder.el, C = document.createElement('div'); C.id = 'wnew'; C.hidden = true; C.innerHTML = '<canvas width="200" height="160"></canvas><p><small></small><b></b><span></span></p><button></button>'; L.querySelector('.lbot').prepend(C);
  C.querySelector('button').addEventListener('click', e => { const b = e.currentTarget; wdEquip(+b.dataset.i); sfx('up', .5); b.disabled = true; b.textContent = 'Equipped'; });
  const wb = document.createElement('button'); wb.className = 'ltab wbtn'; wb.setAttribute('aria-label', 'Wands'); wb.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 26L20.500 11.500" stroke="#3a1208" stroke-width="6.400" stroke-linecap="round"/><path d="M6 26L20.500 11.500" stroke="#c98a4a" stroke-width="3.600" stroke-linecap="round"/><path d="M6 26l4.500-4.500" stroke="#6a3c1c" stroke-width="3.600" stroke-linecap="round"/><path d="M22.500 2.500l1.700 4 4.300.300-3.300 2.800 1 4.200-3.700-2.300-3.700 2.300 1-4.200-3.300-2.800 4.300-.300z" fill="#ffd24a" stroke="#3a1208" stroke-width="1.300" stroke-linejoin="round"/></svg><span>Wands</span><i class="wdot" id="wandsdot" hidden></i>'; L.querySelector('.ltabs').insertBefore(wb, L.querySelector('.llearn')); wb.addEventListener('click', () => { sfx('tap', .5); wdScreen(); });
  const ld = ladderDraw; ladderDraw = function () { ld(); wdLadder(); };
  wdEquip(store.get('wand', 0), 1); }
