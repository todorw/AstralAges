// Designed textures in the manner of Evernight's texture kit: tileable Worley cobbles and laid
// flagstones with near-black joints, and the ground, wall, roof, wood and bark surfaces built the
// same way from ramps, fbm, cells and coursed layouts. They replace the photographed textures,
// which turn to mush at a distance.
import fs from 'node:fs';
import path from 'node:path';
import { writePng } from './png.mjs';
import * as K from './texkit.mjs';
import { bakeSurfaces } from './surfaces.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const S = 512;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
/** tileable value noise with integer period p */
function tnoise(x, y, p, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (i, j) => hash(((i % p) + p) % p, ((j % p) + p) % p, s);
  return mix(mix(h(xi, yi), h(xi + 1, yi), u), mix(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
function tfbm(u, v, f, oct, s, gain = .5) { let a = 1, t = 0, sum = 0, p = f; for (let i = 0; i < oct; i++) { sum += a * tnoise(u * p, v * p, p, s + i * 17); t += a; a *= gain; p *= 2; } return sum / t; }
/** tileable worley: nearest and second distances plus a per-cell id */
function tworley(u, v, n, s, jit = .9) {
  const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y);
  let f1 = 9, f2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j, wx = ((cx % n) + n) % n, wy = ((cy % n) + n) % n;
    const px = cx + .5 + (hash(wx, wy, s) - .5) * jit, py = cy + .5 + (hash(wx, wy, s + 1) - .5) * jit;
    const d = Math.hypot(x - px, y - py);
    if (d < f1) { f2 = f1; f1 = d; id = hash(wx, wy, s + 2); } else if (d < f2) f2 = d;
  }
  return { f1, f2, id };
}
const punch = (x, k) => { const c = clamp01(x); return c < .5 ? .5 * Math.pow(2 * c, k) : 1 - .5 * Math.pow(2 - 2 * c, k); };
const hexc = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((q) => q / 255);
function ramp(stops) { const c = stops.map(hexc); return (t) => { const x = clamp01(t) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(x)), f = x - i; return [0, 1, 2].map((k) => mix(c[i][k], c[i + 1][k], f)); }; }

// mean colour of each photographed texture, so a designed replacement keeps the brightness and
// hue the region tints and kit colours were tuned against
// node bake_designed_tex.mjs [regex] bakes only the folders whose name matches
const ONLY = process.argv[2] ? new RegExp(process.argv[2]) : null;
const MEANS = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'photo_means.json'), 'utf8'));

/**
 * paint(u,v,x,y) -> {c:[r,g,b], h, r} writes albedo/normal/rough pngs into the PBR folder.
 * o.stamp(Stamp) lays shapes over the paint, o.flip paints with v running down the image as
 * Evernight does (so "up" in the paint is up on walls and up-slope on roofs), o.match pulls the
 * mean colour toward the photo it replaces.
 */
function bake(folder, paint, o = {}) {
  if (ONLY && !ONLY.test(folder)) return;
  if (typeof o === 'number') o = { normalK: o };
  const normalK = o.normalK ?? 5;
  const dir = path.join(ROOT, 'assets/textures/pbr', folder);
  fs.mkdirSync(dir, { recursive: true });
  const N = S * S, C = new Float32Array(N * 3), H = new Float32Array(N), Rf = new Float32Array(N);
  const A = new Uint8Array(N * 4), R = new Uint8Array(N * 4), Nm = new Uint8Array(N * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const px = paint((i + .5) / S, (j + .5) / S, i, j), q = j * S + i;
    C[q * 3] = px.c[0]; C[q * 3 + 1] = px.c[1]; C[q * 3 + 2] = px.c[2];
    H[q] = px.h; Rf[q] = px.r;
  }
  if (o.stamp) o.stamp(new K.Stamp(S, C, H));
  if (o.flip) {
    for (let j = 0; j < S / 2; j++) for (let i = 0; i < S; i++) {
      const a = j * S + i, b = (S - 1 - j) * S + i;
      for (const [buf, w] of [[C, 3], [H, 1], [Rf, 1]]) for (let k = 0; k < w; k++) { const t = buf[a * w + k]; buf[a * w + k] = buf[b * w + k]; buf[b * w + k] = t; }
    }
  }
  if (o.match && MEANS[folder]) {
    const m = [0, 0, 0];
    for (let q = 0; q < N; q++) for (let k = 0; k < 3; k++) m[k] += clamp01(C[q * 3 + k]) / N;
    const p = MEANS[folder], luma = (c) => c[0] * .3 + c[1] * .59 + c[2] * .11;
    // halfway between a pure brightness match and a full per-channel match: the photo's level
    // and most of its hue, while the designed palette keeps some of its own colour
    const g = [0, 1, 2].map((k) => Math.min(2.2, Math.max(.45, Math.sqrt(luma(p) / luma(m)) * Math.sqrt(p[k] / Math.max(.004, m[k])))));
    for (let q = 0; q < N; q++) for (let k = 0; k < 3; k++) C[q * 3 + k] *= g[k];
  }
  if (o.soften) {
    // pull every texel toward the mean: region tints and the post sharpen already add contrast
    const m = [0, 0, 0];
    for (let q = 0; q < N; q++) for (let k = 0; k < 3; k++) m[k] += C[q * 3 + k] / N;
    for (let q = 0; q < N; q++) for (let k = 0; k < 3; k++) C[q * 3 + k] = m[k] + (C[q * 3 + k] - m[k]) * o.soften;
  }
  for (let q = 0; q < N; q++) {
    const p = q * 4;
    for (let k = 0; k < 3; k++) A[p + k] = Math.round(clamp01(C[q * 3 + k]) * 255);
    A[p + 3] = 255;
    const r = Math.round(clamp01(Rf[q]) * 255); R[p] = R[p + 1] = R[p + 2] = r; R[p + 3] = 255;
  }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const at = (x, y) => H[((y + S) % S) * S + ((x + S) % S)];
    const dx = (at(i + 1, j) - at(i - 1, j)) * normalK, dy = (at(i, j + 1) - at(i, j - 1)) * normalK;
    const l = Math.hypot(dx, dy, 1), p = (j * S + i) * 4;
    Nm[p] = Math.round((-dx / l * .5 + .5) * 255); Nm[p + 1] = Math.round((dy / l * .5 + .5) * 255); Nm[p + 2] = Math.round((1 / l * .5 + .5) * 255); Nm[p + 3] = 255;
  }
  for (const [n, buf, nm] of [['albedo', A, 0], ['normal', Nm, 1], ['rough', R, 0]]) {
    const f = path.join(dir, n + '.png');
    writePng(f, S, S, buf, 4);
    fs.writeFileSync(f + '.import', `[remap]\n\nimporter="texture"\ntype="CompressedTexture2D"\n\n[params]\n\ncompress/mode=2\ncompress/normal_map=${nm}\nmipmaps/generate=true\ndetect_3d/compress_to=0\n`);
  }
  console.log('designed', folder);
}

