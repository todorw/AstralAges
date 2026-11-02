// The whole cast, sculpted. Humanoids share one skeleton so every animation works on all of them.
import fs from 'node:fs';
import path from 'node:path';
import { Sculpt, writeSkinned } from './sculpt.mjs';
import { Mesh, writeGLB } from './meshkit.mjs';
import { makeNoise } from './noise.mjs';

const OUT = path.resolve(import.meta.dirname, '../../assets/models/chars');
fs.mkdirSync(OUT, { recursive: true });
const NZ = makeNoise(11);

// patterns understood by shaders/character.gdshader
const P = { plain: 0, cloth: 1, chain: 2, leather: 3, scale: 4, glitter: 5, velvet: 6, engraved: 7, glow: 8, opal: 9, wood: 10 };
const hex = (s) => { const n = parseInt(s.slice(1), 16), f = (v) => Math.pow(v / 255, 2.2); return [f(n >> 16 & 255), f(n >> 8 & 255), f(n & 255)]; };
const M = {
  metal: (h, r = .22, p = P.engraved) => ({ c: hex(h), m: 1, r, p }),
  cloth: (h, p = P.cloth) => ({ c: hex(h), m: 0, r: .85, p }),
  velvet: (h) => ({ c: hex(h), m: .1, r: .5, p: P.velvet }),
  skin: (h) => ({ c: hex(h), m: 0, r: .55, p: P.plain }),
  leather: (h) => ({ c: hex(h), m: 0, r: .5, p: P.leather }),
  chain: (h) => ({ c: hex(h), m: 1, r: .35, p: P.chain }),
  glow: (h) => ({ c: hex(h), m: 0, r: .4, p: P.glow }),
  plain: (h, r = .5) => ({ c: hex(h), m: 0, r, p: P.plain }),
  glitter: (h) => ({ c: hex(h), m: .6, r: .35, p: P.glitter }),
  opal: () => ({ c: [.85, .75, .85], m: .3, r: .25, p: P.opal }),
};

// ---- shared skeleton. Rest pose: T-pose, facing +Z. Left is +X. ----
const hb = (n, p, x, y, z) => ({ name: n, parent: p, pos: [x, y, z] });
export const HUMAN = [
  hb('hips', null, 0, .98, 0), hb('spine', 'hips', 0, 1.12, 0), hb('chest', 'spine', 0, 1.3, 0), hb('neck', 'chest', 0, 1.52, 0), hb('head', 'neck', 0, 1.6, .01),
  hb('shL', 'chest', .17, 1.46, 0), hb('armL', 'shL', .25, 1.45, 0), hb('foreL', 'armL', .53, 1.45, 0), hb('handL', 'foreL', .79, 1.45, 0),
  hb('shR', 'chest', -.17, 1.46, 0), hb('armR', 'shR', -.25, 1.45, 0), hb('foreR', 'armR', -.53, 1.45, 0), hb('handR', 'foreR', -.79, 1.45, 0),
  hb('thighL', 'hips', .1, .95, 0), hb('shinL', 'thighL', .1, .52, .01), hb('footL', 'shinL', .1, .09, 0),
  hb('thighR', 'hips', -.1, .95, 0), hb('shinR', 'thighR', -.1, .52, .01), hb('footR', 'shinR', -.1, .09, 0),
  hb('cape1', 'chest', 0, 1.46, -.14), hb('cape2', 'cape1', 0, 1.02, -.2), hb('cape3', 'cape2', 0, .55, -.24),
];

function legs(s, m, boot, o = {}) {
  const w = o.w ?? 1;
  for (const [sd, th, sh, ft] of [[1, 'thighL', 'shinL', 'footL'], [-1, 'thighR', 'shinR', 'footR']]) {
    const x = .1 * sd;
    s.cap(th, [x, .95, 0], [x, .53, .01], .1 * w, .07 * w, m);
    s.cap(sh, [x, .53, .01], [x, .1, 0], .068 * w, .05 * w, m);
    s.cap(ft, [x, .09, 0], [x, .05, .16], .06, .05, boot);
    s.cap(ft, [x, .05, -.03], [x, .05, .05], .06, .055, boot);
  }
}
function arms(s, m, hand, o = {}) {
  const w = o.w ?? 1;
  for (const [sd, ar, fo, ha] of [[1, 'armL', 'foreL', 'handL'], [-1, 'armR', 'foreR', 'handR']]) {
    s.cap(ar, [.22 * sd, 1.45, 0], [.53 * sd, 1.45, 0], .058 * w, .046 * w, m);
    s.cap(fo, [.53 * sd, 1.45, 0], [.79 * sd, 1.45, 0], .046 * w, .036 * w, m);
    s.ell(ha, [.84 * sd, 1.45, 0], [.06, .026, .042], hand);
    s.cap(ha, [.84 * sd, 1.43, .03], [.86 * sd, 1.4, .05], .014, .012, hand);
    for (const z of [-.03, -.01, .01, .03]) s.cap(ha, [.88 * sd, 1.45, z], [.93 * sd, 1.44, z], .012, .01, hand);
  }
}
function torso(s, m, o = {}) {
  const w = o.w ?? 1;
  s.ell('hips', [0, 1, 0], [.17 * w, .13, .115], m);
  s.cap('spine', [0, 1.02, 0], [0, 1.26, 0], .13 * w, .15 * w, m);
  s.ell('chest', [0, 1.34, .012], [.2 * w, .19, .135], m);
  s.cap('neck', [0, 1.5, 0], [0, 1.6, .005], .05, .045, m);
}
function faceHuman(s, skin, o = {}) {
  s.ell('head', [0, 1.69, .012], [.088, .108, .098], skin);
  s.ell('head', [0, 1.61, .03], [.06, .05, .055], skin);
  s.cap('head', [0, 1.69, .1], [0, 1.65, .115], .012, .018, skin);
  for (const sd of [1, -1]) {
    s.sph('head', [.038 * sd, 1.695, .092], .009, o.eye ?? M.plain('#101010', .1), { blend: 0 });
    s.ell('head', [.09 * sd, 1.68, 0], [.012, .03, .02], skin);
  }
}
function hair(s, c, style = 'short') {
  if (style === 'short') { s.ell('head', [0, 1.74, -.012], [.095, .08, .1], c); s.cap('head', [0, 1.72, -.08], [0, 1.65, -.09], .07, .05, c); }
  if (style === 'long') { s.ell('head', [0, 1.74, -.01], [.1, .085, .105], c); s.cap('head', [.07, 1.72, -.06], [.09, 1.38, -.07], .05, .03, c); s.cap('head', [-.07, 1.72, -.06], [-.09, 1.38, -.07], .05, .03, c); s.cap('head', [0, 1.72, -.08], [0, 1.35, -.11], .08, .03, c); }
  if (style === 'curly') for (let i = 0; i < 26; i++) { const a = NZ.rnd() * 6.28, y = 1.76 - NZ.rnd() * .5; s.sph('head', [Math.cos(a) * .12, y, Math.sin(a) * .1 - .05], .05, c, { blend: .02 }); }
}
function cape(s, c, o = {}) {
  const w = o.w ?? .24, n = 18;
  // a stack of soft slices that melt together, so the cloth reads as one sheet
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = 1.46 - t * 1.32, z = -.15 - t * .13, wd = w * (.82 + t * .5);
    s.ell(y > 1.05 ? 'cape1' : y > .6 ? 'cape2' : 'cape3', [0, y, z], [wd, .11, .03], c, { blend: .05 });
  }
}
function robeSkirt(s, c, o = {}) {
  const r = o.r ?? .36, L = o.l ?? .02;
  s.cap('hips', [0, 1.0, 0], [0, .6, 0], .17, .25, c);
  s.cap('thighL', [.07, .62, 0], [.1, L + .05, 0], .22, r * .75, c);
  s.cap('thighR', [-.07, .62, 0], [-.1, L + .05, 0], .22, r * .75, c);
  s.cap('hips', [0, .5, -.03], [0, L + .03, -.07], .26, r, c, { rigid: false });
}
function sleeves(s, c, wide = .13) {
  for (const [sd, ar, fo] of [[1, 'armL', 'foreL'], [-1, 'armR', 'foreR']]) {
    s.cap(ar, [.2 * sd, 1.45, 0], [.53 * sd, 1.45, 0], .075, wide * .8, c);
    s.cap(fo, [.53 * sd, 1.45, 0], [.76 * sd, 1.42, 0], wide * .8, wide, c);
  }
}
function hood(s, c, o = {}) {
  s.ell('head', [0, 1.7, -.01], [.13, .14, .14], c);
  s.cap('neck', [0, 1.6, -.02], [0, 1.47, -.05], .12, .2, c);
  if (o.peak) s.cap('head', [0, 1.8, -.06], [0, 1.96, -.16], .09, .012, c);
  s.subCap([0, 1.68, .1], [0, 1.68, .22], .078, .1, .02);
}
function wizardHat(s, c, br = .34, h = .62, lean = .1) {
  s.ell('head', [0, 1.8, 0], [br, .022, br], c, { rigid: true });
  s.cap('head', [0, 1.8, 0], [lean * .3, 1.8 + h * .5, -lean * .2], .15, .08, c, { rigid: true });
  s.cap('head', [lean * .3, 1.8 + h * .5, -lean * .2], [lean, 1.8 + h, -lean * .6], .08, .008, c, { rigid: true });
}
function beard(s, c, L = .35, w = 1) {
  s.cap('head', [0, 1.62, .08], [0, 1.62 - L, .13], .1 * w, .02, c);
  for (const sd of [1, -1]) s.cap('head', [.05 * sd, 1.61, .1], [.1 * sd * w, 1.62 - L * .7, .08], .05, .012, c);
}
function skullHead(s, b, eye) {
  s.ell('head', [0, 1.71, .0], [.09, .095, .105], b);
  s.ell('head', [0, 1.62, .045], [.06, .045, .055], b);
  for (const sd of [1, -1]) { s.subSph([.04 * sd, 1.695, .105], .03); }
  if (eye) for (const sd of [1, -1]) s.sph('head', [.04 * sd, 1.695, .082], .017, eye, { blend: 0 });
  s.subCap([0, 1.65, .11], [0, 1.635, .12], .013, .006);
  for (let i = -3; i <= 3; i++) s.subBox([i * .014, 1.595, .1], [.002, .022, .03]);
}

