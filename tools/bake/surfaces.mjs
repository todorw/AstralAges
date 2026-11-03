// Ground, wall, roof, wood and bark textures built the way Evernight builds its texture set
// (src/art/textures.ts): colour ramps over fbm, worley cells and coursed layouts, dark joints,
// punchy contrast and texel grain. bake_designed_tex.mjs writes them over the photographs.
import * as K from './texkit.mjs';

const MOSS = K.ramp([0x0a1a06, 0x284a0c, 0x5a8810, 0xa4c41e, 0xe0e85c]);

/** blotchy fbm pushed through a colour ramp: the base of most natural surfaces */
function mottle(seed, stops, o = {}, extra) {
  const R = K.ramp(stops), f = o.f ?? 4;
  const fx = Math.max(1, Math.round(f * (o.sx ?? 1))), fy = Math.max(1, Math.round(f * (o.sy ?? 1)));
  const fine = o.fine ?? .3, con = o.con ?? 2.6;
  return (u, v, x, y) => {
    const a = K.tfbm(u, v, fx, fy, o.oct ?? 5, seed, o.gain ?? .55), b = K.tfbm(u, v, fx * 8, fy * 8, 2, seed + 101);
    const k = K.punch(a * (1 - fine) + b * fine, con);
    const px = { c: R(k), h: k, r: o.rough ?? .92 };
    if (extra) extra(px, u, v, x, y, k);
    px.c = K.scale(px.c, K.grain(x, y, seed + 7, o.grain ?? .2));
    return px;
  };
}

function grassTex(seed, stops) {
  const R = K.ramp(stops);
  return (u, v, x, y) => {
    const a = K.tfbm(u, v, 4, 4, 4, seed), blades = K.tfbm(u, v, 24, 24, 2, seed + 1), tuft = K.tridge(u, v, 12, 12, 2, seed + 2);
    const k = K.punch(a * .5 + blades * .3 + tuft * .2, 2.8);
    let c = R(k);
    const s = K.hash2(x >> 1, y >> 1, seed + 3);
    if (s > .97) c = K.scale(c, 1.55); else if (s < .05) c = K.scale(c, .55);
    return { c: K.scale(c, K.grain(x, y, seed + 4, .24)), h: k * .5 + blades * .5, r: .95 };
  };
}

/** scattered leaves, or straws and needles when o.straw gives a width */
function scatter(seed, pal, count, size, o = {}) {
  return (st) => {
    const rnd = K.mulberry32(seed);
    for (let i = 0; i < count; i++) {
      const c = K.hex(pal[(rnd() * pal.length) | 0]), k = .65 + rnd() * .6, s = size[0] + rnd() * (size[1] - size[0]);
      if (o.straw) {
        const a = rnd() * K.TAU, u = rnd(), v = rnd();
        st.stroke(u, v, u + Math.cos(a) * s, v + Math.sin(a) * s, o.straw, K.scale(c, k), .7, .55 + rnd() * .2);
      } else st.leaf(rnd(), rnd(), s, s * (.45 + rnd() * .25), rnd() * K.TAU, K.scale(c, k), .5, .6 + i / count * .3);
    }
  };
}

function rockTex(seed, stops, sx, sy, extra) {
  const R = K.ramp(stops), fx = Math.max(1, Math.round(4 * sx)), fy = Math.max(1, Math.round(4 * sy));
  return (u, v, x, y) => {
    const w1 = K.tfbm(u, v, 3, 3, 3, seed) - .5;
    const base = K.tfbm(u + w1 * .1, v, fx, fy, 5, seed + 1, .6);
    const rid = K.tridge(u, v + w1 * .1, fx, fy, 4, seed + 2);
    const fine = K.tfbm(u, v, 40, 40, 2, seed + 3);
    const crack = K.sstep(.86, .97, K.tridge(u + w1 * .2, v - w1 * .2, Math.max(2, fx >> 1), Math.max(2, fy >> 1), 3, seed + 4));
    const k = K.punch(base * .55 + (1 - rid) * .3 + fine * .25 - .05, 2.6);
    const px = { c: K.scale(R(k), 1 - crack * .7), h: base * .6 + (1 - rid) * .4 - crack * .4, r: .9 };
    if (extra) extra(px, u, v, x, y, k);
    px.c = K.scale(px.c, K.grain(x, y, seed + 5, .22));
    return px;
  };
}

