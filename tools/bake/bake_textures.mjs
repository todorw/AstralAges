// Generates textures that must be painted rather than photographed:
// tiling noise, every sky body (moons with faces, suns, planets), foliage cards, particles.
import fs from 'node:fs';
import path from 'node:path';
import { writePng } from './png.mjs';
import { makeNoise, smoothstep, lerp, clamp } from './noise.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const TEX = path.join(ROOT, 'assets/textures');
const SKY = path.join(TEX, 'sky');
const FOL = path.join(TEX, 'foliage');
fs.mkdirSync(SKY, { recursive: true }); fs.mkdirSync(FOL, { recursive: true });
const N = makeNoise(31337), N2 = makeNoise(2024);
const toB = (v) => clamp(Math.round(v * 255), 0, 255);

// import presets so Godot keeps these lossless with mipmaps and doesn't touch premultiplied edges
function importStub(file, { mips = true, fix = false, compress = 0 } = {}) {
  fs.writeFileSync(file + '.import', `[remap]\n\nimporter="texture"\ntype="CompressedTexture2D"\n\n[params]\n\ncompress/mode=${compress}\ncompress/high_quality=false\nmipmaps/generate=${mips}\nprocess/fix_alpha_border=${fix}\nprocess/premult_alpha=false\ndetect_3d/compress_to=0\n`);
}

// ---------- tileable noise: R low fbm, G mid fbm, B per-pixel random, A ridged ----------
{
  const S = 512;
  const px = new Uint8Array(S * S * 4);
  const grid = (period, seed) => {
    const g = new Float32Array(period * period);
    const r = makeNoise(seed);
    for (let i = 0; i < g.length; i++) g[i] = r.rnd();
    return (x, y) => {
      const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y;
      const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const at = (i, j) => g[((j % period) + period) % period * period + ((i % period) + period) % period];
      return lerp(lerp(at(X, Y), at(X + 1, Y), u), lerp(at(X, Y + 1), at(X + 1, Y + 1), u), v);
    };
  };
  const fbm = (u, v, base, oct, seed) => {
    let s = 0, a = .5, tot = 0, p = base;
    for (let i = 0; i < oct; i++) { s += a * grid(p, seed + i)(u * p, v * p); tot += a; a *= .5; p *= 2; }
    return s / tot;
  };
  const cache = new Map();
  const G = (p, seed) => { const k = p * 1000 + seed; if (!cache.has(k)) cache.set(k, grid(p, seed)); return cache.get(k); };
  const fb = (u, v, base, oct, seed) => { let s = 0, a = .5, tot = 0, p = base; for (let i = 0; i < oct; i++) { s += a * G(p, seed + i)(u * p, v * p); tot += a; a *= .5; p *= 2; } return s / tot; };
  const rid = (u, v, base, oct, seed) => { let s = 0, a = .5, tot = 0, p = base; for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(G(p, seed + i)(u * p, v * p) * 2 - 1)); tot += a; a *= .5; p *= 2; } return s / tot; };
  const R = makeNoise(5);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = i / S, v = j / S, p = (j * S + i) * 4;
    const f = (x) => clamp((x - .5) * 1.9 + .5, 0, 1);
    px[p] = toB(f(fb(u, v, 6, 6, 100))); px[p + 1] = toB(f(fb(u, v, 12, 5, 200))); px[p + 2] = toB(R.rnd()); px[p + 3] = toB(f(rid(u, v, 8, 5, 300) * 1.1 - .1));
  }
  const file = path.join(TEX, 'noise.png');
  writePng(file, S, S, px, 4);
  importStub(file);
}

// ---------- sky bodies ----------
const S = 1024;
const gauss = (x, y, cx, cy, sx, sy) => { const a = (x - cx) / sx, b = (y - cy) / sy; return Math.exp(-(a * a + b * b)); };
const craterField = (() => {
  const r = makeNoise(99), c = [];
  for (let i = 0; i < 90; i++) c.push([r.rnd() * 2 - 1, r.rnd() * 2 - 1, .02 + Math.pow(r.rnd(), 3) * .16]);
  return (x, y) => {
    let h = 0;
    for (const [cx, cy, cr] of c) {
      const d = Math.hypot(x - cx, y - cy) / cr;
      if (d < 1.5) h += d < 1 ? (d * d - 1) * .5 : .25 * Math.max(0, 1 - (d - 1) * 2) * 0.8;
      if (d < 1.5) h *= 1; // keep overlaps additive
    }
    return h;
  };
})();