// ---- knights. Armour pieces are rigid so plates slide past each other like the real thing ----
function knight(o) {
  const a = o.armor, u = o.under ?? M.chain('#4a4a55'), d = o.dark ?? a, b = 'head';
  const s = new Sculpt(HUMAN, o.voxel ?? .024);
  s.blend = .014;
  torso(s, u, { w: .95 }); legs(s, u, a, {}); arms(s, u, a, {});
  // breastplate, plackart, back
  s.ell('chest', [0, 1.34, .03], [.215, .2, .15], a, { rigid: true, blend: .02 });
  s.ell('chest', [0, 1.34, -.03], [.21, .19, .13], a, { rigid: true });
  s.cap('spine', [0, 1.22, .05], [0, 1.1, .05], .12, .12, a, { rigid: true });
  s.box('hips', [0, 1.02, 0], [.19, .03, .135], d, { rigid: true, round: .02 });
  for (const sd of [1, -1]) {
    // pauldrons
    const R = o.pauldron ?? .13;
    s.ell(sd > 0 ? 'shL' : 'shR', [.25 * sd, 1.49, 0], [R * 1.12, R * .9, R * 1.05], a, { rigid: true });
    s.ell(sd > 0 ? 'shL' : 'shR', [.27 * sd, 1.44, 0], [R * 1.02, R * .55, R], d, { rigid: true });
    if (o.spikes) for (let i = 0; i < 3; i++) s.cap(sd > 0 ? 'shL' : 'shR', [(.22 + i * .05) * sd, 1.56, (i - 1) * .06], [(.27 + i * .09) * sd, 1.74, (i - 1) * .1], .03, .004, a, { rigid: true });
    const ar = sd > 0 ? 'armL' : 'armR', fo = sd > 0 ? 'foreL' : 'foreR', th = sd > 0 ? 'thighL' : 'thighR', sh = sd > 0 ? 'shinL' : 'shinR';
    s.cap(ar, [.32 * sd, 1.45, 0], [.5 * sd, 1.45, 0], .068, .058, a, { rigid: true });
    s.sph(fo, [.53 * sd, 1.45, 0], .066, d, { rigid: true });
    s.cap(fo, [.57 * sd, 1.45, 0], [.76 * sd, 1.45, 0], .056, .05, a, { rigid: true });
    s.cap(fo, [.74 * sd, 1.45, 0], [.8 * sd, 1.45, 0], .062, .068, d, { rigid: true });
    s.cap(th, [.1 * sd, .9, .015], [.1 * sd, .58, .015], .1, .078, a, { rigid: true });
    s.sph(sh, [.1 * sd, .52, .03], .072, d, { rigid: true });
    s.cap(sh, [.1 * sd, .47, .015], [.1 * sd, .14, .01], .074, .058, a, { rigid: true });
    // tassets
    s.box('hips', [.11 * sd, .93, .085], [.075, .085, .022], d, { rigid: true, round: .015 });
  }
  s.box('hips', [0, .9, .1], [.052, .1, .02], d, { rigid: true, round: .015 });
  s.box('hips', [0, .92, -.11], [.17, .09, .02], d, { rigid: true, round: .015 });
  if (o.skirt) {
    s.cap('hips', [0, .98, 0], [0, .62, 0], .17, .24, o.skirt);
    s.cap('thighL', [.08, .72, 0], [.11, o.skirtTo ?? .3, 0], .16, .2, o.skirt);
    s.cap('thighR', [-.08, .72, 0], [-.11, o.skirtTo ?? .3, 0], .16, .2, o.skirt);
  }
  helm(s, o.helm, a, d, o);
  if (o.cape) cape(s, o.cape, { w: o.capeW });
  if (o.extra) o.extra(s);
  return s;
}
function helm(s, kind, a, d, o) {
  const h = 'head', eye = o.eye ?? M.plain('#050505', .2);
  s.cap('neck', [0, 1.5, 0], [0, 1.58, 0], .075, .08, d, { rigid: true });
  switch (kind) {
    case 'visor':
    default:
      s.ell(h, [0, 1.7, .005], [.11, .13, .125], a, { rigid: true });
      s.cap(h, [0, 1.66, .1], [0, 1.62, .13], .06, .04, a, { rigid: true });
      s.subBox([0, 1.705, .13], [.09, .01, .05]);
      for (let i = -3; i <= 3; i++) s.subBox([i * .014, 1.63, .15], [.004, .018, .03]);
      if (o.plume) s.cap(h, [0, 1.8, -.04], [0, 2, -.18], .05, .015, o.plume, { rigid: true });
      break;
    case 'great':
      s.cap(h, [0, 1.58, 0], [0, 1.78, 0], .115, .105, a, { rigid: true });
      s.subBox([0, 1.71, .1], [.09, .012, .05]);
      s.box(h, [0, 1.68, .116], [.01, .1, .008], d, { rigid: true });
      break;
    case 'spiked':
      s.ell(h, [0, 1.7, .005], [.11, .13, .125], a, { rigid: true });
      s.subBox([0, 1.7, .13], [.08, .014, .05]);
      for (const x of [-.09, -.05, 0, .05, .09]) s.cap(h, [x, 1.78, -.03], [x * 1.3, 1.78 + (.34 - Math.abs(x) * 2), -.09], .03, .004, a, { rigid: true });
      break;
    case 'bat':
      s.ell(h, [0, 1.7, .005], [.105, .125, .12], a, { rigid: true });
      for (const sd of [1, -1]) { s.cap(h, [.07 * sd, 1.8, 0], [.11 * sd, 2.06, -.02], .028, .003, a, { rigid: true }); s.sph(h, [.038 * sd, 1.705, .112], .016, M.glow('#ffb020'), { rigid: true, blend: 0 }); }
      break;
    case 'crest':
      s.ell(h, [0, 1.72, 0], [.11, .13, .125], a, { rigid: true });
      s.box(h, [0, 1.84, -.03], [.012, .08, .13], d, { rigid: true });
      s.subBox([0, 1.68, .12], [.1, .012, .05]);
      break;
    case 'cross':
      s.cap(h, [0, 1.58, 0], [0, 1.82, 0], .118, .11, a, { rigid: true });
      s.box(h, [0, 1.71, .115], [.012, .1, .01], M.glow('#ffe080'), { rigid: true, blend: 0 });
      s.box(h, [0, 1.74, .115], [.07, .011, .01], M.glow('#ffe080'), { rigid: true, blend: 0 });
      break;
    case 'slit':  // IMG_9530 chrome face behind mail
      s.ell(h, [0, 1.72, 0], [.13, .16, .135], M.chain('#9a9a9a'), { rigid: true });
      s.ell(h, [0, 1.69, .08], [.08, .11, .06], M.metal('#201a18', .08, P.plain), { rigid: true });
      s.box(h, [0, 1.71, .135], [.05, .05, .006], M.plain('#050505', .1), { rigid: true, blend: 0 });
      break;
    case 'thorn':
      s.ell(h, [0, 1.7, .005], [.11, .125, .13], a, { rigid: true });
      s.cap(h, [0, 1.74, .13], [0, 1.58, .16], .02, .05, a, { rigid: true });
      for (let i = 0; i < 16; i++) { const t = i / 16 * 6.28; s.cap(h, [Math.cos(t) * .12, 1.78, Math.sin(t) * .12], [Math.cos(t + 1) * .15, 1.66 + (i % 3) * .06, Math.sin(t + 1) * .15], .012, .006, M.plain('#2a2a18', .7), { rigid: true }); }
      break;
    case 'hooded':
      s.ell(h, [0, 1.7, 0], [.13, .15, .14], o.hoodCloth, { rigid: true });
      s.cap('neck', [0, 1.58, -.03], [0, 1.44, -.06], .13, .22, o.hoodCloth, { rigid: true });
      s.ell(h, [0, 1.68, .08], [.075, .09, .05], a, { rigid: true });
      break;
    case 'winged':
      s.ell(h, [0, 1.71, 0], [.11, .12, .125], a, { rigid: true });
      for (const sd of [1, -1]) for (let i = 0; i < 4; i++) s.cap(h, [.1 * sd, 1.74, -.02], [(.17 + i * .03) * sd, 1.86 + i * .05, -.08 - i * .05], .016, .004, a, { rigid: true });
      s.box(h, [0, 1.7, .12], [.08, .02, .01], d, { rigid: true });
      break;
    case 'none':
      break;
  }
}

