// Creature models (foes, summons, the staff) and how foes think.
const V = (x, y, z) => v3(x, y, z);
const FOLD = robe(11, 2, .22), FOLD2 = robe(8, 5, .5), SLEEVE = robe(6, 3, .25), COWL = cowl();
// Four-legged animals share one build: a single body from rump to nose, jointed legs, a tail.
function beast(o) {
  const { c, c2, g, H } = o, leg = z => [loft([[0, .12, z, .1, .13], [0, -H * .3, z + (z < 0 ? -.06 : .02), .068, .085], [0, -H * .55, z + (z < 0 ? -.14 : 0), .042, .05], [0, -H * .85, z + (z < 0 ? -.05 : .02), .034, .04], [0, -H * .97, z + .05, .05, .065]], 20, 12), c, { g, m: 'skin' }];
  return { body: [[loft(o.body, 48, 22), c, { g, m: o.fur }], [loft(o.head, 30, 18), c2, { g, m: o.fur }], [loft(o.tail, 20, 12), c2, { g, m: o.fur }], ...o.extra], legR: [leg(.42), leg(-.52)], legL: 'legR', at: { legR: [.15, H, 0], legL: [-.15, H, 0] }, side: 2 };
}
const MODELS = {
  gloom: () => ({ // goblin: hunched and sinewy, long-eared, in a studded leather jerkin
    body: [[loft([[0, .4, 0, .15, .13], [0, .52, .02, .22, .18], [0, .68, .04, .21, .19], [0, .86, .0, .27, .2], [0, 1.0, -.02, .29, .17], [0, 1.1, .04, .15, .13], [0, 1.18, .1, .1, .1]], 34, 26), '#6b7a4a'], [loft([[0, .55, .02, .235, .195], [0, .7, .04, .225, .205], [0, .88, 0, .285, .215], [0, 1.0, -.02, .3, .185], [0, 1.07, 0, .21, .155]], 26, 26), '#6a4630', { m: 'cloth', rough: .6 }], ...[-1, 1].map(q => [loft([[q * .16, 1.07, -.02, .09, .1], [q * .3, 1.04, -.01, .11, .13], [q * .4, .95, 0, .1, .13], [q * .42, .88, 0, .09, .12]], 14, 14), '#54382a', { m: 'cloth', rough: .6 }]),
      // skull, jaw, cheekbones and brow
      [loft([[0, 1.1, .2, .09, .07], [0, 1.15, .27, .14, .1], [0, 1.24, .25, .185, .15], [0, 1.33, .2, .205, .18], [0, 1.43, .13, .18, .17], [0, 1.52, .06, .08, .08]], 34, 28), '#7b8b52'], [loft([[0, 1.3, .38, .032, .035], [0, 1.265, .5, .04, .042], [0, 1.2, .6, .032, .034], [0, 1.13, .635, .004, .004]], 22, 14), '#8f9a62'], [loft([[-.2, 1.37, .27, .02, .02], [-.1, 1.365, .385, .035, .03], [0, 1.33, .4, .03, .03], [.1, 1.365, .385, .035, .03], [.2, 1.37, .27, .02, .02]], 26, 12), '#66743f'],
      ...[-1, 1].flatMap(q => [[loft([[q * .15, 1.33, .16, .035, .07], [q * .3, 1.4, .12, .028, .095], [q * .5, 1.45, .04, .016, .055], [q * .68, 1.52, -.04, .003, .004]], 24, 14), '#7b8b52'], [loft([[q * .19, 1.34, .2, .012, .035], [q * .32, 1.4, .155, .01, .055], [q * .5, 1.45, .06, .006, .025]], 16, 10), '#a8705a'], [geo.ball, '#1c1a12', { p: [q * .092, 1.305, .36], s: [.05, .036, .035], rough: .3 }], [geo.ball, '#ffc23a', { p: [q * .092, 1.305, .376], s: [.031, .028, .026], g: 1.1, rough: .1 }], [geo.ball, '#140e06', { p: [q * .092, 1.305, .4], s: [.007, .021, .006], rough: .1 }], [geo.ball, '#7b8b52', { p: [q * .13, 1.235, .33], s: [.055, .035, .045] }]]),
      [loft([[-.12, 1.165, .3, .008, .008], [0, 1.15, .385, .012, .014], [.12, 1.165, .3, .008, .008]], 18, 8), '#2a1512', { m: 'plain' }], ...[-.075, -.045, -.015, .015, .045, .075].map((x, i) => [geo.cone, '#d8cba0', { p: [x, 1.15 + (i % 2) * .018, .378 - Math.abs(x) * .4], r: [i % 2 ? 0 : Math.PI, 0, 0], s: [.009, .036, .008], rough: .35, m: 'plain' }]),
      ...Array.from({ length: 14 }, (_, i) => { const a = -1.1 + (i % 7) * .367, y = i < 7 ? .74 : .9, r = i < 7 ? [.235, .21] : [.295, .222]; return [geo.ball, '#9aa0a8', { p: [Math.sin(a) * r[0], y, (i < 7 ? .04 : 0) + Math.cos(a) * r[1]], s: .013 }]; }), [geo.torus, '#3e2c20', { p: [0, .58, .02], r: [1.57, 0, 0], s: [.235, .2, .45], m: 'cloth' }], [geo.box, '#c9a04a', { p: [0, .58, .225], s: [.08, .07, .02] }], [robe(7, 3, .3), '#4a3626', { p: [0, .43, 0], s: [.33, .36, .28], m: 'cloth' }], [loft([[.24, .58, .02, .05, .04], [.27, .48, .04, .065, .05], [.27, .4, .04, .03, .03]], 12, 12), '#5a3b28', { m: 'cloth' }]],
    armR: [[loft([[0, .03, 0, .07, .075], [.03, -.1, -.01, .068, .075], [.03, -.23, -.02, .048, .05], [.02, -.3, 0, .052, .055], [.01, -.42, .06, .045, .048], [0, -.54, .12, .03, .032], [0, -.6, .14, .048, .03], [0, -.66, .16, .042, .024]], 34, 16), '#6b7a4a'], [loft([[.017, -.36, .035, .058, .06], [.004, -.5, .1, .046, .048]], 8, 16), '#5a3b28', { m: 'cloth' }], ...[-.036, -.012, .012, .036].map(x => [loft([[x, -.64, .155, .013, .013], [x * 1.4, -.72, .2, .011, .011], [x * 1.4, -.79, .19, .009, .009], [x * 1.3, -.86, .165, .002, .002]], 12, 8), '#75834f', { m: 'plain' }])], armL: 'armR',
    legR: [[loft([[0, .1, 0, .1, .11], [0, -.08, .03, .085, .09], [0, -.17, .05, .058, .062], [0, -.27, -.01, .05, .055], [0, -.38, -.03, .036, .038]], 24, 16), '#6b7a4a'], [loft([[0, -.36, -.07, .035, .035], [0, -.375, .02, .055, .045], [0, -.4, .13, .068, .028], [0, -.405, .2, .03, .015]], 16, 14), '#6b7a4a'], [loft([[0, -.24, 0, .06, .064], [0, -.36, -.025, .046, .05]], 8, 14), '#5a3b28', { m: 'cloth' }]], legL: 'legR', at: { armR: [.35, 1.0, .0], armL: [-.35, 1.0, .0], legR: [.12, .43, 0], legL: [-.12, .43, 0] }, side: 2,
  }),
  hexer: () => ({ // dark wizard: hooded robes and a silver mask
    body: [[FOLD, '#45405c', { p: [0, .72, 0], s: [.56, 1.5, .5], m: 'cloth' }], [FOLD2, '#37324a', { p: [0, 1.0, -.03], s: [.52, 1.05, .46], m: 'cloth' }], [loft([[0, 1.02, 0, .24, .19], [0, 1.25, 0, .27, .2], [0, 1.45, -.01, .33, .19], [0, 1.56, 0, .15, .14]], 24, 24), '#45405c', { m: 'cloth' }], [COWL, '#37324a', { p: [0, 1.74, -.01], s: [.235, .27, .235], m: 'cloth' }], [geo.ball, '#08070c', { p: [0, 1.72, -.02], s: [.17, .21, .17] }],
      [loft([[0, 1.55, .145, .02, .02], [0, 1.6, .17, .075, .05], [0, 1.72, .165, .115, .065], [0, 1.83, .13, .1, .05], [0, 1.88, .1, .03, .02]], 24, 20), '#cfd6e2', { rough: .28 }], ...[-1, 1].flatMap(q => [[geo.ball, '#050408', { p: [q * .045, 1.745, .222], s: [.026, .014, .014], r: [0, 0, q * .3] }], [geo.ball, '#7dffa0', { p: [q * .045, 1.745, .232], s: .0065, g: 4 }]]), [geo.ball, '#cfd6e2', { p: [0, 1.7, .235], s: [.013, .04, .016], rough: .3 }],
      [geo.torus, '#4a3428', { p: [0, 1.06, 0], r: [1.57, 0, 0], s: [.25, .21, .3], m: 'plain' }], [geo.box, '#cfd6e2', { p: [0, 1.06, .215], s: [.07, .06, .03] }], [geo.oct, '#58ff86', { p: [0, 1.43, .2], s: [.022, .032, .014], g: 1.6 }], [geo.torus, '#cfd6e2', { p: [0, 1.43, .195], s: [.034, .044, .03] }]],
    armR: [[loft([[0, .06, 0, .09, .1], [.03, -.2, .05, .085, .095], [.02, -.36, .2, .1, .12], [0, -.42, .36, .15, .17]], 22, 18), '#45405c', { m: 'cloth' }], [geo.ball, '#b9a793', { p: [0, -.42, .42], s: [.045, .04, .06], m: 'plain' }], [geo.cone, '#5a4030', { p: [0, -.36, .66], r: [1.3, 0, 0], s: [.014, .46, .014] }], [geo.oct, '#58ff86', { p: [0, -.3, .89], s: .022, g: 5 }]], armL: [[loft([[0, .06, 0, .09, .1], [-.03, -.2, .02, .085, .095], [-.02, -.42, .08, .1, .12], [0, -.6, .14, .15, .16]], 22, 18), '#45405c', { m: 'cloth' }], [geo.ball, '#b9a793', { p: [0, -.64, .15], s: [.04, .06, .045], m: 'plain' }]],
    at: { armR: [.29, 1.42, 0], armL: [-.29, 1.42, 0] }, hover: .1, side: 2,
  }),
  bat: () => ({ // pixie: electric blue, all elbows and teeth
    body: [[loft([[0, -.3, 0, .05, .05], [0, -.2, .01, .085, .075], [0, -.06, 0, .07, .06], [0, .07, 0, .1, .07], [0, .15, .02, .04, .04]], 24, 18), '#2f6fe0'], [loft([[0, .14, .03, .05, .05], [0, .22, .05, .12, .11], [0, .32, .04, .135, .13], [0, .42, .01, .05, .06]], 24, 20), '#4a8cf5'], ...[-1, 1].flatMap(q => [[geo.cone, '#4a8cf5', { p: [q * .2, .36, 0], r: [0, 0, -q * 1.05], s: [.045, .28, .02] }], [geo.ball, '#050a18', { p: [q * .058, .3, .145], s: [.042, .034, .024], rough: .1 }], [geo.ball, '#dff4ff', { p: [q * .058, .305, .165], s: .012, g: 3 }], [loft([[q * .09, .1, 0, .025, .025], [q * .2, -.02, .06, .02, .02], [q * .15, -.12, .2, .016, .016]], 12, 10), '#2f6fe0'], [loft([[q * .04, -.26, 0, .035, .035], [q * .09, -.42, .08, .025, .025], [q * .06, -.58, -.02, .016, .016], [q * .06, -.6, .06, .02, .012]], 14, 10), '#2f6fe0']]), [geo.box, '#0a1020', { p: [0, .225, .155], s: [.09, .014, .02] }], ...[-.03, -.01, .01, .03].map(x => [geo.cone, '#f0ead8', { p: [x, .222, .163], r: [Math.PI, 0, 0], s: [.007, .025, .005] }])],
    wingR: [[membrane(V(0, 0, 0), [V(.35, .42, -.05), V(.62, .3, -.12), V(.6, .02, -.18), V(.3, -.1, -.14)], .14, .03), '#bfe4ff', { g: .22, m: 'plain', rough: .15 }], [membrane(V(0, -.05, 0), [V(.36, -.12, -.12), V(.38, -.34, -.16), V(.14, -.36, -.1)], .12, .02), '#a8d4ff', { g: .22, m: 'plain', rough: .15 }]], wingL: 'wingR', at: { wingR: [.04, .06, -.06], wingL: [-.04, .06, -.06] }, hover: 1.7, side: 2,
  }),
  wraith: () => ({ // hooded, faceless, drains the warmth out of you
    body: [[FOLD2, '#3d4252', { p: [0, 1.0, -.02], s: [.62, 2.2, .5], m: 'cloth' }], [FOLD, '#2d313e', { p: [0, 1.32, -.05], s: [.6, 1.6, .5], r: [.05, .6, 0], m: 'cloth' }], [robe(7, 8, .9), '#333846', { p: [0, 1.45, -.08], s: [.68, 1.5, .5], r: [.08, 1.1, 0], m: 'cloth' }], [loft([[0, 1.5, 0, .2, .17], [0, 1.72, -.02, .33, .2], [0, 1.88, -.03, .2, .17], [0, 1.96, 0, .12, .12]], 20, 24), '#3d4252', { m: 'cloth' }],
      [COWL, '#3d4252', { p: [0, 2.1, .03], s: [.27, .33, .3], r: [.16, 0, 0], m: 'cloth' }], [COWL, '#050508', { p: [0, 2.09, .015], s: [.24, .3, .27], r: [.16, 0, 0], m: 'plain' }], [geo.ball, '#010102', { p: [0, 2.08, -.02], s: [.2, .27, .18] }], [geo.torus, '#5e6a70', { p: [0, 2.0, .16], s: [.032, .045, .05], m: 'skin' }], [geo.ball, '#9fc8e0', { p: [0, 2.0, .15], s: [.022, .032, .01], g: .7 }]],
    armR: [[loft([[0, .08, 0, .09, .11], [.05, -.22, .08, .09, .1], [.03, -.42, .3, .11, .13], [0, -.5, .52, .19, .24]], 24, 20), '#3d4252', { m: 'cloth' }], [SLEEVE, '#333846', { p: [.01, -.8, .46], s: [.16, .7, .1], m: 'cloth' }], [loft([[0, -.46, .5, .03, .035], [0, -.48, .64, .05, .03], [0, -.5, .7, .045, .022]], 10, 12), '#7d8780'], ...[-.04, -.014, .014, .04].map((x, i) => [loft([[x, -.5, .68, .0125, .0125], [x * 1.5, -.5 + (i % 2) * .02, .8, .011, .011], [x * 1.7, -.58, .9, .009, .009], [x * 1.7, -.67, .93, .003, .003]], 12, 8), '#8d978f'])], armL: 'armR', at: { armR: [.3, 1.74, 0], armL: [-.3, 1.74, 0] }, hover: .4, side: 2,
  }),
  brute: () => ({ // mountain troll: a slab of a back, tiny head, a studded trunk for a club
    body: [[loft([[0, .82, 0, .5, .42], [0, 1.1, .06, .74, .62], [0, 1.42, .14, .82, .72], [0, 1.78, .06, .84, .62], [0, 2.12, -.08, .96, .56], [0, 2.42, -.08, .72, .46], [0, 2.6, .04, .34, .3]], 44, 34), '#7f8a70'], ...[-1, 1].flatMap(q => [[loft([[q * .08, 1.98, .44, .1, .06], [q * .32, 2.02, .44, .24, .16], [q * .66, 2.12, .26, .14, .12]], 18, 16), '#8d977c'], [loft([[q * .3, 2.5, -.1, .16, .14], [q * .7, 2.42, -.06, .27, .24], [q * 1.02, 2.2, 0, .26, .26], [q * 1.12, 2.0, .02, .1, .1]], 22, 18), '#7f8a70']]),
      // head sunk between the shoulders: heavy brow, underbite, crooked nose
      [loft([[0, 2.45, .14, .2, .2], [0, 2.52, .34, .26, .16], [0, 2.66, .36, .25, .2], [0, 2.82, .28, .2, .2], [0, 2.98, .16, .1, .12]], 30, 24), '#8a957a'], [loft([[-.24, 2.8, .42, .02, .02], [-.12, 2.83, .53, .055, .05], [0, 2.8, .55, .045, .045], [.12, 2.83, .53, .055, .05], [.24, 2.8, .42, .02, .02]], 26, 14), '#737d63'], [loft([[0, 2.82, .5, .035, .04], [.01, 2.72, .61, .065, .06], [0, 2.65, .6, .075, .05], [0, 2.62, .54, .02, .02]], 20, 14), '#a08c78'], [loft([[-.2, 2.52, .42, .03, .03], [0, 2.49, .54, .06, .05], [.2, 2.52, .42, .03, .03]], 20, 12), '#98a184'], [geo.box, '#1c1310', { p: [0, 2.565, .5], s: [.26, .025, .06] }],
      ...[-1, 1].flatMap(q => [[geo.ball, '#1a140c', { p: [q * .1, 2.755, .5], s: [.05, .035, .04] }], [geo.ball, '#ffb03a', { p: [q * .1, 2.755, .53], s: .019, g: 2.6 }], [loft([[q * .1, 2.53, .53, .028, .028], [q * .13, 2.62, .56, .022, .022], [q * .12, 2.72, .55, .003, .003]], 14, 9), '#e6dbb8', { m: 'plain' }], [loft([[q * .2, 2.74, .28, .03, .05], [q * .36, 2.8, .22, .02, .075], [q * .5, 2.78, .12, .004, .01]], 14, 12), '#8a957a'], [geo.ball, '#6b7560', { p: [q * .5, 1.7 + q * .2, .52], s: [.05, .05, .03] }]]),
      [robe(9, .95, .3), '#6b4a34', { m: 'cloth', s: [.98, .95, .92], p: [0, .92, .04] }], [robe(6, 5, .5), '#54382a', { m: 'cloth', s: [1.02, .7, .96], p: [0, 1.0, .04], r: [0, .7, 0] }], [geo.torus, '#3e2c20', { p: [0, 1.2, .08], r: [1.57, 0, 0], s: [.79, .69, .95], m: 'cloth' }], [geo.ball, '#d8cba0', { p: [0, 1.2, .8], s: [.12, .13, .08], m: 'plain' }], ...[-.04, .04].map(x => [geo.ball, '#140e0a', { p: [x, 1.22, .87], s: [.026, .03, .02] }]), [loft([[.72, 2.42, .2, .06, .025], [.2, 2.0, .62, .075, .03], [-.4, 1.5, .86, .075, .03], [-.8, 1.18, .3, .06, .025]], 26, 10), '#3e2c20', { m: 'cloth' }]],
    armR: [[loft([[0, .05, 0, .24, .25], [.05, -.3, .02, .22, .23], [.03, -.58, .04, .16, .17], [.02, -.82, .08, .21, .22], [0, -1.1, .16, .13, .13]], 34, 22), '#7f8a70'], [geo.ball, '#8a957a', { p: [0, -1.17, .2], s: [.17, .16, .19] }], ...[-.09, -.03, .03, .09].map(x => [loft([[x, -1.1, .3, .045, .05], [x, -1.2, .4, .042, .045], [x, -1.32, .32, .035, .035]], 10, 10), '#98a184']), [loft([[0, -1.3, -.3, .07, .07], [0, -1.2, .2, .085, .085], [.02, -1.1, .9, .17, .17], [-.02, -1.0, 1.5, .27, .26], [0, -.95, 1.85, .24, .24], [0, -.93, 1.98, .06, .06]], 36, 18), '#5a3e2a', { m: 'bark' }], ...[0, 1, 2, 3, 4, 5, 6].map(i => [geo.cone, '#9aa0a8', { p: [Math.cos(i * 2.1) * .27, -1.0 + Math.sin(i * 2.1) * .27, 1.35 + (i % 3) * .2], r: [0, 0, i * 2.1 - 1.57], s: [.045, .2, .045] }]), ...[1.2, 1.7].map(z => [geo.torus, '#9aa0a8', { p: [0, -1.05 + (z - 1.2) * .16, z], r: [-.15, 0, 0], s: [.23 + (z - 1.2) * .08, .23 + (z - 1.2) * .08, .3] }])],
    armL: [[loft([[0, .05, 0, .24, .25], [-.05, -.3, .02, .22, .23], [-.03, -.58, .04, .16, .17], [-.02, -.82, .08, .21, .22], [0, -1.1, .14, .13, .13]], 34, 22), '#7f8a70'], [geo.ball, '#8a957a', { p: [0, -1.18, .17], s: [.16, .18, .15] }], ...[-.1, -.035, .03, .095].map(x => [loft([[x, -1.26, .2, .045, .045], [x * 1.2, -1.42, .24, .042, .042], [x * 1.1, -1.54, .18, .02, .02]], 10, 10), '#98a184'])],
    legR: [[loft([[0, .12, 0, .3, .32], [0, -.2, .04, .29, .3], [0, -.42, .02, .21, .22], [0, -.66, 0, .2, .21]], 24, 20), '#7f8a70'], [loft([[0, -.68, -.18, .1, .08], [0, -.7, .05, .22, .15], [0, -.75, .32, .26, .09], [0, -.76, .48, .16, .05]], 20, 18), '#8a957a'], ...[-.15, -.05, .05, .15].map(x => [geo.ball, '#cbbf9c', { p: [x, -.74, .47 - Math.abs(x) * .4], s: [.045, .04, .06], m: 'plain' }])], legL: 'legR', at: { armR: [1.0, 2.2, .02], armL: [-1.0, 2.2, .02], legR: [.38, .82, 0], legL: [-.38, .82, 0] }, side: 2,
  }),
  king: () => ({ // the Hollow King: an armoured revenant with an antler crown, burning inside
    body: [[FOLD, '#3b2f4c', { p: [0, 1.15, 0], s: [1.05, 2.4, .95], m: 'cloth' }], [FOLD2, '#4a2036', { p: [0, 1.5, -.08], s: [1.18, 2.7, 1.05], r: [.04, .5, 0], m: 'cloth' }], [loft([[0, 1.75, 0, .42, .34], [0, 2.1, .02, .4, .32], [0, 2.5, .05, .62, .42], [0, 2.85, 0, .7, .36], [0, 3.05, -.02, .3, .24]], 34, 30), '#5a5668', { m: 'metal', rough: .42 }], ...[0, 1, 2, 3].map(i => [geo.torus, '#c9a04a', { p: [0, 1.95 + i * .2, .02 + i * .014], r: [1.45, 0, 0], s: [.41 + i * .045 + (i > 1 ? .06 : 0), .33 + i * .025, .28] }]),
      [geo.oct, '#ff8a2a', { p: [0, 2.55, .44], s: [.085, .17, .05], g: 3 }], [geo.torus, '#c9a04a', { p: [0, 2.55, .44], s: [.13, .21, .22] }], ...[-1, 1].flatMap(q => [...[0, 1, 2].map(i => [new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, 1.45), i ? '#5a5668' : '#c9a04a', { p: [q * (.72 + i * .1), 2.86 - i * .13, 0], r: [0, 0, -q * (.5 + i * .22)], s: [.33 - i * .02, .24, .36 - i * .02], m: 'metal', rough: .38 }]), [loft([[q * .82, 3.02, 0, .06, .06], [q * 1.02, 3.22, -.05, .035, .035], [q * 1.05, 3.5, -.1, .003, .003]], 14, 10), '#c9a04a']]),
      // skull in a dark hood
      [COWL, '#3b2f4c', { p: [0, 3.36, -.05], s: [.36, .4, .36], m: 'cloth' }], [loft([[0, 3.1, .17, .09, .06], [0, 3.17, .19, .125, .085], [0, 3.27, .17, .13, .11], [0, 3.38, .11, .19, .17], [0, 3.52, .06, .2, .2], [0, 3.66, .02, .09, .1]], 32, 24), '#cdbf9f', { m: 'plain', rough: .6 }],
      ...[-1, 1].flatMap(q => [[geo.ball, '#0a0608', { p: [q * .075, 3.43, .245], s: [.052, .05, .05] }], [geo.ball, '#ffa02a', { p: [q * .075, 3.43, .272], s: .019, g: 6 }], [geo.ball, '#cdbf9f', { p: [q * .085, 3.49, .245], s: [.07, .018, .04], r: [0, 0, -q * .25], m: 'plain' }]]), [geo.oct, '#0a0608', { p: [0, 3.345, .285], s: [.022, .036, .02] }], ...Array.from({ length: 7 }, (_, i) => [geo.box, '#d8cba8', { p: [-.066 + i * .022, 3.215, .272 - Math.abs(i - 3) * .008], s: [.017, .042, .02], m: 'plain' }]),
      [geo.torus, '#ffcf6a', { p: [0, 3.6, -.01], r: [1.45, 0, 0], s: [.27, .27, .35] }], ...[-1, 1].flatMap(q => [[loft([[q * .2, 3.62, 0, .045, .045], [q * .5, 3.95, -.1, .04, .04], [q * .68, 4.4, -.05, .03, .03], [q * .55, 4.85, .05, .004, .004]], 26, 10), '#a8946c', { m: 'bark' }], [loft([[q * .42, 3.86, -.08, .035, .035], [q * .78, 4.0, .05, .026, .026], [q * 1.0, 4.3, .08, .003, .003]], 16, 9), '#a8946c', { m: 'bark' }], [loft([[q * .64, 4.25, -.06, .03, .03], [q * .92, 4.5, -.12, .02, .02], [q * .98, 4.78, -.1, .003, .003]], 16, 9), '#a8946c', { m: 'bark' }], [loft([[q * .3, 3.74, -.04, .03, .03], [q * .34, 3.98, .14, .02, .02], [q * .3, 4.2, .2, .003, .003]], 14, 9), '#a8946c', { m: 'bark' }]])],
    armR: [[loft([[0, .02, 0, .17, .17], [.04, -.35, 0, .14, .15], [.04, -.6, .06, .12, .13], [0, -.95, .22, .1, .1]], 24, 18), '#5a5668', { m: 'metal', rough: .42 }], [geo.ball, '#c9a04a', { p: [.05, -.58, .02], s: [.16, .12, .16] }], [geo.ball, '#5a5668', { p: [0, -1.02, .27], s: [.11, .12, .13], m: 'metal' }], [loft([[0, -1.13, -.02, .035, .035], [0, -1.02, .55, .035, .035]], 8, 12), '#3e2c20', { m: 'plain' }], [geo.ball, '#c9a04a', { p: [0, -1.14, -.05], s: .07 }], [loft([[-.34, -1.08, .6, .02, .02], [-.1, -.99, .58, .05, .045], [.1, -.99, .58, .05, .045], [.34, -1.08, .6, .02, .02]], 18, 12), '#c9a04a'], [loft([[0, -1.0, .6, .085, .02], [0, -.84, 1.4, .075, .018], [0, -.66, 2.3, .06, .014], [0, -.58, 2.68, .003, .003]], 24, 8), '#b8bcc8', { m: 'metal', rough: .18 }], [loft([[0, -.985, .66, .018, .026], [0, -.66, 2.25, .01, .019]], 14, 8), '#ff8a2a', { g: 2.2 }]],
    armL: [[loft([[0, .02, 0, .17, .17], [-.04, -.35, 0, .14, .15], [-.04, -.6, .06, .12, .13], [0, -.95, .22, .1, .1]], 24, 18), '#5a5668', { m: 'metal', rough: .42 }], [geo.ball, '#c9a04a', { p: [-.05, -.58, .02], s: [.16, .12, .16] }], ...[-.07, -.025, .025, .07].map(x => [loft([[x, -.98, .27, .03, .03], [x * 1.5, -1.12, .36, .025, .025], [x * 1.3, -1.24, .33, .006, .006]], 12, 9), '#5a5668', { m: 'metal' }]), [geo.ball, '#ff9a3a', { p: [0, -1.15, .42], s: .06, g: 5 }]],
    at: { armR: [.84, 2.78, 0], armL: [-.84, 2.78, 0] }, hover: .1, side: 2,
  }),
  // ---- things you can summon or turn foes into
  frog: () => ({ body: [[geo.ball, '#6cc04a', { p: [0, .22, 0], s: [.26, .2, .3] }], [geo.ball, '#d9e8a0', { p: [0, .16, .1], s: [.2, .13, .22] }], ...[-1, 1].flatMap(s => [[geo.ball, '#6cc04a', { p: [s * .12, .42, .14], s: .085 }], [geo.ball, '#1a2010', { p: [s * .13, .44, .2], s: .045 }], [geo.ball, '#58a83c', { p: [s * .24, .12, -.1], s: [.1, .12, .2] }], [geo.ball, '#58a83c', { p: [s * .19, .04, .24], s: [.07, .04, .1] }]])] }),
  wolf: () => beast({ c: '#2f9c80', c2: '#46c09a', g: .28, H: .62, fur: 'bark', body: [[0, .74, -.62, .03, .04], [0, .77, -.55, .15, .17], [0, .75, -.25, .15, .17], [0, .72, .1, .17, .22], [0, .76, .34, .18, .25], [0, .92, .52, .14, .19], [0, 1.04, .64, .1, .12]],
    head: [[0, 1.02, .55, .06, .08], [0, 1.1, .66, .135, .13], [0, 1.1, .79, .11, .105], [0, 1.05, .9, .062, .062], [0, 1.03, 1.04, .046, .046], [0, 1.02, 1.09, .01, .01]], tail: [[0, .8, -.56, .035, .035], [0, .76, -.75, .075, .075], [0, .6, -.98, .085, .085], [0, .42, -1.12, .004, .004]],
    extra: [...[-1, 1].flatMap(q => [[geo.cone, '#2f9c80', { p: [q * .085, 1.27, .64], r: [-.15, 0, -q * .15], s: [.05, .19, .03], g: .3 }], [geo.ball, '#eafff4', { p: [q * .068, 1.125, .795], s: [.02, .015, .014], g: 4 }]]), [geo.ball, '#0c2a22', { p: [0, 1.05, 1.085], s: [.022, .018, .015], rough: .2 }], ...Array.from({ length: 26 }, (_, i) => [geo.cone, '#7ff0c8', { p: [(hash2(i, 1) - .5) * .28, 1.0 - i * .008 + hash2(i, 2) * .04, .5 - i * .042], r: [-1.1 - hash2(i, 3) * .5, 0, (hash2(i, 4) - .5) * .9], s: [.03, .2, .022], g: .4 }])] }),
  hawk: () => ({ body: [[loft([[0, -.02, -.5, .04, .03], [0, 0, -.3, .1, .09], [0, 0, 0, .15, .14], [0, .03, .22, .13, .13], [0, .09, .38, .09, .09], [0, .12, .5, .085, .08], [0, .1, .6, .03, .03]], 34, 20), '#4a5cc8', { m: 'bark', g: .25 }], [loft([[0, .11, .56, .035, .035], [0, .1, .66, .025, .028], [0, .05, .71, .004, .004]], 12, 10), '#ffc84a', { m: 'plain' }], ...[-1, 1].map(q => [geo.ball, '#fff', { p: [q * .07, .14, .53], s: .014, g: 5 }]), ...[-3, -2, -1, 0, 1, 2, 3].map(i => [loft([[i * .02, 0, -.42, .03, .006], [i * .055, 0, -.75, .045, .006], [i * .075, 0, -.98, .004, .004]], 12, 8), i % 2 ? '#8a9aff' : '#6a7ae8', { m: 'bark', g: .3 }])],
    wingR: [[loft([[0, 0, .08, .05, .06], [.45, .08, .16, .04, .05], [.95, .05, .02, .012, .015]], 18, 12), '#4a5cc8', { m: 'bark', g: .25 }], ...Array.from({ length: 15 }, (_, i) => { const t = i / 14, x = t * .92, L = .42 + t * .3, a = -.05 + t * t * 1.15; return [loft([[x, .06 * Math.sin(t * 3), .1 - t * .06, .035, .008], [x + Math.sin(a) * L * .6, .05, .1 - Math.cos(a) * L * .6, .055, .007], [x + Math.sin(a) * L, .02, .1 - Math.cos(a) * L, .006, .004]], 10, 8), i % 2 ? '#8a9aff' : '#6a7ae8', { m: 'bark', g: .3 }]; })], wingL: 'wingR', at: { wingR: [.1, .05, 0], wingL: [-.1, .05, 0] }, side: 2 }),
  imp: () => ({ body: [[geo.blob, '#e0482a', { p: [0, .55, 0], s: [.24, .3, .2] }], [geo.ball, '#f0603a', { p: [0, .98, .04], s: .24 }], [geo.cone, '#ffd8a0', { p: [.15, 1.25, 0], r: [0, 0, -.4], s: [.05, .25, .05] }], [geo.cone, '#ffd8a0', { p: [-.15, 1.25, 0], r: [0, 0, .4], s: [.05, .25, .05] }], [geo.ball, '#fff2a0', { p: [.09, 1.02, .24], s: .045, g: 4 }], [geo.ball, '#fff2a0', { p: [-.09, 1.02, .24], s: .045, g: 4 }], ...[-1, 1].map(q => [membrane(V(q * .1, .72, -.15), [V(q * .35, 1.2, -.3), V(q * .75, 1.05, -.4), V(q * .6, .7, -.38), V(q * .3, .5, -.3)], .22, .05), '#a83a1a', { g: .25 }])], armR: [[geo.taper, '#e0482a', { p: [0, -.16, .05], s: [.06, .35, .06] }], [geo.ball, '#ffc23a', { p: [0, -.36, .1], s: .1, g: 3.5 }]], armL: 'armR', at: { armR: [.26, .74, 0], armL: [-.26, .74, 0] }, hover: .4, side: 2 }),
  treant: () => ({ body: [[geo.taper, '#6a4a32', { p: [0, 1.4, 0], s: [.5, 2, .45], flat: 1 }], [geo.blob, '#5cae4a', { p: [0, 2.95, 0], s: [1.1, .75, 1] }], [geo.blob, '#7cc85a', { p: [.6, 2.7, .3], s: [.6, .5, .6] }], [geo.blob, '#4a9a44', { p: [-.6, 2.7, -.1], s: [.65, .5, .6] }], [geo.ball, '#d8ff7a', { p: [.14, 1.9, .36], s: [.07, .09, .05], g: 4 }], [geo.ball, '#d8ff7a', { p: [-.14, 1.9, .36], s: [.07, .09, .05], g: 4 }]], armR: [[geo.taper, '#6a4a32', { p: [0, -.5, 0], r: [Math.PI, 0, 0], s: [.22, 1.2, .2], flat: 1 }], ...[-.2, 0, .2].map(x => [geo.cone, '#6a4a32', { p: [x, -1.2, .1], r: [Math.PI, 0, x], s: [.06, .4, .06] }])], armL: 'armR', legR: [[geo.taper, '#5a3e2a', { p: [0, -.25, 0], s: [.25, .55, .28], flat: 1 }]], legL: 'legR', at: { armR: [.6, 2.05, 0], armL: [-.6, 2.05, 0], legR: [.25, .5, 0], legL: [-.25, .5, 0] } }),
  golem: () => ({ body: [[geo.rock, '#a89878', { p: [0, 1.6, 0], s: [.85, .75, .62], flat: 1 }], [geo.rock, '#8a7c62', { p: [0, .98, 0], s: [.5, .42, .42], flat: 1 }], [geo.rock, '#b8a888', { p: [0, 2.3, .1], s: [.33, .32, .32], flat: 1 }], [geo.oct, '#4affb0', { p: [0, 1.68, .6], s: [.17, .24, .1], g: 3 }], [geo.box, '#4affb0', { p: [0, 2.34, .4], s: [.32, .06, .06], g: 4 }]], armR: [[geo.rock, '#a89878', { p: [0, -.3, 0], s: [.24, .42, .24], flat: 1 }], [geo.rock, '#b8a888', { p: [0, -.95, .05], s: [.36, .4, .36], flat: 1 }]], armL: 'armR', legR: [[geo.rock, '#8a7c62', { p: [0, -.35, 0], s: [.27, .45, .3], flat: 1 }]], legL: 'legR', at: { armR: [.86, 1.85, 0], armL: [-.86, 1.85, 0], legR: [.3, .7, 0], legL: [-.3, .7, 0] } }),
  stag: () => beast({ c: '#a9c6e8', c2: '#d6e8ff', g: .5, H: 1.0, fur: 'plain', body: [[0, 1.2, -.68, .03, .04], [0, 1.22, -.58, .17, .19], [0, 1.16, -.25, .17, .2], [0, 1.12, .12, .18, .24], [0, 1.18, .38, .17, .24], [0, 1.42, .54, .105, .15], [0, 1.72, .68, .075, .1], [0, 1.86, .74, .06, .07]],
    head: [[0, 1.84, .66, .05, .06], [0, 1.93, .74, .1, .1], [0, 1.9, .87, .08, .08], [0, 1.82, 1.02, .052, .055], [0, 1.77, 1.12, .045, .04], [0, 1.76, 1.15, .01, .01]], tail: [[0, 1.26, -.62, .03, .03], [0, 1.24, -.74, .045, .05], [0, 1.12, -.8, .004, .004]],
    extra: [...[-1, 1].flatMap(q => [[geo.ball, '#fff', { p: [q * .075, 1.93, .86], s: [.018, .02, .02], g: 4 }], [geo.cone, '#d6e8ff', { p: [q * .17, 1.98, .7], r: [0, 0, -q * 1.25], s: [.04, .18, .02], g: .5 }], [loft([[q * .05, 2.0, .72, .022, .022], [q * .2, 2.25, .62, .019, .019], [q * .42, 2.5, .62, .015, .015], [q * .4, 2.85, .75, .003, .003]], 24, 9), '#fff2cc', { g: 1.3 }], ...[[.15, 2.18, .62, .16, 2.4, .85], [.3, 2.38, .6, .55, 2.55, .72], [.42, 2.55, .63, .62, 2.8, .6], [.41, 2.68, .68, .24, 2.88, .74]].map(a => [loft([[q * a[0], a[1], a[2], .015, .015], [q * a[3], a[4], a[5], .003, .003]], 8, 7), '#fff2cc', { g: 1.3 }])])] }),
  totem: () => ({ body: [[geo.rock, '#6a7078', { p: [0, .2, 0], s: [.5, .3, .5], flat: 1 }], [geo.oct, '#2affa0', { p: [0, 1.5, 0], s: [.3, .75, .3], g: 1.8, flat: 1 }], [geo.torus, '#d8ffb8', { p: [0, 1.5, 0], r: [1.3, 0, 0], s: .58, g: 1.2 }]] }),
  dragon: () => ({
    body: [[loft([[0, .5, 2.05, .14, .16], [0, .42, 1.75, .19, .22], [0, .1, 1.3, .26, .3], [0, 0, .8, .5, .52], [0, -.05, .2, .62, .62], [0, 0, -.5, .5, .5], [0, .08, -1.2, .33, .33], [.1, .1, -2.1, .2, .2], [.25, 0, -3, .11, .11], [.1, .05, -3.8, .05, .05], [-.05, .15, -4.4, .006, .006]], 80, 28), '#1f7a55', { m: 'skin' }], [loft([[0, .28, 1.95, .1, .06], [0, -.12, 1.25, .17, .08], [0, -.44, .75, .32, .12], [0, -.58, .2, .42, .12], [0, -.42, -.5, .33, .12], [0, -.2, -1.2, .2, .08]], 40, 16), '#c9b06a', { m: 'skin' }],
      [loft([[0, .5, 1.95, .12, .14], [0, .62, 2.2, .22, .2], [0, .64, 2.45, .2, .17], [0, .57, 2.72, .13, .1], [0, .55, 2.98, .115, .085], [0, .54, 3.08, .02, .02]], 40, 24), '#248a60', { m: 'skin' }], [loft([[0, .46, 2.25, .15, .06], [0, .38, 2.6, .1, .045], [0, .39, 2.95, .075, .03], [0, .4, 3.0, .01, .01]], 22, 16), '#1a6446', { m: 'skin' }],
      ...[-1, 1].flatMap(q => [[loft([[q * .13, .76, 2.2, .055, .055], [q * .24, .98, 1.95, .042, .042], [q * .27, 1.08, 1.6, .004, .004]], 18, 10), '#d8c48a', { m: 'bark' }], [geo.ball, '#ffd23a', { p: [q * .165, .7, 2.5], s: [.035, .04, .055], g: 2.6 }], [geo.ball, '#0a0a04', { p: [q * .188, .7, 2.51], s: [.016, .036, .012] }], [loft([[q * .1, .8, 2.38, .03, .03], [q * .2, .78, 2.5, .03, .022], [q * .16, .72, 2.68, .01, .01]], 10, 9), '#1f7a55'], ...[0, 1, 2, 3, 4].map(i => [geo.cone, '#efe6cc', { p: [q * (.115 - i * .006), .465, 2.62 + i * .085], r: [Math.PI, 0, 0], s: [.014, .07, .014], m: 'plain' }]),
        ...[[.95, .36], [-.65, .32]].flatMap(([z, x]) => [[loft([[q * x, -.15, z, .2, .24], [q * (x + .16), -.5, z + .1, .14, .16], [q * (x + .12), -.8, z - .15, .08, .09], [q * (x + .1), -1.02, z + .02, .09, .06]], 22, 14), '#1f7a55'], ...[-.06, 0, .06].map(k => [geo.cone, '#d8c48a', { p: [q * (x + .1) + k, -1.06, z + .16], r: [1.9, 0, 0], s: [.022, .15, .022], m: 'plain' }])])]),
      ...Array.from({ length: 26 }, (_, i) => { const t = i / 25, z = 1.75 - t * 5.4, h = .3 * Math.sin(Math.PI * clamp(t * 1.1 + .08, 0, 1)) + .05; return [geo.cone, '#d8c48a', { p: [z < -2 ? .12 : 0, (z > .9 ? .3 + (z - .9) * .38 + .22 : z > -.6 ? .56 : lerp(.5, .12, clamp((-.6 - z) / 2.6, 0, 1))) + h * .3, z], r: [-.7, 0, 0], s: [.028, h, .075], m: 'bark' }]; })],
    wingR: [[membrane(V(.95, .62, .5), [V(1.7, .5, 1.05), V(3.7, .5, -.1), V(3.1, .2, -1.35), V(2.0, 0, -1.9), V(.85, -.1, -1.75), V(0, -.05, -1.1)], .2, .2), '#8a4a2a', { m: 'skin', g: .1 }], [membrane(V(0, .05, .3), [V(.95, .62, .5), V(.85, -.1, -1.75), V(0, -.05, -1.1)], .06, .1), '#7a4026', { m: 'skin', g: .1 }], [bone(V(0, 0, .3), V(.95, .62, .5), .13, .08), '#1f7a55'], [bone(V(.95, .62, .5), V(1.7, .5, 1.05), .08, .055), '#1f7a55'], ...[[3.7, .5, -.1], [3.1, .2, -1.35], [2.0, 0, -1.9], [.85, -.1, -1.75]].map(t => [bone(V(.95, .62, .5), V(...t), .05, .012), '#1f7a55']), [bone(V(1.7, .5, 1.05), V(3.7, .5, -.1), .05, .012), '#1f7a55'], [geo.cone, '#d8c48a', { p: [1.72, .55, 1.18], r: [1.2, 0, 0], s: [.04, .26, .04], m: 'plain' }]], wingL: 'wingR', at: { wingR: [.38, .3, 0], wingL: [-.38, .3, 0] }, side: 2,
  }),
};
function tri(p) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2)); g.computeVertexNormals(); return g; }
const modelCache = {};
function makeModel(name, shadow = true, raw = false) {
  if (!raw && ACTORS[name]) return makeActor(name);
  let c = modelCache[name];
  if (!c) { const d = MODELS[name](); c = modelCache[name] = { at: d.at || {}, hover: d.hover || 0, side: d.side || 0, geo: {} }; for (const k of ['body', 'armR', 'armL', 'legR', 'legL', 'wingR', 'wingL']) if (d[k]) c.geo[k] = typeof d[k] === 'string' ? c.geo[d[k]] : mergeParts(d[k], ['golem', 'totem'].includes(name) ? 'stone' : name === 'treant' ? 'bark' : 'skin'); }
  const root = new THREE.Group(), mat = SPIRIT_LIGHT[name] ? spiritMat(SPIRIT_LIGHT[name]) : creatureMat({ side: c.side, tile: 1.6, bump: .8, rim: .5 }), parts = { root }; mat.userData.own = true;
  for (const k in c.geo) { const m = new THREE.Mesh(c.geo[k], mat); m.castShadow = shadow && !SPIRIT_LIGHT[name]; if (c.at[k]) m.position.set(...c.at[k]); if (k === 'wingL') m.scale.x = -1; root.add(m); parts[k] = m; }
  return { root, mat, parts, hover: c.hover, ph: rand(TAU) };
}
// One walk cycle for everything: arms, legs and wings swing if the model has them.
function pose(m, t, speed, strike = 0, e) {
  if (m.actor) { poseActor(m, t, speed, strike, e?.kind, e?.size); return; }
  const p = m.parts, s = Math.sin(t * 9 + m.ph) * clamp(speed / 3, 0, 1);
  if (p.legR) { p.legR.rotation.x = s * .8; p.legL.rotation.x = -s * .8; }
  if (p.armR) { p.armR.rotation.x = -s * .6 - strike * 2.4; p.armL.rotation.x = s * .6 - strike * 1.6; p.armR.rotation.z = .12; p.armL.rotation.z = -.12; }
  if (p.wingR) { const w = Math.sin(t * (p.body.geometry.boundingSphere?.radius > 2 ? 5 : 13) + m.ph) * .75; p.wingR.rotation.z = w; p.wingL.rotation.z = -w; }
  // a fighter's stance: weight forward, arms ready, always breathing
  const br = Math.sin(t * 1.9 + m.ph), idle = 1 - clamp(speed / 3, 0, 1);
  if (p.legR && p.armR) { p.legR.rotation.x += .16 * idle; p.legL.rotation.x -= .2 * idle; p.armR.rotation.x -= .5 + br * .05; p.armL.rotation.x -= .28 - br * .06; p.armR.rotation.z += .06; }
  p.body.rotation.x = strike * .25 + (p.legR && p.armR ? .1 : .03) + br * .012; p.body.rotation.y = Math.sin(t * .7 + m.ph) * .07 * idle - strike * .3; p.body.rotation.z = Math.sin(t * .9 + m.ph) * .025; p.body.position.y = Math.abs(s) * .06 + br * .008;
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
// How far up you are. Health grows by a seventh each wave without a ceiling, so it always outruns the gifts you pick; damage, speed and pace grow too. Roaming climbs with the towns saved, more gently.
const level = () => game.roam ? 1 + (Math.max(1, game.wave * .7 + roam.free.size * .6) - 1) * .6 : game.wave;
function spawnFoe(kind, x, z) {
  const n = level() - 1, champ = !game.roam && !game.learn && !KINDS[kind].boss && kind !== 'rival' && Math.random() < Math.min(.5, (n - 4) * .07), k0 = KINDS[kind], m = makeModel(kind), hp = k0.hp * Math.pow(1.145, n) * (champ ? 2.2 : 1), K = { ...k0, dmg: k0.dmg * (1 + .1 * n) * (champ ? 1.3 : 1), sp: k0.sp * Math.min(1.7, 1 + .03 * n), cd: k0.cd / (1 + .06 * n), wind: k0.wind / Math.min(1.8, 1 + .035 * n), ...(k0.ranged ? { ranged: { ...k0.ranged, sp: k0.ranged.sp * Math.min(1.8, 1 + .05 * n) } } : {}), ...(champ ? { n: 'Champion ' + k0.n, pts: k0.pts * 3 } : {}) };
  const e = { kind, K, m, hp, max: hp, x, z, y: 0, vy: 0, kx: 0, kz: 0, st: {}, cd: rand(.5, 1.6), wind: 0, face: 0, size: K.size ? K.size : K.boss ? 1.25 : champ ? 1.38 : rand(.92, 1.12), champ, born: 0, dead: 0, spin: 0, volley: 0 };
  m.root.position.set(x, groundH(x, z), z); m.mat.u.uDis.value = 1; m.mat.u.uDisC.value.set(champ ? '#ff5a2a' : '#a04aff'); if (champ) m.mat.color.set('#ff9a7a'); scene.add(m.root); foes.push(e);
  rune({ x, z }, K.boss ? 5 : 1.8, 'shadow', 1.2); puff('shadow', v3(x, groundH(x, z) + .5, z), 14, 2.5); return e;
}
const baseH = e => e.alt ?? groundH(e.x, e.z); // what it stands on, or how high it flies above the clouds
const mid = e => v3(e.x, baseH(e) + e.y + (e.st.frog ? .3 : e.K.mid ?? e.K.h * .55 * e.size) + e.m.hover, e.z);
const foot = e => v3(e.x, baseH(e), e.z);
const helpless = s => s.freeze || s.stun || s.stone || s.gold || s.float || s.bubble;
const HARD = ['frog', 'gold', 'banish', 'confuse', 'float', 'bubble', 'shrink']; // tricks a boss shrugs off
function give(e, s, t) {
  if (e.K.boss) { if (HARD.includes(s)) { hurt(e, 14, 'alter', { dot: 1 }); return; } t *= .35; }
  if (e.K.duel && !(t = rivalGive(e, s, t))) return; if (isGod(school) && !game.roam && !game.learn) t /= 1 + .15 * game.wave;
  e.st[s] = Math.max(e.st[s] || 0, t); if (helpless(e.st) || s === 'frog') e.wind = 0;
  if (s === 'freeze') { puff('ice', mid(e), 12, 2); if (!e.ice && !e.dead) encase(e); } if (s === 'frog') { smoke(mid(e), 6, '#ffb0e0', 1); puff('alter', mid(e), 14, 3); }
}
const TINT = { gold: ['#ffc02a', .9], stone: ['#8a867c', .92], freeze: ['#b8dcea', .6], burn: ['#6a2208', .28], chill: ['#a8c4d4', .38], bubble: ['#8fb4c8', .1], wet: ['#16222c', .42], confuse: ['#ff6ad0', .4], fear: ['#5a20c0', .4], hex: ['#a020ff', .35], blind: ['#ffeeb0', .4], slow: ['#ff8ae0', .3] };
const impact = { t: 0, T: 1, e: null, p: null, next: 0 };
function hurt(e, d, sch, o = {}) {
  if (e.dead || !d) return; const d0 = d; if (e.practice) { d = Math.min(d, (e.hp - 5) / 3); }  if (!o.dot) sfx('hurt', .4, e, .25);
  const s = e.st; let tag = ''; if (e.guard > 0 && !o.dot) { puff('light', mid(e), 6, 3); sfx('shield', .5, e, .12); if (!e.warded || e.warded < time.value) { e.warded = time.value + .6; float('Blocked', mid(e).add(v3(0, .8, 0)), '#ffe9a8', 20); } d *= .12; o = {}; }
  if (isGod(school) && !game.roam && !game.learn) d *= .4 / (1 + .08 * (game.wave - 1)); // they learn to stand up to it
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
  if (e.frost) { d *= sch === 'fire' ? 1.6 : sch === 'ice' ? .35 : 1; if (sch === 'fire' && !o.dot && !tag && Math.random() < .35) tag = 'Melted!'; } if (e.soft) d *= e.soft;
  if (o.st) for (let i = 0; i < o.st.length; i += 2) give(e, o.st[i], o.st[i + 1]);
  if (o.from && o.push) { const dx = e.x - o.from.x, dz = e.z - o.from.z, L = Math.hypot(dx, dz) || 1, k = o.push / (e.K.boss ? 6 : e.K.r > 1 ? 2.2 : 1); e.kx += dx / L * k; e.kz += dz / L * k; }
  if (o.lift && !e.K.boss) e.vy = Math.max(e.vy, o.lift / (e.K.r > 1 ? 1.6 : 1));
  e.hp -= d; if (!o.dot && !e.practice && (d0 >= 75 || d >= e.max * .34 && d >= 28) && !game.roam /* the slow-motion blow belongs to duels and swarms: out exploring it only gets in the way */ && time.value > impact.next) { const big = d0 >= 150 || e.K.duel && e.hp <= 0 || e.K.boss && e.hp <= 0; impact.t = impact.T = big ? 1.5 : 1.05; impact.e = e; impact.p = mid(e); impact.next = time.value + 2.2; sfx('low', .9); sfx('thud', .8); } // a blow heavy enough stops the world for a breath: by what the spell meant to do, not by what the foe's wards let through
  if (!o.dot) { e.m.mat.u.uFlash.value = e.m.actor ? .35 : .7; if (e.m.actor && e.m.hitT > .7 && d > 5) { e.m.hitT = 0; e.m.act.hit.time = .08; } }
  if (tag) { float(tag, mid(e).add(v3(0, .7, 0)), '#fff', 20); game.combos++; }
  float(Math.max(1, Math.round(d)), mid(e).add(v3(rand(-.3, .3), .4, 0)), SCHOOL[sch].c2, clamp(13 + d * .22, 14, 30));
  if (e.hp <= 0) slay(e, sch);
}
function slay(e, sch) {
  sfx('die', .55, e); e.dead = .001; e.hp = 0; if (target === e) setTarget(null); game.score += Math.round(e.K.pts * (1 + game.wave * .1)); game.kills++; player.mana = Math.min(player.maxMana, player.mana + 7);
  e.m.mat.u.uDisC.value.set(SCHOOL[sch].c1); puff(sch, mid(e), 22, 5);
  if (Math.random() < .3 || e.K.r > 1) orbs.push({ p: mid(e), v: v3(rand(-2, 2), 4, rand(-2, 2)), t: 0, hp: e.K.boss ? 50 : 10 });
  if (e.st.gold) for (let i = 0; i < 4; i++) orbs.push({ p: mid(e), v: v3(rand(-3, 3), 5, rand(-3, 3)), t: 0, gold: 1 });
}
const near = (p, r) => foes.filter(f => !f.dead && Math.hypot(f.x - p.x, f.z - p.z) < r + f.K.r * .5 && f !== p);

// Who does this foe go for? You, unless something distracts it.
function quarry(e) {
  if (e.st.confuse) { const o = near(e, 14).sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0]; if (o) return { x: o.x, z: o.z, foe: o }; return null; }
  if (LAND.on) { const p = roamPrey(e); if (p !== undefined) return p; }
  let best = player.fx.hidden ? null : { x: player.pos.x, z: player.pos.z, me: 1 }, bd = best ? Math.hypot(e.x - best.x, e.z - best.z) : 99;
  for (const a of allies) if (!a.fly && a.hp > 0) { const d = Math.hypot(e.x - a.x, e.z - a.z) * (a.taunt ? .25 : .9); if (d < bd && d < 16) { bd = d; best = { x: a.x, z: a.z, ally: a }; } }
  return best;
}
function foeHit(e, q) {
  const K = e.K, dmg = K.dmg * (e.st.shrink ? .4 : 1), from = mid(e); if (q.ally?.hearth) burnLow(q.ally, dmg);
  if (K.ranged || e.volley) {
    const aim = q.me ? player.pos.clone().add(v3(0, -.35, 0)) : q.foe ? mid(q.foe) : v3(q.x, groundH(q.x, q.z) + 1, q.z); from.y += K.h * .2;
    for (let i = 0; i < (e.volley || 1); i++) { const d = aim.clone().sub(from).normalize().applyAxisAngle(v3(0, 1, 0), e.volley ? (i - (e.volley - 1) / 2) * .22 : 0); shoot({ pos: from.clone(), dir: d, speed: (K.ranged || { sp: 14 }).sp, dmg, sch: e.volley ? 'fire' : K.ranged.col || 'shadow', r: .22, foe: 1, by: e, life: 4, body: e.frost ? 'shard' : undefined }); }
    e.volley = 0; sfx('down', .5, e); return;
  }
  const d = Math.hypot(q.x - e.x, q.z - e.z);
  if (K.slam) { const p = foot(e).add(v3(Math.sin(e.face) * 1.6, 0, Math.cos(e.face) * 1.6)); shock(p, K.reach + 1, 'earth'); smoke(p, 7, '#8a7a68', 1.4, 3); puff('earth', p, 16, 6); boom(.4); shake(.35); strike(p, K.boss ? 3 : 2, 'earth', K.boss ? 45 : 26); }
  if (d > K.reach + .9) return;
  if (q.me && LAND.on && player.pos.y - 1.7 - baseH(e) - e.y > K.h + .6) return; // out of its reach
  if (q.me) hurtPlayer(dmg, e); else if (q.ally) { q.ally.hp -= dmg; if (q.ally.folk) { q.ally.ouch = .35; q.ally.m.mat.u.uFlash.value = .4; q.ally.m.act.hit.time = .08; } } else if (q.foe) hurt(q.foe, dmg * 2, 'alter', { dot: 1 });
}
function stepFoes(dt) {
  const t = time.value;
  for (let i = foes.length - 1; i >= 0; i--) {
    const e = foes[i], K = e.K, s = e.st, u = e.m.mat.u;
    if (e.dead) { e.dead += dt; const fall = e.m.actor ? 1.25 : 0; if (e.m.actor) { poseActor(e.m, t, 0, 0, e.kind, e.size, 1); u.uFlash.value *= .8; e.y = Math.max(0, e.y - dt * 7); e.m.root.position.set(e.x, baseH(e) + e.y + e.m.hover * Math.max(0, 1 - e.dead * 2), e.z); } u.uDis.value = e.dead < fall ? 0 : clamp((e.dead - fall) / .9, .01, 1); if (e.dead > fall && Math.random() < .4) puff('fire', mid(e), 1, 1, { size: .2, type: 0, grav: -2 }); if (e.dead > .9 + fall) { scene.remove(e.m.root); e.m.mat.dispose(); if (e.frog) { scene.remove(e.frog.root); e.frog.mat.dispose(); } foes.splice(i, 1); } continue; }
    e.born += dt; u.uDis.value = Math.max(0, 1 - e.born / .8);
    for (const k in s) if ((s[k] -= dt) <= 0) delete s[k];
    if (s.burn || s.hex) { e.dot = (e.dot || 0) + dt; if (e.dot > .5) { e.dot = 0; if (s.burn) { hurt(e, 3, 'fire', { dot: 1 }); puff('fire', mid(e), 3, 1.5, { spread: .4 }); } if (s.hex) { hurt(e, 2.5, 'shadow', { dot: 1 }); puff('shadow', mid(e), 2, 1); } if (e.dead) continue; } }
    // motion
    if (K.blink && !helpless(s) && Math.hypot(e.x - player.pos.x, e.z - player.pos.z) < 7) player.fx.cold = { t: .3 }; // its chill slows your mana
    const stuck = helpless(s), q = stuck || s.blind ? null : quarry(e); let sp = 0, dx = 0, dz = 0;
    if (e.born < .7) { } else if (K.duel || e.brain) { if (stuck) e.wind = 0; else sp = (e.brain || duelist)(e, dt, q); } else if (e.wind > 0) {
      e.wind -= dt; if (q) e.face += angDiff(Math.atan2(q.x - e.x, q.z - e.z), e.face) * Math.min(1, dt * 4);
      if (K.ranged && Math.random() < .5) puff('shadow', mid(e).add(v3(Math.sin(e.face) * .4, .6, Math.cos(e.face) * .4)), 1, 1, { size: .3 });
      if (e.wind <= 0) { if (q) foeHit(e, q); e.cd = K.cd * rand(.8, 1.3); e.lunge = .25; }
    } else if (!stuck) {
      e.cd -= dt; const away = s.fear || s.frog;
      if (q && !away) {
        dx = q.x - e.x; dz = q.z - e.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        if (K.boss && e.cd < 0 && d > 8 && d < 30) { e.volley = 5; e.wind = .8; }
        else if (d < K.reach && e.cd < 0 && e.y < 1) e.wind = K.wind; // wind-up is the warning
        if (K.ranged && d < 9) { dx = -dx; dz = -dz; } else if (d < (K.ranged ? 13 : K.reach * .75)) { const c = dx; dx = -dz * .5; dz = c * .5; if (!K.ranged) dx = dz = 0; }
        if (K.blink && d > 9 && Math.random() < dt * .35) { puff('ice', mid(e), 16, 3); e.x += dx * 5 + dz * rand(-3, 3); e.z += dz * 5 - dx * rand(-3, 3); puff('ice', mid(e), 16, 3); }
      } else { e.wa = (e.wa ?? rand(TAU)) + rand(-3, 3) * dt; if (e.lair && !e.raid) lairStep(e, dt); dx = Math.sin(e.wa); dz = Math.cos(e.wa); if (away) { const ax = e.x - player.pos.x, az = e.z - player.pos.z, L = Math.hypot(ax, az) || 1; dx = ax / L; dz = az / L; } }
      sp = K.sp * (s.chill ? .5 : 1) * (s.slow ? .3 : 1) * (s.root ? 0 : 1) * (s.shrink ? .8 : 1) * (s.frog ? .5 : 1) * (e.lair && !q && !away ? .38 : 1) * (K.fly ? .8 + .4 * Math.sin(t * 2 + e.m.ph) : 1);
      for (const o of foes) if (o !== e && !o.dead) { const ax = e.x - o.x, az = e.z - o.z, L = Math.hypot(ax, az) || .1, R = (e.K.r + o.K.r) * 1.05; if (L < R) { e.x += ax / L * (R - L) * .3; e.z += az / L * (R - L) * .3; } }
      const m = Math.hypot(dx, dz) * sp; if (m > .1) e.face += angDiff(Math.atan2(dx, dz), e.face) * Math.min(1, dt * 7); if (q && !away) e.face += angDiff(Math.atan2(q.x - e.x, q.z - e.z), e.face) * Math.min(1, dt * 6);
      if (LAND.on && q) { // something is in the way: swing round it, first one side and then the other
        if (e.way > 0) { e.way -= dt; const a = 1.35 * e.hand, c = Math.cos(a), n = Math.sin(a), x = dx * c + dz * n; dz = dz * c - dx * n; dx = x; }
        else { e.jam = m > 1 && (e.gait || 0) < sp * .4 ? (e.jam || 0) + dt : 0; if (e.jam > .45) { e.jam = 0; e.hand = e.last > time.value - 6 ? -(e.hand || 1) : e.hand || (Math.random() < .5 ? 1 : -1); e.way = e.last > time.value - 6 ? rand(2, 3.4) : rand(1, 1.8); e.last = time.value; } }
      }
      e.x += dx * sp * dt; e.z += dz * sp * dt; sp = m;
    }
    e.x += e.kx * dt; e.z += e.kz * dt; const f = Math.exp(-3.4 * dt); e.kx *= f; e.kz *= f;
    if (s.float || s.bubble) { e.y += ((e.loft || 2.1) + Math.sin(t * 2 + e.m.ph) * .25 - e.y) * dt * 3; e.vy = 0; } else if (e.y > 0 || e.vy > 0) { e.y += e.vy * dt; e.vy -= 17 * dt; if (e.y <= 0) { const v = -e.vy; e.y = 0; e.vy = 0; if (e.bounce && v > 3) { e.bounce = 0; e.y = .01; e.vy = v * .42; smoke(foot(e), 4, '#cfe6f2', 1); sfx('thud', .5, e, .1); } if (v > 8) { hurt(e, v * 1.1, 'earth', { dot: 1 }); smoke(foot(e), 4, '#8a7a68', 1); } } }
    { const ax = e.x - player.pos.x, az = e.z - player.pos.z, L = Math.hypot(ax, az) || .1, R = K.r + 1.5; if (L < R && game.mode === 'play' && !e.brain) { e.x += ax / L * (R - L); e.z += az / L * (R - L); } } // never inside the camera
    keepOut(e, K.r * .7, 40);
    for (const w of walls) blockAt(w, e);
    // looks
    let tc = null; for (const k in TINT) if (s[k]) { tc = TINT[k]; break; }
    if (tc) u.uTint.value.set(tc[0]); u.uTintA.value += ((tc ? tc[1] : 0) - u.uTintA.value) * Math.min(1, dt * 10); u.uFlash.value *= Math.exp(-14 * dt); u.uGlow.value = 1 + (e.wind > 0 ? 2.5 * (1 - e.wind / K.wind) : 0);
    e.scale = lerp(e.scale || 1, (s.shrink ? .45 : 1) * e.size, Math.min(1, dt * 8)); e.lunge = Math.max(0, (e.lunge || 0) - dt);
    const r = e.m.root, y = baseH(e) + e.y; r.scale.setScalar(e.scale); r.position.set(e.x, y + e.m.hover * (1 + .25 * Math.sin(t * 2.2 + e.m.ph)), e.z); r.rotation.set(e.tiltX || 0, e.face, e.tiltZ || 0, 'YXZ');
    if (s.float || s.bubble) r.rotation.set(Math.sin(t + e.m.ph) * .5, e.face + t, Math.cos(t * .8 + e.m.ph) * .5);
    if (!stuck) { const mv = Math.hypot(e.x - (e.px ?? e.x), e.z - (e.pz ?? e.z)) / Math.max(dt, .001); e.gait = lerp(e.gait || 0, Math.min(mv, 9), .2); pose(e.m, t, e.m.actor ? e.gait : sp, e.wind > 0 ? 1 - e.wind / K.wind : e.lunge * -2, e); } e.px = e.x; e.pz = e.z;
    if (s.frog && !e.frog) { e.frog = makeModel('frog'); scene.add(e.frog.root); } if (e.frog) { e.frog.root.visible = !!s.frog; e.frog.root.position.set(e.x, y + Math.abs(Math.sin(t * 6 + e.m.ph)) * .5, e.z); e.frog.root.rotation.y = e.face; e.frog.root.scale.setScalar(1.5); } r.visible = !s.frog;
    if (s.bubble) { if (!e.bub) { e.bub = elemMesh(fxGeo.dome, waterMat('bubble'), 12); fx(e.bub, 60, () => { e.bub.position.copy(mid(e)); e.bub.scale.setScalar(e.K.h * .62 * e.size + .2); if (!e.st.bubble || e.dead) { e.bubF.dead = 1; e.bub = null; } }); e.bubF = live.at(-1); } }
  }
}
function keepOut(e, r, R) { if (LAND.on) return landKeep(e, r); if (HALL.on) return hallKeep(e, r); for (const s of solids) { const dx = e.x - s.x, dz = e.z - s.z, L = Math.hypot(dx, dz) || .01; if (L < s.r + r) { e.x = s.x + dx / L * (s.r + r); e.z = s.z + dz / L * (s.r + r); } } const L = Math.hypot(e.x, e.z); if (L > R) { e.x *= R / L; e.z *= R / L; } if (e.z < -31) e.z = -31; }

