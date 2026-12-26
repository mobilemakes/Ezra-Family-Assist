// Creature models (foes, summons, the staff) and how foes think.
const MODELS = {
  gloom: () => ({ // hunched, big-eared goblin of shadow
    body: [[geo.blob, '#3b3a5e', { p: [0, .72, 0], s: [.42, .46, .38] }], [geo.ball, '#4a4a74', { p: [0, 1.2, .14], s: [.34, .3, .32] }], [geo.cone, '#4a4a74', { p: [.48, 1.32, .05], r: [0, 0, -1.25], s: [.12, .52, .07] }], [geo.cone, '#4a4a74', { p: [-.48, 1.32, .05], r: [0, 0, 1.25], s: [.12, .52, .07] }],
      [geo.ball, '#ffd23a', { p: [.13, 1.24, .42], s: [.075, .09, .05], g: 3 }], [geo.ball, '#ffd23a', { p: [-.13, 1.24, .42], s: [.075, .09, .05], g: 3 }], [geo.box, '#171629', { p: [0, 1.06, .43], s: [.26, .05, .06] }], ...[-.09, 0, .09].map(x => [geo.cone, '#f3ead0', { p: [x, 1.05, .46], r: [Math.PI, 0, 0], s: [.025, .08, .02] }]),
      ...[0, 1, 2].map(i => [geo.cone, '#6a5fa0', { p: [0, 1.0 - i * .22, -.36], r: [-.9, 0, 0], s: [.07, .3, .07] }]), [geo.torus, '#8a5a34', { p: [0, .55, 0], r: [1.57, 0, 0], s: [.4, .36, .7] }]],
    armR: [[geo.taper, '#4a4a74', { p: [0, -.25, 0], s: [.09, .5, .09] }], ...[-.05, 0, .05].map(x => [geo.cone, '#e9dfc4', { p: [x, -.6, .04], r: [Math.PI, 0, 0], s: [.025, .2, .025] }])], armL: 'armR', legR: [[geo.taper, '#33325a', { p: [0, -.17, 0], s: [.1, .36, .1] }], [geo.ball, '#33325a', { p: [0, -.34, .07], s: [.1, .06, .17] }]], legL: 'legR',
    at: { armR: [.42, .95, .1], armL: [-.42, .95, .1], legR: [.18, .4, 0], legL: [-.18, .4, 0] },
  }),
  hexer: () => ({ // robed dark wizard in a silver mask
    body: [[new THREE.ConeGeometry(.55, 1.5, 9, 3, true), '#1d1b28', { p: [0, .85, 0], flat: 1 }], [geo.blob, '#2b2838', { p: [0, 1.45, 0], s: [.36, .28, .28] }], [geo.cone, '#2b2838', { p: [0, 1.98, -.07], r: [-.22, 0, 0], s: [.3, .8, .32] }], [geo.ball, '#1a0d18', { p: [0, 1.74, .07], s: [.22, .24, .2] }], [geo.oct, '#cfd6e2', { p: [0, 1.73, .23], s: [.13, .22, .05], flat: 1 }], [geo.ball, '#58ff86', { p: [.05, 1.76, .28], s: [.026, .05, .02], g: 4 }], [geo.ball, '#58ff86', { p: [-.05, 1.76, .28], s: [.026, .05, .02], g: 4 }],
      [geo.torus, '#e0a848', { p: [0, 1.28, 0], r: [1.57, 0, 0], s: [.33, .3, .6], g: .15 }], [geo.oct, '#58ff86', { p: [0, 1.2, .32], s: [.07, .11, .05], g: 2 }]],
    armR: [[geo.taper, '#2b2838', { p: [0, -.22, .1], r: [-.5, 0, 0], s: [.13, .5, .13] }], [geo.cone, '#5a4030', { p: [0, -.38, .55], r: [1.2, 0, 0], s: [.028, .62, .028] }], [geo.oct, '#58ff86', { p: [0, -.27, .86], s: .055, g: 4 }]], armL: [[geo.taper, '#2b2838', { p: [0, -.22, .1], r: [-.5, 0, 0], s: [.13, .5, .13] }]],
    at: { armR: [.36, 1.45, 0], armL: [-.36, 1.45, 0] }, hover: .25,
  }),
  bat: () => ({
    body: [[geo.blob, '#2458c8', { p: [0, 0, 0], s: [.24, .24, .32] }], [geo.ball, '#3f7cf0', { p: [0, .12, .26], s: .17 }], [geo.cone, '#3f7cf0', { p: [.1, .32, .24], s: [.06, .2, .04] }], [geo.cone, '#3f7cf0', { p: [-.1, .32, .24], s: [.06, .2, .04] }], [geo.ball, '#ffffff', { p: [.07, .15, .4], s: .04, g: 4 }], [geo.ball, '#ffffff', { p: [-.07, .15, .4], s: .04, g: 4 }]],
    wingR: [[tri([0, 0, .1, .75, .3, 0, .45, -.02, -.4]), '#7ab8ff', { g: .12 }], [tri([0, 0, .1, .45, -.02, -.4, 0, 0, -.25]), '#5a9af0', { g: .1 }], [tri([.75, .3, 0, 1.15, .02, -.3, .45, -.02, -.4]), '#a8d4ff', { g: .12 }]], wingL: 'wingR', at: { wingR: [.14, .05, 0], wingL: [-.14, .05, 0] }, hover: 1.7, side: 2,
  }),
  wraith: () => ({ // hooded, faceless, drains the warmth out of you
    body: [[new THREE.ConeGeometry(.66, 2.3, 9, 5, true), '#14161f', { p: [0, 1.2, 0], flat: 1 }], [new THREE.ConeGeometry(.9, 1.5, 7, 2, true), '#0d0f17', { p: [0, 1.5, -.1], r: [.14, 0, 0], flat: 1 }], ...[-.4, -.15, .15, .42].map((x, i) => [tri([x - .13, .35, .1, x + .13, .35, .1, x * 1.4, -.45 - (i % 2) * .2, -.25]), '#0d0f17']),
      [geo.ball, '#0d0f17', { p: [0, 2.1, -.03], s: [.33, .38, .33] }], [geo.cone, '#0d0f17', { p: [0, 2.42, -.17], r: [-.6, 0, 0], s: [.27, .55, .28] }], [geo.torus, '#1f2330', { p: [0, 2.06, .2], r: [.15, 0, 0], s: [.24, .3, .5] }], [geo.ball, '#000', { p: [0, 2.06, .17], s: [.2, .26, .15] }], [geo.ball, '#8fb8d0', { p: [0, 1.95, .315], s: [.045, .06, .02], g: .8 }]],
    armR: [[geo.taper, '#14161f', { p: [0, -.28, .05], s: [.15, .65, .15] }], ...[-.06, -.02, .02, .06].map(x => [geo.cone, '#8d978f', { p: [x, -.78, .08], r: [Math.PI, 0, x * 3], s: [.018, .4, .018], g: .15 }])], armL: 'armR', at: { armR: [.42, 1.8, .15], armL: [-.42, 1.8, .15] }, hover: .4, side: 2,
  }),
  brute: () => ({ // mountain troll with a club
    body: [[geo.blob, '#7f8a70', { p: [0, 1.65, 0], s: [.92, .95, .78] }], [geo.blob, '#98a184', { p: [0, 1.45, .22], s: [.68, .7, .62] }], [geo.blob, '#7f8a70', { p: [0, 2.35, .05], s: [.72, .35, .5] }], [geo.ball, '#8a957a', { p: [0, 2.72, .2], s: [.3, .32, .3] }], [geo.ball, '#98a184', { p: [0, 2.67, .5], s: [.1, .09, .1] }], [geo.cone, '#8a957a', { p: [.36, 2.76, .15], r: [0, 0, -1.4], s: [.1, .3, .05] }], [geo.cone, '#8a957a', { p: [-.36, 2.76, .15], r: [0, 0, 1.4], s: [.1, .3, .05] }], [geo.ball, '#ffb03a', { p: [.11, 2.8, .46], s: .04, g: 3 }], [geo.ball, '#ffb03a', { p: [-.11, 2.8, .46], s: .04, g: 3 }], [geo.box, '#6d765f', { p: [0, 2.88, .42], s: [.42, .07, .14] }], [geo.box, '#3a2f2a', { p: [0, 2.53, .44], s: [.26, .05, .08] }], [geo.cone, '#efe6cc', { p: [.09, 2.6, .5], s: [.03, .13, .03] }], [geo.cone, '#efe6cc', { p: [-.09, 2.6, .5], s: [.03, .13, .03] }],
      [new THREE.ConeGeometry(.95, .95, 9, 1, true), '#6b4a34', { p: [0, .98, 0], flat: 1 }], [geo.torus, '#3e2c20', { p: [0, 1.28, .02], r: [1.57, 0, 0], s: [.8, .72, 1] }]],
    armR: [[geo.blob, '#7f8a70', { p: [0, -.45, 0], s: [.27, .65, .27] }], [geo.blob, '#8a957a', { p: [0, -1.15, .08], s: [.28, .28, .28] }], [geo.taper, '#5a3e2a', { p: [0, -1.15, .85], r: [-1.4, 0, 0], s: [.27, 1.9, .27], flat: 1 }], ...[0, 1, 2].map(i => [geo.cone, '#9aa0a8', { p: [Math.cos(i * 2.1) * .25, -1.05 + Math.sin(i * 2.1) * .25, 1.4], r: [0, 0, i * 2.1 - 1.57], s: [.06, .24, .06] }])], armL: [[geo.blob, '#7f8a70', { p: [0, -.45, 0], s: [.27, .65, .27] }], [geo.blob, '#8a957a', { p: [0, -1.15, .08], s: [.28, .3, .28] }]],
    legR: [[geo.blob, '#7f8a70', { p: [0, -.35, 0], s: [.3, .5, .32] }], [geo.blob, '#8a957a', { p: [0, -.72, .15], s: [.27, .13, .42] }]], legL: 'legR', at: { armR: [.98, 2.25, .05], armL: [-.98, 2.25, .05], legR: [.38, .82, 0], legL: [-.38, .82, 0] }, side: 2,
  }),
  king: () => ({ // the Hollow King: antlered, armoured, burning inside
    body: [[new THREE.ConeGeometry(1.15, 2.6, 10, 3, true), '#2a2038', { p: [0, 1.35, 0], flat: 1 }], [geo.taper, '#4a3f66', { p: [0, 2.5, 0], r: [Math.PI, 0, 0], s: [.75, 1.1, .5], flat: 1 }], [geo.oct, '#ff9a3a', { p: [0, 2.55, .45], s: [.17, .36, .12], g: 3.5 }], [geo.blob, '#d8a850', { p: [.86, 2.95, 0], s: [.42, .3, .42] }], [geo.blob, '#d8a850', { p: [-.86, 2.95, 0], s: [.42, .3, .42] }], [geo.cone, '#d8a850', { p: [1.12, 3.28, 0], r: [0, 0, -.5], s: [.12, .6, .12] }], [geo.cone, '#d8a850', { p: [-1.12, 3.28, 0], r: [0, 0, .5], s: [.12, .6, .12] }],
      [geo.ball, '#efe6d2', { p: [0, 3.42, .08], s: [.3, .37, .31] }], [geo.taper, '#efe6d2', { p: [0, 3.16, .24], s: [.15, .28, .13] }], [geo.ball, '#120a18', { p: [.12, 3.46, .32], s: [.085, .1, .07] }], [geo.ball, '#120a18', { p: [-.12, 3.46, .32], s: [.085, .1, .07] }], [geo.ball, '#ffb03a', { p: [.12, 3.46, .37], s: .04, g: 7 }], [geo.ball, '#ffb03a', { p: [-.12, 3.46, .37], s: .04, g: 7 }], [geo.torus, '#ffcf6a', { p: [0, 3.68, .05], r: [1.57, 0, 0], s: [.32, .32, .8], g: .4 }],
      ...[-1, 1].flatMap(s => [[0, .5, .35, .9], [.45, .95, .75, .6], [.2, .75, -.3, .5], [.62, 1.2, .1, .5]].map(([x, y, r, h]) => [geo.cone, '#cbb894', { p: [s * (.3 + x), 3.6 + y, 0], r: [0, 0, -s * r], s: [.07, h * 1.15, .07] }])), [new THREE.ConeGeometry(1.25, 2.9, 8, 3, true, 1.9, 2.5), '#7a1f3a', { p: [0, 1.65, -.12], flat: 1 }]],
    armR: [[geo.taper, '#4a3f66', { p: [0, -.45, 0], s: [.2, 1, .2] }], [geo.ball, '#d8a850', { p: [0, -1, 0], s: .2 }], [geo.box, '#30283c', { p: [0, -1, .3], r: [1.4, 0, 0], s: [.08, .6, .08] }], [geo.box, '#ffb45a', { p: [0, -.72, 1.75], r: [1.4, 0, 0], s: [.24, 2.4, .05], g: 1.1 }], [geo.box, '#d8a850', { p: [0, -.95, .6], r: [1.4, 0, 0], s: [.6, .1, .13] }]], armL: [[geo.taper, '#4a3f66', { p: [0, -.45, 0], s: [.2, 1, .2] }], [geo.ball, '#ffb03a', { p: [0, -1.05, .1], s: .17, g: 3 }]],
    at: { armR: [.98, 2.85, 0], armL: [-.98, 2.85, 0] }, hover: .1, side: 2,
  }),
  // ---- things you can summon or turn foes into
  frog: () => ({ body: [[geo.ball, '#6cc04a', { p: [0, .22, 0], s: [.26, .2, .3] }], [geo.ball, '#d9e8a0', { p: [0, .16, .1], s: [.2, .13, .22] }], ...[-1, 1].flatMap(s => [[geo.ball, '#6cc04a', { p: [s * .12, .42, .14], s: .085 }], [geo.ball, '#1a2010', { p: [s * .13, .44, .2], s: .045 }], [geo.ball, '#58a83c', { p: [s * .24, .12, -.1], s: [.1, .12, .2] }], [geo.ball, '#58a83c', { p: [s * .19, .04, .24], s: [.07, .04, .1] }]])] }),
  wolf: () => ({ body: [[geo.blob, '#3fd6a0', { p: [0, .72, -.1], s: [.27, .3, .62], g: .5 }], [geo.blob, '#7af0c0', { p: [0, .85, .35], s: [.27, .32, .3], g: .5 }], [geo.ball, '#8ffad0', { p: [0, 1.08, .68], s: [.19, .19, .22], g: .5 }], [geo.taper, '#8ffad0', { p: [0, 1.02, .93], r: [1.57, 0, 0], s: [.1, .28, .09], g: .5 }], [geo.cone, '#3fd6a0', { p: [.11, 1.32, .62], s: [.06, .22, .05], g: .5 }], [geo.cone, '#3fd6a0', { p: [-.11, 1.32, .62], s: [.06, .22, .05], g: .5 }], [geo.cone, '#7af0c0', { p: [0, .85, -.95], r: [-2, 0, 0], s: [.13, .75, .13], g: .6 }], [geo.ball, '#fff', { p: [.08, 1.13, .85], s: .03, g: 5 }], [geo.ball, '#fff', { p: [-.08, 1.13, .85], s: .03, g: 5 }]], legR: [[geo.taper, '#3fd6a0', { p: [0, -.3, .35], s: [.07, .6, .07], g: .4 }], [geo.taper, '#3fd6a0', { p: [0, -.3, -.5], s: [.07, .6, .07], g: .4 }]], legL: 'legR', at: { legR: [.17, .6, 0], legL: [-.17, .6, 0] } }),
  hawk: () => ({ body: [[geo.blob, '#7a8cff', { s: [.2, .2, .45], g: .5 }], [geo.ball, '#dfe6ff', { p: [0, .1, .42], s: .15, g: .5 }], [geo.cone, '#ffc84a', { p: [0, .07, .6], r: [1.57, 0, 0], s: [.05, .18, .05], g: .5 }], [tri([0, 0, -.35, .25, 0, -.95, -.25, 0, -.95]), '#9aa8ff', { g: .7 }]], wingR: [[tri([0, 0, .25, .9, .1, .15, .6, 0, -.4]), '#8a9aff', { g: .7 }], [tri([0, 0, .25, .6, 0, -.4, 0, 0, -.3]), '#6a7aff', { g: .6 }], [tri([.9, .1, .15, 1.6, .05, -.35, .6, 0, -.4]), '#dfe6ff', { g: .9 }]], wingL: 'wingR', at: { wingR: [.12, .05, 0], wingL: [-.12, .05, 0] }, side: 2 }),
  imp: () => ({ body: [[geo.blob, '#e0482a', { p: [0, .55, 0], s: [.24, .3, .2] }], [geo.ball, '#f0603a', { p: [0, .98, .04], s: .24 }], [geo.cone, '#ffd8a0', { p: [.15, 1.25, 0], r: [0, 0, -.4], s: [.05, .25, .05] }], [geo.cone, '#ffd8a0', { p: [-.15, 1.25, 0], r: [0, 0, .4], s: [.05, .25, .05] }], [geo.ball, '#fff2a0', { p: [.09, 1.02, .24], s: .045, g: 4 }], [geo.ball, '#fff2a0', { p: [-.09, 1.02, .24], s: .045, g: 4 }], [tri([.1, .75, -.15, .6, 1.1, -.35, .45, .6, -.3]), '#ff8a4a', { g: .5 }], [tri([-.1, .75, -.15, -.6, 1.1, -.35, -.45, .6, -.3]), '#ff8a4a', { g: .5 }]], armR: [[geo.taper, '#e0482a', { p: [0, -.16, .05], s: [.06, .35, .06] }], [geo.ball, '#ffc23a', { p: [0, -.36, .1], s: .1, g: 3.5 }]], armL: 'armR', at: { armR: [.26, .74, 0], armL: [-.26, .74, 0] }, hover: .4, side: 2 }),
  treant: () => ({ body: [[geo.taper, '#6a4a32', { p: [0, 1.4, 0], s: [.5, 2, .45], flat: 1 }], [geo.blob, '#5cae4a', { p: [0, 2.95, 0], s: [1.1, .75, 1] }], [geo.blob, '#7cc85a', { p: [.6, 2.7, .3], s: [.6, .5, .6] }], [geo.blob, '#4a9a44', { p: [-.6, 2.7, -.1], s: [.65, .5, .6] }], [geo.ball, '#d8ff7a', { p: [.14, 1.9, .36], s: [.07, .09, .05], g: 4 }], [geo.ball, '#d8ff7a', { p: [-.14, 1.9, .36], s: [.07, .09, .05], g: 4 }]], armR: [[geo.taper, '#6a4a32', { p: [0, -.5, 0], r: [Math.PI, 0, 0], s: [.22, 1.2, .2], flat: 1 }], ...[-.2, 0, .2].map(x => [geo.cone, '#6a4a32', { p: [x, -1.2, .1], r: [Math.PI, 0, x], s: [.06, .4, .06] }])], armL: 'armR', legR: [[geo.taper, '#5a3e2a', { p: [0, -.25, 0], s: [.25, .55, .28], flat: 1 }]], legL: 'legR', at: { armR: [.6, 2.05, 0], armL: [-.6, 2.05, 0], legR: [.25, .5, 0], legL: [-.25, .5, 0] } }),
  golem: () => ({ body: [[geo.rock, '#a89878', { p: [0, 1.6, 0], s: [.85, .75, .62], flat: 1 }], [geo.rock, '#8a7c62', { p: [0, .98, 0], s: [.5, .42, .42], flat: 1 }], [geo.rock, '#b8a888', { p: [0, 2.3, .1], s: [.33, .32, .32], flat: 1 }], [geo.oct, '#4affb0', { p: [0, 1.68, .6], s: [.17, .24, .1], g: 3 }], [geo.box, '#4affb0', { p: [0, 2.34, .4], s: [.32, .06, .06], g: 4 }]], armR: [[geo.rock, '#a89878', { p: [0, -.3, 0], s: [.24, .42, .24], flat: 1 }], [geo.rock, '#b8a888', { p: [0, -.95, .05], s: [.36, .4, .36], flat: 1 }]], armL: 'armR', legR: [[geo.rock, '#8a7c62', { p: [0, -.35, 0], s: [.27, .45, .3], flat: 1 }]], legL: 'legR', at: { armR: [.86, 1.85, 0], armL: [-.86, 1.85, 0], legR: [.3, .7, 0], legL: [-.3, .7, 0] } }),
  stag: () => ({ body: [[geo.blob, '#cfe6ff', { p: [0, 1.15, -.1], s: [.28, .32, .62], g: .5 }], [geo.taper, '#e6f2ff', { p: [0, 1.6, .5], r: [.5, 0, 0], s: [.16, .75, .16], g: .5 }], [geo.ball, '#fff', { p: [0, 1.98, .74], s: [.13, .14, .22], g: .5 }], ...[-1, 1].flatMap(s => [[0, .2, .3, .5], [.17, .5, .8, .4], [.1, .52, 0, .4]].map(([x, y, r, h]) => [geo.cone, '#ffe9a8', { p: [s * (.1 + x), 2.1 + y, .62], r: [0, 0, -s * r], s: [.03, h, .03], g: 2 }]))], legR: [[geo.taper, '#cfe6ff', { p: [0, -.45, .35], r: [Math.PI, 0, 0], s: [.06, .95, .06], g: .4 }], [geo.taper, '#cfe6ff', { p: [0, -.45, -.5], r: [Math.PI, 0, 0], s: [.06, .95, .06], g: .4 }]], legL: 'legR', at: { legR: [.16, .95, 0], legL: [-.16, .95, 0] } }),
  totem: () => ({ body: [[geo.rock, '#6a7078', { p: [0, .2, 0], s: [.5, .3, .5], flat: 1 }], [geo.oct, '#2affa0', { p: [0, 1.5, 0], s: [.3, .75, .3], g: 1.8, flat: 1 }], [geo.torus, '#d8ffb8', { p: [0, 1.5, 0], r: [1.3, 0, 0], s: .58, g: 1.2 }]] }),
  dragon: () => ({ body: [...Array.from({ length: 9 }, (_, i) => [geo.blob, i % 2 ? '#1fa878' : '#25c48a', { p: [Math.sin(i * .7) * .15, Math.sin(i * .5) * .15, 1.2 - i * .62], s: [[.5, .62, .72, .7, .58, .44, .32, .2, .12][i], [.48, .6, .66, .62, .5, .38, .27, .18, .1][i], .52], g: .25 }]), ...Array.from({ length: 8 }, (_, i) => [geo.cone, '#ffd86b', { p: [0, .62 - i * .04, .9 - i * .58], r: [-.5, 0, 0], s: [.07, .42, .1], g: .6 }]),
      [geo.taper, '#25c48a', { p: [0, .35, 1.75], r: [.9, 0, 0], s: [.32, .9, .32], g: .25 }], [geo.blob, '#2fd89a', { p: [0, .72, 2.3], s: [.33, .3, .42], g: .3 }], [geo.taper, '#2fd89a', { p: [0, .62, 2.78], r: [1.57, 0, 0], s: [.22, .6, .16], g: .3 }], [geo.cone, '#ffd86b', { p: [.2, 1.05, 2.0], r: [-1, 0, -.2], s: [.07, .7, .07], g: .6 }], [geo.cone, '#ffd86b', { p: [-.2, 1.05, 2.0], r: [-1, 0, .2], s: [.07, .7, .07], g: .6 }], [geo.ball, '#ffe84a', { p: [.2, .82, 2.55], s: .07, g: 5 }], [geo.ball, '#ffe84a', { p: [-.2, .82, 2.55], s: .07, g: 5 }]],
    wingR: [[tri([0, 0, .7, 1.9, .7, .8, 1.3, .1, -.9]), '#1c8f70', { g: .35 }], [tri([0, 0, .7, 1.3, .1, -.9, 0, 0, -.9]), '#177a60', { g: .3 }], [tri([1.9, .7, .8, 3.6, .3, -.6, 1.3, .1, -.9]), '#26b088', { g: .4 }]], wingL: 'wingR', at: { wingR: [.4, .3, 0], wingL: [-.4, .3, 0] }, side: 2 }),
};
function tri(p) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2)); g.computeVertexNormals(); return g; }
const modelCache = {};
function makeModel(name, shadow = true) {
  let c = modelCache[name];
  if (!c) { const d = MODELS[name](); c = modelCache[name] = { at: d.at || {}, hover: d.hover || 0, side: d.side || 0, geo: {} }; for (const k of ['body', 'armR', 'armL', 'legR', 'legL', 'wingR', 'wingL']) if (d[k]) c.geo[k] = typeof d[k] === 'string' ? c.geo[d[k]] : mergeParts(d[k]); }
  const root = new THREE.Group(), mat = creatureMat({ side: c.side }), parts = { root }; mat.userData.own = true;
  for (const k in c.geo) { const m = new THREE.Mesh(c.geo[k], mat); m.castShadow = shadow; if (c.at[k]) m.position.set(...c.at[k]); if (k === 'wingL') m.scale.x = -1; root.add(m); parts[k] = m; }
  return { root, mat, parts, hover: c.hover, ph: rand(TAU) };
}
// One walk cycle for everything: arms, legs and wings swing if the model has them.
function pose(m, t, speed, strike = 0) {
  const p = m.parts, s = Math.sin(t * 9 + m.ph) * clamp(speed / 3, 0, 1);
  if (p.legR) { p.legR.rotation.x = s * .8; p.legL.rotation.x = -s * .8; }
  if (p.armR) { p.armR.rotation.x = -s * .6 - strike * 2.4; p.armL.rotation.x = s * .6 - strike * 1.6; p.armR.rotation.z = .12; p.armL.rotation.z = -.12; }
  if (p.wingR) { const w = Math.sin(t * (p.body.geometry.boundingSphere?.radius > 2 ? 5 : 13) + m.ph) * .75; p.wingR.rotation.z = w; p.wingL.rotation.z = -w; }
  p.body.rotation.x = strike * .25; p.body.position.y = Math.abs(s) * .06;
}

