// Interface art: ornate frames, dividers, icons and the painted world map.
import fs from 'node:fs';
import path from 'node:path';
import { writePng } from './png.mjs';
import { makeNoise, smoothstep, clamp, lerp } from './noise.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'assets/textures/ui');
fs.mkdirSync(OUT, { recursive: true });
const N = makeNoise(4040);
const toB = (v) => clamp(Math.round(v * 255), 0, 255);
const GOLD = [.86, .7, .4], GOLD_HI = [1, .9, .62], INK = [.02, .025, .06];

function stub(f, filter = true) {
  fs.writeFileSync(f + '.import', `[remap]\n\nimporter="texture"\ntype="CompressedTexture2D"\n\n[params]\n\ncompress/mode=0\nmipmaps/generate=false\nprocess/fix_alpha_border=true\ndetect_3d/compress_to=0\n`);
}
/** paint(x,y) -> [r,g,b,a] in 0..1 premultiplied-free, x,y in pixels */
function img(name, W, H, paint) {
  const px = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = paint(x + .5, y + .5), p = (y * W + x) * 4;
    px[p] = toB(c[0]); px[p + 1] = toB(c[1]); px[p + 2] = toB(c[2]); px[p + 3] = toB(c[3]);
  }
  const f = path.join(OUT, name + '.png');
  writePng(f, W, H, px, 4); stub(f);
}
const over = (dst, src) => { const a = src[3] + dst[3] * (1 - src[3]); if (a <= 0) return [0, 0, 0, 0]; return [0, 1, 2].map((k) => (src[k] * src[3] + dst[k] * dst[3] * (1 - src[3])) / a).concat(a); };
const line = (d, w) => clamp(w - Math.abs(d) + .5, 0, 1);   // anti-aliased stroke of width w around distance 0
const goldShade = (t) => [0, 1, 2].map((k) => lerp(GOLD[k] * .6, GOLD_HI[k], t));

// ---- panel frame: deep ink glass with a double gold rule and filigree corners (9-slice, margin 40)
function frame(name, S, fillA, opts = {}) {
  img(name, S, S, (x, y) => {
    const e = Math.min(x, y, S - x, S - y);
    const n = N.fbm(x / 40, y / 40, 3) * .5 + .5;
    let c = [INK[0] + n * .02, INK[1] + n * .025, INK[2] + n * .05, e < 2 ? 0 : fillA];
    // inner glow toward the edges
    c = [c[0] + .05 * smoothstep(30, 4, e), c[1] + .05 * smoothstep(30, 4, e), c[2] + .1 * smoothstep(30, 4, e), c[3]];
    const rule1 = line(e - 6, .9), rule2 = line(e - 11, .5);
    if (rule1 > 0) c = over(c, goldShade(.8).concat(rule1));
    if (rule2 > 0) c = over(c, goldShade(.4).concat(rule2 * .8));
    // corner filigree: a diamond and two curls in each corner
    const cx = Math.min(x, S - x), cy = Math.min(y, S - y);
    const dia = Math.abs(cx - 11) + Math.abs(cy - 11);
    if (dia < 7) c = over(c, goldShade(.6 + (7 - dia) / 14).concat(clamp(7 - dia, 0, 1)));
    for (const [ox, oy] of [[22, 11], [11, 22]]) {
      const r = Math.hypot(cx - ox, cy - oy);
      const curl = line(r - 5, .6) * (Math.atan2(cy - oy, cx - ox) > -1 ? 1 : .2);
      if (curl > 0) c = over(c, goldShade(.7).concat(curl));
    }
    if (opts.glow) c = over(c, [.3, .4, 1, smoothstep(14, 0, Math.abs(e - 8)) * .15]);
    return c;
  });
}
frame('frame', 128, .9);
frame('frame_soft', 128, .72);
frame('frame_hover', 128, .92, { glow: true });