function body(name, spec) {
  // spec: { R, height(x,y)->h, albedo(x,y,h)->[r,g,b], emissive(x,y,h,nz)->[r,g,b]|null, light:[lx,ly,lz], glow:[r,g,b], glowSize, ambient, mask(x,y)->0..1, bump }
  const size = spec.size || S;
  const px = new Uint8Array(size * size * 4);
  const R = spec.R ?? .8, L = norm(spec.light ?? [-.4, .5, .75]), amb = spec.ambient ?? .25, bump = spec.bump ?? .9;
  const glow = spec.glow ?? [0, 0, 0], gsz = spec.glowSize ?? .12, e = 2 / size;
  const hf = spec.height ?? (() => 0);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + .5) / size * 2 - 1, y = 1 - (j + .5) / size * 2;
    const r = Math.hypot(x, y) / R;
    const p = (j * size + i) * 4;
    let out = [0, 0, 0], a = 0;
    const edge = r - 1;
    const gl = edge > 0 ? Math.pow(Math.max(0, 1 - edge * R / gsz), 2.2) * (spec.glowAmt ?? .7) : 0;
    if (gl > 0) { out = glow.map((c) => c * gl); a = gl * .55; }
    const mask = spec.mask ? spec.mask(x / R, y / R) : 1;
    if (r < 1.002 && mask > 0) {
      const sx = x / R, sy = y / R, sz = Math.sqrt(Math.max(0, 1 - sx * sx - sy * sy));
      const h = hf(sx, sy);
      const dx = (hf(sx + e, sy) - h) / e, dy = (hf(sx, sy + e) - h) / e;
      const n = norm([sx - dx * bump * .12, sy - dy * bump * .12, sz + .25]);
      const d = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
      const alb = spec.albedo(sx, sy, h, n);
      const lit = amb + (1 - amb) * d;
      const em = spec.emissive ? spec.emissive(sx, sy, h, n) : null;
      const c = [0, 1, 2].map((q) => alb[q] * lit + (em ? em[q] : 0));
      const aa = clamp((1 - r) * size * R / 2, 0, 1) * mask;
      out = out.map((v, q) => v * (1 - aa) + c[q] * aa);
      a = a * (1 - aa) + aa;
    }
    px[p] = toB(out[0]); px[p + 1] = toB(out[1]); px[p + 2] = toB(out[2]); px[p + 3] = toB(a);
  }
  finish(name, size, px);
  return px;
}
function norm(v) { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); }
function finish(name, size, px) { const f = path.join(SKY, name + '.png'); writePng(f, size, size, px, 4); importStub(f); }

const moonH = (x, y, k = 1) => N.fbm(x * 3, y * 3, 6) * .35 * k + craterField(x, y) * .32 * k;
const maria = (x, y) => smoothstep(-.05, .22, N2.fbm(x * 1.6 + 3, y * 1.6, 4));
const plain = (name, colA, colB, opts = {}) => body(name, {
  height: (x, y) => moonH(x, y), albedo: (x, y) => { const m = maria(x, y); return [0, 1, 2].map((c) => lerp(colB[c], colA[c], m)); },
  glow: opts.glow ?? colA, ambient: opts.amb ?? .35, light: opts.light, glowSize: opts.gs ?? .14, size: opts.size,
});

plain('moon_green', [.55, 1, .78], [.14, .52, .4], { glow: [.25, .8, .6], amb: .55 });
plain('moon_cyan', [.45, 1, 1], [.05, .55, .68], { glow: [.1, .8, 1], amb: .6, gs: .2 });
plain('moon_white', [.98, .98, .95], [.42, .45, .5], { glow: [.6, .7, 1], amb: .5 });
plain('moon_blue_white', [.95, .97, 1], [.08, .28, .85], { glow: [.2, .4, 1], amb: .6, gs: .2 });
plain('moon_blue', [.25, .32, .9], [.08, .12, .55], { glow: [.15, .2, .8], amb: .55 });
plain('moon_gold', [.98, .9, .52], [.7, .6, .32], { glow: [.6, .5, .2], amb: .6 });
plain('moon_day', [.92, .9, .92], [.62, .64, .72], { glow: [.4, .4, .5], amb: .7, gs: .06, size: 512 });
body('moon_red', {
  height: (x, y) => moonH(x, y, 1.1) + Math.abs(N.fbm(x * 5, y * 5, 4)) * -.25,
  albedo: (x, y) => { const v = Math.abs(N.fbm(x * 6, y * 6, 5)); return [.75 + v, .1 + v * .5, .08]; },
  emissive: (x, y) => { const v = 1 - smoothstep(0, .06, Math.abs(N2.fbm(x * 4, y * 4, 5))); return [v * 1, v * .4, v * .1]; },
  glow: [.9, .1, .05], glowSize: .2, ambient: .5,
});
body('moon_crescent_plain', {
  height: (x, y) => moonH(x, y), albedo: () => [1, .98, .9], ambient: .9, glow: [.9, .9, .7], glowSize: .1,
  mask: (x, y) => smoothstep(.0, .02, Math.hypot(x - .38, y - .22) - .82), size: 512,
});

