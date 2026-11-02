// Shared architecture vocabulary. Every kit draws around its origin at ground height y=0, front = +z.
// m = solid mesh (gets collision), d = decoration (no collision), fx = list of lights/particles for the game.
import { V } from './meshkit.mjs';
import { makeNoise } from './noise.mjs';

export const N = makeNoise(7777);
export const n3 = (x, y, z) => N.fbm(x + z * .7, y - z * .3, 3);
export const R = makeNoise(4321);
export const rnd = (a = 1, b) => (b === undefined ? R.rnd() * a : a + R.rnd() * (b - a));
export const pick = (arr) => arr[Math.floor(R.rnd() * arr.length) % arr.length];
export const TAU = Math.PI * 2;
export const rad = (d) => d * Math.PI / 180;

export const light = (fx, x, y, z, color, range = 14, energy = 2) => fx.push({ t: 'light', x, y, z, c: color, r: range, e: energy });
export const fire = (fx, x, y, z, s = 1, color = 'orange') => fx.push({ t: 'fire', x, y, z, s, c: color });
export const smoke = (fx, x, y, z, s = 1) => fx.push({ t: 'smoke', x, y, z, s });

/** straight wall between two points with optional crenels and arrow slits */
export function wall(m, d, x0, z0, x1, z1, h, t, o = {}) {
  const mat = o.mat || 'b_castle', len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0) * 180 / Math.PI;
  m.push().translate((x0 + x1) / 2, o.y || 0, (z0 + z1) / 2).rotY(ang);
  m.box(mat, 0, 0, 0, t, h, len);
  if (o.walk !== false) m.box(o.capMat || mat, 0, h, 0, t + .5, .28, len, {});
  if (o.crenels !== false) crenelLine(m, -t / 2 - .05, h + .28, len, mat, o.cw ?? 1.1);
  if (o.crenels !== false) crenelLine(m, t / 2 + .05, h + .28, len, mat, o.cw ?? 1.1);
  if (o.slits) for (let z = -len / 2 + 3; z < len / 2 - 2; z += o.slits) d.push().translate(0, 0, 0), d.pop();
  m.pop();
}
function crenelLine(m, x, y, len, mat, cw) {
  const n = Math.floor(len / (cw * 2));
  for (let i = 0; i < n; i++) m.box(mat, x, y, -len / 2 + cw + i * cw * 2, .45, 1, cw);
}
/** glowing tall window with a stone frame, on the plane z = local, facing +z after transforms */
export function winPlate(m, d, x, y, z, w, h, mat, o = {}) {
  d.quad(mat, [x - w / 2, y, z + .05], [x + w / 2, y, z + .05], [x + w / 2, y + h, z + .05], [x - w / 2, y + h, z + .05], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] });
  if (o.arched !== false) {
    const seg = 6, c = [x, y + h, z + .05];
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI, a1 = (i + 1) / seg * Math.PI;
      d.tri(mat, c, [x + Math.cos(a0) * w / 2, y + h + Math.sin(a0) * w * .62, z + .05], [x + Math.cos(a1) * w / 2, y + h + Math.sin(a1) * w * .62, z + .05]);
    }
  }
  if (o.bars !== false) {
    d.box(o.frame || 'iron', x, y, z + .08, .05, h + w * .5, .03);
    d.box(o.frame || 'iron', x, y + h * .55, z + .08, w, .05, .03);
  }
  m.box(o.sill || 'b_castle', x, y - .14, z + .05, w + .3, .14, .28);
}
/** round tower with base flare, string courses and windows */
export function tower(m, d, x, y, z, r, h, o = {}) {
  const mat = o.mat || 'b_castle', seg = o.seg || 18, roof = o.roof ?? 'cone', roofMat = o.roofMat || 'r_slate', win = o.win ?? 'window_warm';
  m.lathe(mat, x, y, z, [[r * 1.18, -2], [r * 1.12, .4], [r, 2.4], [r, h]], seg);
  for (let i = 1; i <= (o.bands ?? Math.floor(h / 9)); i++) m.cyl(mat, x, y + i * h / ((o.bands ?? Math.floor(h / 9)) + 1), z, r + .12, r + .12, .32, seg);
  const nW = o.windows ?? Math.floor(h / 7);
  if (win) for (let i = 0; i < nW; i++) {
    const a = rnd(360), wy = y + 4 + rnd(h - 8);
    d.push().translate(x, wy, z).rotY(a);
    winPlate(d, d, 0, 0, r + .01, .75, 1.5, win, { sill: mat });
    d.pop();
  }
  if (roof === 'cone' || roof === 'witch') {
    const H = o.roofH ?? r * 3, over = o.over ?? 1.25;
    m.cyl(mat, x, y + h, z, r, r + .5, 1, seg);
    if (roof === 'witch') {
      const prof = []; const b = over * r + .4;
      for (let i = 0; i <= 8; i++) { const t = i / 8; prof.push([b * Math.pow(1 - t, 1.25) + .02, t * H]); }
      m.push().translate(x, y + h + 1, z).rotZ(o.lean ?? 6);
      m.lathe(roofMat, 0, 0, 0, prof, seg);
      m.pop();
    } else {
      m.lathe(roofMat, x, y + h + 1, z, [[over * r + .5, -.2], [over * r + .2, .35], [.05, H]], seg);
    }
    d.cyl('gold', x, y + h + 1 + H - .3, z, .06, .03, 1.8, 5);
    if (o.flag) flag(d, x, y + h + H + 2, z, o.flag);
  } else if (roof === 'crenel') {
    m.lathe(mat, x, y + h, z, [[r, 0], [r + .7, .8], [r + .7, 1.4]], seg);
    const n = Math.floor(TAU * (r + .7) / 1.8);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU;
      m.push().translate(x + Math.cos(a) * (r + .55), y + h + 1.4, z + Math.sin(a) * (r + .55)).rotY(-a * 180 / Math.PI);
      m.box(mat, 0, 0, 0, .5, 1.1, .85);
      m.pop();
    }
    m.disc('b_floor', x, y + h + .8, z, r + .5, seg);
  } else if (roof === 'dome') {
    m.dome(roofMat, x, y + h, z, r * 1.05, r * (o.domeH ?? 1.2), seg);
    d.cyl('gold', x, y + h + r * (o.domeH ?? 1.2) - .1, z, .1, .02, 1.6, 5);
  } else if (roof === 'broken') {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, H = rnd(.5, 5);
      if (i % 3 !== 0) m.box(mat, x + Math.cos(a) * r * .9, y + h, z + Math.sin(a) * r * .9, r * .6, H, r * .5);
    }
  }
}
export function flag(d, x, y, z, mat, w = 2.2, h = 1.2) {
  d.cyl('iron', x, y - 1.6, z, .04, .03, 2.4, 4);
  const wv = [1, 1, 1, 0], wv2 = [1, 1, 1, 1];
  const q = [x, y, z], r = [x + w, y, z], s = [x + w, y + h * .1, z + h * .2], t = [x, y + h * .8, z];
  d.quad(mat, [x, y - .1, z], [x + w, y + .1, z], [x + w, y + h * .75, z], [x, y + h * .85, z], { uv: [[0, 1], [1, 1], [1, 0], [0, 0]], cols: [wv, wv2, wv2, wv] });
}
export function banner(d, x, y, z, w, h, mat, o = {}) {
  // hanging cloth with a pointed tail, front facing +z
  const s = o.segs || 5, k = [];
  for (let i = 0; i <= s; i++) k.push(i / s);
  for (let i = 0; i < s; i++) {
    const a = k[i], b = k[i + 1], y0 = y - h * a, y1 = y - h * b;
    const c0 = [1, 1, 1, a * .6], c1 = [1, 1, 1, b * .6];
    const nz = [0, 0, 1];
    if (i < s - 1) d.quad(mat, [x - w / 2, y1, z], [x + w / 2, y1, z], [x + w / 2, y0, z], [x - w / 2, y0, z], { n: nz, uv: [[0, b], [1, b], [1, a], [0, a]], cols: [c1, c1, c0, c0] });
    else { d.tri(mat, [x - w / 2, y0, z], [x, y1 + .1, z], [x + w / 2, y0, z], { uv: [[0, a], [.5, 1], [1, a]] }); }
  }
  if (o.rod !== false) d.box('iron', x, y, z, w + .3, .07, .07);
}
export function column(m, x, y, z, r, h, mat = 'b_marble', o = {}) {
  const seg = o.seg || 12;
  m.cyl(mat, x, y, z, r * 1.5, r * 1.4, .28, seg);
  m.lathe(mat, x, y + .28, z, [[r * 1.08, 0], [r, .5], [r * .94, h * .55], [r * .84, h - .7]], seg);
  if (o.cap !== false) {
    m.lathe(o.capMat || mat, x, y + h - .42, z, [[r * .84, 0], [r * 1.08, .18], [r * 1.42, .55]], seg);
    m.box(o.capMat || mat, x, y + h + .13, z, r * 3, .26, r * 3);
  }
}
export function stairs(m, x, y, z, w, steps, rise, run, mat = 'b_marble', dir = 1) {
  for (let i = 0; i < steps; i++) m.box(mat, x, y + i * rise, z + dir * i * run, w, rise * (i === 0 ? 1 : 1), run * (steps - i) * .98 + .05);
}
/** an arch of stone blocks: span w, spring height h, thickness d */
export function archway(m, x, y, z, w, h, depth, mat = 'b_castle', o = {}) {
  const seg = o.seg || 10, t = o.t ?? 1.2, rr = w / 2;
  m.box(mat, x - rr - t / 2, y, z, t, h, depth);
  m.box(mat, x + rr + t / 2, y, z, t, h, depth);
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * Math.PI, a1 = (i + 1) / seg * Math.PI;
    const p = (a, q) => [x + Math.cos(a) * q, y + h + Math.sin(a) * q];
    const [ax, ay] = p(a0, rr), [bx, by] = p(a1, rr), [cx, cy] = p(a1, rr + t), [ex, ey] = p(a0, rr + t);
    const z0 = z - depth / 2, z1 = z + depth / 2;
    m.quad(mat, [ax, ay, z1], [ex, ey, z1], [cx, cy, z1], [bx, by, z1]);
    m.quad(mat, [ex, ey, z0], [ax, ay, z0], [bx, by, z0], [cx, cy, z0]);
    m.quad(mat, [ex, ey, z1], [ex, ey, z0], [cx, cy, z0], [cx, cy, z1]);
    m.quad(mat, [bx, by, z1], [bx, by, z0], [ax, ay, z0], [ax, ay, z1]);
  }
}
/** block of arches, e.g. an aqueduct or colosseum tier, along z */
export function arcade(m, y, z0, z1, count, w, h, depth, mat, o = {}) {
  const step = (z1 - z0) / count, x = o.x || 0;
  for (let i = 0; i < count; i++) {
    m.push().translate(x, y, z0 + step * (i + .5)).rotY(90);
    archway(m, 0, 0, 0, w, h, depth, mat, { t: (step - w) / 2 });
    m.pop();
  }
}
export function house(m, d, x, y, z, w, dp, h, o = {}) {
  const mat = o.mat || 'b_stucco', roof = o.roof || 'r_clay', rh = o.roofH ?? w * .55, win = o.win ?? 'window_warm';
  m.push().translate(x, y, z).rotY(o.rot || 0);
  m.box(mat, 0, 0, 0, w, h, dp);
  m.gable(roof, mat, 0, h, 0, w, dp, rh, o.over ?? .45);
  if (o.timber) {
    const t = o.timber;
    for (const s of [-1, 1]) for (const q of [-1, 1]) m.box(t, s * (w / 2 + .02), 0, q * (dp / 2 - .1), .22, h, .22);
    for (const s of [-1, 1]) { m.box(t, 0, h * .5, s * (dp / 2 + .04), w, .22, .05); m.box(t, 0, h - .12, s * (dp / 2 + .04), w, .22, .05);
      m.quad(t, [-w / 2, h * .5, s * (dp / 2 + .06)], [-w / 2 + .3, h * .5, s * (dp / 2 + .06)], [w / 2, h, s * (dp / 2 + .06)], [w / 2 - .3, h, s * (dp / 2 + .06)]); }
  }
  if (o.door !== false) { d.box(o.doorMat || 'w_dark', 0, 0, dp / 2 + .03, 1.1, 2.1, .08); m.box('b_oldstone', 0, 2.1, dp / 2 + .03, 1.4, .25, .16); }
  const rows = Math.max(1, Math.floor(h / 3));
  if (win) for (let r = 0; r < rows; r++) for (const sx of [-1, 1]) {
    if (w < 4) continue;
    const wy = 1.3 + r * 3;
    d.quad(win, [sx * w * .28 - .4, wy, dp / 2 + .03], [sx * w * .28 + .4, wy, dp / 2 + .03], [sx * w * .28 + .4, wy + 1.15, dp / 2 + .03], [sx * w * .28 - .4, wy + 1.15, dp / 2 + .03], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] });
    d.box(o.frame || 'w_dark', sx * w * .28, wy, dp / 2 + .04, .05, 1.15, .03);
    d.box(o.frame || 'w_dark', sx * w * .28, wy + .56, dp / 2 + .04, .8, .05, .03);
  }
  if (o.chimney) { m.box('b_oldstone', w * .24, h, -dp * .2, .8, rh + 1.3, .8); }
  m.pop();
}
/** classic fortress: curtain wall, corner towers, gatehouse, central keep with tall spires */
export function castle(m, d, fx, o = {}) {
  const S = o.size ?? 34, wallH = o.wallH ?? 11, mat = o.mat || 'b_castle', roofMat = o.roofMat || 'r_slate', win = o.win ?? 'window_warm';
  const T = { mat, roofMat, win };
  if (o.tint) m.tint(...o.tint);
  const corners = [[-S, -S], [S, -S], [S, S], [-S, S]];
  for (let i = 0; i < 4; i++) {
    const [a, b] = corners[i], [c, e] = corners[(i + 1) % 4];
    if (i === 2) { // front wall with gate gap
      wall(m, d, a, b, 4.5, e, wallH, 2.2, { mat }); wall(m, d, -4.5, b, c, e, wallH, 2.2, { mat });
    } else wall(m, d, a, b, c, e, wallH, 2.2, { mat });
    tower(m, d, a, 0, b, 4.2, wallH + 7 + rnd(6), { ...T, roof: i % 2 ? 'cone' : (o.cornerRoof || 'cone'), roofH: 10 + rnd(5), flag: o.flag });
  }
  // gatehouse
  m.push().translate(0, 0, S);
  archway(m, 0, 0, 0, 6, 5.5, 4, mat, { t: 2.4 });
  m.box(mat, 0, 8.6, 0, 11, 5.2, 4);
  m.pop();
  tower(m, d, -6.5, 0, S + 1, 3, wallH + 6, { ...T, roof: 'cone', roofH: 8 });
  tower(m, d, 6.5, 0, S + 1, 3, wallH + 6, { ...T, roof: 'cone', roofH: 8 });
  if (o.bannerMat) { banner(d, -3.6, 10, S + 2.15, 1.6, 6, o.bannerMat); banner(d, 3.6, 10, S + 2.15, 1.6, 6, o.bannerMat); }
  // keep: stacked terraces rising to the great spire
  const kw = S * 1.05, kh = o.keepH ?? 22;
  m.box(mat, 0, 0, -S * .15, kw, kh, kw * .8);
  m.gable(roofMat, mat, 0, kh, -S * .15, kw, kw * .8, kw * .45, .8);
  for (let i = 0; i < 8; i++) {
    const a = i * 45;
    d.push().translate(0, 0, -S * .15).rotY(a);
    for (let k = 0; k < 2; k++) winPlate(d, d, -kw * .24 + k * kw * .48, 8 + (i % 3) * 3, kw * .4, 1, 2.6, win, { sill: mat });
    d.pop();
  }
  for (const [x, z, r, h] of o.spires || [[0, -S * .15, 5, kh + 26], [-S * .4, -S * .45, 3.4, kh + 15], [S * .4, -S * .45, 3.4, kh + 17], [-S * .42, S * .14, 2.6, kh + 8], [S * .42, S * .14, 2.6, kh + 9]]) {
    tower(m, d, x, 0, z, r, h, { ...T, roof: 'cone', roofH: r * (o.spireK ?? 3.6), over: 1.2, flag: o.flag && h > kh + 20 ? o.flag : undefined });
  }
  if (o.tint) m.resetTint();
}
/** a waterfall ribbon falling from (x,y0,z) to (x,y1,z), facing +z */
export function waterfall(d, x, y0, y1, z, w, tilt = .3, mat = 'waterfall') {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, ya = y0 + (y1 - y0) * a, yb = y0 + (y1 - y0) * b, za = z + tilt * (y0 - ya) * a, zb = z + tilt * (y0 - yb) * b;
    d.quad(mat, [x - w / 2, yb, zb], [x + w / 2, yb, zb], [x + w / 2, ya, za], [x - w / 2, ya, za], { uv: [[0, b * (y0 - y1) * .1], [1, b * (y0 - y1) * .1], [1, a * (y0 - y1) * .1], [0, a * (y0 - y1) * .1]] });
  }
}
export function barrel(m, x, y, z, s = 1) {
  m.lathe('w_planks', x, y, z, [[.3 * s, 0], [.42 * s, .45 * s], [.3 * s, .9 * s]], 10);
  for (const k of [.2, .7]) m.cyl('iron', x, y + k * s, z, .39 * s, .39 * s, .05, 10, { top: false });
  m.disc('w_planks', x, y + .9 * s, z, .3 * s, 10);
}
export function crate(m, x, y, z, s = 1) { m.box('w_planks', x, y, z, s, s, s); }
export function lamp(m, d, fx, x, y, z, h = 3.6, color = '#ffb060', o = {}) {
  m.cyl('iron', x, y, z, .09, .05, h, 6);
  d.box('window_warm', x, y + h, z, .34, .5, .34);
  m.pyramid('iron', x, y + h + .5, z, .5, .5, .3);
  if (o.light !== false) light(fx, x, y + h, z, color, 11, 1.6);
}
export function bench(m, x, y, z, w = 2, mat = 'w_planks') { m.box(mat, x, y + .42, z, w, .08, .5); m.box(mat, x - w * .4, y, z, .1, .42, .4); m.box(mat, x + w * .4, y, z, .1, .42, .4); }
export function table(m, x, y, z, w = 2, dp = 1, h = .85, mat = 'w_medieval') {
  m.box(mat, x, y + h - .08, z, w, .08, dp);
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(mat, x + a * (w / 2 - .12), y, z + b * (dp / 2 - .1), .1, h - .08, .1);
}
export function statue(m, x, y, z, s = 1, mat = 'b_marble', o = {}) {
  // a robed figure on a plinth, built from lathes
  m.box(o.plinth || mat, x, y, z, 1.6 * s, 1.1 * s, 1.6 * s);
  m.box(o.plinth || mat, x, y + 1.1 * s, z, 1.9 * s, .16 * s, 1.9 * s);
  const b = y + 1.26 * s;
  m.lathe(mat, x, b, z, [[.62 * s, 0], [.42 * s, 1 * s], [.3 * s, 1.75 * s], [.38 * s, 2.05 * s], [.14 * s, 2.3 * s]], 10);
  m.sphere(mat, x, b + 2.5 * s, z, .23 * s, 8);
  m.tube(mat, [{ p: [x + .34 * s, b + 2 * s, z], r: .1 * s }, { p: [x + .56 * s, b + 1.56 * s, z + .2 * s], r: .08 * s }, { p: [x + .5 * s, b + (o.raise ? 2.9 : 1.2) * s, z + .24 * s], r: .07 * s }], 6);
  m.tube(mat, [{ p: [x - .34 * s, b + 2 * s, z], r: .1 * s }, { p: [x - .5 * s, b + 1.5 * s, z + .12 * s], r: .08 * s }, { p: [x - .3 * s, b + 1.1 * s, z + .3 * s], r: .07 * s }], 6);
}
export function cypressProp(d, x, y, z, s = 1) {
  d.cyl('bark_oak', x, y, z, .14 * s, .1 * s, 1.4 * s, 5);
  d.lathe('leaf_solid', x, y + .8 * s, z, [[.1 * s, 0], [.7 * s, 1.5 * s], [.62 * s, 3.6 * s], [.02, 7 * s]], 7);
}
export function rockPile(m, x, y, z, r, mat = 'rock_a', count = 4) {
  for (let i = 0; i < count; i++) m.rock(mat, x + rnd(-r, r), y + rnd(0, r * .3), z + rnd(-r, r), r * rnd(.35, .7), n3, .7, 2);
}
