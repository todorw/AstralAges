// The faces in the moons: the hag of Crookchimney (IMG_9470 asleep, IMG_9471 awake) and the
// skull moon over the Bonegarden (IMG_9472). Sculpted as height fields, lit, with ambient occlusion
// pooled in the creases so the features read from far below.
import fs from 'node:fs';
import path from 'node:path';
import { writePng } from './png.mjs';
import { makeNoise, smoothstep, clamp, lerp } from './noise.mjs';

const OUT = path.resolve(import.meta.dirname, '../../assets/textures/sky');
const S = 1024, N = makeNoise(77), N2 = makeNoise(91);
const g = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
/** a soft line along a polyline: gaussian in distance */
function stroke(x, y, pts, w0) {
  const w = w0 * 2.3;
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return Math.exp(-((best / w) ** 2)) * .55;
}
const craters = (() => {
  const r = makeNoise(5), c = [];
  for (let i = 0; i < 70; i++) c.push([r.rnd() * 2 - 1, r.rnd() * 2 - 1, .015 + Math.pow(r.rnd(), 3) * .09]);
  return (x, y) => { let h = 0; for (const [cx, cy, cr] of c) { const d = Math.hypot(x - cx, y - cy) / cr; if (d < 2) h += -.18 * (1 - Math.min(1, d * d)) ** 2 + .06 * Math.exp(-(((d - 1) / .3) ** 2)); } return h; };
})();

function render(name, R, heightFn, albedoFn, emitFn, light = [-.5, .55, .67]) {
  const H = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = ((i + .5) / S * 2 - 1) / R, y = (1 - (j + .5) / S * 2) / R;
    const r = Math.hypot(x, y);
    H[j * S + i] = r < 1.02 ? heightFn(x, y) : 0;
  }
  // two box blurs give the cavity measure for ambient occlusion
  const blur = (src, rad) => {
    const tmp = new Float32Array(S * S), out = new Float32Array(S * S);
    for (let j = 0; j < S; j++) { let acc = 0; for (let i = -rad; i <= rad; i++) acc += src[j * S + clamp(i, 0, S - 1)]; for (let i = 0; i < S; i++) { tmp[j * S + i] = acc / (2 * rad + 1); acc += src[j * S + clamp(i + rad + 1, 0, S - 1)] - src[j * S + clamp(i - rad, 0, S - 1)]; } }
    for (let i = 0; i < S; i++) { let acc = 0; for (let j = -rad; j <= rad; j++) acc += tmp[clamp(j, 0, S - 1) * S + i]; for (let j = 0; j < S; j++) { out[j * S + i] = acc / (2 * rad + 1); acc += tmp[clamp(j + rad + 1, 0, S - 1) * S + i] - tmp[clamp(j - rad, 0, S - 1) * S + i]; } }
    return out;
  };
  const b1 = blur(H, 6), b2 = blur(H, 28);
  const px = new Uint8Array(S * S * 4), e = 1;
  const L = (() => { const l = Math.hypot(...light); return light.map((q) => q / l); })();
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = ((i + .5) / S * 2 - 1) / R, y = (1 - (j + .5) / S * 2) / R, r = Math.hypot(x, y), p = (j * S + i) * 4;
    if (r > 1.0 + 2 / (S * R)) { px[p + 3] = 0; continue; }
    const k = j * S + i;
    const hx = (H[j * S + Math.min(i + e, S - 1)] - H[j * S + Math.max(i - e, 0)]) * S * R / 4;
    const hy = (H[Math.max(j - e, 0) * S + i] - H[Math.min(j + e, S - 1) * S + i]) * S * R / 4;
    const sz = Math.sqrt(Math.max(0, 1 - r * r));
    // sphere normal bent by the relief
    let n = [x - hx * .3, y - hy * .3, sz + .05];
    const nl = Math.hypot(...n); n = n.map((q) => q / nl);
    const diff = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
    const cav = clamp(1 - ((b1[k] - H[k]) * 4.5 + (b2[k] - H[k]) * 2.6), .3, 1.15);
    const limb = .45 + .55 * Math.pow(sz, .5);
    const alb = albedoFn(x, y, H[k]);
    const em = emitFn ? emitFn(x, y) : [0, 0, 0];
    const lit = (.2 + .95 * diff) * cav * limb;
    const aa = clamp((1 - r) * S * R / 2, 0, 1);
    for (let q = 0; q < 3; q++) px[p + q] = clamp(Math.round((alb[q] * lit + em[q]) * 255), 0, 255);
    px[p + 3] = Math.round(aa * 255);
  }
  writePng(path.join(OUT, name + '.png'), S, S, px, 4);
}