function robed(o) {
  const s = new Sculpt(HUMAN, o.voxel ?? .03);
  s.blend = .03;
  const c = o.robe, skin = o.skin ?? M.skin('#c0a080');
  torso(s, o.trim ?? c, { w: o.w ?? 1 }); legs(s, c, o.boot ?? M.leather('#201810'), {});
  robeSkirt(s, c, o);
  s.ell('chest', [0, 1.34, 0], [.23, .21, .15], c);
  arms(s, skin, skin, { w: .8 }); sleeves(s, c, o.sleeve ?? .13);
  if (o.head) o.head(s, skin); else faceHuman(s, skin, {});
  if (o.hood) hood(s, o.hood === true ? c : o.hood, { peak: o.peak });
  if (o.hat) wizardHat(s, o.hat, o.hatBrim, o.hatH);
  if (o.beard) beard(s, o.beard, o.beardL, o.beardW);
  if (o.cape) cape(s, o.cape);
  if (o.extra) o.extra(s);
  return s;
}

function gobHead(s, skin, o = {}) {
  const k = o.k ?? 1;
  s.ell('head', [0, 1.72, .02], [.14 * k, .12 * k, .13 * k], skin);
  s.cap('head', [0, 1.72, .12], [0, 1.63, .28 * k], .05, .016, skin);
  s.cap('head', [0, 1.62, .1], [0, 1.6, .13], .06, .05, skin);
  for (const sd of [1, -1]) {
    s.cap('head', [.11 * sd, 1.74, 0], [.34 * sd * k, 1.82, -.07], .055, .006, skin);
    s.sph('head', [.06 * sd, 1.74, .115], .03, o.eye ?? M.glow('#ff2010'), { blend: 0 });
    s.cap('head', [.09 * sd, 1.8, .1], [.02 * sd, 1.77, .14], .018, .012, M.plain('#203010', .6));
  }
  s.subCap([-.07, 1.6, .15], [.07, 1.6, .15], .012, .012);
  for (let i = -3; i <= 3; i++) s.cap('head', [i * .02, 1.6, .13], [i * .02, 1.57, .15], .007, .002, M.plain('#e8e0c0', .3), { blend: 0 });
}
function goblin(o) {
  const skin = o.skin ?? M.skin('#3d7a20'), s = new Sculpt(HUMAN, .024), c = o.cloth ?? M.cloth('#2a3a90');
  s.blend = .025;
  torso(s, c, { w: 1.08 }); legs(s, o.pants ?? M.cloth('#403020'), skin, {}); arms(s, skin, skin, { w: .85 });
  s.ell('hips', [0, 1.02, .05], [.2, .17, .17], c);
  gobHead(s, skin, o);
  if (o.extra) o.extra(s);
  return s;
}
function skeletonBody(o) {
  const b = o.bone ?? M.plain('#d8d0b8', .6), s = new Sculpt(HUMAN, .018);
  s.blend = .014;
  legs(s, b, b, { w: .42 }); arms(s, b, b, { w: .42 });
  s.ell('hips', [0, .98, 0], [.13, .07, .08], b);
  s.cap('spine', [0, 1.02, -.04], [0, 1.26, -.04], .028, .028, b);
  for (let i = 0; i < 6; i++) { const y = 1.2 + i * .05; s.ell('chest', [0, y, 0], [.155 - Math.abs(i - 2.5) * .012, .014, .1], b); }
  s.subCap([0, 1.2, 0], [0, 1.46, 0], .11, .11, .004);
  s.cap('chest', [-.17, 1.47, 0], [.17, 1.47, 0], .018, .018, b);
  s.cap('neck', [0, 1.5, -.02], [0, 1.6, 0], .022, .022, b);
  skullHead(s, b, o.eye);
  if (o.extra) o.extra(s);
  return s;
}
function human(o) {
  const skin = o.skin ?? M.skin('#c89878'), s = new Sculpt(HUMAN, .03), top = o.top, bot = o.bottom ?? top;
  s.blend = .03;
  torso(s, top, {}); legs(s, bot, o.boot ?? M.leather('#3a2818'), {}); arms(s, top, skin, {});
  faceHuman(s, skin, {});
  if (o.hair) hair(s, o.hair, o.hairStyle ?? 'short');
  if (o.skirt) robeSkirt(s, o.skirt, { r: o.skirtR ?? .3 });
  if (o.extra) o.extra(s);
  return s;
}
function lady(o) {
  const skin = o.skin ?? M.skin('#e0b090'), s = new Sculpt(HUMAN, .03), d = o.dress;
  s.blend = .03;
  s.ell('hips', [0, 1, 0], [.15, .12, .11], d);
  s.cap('spine', [0, 1.02, 0], [0, 1.26, 0], .1, .115, d);
  s.ell('chest', [0, 1.34, .02], [.16, .16, .115], d);
  s.cap('neck', [0, 1.5, 0], [0, 1.6, .005], .04, .04, skin);
  arms(s, o.sleeve ?? skin, skin, { w: .75 });
  robeSkirt(s, d, { r: o.flare ?? .42 });
  legs(s, d, d, { w: .8 });
  faceHuman(s, skin, {});
  hair(s, o.hair, o.hairStyle ?? 'long');
  if (o.crown) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; s.cap('head', [Math.cos(a) * .1, 1.78, Math.sin(a) * .1], [Math.cos(a) * .11, 1.86, Math.sin(a) * .11], .016, .004, o.crown, { rigid: true }); }
  if (o.extra) o.extra(s);
  return s;
}