// IMG_9470 / 9471: the hag moon, hooked nose and wrinkles, eyes shut then glowing open
const hagH = (x, y, open) => {
  const nose = gauss(x, y, .12, -.08, .12, .42) * 1.25 + gauss(x, y, .16, -.42, .15, .1) * .75;
  const brows = gauss(x, y, -.26, .3, .28, .09) * .4 + gauss(x, y, .42, .3, .25, .09) * .4;
  const cheek = gauss(x, y, -.32, -.14, .3, .22) * .36 + gauss(x, y, .48, -.14, .24, .2) * .36;
  const chin = gauss(x, y, .08, -.74, .32, .14) * .5;
  const sock = -gauss(x, y, -.26, .16, .22, .11) * (open ? .65 : .24) - gauss(x, y, .42, .16, .19, .1) * (open ? .65 : .24);
  const mouth = -gauss(x, y, .04, -.55, .32, .035) * .5;
  const wr = Math.sin(y * 36 + N.n2(x * 3, y * 3) * 6) * .012 * (1 - smoothstep(.1, .5, Math.abs(x + .1)));
  return moonH(x, y, .7) + nose + brows + cheek + chin + sock + mouth + wr;
};
for (const open of [false, true]) body(open ? 'moon_hag_open' : 'moon_hag', {
  height: (x, y) => hagH(x, y, open),
  albedo: (x, y, h) => { const m = maria(x, y); const v = .32 + m * .22; return [v * .78, v * .9, v * .82]; },
  emissive: (x, y) => {
    let s = 0;
    for (const [a, b] of [[-.45, -.32], [-.28, -.42], [.42, -.28], [.6, -.08], [-.62, .02]]) s += Math.pow(Math.max(0, 1 - Math.hypot(x - a, y - b) / .022), 2) * 1.4;
    if (open) {
      const e1 = Math.hypot((x + .26) / .17, (y - .16) / .082), e2 = Math.hypot((x - .42) / .15, (y - .16) / .074);
      const eye = Math.max(1 - smoothstep(.8, 1, e1), 1 - smoothstep(.8, 1, e2));
      const iris = Math.max(1 - smoothstep(.3, .4, e1), 1 - smoothstep(.3, .4, e2));
      return [s + eye * .9 * (1 - iris * .9), s + eye * .85 * (1 - iris * .95), s + eye * (1 - iris * .4)];
    }
    return [s, s, s * 1.1];
  },
  glow: [.16, .3, .3], glowSize: .08, light: [-.5, .35, .75], ambient: .28, bump: 1.4,
});

// IMG_9472: skull moon
body('moon_skull', {
  height: (x, y) => {
    const sock = -gauss(x, y, -.33, .16, .2, .19) * .95 - gauss(x, y, .33, .16, .2, .19) * .95;
    const nose = -gauss(x, y, 0, -.16, .08, .12) * .8;
    const brow = gauss(x, y, -.33, .4, .3, .09) * .3 + gauss(x, y, .33, .4, .3, .09) * .3;
    const cheek = gauss(x, y, -.52, -.14, .2, .14) * .25 + gauss(x, y, .52, -.14, .2, .14) * .25;
    const teeth = y < -.38 && y > -.66 ? Math.abs(Math.sin(x * 26)) * .1 : 0;
    return moonH(x, y, .8) + sock + nose + brow + cheek + teeth - gauss(x, y, 0, -.52, .5, .015) * .3;
  },
  albedo: (x, y) => { const m = maria(x, y); return [.9 - m * .35, .85 - m * .38, .68 - m * .4]; },
  glow: [.7, .7, .55], glowSize: .13, light: [-.3, .5, .8], ambient: .32, bump: 1.4,
});

// IMG_9437/38: grinning sun, red gold, huge cheeks
const sunRays = (x, y, a, amt) => amt * (Math.sin(Math.atan2(y, x) * a) * .5 + .5);
body('sun_smile', {
  R: .84,
  height: (x, y) => {
    const ch = gauss(x, y, -.52, -.12, .24, .22) * .6 + gauss(x, y, .52, -.12, .24, .22) * .6;
    const nose = gauss(x, y, 0, .02, .1, .16) * .55;
    const eye = -gauss(x, y, -.34, .36, .18, .045) * .5 - gauss(x, y, .34, .36, .18, .045) * .5;
    return ch + nose + eye + N.fbm(x * 8, y * 8, 4) * .05;
  },
  albedo: (x, y, h) => {
    const v = N.fbm(x * 7, y * 7, 5) * .5 + .5;
    const smile = Math.abs(y + .42 + x * x * -.45);
    const mouth = smile < .1 && Math.abs(x) < .62;
    if (mouth) return (Math.abs(Math.sin(x * 22)) > .25) ? [1, .92, .7] : [.3, .03, .02];
    const rim = Math.hypot(x, y);
    const c = lerp(.2, .95, smoothstep(.75, .35, rim));
    return [1, .32 + c * .55 + v * .12, .06 + c * .2];
  },
  emissive: (x, y) => [.7, .24, .04],
  glow: [1, .35, .9], glowSize: .16, ambient: .55, bump: 1.1, light: [0, .3, .95],
});

// IMG_9439: smirking lime crescent
body('moon_crescent', {
  height: (x, y) => N.fbm(x * 6, y * 6, 4) * .2 - gauss(x, y, -.32, .22, .1, .06) * .5 + gauss(x, y, -.55, .0, .1, .22) * .6,
  albedo: (x, y) => {
    const smile = Math.abs(y + .32 + x * .5 + (x + .5) * (x + .5) * -.8);
    if (smile < .05 && x < .25) return [1, .95, .55];
    const v = N.fbm(x * 9, y * 9, 4) + .5;
    return [.5 + v * .3, .78 + v * .15, .12];
  },
  emissive: () => [.12, .18, .02],
  mask: (x, y) => smoothstep(0, .02, Math.hypot(x - .55, y - .3) - .78),
  glow: [.5, .9, .2], glowSize: .08, ambient: .55,
});

