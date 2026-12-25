// Frame data at 60 Hz: st start-up, ac active, rc recovery, hs hit-stun, bs block-stun. bn is the limb that lands.
const LH='leftHand',RH='rightHand',LF='leftFoot',RF='rightFoot';
export const MV={
  jab:{clip:'jab',st:9,ac:3,rc:11,dmg:5,r:1.28,lv:'high',hs:17,bs:10,kb:1.1,step:.18,bn:LH,p:.25,c:{lp:'cross',hp:'hook',lk:'lowk',hk:'round'}},
  cross:{clip:'cross',st:10,ac:3,rc:14,dmg:7,r:1.38,lv:'high',hs:19,bs:12,kb:1.4,step:.24,bn:RH,p:.35,c:{lp:'body',hp:'rising',lk:'knee',hk:'high'}},
  body:{clip:'body',st:12,ac:3,rc:15,dmg:8,r:1.22,lv:'mid',hs:20,bs:12,kb:1.2,step:.24,bn:RH,p:.45,c:{hp:'over',hk:'side'}},
  hook:{clip:'hook',st:14,ac:3,rc:18,dmg:12,r:1.28,lv:'high',hs:23,bs:14,kb:1.8,step:.25,bn:RH,p:.6,c:{hp:'over',hk:'spin'}},
  over:{clip:'over',st:20,ac:4,rc:24,dmg:18,r:1.42,lv:'mid',hs:30,bs:18,kb:4.4,step:.5,bn:RH,p:.9,kd:1,gb:.4},
  rising:{clip:'rising',st:15,ac:4,rc:28,dmg:12,r:1.2,lv:'mid',hs:40,bs:9,kb:.7,step:.3,bn:RH,p:.85,up:6.1},
  lunge:{clip:'lunge',st:18,ac:4,rc:22,dmg:16,r:1.62,lv:'mid',hs:26,bs:16,kb:4.2,step:1.25,bn:RH,p:.85,kd:1,gb:.35},
  lungel:{clip:'lunge_l',st:15,ac:3,rc:18,dmg:11,r:1.55,lv:'mid',hs:22,bs:14,kb:2,step:1.0,bn:LH,p:.6,c:{lp:'cross',hp:'over',hk:'round'}},
  lowp:{clip:'low_punch',st:12,ac:3,rc:14,dmg:6,r:1.2,lv:'low',hs:18,bs:10,kb:.9,step:.15,bn:RH,p:.3,c:{hp:'rising'}},
  lowk:{clip:'low_kick',st:12,ac:3,rc:15,dmg:7,r:1.42,lv:'low',hs:19,bs:11,kb:1,step:.12,bn:RF,p:.4,c:{lk:'front',hk:'round'}},
  front:{clip:'front_kick',st:14,ac:4,rc:17,dmg:10,r:1.6,lv:'mid',hs:21,bs:13,kb:2.6,step:.25,bn:RF,p:.55,c:{hk:'side'}},
  knee:{clip:'knee',st:12,ac:4,rc:19,dmg:11,r:1.12,lv:'mid',hs:24,bs:12,kb:.8,step:.45,bn:'rightLowerLeg',p:.6,c:{hp:'rising',hk:'jspin'}},
  round:{clip:'round',st:17,ac:4,rc:21,dmg:14,r:1.62,lv:'high',hs:25,bs:15,kb:2.6,step:.2,bn:RF,p:.75,c:{hk:'spin'}},
  roundl:{clip:'round_l',st:16,ac:4,rc:20,dmg:13,r:1.6,lv:'mid',hs:24,bs:14,kb:2.2,step:.2,bn:LF,p:.7,c:{hk:'round'}},
  high:{clip:'high',st:18,ac:4,rc:22,dmg:15,r:1.6,lv:'high',hs:28,bs:15,kb:3.6,step:.25,bn:RF,p:.8,kd:1},
  side:{clip:'side',st:17,ac:4,rc:22,dmg:15,r:1.75,lv:'mid',hs:26,bs:16,kb:5.2,step:.35,bn:RF,p:.85,kd:1,gb:.25},
  spin:{clip:'spin',st:24,ac:5,rc:28,dmg:21,r:1.72,lv:'high',hs:34,bs:18,kb:5.6,step:.55,bn:RF,p:1,kd:1,gb:.3},
  jspin:{clip:'jspin',st:22,ac:5,rc:28,dmg:20,r:1.68,lv:'mid',hs:34,bs:18,kb:5,step:.8,bn:RF,p:1,kd:1,gb:.3,air:1},
  cres:{clip:'cres',st:16,ac:4,rc:22,dmg:13,r:1.5,lv:'mid',hs:26,bs:14,kb:1.6,step:.3,bn:RF,p:.7,c:{hk:'jspin',hp:'rising'}},
  sweep:{clip:'low_kick',st:18,ac:4,rc:24,dmg:9,r:1.5,lv:'low',hs:30,bs:10,kb:1.4,step:.35,bn:RF,p:.6,kd:1}
};
const B={lp:'jab',hp:'hook',lk:'lowk',hk:'round',flp:'lungel',fhp:'lunge',flk:'front',fhk:'side',dlp:'lowp',dhp:'rising',dlk:'lowk',dhk:'sweep',blp:'body',bhp:'over',blk:'knee',bhk:'spin'};
export const STY={
  ren:{...B,st:'st_box',col:'#ff4a5a'},punk:{...B,fhk:'front',bhk:'round',st:'st_box',col:'#ffd23e',ai:['lp','hp','fhp','lk','lp','bhp']},
  boxer:{...B,lk:'body',hk:'over',st:'st_box',col:'#4ae6ff',ai:['lp','lp','hp','dhp','blp','flp','bhp']},
  karate:{...B,lp:'lungel',hk:'high',st:'st_karate',col:'#ffffff',ai:['flp','fhp','lk','flk','fhk','hk']},
  aero:{...B,hp:'cres',fhp:'jspin',dhp:'knee',st:'st_kick',col:'#ff6ad8',ai:['hk','lk','hp','fhp','bhk','flk']},
  goro:{...B,st:'st_box',col:'#ffb020',ai:['fhp','hp','bhp','lp','flk','dhp']},
  velvet:{...B,lp:'lowk',hp:'cres',fhp:'jspin',hk:'high',st:'st_kick',col:'#ff5ac8',ai:['hp','hk','fhp','lk','bhk','fhk','dhk']},
  iwao:{...B,lk:'front',hk:'side',st:'st_low',col:'#5ac8ff',armor:1,ai:['bhp','hp','fhp','lk','hk','dhp']},
  hakuun:{...B,lp:'lungel',st:'st_karate',col:'#d8f0ff',ai:['flp','fhp','flk','fhk','dhk','bhk','hk']},
  producer:{...B,st:'st_kick',col:'#9affc8',glitch:1,ai:['lp','fhp','hk','bhk','dhp','fhk','hp']},
  kaoru:{...B,hk:'high',st:'st_box',col:'#ffffff',ai:['lp','lp','fhp','dhp','fhk','bhk','hk','flp','dhk']}
};
// What the player's buttons do. A punch button only ever punches, a kick button only ever kicks,
// and pressing the same one again moves one step along its own list.
export const STR={lp:['jab','cross','body','rising'],hp:['hook','over'],lk:['front','roundl','side'],hk:['round','spin']};
export const QUICK={jab:5,cross:6,body:7,rising:9,hook:10,over:12,front:8,roundl:9,side:11,round:11,spin:15};
export const SUPER={ren:['cross','hook','body','knee','rising'],goro:['over','hook','over','lunge','rising'],velvet:['cres','high','round','roundl','jspin'],iwao:['front','body','over','hook','rising'],hakuun:['lunge','lungel','front','side','rising'],producer:['jab','spin','cross','jspin','rising'],kaoru:['cross','body','round','spin','rising'],punk:['cross','hook','over','round','rising'],boxer:['jab','cross','body','hook','rising'],karate:['lunge','lungel','front','high','rising'],aero:['cres','round','roundl','high','jspin']};