const KINDS = {
  gloom: { n: 'Goblin', hp: 36, sp: 3.7, dmg: 8, reach: 2.4, wind: .42, cd: 1.3, h: 1.5, r: .5, pts: 10 },
  hexer: { n: 'Dark Wizard', hp: 46, sp: 2.5, dmg: 9, reach: 17, wind: .75, cd: 2.4, h: 2, r: .5, pts: 20, ranged: { sp: 12, col: 'shadow' } },
  bat: { n: 'Pixie', hp: 20, sp: 6.2, dmg: 6, reach: 2.4, wind: .25, cd: 1.6, h: .6, r: .45, pts: 12, fly: 1 },
  wraith: { n: 'Soul Wraith', hp: 64, sp: 3, dmg: 13, reach: 2.8, wind: .5, cd: 1.7, h: 2.3, r: .55, pts: 30, blink: 1 },
  brute: { n: 'Mountain Troll', hp: 170, sp: 1.9, dmg: 22, reach: 3, wind: .85, cd: 2.4, h: 2.7, r: 1.1, pts: 50, slam: 1 },
  king: { n: 'The Hollow King', hp: 900, sp: 2.1, dmg: 24, reach: 4.2, wind: .9, cd: 2.2, h: 4, r: 1.2, pts: 400, slam: 1, boss: 1 },
};
const foes = [];
function spawnFoe(kind, x, z) {
  const K = KINDS[kind], m = makeModel(kind), hp = K.hp * (1 + .11 * (game.wave - 1));
  const e = { kind, K, m, hp, max: hp, x, z, y: 0, vy: 0, kx: 0, kz: 0, st: {}, cd: rand(.5, 1.6), wind: 0, face: 0, size: K.boss ? 1.25 : rand(.92, 1.12), born: 0, dead: 0, spin: 0, volley: 0 };
  m.root.position.set(x, groundH(x, z), z); m.mat.u.uDis.value = 1; m.mat.u.uDisC.value.set('#a04aff'); scene.add(m.root); foes.push(e);
  rune({ x, z }, K.boss ? 5 : 1.8, 'shadow', 1.2); puff('shadow', v3(x, groundH(x, z) + .5, z), 14, 2.5); return e;
}
const mid = e => v3(e.x, groundH(e.x, e.z) + e.y + (e.st.frog ? .3 : e.K.h * .55 * e.size) + e.m.hover, e.z);
const foot = e => v3(e.x, groundH(e.x, e.z), e.z);
const helpless = s => s.freeze || s.stun || s.stone || s.gold || s.float || s.bubble;
const HARD = ['frog', 'gold', 'banish', 'confuse', 'float', 'bubble', 'shrink']; // tricks a boss shrugs off
function give(e, s, t) {
  if (e.K.boss) { if (HARD.includes(s)) { hurt(e, 14, 'alter', { dot: 1 }); return; } t *= .35; }
  e.st[s] = Math.max(e.st[s] || 0, t); if (helpless(e.st) || s === 'frog') e.wind = 0;
  if (s === 'freeze') puff('ice', mid(e), 12, 2); if (s === 'frog') { smoke(mid(e), 6, '#ffb0e0', 1); puff('alter', mid(e), 14, 3); }
}
const TINT = { gold: ['#ffc02a', .9], stone: ['#8a867c', .92], freeze: ['#a8e8ff', .8], burn: ['#ff5a10', .35], chill: ['#7fc8ff', .45], bubble: ['#5ab8ff', .3], wet: ['#2a6ac8', .3], confuse: ['#ff6ad0', .4], fear: ['#5a20c0', .4], hex: ['#a020ff', .35], blind: ['#ffeeb0', .4], slow: ['#ff8ae0', .3] };
function hurt(e, d, sch, o = {}) {
  if (e.dead || !d) return;
  const s = e.st; let tag = '';
  d *= game.power * (game.mastery[sch] || 1) * (s.shrink ? 1.35 : 1) * (s.hex ? 1.25 : 1);
  if (!o.dot) { // the schools react with one another
    if (sch === 'storm' && s.wet) { d *= 1.8; delete s.wet; give(e, 'stun', 1.3); tag = 'Conducted!'; }
    else if (sch === 'ice' && s.wet) { delete s.wet; give(e, 'freeze', 2.6); tag = 'Flash freeze!'; }
    else if (sch === 'water' && s.burn) { d *= 1.6; delete s.burn; give(e, 'blind', 2.5); smoke(mid(e), 8, '#e8f0f4', 1.4); tag = 'Steam!'; }
    else if ((sch === 'earth' || sch === 'air') && (s.freeze || s.stone)) { d *= 2.2; delete s.freeze; delete s.stone; puff('ice', mid(e), 26, 7); tag = 'Shatter!'; }
    else if (sch === 'air' && s.burn) { d *= 1.3; for (const f of near(e, 5)) give(f, 'burn', 4); puff('fire', mid(e), 24, 6); tag = 'Wildfire!'; }
    else if (sch === 'light' && e.K.blink) { d *= 1.9; give(e, 'fear', 1.6); tag = 'Driven back!'; }
    else if (sch === 'light' && s.hex) { d *= 1.7; delete s.hex; tag = 'Purged!'; }
    else if (sch === 'fire' && s.freeze) { d *= 1.5; delete s.freeze; give(e, 'wet', 5); tag = 'Thaw!'; }
  }
  if (o.st) for (let i = 0; i < o.st.length; i += 2) give(e, o.st[i], o.st[i + 1]);
  if (o.from && o.push) { const dx = e.x - o.from.x, dz = e.z - o.from.z, L = Math.hypot(dx, dz) || 1, k = o.push / (e.K.boss ? 6 : e.K.r > 1 ? 2.2 : 1); e.kx += dx / L * k; e.kz += dz / L * k; }
  if (o.lift && !e.K.boss) e.vy = Math.max(e.vy, o.lift / (e.K.r > 1 ? 1.6 : 1));
  e.hp -= d; if (!o.dot) { e.m.mat.u.uFlash.value = .7; }
  if (tag) { float(tag, mid(e).add(v3(0, .7, 0)), '#fff', 20); game.combos++; }
  float(Math.max(1, Math.round(d)), mid(e).add(v3(rand(-.3, .3), .4, 0)), SCHOOL[sch].c2, clamp(13 + d * .22, 14, 30));
  if (e.hp <= 0) slay(e, sch);
}
function slay(e, sch) {
  e.dead = .001; e.hp = 0; if (target === e) setTarget(null); game.score += Math.round(e.K.pts * (1 + game.wave * .1)); game.kills++; player.mana = Math.min(player.maxMana, player.mana + 7);
  e.m.mat.u.uDisC.value.set(SCHOOL[sch].c1); puff(sch, mid(e), 22, 5); tone(220, 60, .4, 'triangle', .15); hiss(900, 200, .4, .15);
  if (Math.random() < .3 || e.K.r > 1) orbs.push({ p: mid(e), v: v3(rand(-2, 2), 4, rand(-2, 2)), t: 0, hp: e.K.boss ? 50 : 10 });
  if (e.st.gold) for (let i = 0; i < 4; i++) orbs.push({ p: mid(e), v: v3(rand(-3, 3), 5, rand(-3, 3)), t: 0, gold: 1 });
}
const near = (p, r) => foes.filter(f => !f.dead && Math.hypot(f.x - p.x, f.z - p.z) < r + f.K.r * .5 && f !== p);

