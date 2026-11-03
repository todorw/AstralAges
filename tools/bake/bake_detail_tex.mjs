// Small tileable detail maps for armour and cloth: chainmail, hammered steel, horn.
import fs from 'node:fs';
import path from 'node:path';
import { writePng } from './png.mjs';
import { makeNoise } from './noise.mjs';

const OUT = path.resolve(import.meta.dirname, '../../assets/textures/detail');
fs.mkdirSync(OUT, { recursive: true });
const toB = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));

function stub(f, normal) {
  fs.writeFileSync(f + '.import', `[remap]\n\nimporter="texture"\ntype="CompressedTexture2D"\n\n[params]\n\ncompress/mode=2\ncompress/normal_map=${normal ? 1 : 0}\nmipmaps/generate=true\ndetect_3d/compress_to=0\n`);
}
/** height(u,v) in 0..1 tileable -> albedo modulation and normal map */
function bake(name, S, height, albedo, strength) {
  const h = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) h[j * S + i] = height(i / S, j / S);
  const n = new Uint8Array(S * S * 4), a = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const at = (x, y) => h[((y + S) % S) * S + ((x + S) % S)];
    const dx = (at(i + 1, j) - at(i - 1, j)) * strength, dy = (at(i, j + 1) - at(i, j - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), p = (j * S + i) * 4;
    n[p] = toB(-dx / l * .5 + .5); n[p + 1] = toB(dy / l * .5 + .5); n[p + 2] = toB(1 / l * .5 + .5); n[p + 3] = 255;
    const c = albedo(h[j * S + i], i / S, j / S);
    a[p] = toB(c[0]); a[p + 1] = toB(c[1]); a[p + 2] = toB(c[2]); a[p + 3] = toB(c[3] ?? 1);
  }
  const fn = path.join(OUT, name + '_n.png'), fa = path.join(OUT, name + '_a.png');
  writePng(fn, S, S, n, 4); stub(fn, true);
  writePng(fa, S, S, a, 4); stub(fa, false);
}

// chainmail: interlocked rings in staggered rows
bake('mail', 256, (u, v) => {
  let best = 0;
  const R = 8, gu = u * R, gv = v * R * 1.6;
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const cj = Math.floor(gv) + dj, ci = Math.floor(gu) + di + (((cj % 2) + 2) % 2) * .5;
    const dx = gu - ci - .5, dy = (gv - cj - .5) / 1.15;
    const r = Math.hypot(dx, dy);
    const ring = Math.max(0, 1 - Math.abs(r - .42) / .12);
    best = Math.max(best, Math.sqrt(ring));
  }
  return best;
}, (hh) => [.15 + hh * .85, .15 + hh * .85, .16 + hh * .86, 1], 9);

// hammered and scratched plate
const N = makeNoise(31);
const tile = (f, u, v, s) => {
  // tileable by blending four offset samples
  const a = f(u * s, v * s), b = f((u - 1) * s, v * s), c = f(u * s, (v - 1) * s), d = f((u - 1) * s, (v - 1) * s);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
};
bake('plate', 512, (u, v) => {
  const dents = tile((x, y) => N.fbm(x, y, 4), u, v, 9) * .6;
  let scratch = 0;
  for (let k = 0; k < 7; k++) {
    const a = k * 1.7, s = Math.sin(a), c = Math.cos(a);
    const t = (u * c + v * s) * (14 + k * 3) + N.n2(u * 4 + k, v * 4) * 2;
    scratch += Math.pow(Math.max(0, 1 - Math.abs(Math.sin(t * Math.PI)) * 40), 2) * .12 * (N.n2(u * 3 + k * 7, v * 3) > .1 ? 1 : 0);
  }
  return dents - scratch;
}, (hh) => [.85 + hh * .25, .85 + hh * .25, .85 + hh * .25, 1], 3);

// ridged horn
bake('horn', 256, (u, v) => Math.sin(v * Math.PI * 2 * 18 + N.n2(u * 6, v * 6) * 2) * .5 + .5 + tile((x, y) => N.fbm(x, y, 3), u, v, 6) * .4,
  (hh) => [.75 + hh * .25, .7 + hh * .22, .6 + hh * .2, 1], 4);
console.log('detail textures done');
