// Knights in hard-surface plate. The hero is the hooded, horned knight of File_036; the same builder
// dresses every other knight from the screenshots in their own steel, trim, cloth and helm.
// Unlike the sculpted cast, this is hard-surface modelling: every plate is its own smooth piece,
// rigidly skinned to one bone like game armour, with cloth pieces blended across bones.
import path from 'node:path';
import { Mesh, V } from './meshkit.mjs';
import { writeSkinned } from './sculpt.mjs';
import { HUMAN } from './bake_chars.mjs';

const OUT = path.resolve(import.meta.dirname, '../../assets/models/chars');
const B = Object.fromEntries(HUMAN.map((b, i) => [b.name, i]));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

class SkinMesh extends Mesh {
  constructor() { super('hero'); this.bone = 'chest'; this.skinFn = null; this.uvScale = 4; }
  vert(g, p, n, uv, col = this.color) {
    const i = super.vert(g, p, n, uv, col);
    if (!g.joints) { g.joints = []; g.weights = []; }
    const wp = [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]];
    let jw = this.skinFn ? this.skinFn(wp) : [[this.bone, 1]];
    jw = jw.filter((q) => q[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = jw.reduce((s, q) => s + q[1], 0) || 1;
    for (let k = 0; k < 4; k++) { g.joints.push(jw[k] ? B[jw[k][0]] : 0); g.weights.push(jw[k] ? jw[k][1] / sum : 0); }
    return i;
  }
  on(bone, fn) { const pb = this.bone, pf = this.skinFn; this.bone = bone; this.skinFn = null; fn(); this.bone = pb; this.skinFn = pf; return this; }
  skinned(f, fn) { const pf = this.skinFn; this.skinFn = f; fn(); this.skinFn = pf; return this; }
  /** smooth surface from a grid of points rows[v][u]; closedU wraps around */
  surface(mat, rows, closedU = false, uvs = [1, 1]) {
    const g = this.group(mat), nv = rows.length, nu = rows[0].length, base = g.pos.length / 3;
    const P = (v, u) => rows[clamp(v, 0, nv - 1)][closedU ? (u + nu) % nu : clamp(u, 0, nu - 1)];
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) {
      const du = V.sub(P(v, u + 1), P(v, u - 1)), dv = V.sub(P(v + 1, u), P(v - 1, u));
      const n = V.norm(V.cross(dv, du));
      this.vert(g, rows[v][u], n, [u / (nu - 1) * uvs[0], v / (nv - 1) * uvs[1]]);
    }
    const cu = closedU ? nu : nu - 1;
    for (let v = 0; v < nv - 1; v++) for (let u = 0; u < cu; u++) {
      const a = base + v * nu + u, b = base + v * nu + (u + 1) % nu, c = a + nu, d = base + (v + 1) * nu + (u + 1) % nu;
      g.idx.push(a, c, b, b, c, d);
    }
    return this;
  }
}

