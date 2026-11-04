// Trees, mushrooms, crystals, rocks. Each type gets a detailed `near` mesh and a tiny `far` mesh.
import fs from 'node:fs';
import path from 'node:path';
import { Mesh, V, writeGLB } from './meshkit.mjs';
import { makeNoise, lerp } from './noise.mjs';

const OUT = path.resolve(import.meta.dirname, '../../assets/models/flora');
fs.mkdirSync(OUT, { recursive: true });
const N = makeNoise(5150);
let R = makeNoise(1234);
const r = (a = 1, b) => (b === undefined ? R.rnd() * a : a + R.rnd() * (b - a));
const n3 = (x, y, z) => N.fbm(x + z * .7, y - z * .3, 3);

// a leaf card with soft, canopy-outward normals. COLOR.a = wind weight.
function card(m, mat, c, center, s, wind = 1, tall = 1) {
  const ang = r(Math.PI * 2), tilt = r(-.5, .5);
  const ax = [Math.cos(ang) * s, tilt * s * .5, Math.sin(ang) * s];
  const ay = [Math.sin(ang) * tilt * s, s * tall, -Math.cos(ang) * tilt * s];
  const a = V.sub(V.sub(c, ax), ay), b = V.sub(V.add(c, ax), ay), d = V.add(V.sub(c, ax), ay), e = V.add(V.add(c, ax), ay);
  const out = V.norm(V.add(V.sub(c, center), [0, s * .6, 0]));
  const col = [1, 1, 1, wind];
  m.quad(mat, a, b, e, d, { uv: [[0, 1], [1, 1], [1, 0], [0, 0]], ns: [out, out, out, out], cols: [col, col, col, col] });
}
// distant canopy: three crossed leaf cards per cluster, so far trees keep a ragged leafy outline
function crossCards(m, mat, x, y, z, s, center) {
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI + .3, ax = [Math.cos(a) * s, 0, Math.sin(a) * s];
    const out = V.norm([x - center[0], s * 1.2, z - center[2]]), col = [1, 1, 1, .6];
    m.quad(mat, [x - ax[0], y - s, z - ax[2]], [x + ax[0], y - s, z + ax[2]], [x + ax[0], y + s, z + ax[2]], [x - ax[0], y + s, z - ax[2]], { uv: [[0, 1], [1, 1], [1, 0], [0, 0]], ns: [out, out, out, out], cols: [col, col, col, col] });
  }
}
function blob(m, mat, x, y, z, rad, sq = .8) { m.push(); m.rock(mat, x, y, z, rad, n3, sq, 1); m.pop(); }

function branch(m, bark, start, dir, len, rad, depth, ctx) {
  const pts = [{ p: start, r: rad, c: [1, 1, 1, ctx.w0] }];
  let p = start, d = dir;
  const segs = depth > 1 ? 5 : 3;
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    d = V.norm(V.add(d, [r(-.32, .32) * ctx.wiggle, r(-.12, .25) * ctx.lift, r(-.32, .32) * ctx.wiggle]));
    p = V.add(p, V.mul(d, len / segs));
    pts.push({ p, r: rad * lerp(1, ctx.taper, t), c: [1, 1, 1, lerp(ctx.w0, ctx.w0 + .15, t)] });
  }
  m.tube(bark, pts, depth > 1 ? 7 : 4);
  if (depth <= 0) { ctx.tips.push(p); return; }
  const kids = ctx.kids + (depth > 1 ? 0 : 1);
  for (let k = 0; k < kids; k++) {
    const at = pts[Math.floor(r(1, segs + .99))];
    const nd = V.norm(V.add(V.mul(d, .45), [r(-1, 1), r(-.1, .75), r(-1, 1)]));
    branch(m, bark, at.p, nd, len * r(.5, .72), at.r * .62, depth - 1, { ...ctx, w0: Math.min(1, ctx.w0 + .25) });
  }
}