// ---- small button frame without corner ornaments
img('button', 64, 64, (x, y) => {
  const e = Math.min(x, y, 64 - x, 64 - y);
  let c = [.05, .055, .12, e < 1.5 ? 0 : .88];
  c = over(c, goldShade(.55).concat(line(e - 3, .7) * .9));
  return c;
});
img('button_hover', 64, 64, (x, y) => {
  const e = Math.min(x, y, 64 - x, 64 - y);
  let c = [.14, .11, .24, e < 1.5 ? 0 : .95];
  c = over(c, [.35, .3, .7, smoothstep(12, 0, e) * .4]);
  c = over(c, goldShade(.95).concat(line(e - 3, .9)));
  return c;
});
img('button_on', 64, 64, (x, y) => {
  const e = Math.min(x, y, 64 - x, 64 - y);
  let c = [.32, .24, .08, e < 1.5 ? 0 : .95];
  c = over(c, goldShade(1).concat(line(e - 3, 1)));
  return c;
});

// ---- divider: a gold rule that fades out with a diamond in the middle
img('divider', 512, 24, (x, y) => {
  const t = Math.abs(x - 256) / 256, fade = smoothstep(1, .3, t);
  let c = [0, 0, 0, 0];
  c = over(c, goldShade(.8).concat(line(y - 12, .6) * fade));
  const d = Math.abs(x - 256) / 1.6 + Math.abs(y - 12);
  if (d < 9) c = over(c, goldShade(.5 + (9 - d) / 18).concat(clamp(9 - d, 0, 1)));
  for (const s of [-1, 1]) { const dd = Math.abs(x - 256 - s * 22) + Math.abs(y - 12) * 1.4; if (dd < 4) c = over(c, goldShade(.8).concat(clamp(4 - dd, 0, 1))); }
  return c;
});

// ---- bars: frame and a glossy fill that the game tints
img('bar_back', 256, 24, (x, y) => {
  const e = Math.min(x, y, 256 - x, 24 - y);
  let c = [.01, .01, .03, e < 1 ? 0 : .78];
  c = over(c, goldShade(.55).concat(line(e - 1.5, .6)));
  return c;
});
img('bar_fill', 256, 24, (x, y) => {
  const v = y / 24, gloss = smoothstep(.55, .1, v) * .45, n = N.fbm(x / 18, y / 6, 2) * .08;
  return [.75 + gloss + n, .75 + gloss + n, .75 + gloss + n, 1];
});

// ---- slider grabber and checkbox
img('grabber', 28, 28, (x, y) => { const d = Math.abs(x - 14) + Math.abs(y - 14); return goldShade(.4 + (12 - d) / 20).concat([clamp(12 - d, 0, 1)]); });
img('check_on', 28, 28, (x, y) => { const e = Math.max(Math.abs(x - 14), Math.abs(y - 14)); let c = [0, 0, 0, 0]; c = over(c, goldShade(.7).concat(line(e - 11, .7))); const d = Math.abs(x - 14) + Math.abs(y - 14); if (d < 7) c = over(c, goldShade(.9).concat(clamp(7 - d, 0, 1))); return c; });
img('check_off', 28, 28, (x, y) => { const e = Math.max(Math.abs(x - 14), Math.abs(y - 14)); return goldShade(.4).concat(line(e - 11, .7) * .7); });