/** coursed stone with dark joints; moss grows in patches and in the joints */
function stoneWall(seed, stops, moss, rows, cols, jit, o = {}) {
  const R = K.ramp(stops), M = K.ramp([0x1a2406, 0x4a5a0c, 0x8a9a18, 0xc4c832, 0xf0ec70]);
  const lay = K.makeBrick(rows, cols, seed, jit), j = o.joint ?? .02, warp = o.warp ?? .03;
  return (u, v, x, y) => {
    const w1 = K.tfbm(u, v, 5, 5, 2, seed + 1) - .5, w2 = K.tfbm(u, v, 5, 5, 2, seed + 2) - .5;
    lay(u + w1 * warp, v + w2 * warp);
    const mortar = K.sstep(j * .2, j, K.B.edge), bevel = K.sstep(0, j * 2.5, K.B.edge);
    const blot = K.tfbm(u, v, 10, 10, 4, seed + 3, .6), fine = K.tfbm(u, v, 48, 48, 2, seed + 4);
    let c = R(K.punch(.2 + K.B.id * .36 + bevel * .16 + (blot - .5) * 1.0 + (fine - .5) * .4 + (.5 - K.B.ly) * .14, 1.4));
    if (moss > 0) {
      const mm = K.tfbm(u, v, 3, 3, 4, seed + 20, .6) * .6 + K.tfbm(u, v, 22, 22, 2, seed + 21) * .4;
      const amt = Math.max(K.sstep(.46, .6, mm) * moss, (1 - mortar) * moss * .7);
      if (amt > 0) c = K.over(c, M(K.punch(fine * .55 + blot * .45 + K.B.id * .2 - .1, 3.2)), amt * .9);
    }
    c = K.scale(c, K.mix(o.mortar ?? .1, 1, mortar));
    if (K.hash2(x >> 1, y >> 1, seed + 30) > .985) c = K.scale(c, 1.35);
    return { c: K.scale(c, K.grain(x, y, seed + 31, .22)), h: bevel * .7 + fine * .1 + blot * .1, r: K.mix(1, .86, mortar) };
  };
}

/** laid brick with ragged edges and a mortar colour (dark joints when none is given) */
function brick(seed, stops, nRows, cols, o = {}) {
  const R = K.ramp(stops);
  const rows = Array.from({ length: nRows }, (_, i) => 1 + (K.hash2(i, 3, seed) - .5) * .12);
  const lay = K.makeBrick(rows, cols, seed, o.jit ?? .08), j = o.joint ?? .006;
  const mc = o.mortar !== undefined ? K.hex(o.mortar) : null;
  return (u, v, x, y) => {
    const w = (K.tfbm(u, v, 6, 6, 2, seed + 1) - .5) * .004;
    lay(u + w, v - w);
    const fine = K.tfbm(u, v, 64, 64, 2, seed + 4), blot = K.tfbm(u, v, 12, 12, 3, seed + 3, .6);
    const e = K.B.edge + (K.tfbm(u, v, 40, 40, 2, seed + 2) - .5) * j * .9;
    const m = K.sstep(j * .35, j, e), bevel = K.sstep(0, j * 2.5, e);
    let c = R(K.punch(.25 + K.B.id * .4 + (blot - .5) * .7 + (fine - .5) * .35 + bevel * .1 + (.5 - K.B.ly) * .1, 1.4));
    if (o.soot) c = K.scale(c, K.mix(1 - o.soot, 1, K.sstep(.3, .62, K.tfbm(u, v, 10, 1, 3, seed + 5))));
    const joint = mc ? K.scale(mc, .75 + fine * .45) : K.scale(c, .1);
    c = K.over(joint, c, m);
    return { c: K.scale(c, K.grain(x, y, seed + 31, .18)), h: bevel * .8 + fine * .08, r: K.mix(1, .88, m) };
  };
}

