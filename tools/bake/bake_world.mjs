// Bakes the whole island into assets/world/: height, normals, biome paint, tints, water colour,
// flora placement, rivers, lakes, roads and world.json for the game.
import fs from 'node:fs';
import path from 'node:path';
import { makeNoise, smoothstep, lerp, clamp } from './noise.mjs';
import { writePng } from './png.mjs';
import { WORLD_SIZE, HMAP, TERRAIN_LAYERS, REGIONS, SKIES, RIVERS, LAKES, hex } from './world_data.mjs';
import { LANDMARKS, VISIONS } from './landmarks.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'assets/world');
fs.mkdirSync(OUT, { recursive: true });

const N = HMAP, CELL = WORLD_SIZE / N, HALF = WORLD_SIZE / 2;
const toX = (i) => (i + 0.5) * CELL - HALF;
const toI = (x) => (x + HALF) / CELL - 0.5;
const idx = (i, j) => j * N + i;
const noise = makeNoise(9173), noise2 = makeNoise(5521), noise3 = makeNoise(77);
const layerIdx = Object.fromEntries(TERRAIN_LAYERS.map((n, i) => [n, i]));

const rg = REGIONS.map((r) => ({ ...r, tintA: hex(r.tint), tintB: hex(r.tint2), flowerC: hex(r.flower), waterC: hex(r.water) }));
for (const l of LANDMARKS) {
  const r = REGIONS.find((q) => q.id === l.region);
  l.x = r.x + l.dx; l.z = r.z + l.dz;
}

console.time('height');
const H = new Float32Array(N * N);
const region = new Uint8Array(N * N);        // dominant region per texel
const regionW = new Float32Array(N * N * 2); // [secondary region as float, dominance]
const edge = new Float32Array(N * N);        // 0 at region borders, 1 deep inside

function coastDistance(x, z) {
  // rounded square island with a noisy shoreline; returns >0 inland
  const px = Math.pow(Math.abs(x) / 2760, 5), pz = Math.pow(Math.abs(z) / 2760, 5);
  const d = 1 - Math.pow(px + pz, 1 / 5);
  return d * 2760 + noise3.fbm(x / 900, z / 900, 3) * 300 + noise.fbm(x / 260, z / 260, 4) * 120 + 60;
}

function regionHeight(r, x, z) {
  const [base, amp, ridge, rough] = r.elev;
  const f = noise.fbm(x / 430, z / 430, 5, 2.05, .42 + rough * .2);
  const rd = noise2.ridged(x / 640, z / 640, 5, 2.1, .5);
  let h = base + amp * f * 1.8 + ridge * Math.pow(rd, 1.8) * 1.3;
  if (r.shape === 'canyon') {
    // winding corridors between tall flat-topped walls (File_040)
    const v = Math.abs(noise3.fbm(x / 190, z / 190, 3));
    h += 62 * smoothstep(.05, .13, v) + 10 * smoothstep(.13, .3, v);
  } else if (r.shape === 'valley') {
    const d = Math.hypot(x - r.x, z - r.z) / 620;
    h += 120 * Math.pow(Math.max(0, d - .28), 1.5);
  } else if (r.shape === 'fjord') {
    h += 40 * rd * rd;
  } else if (r.shape === 'mesa') {
    const t = (h + noise3.fbm(x / 110, z / 110, 3) * 16) / 22;
    const q = Math.floor(t) + smoothstep(.72, .92, t - Math.floor(t));
    h = lerp(h, q * 22, .75);
  } else if (r.shape === 'coast') {
    h *= .85;
  }
  return h;
}