// IMG_9441: half fire, half silver star, flame corona and a jewelled grin
const sunmoonPx = body('sunmoon', {
  R: .66,
  height: (x, y) => {
    const nose = gauss(x, y, 0, -.02, .14, .2) * .7;
    const brow = gauss(x, y, -.42, .32, .28, .08) * .4 + gauss(x, y, .42, .32, .28, .08) * .4;
    const cheek = gauss(x, y, -.62, -.28, .2, .2) * .35 + gauss(x, y, .62, -.28, .2, .2) * .35;
    return nose + brow + cheek + N.fbm(x * 9, y * 9, 4) * .05;
  },
  albedo: (x, y) => {
    const right = x > N.fbm(y * 3, 1, 3) * .35 + .05;
    const v = N.fbm(x * 14, y * 14, 4) + .5;
    const grin = Math.abs(y + .52 + x * x * -.3) < .13 && Math.abs(x) < .6;
    if (grin) return (Math.abs(Math.sin(x * 30)) > .3 && Math.abs(Math.sin(y * 46)) > .3) ? [1, 1, 1] : [.08, .04, .02];
    return right ? [.5 + v * .45, .55 + v * .4, .78 + v * .22] : [.03 + v * .05, .08 + v * .1, .42 + v * .5];
  },
  emissive: (x, y) => {
    const st = N2.n2(x * 22, y * 22);
    const star = Math.pow(Math.max(0, st), 7) * 40;
    const e1 = Math.hypot((x + .42) / .19, (y - .14) / .08), e2 = Math.hypot((x - .42) / .19, (y - .14) / .08);
    const fire = (1 - smoothstep(.8, 1, e1)) * (Math.abs(x + .42) > .022 ? 1 : .1);
    const ice = (1 - smoothstep(.8, 1, e2)) * (Math.abs(x - .42) > .02 ? 1 : .1);
    return [star + fire * 1.3 + ice * .4, star + fire * .55 + ice * .6, star + fire * .05 + ice * 1];
  },
  glow: [1, .35, .05], glowSize: .36, glowAmt: .5, ambient: .55, bump: 1.2,
});
// composite wavy rays behind an already rendered disc
function corona(name, src, R, { rays = 12, len = .3, inner = [1, .3, .02], outer = [1, .75, .1], wob = 1.4, spike = false }) {
  const size = S, px = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + .5) / size * 2 - 1, y = 1 - (j + .5) / size * 2, p = (j * size + i) * 4;
    const r = Math.hypot(x, y), a = Math.atan2(y, x);
    let w = Math.sin(a * rays + Math.sin(a * 5) * wob) * .5 + .5;
    if (spike) w = Math.pow(w, 3);
    const tip = R + w * len + N.fbm(x * 5, y * 5, 3) * .08;
    const flame = r > R * .96 && r < tip ? Math.pow(smoothstep(tip, R, r), .6) : 0;
    const v = N.fbm(x * 14, y * 14, 4) + .5;
    const m = clamp((r - R) / len + (v - .5) * .5, 0, 1);
    const sa = src[p + 3] / 255;
    for (let c = 0; c < 3; c++) px[p + c] = toB(src[p + c] / 255 + lerp(inner[c], outer[c], m) * (.75 + v * .4) * flame * (1 - sa));
    px[p + 3] = toB(Math.max(sa, flame));
  }
  finish(name, size, px);
}
corona('sunmoon', sunmoonPx, .66, { rays: 13, len: .32 });

// IMG_9469: the Rage Sun. Blue fury of a face inside a golden flare, teeth on fire.
const ragePx = body('sun_rage', {
  R: .6,
  height: (x, y) => {
    const brow = gauss(x, y, -.36, .3, .38, .08) * .9 + gauss(x, y, .36, .3, .38, .08) * .9 - gauss(x, y, 0, .24, .06, .2) * .4;
    const nose = gauss(x, y, 0, 0, .12, .2) * .7;
    const cheek = gauss(x, y, -.55, -.15, .2, .2) * .4 + gauss(x, y, .55, -.15, .2, .2) * .4;
    const mouth = -gauss(x, y, 0, -.5, .5, .22) * 1.2;
    return brow + nose + cheek + mouth + N.fbm(x * 5, y * 5, 4) * .08;
  },
  albedo: (x, y) => {
    const v = N.fbm(x * 6, y * 6, 5) + .5;
    return [.02 + v * .05, .03 + v * .1, .55 + v * .4];
  },
  emissive: (x, y) => {
    const e1 = Math.hypot((x + .36 - (y - .15) * -.5) / .2, (y - .15) / .05), e2 = Math.hypot((x - .36 - (y - .15) * .5) / .2, (y - .15) / .05);
    const eye = Math.max(1 - smoothstep(.7, 1, e1), 1 - smoothstep(.7, 1, e2));
    const inM = Math.hypot(x / .54, (y + .5) / .24);
    const toothTop = Math.abs(y + .36) < .1 && Math.sin(x * 22) > 0 && inM < 1 ? 1 : 0;
    const toothBot = Math.abs(y + .64) < .08 && Math.sin(x * 22 + 1.5) > 0 && inM < 1 ? 1 : 0;
    const t = Math.max(toothTop, toothBot);
    const rim = smoothstep(.86, 1, Math.hypot(x, y));
    return [eye * 1.4 + t * 1.3 + rim * .8 + (inM < 1 ? .25 : 0), eye * 1 + t * .55 + rim * .5 + (inM < 1 ? .05 : 0), t * .1 + (inM < 1 ? .3 : 0)];
  },
  glow: [1, .7, .1], glowSize: .25, glowAmt: .9, ambient: .8, bump: 1.6, light: [0, .4, .9],
});
corona('sun_rage', ragePx, .6, { rays: 14, len: .4, inner: [1, .65, .08], outer: [1, .9, .25], wob: .2, spike: true });