/** rounded rubble stones bedded in mortar */
function rubble(seed, stops, n, mortar) {
  const R = K.ramp(stops), mc = K.hex(mortar);
  return (u, v, x, y) => {
    const wu = u + (K.tfbm(u, v, 4, 4, 2, seed) - .5) * .05, wv = v + (K.tfbm(u, v, 4, 4, 2, seed + 1) - .5) * .05;
    K.tworley(wu, wv, n, Math.round(n * 1.5), seed + 2, .9);
    const e = K.W.f2 - K.W.f1, gap = K.sstep(.05, .15, e), dome = K.sstep(0, .5, e);
    const blot = K.tfbm(u, v, 10, 10, 3, seed + 3), fine = K.tfbm(u, v, 48, 48, 2, seed + 4);
    let c = R(K.punch(.3 + K.W.id * .22 + dome * .22 + (blot - .5) * .6 + (fine - .5) * .35 + (K.W.dx + K.W.dy) * .2, 1.4));
    c = K.over(K.scale(mc, .45 + fine * .4), c, gap);
    return { c: K.scale(c, K.grain(x, y, seed + 5, .2)), h: dome * .8 + fine * .1, r: K.mix(1, .85, gap) };
  };
}

/** overlapping shingles: shadowed under the course above, a bright lip at the bottom edge */
function shingles(seed, stops, rows, cols, jit, o = {}) {
  const R = K.ramp(stops), lay = K.makeBrick(Array(rows).fill(1), cols, seed, jit);
  return (u, v, x, y) => {
    lay(u, v);
    const blot = K.tfbm(u, v, 10, 10, 3, seed + 2);
    let c = R(K.punch(.18 + K.B.id * .34 + K.B.ly * .26 + (blot - .5) * .7, 1.5));
    const under = K.mix(.3, 1, K.sstep(0, .2, K.B.ly)), lip = K.B.ly > .86 ? 1.35 : 1;
    const side = Math.min(K.B.lx, 1 - K.B.lx) < .05 ? .35 : 1;
    const barrel = o.barrel ? .7 + .4 * Math.sin(K.B.lx * Math.PI) : 1;
    c = K.scale(c, under * lip * side * barrel);
    const moss = K.sstep(.62, .75, K.tfbm(u, v, 4, 4, 4, seed + 3)) * (o.moss ?? 1);
    if (moss > 0) c = K.over(c, [.16, .3, .08], moss * .55);
    return { c: K.scale(c, K.grain(x, y, seed + 4, .22)), h: K.B.ly * .6 + (side < 1 ? 0 : .2) + barrel * .2, r: .9 };
  };
}

function thatchTex(seed, stops, bands) {
  const R = K.ramp(stops);
  return (u, v, x, y) => {
    const jit = K.tnoise(u * 32, 0, 32, 1, seed) * .16, bv = K.fract(v * bands + jit);
    const strand = K.tfbm(u, v, 56, 3, 3, seed + 1, .6), clump = K.tfbm(u, v, 7, 5, 3, seed + 2);
    const c = R(K.punch(strand * .65 + clump * .35, 3));
    // each course is shadowed where the one above overhangs it and frays bright at its lower edge
    const shade = K.mix(.35, 1, K.sstep(0, .22, bv)) * K.mix(1, 1.25, K.sstep(.75, 1, bv));
    return { c: K.scale(c, shade * K.grain(x, y, seed + 3, .26)), h: bv * .5 + strand * .4, r: .95 };
  };
}