for (let j = 0; j < N; j++) {
  const z = toX(j);
  for (let i = 0; i < N; i++) {
    const x = toX(i);
    // domain warp so borders are organic rather than straight Voronoi lines
    const wx = x + noise2.fbm(x / 760, z / 760, 3) * 420 + noise.fbm(x / 170, z / 170, 2) * 50;
    const wz = z + noise2.fbm(x / 760 + 40, z / 760 - 13, 3) * 420 + noise.fbm(x / 170 + 9, z / 170 + 21, 2) * 50;
    let best = 0, bestD = 1e18, sec = 0, secD = 1e18, sumW = 0, h = 0;
    for (let q = 0; q < rg.length; q++) {
      const r = rg[q];
      const dx = wx - r.x, dz = wz - r.z, d2 = dx * dx + dz * dz;
      if (d2 < bestD) { sec = best; secD = bestD; best = q; bestD = d2; } else if (d2 < secD) { sec = q; secD = d2; }
    }
    const db = Math.sqrt(bestD), ds = Math.sqrt(secD);
    const gap = ds - db;               // distance past the Voronoi border
    const e = smoothstep(0, 170, gap);
    // blend only across the nearest regions for speed
    const t = 0.5 + 0.5 * smoothstep(0, 170, gap);
    h = lerp(regionHeight(rg[sec], x, z), regionHeight(rg[best], x, z), t);
    // ridgelines between biomes, keeps each one its own valley
    const borderRidge = (1 - smoothstep(0, 110, gap)) * (.35 + noise.ridged(x / 330, z / 330, 4) * 1.3);
    const sameFamily = rg[best].family === rg[sec].family;
    h += borderRidge * (sameFamily ? 16 : 50);
    const c = coastDistance(x, z);
    const shelf = rg[best].shape === 'coast' ? 150 : 260;
    const coastDrop = rg[best].shape === 'coast' ? 160 : 0;
    const land = smoothstep(-40 + coastDrop, shelf + coastDrop, c);
    h = lerp(-14, h, land);
    if (c < -40 + coastDrop) h = -14 - (40 - c + coastDrop) * 0.04;
    H[idx(i, j)] = h;
    region[idx(i, j)] = best;
    regionW[idx(i, j) * 2] = sec; regionW[idx(i, j) * 2 + 1] = t;
    edge[idx(i, j)] = e;
  }
}
console.timeEnd('height');

const heightAt = (x, z) => {
  const fx = clamp(toI(x), 0, N - 1.001), fz = clamp(toI(z), 0, N - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  return lerp(lerp(H[idx(i, j)], H[idx(i + 1, j)], u), lerp(H[idx(i, j + 1)], H[idx(i + 1, j + 1)], u), v);
};

// ---- stamp helpers: apply a smooth change around a point keeping the strongest weight per texel ----
const roadMask = new Float32Array(N * N);
const waterMask = new Uint8Array(N * N);
const padMask = new Float32Array(N * N);
const floorMask = new Float32Array(N * N);   // built-on pads: no grass poking through floors
const padLayer = new Int16Array(N * N).fill(-1);

function stamp(x, z, radius, falloff, fn) {
  const R = radius + falloff;
  const i0 = Math.max(0, Math.floor(toI(x - R))), i1 = Math.min(N - 1, Math.ceil(toI(x + R)));
  const j0 = Math.max(0, Math.floor(toI(z - R))), j1 = Math.min(N - 1, Math.ceil(toI(z + R)));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const d = Math.hypot(toX(i) - x, toX(j) - z);
    if (d <= R) fn(idx(i, j), d <= radius ? 1 : 1 - smoothstep(radius, R, d), d);
  }
}

// ---- lakes ----
for (const l of LAKES) {
  stamp(l.x, l.z, l.r * .92, 90, (k, w) => {
    const bed = l.level - 1 - 5 * w;
    H[k] = w >= 1 ? bed : lerp(H[k], Math.min(H[k], lerp(l.level + 2, bed, w)), Math.min(1, w * 1.6));
    if (w > .6) waterMask[k] = 1;
  });
}