export function buildKnight(o = {}) {
const m = new SkinMesh();
const STEEL = o.steel ?? [.15, .18, .28], STEEL_D = o.steelD ?? STEEL.map((c) => c * .45), GOLD = o.trim ?? [1, .78, .4], CLOTH = o.cloth ?? [.035, .05, .3], CLOTH_D = o.clothD ?? CLOTH.map((c) => c * .55);
const tint = (c) => m.tint(c[0], c[1], c[2]);

// ------------------------------------------------------------------ torso
function torsoRing(y, a, bf, bb, keel, n = 28) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const front = s > 0;
    let z = (front ? bf : bb) * s;
    if (front) z += keel * Math.pow(Math.max(0, s), 10);
    out.push([a * c, y, z]);
  }
  return out;
}
// breastplate with a central keel and a waist, closing toward the gorget
const chestRows = [
  [1.13, .158, .118, .11, .0], [1.2, .17, .135, .118, .012], [1.28, .19, .152, .128, .022], [1.35, .2, .158, .132, .026],
  [1.41, .2, .15, .13, .02], [1.46, .182, .128, .118, .01], [1.5, .14, .1, .1, 0], [1.525, .085, .07, .075, 0],
];
tint(STEEL);
m.on('chest', () => m.surface('hero_steel', chestRows.map((r) => torsoRing(...r)), true, [3, 2]));
// plackart over the belly, its own plate so the torso can twist
m.on('spine', () => m.surface('hero_steel', [[1.0, .16, .12, .115, 0], [1.06, .158, .126, .112, .008], [1.15, .162, .13, .112, .012]].map((r) => torsoRing(r[0], r[1] + .006, r[2] + .006, r[3] + .004, r[4])), true, [3, 1]));
// gold piping along the breastplate edge and the keel
tint(GOLD);
m.on('chest', () => {
  const ring = torsoRing(1.135, .162, .122, .114, 0, 36); ring.push(ring[0]);
  m.tube('hero_gold', ring.map((p) => ({ p, r: .007 })), 5);
  const keel = []; for (const r of chestRows.slice(0, 6)) { const t = Math.PI / 2; keel.push({ p: [0, r[0], r[2] + r[4] + .004], r: .006 }); }
  m.tube('hero_gold', keel, 5);
});
// rivets around the arm holes and down the plackart
tint(GOLD);
m.on('chest', () => { for (const sd of [1, -1]) for (let i = 0; i < 6; i++) { const a = i / 5 * 2.4 - 1.2; m.sphere('hero_gold', sd * (.19 - Math.abs(a) * .02), 1.33 + Math.sin(a) * .1, .07 + Math.cos(a) * .06, .007, 6); } });
m.on('spine', () => { for (let i = 0; i < 3; i++) { m.sphere('hero_gold', .1, 1.03 + i * .05, .115, .007, 6); m.sphere('hero_gold', -.1, 1.03 + i * .05, .115, .007, 6); } });
// engraved scrollwork across the chest: thin gold arcs mirrored on each side
m.on('chest', () => {
  for (const sd of [1, -1]) for (let k = 0; k < 2; k++) {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10, x = sd * (.02 + t * (.12 - k * .03)), y = 1.24 + k * .07 + Math.sin(t * Math.PI) * .045; pts.push({ p: [x, y, .147 + (1 - t) * .018 - k * .004 + Math.cos(t * 1.6) * .004], r: .0035 }); }
    m.tube('hero_gold', pts, 4);
  }
});
// gorget: stacked rings around the neck
tint(STEEL_D);
m.on('neck', () => m.lathe('hero_steel', 0, 1.49, 0, [[.13, 0], [.12, .03], [.095, .05], [.09, .075], [.075, .1]], 22));
// faulds: three lames flaring over the hips, then mail beneath
tint(STEEL);
m.on('hips', () => {
  for (let i = 0; i < 3; i++) {
    const y = .99 - i * .055, r = .175 + i * .016;
    m.lathe('hero_steel', 0, y - .065, 0, [[r + .02, 0], [r + .008, .045], [r - .008, .068]], 26);
  }
  tint(GOLD); m.lathe('hero_gold', 0, .815, 0, [[.215, 0], [.214, .012]], 26); tint(STEEL);
});
// tassets: two lamed plates over the front of the thighs
for (const sd of [1, -1]) m.on(sd > 0 ? 'thighL' : 'thighR', () => {
  for (let i = 0; i < 3; i++) {
    tint(i % 2 ? STEEL_D : STEEL);
    m.lathe('hero_steel', sd * .1, .84 - i * .055, .0, [[.122, 0], [.118, .04], [.108, .06]], 14, { arc: .34, start: Math.PI * .5 - Math.PI * .34 });
  }
  tint(GOLD); m.lathe('hero_gold', sd * .1, .725, 0, [[.123, 0], [.122, .01]], 14, { arc: .34, start: Math.PI * .5 - Math.PI * .34 });
});
// belt and buckle
m.on('hips', () => {
  tint([.16, .09, .05]); m.lathe('hero_leather', 0, .975, 0, [[.172, 0], [.174, .02], [.172, .04]], 26);
  tint(GOLD); m.box('hero_gold', 0, .978, .17, .055, .036, .014);
  if (o.scabbard === false) return;
  // scabbard on the left hip, angled back
  tint([.06, .05, .05]);
  m.push().translate(.19, .9, -.04).rotX(28).rotZ(10);
  m.cyl('hero_leather', 0, -.82, 0, .02, .028, .82, 8);
  tint(GOLD); m.cyl('hero_gold', 0, -.84, 0, .024, .02, .05, 8); m.cyl('hero_gold', 0, -.05, 0, .03, .03, .04, 8);
  m.pop();
});
// mail skirt that follows the thighs
const skirtSkin = ([x, y]) => { const w = clamp((1.0 - y) / .42, 0, 1) * .85; return [['hips', 1 - w], [x > 0 ? 'thighL' : 'thighR', w]]; };
tint([.32, .33, .36]);
m.skinned(skirtSkin, () => m.lathe('hero_mail', 0, .6, 0, [[.25, 0], [.235, .14], [.205, .3], [.18, .4]], 30));
// tabard: front and back cloth panels with a dovetail hem
const tabSkin = ([x, y]) => {
  if (y > 1.15) return [['chest', 1]];
  if (y > .95) return [['spine', 1]];
  const w = clamp((.95 - y) / .45, 0, 1);
  return [['hips', 1 - w * .7], ['thighL', w * (x > 0 ? .5 : .2)], ['thighR', w * (x > 0 ? .2 : .5)]];
};
function tabard(front) {
  const sz = front ? 1 : -1, rows = [];
  for (let v = 0; v <= 14; v++) {
    const t = v / 14, y = lerp(.86, .3, t), row = [];
    const skirtR = y > .74 ? lerp(.205, .235, (.9 - y) / .16) : lerp(.235, .25, (.74 - y) / .14);
    for (let u = 0; u <= 6; u++) {
      const s = u / 6 * 2 - 1, half = lerp(.13, .16, t);
      const tip = t > .85 ? (1 - Math.abs(s)) * (t - .85) * -.5 : 0;
      row.push([s * half, y + tip, sz * (Math.sqrt(Math.max(0, skirtR * skirtR - (s * half) ** 2)) + .014 + Math.sin(t * 9 + s * 2) * .005)]);
    }
    rows.push(row);
  }
  if (!front) for (const r of rows) r.reverse();
  return rows;
}
tint(o.tabard ?? CLOTH);
if (o.tabard !== false) m.skinned(tabSkin, () => { m.surface('hero_cloth', tabard(true), false, [1, 3]); m.surface('hero_cloth', tabard(false), false, [1, 3]); });
// the emblem: a gold crescent moon on the tabard
tint(GOLD);
if (o.tabard !== false && o.emblem !== false) m.on('hips', () => {
  const pts = []; for (let i = 0; i <= 12; i++) { const a = -2.2 + i / 12 * 4.4; pts.push({ p: [Math.cos(a) * .05, .68 + Math.sin(a) * .05, .232 + Math.cos(a) * .004], r: .008 - Math.abs(i - 6) * .0005 }); }
  m.tube('hero_gold', pts, 5);
});