/** planks with grain, knots, seams and nails; vertical unless o.horizontal */
function wood(seed, stops, planks, o = {}) {
  const R = K.ramp(stops);
  return (pu, pv, x, y) => {
    const u = o.horizontal ? pv : pu, v = o.horizontal ? pu : pv;
    const pid = Math.floor(u * planks), lu = u * planks - pid, ps = seed + pid * 31;
    const wob = (K.tfbm(u, v, 4, 3, 2, ps) - .5) * .2 / planks;
    const gr = K.tfbm(u + wob, v, planks * 12, 2, 3, ps + 1, .6), wave = K.tfbm(u + wob, v, planks * 3, 3, 3, ps + 2);
    K.tworley(u, v, planks, 3, ps + 3, .8);
    const knot = K.W.f1 < .16 && K.W.id > .55 ? .55 + .45 * Math.sin(K.W.f1 * 110) : 1;
    const tone = (K.hash2(pid, 3, seed) - .5) * .3;
    let c = K.scale(R(K.punch(gr * .6 + wave * .4 + tone, 2.8)), knot);
    const joint = K.hash2(pid, 9, seed), dj = Math.abs(v - joint);
    const seam = Math.min(lu, 1 - lu) < .05 || dj < .005 ? .18 : 1;
    const nail = o.nails && Math.abs(dj - .03) < .008 && Math.abs(lu - .5) > .25 && Math.abs(lu - .5) < .36 ? .3 : 1;
    c = K.scale(c, seam * nail);
    if (K.hash2(x >> 1, y >> 1, seed + 40) > .98) c = K.scale(c, 1.3);
    return { c: K.scale(c, K.grain(x, y, seed + 41, .2)), h: seam < 1 ? 0 : .5 + gr * .3 + wave * .2, r: .85 };
  };
}

function barkTex(seed, stops, o = {}) {
  const R = K.ramp(stops), sh = o.shear ?? 0, fx = o.fx ?? 9;
  return (u, v, x, y) => {
    const w = K.tfbm(u, v, 3, 2, 3, seed) - .5, us = u + v * sh;
    const rid = K.tridge(us + w * .12, v, fx, 2, 4, seed + 1), deep = K.tfbm(us + w * .2, v, 5, 2, 3, seed + 2);
    const fine = K.tfbm(u, v, 48, 12, 2, seed + 3);
    let c = R(K.punch(rid * .6 + deep * .25 + fine * .25 - .08, 2.7));
    if (o.moss) {
      const amt = K.sstep(.55, .7, K.tfbm(u, v, 2, 3, 4, seed + 5)) * o.moss;
      if (amt > 0) c = K.over(c, MOSS(K.punch(fine * .6 + rid * .4, 2.6)), amt * (.4 + rid * .6));
    }
    return { c: K.scale(c, K.grain(x, y, seed + 4, .24)), h: rid * .7 + deep * .3, r: .95 };
  };
}

const courses = (n, seed, lo, hi) => Array.from({ length: n }, (_, i) => lo + K.hash2(i, 1, seed) * (hi - lo));