// ---- the wand in your hand. It is built along +y, tip up; main.js tilts it forward.
const staff = new THREE.Group(), staffMat = creatureMat({ rim: .25, tile: 11, bump: .55, side: THREE.DoubleSide });
const staffBody = new THREE.Mesh(mergeParts([
  [new THREE.CylinderGeometry(.0042, .0105, .33, 10), '#6e4326', { p: [0, .165, 0], m: 'wood', rough: .5 }], [new THREE.CylinderGeometry(.0125, .0155, .15, 10), '#3a2014', { p: [0, -.07, 0], m: 'wood', rough: .4 }],
  ...[[.004, .0165], [-.012, .014], [-.03, .0175], [.022, .013]].map(([y, r]) => [geo.ball, '#4a2c1a', { p: [0, y, 0], s: [r, .007, r], m: 'wood', rough: .35 }]), [geo.ball, '#3a2014', { p: [0, -.15, 0], s: [.019, .017, .019] }], [geo.torus, '#c9a04a', { p: [0, .012, 0], r: [1.57, 0, 0], s: [.0145, .0145, .02], g: .15 }],
]), staffMat);
const gemMat = new THREE.MeshBasicMaterial({ color: '#ff8a3a', fog: false }), gem = new THREE.Mesh(new THREE.OctahedronGeometry(.0065), gemMat); gem.position.y = .332;
const halo = fxMesh('orb', fxGeo.orb, '#ff4d0d', '#ffc23a'); halo.position.y = .332; halo.scale.setScalar(.014);
staffBody.receiveShadow = false; { const h = new THREE.Mesh(skinGeo('hand', false), actorMat(texOf(ASSET.img.hand_c, 1), texOf(ASSET.img.hand_n), { rim: .12, fine: 9 })); h.frustumCulled = false; h.material.normalScale.set(2.1, 2.1); h.receiveShadow = true; staff.add(h); staff.userData.cloth = h.material.u; }
staff.add(staffBody, gem, halo); camera.add(staff);
const staffTip = () => gem.getWorldPosition(v3());
// The other hand has joints, and comes up only for the greatest spells. It wears a patch of plain skin and the sleeve from the wand hand's picture.
let offHand = null;
function makeOffHand() {
  const H = waterHand(), src = staff.children[0].material, mat = actorMat(src.map, src.normalMap, { rim: .12, fine: 110 }), g = new THREE.Group(), flip = new THREE.Group(); let sk = null; H.g.traverse(o => { if (o.isSkinnedMesh) sk = o; else if (o.isMesh) o.visible = false; });
  const P = sk.geometry.attributes.position, uv = sk.geometry.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, .29 + P.getX(i) * .011, .405 + clamp(P.getY(i) - 1.5, -2, 1.7) * .011); sk.geometry.setAttribute('loose', new THREE.BufferAttribute(new Float32Array(P.count), 1));
  const cuff = new THREE.CylinderGeometry(1.15, 1.7, 6.9, 22, 6, true).translate(0, -3.95, 0).scale(1, 1, .82), cu = cuff.attributes.uv; for (let i = 0; i < cu.count; i++) cu.setXY(i, .52 + cu.getY(i) * .283, cu.getX(i)); cuff.setAttribute('loose', new THREE.BufferAttribute(new Float32Array(cu.count), 1));
  const sleeve = new THREE.Mesh(cuff, mat); for (const m of [sk, sleeve]) { m.material = mat; m.layers.set(0); m.renderOrder = 0; m.frustumCulled = false; m.receiveShadow = true; } mat.normalScale.set(.5, .5); sk.parent.add(sleeve);
  flip.scale.x = -1; flip.add(H.g); g.add(flip); g.scale.setScalar(.052); g.visible = false; camera.add(g); return { g, H };
}
