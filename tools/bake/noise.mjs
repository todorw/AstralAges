// Fast seeded gradient noise for the bake tools.
export function makeNoise(seed = 1) {
  const p = new Uint8Array(512);
  const perm = new Uint8Array(256);
  for (let i = 0; i < 256; i++) perm[i] = i;
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const G = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1.41, 0], [-1.41, 0], [0, 1.41], [0, -1.41]];

  function n2(x, y) {
    const X = Math.floor(x), Y = Math.floor(y);
    const fx = x - X, fy = y - Y;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const xi = X & 255, yi = Y & 255;
    const g = (ix, iy, dx, dy) => { const h = G[p[p[ix & 255] + (iy & 255)] & 7]; return h[0] * dx + h[1] * dy; };
    const a = g(xi, yi, fx, fy), b = g(xi + 1, yi, fx - 1, fy), c = g(xi, yi + 1, fx, fy - 1), d = g(xi + 1, yi + 1, fx - 1, fy - 1);
    const l1 = a + u * (b - a), l2 = c + u * (d - c);
    return (l1 + v * (l2 - l1)) * 0.75;
  }
  function fbm(x, y, oct = 5, lac = 2.03, gain = 0.5) {
    let a = 1, f = 1, sum = 0, tot = 0;
    for (let i = 0; i < oct; i++) { sum += a * n2(x * f + i * 17.3, y * f - i * 9.1); tot += a; a *= gain; f *= lac; }
    return sum / tot;
  }
  function ridged(x, y, oct = 5, lac = 2.05, gain = 0.5) {
    let a = 1, f = 1, sum = 0, tot = 0, w = 1;
    for (let i = 0; i < oct; i++) {
      let v = 1 - Math.abs(n2(x * f - i * 5.7, y * f + i * 3.3) * 1.5);
      v = Math.min(1, Math.max(0, v)); v *= v; v *= w; w = Math.min(1, v * 1.6);
      sum += a * v; tot += a; a *= gain; f *= lac;
    }
    return sum / tot;
  }
  return { n2, fbm, ridged, rnd };
}

export const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