// palette
const STEEL = M.metal('#a8b0c0', .2), BLACK = M.metal('#14141c', .28), GOLD = M.metal('#c89830', .24), DGOLD = M.metal('#7a5a18', .34), CHROME = M.metal('#d8dce8', .07, P.plain);
const NAVY = M.metal('#1a2a78', .22), ROSE = M.metal('#e8a8b8', .1), WHITE_GOLD = M.metal('#d8c8a8', .22);
const CHAIN = M.chain('#6a6a74');

export const CAST = {
  // the hero. Dark steel, moon-blue cape.
  knight_hero: () => knight({ voxel: .019, armor: M.metal('#3a4258', .26), dark: M.metal('#141824', .3), cape: M.velvet('#1c2c8c'), helm: 'visor', plume: M.cloth('#2040c0'), capeW: .25 }),
  knight_reader: () => knight({ armor: NAVY, dark: BLACK, helm: 'crest', skirt: M.velvet('#1a1aa8'), skirtTo: .1 }),
  knight_black: () => knight({ armor: BLACK, dark: M.metal('#2a2a34', .3), helm: 'visor', under: CHAIN, skirt: M.cloth('#141418'), skirtTo: .42 }),
  knight_silver: () => knight({ armor: STEEL, dark: M.metal('#707888', .3), helm: 'visor', skirt: M.cloth('#7a1018'), skirtTo: .5 }),
  knight_spiked: () => knight({ armor: M.metal('#2038b0', .18), dark: M.metal('#101840', .24), helm: 'spiked', spikes: true, pauldron: .16, skirt: M.chain('#3a4aa0'), skirtTo: .36 }),
  knight_bat: () => knight({ armor: M.metal('#0a0a0e', .1, P.plain), dark: M.metal('#101014', .12), helm: 'bat', cape: M.velvet('#0a0a10'), capeW: .3 }),
  knight_dark: () => knight({ armor: M.metal('#3a4438', .32), dark: M.metal('#1a1e1a', .36), helm: 'great', cape: M.leather('#141210'), capeW: .3 }),
  knight_fallen: () => knight({ armor: M.metal('#3a3048', .3), dark: M.metal('#20202a', .3), helm: 'none', under: M.cloth('#4a0e28'), skirt: M.cloth('#5a0e28'), skirtTo: .3, extra: (s) => { faceHuman(s, M.skin('#d0b0a0')); hair(s, M.cloth('#d8e0f0'), 'short'); } }),
  knight_white: () => knight({ armor: WHITE_GOLD, dark: GOLD, helm: 'hooded', hoodCloth: M.cloth('#e8e4dc'), skirt: M.cloth('#e0dcd0'), skirtTo: .05, cape: M.cloth('#e8e4dc') }),
  knight_gold: () => knight({ armor: GOLD, dark: DGOLD, helm: 'visor', under: M.chain('#a08848'), cape: M.cloth('#6a7a60') }),
  knight_pink: () => knight({ armor: ROSE, dark: M.metal('#f0d8e0', .1), helm: 'visor', plume: M.cloth('#ffd0e0'), cape: M.cloth('#f0b8c8'), capeW: .3 }),
  knight_bluecape: () => knight({ armor: M.metal('#585c60', .24), dark: M.metal('#2c2e30', .3), helm: 'visor', cape: M.cloth('#1848c0'), capeW: .34, extra: (s) => hair(s, M.cloth('#d8c070'), 'long') }),
  knight_thorn: () => knight({ armor: M.metal('#141410', .4), dark: M.metal('#20201a', .5), helm: 'thorn', skirt: M.cloth('#0c0c0c'), skirtTo: .1, voxel: .022 }),
  knight_titan: () => knight({ armor: M.metal('#2a2420', .1), dark: GOLD, helm: 'slit', skirt: M.glitter('#c8c0b0'), skirtTo: .05, pauldron: .17, extra: (s) => s.ell('chest', [0, 1.34, 0], [.27, .24, .19], M.glitter('#c8c0b0')) }),
  knight_sentinel: () => knight({ armor: M.metal('#c8c8d0', .12), dark: M.metal('#e8e0c8', .16), helm: 'winged', cape: M.cloth('#e8e0d0'), capeW: .32 }),
  knight_angel: () => knight({ armor: M.metal('#a89870', .24), dark: GOLD, helm: 'great', skirt: M.glitter('#2860b0'), skirtTo: .02, extra: (s) => { sleeves(s, M.glitter('#2860b0'), .15); s.ell('chest', [0, 1.34, 0], [.24, .21, .16], M.glitter('#2860b0')); wings(s, M.cloth('#c8b890')); } }),
  knight_cross: () => knight({ armor: M.metal('#201408', .36), dark: M.metal('#3a2410', .3), helm: 'cross', spikes: true, pauldron: .17, skirt: M.velvet('#20104a'), skirtTo: .08, voxel: .022, extra: (s) => { s.box('chest', [0, 1.34, .18], [.012, .12, .01], M.glow('#ffe080'), { rigid: true, blend: 0 }); s.box('chest', [0, 1.38, .18], [.08, .012, .01], M.glow('#ffe080'), { rigid: true, blend: 0 }); } }),
  knight_red_cape: () => knight({ armor: M.metal('#544a40', .3), dark: M.metal('#2a241e', .3), helm: 'visor', cape: M.velvet('#7a1018'), capeW: .3 }),
  knight_kneel_brown: () => knight({ armor: M.metal('#6a5238', .3), dark: M.metal('#3a2c1c', .34), helm: 'none', cape: M.leather('#3a2a18'), extra: (s) => { faceHuman(s, M.skin('#c09070')); hair(s, M.cloth('#4a3020'), 'short'); } }),

  wizard_blue: () => robed({ robe: M.velvet('#182c88'), hat: M.velvet('#141e68'), hatBrim: .34, hatH: .7, beard: M.cloth('#7090ff'), beardL: .42, sleeve: .17 }),
  gnome_elder: () => robed({ robe: M.cloth('#1030c8'), hat: M.cloth('#1030c8'), hatBrim: .16, hatH: .75, beard: M.cloth('#e8e8e8'), beardL: .3, beardW: 1.3, sleeve: .1 }),
  wizard_sleeper: () => robed({ robe: M.velvet('#401060'), hood: M.velvet('#401060'), beard: M.cloth('#f0ece0'), beardL: .55, beardW: 1.3 }),
  hood_black: () => robed({ robe: M.cloth('#0a0a10'), hood: true, r: .42, head: (s) => s.ell('head', [0, 1.68, .02], [.06, .08, .07], M.plain('#020204', .9)) }),
  hood_friend: () => robed({ robe: M.leather('#20181a'), hood: true, r: .34, cape: M.leather('#14121a') }),
  hood_elf: () => robed({ robe: M.cloth('#801818'), hood: M.cloth('#3a0c10'), r: .3, extra: (s) => { for (const sd of [1, -1]) s.cap('head', [.12 * sd, 1.74, 0], [.42 * sd, 1.86, -.03], .05, .004, M.cloth('#c02858')); } }),
  hood_horned: () => robed({ robe: M.cloth('#08080e'), r: .4, hood: true, head: (s) => s.ell('head', [0, 1.68, .02], [.07, .08, .07], M.plain('#060608')), extra: (s) => { for (const sd of [1, -1]) { for (let i = 0; i < 5; i++) s.cap('head', [.1 * sd, 1.78, -.02], [(.24 + i * .04) * sd, 1.86 + i * .05, -.1 + i * .02], .018, .004, M.glow('#30a0ff')); } } }),
  hood_teal: () => robed({ robe: M.cloth('#123838'), hood: true, r: .34, head: (s) => s.ell('head', [0, 1.68, .02], [.06, .08, .07], M.plain('#020304', .9)) }),
  reaper_red: () => robed({ robe: M.velvet('#6a1414'), hood: true, r: .4, sleeve: .15, head: (s, sk) => skullHead(s, M.plain('#d8d0c0', .5), M.plain('#000000')) }),
  reaper_black: () => robed({ robe: M.cloth('#08080e'), hood: true, r: .44, head: (s) => skullHead(s, M.plain('#c8c0ae', .5), M.glow('#7060ff')) }),
  reaper_blue: () => robed({ robe: M.velvet('#182058'), hood: true, r: .44, head: (s) => skullHead(s, M.plain('#d0c8b8', .5), M.glow('#30ffb0')) }),
  cagehead: () => robed({ robe: M.velvet('#6a2438'), r: .36, sleeve: .15, skin: M.skin('#807080'), head: (s) => { const b = M.metal('#6a4a18', .34); s.ring('head', [0, 1.58, 0], .2, .018, b, { rigid: true }); s.ring('head', [0, 1.72, 0], .21, .012, b, { rigid: true }); s.ring('head', [0, 1.88, 0], .17, .012, b, { rigid: true }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; s.cap('head', [Math.cos(a) * .2, 1.58, Math.sin(a) * .2], [Math.cos(a) * .05, 2.02, Math.sin(a) * .05], .007, .007, b, { rigid: true }); } s.ell('head', [0, 1.72, 0], [.08, .1, .09], M.glow('#2040ff'), { rigid: true }); } }),
  ghost_white: () => { const c = M.plain('#f0f0ff', .7); return robed({ robe: c, hood: c, r: .46, sleeve: .15, skin: c, head: (s) => skullHead(s, M.plain('#ffffff', .4), M.plain('#100000')) }); },
  toad_priest: () => robed({ robe: M.velvet('#5a1860'), trim: M.cloth('#8088a0'), r: .36, sleeve: .13, skin: M.skin('#7a8898'), head: (s, sk) => {
    s.ell('head', [0, 1.7, .03], [.17, .12, .16], sk); s.ell('neck', [0, 1.56, .03], [.15, .1, .13], sk);
    for (const sd of [1, -1]) { s.sph('head', [.11 * sd, 1.8, .06], .058, sk); s.sph('head', [.12 * sd, 1.81, .1], .03, M.plain('#c07818', .2), { blend: 0 }); }
    s.subCap([-.15, 1.65, .15], [.15, 1.65, .15], .01, .01);
  }, extra: (s) => { for (let i = 0; i < 9; i++) { const a = -1.2 + i * .3; skullBead(s, Math.sin(a) * .22, 1.42 - Math.cos(a) * .2, .18); } } }),
  pilgrim: () => robed({ robe: M.velvet('#a86c48'), hood: true, r: .4, head: (s) => s.ell('head', [0, 1.68, .02], [.06, .08, .07], M.plain('#2a1a10')) }),
  elf_sage: () => robed({ robe: M.opal(), r: .4, sleeve: .16, beard: M.cloth('#e8e4e0'), beardL: .5, beardW: 1.2, extra: (s) => { hair(s, M.cloth('#d8d8d8'), 'long'); for (const sd of [1, -1]) s.cap('head', [.09 * sd, 1.71, 0], [.17 * sd, 1.78, -.03], .014, .004, M.skin('#c8a090')); } }),
  skull_wizard: () => { const s = skeletonBody({ eye: M.glow('#c040ff'), extra: (q) => { robeSkirt(q, M.velvet('#180c58'), { r: .38 }); sleeves(q, M.velvet('#180c58'), .15); q.ell('chest', [0, 1.34, 0], [.22, .2, .15], M.velvet('#180c58')); wizardHat(q, M.velvet('#100840'), .34, .7, .14); hood(q, M.velvet('#180c58')); const g = M.metal('#c89828', .2); for (let i = 0; i < 14; i++) { const a = -1.3 + i * .19, y = 1.4 - Math.cos(a) * .17; q.ring('chest', [Math.sin(a) * .19, y, .15], .022, .009, g, { axis: i % 2 ? 'z' : 'x', rigid: true }); } } }); return s; },
  skeleton: () => skeletonBody({ eye: M.glow('#40ff80') }),
  goblin: () => goblin({ cloth: M.cloth('#2030a0'), extra: (s) => { s.ring('chest', [0, 1.44, .02], .15, .012, GOLD, { rigid: true }); s.ring('hips', [0, 1, .02], .19, .018, M.leather('#3a2410'), { rigid: true }); } }),
  goblin_cook: () => goblin({ skin: M.skin('#487a30'), cloth: M.cloth('#a08868'), extra: (s) => s.ell('spine', [0, 1, .12], [.18, .28, .08], M.cloth('#e0d0b8')) }),
  goblin_dj: () => goblin({ skin: M.skin('#2050c0'), eye: M.glow('#ffb020'), cloth: M.velvet('#100c48'), extra: (s) => { wizardHat(s, M.velvet('#0c0838'), .3, .3); s.ring('head', [0, 1.7, 0], .15, .03, M.metal('#101014', .3), { axis: 'z', rigid: true }); } }),
  gnome_king: () => robed({ robe: M.cloth('#c01818'), r: .3, sleeve: .12, beard: M.cloth('#f0f0f0'), beardL: .5, beardW: 1.4, extra: (s) => { const g = M.metal('#c08820', .3); s.ring('head', [0, 1.78, 0], .12, .03, g, { rigid: true }); for (let i = 0; i < 3; i++) { const x = (i - 1) * .09; s.cap('head', [x, 1.78, 0], [x * 2.4, 2.4 - Math.abs(x) * 2, 0], .05, .006, g, { rigid: true }); s.sph('head', [x * 2.4, 2.4 - Math.abs(x) * 2, 0], .03, M.glow('#fffff0'), { rigid: true, blend: 0 }); } for (const [t, h] of [['footL', .1], ['footR', -.1]]) s.cap(t, [h, .06, .1], [h * 1.4, .2, .34], .07, .02, M.glitter('#20c040')); } }),
  gnome_eyes: () => robed({ robe: M.cloth('#303038'), r: .3, sleeve: .1, skin: M.skin('#8a7060'), hat: M.velvet('#182050'), hatBrim: .14, hatH: .85, beard: M.cloth('#a8a0a8'), beardL: .36, beardW: 1.3, extra: (s) => { for (const sd of [1, -1]) s.cap('head', [.09 * sd, 1.72, 0], [.2 * sd, 1.74, -.02], .03, .005, M.skin('#8a7060')); } }),
  demon_chef: () => { const s = new Sculpt(HUMAN, .03), hide = M.skin('#101028'); s.blend = .04; torso(s, M.cloth('#303060'), { w: 1.3 }); legs(s, M.cloth('#181838'), M.plain('#080810'), { w: 1.3 }); arms(s, hide, hide, { w: 1.5 }); s.ell('spine', [0, 1, .12], [.3, .34, .14], M.plain('#c8c8e0')); s.ell('head', [0, 1.72, .02], [.14, .15, .13], hide); s.ell('head', [0, 1.92, 0], [.2, .09, .2], M.plain('#f0f0f8', .7), { rigid: true }); s.cap('head', [0, 1.92, 0], [0, 2.1, 0], .15, .2, M.plain('#f0f0f8', .7), { rigid: true }); for (const a of [-.16, -.08, 0, .08, .16]) s.sph('head', [a, 2.16, Math.abs(a) * -.3], .11, M.plain('#f0f0f8', .7), { rigid: true }); for (const sd of [1, -1]) s.ell('head', [.06 * sd, 1.75, .13], [.04, .018, .012], M.glow('#ff2010'), { blend: 0 }); s.box('head', [0, 1.65, .13], [.08, .022, .012], M.glow('#ff4020'), { blend: 0 }); return s; },
  sun_suit: () => { const s = new Sculpt(HUMAN, .02), suit = M.velvet('#1830c8'); s.blend = .03; torso(s, suit, { w: 1.05 }); legs(s, suit, M.plain('#0a0a14', .2), { w: 1.05 }); arms(s, suit, M.skin('#d0a080'), {}); s.box('chest', [0, 1.34, .135], [.022, .13, .01], M.plain('#e0a020'), { blend: 0 }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, L = .34 + (i % 2) * .1; s.cap('head', [Math.cos(a) * .1, 1.72 + Math.sin(a) * .1, 0], [Math.cos(a + .25) * L, 1.72 + Math.sin(a + .25) * L, 0], .05, .004, M.glow('#ff5010')); } s.sph('head', [0, 1.72, 0], .1, M.glow('#fff0a0')); return s; },
  lady_black: () => lady({ dress: M.metal('#101014', .14, P.plain), hair: M.cloth('#181014'), flare: .36 }),
  lady_white: () => lady({ dress: M.cloth('#d0d8f0'), hair: M.cloth('#100c10'), flare: .44, sleeve: M.cloth('#d0d8f0') }),
  elf_lady: () => lady({ dress: M.cloth('#e8c0c8'), hair: M.cloth('#d8b860'), hairStyle: 'curly', crown: M.metal('#c0a040', .3), sleeve: M.cloth('#d8b8c0'), extra: (s) => { for (const sd of [1, -1]) s.cap('head', [.09 * sd, 1.71, 0], [.17 * sd, 1.78, -.03], .014, .004, M.skin('#e0b090')); } }),
  valkyrie: () => lady({ dress: M.metal('#887868', .3), hair: M.cloth('#e0c078'), hairStyle: 'curly', flare: .34, sleeve: M.metal('#887868', .3), extra: (s) => { for (const sd of [1, -1]) for (let i = 0; i < 5; i++) s.cap('head', [.09 * sd, 1.78, 0], [(.16 + i * .03) * sd, 1.9 + i * .04, -.1 - i * .03], .018, .004, M.metal('#b0b4b8', .26), { rigid: true }); wings(s, M.cloth('#b8c0c8')); } }),
  golem: () => { const s = new Sculpt(HUMAN, .04), r = M.plain('#8a8690', .8); s.blend = .05; const lump = (x, y, z) => .02 * Math.sin(x * 14) * Math.sin(y * 11) * Math.sin(z * 13); torso(s, r, { w: 1.5 }); legs(s, r, r, { w: 1.6 }); arms(s, r, r, { w: 1.9 }); s.ell('chest', [0, 1.36, 0], [.34, .3, .24], r, { disp: lump }); for (const sd of [1, -1]) { s.ell(sd > 0 ? 'shL' : 'shR', [.3 * sd, 1.5, 0], [.2, .17, .19], r, { disp: lump }); s.ell(sd > 0 ? 'handL' : 'handR', [.86 * sd, 1.44, 0], [.14, .13, .13], r, { disp: lump }); } s.ell('head', [0, 1.7, .03], [.14, .12, .13], r); s.box('head', [0, 1.72, .15], [.1, .018, .012], M.glow('#70c0ff'), { blend: 0 }); s.box('chest', [0, 1.38, .25], [.05, .07, .012], M.glow('#70c0ff'), { blend: 0 }); return s; },
  human_tunic: () => human({ top: M.cloth('#5a3a20'), bottom: M.cloth('#3a3028'), hair: M.cloth('#3a2818') }),
  human_robe: () => human({ top: M.cloth('#384860'), skirt: M.cloth('#384860'), hair: M.cloth('#a0a0a0') }),
  human_greek: () => human({ top: M.cloth('#e8e0d0'), skirt: M.cloth('#e8e0d0'), hair: M.cloth('#403020'), skin: M.skin('#c08860') }),
  human_roman: () => human({ top: M.cloth('#a81818'), skirt: M.cloth('#e0d8c8'), skirtR: .26, hair: M.cloth('#201810'), skin: M.skin('#c08860') }),
  human_florentine: () => human({ top: M.cloth('#2a5a30'), bottom: M.cloth('#7a2020'), hair: M.cloth('#4a2810') }),
  human_viking: () => human({ top: M.leather('#6a4a28'), bottom: M.cloth('#403830'), hair: M.cloth('#c89848'), hairStyle: 'long', extra: (s) => beard(s, M.cloth('#c89848'), .24) }),
  human_sailor: () => human({ top: M.cloth('#a02020'), bottom: M.cloth('#d8c8a0'), hair: M.cloth('#403020') }),
  human_indian: () => human({ top: M.cloth('#e8e0d0'), skirt: M.cloth('#d05018'), skin: M.skin('#9a6840'), hair: M.cloth('#0a0806'), extra: (s) => s.ell('head', [0, 1.77, 0], [.11, .07, .11], M.cloth('#d02020')) }),
  human_victorian: () => human({ top: M.cloth('#181820'), bottom: M.cloth('#28282c'), hair: M.cloth('#302418'), extra: (s) => { s.cap('head', [0, 1.78, 0], [0, 1.94, 0], .1, .1, M.plain('#0a0a0c'), { rigid: true }); s.ell('head', [0, 1.78, 0], [.16, .012, .16], M.plain('#0a0a0c'), { rigid: true }); } }),
  human_worker: () => human({ top: M.cloth('#4a4a50'), bottom: M.cloth('#2a2a30'), hair: M.cloth('#201810'), extra: (s) => s.ell('head', [0, 1.77, .02], [.11, .05, .13], M.cloth('#303030')) }),
  human_flapper: () => human({ top: M.cloth('#801828'), skirt: M.cloth('#801828'), skirtR: .22, hair: M.cloth('#100808'), extra: (s) => s.ell('head', [0, 1.78, 0], [.105, .06, .11], M.plain('#c8a040', .3)) }),
};
function wings(s, c) {
  for (const sd of [1, -1]) for (let i = 0; i < 5; i++) s.cap('chest', [.1 * sd, 1.42, -.14], [(.35 + i * .13) * sd, 1.7 - i * .3, -.3 - i * .02], .05, .012, c);
}
function skullBead(s, x, y, z) { s.sph('chest', [x, y, z], .034, M.plain('#d8d0c0', .5), { rigid: true, blend: 0 }); }