// ---------------- the hag: three-quarter face turned a little to the left, nose hooked down
function hag(open) {
  return (x, y) => {
    const sph = 0;
    const brow = stroke(x, y, [[-.62, .34], [-.38, .42], [-.12, .36]], .07) * .5 + stroke(x, y, [[.12, .36], [.38, .44], [.62, .36]], .07) * .45;
    const sockets = -(g(x, y, -.36, .2, .2, .11) + g(x, y, .38, .21, .19, .1)) * (open ? .7 : .3);
    // heavy closed lids: a bulge with a crease beneath, the lashes a fine groove
    const lids = open ? 0 : g(x, y, -.36, .22, .19, .09) * .32 + g(x, y, .38, .23, .18, .085) * .3;
    const crease = open ? 0 : -(stroke(x, y, [[-.54, .19], [-.36, .14], [-.18, .19]], .018) + stroke(x, y, [[.21, .2], [.38, .15], [.56, .2]], .018)) * .35;
    const bags = g(x, y, -.37, .05, .2, .06) * .12 + g(x, y, .39, .06, .19, .06) * .12;
    const nose = stroke(x, y, [[.0, .28], [.02, .05], [.04, -.18], [.0, -.36], [-.09, -.44]], .06) * 1.2 + g(x, y, -.05, -.38, .12, .1) * .4;
    const nostril = -g(x, y, .1, -.36, .05, .03) * .3 - g(x, y, -.15, -.38, .045, .03) * .25;
    const cheeks = g(x, y, -.48, -.2, .22, .18) * .38 + g(x, y, .52, -.18, .2, .18) * .36;
    const lines = -(stroke(x, y, [[-.2, -.12], [-.32, -.36], [-.3, -.6]], .022) + stroke(x, y, [[.22, -.1], [.33, -.34], [.3, -.58]], .022)) * .3;
    const mouth = -stroke(x, y, [[-.3, -.62], [-.12, -.56], [.0, -.57], [.14, -.56], [.3, -.64]], .03) * .55;
    const lips = g(x, y, 0, -.53, .24, .04) * .12 + g(x, y, 0, -.66, .2, .05) * .14;
    const chin = g(x, y, .02, -.82, .2, .12) * .4;
    const crows = -(stroke(x, y, [[-.6, .22], [-.72, .28]], .012) + stroke(x, y, [[-.6, .16], [-.72, .14]], .012) + stroke(x, y, [[.62, .22], [.74, .28]], .012) + stroke(x, y, [[.62, .16], [.74, .13]], .012)) * .22;
    const forehead = -(stroke(x, y, [[-.4, .6], [0, .64], [.4, .6]], .016) + stroke(x, y, [[-.32, .72], [0, .75], [.32, .71]], .016)) * .18;
    const skin = N.fbm(x * 9, y * 9, 4) * .05 + craters(x, y) * .25;
    return sph + brow + sockets + lids + crease + bags + nose + nostril + cheeks + lines + mouth + lips + chin + crows + forehead + skin;
  };
}
const hagAlb = (x, y) => {
  const m = smoothstep(-.1, .3, N2.fbm(x * 1.4 + 3, y * 1.4, 4));
  const v = .62 - m * .16 + N.fbm(x * 14, y * 14, 3) * .05;
  return [v * .86, v * .98, v * .9];
};
const stars = (x, y) => {
  let s = 0;
  for (const [a, b] of [[-.62, -.12], [-.5, -.34], [.62, -.06], [.72, .08], [.58, .5]]) s += Math.pow(Math.max(0, 1 - Math.hypot(x - a, y - b) / .025), 2) * 1.2;
  return s;
};
render('moon_hag', .92, hag(false), hagAlb, (x, y) => { const s = stars(x, y); return [s, s, s * 1.1]; });
render('moon_hag_open', .92, hag(true), hagAlb, (x, y) => {
  const s = stars(x, y);
  let e = 0, iris = 0;
  for (const [cx, cy, sx, sy] of [[-.36, .2, .15, .07], [.38, .21, .14, .065]]) {
    const d = Math.hypot((x - cx) / sx, (y - cy) / sy);
    e = Math.max(e, 1 - smoothstep(.75, 1, d));
    iris = Math.max(iris, 1 - smoothstep(.38, .5, Math.hypot((x - cx) / sx * 1.6, (y - cy) / sy)));
  }
  return [s + e * (.95 - iris * .45), s + e * (.92 - iris * .55), s + e * (1 - iris * .05)];
});

// ---------------- the skull moon: a gaunt bone face, sockets deep and dark
render('moon_skull', .9, (x, y) => {
  const sockets = -(g(x, y, -.3, .14, .17, .17) + g(x, y, .3, .14, .17, .17)) * 1.1;
  const brow = stroke(x, y, [[-.55, .32], [-.3, .38], [0, .3], [.3, .38], [.55, .32]], .07) * .45;
  const noseHole = -g(x, y, 0, -.18, .07, .1) * .9;
  const cheek = g(x, y, -.48, -.12, .16, .12) * .35 + g(x, y, .48, -.12, .16, .12) * .35;
  const hollow = -(g(x, y, -.36, -.35, .14, .14) + g(x, y, .36, -.35, .14, .14)) * .35;
  const jaw = stroke(x, y, [[-.42, -.3], [-.3, -.62], [0, -.74], [.3, -.62], [.42, -.3]], .06) * .3;
  let teeth = 0;
  const win = smoothstep(.3, .2, Math.abs(x)) * smoothstep(-.66, -.58, y) * smoothstep(-.36, -.44, y);
  teeth = ((Math.pow(Math.abs(Math.sin(x * 17)), .35) * .1 - .03) - stroke(x, y, [[-.26, -.51], [.26, -.51]], .02) * .3) * win;
  return sockets + brow + noseHole + cheek + hollow + jaw + teeth + N.fbm(x * 10, y * 10, 4) * .05 + craters(x, y) * .2;
}, (x, y) => { const m = smoothstep(-.1, .35, N2.fbm(x * 1.5, y * 1.5 + 2, 4)); const v = .82 - m * .2; return [v, v * .94, v * .78]; }, (x, y) => {
  let e = 0;
  for (const cx of [-.3, .3]) e += Math.pow(Math.max(0, 1 - Math.hypot(x - cx, y - .1) / .05), 2) * .6;
  return [e * 1.0, e * .5, e * .2];
});
console.log('moon faces done');