// ---- icons (64px), white-ish so they can be modulated
const icon = (name, fn) => img(name, 64, 64, (x, y) => fn((x - 32) / 32, (y - 32) / 32));
const sdfAA = (d) => clamp(.5 - d * 32, 0, 1);
icon('ic_waystone', (u, v) => {
  const body = Math.max(Math.abs(u) - .26 - (v + 1) * .06, Math.abs(v - .15) - .75);
  const orb = Math.hypot(u, v + .65) - .2;
  const ring = Math.abs(Math.hypot(u, v + .65) - .34) - .03;
  let c = [0, 0, 0, 0];
  c = over(c, [.2, .22, .3, sdfAA(body - .05)]);
  c = over(c, [.75, .78, .85, sdfAA(body)]);
  c = over(c, [.5, .8, 1, sdfAA(ring) * .8]);
  c = over(c, [.75, .92, 1, sdfAA(orb)]);
  return c;
});
icon('ic_player', (u, v) => {
  // an arrowhead pointing up
  const d = Math.max(Math.abs(u) * 1.6 + v * .9 - .7, -v - .75 + Math.abs(u) * 1.2);
  let c = [0, 0, 0, 0];
  c = over(c, [0, 0, 0, sdfAA(d - .08) * .8]);
  c = over(c, [1, .35, .25, sdfAA(d)]);
  c = over(c, [1, .8, .7, sdfAA(Math.max(d + .18, u))]);
  return c;
});
icon('ic_boss', (u, v) => {
  const skull = Math.min(Math.hypot(u, v + .1) - .55, Math.max(Math.abs(u) - .32, Math.abs(v - .45) - .25));
  const eyes = Math.min(Math.hypot(u - .22, v + .05) - .14, Math.hypot(u + .22, v + .05) - .14);
  let c = [0, 0, 0, 0];
  c = over(c, [.05, 0, 0, sdfAA(skull - .07)]);
  c = over(c, [.92, .88, .8, sdfAA(skull)]);
  c = over(c, [.7, .05, .05, sdfAA(eyes)]);
  return c;
});
icon('ic_quest', (u, v) => {
  const a = Math.atan2(v, u), r = Math.hypot(u, v);
  const star = r - (.35 + .35 * Math.pow(Math.abs(Math.cos(a * 2.5)), 6));
  let c = [0, 0, 0, 0];
  c = over(c, [0, 0, 0, sdfAA(star - .08) * .7]);
  c = over(c, goldShade(1).concat(sdfAA(star)));
  return c;
});
icon('ic_vision', (u, v) => {
  const d = Math.abs(u) * 1.7 + Math.abs(v) - .8;
  let c = [0, 0, 0, 0];
  c = over(c, [.3, .5, 1, smoothstep(.9, 0, Math.hypot(u, v)) * .5]);
  c = over(c, [.7, .88, 1, sdfAA(d)]);
  c = over(c, [1, 1, 1, sdfAA(Math.max(d + .3, -u))]);
  return c;
});
icon('ic_landmark', (u, v) => {
  const tower = Math.max(Math.abs(u) - .22, Math.abs(v - .2) - .55);
  const roof = Math.max(Math.abs(u) * 1.3 + (v + .35) * 1.0 - .4, -(v + .35));
  const d = Math.min(tower, roof);
  let c = [0, 0, 0, 0];
  c = over(c, [0, 0, 0, sdfAA(d - .08) * .7]);
  c = over(c, [.95, .9, .8, sdfAA(d)]);
  return c;
});
icon('ic_chest', (u, v) => {
  const box = Math.max(Math.abs(u) - .6, Math.abs(v - .15) - .4);
  const lid = Math.max(Math.abs(u) - .6, Math.hypot(u * .5, v + .2) - .45, v + .2);
  const d = Math.min(box, lid);
  let c = [0, 0, 0, 0];
  c = over(c, [0, 0, 0, sdfAA(d - .07) * .7]);
  c = over(c, [.6, .38, .18, sdfAA(d)]);
  c = over(c, goldShade(.9).concat(sdfAA(Math.abs(v + .2) - .05) * sdfAA(d)));
  return c;
});
// compass rose for the corner of the map
img('compass', 256, 256, (x, y) => {
  const u = (x - 128) / 128, v = (y - 128) / 128, r = Math.hypot(u, v), a = Math.atan2(v, u);
  let c = [0, 0, 0, 0];
  c = over(c, goldShade(.6).concat(line((r - .82) * 128, 1.2) * .9));
  c = over(c, goldShade(.4).concat(line((r - .74) * 128, .6) * .8));
  for (let k = 0; k < 8; k++) {
    const ang = k * Math.PI / 4, L = k % 2 ? .52 : .95;
    const da = Math.abs(((a - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const w = (L - r) * (k % 2 ? .18 : .24);
    if (r < L && da * r < w) c = over(c, goldShade(da * r < w * .5 ? 1 : .55).concat(clamp((w - da * r) * 128, 0, 1)));
  }
  return c;
});

// ---- the painted world map: parchment, relief shading, regional colour, roads and rivers
{
  const W = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/world/world.json')));
  const H = new Float32Array(fs.readFileSync(path.join(ROOT, 'assets/world/height.bin')).buffer.slice(0));
  const T = new Uint8Array(fs.readFileSync(path.join(ROOT, 'assets/world/tint.bin')));
  const RG = new Uint8Array(fs.readFileSync(path.join(ROOT, 'assets/world/region.bin')));
  const hm = 2048, S = 2048, cell = W.size / hm;
  const famColor = { dark: [.36, .38, .62], astral: [.52, .4, .78], light: [.86, .74, .76], space: [.36, .34, .42], adventure: [.5, .64, .38], ages: [.78, .66, .44] };
  const hAt = (i, j) => H[clamp(j, 0, hm - 1) * hm + clamp(i, 0, hm - 1)];
  const px = new Float32Array(S * S * 3);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const h = hAt(i, j), p = (j * S + i) * 3;
    const paper = .9 + N.fbm(i / 90, j / 90, 4) * .12 + N.n2(i / 4, j / 4) * .02;
    let c;
    if (h < 0.4) {
      // sea: ink washed blue, darker further out, contour lines near the shore
      const deep = smoothstep(0, -30, h);
      c = [lerp(.42, .2, deep), lerp(.55, .32, deep), lerp(.62, .48, deep)];
      const wave = Math.abs(Math.sin(h * 1.2)) < .06 && h > -16 ? .08 : 0;
      c = c.map((q) => q + wave);
    } else {
      const ti = (Math.floor(j / 2) * 1024 + Math.floor(i / 2)) * 4;
      const tint = [T[ti] / 255, T[ti + 1] / 255, T[ti + 2] / 255];
      const fam = famColor[W.regions[RG[j * hm + i]].family];
      // regional colour washed into parchment, with gentle hill shading
      const parch = [.86, .78, .6];
      const base = [0, 1, 2].map((k) => lerp(parch[k], lerp(fam[k], Math.sqrt(tint[k]), .4), .55));
      const sm = (a, b) => (hAt(i + a, j + b) + hAt(i + a * 2, j + b * 2)) * .5;
      const dx = sm(1, 0) - sm(-1, 0), dz = sm(0, 1) - sm(0, -1);
      const shade = clamp(.92 + (-dx * .7 - dz * .9) / (2 * cell) * .55, .62, 1.18);
      const high = smoothstep(150, 280, h);
      c = base.map((q, k) => lerp(q * shade, [.96, .95, .93][k], high * .6));
      if (Math.abs((h % 40) - 20) > 19.4) c = c.map((q) => q * .93);
      if (h < 3) c = c.map((q) => q * .82);
    }
    for (let k = 0; k < 3; k++) px[p + k] = c[k] * paper;
  }
  const ink = (x, z, col, r, a) => {
    const i0 = (x + W.size / 2) / cell, j0 = (z + W.size / 2) / cell;
    for (let j = Math.floor(j0 - r - 1); j <= j0 + r + 1; j++) for (let i = Math.floor(i0 - r - 1); i <= i0 + r + 1; i++) {
      if (i < 0 || j < 0 || i >= S || j >= S) continue;
      const k = clamp(r + .5 - Math.hypot(i - i0, j - j0), 0, 1) * a, p = (j * S + i) * 3;
      for (let q = 0; q < 3; q++) px[p + q] = lerp(px[p + q], col[q], k);
    }
  };
  for (const rv of W.rivers) for (let n = 0; n < rv.pts.length - 1; n++) {
    const [a, , b] = rv.pts[n], [c, , d] = rv.pts[n + 1];
    for (let t = 0; t < 1; t += .1) ink(lerp(a, c, t), lerp(b, d, t), rv.style === 'blood' ? [.55, .08, .08] : [.25, .4, .7], rv.width / cell * .4 + .8, .9);
  }
  // lakes: fill wherever the ground dips under the water line, then ink the shore
  for (const l of W.lakes) {
    const blood = l.style === 'blood', col = blood ? [.5, .1, .1] : l.style === 'stars' ? [.28, .3, .62] : [.36, .5, .62];
    const r0 = l.r * 1.3 / cell, ci = (l.x + W.size / 2) / cell, cj = (l.z + W.size / 2) / cell;
    for (let j = Math.floor(cj - r0); j <= cj + r0; j++) for (let i = Math.floor(ci - r0); i <= ci + r0; i++) {
      if (i < 0 || j < 0 || i >= S || j >= S || Math.hypot(i - ci, j - cj) > r0 || hAt(i, j) > l.level - .2) continue;
      const p = (j * S + i) * 3, edge = smoothstep(0, 2.5, l.level - hAt(i, j));
      for (let q = 0; q < 3; q++) px[p + q] = lerp(px[p + q] * .7, col[q], .4 + edge * .5);
    }
  }
  // forests: little inked trees wherever the flora is
  {
    const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/world/flora_index.json')));
    const fl = new Float32Array(fs.readFileSync(path.join(ROOT, 'assets/world/flora.bin')).buffer.slice(0));
    const treeish = new Set(['pine', 'oak', 'gnarl', 'cypress', 'palm', 'olive', 'willow', 'blossom', 'appletree', 'redtree', 'mushroom']);
    for (const e of idx.entries) {
      if (!treeish.has(idx.types[e.t])) continue;
      for (let n = 0; n < e.n; n += 3) {
        const x = fl[(e.o + n) * 5], z = fl[(e.o + n) * 5 + 2];
        const i0 = Math.round((x + W.size / 2) / cell), j0 = Math.round((z + W.size / 2) / cell);
        for (let dj = -3; dj <= 1; dj++) for (let di = -2; di <= 2; di++) {
          const i = i0 + di, j = j0 + dj;
          if (i < 0 || j < 0 || i >= S || j >= S) continue;
          const inTree = Math.abs(di) <= (dj + 3) * .55 + .2, p = (j * S + i) * 3;
          if (inTree) for (let q = 0; q < 3; q++) px[p + q] *= dj === 1 ? .62 : .78;
        }
      }
    }
  }
  // roads as dotted ink lines
  for (const rd of W.roads) {
    let acc = 0;
    for (let n = 0; n < rd.pts.length - 1; n++) {
      const [a, , b] = rd.pts[n], [c, , d] = rd.pts[n + 1], L = Math.hypot(c - a, d - b);
      for (let s = 0; s < L; s += 2) { acc += 2; if ((acc % 24) < 14) ink(lerp(a, c, s / L), lerp(b, d, s / L), [.32, .22, .12], rd.major ? 1.3 : .8, .85); }
    }
  }
  // parchment edge: burnt vignette
  const out = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const p = (j * S + i), e = Math.min(i, j, S - i, S - j) / S;
    const burn = smoothstep(.0, .06, e + N.fbm(i / 60, j / 60, 3) * .03);
    for (let k = 0; k < 3; k++) out[p * 4 + k] = toB(px[p * 3 + k] * lerp(.35, 1, burn));
    out[p * 4 + 3] = 255;
  }
  const f = path.join(OUT, 'map_art.png');
  writePng(f, S, S, out, 4);
  fs.writeFileSync(f + '.import', `[remap]\n\nimporter="texture"\ntype="CompressedTexture2D"\n\n[params]\n\ncompress/mode=0\nmipmaps/generate=true\ndetect_3d/compress_to=0\n`);
}
console.log('ui art done');
