// SDF sculpting: primitives are splatted into a voxel field with smooth unions, meshed with surface
// nets and skinned automatically to the bones each primitive names.
import { Mesh, V, writeGLB } from './meshkit.mjs';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;

export class Sculpt {
  constructor(bones, voxel = .02) { this.bones = bones; this.prims = []; this.subs = []; this.voxel = voxel; this.blend = .03; }
  /** rounded cone from a to b. mat = {c:[r,g,b], m:metal, r:rough, p:pattern} */
  cap(bone, a, b, r0, r1, mat, o = {}) { this.prims.push({ t: 'cap', bone, a, b, r0, r1, mat, ...o }); return this; }
  sph(bone, c, r, mat, o = {}) { this.prims.push({ t: 'ell', bone, c, rad: [r, r, r], mat, ...o }); return this; }
  ell(bone, c, rad, mat, o = {}) { this.prims.push({ t: 'ell', bone, c, rad, mat, ...o }); return this; }
  box(bone, c, half, mat, o = {}) { this.prims.push({ t: 'box', bone, c, half, round: o.round ?? .01, mat, ...o }); return this; }
  ring(bone, c, R, r, mat, o = {}) { this.prims.push({ t: 'ring', bone, c, R, r, mat, ...o }); return this; }
  /** carve */
  sub(p) { this.subs.push(p); return this; }
  subSph(c, r, smooth = .01) { return this.sub({ t: 'ell', c, rad: [r, r, r], smooth }); }
  subCap(a, b, r0, r1 = r0, smooth = .01) { return this.sub({ t: 'cap', a, b, r0, r1, smooth }); }
  subBox(c, half, smooth = .005) { return this.sub({ t: 'box', c, half, round: .002, smooth }); }

  static dist(p, x, y, z) {
    switch (p.t) {
      case 'cap': {
        const ax = p.a[0], ay = p.a[1], az = p.a[2], bx = p.b[0] - ax, by = p.b[1] - ay, bz = p.b[2] - az;
        const px = x - ax, py = y - ay, pz = z - az, l2 = bx * bx + by * by + bz * bz || 1e-9;
        const h = clamp((px * bx + py * by + pz * bz) / l2, 0, 1);
        return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - mix(p.r0, p.r1, h);
      }
      case 'ell': {
        const k0 = Math.hypot((x - p.c[0]) / p.rad[0], (y - p.c[1]) / p.rad[1], (z - p.c[2]) / p.rad[2]);
        const k1 = Math.hypot((x - p.c[0]) / (p.rad[0] * p.rad[0]), (y - p.c[1]) / (p.rad[1] * p.rad[1]), (z - p.c[2]) / (p.rad[2] * p.rad[2]));
        return k1 < 1e-9 ? -Math.min(...p.rad) : k0 * (k0 - 1) / k1;
      }
      case 'box': {
        const qx = Math.abs(x - p.c[0]) - p.half[0] + p.round, qy = Math.abs(y - p.c[1]) - p.half[1] + p.round, qz = Math.abs(z - p.c[2]) - p.half[2] + p.round;
        return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - p.round;
      }
      case 'ring': {
        // ring around the Y axis unless axis specified
        const dx = x - p.c[0], dy = y - p.c[1], dz = z - p.c[2];
        if (p.axis === 'z') return Math.hypot(Math.hypot(dx, dy) - p.R, dz) - p.r;
        if (p.axis === 'x') return Math.hypot(Math.hypot(dy, dz) - p.R, dx) - p.r;
        return Math.hypot(Math.hypot(dx, dz) - p.R, dy) - p.r;
      }
    }
    return 1e9;
  }
  static bounds(p) {
    if (p.t === 'cap') {
      const r = Math.max(p.r0, p.r1);
      return [Math.min(p.a[0], p.b[0]) - r, Math.min(p.a[1], p.b[1]) - r, Math.min(p.a[2], p.b[2]) - r, Math.max(p.a[0], p.b[0]) + r, Math.max(p.a[1], p.b[1]) + r, Math.max(p.a[2], p.b[2]) + r];
    }
    if (p.t === 'ell') return [p.c[0] - p.rad[0], p.c[1] - p.rad[1], p.c[2] - p.rad[2], p.c[0] + p.rad[0], p.c[1] + p.rad[1], p.c[2] + p.rad[2]];
    if (p.t === 'box') return [p.c[0] - p.half[0], p.c[1] - p.half[1], p.c[2] - p.half[2], p.c[0] + p.half[0], p.c[1] + p.half[1], p.c[2] + p.half[2]];
    const R = p.R + p.r;
    return [p.c[0] - R, p.c[1] - R, p.c[2] - R, p.c[0] + R, p.c[1] + R, p.c[2] + R];
  }