function cobble(seed, stops, moss, n = 7) {
  const Rmp = ramp(stops), M = ramp([0x0c1c06, 0x2a4a0c, 0x5a8412, 0x9ab822, 0xd4dc50]);
  return (u, v, x, y) => {
    const wu = u + (tfbm(u, v, 4, 2, seed) - .5) * .07, wv = v + (tfbm(u, v, 4, 2, seed + 3) - .5) * .07;
    const w = tworley(wu, wv, n, seed + 5, .95);
    const e = w.f2 - w.f1, gap = sstep(.025, .11, e), dome = sstep(0, .55, e);
    const blot = tfbm(u, v, 12, 3, seed + 9), fine = tfbm(u, v, 40, 2, seed + 10);
    let c = Rmp(punch(.18 + w.id * .34 + dome * .22 + (blot - .5) * .9 + (fine - .5) * .35, 1.5));
    if (moss > 0) {
      const mm = tfbm(u, v, 3, 4, seed + 20) * .65 + tfbm(u, v, 20, 2, seed + 21) * .35;
      const amt = clamp01(Math.max(sstep(.5, .62, mm) * moss * .85, (1 - sstep(.06, .2, e)) * moss * .9));
      if (amt > 0) { const mc = M(punch(fine * .6 + blot * .4, 3)); c = c.map((q, k) => mix(q, mc[k], amt)); }
    }
    c = c.map((q) => q * mix(.1, 1, gap));
    if (hash(x, y, seed + 30) > .985) c = c.map((q) => q * 1.4);
    const grain = (hash(x, y, seed + 31) - .5) * .2;
    return { c: c.map((q) => q + grain * q), h: dome * .8 + fine * .1, r: mix(1, .72, gap) };
  };
}
function flagstone(seed, stops) {
  const Rmp = ramp(stops);
  const rows = [1, .8, 1.1, .9], cols = 3, tot = rows.reduce((a, b) => a + b, 0);
  return (u, v, x, y) => {
    const w1 = tfbm(u, v, 3, 3, seed + 2) - .5, w2 = tfbm(u, v, 3, 3, seed + 3) - .5;
    const uu = u + w1 * .025, vv = v + w2 * .025;
    // coursed slabs: rows of varying height, joints staggered row to row
    let acc = 0, r = 0;
    const vy = ((vv % 1) + 1) % 1;
    while (r < rows.length - 1 && vy > (acc + rows[r]) / tot) { acc += rows[r]; r++; }
    const ly = (vy - acc / tot) / (rows[r] / tot);
    const ux = ((uu * cols + r * .5 + hash(r, 0, seed) * .4) % cols + cols) % cols;
    const ci = Math.floor(ux), lx = ux - ci;
    const edge = Math.min(lx, 1 - lx, ly * rows[r] / cols * 1.4, (1 - ly) * rows[r] / cols * 1.4);
    const id = hash(ci, r, seed + 7);
    const seam = sstep(.004, .016, edge), bevel = sstep(0, .06, edge);
    const marble = tfbm(u + w1 * .3, v + w2 * .3, 6, 5, seed + 4, .6);
    let c = Rmp(punch(.2 + id * .22 + (marble - .5) * 1.5 + bevel * .12 + (.5 - ly) * .06, 1.35));
    c = c.map((q) => q * mix(.08, 1, seam));
    const grain = (hash(x, y, seed + 31) - .5) * .2;
    return { c: c.map((q) => q + grain * q), h: bevel * .6 + marble * .1, r: mix(1, .8, seam) };
  };
}

// roads and plazas on the terrain
bake('t_cobble', cobble(201, [0x1c1a18, 0x4a453e, 0x857d70, 0xb8ae9c, 0xe8dfcc], .5));
bake('t_paving', flagstone(401, [0x121014, 0x45414c, 0x7c7786, 0xb2adbe, 0xeeeaf6]));
// the same stone for courtyards and floors inside landmarks
bake('b_cobble', cobble(211, [0x1a1816, 0x45403a, 0x7a7266, 0xada393, 0xe0d6c2], .25, 9));
bake('b_floor', flagstone(431, [0x161418, 0x4a4652, 0x847f8e, 0xbab5c6, 0xf2eefa]));

// ground, walls, roofs, wood and bark
bakeSurfaces(bake);