// ---- quadrupeds ----
const QUAD = [
  hb('root', null, 0, 1.3, 0), hb('spine', 'root', 0, 1.34, .4), hb('neck', 'spine', 0, 1.5, .75), hb('head', 'neck', 0, 1.82, 1.05), hb('tail', 'root', 0, 1.34, -.75),
  hb('flL', 'spine', .2, 1.08, .55), hb('fkL', 'flL', .2, .6, .55), hb('fhL', 'fkL', .2, .15, .55),
  hb('flR', 'spine', -.2, 1.08, .55), hb('fkR', 'flR', -.2, .6, .55), hb('fhR', 'fkR', -.2, .15, .55),
  hb('blL', 'root', .22, 1.1, -.55), hb('bkL', 'blL', .22, .6, -.6), hb('bhL', 'bkL', .22, .15, -.6),
  hb('blR', 'root', -.22, 1.1, -.55), hb('bkR', 'blR', -.22, .6, -.6), hb('bhR', 'bkR', -.22, .15, -.6),
];
function quadBody(o) {
  const s = new Sculpt(QUAD, .04), c = o.hide, w = o.w ?? 1;
  s.blend = .06;
  s.ell('root', [0, 1.28, -.3], [.3 * w, .32, .55], c);
  s.ell('spine', [0, 1.3, .35], [.28 * w, .32, .5], c);
  s.cap('neck', [0, 1.45, .68], [0, 1.82, 1], .18 * w, .11, c);
  s.cap('head', [0, 1.85, 1], [0, 1.7, 1.4], .11, .065, c);
  for (const sd of [1, -1]) {
    s.cap('head', [.06 * sd, 1.94, .98], [.09 * sd, 2.08, .92], .03, .008, c);
    s.sph('head', [.08 * sd, 1.86, 1.12], .018, M.plain('#080808', .1), { blend: 0 });
  }
  for (const [n, u, k, h, x, z] of [['fl', 'flL', 'fkL', 'fhL', .2, .55], ['fr', 'flR', 'fkR', 'fhR', -.2, .55], ['bl', 'blL', 'bkL', 'bhL', .22, -.55], ['br', 'blR', 'bkR', 'bhR', -.22, -.6]]) {
    s.cap(u, [x, 1.12, z], [x, .6, z], .1 * w, .05, c);
    s.cap(k, [x, .6, z], [x, .15, z], .045, .036, c);
    s.cap(h, [x, .15, z], [x, .04, z + .03], .045, .05, o.hoof ?? M.plain('#141010', .4));
  }
  if (o.extra) o.extra(s);
  return s;
}
export const BEASTS = {
  horse: () => quadBody({ hide: M.leather('#3a2414'), extra: (s) => { const m = M.cloth('#0c0a0a'); for (let i = 0; i < 7; i++) s.cap('neck', [0, 1.82 - i * .07, .96 - i * .06], [0, 1.9 - i * .07, .84 - i * .06], .05, .02, m); s.cap('tail', [0, 1.36, -.82], [0, .8, -1.06], .06, .02, m); } }),
  horse_black: () => quadBody({ hide: M.leather('#0c0a0c'), extra: (s) => s.cap('tail', [0, 1.36, -.82], [0, .8, -1.06], .06, .02, M.cloth('#050505')) }),
  horse_chrome: () => quadBody({ hide: M.metal('#d0d4e0', .07, P.plain), hoof: M.metal('#d0d4e0', .07, P.plain) }),
  deer: () => quadBody({ hide: M.leather('#a07038'), w: .75, extra: (s) => { const a = M.plain('#6a4a28', .5); for (const sd of [1, -1]) { s.cap('head', [.05 * sd, 1.96, .96], [.22 * sd, 2.4, .85], .022, .012, a); s.cap('head', [.13 * sd, 2.2, .9], [.32 * sd, 2.36, 1.05], .014, .006, a); s.cap('head', [.17 * sd, 2.3, .87], [.06 * sd, 2.56, .78], .014, .006, a); } } }),
  beast: () => quadBody({ hide: M.leather('#2a2020'), w: 1.3, extra: (s) => { for (let i = 0; i < 9; i++) s.cap('spine', [0, 1.6, .7 - i * .17], [0, 1.82, .66 - i * .17], .05, .008, M.plain('#1a1414', .7)); for (const sd of [1, -1]) s.cap('head', [.05 * sd, 1.66, 1.34], [.09 * sd, 1.56, 1.44], .02, .004, M.plain('#e8e0c0', .3)); s.sph('head', [.08 * sd0(), 1.86, 1.12], .02, M.glow('#ff3010'), { blend: 0 }); } }),
};
function sd0() { return 1; }