function broadTree({ h = 9, trunk = .6, bark = 'bark_oak', leaf = 'leaf_oak', leaves = 26, size = 2.4, spread = 1, wiggle = 1, roots = 0, depth = 2, kids = 3, farLeaf = 'far_leaf' }) {
  const m = new Mesh('near'), f = new Mesh('far');
  const ctx = { tips: [], wiggle, lift: 1, taper: .55, w0: 0, kids };
  const base = [0, -.4, 0];
  branch(m, bark, base, V.norm([r(-.1, .1), 1, r(-.1, .1)]), h * .62, trunk, depth, ctx);
  for (let i = 0; i < roots; i++) {
    const a = i / roots * 6.28 + r(.4), s = trunk * (1.6 + r(1));
    const dir = [Math.cos(a), 0, Math.sin(a)];
    m.tube(bark, [{ p: [dir[0] * trunk * .4, h * .1, dir[2] * trunk * .4], r: trunk * .34, c: [1, 1, 1, 0] }, { p: [dir[0] * trunk * .9, h * .03, dir[2] * trunk * .9], r: trunk * .3, c: [1, 1, 1, 0] }, { p: [dir[0] * s, -.2, dir[2] * s], r: trunk * .1, c: [1, 1, 1, 0] }], 5);
  }
  const center = [0, h * .7, 0];
  if (leaves) {
    const tips = ctx.tips;
    for (let i = 0; i < leaves * tips.length; i++) {
      const t = tips[i % tips.length];
      const c = V.add(t, [r(-1, 1) * size * spread, r(-.6, .7) * size, r(-1, 1) * size * spread]);
      card(m, leaf, c, center, size * r(.7, 1.1));
    }
    f.cyl('far_bark', 0, 0, 0, trunk, trunk * .5, h * .7, 5);
    const cardLeaf = farLeaf === 'far_blossom' ? 'leaf_blossom' : farLeaf === 'far_red' ? 'leaf_red' : leaf;
    for (let i = 0; i < 6; i++) { const a = i * 1.1; crossCards(f, cardLeaf, Math.cos(a) * h * .2 * spread, h * (.6 + (i % 3) * .1), Math.sin(a) * h * .2 * spread, h * .26 * Math.min(1.2, spread * .9 + .1), [0, h * .7, 0]); }
  } else {
    f.cyl('far_bark', 0, 0, 0, trunk, trunk * .4, h * .8, 5);
    for (const t of ctx.tips.slice(0, 8)) f.tube('far_bark', [{ p: [0, h * .45, 0], r: trunk * .3 }, { p: t, r: .05 }], 3);
  }
  return [m, f];
}

function pine({ h = 18, trunk = .42, leaf = 'leaf_pine', bark = 'bark_pine', whorls = 24 }) {
  const m = new Mesh('near'), f = new Mesh('far');
  const lean = [r(-.4, .4), r(-.4, .4)];
  const pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push({ p: [lean[0] * t * t, t * h - .3, lean[1] * t * t], r: lerp(trunk, .04, t), c: [1, 1, 1, t * .3] }); }
  m.tube(bark, pts, 7);
  for (let w = 0; w < whorls; w++) {
    const t = .12 + w / whorls * .88;
    const y = t * h, len = lerp(h * .3, h * .035, Math.pow(t, 1.05)), cnt = t > .8 ? 4 : 6;
    const off = r(6.28);
    for (let i = 0; i < cnt; i++) {
      const a = off + i / cnt * 6.28 + r(-.25, .25), l = len * r(.8, 1.15), wd = l * .9;
      const dir = [Math.cos(a), 0, Math.sin(a)], side = [-dir[2] * wd, 0, dir[0] * wd];
      const c0 = [lean[0] * t * t, y, lean[1] * t * t], droop = l * r(.3, .5);
      const c1 = V.add(c0, [dir[0] * l * .55, -droop * .25, dir[2] * l * .55]);
      const c2 = V.add(c0, [dir[0] * l, -droop, dir[2] * l]);
      const up = V.norm([dir[0] * .3, 1, dir[2] * .3]);
      const q0 = [1, 1, 1, .25], q1 = [1, 1, 1, .7], q2 = [1, 1, 1, 1];
      const A = V.sub(c0, V.mul(side, .3)), B = V.add(c0, V.mul(side, .3)), C = V.sub(c1, V.mul(side, .5)), D = V.add(c1, V.mul(side, .5));
      const E = V.sub(c2, V.mul(side, .3)), G = V.add(c2, V.mul(side, .3));
      m.quad(leaf, A, B, D, C, { uv: [[.2, .05], [.8, .05], [1, .55], [0, .55]], ns: [up, up, up, up], cols: [q0, q0, q1, q1] });
      m.quad(leaf, C, D, G, E, { uv: [[0, .55], [1, .55], [.8, 1], [.2, 1]], ns: [up, up, up, up], cols: [q1, q1, q2, q2] });
    }
  }
  f.cyl('far_bark', 0, 0, 0, trunk, .1, h * .3, 4);
  for (let i = 0; i < 4; i++) { const t = i / 4; f.cyl(farLeafPine, 0, h * (.12 + t * .66), 0, h * lerp(.22, .08, t), 0, h * .34, 7, { top: false }); }
  return [m, f];
}
const farLeafPine = 'far_pine';

