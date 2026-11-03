// Tileable texture primitives after Evernight's texture kit (src/art/texkit.ts): value and ridged
// fbm, worley cells and coursed masonry layouts. Everything wraps at the [0,1) tile boundary.

export const TAU = Math.PI * 2;
export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const mix = (a, b, t) => a + (b - a) * t;
export const fract = (x) => x - Math.floor(x);
export const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
/** contrast around a pivot, clamped */
export const punch = (x, gain, pivot = 0.5) => clamp01((x - pivot) * gain + pivot);
const fade = (t) => t * t * (3 - 2 * t);
const wrap = (a, n) => { const m = a % n; return m < 0 ? m + n : m; };

export function hash2(x, y, seed = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** tileable value noise; x,y in lattice units repeating every px,py cells */
export function tnoise(x, y, px, py, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), u = fade(x - xi), v = fade(y - yi);
  const x0 = wrap(xi, px), x1 = wrap(xi + 1, px), y0 = wrap(yi, py), y1 = wrap(yi + 1, py);
  const a = hash2(x0, y0, seed), b = hash2(x1, y0, seed), c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** tileable fbm in [0,1]; fx/fy integer base frequencies (anisotropic allowed) */
export function tfbm(u, v, fx, fy, oct, seed, gain = 0.5) {
  let amp = 0.5, sum = 0, norm = 0;
  for (let i = 0; i < oct; i++) { sum += amp * tnoise(u * fx, v * fy, fx, fy, seed + i * 19); norm += amp; amp *= gain; fx *= 2; fy *= 2; }
  return sum / norm;
}
/** tileable ridged noise in [0,1]: bright thin crests */
export function tridge(u, v, fx, fy, oct, seed) {
  let amp = 0.5, sum = 0, norm = 0;
  for (let i = 0; i < oct; i++) { const n = 1 - Math.abs(tnoise(u * fx, v * fy, fx, fy, seed + i * 23) * 2 - 1); sum += amp * n * n; norm += amp; amp *= 0.5; fx *= 2; fy *= 2; }
  return sum / norm;
}

/** result slots of tworley(): nearest and second distance (cell units), cell id, offset to the nearest point */
export const W = { f1: 0, f2: 0, id: 0, dx: 0, dy: 0 };
export function tworley(u, v, nx, ny, seed, jitter = 0.9) {
  const x = u * nx, y = v * ny, xi = Math.floor(x), yi = Math.floor(y);
  let f1 = 9, f2 = 9, id = 0, bx = 0, by = 0;
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
    const cx = xi + ox, cy = yi + oy, wx = wrap(cx, nx), wy = wrap(cy, ny);
    const px = cx + 0.5 + (hash2(wx, wy, seed) - 0.5) * jitter - x;
    const py = cy + 0.5 + (hash2(wx, wy, seed + 7) - 0.5) * jitter - y;
    const d = Math.sqrt(px * px + py * py);
    if (d < f1) { f2 = f1; f1 = d; id = hash2(wx, wy, seed + 13); bx = px; by = py; } else if (d < f2) f2 = d;
  }
  W.f1 = f1; W.f2 = f2; W.id = id; W.dx = bx; W.dy = by;
}

/** result slots of a brick layout: distance to the nearest joint (uv), brick id, local 0..1 coords */
export const B = { edge: 0, id: 0, lx: 0, ly: 0 };
/** coursed masonry / plank / shingle layout: rows = relative course heights, cols per course, jit = joint irregularity */
export function makeBrick(rows, cols, seed, jit, stagger = 0.5) {
  const total = rows.reduce((a, b) => a + b, 0), edges = [0];
  for (const r of rows) edges.push(edges[edges.length - 1] + r / total);
  const nRows = rows.length;
  return (u, v) => {
    v -= Math.floor(v);
    let row = 0;
    while (row < nRows - 1 && v >= edges[row + 1]) row++;
    const y0 = edges[row], y1 = edges[row + 1];
    const off = (row * stagger + hash2(row, 91, seed) * 0.6 * jit) % 1;
    const x = (u - Math.floor(u)) * cols + off;
    const i = Math.floor(x);
    const bnd = (k) => k + (hash2(wrap(k, cols), row, seed) - 0.5) * jit;
    let left, right, idx;
    const bi = bnd(i);
    if (x < bi) { left = bnd(i - 1); right = bi; idx = i - 1; } else {
      const bn = bnd(i + 1);
      if (x >= bn) { left = bn; right = bnd(i + 2); idx = i + 1; } else { left = bi; right = bn; idx = i; }
    }
    B.edge = Math.min(Math.min(x - left, right - x) / cols, Math.min(v - y0, y1 - v));
    B.id = hash2(wrap(idx, cols), row, seed + 5);
    B.lx = (x - left) / (right - left);
    B.ly = (v - y0) / (y1 - y0);
  };
}