// ---- monsters on their own skeletons ----
const PUMPKIN = [hb('root', null, 0, 2.6, 0), hb('armL', 'root', 1.2, 2.2, 0), hb('foreL', 'armL', 2, 1.5, .2), hb('armR', 'root', -1.2, 2.2, 0), hb('foreR', 'armR', -2, 1.5, .2), hb('legL', 'root', .6, 1.3, 0), hb('kneeL', 'legL', .9, .7, .2), hb('legR', 'root', -.6, 1.3, 0), hb('kneeR', 'legR', -.9, .7, .2)];
const WYRM = [hb('root', null, 0, 0, 0), hb('b1', 'root', 0, 0, 1.5), hb('b2', 'b1', 0, .2, 3), hb('neck', 'b2', 0, .5, 4.5), hb('head', 'neck', 0, .7, 6), hb('jaw', 'head', 0, .4, 6.3), hb('t1', 'root', 0, 0, -1.5), hb('t2', 't1', 0, 0, -3), hb('t3', 't2', 0, 0, -4.5), hb('t4', 't3', 0, 0, -6),
  hb('wingL', 'b1', .8, .4, 1.5), hb('wingL2', 'wingL', 4, 1, 1.2), hb('wingL3', 'wingL2', 7.5, .6, .4), hb('wingR', 'b1', -.8, .4, 1.5), hb('wingR2', 'wingR', -4, 1, 1.2), hb('wingR3', 'wingR2', -7.5, .6, .4)];