// ---- rivers: resample, force a downhill profile, carve ----
function catmull(pts, step) {
  const out = [];
  const P = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    const len = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const n = Math.max(2, Math.ceil(len / step));
    for (let s = 0; s < n; s++) {
      const t = s / n, t2 = t * t, t3 = t2 * t;
      const f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

const riversOut = [];
for (const r of RIVERS) {
  const path = catmull(r.pts, 8);
  // meander
  for (let i = 0; i < path.length; i++) {
    const m = noise3.fbm(path[i][0] / 90, path[i][1] / 90, 2) * 26;
    const nx = i < path.length - 1 ? path[i + 1][1] - path[i][1] : 0, nz = i < path.length - 1 ? path[i][0] - path[i + 1][0] : 1;
    const l = Math.hypot(nx, nz) || 1;
    path[i][0] += nx / l * m; path[i][1] += nz / l * m;
  }
  const lv = path.map(([x, z]) => heightAt(x, z) - 1.4);
  for (let i = 1; i < lv.length; i++) lv[i] = Math.min(lv[i], lv[i - 1] - 0.02);
  for (let it = 0; it < 30; it++) for (let i = 1; i < lv.length - 1; i++) lv[i] = Math.min(lv[i - 1], .25 * lv[i - 1] + .5 * lv[i] + .25 * lv[i + 1]);
  const pts = [];
  for (let i = 0; i < path.length; i++) {
    const [x, z] = path[i];
    const y = Math.max(lv[i], .2);
    stamp(x, z, r.width * .55, r.width * 1.4, (k, w) => {
      const bed = y - r.depth;
      H[k] = lerp(H[k], Math.min(H[k], w >= 1 ? bed : lerp(y + 1.2, bed, w)), Math.min(1, w * 1.8));
      if (w > .5) waterMask[k] = 1;
    });
    pts.push([+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)]);
  }
  riversOut.push({ id: r.id, style: r.style, width: r.width, pts });
}

// ---- pads ----
function padHeightFor(l) {
  if (l.padY !== undefined) return l.padY;
  if (!l.pad) return heightAt(l.x, l.z);
  return heightAt(l.x, l.z);
}
for (const l of LANDMARKS) l.y = l.y !== undefined ? l.y : padHeightFor(l);

// ---- roads ----
console.time('roads');
const nodes = rg.map((r) => [r.x, r.z, r]);
const edges = new Set();
const pair = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
// connect every region to its nearest neighbours so the whole island is walkable
for (let a = 0; a < nodes.length; a++) {
  const order = nodes.map((n, b) => [Math.hypot(n[0] - nodes[a][0], n[1] - nodes[a][1]), b]).filter((o) => o[1] !== a).sort((p, q) => p[0] - q[0]);
  edges.add(pair(a, order[0][1])); edges.add(pair(a, order[1][1]));
  if (order[2][0] < 1150) edges.add(pair(a, order[2][1]));
}
const roadsOut = [];
function layRoad(ax, az, bx, bz, width, surface, major) {
  const len = Math.hypot(bx - ax, bz - az);
  const mids = Math.max(1, Math.floor(len / 170));
  const ctrl = [[ax, az]];
  for (let i = 1; i < mids; i++) {
    const t = i / mids, mx = lerp(ax, bx, t), mz = lerp(az, bz, t);
    const nx = -(bz - az) / len, nz = (bx - ax) / len;
    const w = noise.fbm(mx / 260, mz / 260, 3) * Math.min(160, len * .22);
    ctrl.push([mx + nx * w, mz + nz * w]);
  }
  ctrl.push([bx, bz]);
  const path = catmull(ctrl, 5);
  let tgt = path.map(([x, z]) => heightAt(x, z));
  for (let i = 0; i < path.length; i++) {
    for (const l of LAKES) if (Math.hypot(path[i][0] - l.x, path[i][1] - l.z) < l.r + 16) tgt[i] = Math.max(tgt[i], l.level + .9);
    tgt[i] = Math.max(tgt[i], 2.6);
  }
  for (let it = 0; it < 90; it++) {
    const t2 = tgt.slice();
    for (let i = 1; i < tgt.length - 1; i++) t2[i] = .25 * tgt[i - 1] + .5 * tgt[i] + .25 * tgt[i + 1];
    tgt = t2;
  }
  for (let i = 0; i < path.length; i += 1) {
    const [x, z] = path[i];
    stamp(x, z, width * .5, 12, (k, w) => {
      if (w > roadMask[k]) roadMask[k] = w;
      H[k] = lerp(H[k], tgt[i], w * .9);
      waterMask[k] = w > .7 ? 0 : waterMask[k];
    });
  }
  roadsOut.push({ surface, major, pts: path.filter((_, i) => i % 6 === 0).map(([x, z], i) => [+x.toFixed(1), +tgt[i * 6].toFixed(1), +z.toFixed(1)]) });
}
for (const e of edges) {
  const [a, b] = e.split('-').map(Number);
  layRoad(nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1], 9, rg[a].road, true);
}
// landmarks chain off each other rather than forming a star around the region centre
for (const r of rg) {
  const todo = LANDMARKS.filter((l) => l.region === r.id && l.pad).sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z));
  const done = [[r.x, r.z]];
  for (const l of todo) {
    let best = done[0], bd = 1e12;
    for (const p of done) { const d = Math.hypot(p[0] - l.x, p[1] - l.z); if (d < bd) { bd = d; best = p; } }
    if (bd > 30) layRoad(l.x, l.z, best[0], best[1], 5.5, r.road, false);
    done.push([l.x, l.z]);
  }
}
console.timeEnd('roads');