// Who does this foe go for? You, unless something distracts it.
function quarry(e) {
  if (e.st.confuse) { const o = near(e, 14).sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0]; if (o) return { x: o.x, z: o.z, foe: o }; return null; }
  let best = player.fx.hidden ? null : { x: player.pos.x, z: player.pos.z, me: 1 }, bd = best ? Math.hypot(e.x - best.x, e.z - best.z) : 99;
  for (const a of allies) if (!a.fly && a.hp > 0) { const d = Math.hypot(e.x - a.x, e.z - a.z) * (a.taunt ? .25 : .9); if (d < bd && d < 16) { bd = d; best = { x: a.x, z: a.z, ally: a }; } }
  return best;
}
function strike(e, q) {
  const K = e.K, dmg = K.dmg * (1 + .05 * (game.wave - 1)) * (e.st.shrink ? .4 : 1), from = mid(e);
  if (K.ranged || e.volley) {
    const aim = q.me ? player.pos.clone().add(v3(0, -.35, 0)) : q.foe ? mid(q.foe) : v3(q.x, groundH(q.x, q.z) + 1, q.z); from.y += K.h * .2;
    for (let i = 0; i < (e.volley || 1); i++) { const d = aim.clone().sub(from).normalize().applyAxisAngle(v3(0, 1, 0), e.volley ? (i - (e.volley - 1) / 2) * .22 : 0); shoot({ pos: from.clone(), dir: d, speed: (K.ranged || { sp: 14 }).sp, dmg, sch: e.volley ? 'fire' : 'shadow', r: .22, foe: 1, by: e, life: 4 }); }
    e.volley = 0; tone(300, 120, .3, 'sawtooth', .07); return;
  }
  const d = Math.hypot(q.x - e.x, q.z - e.z);
  if (K.slam) { const p = foot(e).add(v3(Math.sin(e.face) * 1.6, 0, Math.cos(e.face) * 1.6)); shock(p, K.reach + 1, 'earth'); smoke(p, 7, '#8a7a68', 1.4, 3); puff('earth', p, 16, 6); boom(.4); shake(.35); }
  if (d > K.reach + .9) return;
  if (q.me) hurtPlayer(dmg, e); else if (q.ally) q.ally.hp -= dmg; else if (q.foe) hurt(q.foe, dmg * 2, 'alter', { dot: 1 });
}
function stepFoes(dt) {
  const t = time.value;
  for (let i = foes.length - 1; i >= 0; i--) {
    const e = foes[i], K = e.K, s = e.st, u = e.m.mat.u;
    if (e.dead) { e.dead += dt; u.uDis.value = clamp(e.dead / .9, .01, 1); if (Math.random() < .4) puff('fire', mid(e), 1, 1, { size: .2, type: 0, grav: -2 }); if (e.dead > .9) { scene.remove(e.m.root); e.m.mat.dispose(); if (e.frog) { scene.remove(e.frog.root); e.frog.mat.dispose(); } foes.splice(i, 1); } continue; }
    e.born += dt; u.uDis.value = Math.max(0, 1 - e.born / .8);
    for (const k in s) if ((s[k] -= dt) <= 0) delete s[k];
    if (s.burn || s.hex) { e.dot = (e.dot || 0) + dt; if (e.dot > .5) { e.dot = 0; if (s.burn) { hurt(e, 3, 'fire', { dot: 1 }); puff('fire', mid(e), 3, 1.5, { spread: .4 }); } if (s.hex) { hurt(e, 2.5, 'shadow', { dot: 1 }); puff('shadow', mid(e), 2, 1); } if (e.dead) continue; } }
    // motion
    if (K.blink && !helpless(s) && Math.hypot(e.x - player.pos.x, e.z - player.pos.z) < 7) player.fx.cold = { t: .3 }; // its chill slows your mana
    const stuck = helpless(s), q = stuck || s.blind ? null : quarry(e); let sp = 0, dx = 0, dz = 0;
    if (e.born < .7) { } else if (e.wind > 0) {
      e.wind -= dt; if (q) e.face += angDiff(Math.atan2(q.x - e.x, q.z - e.z), e.face) * Math.min(1, dt * 4);
      if (K.ranged && Math.random() < .5) puff('shadow', mid(e).add(v3(Math.sin(e.face) * .4, .6, Math.cos(e.face) * .4)), 1, 1, { size: .3 });
      if (e.wind <= 0) { if (q) strike(e, q); e.cd = K.cd * rand(.8, 1.3); e.lunge = .25; }
    } else if (!stuck) {
      e.cd -= dt; const away = s.fear || s.frog;
      if (q && !away) {
        dx = q.x - e.x; dz = q.z - e.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        if (K.boss && e.cd < 0 && d > 8 && d < 30) { e.volley = 5; e.wind = .8; }
        else if (d < K.reach && e.cd < 0 && e.y < 1) e.wind = K.wind; // wind-up is the warning
        if (K.ranged && d < 9) { dx = -dx; dz = -dz; } else if (d < (K.ranged ? 13 : K.reach * .75)) { const c = dx; dx = -dz * .5; dz = c * .5; if (!K.ranged) dx = dz = 0; }
        if (K.blink && d > 9 && Math.random() < dt * .35) { puff('ice', mid(e), 16, 3); e.x += dx * 5 + dz * rand(-3, 3); e.z += dz * 5 - dx * rand(-3, 3); puff('ice', mid(e), 16, 3); }
      } else { e.wa = (e.wa ?? rand(TAU)) + rand(-3, 3) * dt; dx = Math.sin(e.wa); dz = Math.cos(e.wa); if (away) { const ax = e.x - player.pos.x, az = e.z - player.pos.z, L = Math.hypot(ax, az) || 1; dx = ax / L; dz = az / L; } }
      sp = K.sp * (s.chill ? .5 : 1) * (s.slow ? .3 : 1) * (s.root ? 0 : 1) * (s.shrink ? .8 : 1) * (s.frog ? .5 : 1) * (K.fly ? .8 + .4 * Math.sin(t * 2 + e.m.ph) : 1);
      for (const o of foes) if (o !== e && !o.dead) { const ax = e.x - o.x, az = e.z - o.z, L = Math.hypot(ax, az) || .1, R = (e.K.r + o.K.r) * 1.05; if (L < R) { e.x += ax / L * (R - L) * .3; e.z += az / L * (R - L) * .3; } }
      const m = Math.hypot(dx, dz) * sp; if (m > .1) e.face += angDiff(Math.atan2(dx, dz), e.face) * Math.min(1, dt * 7); if (q && !away) e.face += angDiff(Math.atan2(q.x - e.x, q.z - e.z), e.face) * Math.min(1, dt * 6);
      e.x += dx * sp * dt; e.z += dz * sp * dt; sp = m;
    }
    e.x += e.kx * dt; e.z += e.kz * dt; const f = Math.exp(-3.4 * dt); e.kx *= f; e.kz *= f;
    if (s.float || s.bubble) { e.y += (2.1 + Math.sin(t * 2 + e.m.ph) * .25 - e.y) * dt * 3; e.vy = 0; } else if (e.y > 0 || e.vy > 0) { e.y += e.vy * dt; e.vy -= 17 * dt; if (e.y <= 0) { const v = -e.vy; e.y = 0; e.vy = 0; if (v > 8) { hurt(e, v * 1.1, 'earth', { dot: 1 }); smoke(foot(e), 4, '#8a7a68', 1); } } }
    { const ax = e.x - player.pos.x, az = e.z - player.pos.z, L = Math.hypot(ax, az) || .1, R = K.r + 1.5; if (L < R && game.mode === 'play') { e.x += ax / L * (R - L); e.z += az / L * (R - L); } } // never inside the camera
    keepOut(e, K.r * .7, 40);
    for (const w of walls) blockAt(w, e);
    // looks
    let tc = null; for (const k in TINT) if (s[k]) { tc = TINT[k]; break; }
    if (tc) u.uTint.value.set(tc[0]); u.uTintA.value += ((tc ? tc[1] : 0) - u.uTintA.value) * Math.min(1, dt * 10); u.uFlash.value *= Math.exp(-14 * dt); u.uGlow.value = 1 + (e.wind > 0 ? 2.5 * (1 - e.wind / K.wind) : 0);
    e.scale = lerp(e.scale || 1, (s.shrink ? .45 : 1) * e.size, Math.min(1, dt * 8)); e.lunge = Math.max(0, (e.lunge || 0) - dt);
    const r = e.m.root, y = groundH(e.x, e.z) + e.y; r.scale.setScalar(e.scale); r.position.set(e.x, y + e.m.hover * (1 + .25 * Math.sin(t * 2.2 + e.m.ph)), e.z); r.rotation.set(0, e.face, 0);
    if (s.float || s.bubble) r.rotation.set(Math.sin(t + e.m.ph) * .5, e.face + t, Math.cos(t * .8 + e.m.ph) * .5);
    if (!stuck) pose(e.m, t, sp, e.wind > 0 ? 1 - e.wind / K.wind : e.lunge * -2);
    if (s.frog && !e.frog) { e.frog = makeModel('frog'); scene.add(e.frog.root); } if (e.frog) { e.frog.root.visible = !!s.frog; e.frog.root.position.set(e.x, y + Math.abs(Math.sin(t * 6 + e.m.ph)) * .5, e.z); e.frog.root.rotation.y = e.face; e.frog.root.scale.setScalar(1.5); } r.visible = !s.frog;
    if (s.bubble) { if (!e.bub) { e.bub = fxMesh('dome', fxGeo.dome, '#2a9aff', '#bff2ff'); fx(e.bub, 60, () => { e.bub.position.copy(mid(e)); e.bub.scale.setScalar(e.K.h * .62 * e.size + .2); if (!e.st.bubble || e.dead) { e.bubF.dead = 1; e.bub = null; } }); e.bubF = live.at(-1); } }
  }
}
function keepOut(e, r, R) { for (const s of solids) { const dx = e.x - s.x, dz = e.z - s.z, L = Math.hypot(dx, dz) || .01; if (L < s.r + r) { e.x = s.x + dx / L * (s.r + r); e.z = s.z + dz / L * (s.r + r); } } const L = Math.hypot(e.x, e.z); if (L > R) { e.x *= R / L; e.z *= R / L; } if (e.z < -31) e.z = -31; }