// IMG_9473: the swirling well of worlds, blue white spiral
{
  const size = S, px = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + .5) / size * 2 - 1, y = 1 - (j + .5) / size * 2, p = (j * size + i) * 4;
    const r = Math.hypot(x, y) / .84, a = Math.atan2(y, x);
    const sw = a * 2 + Math.log(r + .05) * 6.5;
    const n = N.fbm(Math.cos(sw) * 1.4 + r * 3, Math.sin(sw) * 1.4 + r * 3, 5);
    const band = Math.pow(Math.sin(sw * 1) * .5 + .5, 2.2) + n * .9;
    const core = Math.exp(-r * r * 7) * .6;
    const edge = smoothstep(1, .93, r);
    const rim = Math.exp(-Math.pow((r - .97) / .025, 2));
    const v = clamp(band, 0, 1.3);
    px[p] = toB((.1 + v * .78 + core + rim * .6) * edge + rim * .3);
    px[p + 1] = toB((.15 + v * .72 + core + rim * .7) * edge + rim * .3);
    px[p + 2] = toB((.5 + v * .6 + core + rim) * edge + rim * .4);
    px[p + 3] = toB(Math.max(edge, rim * .6));
  }
  finish('portal', size, px);
}
// IMG_9457: blue galaxy cloud
{
  const size = S, px = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + .5) / size * 2 - 1, y = 1 - (j + .5) / size * 2, p = (j * size + i) * 4;
    const r = Math.hypot(x, y * 1.2), a = Math.atan2(y * 1.2, x);
    const sw = a * 2 + r * 8;
    const n = Math.pow(clamp(N.fbm(x * 3 + Math.cos(sw) * .35, y * 3 + Math.sin(sw) * .35, 6) + .5, 0, 1), 2.2);
    const f = smoothstep(.85, .2, r);
    const dust = Math.pow(Math.max(0, N2.n2(x * 60, y * 60)), 8) * 30 * f;
    const v = n * f * 2.2;
    px[p] = toB(v * .3 + dust); px[p + 1] = toB(v * .55 + dust); px[p + 2] = toB(v * 1.3 + dust); px[p + 3] = toB(Math.min(1, v * .9 + dust));
  }
  finish('galaxy', size, px);
}
// IMG_9526: ringed planet of gold dust
{
  const size = S, px = new Uint8Array(size * size * 4);
  const R0 = .34;
  const tilt = -.62, ct = Math.cos(tilt), st = Math.sin(tilt), squash = .24;
  const L = norm([-.5, .4, .75]);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x0 = (i + .5) / size * 2 - 1, y0 = 1 - (j + .5) / size * 2, p = (j * size + i) * 4;
    const x = x0 * ct - y0 * st, y = (x0 * st + y0 * ct) / squash;
    const rr = Math.hypot(x, y);
    const ringV = rr > .42 && rr < .98 ? (Math.sin(rr * 90) * .25 + Math.sin(rr * 31 + 1) * .3 + .6) * smoothstep(.42, .5, rr) * smoothstep(.98, .9, rr) : 0;
    const sp = Math.pow(Math.max(0, N2.n2(x0 * 80, y0 * 80)), 6) * 16;
    let c = [ringV * .95 + ringV * sp, ringV * .72 + ringV * sp, ringV * .34 + ringV * sp * .8], a = ringV * .92;
    const r = Math.hypot(x0, y0) / R0;
    const front = (y0 * ct + x0 * st) < 0;   // near half of the ring passes in front of the ball
    if (r < 1 && !(front && ringV > .1)) {
      const nz = Math.sqrt(1 - r * r), nx = x0 / R0, ny = y0 / R0;
      const d = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      const v = N.fbm(x0 * 22, y0 * 22, 5) + .5;
      const star = Math.pow(Math.max(0, N.n2(x0 * 70, y0 * 70)), 5) * 22;
      const base = .08 + d * .9;
      c = [(.55 + v * .4) * base + star * .9, (.4 + v * .3) * base + star * .75, (.14 + v * .2) * base + star * .5];
      a = 1;
    }
    for (let q = 0; q < 3; q++) px[p + q] = toB(c[q]);
    px[p + 3] = toB(Math.min(1, a));
  }
  finish('planet_ring', size, px);
}
body('planet_black', {
  height: () => 0, albedo: () => [.003, .003, .006], ambient: 1, glow: [.5, .55, .75], glowSize: .03, glowAmt: 1,
  emissive: (x, y) => { const r = Math.hypot(x, y); const rim = smoothstep(.95, 1, r) * smoothstep(-.2, .8, x * -.7 + y * .7); return [rim * .55, rim * .62, rim * .9]; },
});
body('planet_teal', {
  height: (x, y) => N.fbm(x * 4, y * 4, 5) * .3,
  albedo: (x, y) => { const v = N.fbm(x * 3, y * 3, 5) + .5; const l = Math.abs(Math.sin(x * 40 + N.n2(x * 2, y * 2) * 8)) > .96 ? .25 : 0; return [.08 + v * .25 + l, .42 + v * .3 + l, .46 + v * .3 + l]; },
  glow: [.4, .7, .7], glowSize: .08, ambient: .65,
});
body('planet_bronze', {
  height: (x, y) => moonH(x, y), albedo: (x, y) => { const v = Math.sin(y * 22 + N.n2(x * 3, y * 3) * 4) * .25 + .6; return [v * .9, v * .66, v * .34]; }, glow: [.5, .35, .1], ambient: .3, size: 512,
});