function wyrm(o) {
  const s = new Sculpt(WYRM, o.voxel ?? .09), c = o.hide;
  s.blend = .25;
  s.cap('root', [0, 0, -1.6], [0, 0, 1.5], .7, .95, c); s.cap('b1', [0, 0, 1.5], [0, .2, 3], .95, .8, c); s.cap('b2', [0, .2, 3], [0, .5, 4.5], .75, .42, c);
  s.cap('neck', [0, .5, 4.5], [0, .7, 6], .42, .34, c); s.cap('head', [0, .75, 6], [0, .6, 7.6], .42, .16, c); s.cap('jaw', [0, .38, 6.2], [0, .3, 7.4], .22, .1, c);
  s.cap('t1', [0, 0, -1.6], [0, 0, -3], .66, .44, c); s.cap('t2', [0, 0, -3], [0, 0, -4.5], .44, .28, c); s.cap('t3', [0, 0, -4.5], [0, 0, -6], .28, .16, c); s.cap('t4', [0, 0, -6], [0, 0, -8.4], .16, .03, c);
  for (const sd of [1, -1]) {
    const w1 = sd > 0 ? 'wingL' : 'wingR', w2 = sd > 0 ? 'wingL2' : 'wingR2', w3 = sd > 0 ? 'wingL3' : 'wingR3', f = o.wing ?? c;
    s.cap(w1, [.8 * sd, .4, 1.5], [4 * sd, 1, 1.2], .22, .14, c); s.cap(w2, [4 * sd, 1, 1.2], [7.5 * sd, .6, .4], .14, .08, c); s.cap(w3, [7.5 * sd, .6, .4], [11 * sd, .2, -.6], .08, .02, c);
    s.box(w1, [2.6 * sd, .55, -.4], [1.9, .05, 1.6], f); s.box(w2, [5.8 * sd, .6, -.5], [1.9, .05, 1.5], f); s.box(w3, [9 * sd, .4, -1], [1.8, .05, 1], f);
    s.cap('head', [.3 * sd, 1, 5.9], [.5 * sd, 1.5, 5.1], .1, .01, M.plain('#d8d0b0', .4));
    s.sph('head', [.32 * sd, .86, 6.6], .08, o.eye, { blend: 0 });
  }
  for (let i = 0; i < 12; i++) s.cap(i < 4 ? 'b2' : i < 8 ? 'root' : 't2', [0, .7, 4 - i * .9], [0, 1.15 - i * .03, 3.7 - i * .9], .16, .01, c);
  if (o.extra) o.extra(s);
  return s;
}
export const MONSTERS = {
  // File_037
  pumpkin: () => {
    const s = new Sculpt(PUMPKIN, .06), rind = M.plain('#a84a10', .55), dark = M.plain('#080808', .6), glow = M.glow('#ffa020');
    s.blend = .08;
    s.ell('root', [0, 2.9, 0], [1.55, 1.3, 1.45], rind, { disp: (x, y, z) => Math.abs(Math.sin(Math.atan2(x, z) * 8)) * .09 });
    s.cap('root', [0, 4.1, 0], [.25, 4.9, -.1], .26, .16, M.plain('#5a3010', .7));
    s.subBox([0, 2.9, 1.6], [.01, .01, .01]);
    for (const sd of [1, -1]) {
      for (let i = 0; i < 5; i++) s.subSph([sd * (.28 + i * .12), 3.1 + i * .1, 1.35 - i * .04], .15 - i * .02, .02);
    }
    for (let i = -6; i <= 6; i++) s.subCap([i * .17, 2.35 + Math.abs(i) * .03, 1.42], [i * .17 + .05, 2.62 + Math.abs(i) * .05, 1.36], .05, .09, .01);
    s.ell('root', [0, 2.8, .5], [1.3, 1, .9], glow);
    s.cap('armL', [1.2, 2.3, 0], [2, 1.5, .2], .15, .1, dark); s.cap('foreL', [2, 1.5, .2], [2.3, .8, .6], .1, .07, dark);
    s.cap('armR', [-1.2, 2.3, 0], [-2, 1.5, .2], .15, .1, dark); s.cap('foreR', [-2, 1.5, .2], [-2.3, .8, .6], .1, .07, dark);
    for (const sd of [1, -1]) {
      const f = sd > 0 ? 'foreL' : 'foreR';
      for (let i = 0; i < 4; i++) s.cap(f, [2.3 * sd, .8, .6], [(2.3 + (i - 1.5) * .22) * sd, .4, .8], .06, .012, dark);
      const l = sd > 0 ? 'legL' : 'legR', k = sd > 0 ? 'kneeL' : 'kneeR';
      s.cap(l, [.6 * sd, 1.8, 0], [.9 * sd, .7, .2], .2, .13, dark); s.cap(k, [.9 * sd, .7, .2], [.8 * sd, .1, .2], .13, .1, dark);
      for (let i = 0; i < 4; i++) s.cap(k, [.8 * sd, .1, .2], [(.8 + (i - 1.5) * .25) * sd, .03, .7], .07, .015, dark);
    }
    return s;
  },
  black_regent: () => knight({ armor: M.metal('#08080c', .34), dark: M.metal('#141418', .4), helm: 'bat', spikes: true, pauldron: .18, cape: M.velvet('#0a0a12'), capeW: .34, voxel: .02, extra: (s) => { for (const sd of [1, -1]) s.sph('head', [.04 * sd, 1.705, .118], .02, M.glow('#ff1008'), { rigid: true, blend: 0 }); } }),
  wyvern: () => wyrm({ hide: M.leather('#3a2a18'), eye: M.glow('#ffb020'), voxel: .13 }),
  starwyrm: () => wyrm({ hide: M.glitter('#1c2c98'), wing: M.glitter('#c07818'), eye: M.glow('#ffffff'), voxel: .12 }),
  eyeball: () => {
    const s = new Sculpt([hb('root', null, 0, 0, 0)], .028);
    s.sph('root', [0, 0, 0], .36, M.plain('#e8e4dc', .15)); s.sph('root', [0, 0, .24], .17, M.plain('#2040b0', .2), { blend: 0 }); s.sph('root', [0, 0, .33], .08, M.plain('#040408', .1), { blend: 0 });
    return s;
  },
};
const BONES = { pumpkin: PUMPKIN, wyvern: WYRM, starwyrm: WYRM, eyeball: [hb('root', null, 0, 0, 0)] };