// ------------------------------------------------------------------ head
tint(STEEL);
m.on('head', () => {
  // skull of the armet, slightly ridged
  m.lathe('hero_steel', 0, 1.585, -.008, [[.104, 0], [.115, .05], [.121, .1], [.118, .15], [.1, .2], [.065, .235], [.02, .25]], 36);
  m.tube('hero_steel', [{ p: [0, 1.6, -.12], r: .012 }, { p: [0, 1.74, -.13], r: .013 }, { p: [0, 1.83, -.06], r: .012 }, { p: [0, 1.84, .03], r: .01 }, { p: [0, 1.79, .1], r: .008 }], 6);
  // visor: a pointed front plate with breaths and a dark eye slit
  const vis = [];
  for (let v = 0; v <= 8; v++) {
    const t = v / 8, y = lerp(1.6, 1.79, t), row = [];
    for (let u = 0; u <= 10; u++) {
      const s = u / 10 * 2 - 1, a = s * 1.25;
      const r = .124 + .028 * Math.pow(1 - Math.abs(s), 2) * Math.sin(t * Math.PI);
      row.push([Math.sin(a) * r, y, Math.cos(a) * r - .008]);
    }
    vis.push(row);
  }
  m.surface('hero_steel', vis, false, [1, 1]);
  tint([.02, .02, .03]);
  m.box('hero_dark', 0, 1.698, .1, .19, .02, .07);
  for (let i = -3; i <= 3; i++) m.box('hero_dark', i * .016, 1.63, .118, .006, .03, .03);
  // eyes burning in the dark
  tint([.4, .7, 1]);
  m.sphere('hero_eye', .034, 1.707, .113, .009, 6); m.sphere('hero_eye', -.034, 1.707, .113, .009, 6);
  const helm = o.helm ?? 'armet';
  tint(STEEL);
  if (helm === 'spiked') {
    for (let k = 0; k < 7; k++) {
      const a = (k / 6 - .5) * 2.2, r = .11;
      m.cyl('hero_steel', Math.sin(a) * r, 1.79 - Math.abs(a) * .03, Math.cos(a) * r * .6 - .03, .022, 0, .2 - Math.abs(k - 3) * .03, 6, { top: false });
    }
  } else if (helm === 'winged') {
    tint(o.wing ?? [.85, .85, .9]);
    // a fan of steel feathers sweeping back from each temple
    for (const sd of [1, -1]) for (let k = 0; k < 9; k++) {
      const t = k / 8, base = [sd * .112, 1.7 + t * .06, -.02 - t * .03];
      const tip = [sd * (.16 + t * .05), 1.78 + t * .22, -.14 - t * .16];
      const mid = [(base[0] + tip[0]) / 2 + sd * .03, (base[1] + tip[1]) / 2, (base[2] + tip[2]) / 2];
      m.push().translate(...mid).scale(1, 1, .35);
      m.tube('hero_steel', [{ p: V.sub(base, mid), r: .02 }, { p: [0, 0, 0], r: .026 }, { p: V.sub(tip, mid), r: .004 }], 6);
      m.pop();
    }
  } else if (helm === 'crest') {
    tint(o.plume ?? CLOTH);
    for (let k = 0; k < 9; k++) { const t = k / 8; m.tube('hero_cloth', [{ p: [0, 1.82 - t * .02, .06 - t * .2], r: .02 }, { p: [0, 1.92 - t * .03, -.02 - t * .26], r: .016 }, { p: [0, 1.88 - t * .12, -.12 - t * .3], r: .006 }], 5); }
  } else if (helm === 'great') {
    // the bucket of a great helm closes over the armet: flat crown, cross of breaths
    m.lathe('hero_steel', 0, 1.58, 0, [[.122, 0], [.13, .02], [.132, .2], [.118, .24], [.0, .25]], 20);
    tint([.01, .01, .02]);
    m.box('hero_dark', 0, 1.7, .12, .2, .022, .03);
    m.box('hero_dark', 0, 1.62, .126, .02, .07, .03);
    tint(GOLD);
    m.box('hero_gold', 0, 1.6, .129, .018, .2, .012);
    m.box('hero_gold', 0, 1.735, .129, .23, .016, .012);
  }
  if (o.horns === false) return;
  // horns sweeping up from the temples
  tint([.82, .78, .7]);
  for (const sd of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push({ p: [sd * (.1 + t * .12 - t * t * .05), 1.76 + t * .3 - t * t * .06, -.03 + t * t * .14], r: lerp(.032, .004, Math.pow(t, .8)) });
    }
    m.tube('hero_horn', pts, 9);
    // a gold band where the horn meets the helm
    tint(GOLD); m.tube('hero_gold', [{ p: [sd * .105, 1.765, -.03], r: .036 }, { p: [sd * .113, 1.78, -.028], r: .036 }], 10); tint([.82, .78, .7]);
  }
});
// hood draped over the helm (open at the face) and a mantle across the shoulders
tint(CLOTH_D);
if (o.hood !== false) m.on('head', () => m.lathe('hero_cloth', 0, 1.6, -.02, [[.142, 0], [.15, .07], [.148, .14], [.132, .2], [.098, .25], [.04, .275], [.01, .28]], 26, { arc: .74, start: Math.PI * .5 + Math.PI * .26 }));
const mantleSkin = ([x, y]) => (y > 1.55 ? [['neck', 1]] : [['chest', 1]]);
if (o.mantle !== false) m.skinned(mantleSkin, () => m.lathe('hero_cloth', 0, 1.36, -.01, [[.34, 0], [.33, .03], [.29, .1], [.21, .17], [.15, .21], [.13, .25]], 30));
tint(GOLD);
if (o.mantle !== false) m.on('chest', () => m.lathe('hero_gold', 0, 1.358, -.01, [[.345, 0], [.343, .014]], 30));