/** bake(folder, paint, opts) is the writer from bake_designed_tex.mjs */
export function bakeSurfaces(bake) {
  const D = { flip: true, match: true };
  // ground under a region tint wants the gentlest texture; rock and walls keep more bite
  const G = { ...D, soften: .55 }, Rk = { ...D, soften: .75 }, Wl = { ...D, soften: .85 };

  // ---- terrain ground (one tile is about 4.5 m; cliffs sample the rock layers at about 19 m) ----
  bake('t_grass', grassTex(101, [0x0a1c08, 0x173810, 0x2e5c18, 0x5a8a22, 0x9cc040]), G);
  bake('t_forest', mottle(171, [0x0a0804, 0x1e1a0c, 0x34321a, 0x52522a, 0x7a7a40], { f: 5, con: 2.6, fine: .35, grain: .22 }, (px, u, v) => {
    const amt = K.sstep(.56, .68, K.tfbm(u, v, 3, 3, 4, 172, .6)) * .5;
    if (amt > 0) { px.c = K.over(px.c, MOSS(K.punch(K.tfbm(u, v, 24, 24, 2, 173), 2.4)), amt); px.h += amt * .3; }
  }), { ...G, stamp: (st) => {
    scatter(174, [0x3a2208, 0x5a3410, 0x6a4a1c, 0x2a1a08], 1400, [.012, .03], { straw: .0035 })(st);
    scatter(175, [0xb04a10, 0xd87a18, 0xe8a424, 0x9a1a0a, 0xf0c848], 220, [.008, .016])(st);
  } });
  bake('t_leaves', mottle(301, [0x0c0603, 0x1e1006, 0x3a200c, 0x5a3412], { f: 5, con: 2.4, grain: .25 }),
    { ...G, stamp: scatter(302, [0x7a240a, 0xb04a10, 0xd87a18, 0xe8a424, 0x5a2c10, 0x9a1a0a, 0xf0c848, 0x8a5a1a], 1100, [.012, .03]) });
  bake('t_dirt', mottle(131, [0x160c06, 0x38220f, 0x684620, 0x987234, 0xc8a658], { f: 4, con: 2.9, fine: .35, grain: .24 }, (px, u, v) => {
    K.tworley(u, v, 14, 14, 132);
    if (K.W.f1 < .1 + K.W.id * .14) { px.c = K.scale(px.c, K.W.id > .5 ? 1.5 : .5); px.h += K.W.id > .5 ? .35 : -.1; }
  }), G);
  bake('t_beach', mottle(141, [0x5e4e30, 0x988254, 0xc6b484, 0xe6dab0, 0xfaf2d0], { f: 4, con: 2.2, fine: .45, grain: .22 }, (px, u, v) => {
    const rip = Math.sin((v + K.tfbm(u, v, 3, 3, 3, 142) * .25) * K.TAU * 9);
    px.c = K.scale(px.c, 1 + rip * .1); px.h = px.h * .4 + rip * .3;
  }), G);
  bake('t_desert', mottle(145, [0x3a1c10, 0x7a3e24, 0xa86440, 0xcc8c5c, 0xe8b886], { f: 3, con: 2.0, fine: .4, grain: .18 }, (px, u, v) => {
    const s = Math.sin((v + K.tfbm(u, v, 2, 2, 3, 146) * .35) * K.TAU * 6), rip = s > 0 ? s : s * .45;
    px.c = K.scale(px.c, 1 + rip * .16); px.h = px.h * .3 + rip * .5;
  }), G);
  bake('t_snow', mottle(151, [0x5e76b4, 0x9cb2dc, 0xd4e2f6, 0xf6faff, 0xffffff], { f: 3, con: 1.5, fine: .2, grain: .1, rough: .7 }, (px, u, v, x, y) => {
    if (K.hash2(x, y, 152) > .985) px.c = [1, 1, 1];
    px.h = px.h * .5 + K.tfbm(u, v, 2, 5, 3, 153) * .5;
  }), D);
  bake('t_rock', rockTex(221, [0x100e0b, 0x38332a, 0x686050, 0x988e76, 0xc6bea2], 2, 2), Rk);
  bake('t_darkrock', rockTex(241, [0x030405, 0x0e1214, 0x1e2428, 0x343c40, 0x5a6266], 2.5, 2.5), Rk);
  bake('t_mossrock', rockTex(251, [0x14140f, 0x3a3a30, 0x66665a, 0x929284, 0xc0c0b0], 1, 1, (px, u, v) => {
    const mm = K.tfbm(u, v, 3, 3, 4, 252, .6) * .6 + K.tfbm(u, v, 22, 22, 2, 253) * .4;
    let amt = K.sstep(.46, .6, mm);
    K.tworley(u, v, 18, 18, 254);
    if (K.W.f1 < .2 && K.W.id > .6) amt = Math.max(amt, .8);
    if (amt > 0) { px.c = K.over(px.c, MOSS(K.punch(K.tfbm(u, v, 30, 30, 2, 255) * .7 + K.W.id * .3, 2.6)), amt * .9); px.h += amt * .15; }
  }), Rk);
  bake('t_redstone', rockTex(231, [0x080503, 0x28180c, 0x583a1c, 0x88622e, 0xb88e50], .75, 4, (px, u, v) => {
    const b = Math.sin((v + K.tfbm(u, v, 2, 2, 3, 232) * .15) * K.TAU * 7);
    px.c = K.scale(px.c, 1 + b * .12); px.h += b * .1;
  }), Rk);
  bake('t_moon', mottle(181, [0x2a2a2c, 0x4a4a4e, 0x6e6e72, 0x96969a, 0xc4c4c8], { f: 4, con: 2.0, fine: .45, grain: .16 }, (px, u, v) => {
    px.h *= .3;
    for (const [n, s, p] of [[5, 182, .55], [11, 183, .5], [23, 184, .4]]) {
      K.tworley(u, v, n, n, s, .8);
      if (K.W.id < p) continue;
      const rr = .22 + (K.W.id - p) / (1 - p) * .2, f = K.W.f1;
      if (f < rr) { const t = f / rr; px.c = K.scale(px.c, .78 + t * t * .2); px.h -= (1 - t * t) * .5; }
      else if (f < rr + .08) { const t = (f - rr) / .08; px.c = K.scale(px.c, 1.25 - t * .25); px.h += (1 - t) * .3; }
    }
  }), G);
  bake('t_burnt', mottle(191, [0x040302, 0x100c08, 0x241c14, 0x40362a, 0x6a6052], { f: 5, con: 2.6, fine: .35, grain: .24 }, (px, u, v) => {
    px.c = K.over(px.c, [.42, .4, .38], K.sstep(.58, .7, K.tfbm(u, v, 4, 4, 4, 192)) * .6);
  }), { ...G, stamp: (st) => {
    scatter(193, [0x6a4a1c, 0x8a6428, 0x4a3210, 0x9a7a3a], 900, [.015, .045], { straw: .0035 })(st);
    scatter(194, [0x050403, 0x0e0a08], 160, [.02, .05], { straw: .005 })(st);
  } });
  bake('t_mud', mottle(161, [0x060805, 0x15180b, 0x2a2c14, 0x464822, 0x6c7a3c], { f: 4, con: 2.8, fine: .35, grain: .24 }, (px, u, v) => {
    K.tworley(u + (K.tfbm(u, v, 4, 4, 2, 162) - .5) * .15, v, 6, 6, 163);
    const f = K.W.f1, rim = K.sstep(.32, .26, f) * K.sstep(.18, .26, f), pool = K.sstep(.26, .1, f);
    px.c = K.scale(px.c, 1 + rim * .9 - pool * .45); px.h = px.h * .4 + rim * .4 - pool * .3; px.r = K.mix(.9, .35, pool);
  }), G);
  {
    const R = K.ramp([0x1a0e06, 0x4a2c14, 0x7a5028, 0xa47a44, 0xcaa46a]);
    bake('t_cracked', (u, v, x, y) => {
      const wu = u + (K.tfbm(u, v, 4, 4, 2, 301) - .5) * .06, wv = v + (K.tfbm(u, v, 4, 4, 2, 302) - .5) * .06;
      K.tworley(wu, wv, 7, 7, 303, .9);
      const e = K.W.f2 - K.W.f1, id = K.W.id, crack = K.sstep(.015, .06, e), curl = K.sstep(.03, .07, e) * (1 - K.sstep(.07, .16, e));
      K.tworley(wu, wv, 19, 19, 304);
      const sub = K.sstep(.01, .04, K.W.f2 - K.W.f1);
      const blot = K.tfbm(u, v, 10, 10, 3, 305), fine = K.tfbm(u, v, 48, 48, 2, 306);
      const c = R(K.punch(.35 + id * .3 + (blot - .5) * .8 + (fine - .5) * .35 + curl * .2, 1.6));
      return { c: K.scale(c, K.mix(.12, 1, crack) * K.mix(.6, 1, sub) * K.grain(x, y, 307, .2)), h: crack * .6 + curl * .2 + sub * .15 + fine * .05, r: .95 };
    }, G);
  }
  {
    const SOIL = K.ramp([0x0e0a06, 0x2a2014, 0x463624]), STONE = K.ramp([0x2a2620, 0x5a544a, 0x8a8274, 0xb4ac9c, 0xd8d0c0]);
    bake('t_gravel', (u, v, x, y) => {
      const soil = K.tfbm(u, v, 6, 6, 3, 401);
      let c = SOIL(K.punch(soil, 2.2)), h = soil * .2;
      for (const [n, s, sz] of [[30, 402, .42], [46, 403, .38]]) {
        K.tworley(u, v, n, n, s, .95);
        const r = sz * (.6 + K.fract(K.W.id * 7.31) * .5);
        if (K.W.f1 < r) {
          const t = K.W.f1 / r, dome = Math.sqrt(1 - t * t);
          c = K.scale(STONE(K.punch(.25 + K.fract(K.W.id * 13.7) * .6 + (K.W.dx + K.W.dy) / r * .12, 1.3)), .7 + dome * .4);
          h = .3 + dome * .6;
        }
      }
      return { c: K.scale(c, K.grain(x, y, 404, .2)), h, r: .92 };
    }, { ...D, soften: .4 });
  }

  // ---- walls (kits map one tile to 3 m; v runs up the wall) ----
  bake('b_castle', stoneWall(211, [0x0e0e0c, 0x3a3830, 0x6c685a, 0x9a947e, 0xcac4aa], .15, [1, .8, 1.15, .7, 1, .9, 1.2, .75], 4, .8), Wl);
  bake('b_castlebrick', stoneWall(221, [0x14100a, 0x423828, 0x766a52, 0xa8987a, 0xd2c4a2], .35, courses(9, 221, .8, 1.2), 4, .4, { joint: .012 }), Wl);
  bake('b_moss', stoneWall(231, [0x0c0e0a, 0x30342a, 0x5c5e4c, 0x868670, 0xb4b296], 1, courses(10, 231, .8, 1.2), 5, .7, { joint: .016, mortar: .06 }), Wl);
  bake('b_oldstone', stoneWall(241, [0x3a3228, 0x7a6e5c, 0xa89a82, 0xc8bca4, 0xe6dcca], 0, courses(10, 241, .6, 1.4), 2, .9, { joint: .008, mortar: .35 }), Wl);
  bake('b_whitestone', stoneWall(291, [0x4a4232, 0x9a8e70, 0xc8bc98, 0xe2d8b8, 0xf6f0dc], 0, courses(10, 291, .85, 1.15), 4, .25, { joint: .012, mortar: .3 }), Wl);
  bake('b_brick', brick(251, [0x1a0806, 0x4a1a10, 0x7a3020, 0xa04a30, 0xc87a5a], 20, 6, { mortar: 0x3a342e }), Wl);
  bake('b_factory', brick(261, [0x1c0c08, 0x4a2418, 0x784030, 0x9a5a44, 0xbc8268], 22, 6, { mortar: 0x2a2622, soot: .45 }), Wl);
  bake('b_redstone', brick(271, [0x2a0804, 0x7a2010, 0xb43c1c, 0xd8603a, 0xf09a70], 20, 6, { mortar: 0xb0aaa0 }), Wl);
  bake('b_blocks', rubble(281, [0x2a1a10, 0x6a4a30, 0xa07850, 0xc8a07a, 0xead0b0], 4, 0x8a7a64), { ...D, soften: .7 });
  {
    const R = K.ramp([0x6a6050, 0xb0a890, 0xd8d0b8, 0xece6d4, 0xfaf6ec]), lay = K.makeBrick([1, 1, 1], 2, 301, .05);
    bake('b_marble', (u, v, x, y) => {
      lay(u, v);
      const w1 = K.tfbm(u, v, 3, 3, 4, 302, .6) - .5, w2 = K.tfbm(u, v, 3, 3, 4, 303, .6) - .5;
      const vein = K.sstep(.78, .95, K.tridge(u + w1 * .35, v + w2 * .35, 3, 3, 4, 304)), cloud = K.tfbm(u + w1 * .2, v + w2 * .2, 4, 4, 5, 305, .6);
      const m = K.sstep(.0015, .005, K.B.edge);
      const c = R(K.punch(.55 + (cloud - .5) * .8 + K.B.id * .15 - vein * .45, 1.3));
      return { c: K.scale(c, K.mix(.25, 1, m) * K.grain(x, y, 306, .05)), h: m * .3 + cloud * .05, r: K.mix(1, .32, m) };
    }, Wl);
  }
  bake('b_plaster', mottle(901, [0x3c3528, 0x7c7058, 0xb0a482, 0xd6ccaa, 0xf0e8cc], { f: 4, con: 2.2, fine: .25 }, (px, u, v) => {
    px.c = K.scale(px.c, K.mix(.62, 1.05, K.sstep(.3, .6, K.tfbm(u, v, 14, 2, 3, 902))));
    K.tworley(u + (K.tfbm(u, v, 4, 4, 2, 903) - .5) * .1, v, 4, 4, 904);
    if (K.W.f2 - K.W.f1 < .018 && K.W.id > .4) { px.c = K.scale(px.c, .4); px.h -= .3; }
  }), Wl);
  bake('b_stucco', mottle(911, [0xa8a49c, 0xccc8c0, 0xe0dcd4, 0xeeebe4, 0xfaf8f4], { f: 5, con: 1.6, fine: .4, grain: .08 }, (px, u, v) => {
    K.tworley(u + (K.tfbm(u, v, 4, 4, 2, 912) - .5) * .1, v, 5, 5, 913);
    if (K.W.f2 - K.W.f1 < .01 && K.W.id > .55) { px.c = K.scale(px.c, .7); px.h -= .2; }
  }), Wl);
  {
    const R = K.ramp([0x4a3018, 0x9a7048, 0xc89c6c, 0xe2c294, 0xf4e0bc]), lay = K.makeBrick([1, 1, 1, 1], 2, 311, .1);
    bake('b_sandstone', (u, v, x, y) => {
      lay(u, v);
      const blot = K.tfbm(u, v, 6, 6, 4, 312, .6), fine = K.tfbm(u, v, 48, 48, 2, 313);
      const bed = Math.sin((v + K.tfbm(u, v, 3, 3, 3, 314) * .1) * K.TAU * 28);
      K.tworley(u, v, 20, 20, 315);
      const pit = K.W.f1 < .14 * K.W.id ? .7 : 1, m = K.sstep(.002, .008, K.B.edge);
      const c = R(K.punch(.5 + K.B.id * .2 + (blot - .5) * .7 + (fine - .5) * .25 + bed * .06, 1.3));
      return { c: K.scale(c, pit * K.mix(.45, 1, m) * K.grain(x, y, 316, .14)), h: m * .5 + blot * .2 - (1 - pit) * .3, r: .95 };
    }, Wl);
  }

  // ---- roofs (v runs up the slope) and wood ----
  bake('r_slate', shingles(801, [0x04060a, 0x141a24, 0x283242, 0x445064, 0x6c7a90], 10, 7, .3, { moss: .35 }), D);
  bake('r_clay', shingles(811, [0x1a0602, 0x5a1c08, 0x983a14, 0xc4602a, 0xe89058], 12, 9, .2, { moss: .4, barrel: true }), D);
  bake('r_thatch', thatchTex(701, [0x100703, 0x381c09, 0x764212, 0xb06c20, 0xdc9c3a], 4), D);
  bake('w_dark', wood(241, [0x020202, 0x0e0906, 0x20150d, 0x362519, 0x52402e], 8, { horizontal: true }), D);
  bake('w_floor', wood(251, [0x120803, 0x36200e, 0x66421e, 0x946836, 0xba8e52], 12), D);
  bake('w_medieval', wood(261, [0x0e0a06, 0x2a2216, 0x4a3e2c, 0x6e604a, 0x948670], 9, { nails: true }), D);
  bake('w_planks', wood(271, [0x2a2620, 0x5a544a, 0x8a8478, 0xb4aea0, 0xd8d2c4], 10, { horizontal: true }), D);

  // ---- bark (u runs round the trunk) ----
  bake('n_bark', barkTex(261, [0x0a0806, 0x2a241c, 0x4e4434, 0x766a52, 0xa49878], { moss: .8, fx: 14 }), D);
  bake('n_willow', barkTex(271, [0x050403, 0x16110c, 0x2c241a, 0x4a3e2e, 0x6e604a], { shear: 1 }), D);
  {
    const R = K.ramp([0x140604, 0x401a0c, 0x763418, 0xa45428, 0xcc8048]);
    bake('n_pine', (u, v, x, y) => {
      K.tworley(u + (K.tfbm(u, v, 3, 3, 2, 281) - .5) * .08, v, 7, 3, 282, .85);
      const e = K.W.f2 - K.W.f1, furrow = K.sstep(.02, .12, e), plate = K.sstep(0, .4, e);
      const fine = K.tfbm(u, v, 40, 20, 2, 283), flakes = K.tridge(u, v, 14, 6, 2, 284);
      const c = R(K.punch(.3 + K.W.id * .3 + plate * .2 + (fine - .5) * .4 + flakes * .15, 1.5));
      return { c: K.scale(c, K.mix(.12, 1, furrow) * K.grain(x, y, 285, .2)), h: plate * .7 + fine * .1, r: .95 };
    }, D);
  }
}