// IMG_9537: a vast painted wheel in the sky with a blinding hub and a falling beam
{
  const size = S, px = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x0 = (i + .5) / size * 2 - 1, y0 = 1 - (j + .5) / size * 2, p = (j * size + i) * 4;
    const x = x0, y = (y0 - .22) / .42;
    const r = Math.hypot(x, y), a = Math.atan2(y, x);
    let c = [0, 0, 0], al = 0;
    if (r < .98) {
      const ring = Math.sin(r * 60) * .12 + Math.sin(r * 17) * .2;
      const panels = Math.pow(Math.abs(Math.sin(a * 14 + r * 3)), 8) * .35 * smoothstep(.2, .5, r);
      const v = N.fbm(a * 3, r * 9, 5) + .5;
      const inner = smoothstep(.1, .33, r);
      const base = [.62 + v * .3 + ring, .42 + v * .25 + ring, .22 + v * .15 + ring * .7];
      const red = smoothstep(.45, .62, r) * smoothstep(.8, .66, r) * .4;
      c = [base[0] + red * .3 + panels, base[1] - red * .3 + panels * .8, base[2] - red * .15 + panels * .5].map((q) => q * inner);
      al = smoothstep(.98, .94, r) * Math.max(inner, .02);
      const hub = Math.exp(-r * r * 26) * 2.4;
      c = c.map((q) => q + hub); al = Math.max(al, Math.min(1, hub));
    }
    const beam = y0 < .22 ? Math.exp(-Math.pow(x0 / (.05 + (.22 - y0) * .16), 2)) * smoothstep(-1, .2, y0) * .75 : 0;
    c = c.map((q) => q + beam * (1 - al));
    al = Math.max(al, beam * .85);
    for (let q = 0; q < 3; q++) px[p + q] = toB(c[q]);
    px[p + 3] = toB(al);
  }
  finish('halo_disc', size, px);
}
function star4(name, col, core = 1) {
  const size = 1024, px = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + .5) / size * 2 - 1, y = 1 - (j + .5) / size * 2, p = (j * size + i) * 4;
    const r = Math.hypot(x, y);
    const v = Math.exp(-r * r * 60) * 2 * core + Math.exp(-Math.abs(x) * 130) * Math.exp(-Math.abs(y) * 2.2) + Math.exp(-Math.abs(y) * 130) * Math.exp(-Math.abs(x) * 3.2) * .8;
    const ring = Math.exp(-Math.pow((r - .3) / .07, 2)) * .08 * (1 + N.fbm(x * 6, y * 6, 3));
    for (let c = 0; c < 3; c++) px[p + c] = toB(lerp(col[c], 1, Math.min(1, v * .6)) * (v + ring));
    px[p + 3] = toB(Math.min(1, v * .7));
  }
  finish(name, size, px);
}
star4('cross_star', [1, .35, .35]); star4('cross_star_red', [1, .1, .08], .6);
// IMG_9460 / 9461: floating lidded eye pods
{
  const size = 512, px = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = ((i + .5) / size * 2 - 1) / .92, y = (1 - (j + .5) / size * 2) / .6, p = (j * size + i) * 4;
    const r = Math.hypot(x, y);
    if (r > 1) continue;
    const nz = Math.sqrt(1 - r * r);
    const lit = .35 + .65 * Math.max(0, x * -.4 + y * .5 + nz * .75);
    const slit = Math.abs(y + .08 + x * x * .35);
    const lid = slit < .022 ? .1 : 1;
    const vein = 1 + N.fbm(x * 10, y * 10, 3) * .4;
    const ir = Math.hypot(x, y + .08);
    const open = y < -.08 + x * x * -.35 && y > -.42 && Math.abs(x) < .7;
    let c = [.95 * vein, .42 * vein, .5 * vein];
    if (open) c = ir < .24 ? (ir < .1 ? [.02, .02, .05] : [.2, .1, .75]) : [.95, .92, .9];
    px[p] = toB(c[0] * lit * lid); px[p + 1] = toB(c[1] * lit * lid); px[p + 2] = toB(c[2] * lit * lid); px[p + 3] = toB(clamp((1 - r) * 40, 0, 1));
  }
  finish('eye_lid', size, px);
}
console.log('sky bodies done');