// recompute landmark pad heights now that terrain settled, then flatten
for (const l of LANDMARKS) {
  if (l.padY === undefined && l.pad) l.y = Math.max(heightAt(l.x, l.z), 3);
}
for (const l of LANDMARKS) {
  if (!l.pad) continue;
  const r = l.pad, Y = l.y;
  // tall plinths (padY) get a wider, gentler slope that reads as a hill
  const fall = Math.max(30, Math.abs(Y - heightAt(l.x, l.z)) * 2.2);
  stamp(l.x, l.z, r, fall, (k, w) => {
    H[k] = lerp(H[k], Y, w);
    if (w > padMask[k]) padMask[k] = w;
    if (r > 18 && w > floorMask[k]) floorMask[k] = w;
  });
}

// ---- a little final smoothing where stamps created creases ----
{
  const c = H.slice();
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    const k = idx(i, j);
    if (roadMask[k] > 0.02 || padMask[k] > 0.02) H[k] = (c[k] * 4 + c[k - 1] + c[k + 1] + c[k - N] + c[k + N]) / 8;
  }
}
// re-read final terrain height so landmarks sit exactly on the ground
for (const l of LANDMARKS) if (l.pad) l.y = heightAt(l.x, l.z);

// ---- paint ----
console.time('paint');
const normal = new Uint8Array(N * N * 4);
const splat = new Uint8Array(N * N * 4);
const T = 1024, tS = N / T;
const tint = new Uint8Array(T * T * 4);
const flower = new Uint8Array(T * T * 4);
const W = 512, wS = N / W;
const waterTex = new Uint8Array(W * W * 4);
const toByte = (v) => clamp(Math.round(v * 255), 0, 255);
const srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055);

for (let j = 0; j < N; j++) {
  const z = toX(j);
  for (let i = 0; i < N; i++) {
    const x = toX(i), k = idx(i, j), p = k * 4;
    const hL = H[idx(Math.max(i - 1, 0), j)], hR = H[idx(Math.min(i + 1, N - 1), j)];
    const hD = H[idx(i, Math.max(j - 1, 0))], hU = H[idx(i, Math.min(j + 1, N - 1))];
    const dx = (hR - hL) / (2 * CELL), dz = (hU - hD) / (2 * CELL);
    const len = Math.hypot(dx, dz, 1), nx = -dx / len, nz = -dz / len, ny = 1 / len;
    normal[p] = toByte(nx * .5 + .5); normal[p + 1] = toByte(nz * .5 + .5);

    const rq = rg[region[k]], rs = rg[regionW[k * 2]];
    const t = regionW[k * 2 + 1];
    const dom = noise3.n2(x / 26, z / 26) * .22 + noise3.n2(x / 7, z / 7) * .1 + t > .5 + .22 * (1 - edge[k]) * 0 ? rq : rs;
    const n = noise.fbm(x / 70, z / 70, 3) + .5;
    let a = layerIdx[dom.ground[0]], b = layerIdx[dom.ground[1]], blend = smoothstep(.42, .62, n);
    const hh = H[k];
    if (hh < 3.4 && dom.shape !== 'flats') { a = layerIdx.t_beach; b = layerIdx.t_beach; blend = 0; }
    if (hh > 250 + noise.n2(x / 60, z / 60) * 30 && dom.family !== 'ages') { a = layerIdx.t_snow; b = layerIdx.t_snow; blend = 0; }
    if (roadMask[k] > .4) { a = layerIdx[dom.road]; b = a; blend = 0; }
    splat[p] = a; splat[p + 1] = b; splat[p + 2] = toByte(blend);
    splat[p + 3] = toByte(dom.sparkle * (padMask[k] > .5 ? .2 : 1));
    normal[p + 2] = layerIdx[dom.rock];
    normal[p + 3] = toByte(Math.min(1, roadMask[k] + padMask[k]));
  }
}
for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
  const si = Math.min(N - 1, Math.floor((i + .5) * tS)), sj = Math.min(N - 1, Math.floor((j + .5) * tS));
  const k = idx(si, sj), x = toX(si), z = toX(sj);
  const a = rg[region[k]], b = rg[regionW[k * 2]], w = regionW[k * 2 + 1];
  const c1 = noise2.fbm(x / 120, z / 120, 3) + .5, c2 = noise2.fbm(x / 120 + 7, z / 120 + 3, 3) + .5;
  const tintA = [0, 1, 2].map((c) => lerp(a.tintA[c], a.tintB[c], smoothstep(.3, .7, c1)));
  const tintB = [0, 1, 2].map((c) => lerp(b.tintA[c], b.tintB[c], smoothstep(.3, .7, c2)));
  const tc = [0, 1, 2].map((c) => lerp(tintB[c], tintA[c], w));
  const g = lerp(b.grass, a.grass, w) * (1 - Math.min(1, roadMask[k] * 1.3)) * (1 - Math.min(1, floorMask[k] * 1.4)) * (H[k] < 2.8 ? 0 : 1) * (waterMask[k] ? 0 : 1);
  const p = (j * T + i) * 4;
  tint[p] = toByte(srgb(tc[0])); tint[p + 1] = toByte(srgb(tc[1])); tint[p + 2] = toByte(srgb(tc[2])); tint[p + 3] = toByte(g);
  const fp = lerp(b.flowerAmt, a.flowerAmt, w) * smoothstep(.45, .75, noise3.fbm(x / 60, z / 60, 3) + .5) * (g > .1 ? 1 : 0);
  const fc = [0, 1, 2].map((c) => lerp(b.flowerC[c], a.flowerC[c], w));
  flower[p] = toByte(srgb(fc[0])); flower[p + 1] = toByte(srgb(fc[1])); flower[p + 2] = toByte(srgb(fc[2])); flower[p + 3] = toByte(fp);
}
for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
  const k = idx(Math.min(N - 1, Math.floor((i + .5) * wS)), Math.min(N - 1, Math.floor((j + .5) * wS)));
  const a = rg[region[k]], b = rg[regionW[k * 2]], w = regionW[k * 2 + 1];
  const p = (j * W + i) * 4;
  for (let c = 0; c < 3; c++) waterTex[p + c] = toByte(srgb(lerp(b.waterC[c], a.waterC[c], w)));
  waterTex[p + 3] = toByte(lerp(b.waterGlow, a.waterGlow, w));
}
console.timeEnd('paint');