function cypress() {
  const m = new Mesh('near'), f = new Mesh('far');
  const h = 13;
  m.cyl('bark_oak', 0, -.3, 0, .24, .08, h * .9, 6);
  for (let i = 0; i < 120; i++) {
    const t = Math.pow(r(1), .8), y = .08 + t * .9, rad = Math.sin(Math.pow(y, .75) * Math.PI) * h * .1 + .1, a = r(6.28);
    card(m, 'leaf_cypress', [Math.cos(a) * rad * r(.3, 1), y * h, Math.sin(a) * rad * r(.3, 1)], [0, y * h, 0], r(.7, 1.3), .6, 1.5);
  }
  f.lathe('far_cypress', 0, 0, 0, [[.1, 0], [h * .1, h * .25], [h * .08, h * .6], [.02, h]], 6);
  return [m, f];
}
function palm() {
  const m = new Mesh('near'), f = new Mesh('far');
  const h = 11, c = [1.6, 0], pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push({ p: [c[0] * t * t, t * h - .3, 0], r: lerp(.3, .16, t), c: [1, 1, 1, t * .25] }); }
  m.tube('bark_palm', pts, 7);
  const top = pts[8].p;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.28 + r(.3), l = r(3.8, 5.4), rise = r(.5, 1.4), dir = [Math.cos(a), 0, Math.sin(a)], side = [-dir[2], 0, dir[0]], segs = 5;
    let prev = null;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, c2 = V.add(top, [dir[0] * l * t, rise * Math.sin(t * 2.3) - t * t * 2.4, dir[2] * l * t]), w = .75 * Math.sin((t * .85 + .12) * Math.PI) + .1;
      const L = V.sub(c2, V.mul(side, w)), Rr = V.add(c2, V.mul(side, w));
      if (prev) { const u = [0, 1, 0], k = [1, 1, 1, t]; m.quad('leaf_palm', prev[0], prev[1], Rr, L, { uv: [[0, (s - 1) / segs], [1, (s - 1) / segs], [1, t], [0, t]], ns: [u, u, u, u], cols: [k, k, k, k] }); }
      prev = [L, Rr];
    }
  }
  f.cyl('far_bark', 0, 0, 0, .3, .15, h, 4);
  blob(f, 'far_leaf', top[0], top[1], top[2], 3, .35);
  return [m, f];
}
function willow() {
  const [m, f] = broadTree({ h: 8, trunk: .75, leaf: 'leaf_willow', leaves: 0, wiggle: 1.5, roots: 5, depth: 2, kids: 3 });
  const center = [0, 6, 0];
  for (let i = 0; i < 48; i++) {
    const a = r(6.28), rad = r(1, 6), y = r(4.5, 8.4), L = r(3, 5.5), w = r(.6, 1.1), dir = [Math.sin(a) * w, 0, -Math.cos(a) * w];
    const base = [Math.cos(a) * rad, y, Math.sin(a) * rad], bot = V.add(base, [0, -L, 0]), out = V.norm(V.sub(base, center));
    const k0 = [1, 1, 1, .3], k1 = [1, 1, 1, 1];
    m.quad('leaf_willow', V.sub(bot, dir), V.add(bot, dir), V.add(base, dir), V.sub(base, dir), { uv: [[0, 1], [1, 1], [1, 0], [0, 0]], ns: [out, out, out, out], cols: [k1, k1, k0, k0] });
  }
  blob(f, 'far_leaf', 0, 6, 0, 5.5, .8);
  return [m, f];
}
function mushroom() {
  const m = new Mesh('near'), f = new Mesh('far');
  const h = 5.5, cap = 3.1, lean = .3;
  const stem = (x, z, s, ptTint) => {
    m.tint(1, .95, .85).lathe('mush_stem', x, -.2, z, [[.8 * s, 0], [.5 * s, .5 * s], [.38 * s, h * s * .5], [.42 * s, h * s]], 12);
    const top = h * s;
    const spots = (px, pz) => (Math.sin(px * 3.1) * Math.sin(pz * 3.4) > .45 ? 1 : 0);
    const prof = [[.5 * s, top - .15 * s], [cap * s, top + .1 * s], [cap * s * 1.02, top + .5 * s], [cap * s * .75, top + 1.5 * s], [cap * s * .35, top + 2.05 * s], [.02, top + 2.2 * s]];
    const g = m.group('mush_cap');
    const c0 = g.col.length;
    m.tint(ptTint[0], ptTint[1], ptTint[2]).lathe('mush_cap', x, 0, z, prof, 20);
    for (let i = c0, q = 0; i < g.col.length; i += 4, q++) {
      const pi = (i / 4) * 3, px = g.pos[pi], pz = g.pos[pi + 2], py = g.pos[pi + 1];
      if (Math.sin(px * 2.6 / s + py * 1.4 / s) * Math.sin(pz * 2.9 / s - py / s) > .42) { g.col[i] = 1; g.col[i + 1] = .97; g.col[i + 2] = .9; g.col[i + 3] = 1; }
    }
    m.resetTint();
    // gill glow under the cap
    m.disc('mush_glow', x, top + .02, z, cap * s * .95, 20, true);
  };
  stem(0, 0, 1, [.95, .12, .1]);
  stem(2.6, 1.4, .55, [.95, .55, .1]);
  stem(-2.2, 1.8, .42, [.8, .2, .9]);
  f.cyl('far_bark', 0, 0, 0, .6, .4, h, 5);
  f.lathe('mush_cap', 0, 0, 0, [[.4, h], [cap, h + .4], [cap * .4, h + 1.9], [.02, h + 2.2]], 8);
  return [m, f];
}
function crystal() {
  const m = new Mesh('near'), f = new Mesh('far');
  const shards = 9;
  for (let i = 0; i < shards; i++) {
    const a = i / shards * 6.28 + r(.5), o = i ? r(.6, 2.2) : 0, H = i ? r(2, 5.5) : 8, w = H * r(.13, .2), tilt = i ? r(8, 26) : 2;
    m.push(); m.translate(Math.cos(a) * o, -.3, Math.sin(a) * o); m.rotY(r(360)); m.rotZ(tilt);
    m.cyl('crystal', 0, 0, 0, w, w * .82, H * .78, 6, { top: false });
    m.cyl('crystal', 0, H * .78, 0, w * .82, 0, H * .22, 6, { top: false });
    m.pop();
  }
  f.cyl('crystal', 0, 0, 0, 1.3, 0, 8, 5, { top: false });
  return [m, f];
}
function shard() {
  const m = new Mesh('near'), f = new Mesh('far');
  for (let i = 0; i < 5; i++) {
    m.push(); m.translate(r(-1.5, 1.5), -.4, r(-1.5, 1.5)); m.rotZ(r(-25, 25)); m.rotX(r(-20, 20)); m.scale(r(.6, 1.5), r(1, 3), r(.6, 1.5));
    m.rock('rock_dark', 0, 1, 0, 1, n3, 1.6, 1);
    m.pop();
  }
  blob(f, 'rock_dark', 0, 1.5, 0, 2.5, 1.2);
  return [m, f];
}
function lightspire() {
  const m = new Mesh('near'), f = new Mesh('far');
  const h = 28;
  m.lathe('rock_dark', 0, -.4, 0, [[2.4, 0], [1.4, h * .15], [.8, h * .45], [.34, h * .75], [.04, h]], 7);
  for (let i = 0; i < 130; i++) {
    const t = r(1), y = t * t * h, a = r(6.28), rad = lerp(2.3, .1, Math.pow(t, .7)) * 1.03, s = r(.1, .24);
    m.box('glow_gold', Math.cos(a) * rad, y, Math.sin(a) * rad, s, s * 1.6, s);
  }
  f.cyl('rock_dark', 0, 0, 0, 2.2, 0, h, 5, { top: false });
  for (let i = 0; i < 18; i++) { const t = r(1), y = t * h, rad = (1 - t) * 2.3; f.box('glow_gold', Math.cos(i) * rad, y, Math.sin(i) * rad, .5, .8, .5); }
  return [m, f];
}
function starlamp() {
  const m = new Mesh('near'), f = new Mesh('far');
  m.cyl('bark_oak', 0, -.2, 0, .1, .07, 3.4, 6);
  const c = [0, 4.1, 0], pts = 5, R1 = 1.05, R2 = .42, d = .22;
  for (let i = 0; i < pts * 2; i++) {
    const a0 = i / (pts * 2) * 6.28 + 1.57, a1 = (i + 1) / (pts * 2) * 6.28 + 1.57, r0 = i % 2 ? R2 : R1, r1 = i % 2 ? R1 : R2;
    const P = [Math.cos(a0) * r0, 4.1 + Math.sin(a0) * r0, 0], Q = [Math.cos(a1) * r1, 4.1 + Math.sin(a1) * r1, 0];
    m.tri('star_glow', [0, 4.1, d], P, Q); m.tri('star_glow', [0, 4.1, -d], Q, P);
  }
  f.box('star_glow', 0, 3.4, 0, 1.4, 1.4, .2);
  return [m, f];
}
function boulder() {
  const m = new Mesh('near'), f = new Mesh('far');
  m.uvScale = .25;
  m.rock('rock_a', 0, .6, 0, 2.4, n3, .75, 3);
  m.rock('rock_a', 2.2, .1, 1.2, 1.2, n3, .7, 2);
  m.rock('rock_a', -1.8, 0, -1, .8, n3, .7, 2);
  blob(f, 'rock_a', 0, .6, 0, 2.6, .75);
  return [m, f];
}
function bush(leaf, size = 1.8, count = 40, h = 1.6) {
  const m = new Mesh('near'), f = new Mesh('far');
  for (let i = 0; i < 6; i++) m.tube('bark_oak', [{ p: [0, -.1, 0], r: .06, c: [1, 1, 1, 0] }, { p: [r(-size, size) * .8, h * r(.5, 1), r(-size, size) * .8], r: .02, c: [1, 1, 1, .4] }], 3);
  for (let i = 0; i < count; i++) card(m, leaf, [r(-size, size), r(.2, h), r(-size, size)], [0, 0, 0], r(.7, 1.05));
  blob(f, 'far_leaf', 0, h * .5, 0, size * 1.1, .6);
  return [m, f];
}