// ---------- foliage cards ----------
class Canvas {
  constructor(s, bg) { this.s = s; this.px = new Float32Array(s * s * 4); this.bg = bg; for (let i = 0; i < s * s; i++) { this.px[i * 4] = bg[0]; this.px[i * 4 + 1] = bg[1]; this.px[i * 4 + 2] = bg[2]; } }
  blend(x, y, c, a) {
    if (x < 0 || y < 0 || x >= this.s || y >= this.s) return;
    const p = (y * this.s + x) * 4, o = this.px[p + 3], na = a + o * (1 - a);
    if (na <= 0) return;
    for (let k = 0; k < 3; k++) this.px[p + k] = (c[k] * a + this.px[p + k] * o * (1 - a)) / na;
    this.px[p + 3] = na;
  }
  line(x0, y0, x1, y1, w0, w1, c0, c1 = c0) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d * 2) + 1;
    for (let s = 0; s <= n; s++) {
      const t = s / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t), w = lerp(w0, w1, t), c = [0, 1, 2].map((k) => lerp(c0[k], c1[k], t));
      for (let j = Math.floor(y - w - 1); j <= y + w + 1; j++) for (let i = Math.floor(x - w - 1); i <= x + w + 1; i++) {
        const a = clamp(w + .5 - Math.hypot(i + .5 - x, j + .5 - y), 0, 1);
        if (a > 0) this.blend(i, j, c, a);
      }
    }
  }
  ellipse(cx, cy, rx, ry, ang, c, shade = 0) {
    const R = Math.max(rx, ry) + 1, ca = Math.cos(ang), sa = Math.sin(ang);
    for (let j = Math.floor(cy - R); j <= cy + R; j++) for (let i = Math.floor(cx - R); i <= cx + R; i++) {
      const dx = i + .5 - cx, dy = j + .5 - cy, u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry, r = u * u + v * v;
      if (r < 1) { const s = 1 + shade * (u * .5 - r * .5); this.blend(i, j, c.map((q) => q * s), clamp((1 - r) * rx, 0, 1)); }
    }
  }
  save(name) {
    const out = new Uint8Array(this.s * this.s * 4);
    for (let i = 0; i < out.length; i += 4) { out[i] = toB(this.px[i]); out[i + 1] = toB(this.px[i + 1]); out[i + 2] = toB(this.px[i + 2]); out[i + 3] = toB(this.px[i + 3]); }
    const f = path.join(FOL, name + '.png'); writePng(f, this.s, this.s, out, 4); importStub(f, { fix: true, compress: 2 });
  }
}
const Rn = makeNoise(808);
const vary = (c, v) => { const f = 1 + (Rn.rnd() - .5) * v; return c.map((q) => q * f); };

{ // conifer bough: lots of drooping needle sprays, grey so the shader can tint per region
  const s = 512, c = new Canvas(s, [.35, .42, .36]);
  for (let b = 0; b < 3; b++) {
    const y0 = s * (.22 + b * .28);
    c.line(s * .5, y0 - 30, s * .5 + (b - 1) * 8, s * .95, 3, 1.2, [.2, .16, .12]);
    for (let i = 0; i < 26; i++) {
      const t = i / 26, side = i % 2 ? 1 : -1;
      const px = s * .5, py = y0 + t * s * .6;
      const len = (1 - t * .4) * s * .28 * (0.7 + Rn.rnd() * .5);
      const ex = px + side * len, ey = py + len * .55;
      c.line(px, py, ex, ey, 1.6, .6, [.22, .22, .17]);
      for (let k = 0; k < 18; k++) {
        const q = k / 18, nx = lerp(px, ex, q), ny = lerp(py, ey, q);
        for (const sg of [-1, 1]) {
          const l = (1 - q) * 30 + 10, d = side * .9 + sg * .75;
          c.line(nx, ny, nx + Math.sin(d) * l, ny + Math.cos(d) * l, 1.4, .5, vary([.46, .6, .5], .4), vary([.72, .84, .72], .3));
        }
      }
    }
  }
  c.save('pine');
}
function leafCluster(name, count, rx, ry, col, bg) {
  const s = 512, c = new Canvas(s, bg);
  for (let i = 0; i < 12; i++) {
    const a = Rn.rnd() * 6.28, r = Rn.rnd() * s * .42;
    c.line(s * .5, s * .5, s * .5 + Math.cos(a) * r, s * .5 + Math.sin(a) * r, 2.4, .8, [.24, .2, .14]);
  }
  for (let i = 0; i < count; i++) {
    const a = Rn.rnd() * 6.28, r = Math.sqrt(Rn.rnd()) * s * .46, x = s * .5 + Math.cos(a) * r, y = s * .5 + Math.sin(a) * r;
    const shade = .62 + .55 * (1 - i / count);
    c.ellipse(x, y, rx * (.7 + Rn.rnd() * .6), ry * (.7 + Rn.rnd() * .6), Rn.rnd() * 6.28, vary(col.map((q) => q * shade), .45), .4);
  }
  c.save(name);
}
leafCluster('leaf', 2300, 7, 3.4, [.72, .84, .62], [.4, .5, .34]);
leafCluster('blossom', 2900, 4.6, 3.8, [1, .82, .9], [.9, .62, .74]);
leafCluster('redleaf', 2200, 6.4, 3.2, [1, .72, .5], [.7, .3, .15]);
leafCluster('olive', 2100, 7.4, 2.1, [.72, .8, .62], [.4, .46, .32]);