// ---- flora ----
console.time('flora');
const FLORA_TYPES = ['pine', 'oak', 'gnarl', 'dead', 'twist', 'cypress', 'palm', 'olive', 'willow', 'blossom', 'appletree', 'redtree',
  'mushroom', 'crystal', 'shard', 'lightspire', 'star', 'boulder', 'redbush', 'desertbush'];
const floraIdx = Object.fromEntries(FLORA_TYPES.map((n, i) => [n, i]));
const CHUNK = 256, CH = Math.ceil(WORLD_SIZE / CHUNK);
const buckets = new Map();
const rng = makeNoise(4242);
const STEP = 10.5;
let total = 0;
for (let z = -HALF + STEP; z < HALF - STEP; z += STEP) for (let x = -HALF + STEP; x < HALF - STEP; x += STEP) {
  const px = x + (rng.rnd() - .5) * STEP * .95, pz = z + (rng.rnd() - .5) * STEP * .95;
  const fi = Math.round(toI(px)), fj = Math.round(toI(pz));
  if (fi < 1 || fj < 1 || fi >= N - 1 || fj >= N - 1) continue;
  const k = idx(fi, fj);
  const y = H[k];
  if (y < 3.2 || roadMask[k] > .05 || padMask[k] > .05 || waterMask[k]) continue;
  const nb = normal[k * 4 + 1] / 255 * 2 - 1, na = normal[k * 4] / 255 * 2 - 1;
  const steep = Math.hypot(na, nb);
  if (steep > .62) continue;
  const r = rg[region[k]];
  const forest = smoothstep(.34, .6, noise2.fbm(px / 140, pz / 140, 4) + .5);
  const roll = rng.rnd();
  let acc = 0;
  for (const [type, dens] of Object.entries(r.flora)) {
    const rocky = type === 'boulder' || type === 'shard' || type === 'crystal' || type === 'lightspire';
    acc += dens * .62 * (rocky ? .55 : (.12 + forest));
    if (roll < acc) {
      const t = floraIdx[type];
      const cx = Math.floor((px + HALF) / CHUNK), cz = Math.floor((pz + HALF) / CHUNK);
      const key = cz * CH + cx;
      let m = buckets.get(key); if (!m) buckets.set(key, (m = new Map()));
      let arr = m.get(t); if (!arr) m.set(t, (arr = []));
      const s = .75 + rng.rnd() * .7;
      arr.push(+px.toFixed(2), +heightAt(px, pz).toFixed(2), +pz.toFixed(2), rng.rnd() * Math.PI * 2, s);
      total++;
      break;
    }
  }
}
const floraIndex = { types: FLORA_TYPES, chunk: CHUNK, entries: [] };
const parts = [];
let off = 0;
for (const [key, m] of buckets) {
  for (const [t, arr] of m) {
    const f = new Float32Array(arr);
    floraIndex.entries.push({ c: key, t, o: off, n: arr.length / 5 });
    parts.push(Buffer.from(f.buffer));
    off += arr.length / 5;
  }
}
fs.writeFileSync(path.join(OUT, 'flora.bin'), Buffer.concat(parts));
console.timeEnd('flora');
console.log('flora instances', total);