export const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
/** gradient map t in [0,1] -> [r,g,b]; stops are sRGB hex, evenly spaced unless pos given */
export function ramp(stops, pos) {
  const N = 256, lut = new Float32Array(N * 3), n = stops.length, cs = stops.map(hex);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    let k = 0, f = 0;
    if (pos) { while (k < n - 2 && t > pos[k + 1]) k++; f = clamp01((t - pos[k]) / Math.max(1e-6, pos[k + 1] - pos[k])); } else { const s = t * (n - 1); k = Math.min(n - 2, Math.floor(s)); f = s - k; }
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = mix(cs[k][c], cs[k + 1][c], f);
  }
  return (t) => { const i = (clamp01(t) * (N - 1)) | 0; return [lut[i * 3], lut[i * 3 + 1], lut[i * 3 + 2]]; };
}
export const scale = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const over = (c, m, t) => [mix(c[0], m[0], t), mix(c[1], m[1], t), mix(c[2], m[2], t)];
/** crunchy texel grain on 2x2 blocks, so it survives the first mip */
export const grain = (x, y, seed, amt) => 1 + (hash2(x >> 1, y >> 1, seed) - 0.5) * 2 * amt;

/** float canvas for stamped shapes (leaves, straws, needles) laid over a painted base; wraps so it tiles */
export class Stamp {
  constructor(n, C, H) { this.n = n; this.C = C; this.H = H; }
  plot(x, y, c, h) {
    const n = this.n, i = wrap(Math.floor(y), n) * n + wrap(Math.floor(x), n);
    this.C[i * 3] = c[0]; this.C[i * 3 + 1] = c[1]; this.C[i * 3 + 2] = c[2];
    if (h !== undefined) this.H[i] = h;
  }
  /** filled rotated ellipse with simple top-left lighting and a midrib */
  leaf(cu, cv, ru, rv, rot, col, light = 0.35, h = 0.7) {
    const n = this.n, cx = cu * n, cy = cv * n, rx = Math.max(0.6, ru * n), ry = Math.max(0.6, rv * n), R = Math.ceil(Math.max(rx, ry)) + 1;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    for (let oy = -R; oy <= R; oy++) for (let ox = -R; ox <= R; ox++) {
      const lx = (ox * cs + oy * sn) / rx, ly = (-ox * sn + oy * cs) / ry;
      const q = lx * lx + ly * ly * (1 + 0.8 * Math.max(0, lx));
      if (q > 1) continue;
      const sh = 1 + light * (-ox - oy) / (R * 1.4) - 0.25 * q - (Math.abs(ly) < 0.12 ? 0.18 : 0);
      this.plot(cx + ox, cy + oy, scale(col, sh), h + (1 - q) * 0.2);
    }
  }
  /** tapered line in uv space, shaded toward its end */
  stroke(u0, v0, u1, v1, width, col, shadeEnd = 1, h = 0.6) {
    const n = this.n, x0 = u0 * n, y0 = v0 * n, x1 = u1 * n, y1 = v1 * n;
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5)), hw = Math.max(0.5, (width * n) / 2);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t, k = 1 + (shadeEnd - 1) * t, w = hw * (1 - t * 0.5), r = Math.ceil(w);
      for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) if (ox * ox + oy * oy <= w * w + 0.3) this.plot(cx + ox, cy + oy, scale(col, k), h);
    }
  }
}
