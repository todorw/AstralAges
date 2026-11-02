// Procedural modelling kit: a small retained mesh builder with a transform stack and a GLB writer.
// Everything in assets/models comes out of this file.
import fs from 'node:fs';

export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

// column-major-free simple 3x4 matrix helpers (row form: [r00,r01,r02,tx, r10..., r20...])
const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const mm = (a, b) => {
  const o = new Array(12);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0);
    }
  }
  return o;
};
const xf = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
const xn = (m, n) => [m[0] * n[0] + m[1] * n[1] + m[2] * n[2], m[4] * n[0] + m[5] * n[1] + m[6] * n[2], m[8] * n[0] + m[9] * n[1] + m[10] * n[2]];

export class Mesh {
  constructor(name = 'mesh') { this.name = name; this.groups = new Map(); this.m = IDENT.slice(); this.stack = []; this.color = [1, 1, 1, 1]; this.uvScale = 1 / 3; }
  group(mat) {
    if (!this.groups.has(mat)) this.groups.set(mat, { pos: [], nor: [], uv: [], col: [], idx: [] });
    return this.groups.get(mat);
  }
  push() { this.stack.push(this.m.slice()); this.savedColor = this.color; return this; }
  pop() { this.m = this.stack.pop(); return this; }
  at(x, y, z, fn) { this.push(); this.translate(x, y, z); fn(this); this.pop(); return this; }
  translate(x, y, z) { this.m = mm(this.m, [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]); return this; }
  scale(x, y = x, z = x) { this.m = mm(this.m, [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]); return this; }
  rotY(d) { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); this.m = mm(this.m, [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]); return this; }
  rotX(d) { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); this.m = mm(this.m, [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]); return this; }
  rotZ(d) { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); this.m = mm(this.m, [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]); return this; }
  tint(r, g, b, a = 1) { this.color = [r, g, b, a]; return this; }
  resetTint() { this.color = [1, 1, 1, 1]; return this; }

  vert(g, p, n, uv, col = this.color) {
    const wp = xf(this.m, p), wn = V.norm(xn(this.m, n));
    g.pos.push(wp[0], wp[1], wp[2]); g.nor.push(wn[0], wn[1], wn[2]); g.uv.push(uv[0], uv[1]); g.col.push(col[0], col[1], col[2], col[3]);
    return g.pos.length / 3 - 1;
  }
  /** quad a,b,c,d counter-clockwise from outside */
  quad(mat, a, b, c, d, opts = {}) {
    const g = this.group(mat);
    const n = opts.n || V.norm(V.cross(V.sub(b, a), V.sub(d, a)));
    const uvs = opts.uv || planarUV([a, b, c, d], n, opts.uvs ?? this.uvScale);
    const cols = opts.cols || [this.color, this.color, this.color, this.color];
    const i = [this.vert(g, a, opts.ns ? opts.ns[0] : n, uvs[0], cols[0]), this.vert(g, b, opts.ns ? opts.ns[1] : n, uvs[1], cols[1]), this.vert(g, c, opts.ns ? opts.ns[2] : n, uvs[2], cols[2]), this.vert(g, d, opts.ns ? opts.ns[3] : n, uvs[3], cols[3])];
    g.idx.push(i[0], i[1], i[2], i[0], i[2], i[3]);
    return this;
  }
  tri(mat, a, b, c, opts = {}) {
    const g = this.group(mat);
    const n = V.norm(V.cross(V.sub(b, a), V.sub(c, a)));
    const uvs = opts.uv || planarUV([a, b, c], n, opts.uvs ?? this.uvScale);
    const i0 = this.vert(g, a, n, uvs[0]), i1 = this.vert(g, b, n, uvs[1]), i2 = this.vert(g, c, n, uvs[2]);
    g.idx.push(i0, i1, i2);
    return this;
  }
  /** box with base centre at x,y,z */
  box(mat, x, y, z, w, h, d, o = {}) {
    const a = x - w / 2, b = x + w / 2, c = y, e = y + h, f = z - d / 2, g = z + d / 2, u = { uvs: o.uvs };
    this.quad(mat, [a, c, g], [b, c, g], [b, e, g], [a, e, g], u);
    this.quad(mat, [b, c, f], [a, c, f], [a, e, f], [b, e, f], u);
    this.quad(mat, [b, c, g], [b, c, f], [b, e, f], [b, e, g], u);
    this.quad(mat, [a, c, f], [a, c, g], [a, e, g], [a, e, f], u);
    if (o.top !== false) this.quad(mat, [a, e, g], [b, e, g], [b, e, f], [a, e, f], u);
    if (o.bottom) this.quad(mat, [a, c, f], [b, c, f], [b, c, g], [a, c, g], u);
    return this;
  }
  /** truncated cone, base centre at x,y,z. r1=0 for a cone */
  cyl(mat, x, y, z, r0, r1, h, seg = 12, o = {}) {
    const g = this.group(mat), base = g.pos.length / 3;
    const circ = Math.max(1, Math.round(2 * Math.PI * Math.max(r0, r1) * (o.uvs ?? this.uvScale)));
    const slope = (r0 - r1) / (h || 1);
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, a = t * Math.PI * 2, cx = Math.cos(a), sx = Math.sin(a);
      const n = V.norm([cx, slope, sx]);
      this.vert(g, [x + cx * r0, y, z + sx * r0], n, [t * circ, 0]);
      this.vert(g, [x + cx * r1, y + h, z + sx * r1], n, [t * circ, h * (o.uvs ?? this.uvScale)]);
    }
    for (let i = 0; i < seg; i++) {
      const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
      g.idx.push(a, b, c, c, b, d);
    }
    if (o.top !== false && r1 > 0.001) this.disc(mat, x, y + h, z, r1, seg);
    if (o.bottom) this.disc(mat, x, y, z, r0, seg, true);
    return this;
  }
  disc(mat, x, y, z, r, seg = 12, down = false) {
    const g = this.group(mat), n = [0, down ? -1 : 1, 0];
    const c = this.vert(g, [x, y, z], n, [x * this.uvScale, z * this.uvScale]);
    const f = g.pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      this.vert(g, [px, y, pz], n, [px * this.uvScale, pz * this.uvScale]);
    }
    for (let i = 0; i < seg; i++) down ? g.idx.push(c, f + i, f + i + 1) : g.idx.push(c, f + i + 1, f + i);
    return this;
  }
  /** surface of revolution: profile = [[radius, y], ...] bottom to top */
  lathe(mat, x, y, z, prof, seg = 16, o = {}) {
    const g = this.group(mat), base = g.pos.length / 3, n = prof.length;
    let v = 0; const vs = [0];
    for (let j = 1; j < n; j++) { v += Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]); vs.push(v); }
    const circ = Math.max(1, Math.round(2 * Math.PI * Math.max(...prof.map((q) => q[0])) * (o.uvs ?? this.uvScale)));
    const arc = o.arc ?? 1;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, a = t * Math.PI * 2 * arc + (o.start ?? 0), cx = Math.cos(a), sx = Math.sin(a);
      for (let j = 0; j < n; j++) {
        const p = prof[Math.min(j + 1, n - 1)], q = prof[Math.max(j - 1, 0)];
        const dr = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dr, dy) || 1;
        const nr = dy / l, ny = -dr / l;
        this.vert(g, [x + cx * prof[j][0], y + prof[j][1], z + sx * prof[j][0]], [cx * nr, ny, sx * nr], [t * circ, vs[j] * (o.uvs ?? this.uvScale)]);
      }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < n - 1; j++) {
      const a = base + i * n + j, b = a + 1, c = a + n, d = c + 1;
      g.idx.push(a, b, c, c, b, d);
    }
    return this;
  }
  sphere(mat, x, y, z, r, seg = 12, sy = 1) {
    const prof = [];
    const rings = Math.max(4, seg >> 1);
    for (let j = 0; j <= rings; j++) { const a = -Math.PI / 2 + j / rings * Math.PI; prof.push([Math.max(1e-4, Math.cos(a) * r), Math.sin(a) * r * sy]); }
    return this.lathe(mat, x, y, z, prof, seg);
  }
  /** dome: half sphere, sitting at y */
  dome(mat, x, y, z, r, h = r, seg = 16, rings = 8) {
    const prof = [];
    for (let j = 0; j <= rings; j++) { const a = j / rings * Math.PI / 2; prof.push([Math.max(1e-4, Math.cos(a) * r), Math.sin(a) * h]); }
    return this.lathe(mat, x, y, z, prof, seg);
  }
  /** pyramid or truncated pyramid */
  pyramid(mat, x, y, z, w, d, h, topW = 0, topD = 0) {
    const a = [x - w / 2, y, z + d / 2], b = [x + w / 2, y, z + d / 2], c = [x + w / 2, y, z - d / 2], e = [x - w / 2, y, z - d / 2];
    const p = [x - topW / 2, y + h, z + topD / 2], q = [x + topW / 2, y + h, z + topD / 2], r = [x + topW / 2, y + h, z - topD / 2], s = [x - topW / 2, y + h, z - topD / 2];
    this.quad(mat, a, b, q, p); this.quad(mat, b, c, r, q); this.quad(mat, c, e, s, r); this.quad(mat, e, a, p, s);
    if (topW > 0) this.quad(mat, p, q, r, s);
    return this;
  }
  /** gable roof running along z. overhang adds eaves. */
  gable(mat, wallMat, x, y, z, w, d, h, over = .4) {
    const a = w / 2 + over, f = d / 2 + over;
    const L = [x - a, y, z - f], R = [x + a, y, z - f], L2 = [x - a, y, z + f], R2 = [x + a, y, z + f], T = [x, y + h, z - f], T2 = [x, y + h, z + f];
    this.quad(mat, L2, L, T, T2, { uv: [[0, 0], [d * this.uvScale, 0], [d * this.uvScale, h * this.uvScale * 1.3], [0, h * this.uvScale * 1.3]] });
    this.quad(mat, R, R2, T2, T, { uv: [[0, 0], [d * this.uvScale, 0], [d * this.uvScale, h * this.uvScale * 1.3], [0, h * this.uvScale * 1.3]] });
    const p = w / 2, E = [x - p, y, z + d / 2], G = [x + p, y, z + d / 2], H = [x, y + h * (p / a), z + d / 2];
    const E2 = [x + p, y, z - d / 2], G2 = [x - p, y, z - d / 2], H2 = [x, y + h * (p / a), z - d / 2];
    this.tri(wallMat, E, G, H); this.tri(wallMat, E2, G2, H2);
    return this;
  }
  /** tube along points [{p:[x,y,z], r}] with parallel transported frames */
  tube(mat, pts, seg = 7, o = {}) {
    const g = this.group(mat), base = g.pos.length / 3;
    let up = [0.13, 1, 0.21];
    let v = 0;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(i - 1, 0)].p, b = pts[Math.min(i + 1, n - 1)].p;
      const t = V.norm(V.sub(b, a));
      const s = V.norm(V.cross(t, up)); up = V.norm(V.cross(s, t));
      if (i > 0) v += V.len(V.sub(pts[i].p, pts[i - 1].p));
      const col = pts[i].c || this.color;
      for (let k = 0; k <= seg; k++) {
        const ang = k / seg * Math.PI * 2, cx = Math.cos(ang), sx = Math.sin(ang);
        const nr = V.add(V.mul(s, cx), V.mul(up, sx));
        this.vert(g, V.add(pts[i].p, V.mul(nr, pts[i].r * (o.flat ? (k % 2 ? 1 : .94) : 1))), nr, [k / seg * Math.max(1, Math.round(pts[0].r * 6.28 * this.uvScale)), v * this.uvScale], col);
      }
    }
    const w = seg + 1;
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) {
      const a = base + i * w + k, b = a + 1, c = a + w, d = c + 1;
      g.idx.push(a, c, b, c, d, b);
    }
    return this;
  }
  /** rough rock: displaced icosphere, faceted */
  rock(mat, x, y, z, r, noiseFn, sq = .8, detail = 2) {
    const { v: verts, f: faces } = ico(detail);
    const d = (p) => {
      const k = 1 + noiseFn(p[0] * 1.7 + x, p[1] * 1.7 + y, p[2] * 1.7 + z) * .55;
      return [x + p[0] * r * k, y + p[1] * r * k * sq, z + p[2] * r * k];
    };
    const g = this.group(mat), m = this;
    const pv = verts.map(d), nv = verts.map(() => [0, 0, 0]);
    for (const [a, b, c] of faces) { const n = V.cross(V.sub(pv[b], pv[a]), V.sub(pv[c], pv[a])); for (const q of [a, b, c]) nv[q] = V.add(nv[q], n); }
    for (const [a, b, c] of faces) {
      const nf = V.norm(V.cross(V.sub(pv[b], pv[a]), V.sub(pv[c], pv[a])));
      const uvf = (p) => (Math.abs(nf[1]) > .6 ? [p[0] * this.uvScale, p[2] * this.uvScale] : Math.abs(nf[0]) > .6 ? [p[2] * this.uvScale, p[1] * this.uvScale] : [p[0] * this.uvScale, p[1] * this.uvScale]);
      const blend = (i) => V.norm(V.add(V.mul(V.norm(nv[i]), .6), V.mul(nf, .4)));
      const i0 = m.vert(g, pv[a], blend(a), uvf(pv[a])), i1 = m.vert(g, pv[b], blend(b), uvf(pv[b])), i2 = m.vert(g, pv[c], blend(c), uvf(pv[c]));
      g.idx.push(i0, i1, i2);
    }
    return this;
  }
  count() { let t = 0; for (const g of this.groups.values()) t += g.idx.length / 3; return t; }
}