// ---- the wand in your hand. It is built along +y, tip up; main.js tilts it forward.
const staff = new THREE.Group(), staffMat = creatureMat({ rim: .35 });
const staffBody = new THREE.Mesh(mergeParts([
  [new THREE.CylinderGeometry(.0042, .0105, .33, 10), '#5b3520', { p: [0, .165, 0] }], [new THREE.CylinderGeometry(.0125, .0155, .15, 10), '#3a2014', { p: [0, -.07, 0] }],
  ...[[.004, .0165], [-.012, .014], [-.03, .0175], [.022, .013]].map(([y, r]) => [geo.ball, '#7a4a2a', { p: [0, y, 0], s: [r, .007, r] }]), [geo.ball, '#3a2014', { p: [0, -.15, 0], s: [.019, .017, .019] }], [geo.torus, '#c9a04a', { p: [0, .012, 0], r: [1.57, 0, 0], s: [.0145, .0145, .02], g: .15 }],
  // hand, then the cuff and sleeve of a black robe
  [geo.ball, '#e0ab88', { p: [.017, -.085, .02], r: [0, 0, .25], s: [.035, .046, .034] }], ...[0, 1, 2, 3].map(i => [geo.ball, i % 2 ? '#e6b592' : '#dda683', { p: [-.013 + i * .001, -.052 - i * .021, .004], r: [0, .5, .1], s: [.021, .0112, .026] }]), [geo.ball, '#e6b592', { p: [.012, -.034, -.013], r: [.5, 0, .35], s: [.0115, .032, .0125] }],
  [geo.cyl, '#f1ece2', { p: [.046, -.128, .06], r: [.95, 0, .5], s: [.032, .035, .032] }], [new THREE.CylinderGeometry(.052, .1, .36, 14), '#191a24', { p: [.104, -.2, .152], r: [.95, 0, .5] }], [geo.torus, '#a02833', { p: [.05, -.133, .066], r: [.95 + 1.57, .3, 0], s: [.051, .051, .07] }],
]), staffMat);
const gemMat = new THREE.MeshBasicMaterial({ color: '#ff8a3a', fog: false }), gem = new THREE.Mesh(new THREE.OctahedronGeometry(.0065), gemMat); gem.position.y = .332;
const halo = fxMesh('orb', fxGeo.orb, '#ff4d0d', '#ffc23a'); halo.position.y = .332; halo.scale.setScalar(.014);
staff.add(staffBody, gem, halo); camera.add(staff);
const staffTip = () => gem.getWorldPosition(v3());