// ------------------------------------------------------------------ arms
for (const sd of [1, -1]) {
  const S = sd > 0 ? 'L' : 'R';
  const along = (fn) => { m.push(); m.rotZ(-90 * sd); fn(); m.pop(); };   // local +y now points down the arm
  // pauldron: a big shell over the shoulder with three lames and gold trim
  tint(STEEL);
  m.on('sh' + S, () => {
    m.push().translate(.25 * sd, 1.47, 0).rotZ(-18 * sd);
    m.dome('hero_steel', 0, -.02, 0, .155, .12, 24, 8);
    tint(GOLD); m.lathe('hero_gold', 0, -.026, 0, [[.157, 0], [.156, .012]], 24); tint(STEEL);
    for (let i = 1; i <= 3; i++) {
      m.push().translate(sd * i * .035, -i * .045, 0).rotZ(-i * 9 * sd);
      m.lathe('hero_steel', 0, -.02, 0, [[.15 - i * .006, 0], [.145 - i * .006, .03], [.125 - i * .006, .05]], 22, { arc: .62, start: sd > 0 ? -Math.PI * .31 : Math.PI * .69 });
      tint(GOLD); m.lathe('hero_gold', 0, -.022, 0, [[.151 - i * .006, 0], [.15 - i * .006, .008]], 22, { arc: .62, start: sd > 0 ? -Math.PI * .31 : Math.PI * .69 }); tint(STEEL);
      m.pop();
    }
    m.pop();
  });
  // rerebrace
  m.on('arm' + S, () => { tint([.3, .31, .34]); m.push().translate(.22 * sd, 1.45, 0); along(() => m.cyl('hero_mail', 0, 0, 0, .056, .05, .31, 14)); m.pop();
    tint(STEEL); m.push().translate(.33 * sd, 1.45, 0); along(() => m.lathe('hero_steel', 0, 0, 0, [[.064, 0], [.068, .04], [.064, .16], [.06, .19]], 18)); m.pop(); });
  // couter: elbow cop with a fan
  m.on('fore' + S, () => { tint(STEEL_D); m.sphere('hero_steel', .535 * sd, 1.45, -.01, .06, 14);
    m.push().translate(.535 * sd, 1.45, -.045).rotX(90); m.cyl('hero_steel', 0, 0, 0, .078, .07, .012, 16); m.pop();
    // vambrace
    tint(STEEL); m.push().translate(.57 * sd, 1.45, 0); along(() => m.lathe('hero_steel', 0, 0, 0, [[.054, 0], [.058, .06], [.052, .17], [.05, .2]], 18)); m.pop();
    tint(GOLD); m.push().translate(.765 * sd, 1.45, 0); along(() => m.cyl('hero_gold', 0, 0, 0, .053, .053, .012, 18)); m.pop(); });
  // gauntlet: flared cuff, back plate, articulated fingers
  m.on('hand' + S, () => {
    tint(STEEL); m.push().translate(.775 * sd, 1.45, 0); along(() => m.lathe('hero_steel', 0, 0, 0, [[.052, 0], [.068, .06], [.06, .075]], 16)); m.pop();
    tint(STEEL_D);
    m.box('hero_steel', .86 * sd, 1.435, 0, .1, .036, .085);
    for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) m.box('hero_steel', (.915 + k * .028) * sd, 1.432 - k * .004, -.03 + f * .02, .026, .02, .017);
    m.box('hero_steel', .86 * sd, 1.43, .055, .05, .02, .02);
  });
}