  build(name = 'body') {
    const h = this.voxel, pad = 4 * h;
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const p of this.prims) { const b = Sculpt.bounds(p); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], b[i]); hi[i] = Math.max(hi[i], b[i + 3]); } }
    lo = lo.map((v) => v - pad); hi = hi.map((v) => v + pad);
    const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
    const F = new Float32Array(nx * ny * nz).fill(1), ID = new Int16Array(nx * ny * nz).fill(-1);
    const at = (i, j, k) => k * nx * ny + j * nx + i;
    const toG = (v, a) => (v - lo[a]) / h;
    const margin = this.blend * 2 + 2 * h;
    this.prims.forEach((p, pid) => {
      const b = Sculpt.bounds(p), k = p.blend ?? this.blend;
      const i0 = Math.max(0, Math.floor(toG(b[0] - margin, 0))), i1 = Math.min(nx - 1, Math.ceil(toG(b[3] + margin, 0)));
      const j0 = Math.max(0, Math.floor(toG(b[1] - margin, 1))), j1 = Math.min(ny - 1, Math.ceil(toG(b[4] + margin, 1)));
      const k0 = Math.max(0, Math.floor(toG(b[2] - margin, 2))), k1 = Math.min(nz - 1, Math.ceil(toG(b[5] + margin, 2)));
      for (let w = k0; w <= k1; w++) for (let v = j0; v <= j1; v++) for (let u = i0; u <= i1; u++) {
        const x = lo[0] + u * h, y = lo[1] + v * h, z = lo[2] + w * h, c = at(u, v, w);
        let d = Sculpt.dist(p, x, y, z);
        if (p.disp) d += p.disp(x, y, z);
        const o = F[c];
        if (d < o) ID[c] = pid;
        const q = k > 0 ? clamp(.5 + .5 * (o - d) / k, 0, 1) : (d < o ? 1 : 0);
        F[c] = mix(o, d, q) - k * q * (1 - q);
      }
    });
    for (const s of this.subs) {
      const b = Sculpt.bounds(s), k = s.smooth ?? .01, m = k + 2 * h;
      const i0 = Math.max(0, Math.floor(toG(b[0] - m, 0))), i1 = Math.min(nx - 1, Math.ceil(toG(b[3] + m, 0)));
      const j0 = Math.max(0, Math.floor(toG(b[1] - m, 1))), j1 = Math.min(ny - 1, Math.ceil(toG(b[4] + m, 1)));
      const k0 = Math.max(0, Math.floor(toG(b[2] - m, 2))), k1 = Math.min(nz - 1, Math.ceil(toG(b[5] + m, 2)));
      for (let w = k0; w <= k1; w++) for (let v = j0; v <= j1; v++) for (let u = i0; u <= i1; u++) {
        const x = lo[0] + u * h, y = lo[1] + v * h, z = lo[2] + w * h, c = at(u, v, w);
        const d = -Sculpt.dist(s, x, y, z), o = F[c];
        const q = clamp(.5 - .5 * (o - d) / k, 0, 1);
        F[c] = mix(d, o, q) * 1 + k * q * (1 - q) * 0 + (d > o ? 0 : 0);
        F[c] = Math.max(o, d) + (k * q * (1 - q));
      }
    }
    // surface nets
    const vid = new Int32Array(nx * ny * nz).fill(-1);
    const pos = [], nor = [], col = [], uv = [], ids = [];
    const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
    const edges = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    for (let w = 0; w < nz - 1; w++) for (let v = 0; v < ny - 1; v++) for (let u = 0; u < nx - 1; u++) {
      const vals = corner.map(([a, b, c]) => F[at(u + a, v + b, w + c)]);
      let mask = 0; for (let i = 0; i < 8; i++) if (vals[i] < 0) mask |= 1 << i;
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b] of edges) {
        if ((vals[a] < 0) === (vals[b] < 0)) continue;
        const t = vals[a] / (vals[a] - vals[b]), A = corner[a], B = corner[b];
        sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; n++;
      }
      sx /= n; sy /= n; sz /= n;
      vid[at(u, v, w)] = pos.length / 3;
      const px = lo[0] + (u + sx) * h, py = lo[1] + (v + sy) * h, pz = lo[2] + (w + sz) * h;
      pos.push(px, py, pz);
      const g = (a, b, c) => F[at(clamp(a, 0, nx - 1), clamp(b, 0, ny - 1), clamp(c, 0, nz - 1))];
      const gx = g(u + 1, v, w) + g(u + 1, v + 1, w) + g(u + 1, v, w + 1) + g(u + 1, v + 1, w + 1) - g(u, v, w) - g(u, v + 1, w) - g(u, v, w + 1) - g(u, v + 1, w + 1);
      const gy = g(u, v + 1, w) + g(u + 1, v + 1, w) + g(u, v + 1, w + 1) + g(u + 1, v + 1, w + 1) - g(u, v, w) - g(u + 1, v, w) - g(u, v, w + 1) - g(u + 1, v, w + 1);
      const gz = g(u, v, w + 1) + g(u + 1, v, w + 1) + g(u, v + 1, w + 1) + g(u + 1, v + 1, w + 1) - g(u, v, w) - g(u + 1, v, w) - g(u, v + 1, w) - g(u + 1, v + 1, w);
      const nn = V.norm([gx, gy, gz]);
      nor.push(nn[0], nn[1], nn[2]);
      // the primitive nearest this vertex paints it
      let best = -1, bd = 1e9;
      for (let c = 0; c < 8; c++) { const i2 = ID[at(u + corner[c][0], v + corner[c][1], w + corner[c][2])]; if (i2 >= 0) { const d = Math.abs(Sculpt.dist(this.prims[i2], px, py, pz)); if (d < bd) { bd = d; best = i2; } } }
      if (best < 0) best = 0;
      const mt = this.prims[best].mat;
      col.push(mt.c[0], mt.c[1], mt.c[2], mt.m ?? 0);
      uv.push(mt.r ?? .6, (mt.p ?? 0) / 16);
      ids.push(best);
    }
    const idx = [];
    for (let w = 1; w < nz - 1; w++) for (let v = 1; v < ny - 1; v++) for (let u = 1; u < nx - 1; u++) {
      const f0 = F[at(u, v, w)] < 0;
      if (f0 !== (F[at(u + 1, v, w)] < 0)) quad(vid[at(u, v - 1, w - 1)], vid[at(u, v, w - 1)], vid[at(u, v, w)], vid[at(u, v - 1, w)], f0);
      if (f0 !== (F[at(u, v + 1, w)] < 0)) quad(vid[at(u - 1, v, w - 1)], vid[at(u - 1, v, w)], vid[at(u, v, w)], vid[at(u, v, w - 1)], f0);
      if (f0 !== (F[at(u, v, w + 1)] < 0)) quad(vid[at(u - 1, v - 1, w)], vid[at(u, v - 1, w)], vid[at(u, v, w)], vid[at(u - 1, v, w)], f0);
    }
    function quad(a, b, c, d, flip) {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (flip) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
    }
    // skin weights: each bone's closest primitive decides its influence
    const nb = this.bones.length, byBone = new Map();
    this.prims.forEach((p, i) => { const b = this.boneIndex(p.bone); if (!byBone.has(b)) byBone.set(b, []); byBone.get(b).push(i); });
    const nv = pos.length / 3, joints = new Uint16Array(nv * 4), weights = new Float32Array(nv * 4);
    for (let i = 0; i < nv; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], p = this.prims[ids[i]];
      if (p.rigid) { joints[i * 4] = this.boneIndex(p.bone); weights[i * 4] = 1; continue; }
      const cand = [];
      for (const [b, list] of byBone) {
        let d = 1e9;
        for (const q of list) { if (this.prims[q].rigid) continue; const e = Sculpt.dist(this.prims[q], x, y, z); if (e < d) d = e; }
        if (d < 1e8) cand.push([Math.max(d, 0) + .012, b]);
      }
      cand.sort((a, b) => a[0] - b[0]);
      const top = cand.slice(0, 4);
      if (!top.length) { joints[i * 4] = this.boneIndex(p.bone); weights[i * 4] = 1; continue; }
      let sum = 0;
      for (const c of top) { c[2] = Math.pow(c[0], -3.2); sum += c[2]; }
      top.forEach((c, j) => { joints[i * 4 + j] = c[1]; weights[i * 4 + j] = c[2] / sum; });
    }
    const uv2 = [];
    for (let i = 0; i < nv; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      if (Math.abs(x) > .26 && y > 1.2) uv2.push(Math.atan2(y - 1.45, z) * .1 + .5, x);
      else uv2.push(Math.atan2(x, z + .001) * .24, y);
    }
    const m = new Mesh(name);
    const g = m.group('character');
    g.pos = pos; g.nor = nor; g.col = col; g.uv = uv; g.idx = idx; g.uv2 = uv2;
    g.joints = joints; g.weights = weights;
    return m;
  }
  boneIndex(n) { const i = this.bones.findIndex((b) => b.name === n); if (i < 0) throw new Error('no bone ' + n); return i; }
}

/** write a skinned model: bones = [{name, parent, pos(world rest)}] */
export function writeSkinned(file, mesh, bones) {
  const entries = [{ name: 'body', mesh }];
  writeGLB(file, entries, {
    build({ gltf, nodes, sceneNodes, accessor }) {
      const start = nodes.length;
      const list = bones.map((b, i) => {
        const parent = b.parent ? bones.find((q) => q.name === b.parent) : null;
        const t = parent ? V.sub(b.pos, parent.pos) : b.pos;
        return { name: b.name, translation: t, children: [] };
      });
      bones.forEach((b, i) => { if (b.parent) list[bones.findIndex((q) => q.name === b.parent)].children.push(start + i); });
      for (const n of list) { if (!n.children.length) delete n.children; nodes.push(n); }
      bones.forEach((b, i) => { if (!b.parent) sceneNodes.push(start + i); });
      const ibm = new Float32Array(bones.length * 16);
      bones.forEach((b, i) => { ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.pos[0], -b.pos[1], -b.pos[2], 1], i * 16); });
      gltf.skins = [{ joints: bones.map((_, i) => start + i), inverseBindMatrices: accessor(ibm, 'MAT4', 5126), skeleton: start }];
      nodes[0].skin = 0;
    },
  });
}