const TYPES = {
  pine: () => pine({ h: 19 }),
  oak: () => broadTree({ h: 12, trunk: .62, leaves: 26, size: 2.6, wiggle: .9, spread: 1.15, roots: 4 }),
  gnarl: () => broadTree({ h: 15, trunk: 1.15, leaves: 16, size: 3, wiggle: 1.5, spread: 1.3, roots: 7, kids: 3, leaf: 'leaf_oak' }),
  dead: () => broadTree({ h: 9, trunk: .42, leaves: 0, wiggle: 1.5, roots: 3, depth: 2, kids: 3, bark: 'bark_dead' }),
  twist: () => broadTree({ h: 11, trunk: .7, leaves: 0, wiggle: 2.1, roots: 6, depth: 3, kids: 2, bark: 'bark_dead' }),
  cypress,
  palm,
  olive: () => broadTree({ h: 6, trunk: .42, leaf: 'leaf_olive', leaves: 26, size: 1.8, wiggle: 1.6, spread: 1.1, roots: 3 }),
  willow,
  blossom: () => broadTree({ h: 8, trunk: .36, leaf: 'leaf_blossom', leaves: 30, size: 2.1, wiggle: 1.3, spread: 1.2, roots: 2, farLeaf: 'far_blossom' }),
  appletree: () => {
    const [m, f] = broadTree({ h: 7, trunk: .4, leaf: 'leaf_oak', leaves: 26, size: 2, wiggle: 1.3, spread: 1.1 });
    for (let i = 0; i < 40; i++) { const a = r(6.28), rad = r(1, 3.6); m.sphere('apple', Math.cos(a) * rad, r(4, 7), Math.sin(a) * rad, .13, 6); }
    return [m, f];
  },
  redtree: () => broadTree({ h: 12, trunk: .5, leaf: 'leaf_red', leaves: 24, size: 2.4, wiggle: 1.1, spread: 1, roots: 3, farLeaf: 'far_red' }),
  mushroom, crystal, shard, lightspire, star: starlamp, boulder,
  redbush: () => bush('leaf_red', 1.9, 36, 1.4),
  desertbush: () => bush('leaf_blossom', 1.2, 22, 1),
};

for (const [name, fn] of Object.entries(TYPES)) {
  R = makeNoise(name.length * 131 + name.charCodeAt(0) * 7 + 1);
  const [near, far] = fn();
  writeGLB(path.join(OUT, name + '.glb'), [{ name: 'near', mesh: near }, { name: 'far', mesh: far }]);
  console.log(name.padEnd(12), 'near', near.count(), 'far', far.count());
}