function planarUV(pts, n, s) {
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  const f = ay >= ax && ay >= az ? (p) => [p[0] * s, p[2] * s] : ax >= az ? (p) => [p[2] * s, p[1] * s] : (p) => [p[0] * s, p[1] * s];
  return pts.map(f);
}

function ico(detail) {
  const t = (1 + Math.sqrt(5)) / 2;
  let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V.norm);
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let d = 0; d < detail; d++) {
    const cache = new Map(), nf = [];
    const mid = (a, b) => {
      const k = a < b ? a * 100000 + b : b * 100000 + a;
      if (!cache.has(k)) { v.push(V.norm(V.lerp(v[a], v[b], .5))); cache.set(k, v.length - 1); }
      return cache.get(k);
    };
    for (const [a, b, c] of f) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); nf.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
    f = nf;
  }
  return { v, f };
}

// -------- GLB writer --------
/**
 * entries: [{ name, mesh: Mesh, translation? }] plus optional skin = { joints:[{name,parent,t}], inverseBind... }, animations
 */
export function writeGLB(file, entries, extra = {}) {
  const bins = [];
  let off = 0;
  const views = [], accessors = [];
  const add = (buf, target) => {
    const pad = (4 - (buf.length % 4)) % 4;
    const view = { buffer: 0, byteOffset: off, byteLength: buf.length };
    if (target) view.target = target;
    views.push(view);
    bins.push(buf); off += buf.length;
    if (pad) { bins.push(Buffer.alloc(pad)); off += pad; }
    return views.length - 1;
  };
  const accessor = (arr, type, comp, minmax, target) => {
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type];
    const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    const a = { bufferView: add(buf, target), componentType: comp, count: arr.length / n, type };
    if (minmax) {
      const min = new Array(n).fill(Infinity), max = new Array(n).fill(-Infinity);
      for (let i = 0; i < arr.length; i++) { const c = i % n; if (arr[i] < min[c]) min[c] = arr[i]; if (arr[i] > max[c]) max[c] = arr[i]; }
      a.min = min; a.max = max;
    }
    accessors.push(a);
    return accessors.length - 1;
  };
  const matNames = [];
  const matIndex = (n) => { let i = matNames.indexOf(n); if (i < 0) { matNames.push(n); i = matNames.length - 1; } return i; };
  const meshes = [], nodes = [], sceneNodes = [];
  for (const e of entries) {
    const prims = [];
    for (const [mat, g] of e.mesh.groups) {
      if (!g.idx.length) continue;
      const attrs = {
        POSITION: accessor(new Float32Array(g.pos), 'VEC3', 5126, true, 34962),
        NORMAL: accessor(new Float32Array(g.nor), 'VEC3', 5126, false, 34962),
        TEXCOORD_0: accessor(new Float32Array(g.uv), 'VEC2', 5126, false, 34962),
        COLOR_0: accessor(new Float32Array(g.col), 'VEC4', 5126, false, 34962),
      };
      if (g.uv2) attrs.TEXCOORD_1 = accessor(new Float32Array(g.uv2), 'VEC2', 5126, false, 34962);
      if (g.joints) {
        attrs.JOINTS_0 = accessor(new Uint16Array(g.joints), 'VEC4', 5123, false, 34962);
        attrs.WEIGHTS_0 = accessor(new Float32Array(g.weights), 'VEC4', 5126, false, 34962);
      }
      prims.push({ attributes: attrs, indices: accessor(new Uint32Array(g.idx), 'SCALAR', 5125, false, 34963), material: matIndex(mat) });
    }
    if (!prims.length) continue;
    meshes.push({ name: e.name, primitives: prims });
    const node = { name: e.name, mesh: meshes.length - 1 };
    if (e.translation) node.translation = e.translation;
    nodes.push(node); sceneNodes.push(nodes.length - 1);
  }
  const gltf = {
    asset: { version: '2.0', generator: 'astral-ages-meshkit' },
    scene: 0, scenes: [{ nodes: sceneNodes }], nodes, meshes,
    materials: matNames.map((name) => ({ name, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: .9 } })),
  };
  if (extra.build) extra.build({ gltf, nodes, sceneNodes, accessor, meshes });
  gltf.bufferViews = views; gltf.accessors = accessors; gltf.buffers = [{ byteLength: off }];
  let json = Buffer.from(JSON.stringify(gltf));
  const jp = (4 - (json.length % 4)) % 4;
  json = Buffer.concat([json, Buffer.alloc(jp, 0x20)]);
  const bin = Buffer.concat(bins);
  const hdr = Buffer.alloc(12); hdr.writeUInt32LE(0x46546c67, 0); hdr.writeUInt32LE(2, 4); hdr.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(file, Buffer.concat([hdr, jh, json, bh, bin]));
}