{ // willow strands
  const s = 512, c = new Canvas(s, [.42, .5, .36]);
  for (let i = 0; i < 44; i++) {
    let x = Rn.rnd() * s, y = 0;
    const dx = (Rn.rnd() - .5) * .25;
    for (let k = 0; k < 44; k++) {
      c.ellipse(x, y, 7, 2.6, 1.3 + (Rn.rnd() - .5) * .9, vary([.7, .8, .55], .4), .3);
      x += dx * 11 + (Rn.rnd() - .5) * 2; y += s / 44;
    }
  }
  c.save('willow');
}
{ // grass tufts: 4 variants side by side so one instance atlas covers it
  const s = 512, c = new Canvas(s, [.4, .5, .3]);
  for (let v = 0; v < 4; v++) {
    const ox = v * s / 4;
    for (let i = 0; i < 70; i++) {
      const x = ox + s / 8 + (Rn.rnd() - .5) * s / 4.6;
      const h = s * (.5 + Rn.rnd() * .48), bend = (Rn.rnd() - .5) * 70, y0 = s;
      const seg = 7;
      let px = x, py = y0;
      const base = vary([.34, .44, .24], .3), tip = vary([.8, .95, .55], .3);
      for (let k = 0; k < seg; k++) {
        const t = (k + 1) / seg, nx = x + bend * t * t, ny = y0 - h * t;
        c.line(px, py, nx, ny, lerp(4.2, .4, (k) / seg), lerp(4.2, .4, t), [0, 1, 2].map((q) => lerp(base[q], tip[q], k / seg)), [0, 1, 2].map((q) => lerp(base[q], tip[q], t)));
        px = nx; py = ny;
      }
    }
  }
  c.save('grass');
}
{ // flower head sprites, white so the bake's flower colour map tints them
  const s = 256, c = new Canvas(s, [.8, .8, .8]);
  c.line(s * .5, s, s * .5, s * .4, 2.4, 1.6, [.3, .45, .2]);
  for (let i = 0; i < 4; i++) c.ellipse(s * (.5 + (i - 1.5) * .13), s * (.8 - i * .04), 18, 6, (i - 1.5) * .9, [.32, .5, .22], .3);
  for (let k = 0; k < 3; k++) {
    const cx = s * (.5 + (k - 1) * .24), cy = s * (.3 + (k % 2) * .13), R = 34 + k * 3;
    c.line(s * .5, s * .7, cx, cy, 1.6, 1.2, [.3, .45, .2]);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; c.ellipse(cx + Math.cos(a) * R * .55, cy + Math.sin(a) * R * .55, R * .52, R * .27, a, [1, 1, 1], .35); }
    c.ellipse(cx, cy, R * .2, R * .2, 0, [1, .85, .3], .2);
  }
  c.save('flower');
}
// ---------- particle sprites ----------
function sprite(name, size, fn) {
  const px = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + .5) / size * 2 - 1, y = (j + .5) / size * 2 - 1, p = (j * size + i) * 4;
    const [c, a] = fn(x, y);
    px[p] = toB(c[0]); px[p + 1] = toB(c[1]); px[p + 2] = toB(c[2]); px[p + 3] = toB(a);
  }
  const f = path.join(FOL, name + '.png'); writePng(f, size, size, px, 4); importStub(f, { fix: true });
}
sprite('soft', 128, (x, y) => [[1, 1, 1], Math.pow(clamp(1 - Math.hypot(x, y), 0, 1), 2)]);
sprite('puff', 256, (x, y) => { const r = Math.hypot(x, y); const n = N.fbm(x * 3 + 5, y * 3, 5); return [[1, 1, 1], clamp((1 - r * 1.1 + n * 1.1), 0, 1) * clamp((1 - r) * 3, 0, 1) * .75]; });
sprite('sparkle', 128, (x, y) => { const r = Math.hypot(x, y); const v = Math.exp(-r * r * 22) + Math.exp(-Math.abs(x) * 34) * Math.exp(-Math.abs(y) * 3.4) + Math.exp(-Math.abs(y) * 34) * Math.exp(-Math.abs(x) * 3.4); return [[1, 1, 1], clamp(v, 0, 1) * clamp((1 - r) * 3, 0, 1)]; });
sprite('petal', 64, (x, y) => { const v = 1 - (x * x / .7 + y * y / .28); return [[1, 1, 1], clamp(v * 6, 0, 1)]; });
console.log('textures done');