// ---- hand props ----
function props() {
  const out = {};
  const blade = (L, w) => { const m = new Mesh('p'); m.box('prop_steel', 0, .2, 0, w, L, .018, { top: false }); m.pyramid('prop_steel', 0, .2 + L, 0, w, .018, w * 1.6); m.box('prop_gold', 0, .15, 0, w * 3.6, .05, .05); m.cyl('prop_leather', 0, -.04, 0, .018, .016, .2, 6); m.sphere('prop_gold', 0, -.07, 0, .03, 6); return m; };
  out.sword = blade(.95, .06); out.greatsword = blade(1.5, .1);
  const st = new Mesh('p'); st.tube('prop_wood', [{ p: [0, -.8, 0], r: .022 }, { p: [.02, .2, .01], r: .024 }, { p: [-.02, 1, 0], r: .02 }, { p: [.08, 1.2, 0], r: .018 }, { p: [.14, 1.1, 0], r: .012 }], 6); st.sphere('prop_orb', .12, 1.24, 0, .06, 8); out.staff = st;
  const l = new Mesh('p'); l.lathe('prop_wood', 0, -.1, 0, [[.02, 0], [.17, .08], [.2, .2], [.08, .36], [.02, .42]], 10); l.cyl('prop_wood', 0, .3, 0, .018, .014, .5, 5); l.box('prop_wood', 0, .78, 0, .06, .12, .02); out.lute = l;
  const c = new Mesh('p'); c.cyl('prop_white', 0, 0, 0, .035, .05, .13, 10, {}); out.cup = c;
  const g = new Mesh('p'); g.cyl('prop_wood', 0, -.1, 0, .018, .018, .7, 6); g.cyl('prop_wood', 0, .6, 0, .1, .1, .22, 10, {}); g.push(); out.mallet = g;
  const lad = new Mesh('p'); lad.cyl('prop_wood', 0, -.2, 0, .02, .02, 1.6, 6); lad.sphere('prop_wood', 0, 1.42, 0, .12, 8, .5); out.ladle = lad;
  const p = new Mesh('p'); p.cyl('prop_wood', 0, 0, 0, .008, .008, .24, 5); p.cyl('prop_wood', 0, .22, 0, .03, .036, .04, 8, {}); out.pipe = p;
  const b = new Mesh('p'); b.box('prop_book', 0, 0, 0, .32, .05, .22); out.book = b;
  return out;
}

const list = process.argv[2] ? process.argv.slice(2) : null;
const all = { ...CAST, ...BEASTS, ...MONSTERS };
for (const [name, fn] of Object.entries(all)) {
  if (list && !list.includes(name)) continue;
  const t0 = Date.now();
  const s = fn();
  const mesh = s.build(name);
  writeSkinned(path.join(OUT, name + '.glb'), mesh, s.bones);
  console.log(name.padEnd(20), String(mesh.count()).padStart(7), 'tris', Date.now() - t0, 'ms');
}
if (!list) {
  const pr = props();
  writeGLB(path.join(OUT, 'props.glb'), Object.entries(pr).map(([n, m]) => ({ name: n, mesh: m })));
}