// ------------------------------------------------------------------ legs
for (const sd of [1, -1]) {
  const S = sd > 0 ? 'L' : 'R', x = .1 * sd;
  m.on('thigh' + S, () => {
    tint([.3, .31, .34]); m.cyl('hero_mail', x, .55, 0, .07, .095, .4, 14);
    tint(STEEL); m.lathe('hero_steel', x, .57, .012, [[.076, 0], [.088, .1], [.1, .25], [.104, .33]], 20, { arc: .62, start: -Math.PI * .1 + (sd > 0 ? 0 : 0) });
  });
  m.on('shin' + S, () => {
    tint(STEEL_D);
    // poleyn: knee cop with a side wing
    m.sphere('hero_steel', x, .52, .045, .062, 14);
    m.push().translate(x + sd * .055, .52, .03).rotZ(90 * sd); m.cyl('hero_steel', 0, 0, 0, .05, .045, .012, 14); m.pop();
    // greave shaped to the calf
    tint(STEEL);
    m.lathe('hero_steel', x, .11, 0, [[.05, 0], [.056, .08], [.072, .24], [.068, .34], [.06, .38]], 20);
    tint(GOLD); m.lathe('hero_gold', x, .44, 0, [[.064, 0], [.063, .012]], 20);
  });
  m.on('foot' + S, () => {
    tint(STEEL);
    m.lathe('hero_steel', x, .02, 0, [[.06, 0], [.062, .06], [.056, .1]], 16);
    for (let i = 0; i < 4; i++) m.box('hero_steel', x, .02, .055 + i * .035, .085 - i * .006, .07 - i * .012, .045);
    m.box('hero_steel', x, .015, .2, .05, .028, .04);
    tint([.06, .05, .04]); m.box('hero_leather', x, 0, .05, .095, .018, .26);
  });
}