// ---- write ----
const save = (n, arr) => fs.writeFileSync(path.join(OUT, n), Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength));
save('height.bin', H); save('normal.bin', normal); save('splat.bin', splat); save('tint.bin', tint); save('flower.bin', flower); save('water.bin', waterTex); save('region.bin', region);

// sky zones = landmarks with their own sky
const skyZones = LANDMARKS.filter((l) => l.sky).map((l) => ({ x: l.x, z: l.z, r: l.skyR || 90, sky: l.sky }));
const skies = {};
for (const [k, s] of Object.entries(SKIES)) {
  skies[k] = { ...s };
  for (const f of ['zenith', 'horizon', 'cloudA', 'cloudB', 'nebula', 'aurora', 'sunColor', 'ambient', 'fogColor']) skies[k][f] = hex(s[f]);
}
const world = {
  size: WORLD_SIZE, hmap: N, cell: CELL, tint: T, water: W,
  layers: TERRAIN_LAYERS,
  regions: rg.map((r) => ({ id: r.id, name: r.name, family: r.family, x: r.x, z: r.z, sky: r.sky, enemies: r.enemies, tier: r.tier, music: r.music, grassTall: r.grassTall, grade: r.grade, fogFar: r.fogFar })),
  skies, skyZones, rivers: riversOut, lakes: LAKES.map((l) => ({ ...l, r: l.r })), roads: roadsOut,
  landmarks: LANDMARKS.map((l) => ({ id: l.id, kit: l.kit, region: l.region, name: l.name || l.id, x: +l.x.toFixed(2), y: +l.y.toFixed(2), z: +l.z.toFixed(2), rot: l.rot, scale: l.scale, pad: l.pad, vis: l.vis, actors: l.actors, boss: l.boss || '', travel: !!l.travel })),
  visions: Object.fromEntries(Object.entries(VISIONS).map(([k, v]) => [k, { title: v[0], caption: v[1] }])),
};
fs.writeFileSync(path.join(OUT, 'world.json'), JSON.stringify(world));
fs.writeFileSync(path.join(OUT, 'flora_index.json'), JSON.stringify(floraIndex));

// ---- previews: a shaded biome map for checking the layout, and the in-game map texture ----
const M = 1024, mS = N / M;
const ov = new Uint8Array(M * M * 4);
const famC = { dark: [.25, .25, .75], astral: [.5, .2, .95], light: [1, .75, .85], space: [.15, .15, .22], adventure: [.5, .8, .35], ages: [.95, .8, .45] };
const lastPreview = (forMap) => {
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const si = Math.min(N - 2, Math.floor((i + .5) * mS)), sj = Math.min(N - 2, Math.floor((j + .5) * mS));
    const k = idx(si, sj), h = H[k];
    const sh = clamp(.75 + (H[k] - H[k + N + 1]) * .09, .25, 1.35);
    let c;
    if (h < 0) c = [.05, .14, .32];
    else {
      const f = famC[rg[region[k]].family];
      const t = rg[region[k]].tintA;
      c = [0, 1, 2].map((q) => (f[q] * .55 + Math.sqrt(t[q]) * .45) * sh);
      if (waterMask[k]) c = [.1, .25, .6];
      if (roadMask[k] > .5) c = [.85, .78, .6];
      if (padMask[k] > .6) c = [.95, .9, .75];
    }
    const p = (j * M + i) * 4;
    ov[p] = toByte(c[0]); ov[p + 1] = toByte(c[1]); ov[p + 2] = toByte(c[2]); ov[p + 3] = 255;
  }
};
lastPreview();
writePng(path.join(OUT, 'map.png'), M, M, ov, 4);

let hmax = -1e9, hmin = 1e9; for (const v of H) { hmax = Math.max(hmax, v); hmin = Math.min(hmin, v); }
console.log('height range', hmin.toFixed(1), hmax.toFixed(1), 'roads', roadsOut.length, 'rivers', riversOut.length);