// ------------------------------------------------------------------ cloak
const capeSkin = ([x, y]) => {
  if (y > 1.4) return [['chest', smooth(1.54, 1.4, y) * 0 + (y > 1.47 ? 1 : .5)], ['cape1', y > 1.47 ? 0 : .5]];
  if (y > 1.02) { const t = (1.4 - y) / .38; return [['cape1', 1 - t], ['cape2', t]]; }
  if (y > .55) { const t = (1.02 - y) / .47; return [['cape2', 1 - t], ['cape3', t]]; }
  return [['cape3', 1]];
};
if (o.cape !== false) {
const cape = [];
for (let v = 0; v <= 22; v++) {
  const t = v / 22, y = lerp(1.5, .2, t), row = [];
  for (let u = 0; u <= 16; u++) {
    const s = u / 16 * 2 - 1, half = lerp(.26, .4, Math.pow(t, .7));
    const wrap = Math.cos(s * 1.35) * lerp(.1, .05, t);           // hugs the shoulders at the top
    const fold = Math.sin(s * Math.PI * 3.5 + t * 1.5) * .022 * smooth(.1, .6, t);
    row.push([s * half, y - Math.abs(s) * .02 * t, -lerp(.16, .27, t) + wrap - .1 + fold + (t < .08 ? .1 - t * 1.25 : 0)]);
  }
  cape.push(row.reverse());
}
tint(o.capeColor ?? CLOTH);
m.skinned(capeSkin, () => {
  m.surface('hero_cape', cape, false, [2, 4]);
  // gold hem
  tint(GOLD);
  m.tube('hero_gold', cape[cape.length - 1].map((p) => ({ p: [p[0], p[1] + .01, p[2]], r: .009 })), 5);
  for (const side of [0, 16]) m.tube('hero_gold', cape.map((r) => ({ p: r[side], r: .007 })), 5);
});
// clasps holding the cloak
tint(GOLD);
m.on('chest', () => { for (const sd of [1, -1]) { m.sphere('hero_gold', sd * .17, 1.44, .1, .026, 10); m.sphere('hero_eye', sd * .17, 1.44, .124, .01, 6); } });
}
return m;
}

// ---- the knights of the screenshots
const K = {
  knight_hero: {},
  knight_black: { steel: [.035, .035, .045], trim: [.32, .32, .36], cloth: [.03, .03, .035], horns: false, hood: false, mantle: false, cape: false },
  knight_silver: { steel: [.62, .64, .7], trim: [.95, .78, .4], cloth: [.42, .03, .05], horns: false, hood: false, mantle: false, cape: false },
  knight_white: { steel: [.74, .72, .66], trim: [.92, .78, .45], cloth: [.78, .75, .68], horns: false, capeColor: [.82, .8, .74] },
  knight_gold: { steel: [.85, .62, .22], trim: [1, .88, .55], cloth: [.22, .26, .2], horns: false, hood: false, mantle: false },
  knight_pink: { steel: [.86, .62, .7], trim: [.98, .92, .94], cloth: [.86, .45, .56], horns: false, hood: false, mantle: false, helm: 'crest', plume: [1, .8, .86] },
  knight_spiked: { steel: [.07, .14, .5], trim: [.7, .74, .82], cloth: [.04, .06, .25], horns: false, hood: false, helm: 'spiked', cape: false },
  knight_bluecape: { steel: [.34, .35, .37], trim: [.9, .74, .42], cloth: [.05, .16, .62], horns: false, hood: false, mantle: false },
  knight_red_cape: { steel: [.28, .26, .24], trim: [.62, .5, .3], cloth: [.42, .04, .06], horns: false, hood: false, mantle: false },
  knight_dark: { steel: [.11, .13, .11], trim: [.3, .28, .22], cloth: [.07, .055, .04], horns: false, hood: false, mantle: false, helm: 'great' },
  knight_sentinel: { steel: [.7, .72, .78], trim: [.95, .9, .75], cloth: [.86, .82, .72], horns: false, hood: false, helm: 'winged' },
};
for (const [name, o] of Object.entries(K)) {
  const mesh = buildKnight(o);
  writeSkinned(path.join(OUT, name + '.glb'), mesh, HUMAN);
  console.log(name.padEnd(18), mesh.count(), 'tris');
}
