// Dark fantasy landmarks. Comment above each kit names the screenshot it recreates.
import { TAU, N, n3, rnd, pick, light, fire, smoke, wall, winPlate, tower, flag, banner, column, stairs, archway, house, castle, waterfall, barrel, crate, lamp, table, bench, statue, rockPile } from './kit_base.mjs';

function spikes(m, cx, y, cz, r, n, h, mat) {
  for (let i = 0; i < n; i++) { const a = i / n * TAU; m.cyl(mat, cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, .28, 0, h * rnd(.6, 1.1), 5, { top: false }); }
}
function gnarledTrunk(m, mat, x, z, r, h, o = {}) {
  const pts = []; let px = x, pz = z;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    px += N.n2(t * 3, x) * r * .5; pz += N.n2(t * 3 + 4, z) * r * .5;
    pts.push({ p: [px, t * h - 1, pz], r: r * (1 - t * .55 + .3 * Math.pow(1 - t, 6)) });
  }
  m.tube(mat, pts, 12);
  for (let i = 0; i < (o.roots ?? 8); i++) {
    const a = i / (o.roots ?? 8) * TAU + rnd(.4), L = r * rnd(2, 3.6);
    m.tube(mat, [{ p: [x + Math.cos(a) * r * .5, h * .12, z + Math.sin(a) * r * .5], r: r * .35 }, { p: [x + Math.cos(a) * r * 1.2, h * .04, z + Math.sin(a) * r * 1.2], r: r * .28 }, { p: [x + Math.cos(a) * L, -.3, z + Math.sin(a) * L], r: r * .07 }], 6);
  }
  return pts[10].p;
}
function bough(m, mat, from, dir, len, r, depth = 2) {
  const pts = [{ p: from, r }]; let p = from, d = dir;
  for (let i = 1; i <= 4; i++) {
    d = [d[0] + rnd(-.25, .25), d[1] + rnd(-.12, .2), d[2] + rnd(-.25, .25)];
    p = [p[0] + d[0] * len / 4, p[1] + d[1] * len / 4, p[2] + d[2] * len / 4];
    pts.push({ p, r: r * (1 - i * .19) });
  }
  m.tube(mat, pts, 6);
  if (depth > 0) for (let k = 0; k < 3; k++) bough(m, mat, pts[2 + k % 3].p, [d[0] + rnd(-.8, .8), d[1] + rnd(0, .6), d[2] + rnd(-.8, .8)], len * .6, pts[2 + k % 3].r * .62, depth - 1);
}
function leafMass(d, x, y, z, r, n = 26, mat = 'leaf_oak') {
  for (let i = 0; i < n; i++) {
    const a = rnd(TAU), rr = Math.sqrt(rnd(1)) * r, cx = x + Math.cos(a) * rr, cz = z + Math.sin(a) * rr, cy = y + rnd(-r * .35, r * .4), s = rnd(1.6, 3), ang = rnd(TAU);
    const ax = [Math.cos(ang) * s, 0, Math.sin(ang) * s];
    const k = [1, 1, 1, 1], u = [0, 1, 0];
    d.quad(mat, [cx - ax[0], cy - s * .7, cz - ax[2]], [cx + ax[0], cy - s * .7, cz + ax[2]], [cx + ax[0], cy + s * .7, cz + ax[2]], [cx - ax[0], cy + s * .7, cz - ax[2]], { uv: [[0, 1], [1, 1], [1, 0], [0, 0]], ns: [u, u, u, u], cols: [k, k, k, k] });
  }
}
function tombstone(m, x, z, s, rot) {
  m.push().translate(x, 0, z).rotY(rot).rotZ(rnd(-6, 6));
  m.box('b_oldstone', 0, -.2, 0, .9 * s, 1.5 * s, .24 * s);
  m.cyl('b_oldstone', 0, 1.3 * s, 0, .45 * s, .45 * s, .24 * s, 10, {});
  m.pop();
}
function skull(m, x, y, z, s = 1, mat = 'bone') {
  m.sphere(mat, x, y + .2 * s, z, .2 * s, 8); m.box(mat, x, y, z + .03 * s, .18 * s, .12 * s, .2 * s);
}
function halfTimber(m, d, x, z, w, dp, h, o = {}) {
  house(m, d, x, 0, z, w, dp, h, { mat: 'b_plaster', roof: 'r_slate', timber: 'w_dark', chimney: true, win: 'window_teal', roofH: w * .75, ...o });
}
function crookedHouse(m, d, fx, x, z, s, rot, roofM = 'r_slate') {
  m.push().translate(x, 0, z).rotY(rot);
  d.push().translate(x, 0, z).rotY(rot);
  m.box('b_oldstone', 0, 0, 0, 7 * s, 5 * s, 6 * s);
  m.box('b_plaster', .2 * s, 5 * s, 0, 7.4 * s, 3 * s, 6.3 * s);
  // tall bent witch roof
  const prof = []; const H = 12 * s;
  for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push([(1 - Math.pow(t, .7)) * 5.2 * s + .05, t * H]); }
  m.push().translate(.2 * s, 8 * s, 0);
  for (let i = 0; i < 8; i++) { m.push().rotZ(i * 1.8 * s).translate(0, i * H / 8, 0); m.lathe(roofM, 0, 0, 0, [[prof[i][0], 0], [prof[i + 1][0], H / 8 + .1]], 10); m.pop(); }
  m.pop();
  // crooked chimney with curl (IMG_9470)
  const cx = 2.6 * s, cz = -1.6 * s;
  m.tube('b_castlebrick', [{ p: [cx, 7 * s, cz], r: .7 * s }, { p: [cx + .4 * s, 12 * s, cz], r: .6 * s }, { p: [cx - .4 * s, 16 * s, cz + .4 * s], r: .55 * s }, { p: [cx + .3 * s, 19 * s, cz], r: .5 * s }], 8);
  const c = [cx + .3 * s, 19 * s, cz];
  for (let k = 0; k < 2; k++) winPlate(d, d, -1.8 * s + k * 3.6 * s, 1.4, 3.02 * s, .9, 1.5, 'window_warm', { sill: 'b_oldstone' });
  winPlate(d, d, 0, 5.8 * s, 3.17 * s, 1, 1.5, 'window_warm', { sill: 'b_oldstone' });
  d.box('w_dark', 0, 0, 3.02 * s, 1.2, 2.2, .1);
  m.pop(); d.pop();
  const a = rot * Math.PI / 180;
  smoke(fx, x + (Math.cos(a) * cx + Math.sin(a) * cz), 19 * s + .6, z + (-Math.sin(a) * cx + Math.cos(a) * cz), 1.1);
  return c;
}

export const DARK = {
  // IMG_9449: the warm bed by the tall window with a far castle
  sleeper_keep(m, d, fx) {
    const mat = 'b_castle', w = 12, dp = 13, H = 7;
    m.tint(.72, .72, .9);
    m.box(mat, 0, -1, 0, 19, 1, 19);                    // plinth
    tower(m, d, -9, 0, -9, 4, 20, { mat, win: 'window_warm', roofH: 13, flag: 'banner_blue' });
    tower(m, d, 9, 0, -9, 3.4, 16, { mat, win: 'window_warm', roofH: 11 });
    // chamber: walls with an open arched window to the south (+z) and door on +x
    m.box('w_floor', 0, .02, 0, w, .1, dp);
    m.box(mat, -w / 2, 0, 0, .7, H, dp);
    m.box(mat, 0, 0, -dp / 2, w, H, .7);
    m.box(mat, w / 2, 0, -3.3, .7, H, 6.4);
    m.box(mat, w / 2, 3.1, 3.4, .7, H - 3.1, 6.2);
    m.box(mat, w / 2, 0, 5.2, .7, 3.1, 2.6);
    m.box(mat, -3.8, 0, dp / 2, 4.4, H, .7);
    m.box(mat, 3.8, 0, dp / 2, 4.4, H, .7);
    m.box(mat, 0, 5.4, dp / 2, 3.2, 1.6, .7);
    m.box(mat, 0, 0, dp / 2, 3.2, .9, .7);
    archway(m, 0, .9, dp / 2 - .1, 3, 3, .9, 'b_marble', { t: .2 });
    m.resetTint();
    m.box('w_dark', 0, H, 0, w + 1.4, .5, dp + 1.4);
    m.gable('r_slate', mat, 0, H + .5, 0, w + 1.4, dp + 1.4, 5.5, .6);
    // four poster bed with velvet and pillows (IMG_9449)
    m.box('w_dark', -2.6, .1, -3.4, 4.6, .55, 6);
    m.tint(.05, .08, .4).box('c_velvet', -2.6, .65, -3.4, 4.5, .35, 5.9).resetTint();
    m.tint(.75, .6, .22).box('c_velvet', -2.6, 1, -6, 4.2, .4, 1).box('c_velvet', -3.8, 1, -5.1, 1.3, .3, .9).resetTint();
    for (const x of [-4.8, -.4]) for (const z of [-6.3, -.5]) m.cyl('w_dark', x, .1, z, .09, .09, 4.6, 8);
    m.tint(.03, .05, .3);
    d.box('c_velvet', -2.6, 4.7, -3.4, 4.8, .22, 6.2);
    m.resetTint();
    table(m, 1.8, .1, -4.6, 1.1, 1.1, .8);
    d.box('window_warm', 1.8, .92, -4.6, .12, .3, .12);
    light(fx, 1.8, 1.5, -4.6, '#ffb060', 12, 2.6);
    light(fx, 0, 3.5, 1, '#8098ff', 14, 2);
    fx.push({ t: 'probe', x: 0, y: 4, z: 0, w: 12, h: 9, d: 13, c: '#40486c', e: 1.0 });
    // reading rug
    m.tint(.55, .08, .12).box('c_velvet', 1.6, .06, 1.6, 4, .04, 5).resetTint();
  },
  // File_036: a throne on a flagstone yard, ruined castle behind
  reader_ruin(m, d, fx) {
    // File_036: a dark throne on a court of big lavender flagstones, a ruin on the rise behind
    m.tint(.16, .15, .3).box('b_floor', 0, -.25, 2, 23, .4, 27).resetTint();   // bedding under the slabs
    for (let j = 0; j < 13; j++) for (let i = 0; i < 11; i++) {
      if (rnd(1) < .05) continue;                 // a few slabs are missing
      const w = rnd(1.6, 2.3), dp = rnd(1.5, 2.2), x = -10 + i * 2 + rnd(-.15, .15), z = -10 + j * 2 + rnd(-.15, .15);
      const shade = rnd(.8, 1.05);
      m.tint(.52 * shade, .48 * shade, .92 * shade);
      m.push().translate(x, rnd(-.04, .06), z).rotY(rnd(-4, 4));
      m.box('b_floor', 0, 0, 0, w - .08, .3, dp - .08, { uvs: .5 });
      m.pop();
    }
    m.resetTint();
    // the ruin: jagged walls and broken towers on a rocky rise
    m.tint(.42, .4, .62);
    for (let i = 0; i < 9; i++) m.rock('rock_dark', -22 + i * 5.5, -1, -40 + rnd(-3, 3), rnd(5, 8), n3, .55, 2);
    const ruinWall = (x0, z0, x1, z1, h) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2.4);
      for (let k = 0; k < n; k++) {
        const t = (k + .5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, hh = h * rnd(.45, 1.05);
        m.push().translate(x, 2.5, z).rotY(Math.atan2(x1 - x0, z1 - z0) * 180 / Math.PI);
        m.box('b_castlebrick', 0, 0, 0, 1.8, hh, L / n + .02);
        if (k % 3 === 1) d.box('window_blue', .92, hh * .55, 0, .04, 1.4, .35);
        m.pop();
      }
    };
    ruinWall(-24, -38, -6, -44, 13);
    ruinWall(-6, -44, 12, -41, 10);
    ruinWall(12, -41, 24, -34, 8);
    tower(m, d, -14, 2.5, -42, 4, 26, { roof: 'broken', mat: 'b_castlebrick', win: 'window_blue', windows: 3 });
    tower(m, d, 0, 2.5, -45, 5, 34, { roof: 'broken', mat: 'b_castlebrick', win: 'window_blue', windows: 4 });
    tower(m, d, 14, 2.5, -41, 3.4, 20, { roof: 'broken', mat: 'b_castlebrick', win: null });
    tower(m, d, 22, 2.5, -35, 2.4, 14, { roof: 'broken', mat: 'b_castlebrick', win: null });
    // broken arches standing alone in the court
    archway(m, -9, 0, -6, 3, 4, 1.2, 'b_castlebrick', { t: .9 });
    m.box('b_castlebrick', 7, 0, -7, 1.4, 5.5, 1.4);
    m.box('b_castlebrick', 7, 5.5, -7, 1.4, 1.2, .7);
    m.resetTint();
    // the throne: near black wood, a tall pointed back, finials and a violet cushion
    m.push().translate(0, .3, 8);
    m.tint(.16, .13, .16);
    m.box('w_dark', 0, 0, -.25, 1.6, .5, 1.3);
    m.box('w_dark', 0, .5, -.85, 1.6, 2.2, .2);
    m.tri('w_dark', [-.8, 2.7, -.75], [.8, 2.7, -.75], [0, 3.6, -.75]);
    m.tri('w_dark', [.8, 2.7, -.95], [-.8, 2.7, -.95], [0, 3.6, -.95]);
    m.quad('w_dark', [-.8, 2.7, -.95], [-.8, 2.7, -.75], [0, 3.6, -.75], [0, 3.6, -.95]);
    m.quad('w_dark', [.8, 2.7, -.75], [.8, 2.7, -.95], [0, 3.6, -.95], [0, 3.6, -.75]);
    for (const x of [-.86, .86]) {
      m.box('w_dark', x, 0, -.85, .22, 3.0, .22);
      m.cyl('gold', x, 3.0, -.85, .1, 0, .5, 6);
      m.box('w_dark', x, .5, -.2, .16, .55, 1.15);
      m.box('w_dark', x, 1.02, -.2, .22, .08, 1.25);
    }
    m.tint(.05, .04, .07);
    for (let k = 0; k < 3; k++) m.box('w_dark', 0, .8 + k * .6, -.73, 1.0 - k * .15, .4, .04);
    m.tint(.16, .07, .42);
    m.box('c_velvet', 0, .5, -.25, 1.3, .14, 1.1);
    m.box('c_velvet', 0, .64, -.68, 1.2, 1.0, .12);
    m.resetTint();
    m.pop();
    // blue braziers either side
    for (const x of [-3.4, 3.4]) {
      m.cyl('iron', x, .3, 7, .08, .06, 1.3, 6);
      m.lathe('iron', x, 1.5, 7, [[.1, 0], [.42, .3], [.46, .42]], 10);
      fire(fx, x, 1.85, 7, .7, 'blue');
      light(fx, x, 2.3, 7, '#6080ff', 10, 1.8);
    }
    light(fx, 0, 3.4, 9.5, '#9aa8ff', 9, 1.4);
    // a gnarled tree leaning over the court, its leaves catching the moon
    const top = gnarledTrunk(m, 'bark_oak', -13, 9, 1.1, 11, { roots: 6 });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .6; bough(m, 'bark_oak', [top[0], top[1] - rnd(3), top[2]], [Math.cos(a), .5, Math.sin(a)], 8, .45, 1); }
    leafMass(d, top[0], top[1] + 1, top[2], 8, 70);
  },
  // File_038: the black obelisk in the storm
  obelisk(m, d, fx) {
    m.tint(.28, .3, .42);
    m.lathe('b_castle', 0, -1, 0, [[10, 0], [7.5, 8], [5.2, 30], [2.6, 58], [.2, 74]], 6);
    m.resetTint();
    for (let i = 0; i < 5; i++) rockPile(m, rnd(-16, 16), 0, rnd(-16, 16), 3, 'rock_dark', 2);
  },
  // File_039: shrine at the end of the red path by the lake
  moon_shrine(m, d, fx) {
    m.tint(.45, .35, .3);
    m.box('b_oldstone', 0, 0, 0, 6, .5, 6);
    m.resetTint();
    m.cyl('b_moss', 0, .5, 0, 1, .7, 1.6, 8);
    d.sphere('glow_teal', 0, 2.7, 0, .45, 10);
    light(fx, 0, 3, 0, '#60ffd0', 15, 2);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .8; m.cyl('b_moss', Math.cos(a) * 4, .2, Math.sin(a) * 4, .55, .4, 4 + rnd(2), 7, {}); }
  },
  // File_042, 055, 060: colossal tree
  great_oak(m, d, fx) {
    const top = gnarledTrunk(m, 'bark_oak', 0, 0, 3.4, 34, { roots: 10 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; bough(m, 'bark_oak', [top[0], top[1] - rnd(8), top[2]], [Math.cos(a) * 1.1, .55, Math.sin(a) * 1.1], 26, 1.3, 2); }
    leafMass(d, 0, 36, 0, 28, 180);
    leafMass(d, 0, 30, 0, 32, 90);
  },
  // File_054: Castle Vael, pale spires, violet sky
  castle_silver(m, d, fx) {
    castle(m, d, fx, { size: 40, wallH: 13, keepH: 26, mat: 'b_blocks', roofMat: 'r_slate', tint: [.85, .85, .98], win: 'window_warm', flag: 'banner_blue', spireK: 4.2 });
  },
  // File_057: bell tower, red fire, teal paved floor
  cult_tower(m, d, fx) {
    const mat = 'b_castle';
    m.tint(.4, .4, .55);
    m.lathe(mat, 0, -1, -14, [[10, 0], [9.5, 4], [6.6, 10], [5.4, 30], [4.2, 32], [3.8, 38]], 8);
    archway(m, 0, 0, -6, 3.4, 3.4, 4, mat, { t: 1.2 });
    m.lathe('r_slate', 0, 37, -14, [[4.8, 0], [.1, 12]], 8);
    m.resetTint();
    d.push().translate(0, 0, -7.6); winPlate(d, d, 0, 12, 0, 1.3, 7, 'window_violet', { sill: mat }); d.pop();
    d.push().translate(0, 0, -9.7); d.pop();
    d.cyl('clock_face', 0, 29, -9.2, 1.4, 1.4, .1, 16, {});
    m.tint(.15, .85, .8).box('b_floor', 0, 0, 12, 36, .22, 44).resetTint();
    m.tint(.16, .02, .02);
    for (let i = 0; i < 9; i++) { m.push().translate(rnd(-1.5, 1.5), .3 + (i % 3) * .3, 16 + rnd(-1, 1)).rotY(rnd(180)); m.box('w_dark', 0, 0, 0, .5, .35, 3); m.pop(); }
    m.resetTint();
    fire(fx, 0, .8, 16, 2.2, 'red');
    light(fx, 0, 2.5, 16, '#ff1010', 22, 4);
    d.push().translate(0, .24, 16);
    d.disc('blood_glow', 0, 0, 0, 7, 24);
    d.pop();
  },
  // IMG_9472: graves on a green slope
  graveyard(m, d, fx) {
    for (let i = 0; i < 26; i++) { const a = rnd(TAU), r = rnd(8, 34); tombstone(m, Math.cos(a) * r, Math.sin(a) * r, rnd(.8, 1.5), rnd(-18, 18)); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; m.push().translate(Math.cos(a) * 26, 0, Math.sin(a) * 26); statue(m, 0, 0, 0, 1.1, 'b_oldstone'); m.pop(); }
    for (let i = 0; i < 12; i++) skull(m, rnd(-30, 30), .1, rnd(-30, 30), rnd(1, 1.6));
    for (let i = 0; i < 14; i++) { const a = rnd(TAU), r = rnd(30, 40); m.box('iron', Math.cos(a) * r, 0, Math.sin(a) * r, .1, 1.8, .1); }
    wall(m, d, -34, -36, 34, -36, 1.2, .5, { mat: 'b_oldstone', crenels: false });
    light(fx, 0, 4, 0, '#a0ffb0', 18, 1.2);
  },
  // IMG_9497, 9508: black gothic keep crowded with spires
  castle_black(m, d, fx) {
    const S = 32;
    castle(m, d, fx, { size: S, wallH: 15, keepH: 34, mat: 'b_castle', tint: [.1, .09, .13], win: 'window_red', spireK: 7, cornerRoof: 'cone',
      spires: [[0, -5, 6, 72], [-12, -14, 3, 56], [12, -14, 3, 60], [-20, 2, 2.4, 44], [20, 2, 2.4, 42], [-7, 9, 2, 46], [7, 9, 2, 50]] });
    light(fx, 0, 20, S + 6, '#ff2020', 30, 3);
  },
  // File_058: throne of spikes on a dark mound, a tower behind
  throne_spiked(m, d, fx) {
    m.tint(.34, .34, .4);
    m.lathe('b_castle', 0, -1, 0, [[26, 0], [24, 1], [14, 2.6], [12, 3.2]], 16);
    m.push().translate(0, 3.2, -6);
    m.box('b_castle', 0, 0, 0, 7, 1.4, 6);
    m.box('b_castle', 0, 1.4, -1.6, 6.4, 7.5, 2.4);
    m.box('b_castle', -3, 1.4, 1, 1.1, 3, 4.4);
    m.box('b_castle', 3, 1.4, 1, 1.1, 3, 4.4);
    for (let i = 0; i < 11; i++) { const x = -3.4 + i * .68, h = 3 + (5 - Math.abs(i - 5)) * 1.1; m.cyl('b_castle', x, 8.9, -1.6, .34, 0, h, 6, { top: false }); }
    m.pop();
    stairs(m, 0, 2.3, 12, 9, 4, .3, .9, 'b_castle', -1);
    m.resetTint();
    tower(m, d, -34, -2, -36, 5, 40, { roof: 'cone', roofH: 20, win: 'window_red' });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; fire(fx, Math.cos(a) * 15, 3.8, Math.sin(a) * 15, .55, 'blue'); m.cyl('iron', Math.cos(a) * 15, 3.2, Math.sin(a) * 15, .3, .4, .6, 8); }
    light(fx, 0, 8, 2, '#5060ff', 26, 2.4);
  },
  // IMG_9505 / File_056: dark nave with a tall bell spire
  church_dark(m, d, fx) {
    const mat = 'b_castle';
    m.tint(.2, .2, .26);
    m.box(mat, 0, 0, 0, 12, 12, 26);
    m.gable('r_slate', mat, 0, 12, 0, 12, 26, 8, .4);
    m.box(mat, 0, 0, -18, 9, 30, 10);
    m.pyramid('r_slate', 0, 30, -18, 9.6, 10.6, 26);
    for (let i = 0; i < 5; i++) { m.box(mat, -6.7, 0, -10 + i * 5, 1.2, 9, 1.2); m.box(mat, 6.7, 0, -10 + i * 5, 1.2, 9, 1.2); }
    m.resetTint();
    d.push().rotY(90);
    for (let i = 0; i < 4; i++) winPlate(d, d, -7.5 + i * 5, 3.5, 6.02, 1.3, 3.8, 'window_warm', { sill: mat });
    d.pop();
    d.push().rotY(-90);
    for (let i = 0; i < 4; i++) winPlate(d, d, -7.5 + i * 5, 3.5, 6.02, 1.3, 3.8, 'window_warm', { sill: mat });
    d.pop();
    winPlate(d, d, 0, 5, 13.02, 2.4, 3.8, 'window_warm', { sill: mat });
    archway(m, 0, 0, 13.4, 2.6, 2.6, .6, mat, { t: .5 });
  },
  // IMG_9506: cave mouth full of red fire
  red_cavern(m, d, fx) {
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI, r = 15; m.rock('rock_dark', Math.cos(a) * r, Math.sin(a) * r * 1.2 - 1, -10 + rnd(-2, 2), rnd(3.5, 6), n3, 1, 2); }
    for (let i = 0; i < 9; i++) m.rock('rock_dark', rnd(-14, 14), 18 + rnd(3), -14, 6, n3, .9, 2);
    d.box('lava_wall', 0, -1, -14, 34, 22, .2, {});
    light(fx, 0, 5, -8, '#ff2800', 30, 4.5);
    for (let i = 0; i < 4; i++) fire(fx, rnd(-9, 9), .5, -11, 1.6, 'orange');
  },
  // IMG_9498: stone block in a pool of blood
  blood_pool(m, d, fx) {
    m.tint(.45, .5, .4).box('b_oldstone', 0, 0, 0, 3, .75, 2).box('b_oldstone', 1.2, 0, 1.2, 2, .45, 2).resetTint();
    d.disc('blood_pool', 0, .08, 0, 11, 28);
    for (let i = 0; i < 7; i++) rockPile(m, Math.cos(i) * 12, 0, Math.sin(i) * 12, 1.4, 'rock_a', 2);
  },
  skull_mound(m, d, fx) {
    for (let i = 0; i < 5; i++) skull(m, rnd(-4, 4), 0, rnd(-4, 4), rnd(3, 5.5));
    for (let i = 0; i < 8; i++) { m.tube('bark_dead', [{ p: [rnd(-7, 7), 0, rnd(-7, 7)], r: .06 }, { p: [rnd(-7, 7), rnd(.8, 2), rnd(-7, 7)], r: .01 }], 3); }
  },
  fallen_site(m, d, fx) {
    rockPile(m, 2.5, 0, -3, 1, 'rock_a', 3);
    rockPile(m, -3, 0, 2, .8, 'rock_a', 2);
  },
  // IMG_9470/71: crooked rooftops, stone balustrade, lanterns
  crooked_town(m, d, fx) {
    // IMG_9470: a tight crooked lane of witch-hat houses, a parapet looking out at the moon,
    // a dark watchtower with a gargoyle on the corner
    m.tint(.42, .42, .62);
    m.box('b_cobble', 0, 0, 0, 74, .2, 92);
    m.resetTint();
    // the lane winds north toward the parapet; houses lean in from both sides
    for (let i = 0; i < 9; i++) {
      const z = 36 - i * 8.2, bend = Math.sin(i * .7) * 5;
      crookedHouse(m, d, fx, bend - 11 - rnd(0, 2), z, rnd(.75, .95), 90 + rnd(-12, 12));
      crookedHouse(m, d, fx, bend + 11 + rnd(0, 2), z - 3, rnd(.75, .95), -90 + rnd(-12, 12));
      if (i % 2 === 0) lamp(m, d, fx, bend + (i % 4 ? 4.5 : -4.5), .2, z, 4.0, '#ffb060');
    }
    // second row behind, so the roofline is a crowd of hats
    for (let i = 0; i < 6; i++) {
      crookedHouse(m, d, fx, -27 - rnd(0, 4), 30 - i * 12, rnd(.85, 1.05), 90 + rnd(-20, 20));
      crookedHouse(m, d, fx, 27 + rnd(0, 4), 26 - i * 12, rnd(.85, 1.05), -90 + rnd(-20, 20));
    }
    // the parapet on the north edge, merlons and a stair down
    m.tint(.46, .47, .66);
    m.box('b_blocks', 0, 0, -44, 60, 3.2, 2.4);
    for (let i = 0; i < 16; i++) m.box('b_blocks', -28 + i * 3.75, 3.2, -44, 1.9, 1.4, 2.6);
    for (let i = 0; i < 6; i++) m.box('b_blocks', 20, 0, -40 + i * 1.1, 4, 3.2 - i * .55, 1.1);
    // the watchtower on the west corner
    tower(m, d, -33, 0, -44, 5, 26, { mat: 'b_blocks', roof: 'crenel', win: 'window_warm', windows: 4 });
    m.resetTint();
    statue(m, -29.6, 28.2, -40.6, .8, 'b_oldstone', { plinth: 'b_oldstone' });
    light(fx, 0, 16, 0, '#5060c0', 40, 1.2);
    light(fx, 0, 4, -40, '#8090ff', 20, 1.4);
  },
  // File_053: A-frame log cabin, rocking chair on leaves, pipe smoke
  aframe_cabin(m, d, fx) {
    m.push().translate(0, 0, -5);
    for (let y = 0; y < 3.2; y += .42) {
      m.tube('bark_oak', [{ p: [-6, y + .2, 3.4], r: .24 }, { p: [6, y + .2, 3.4], r: .24 }], 6);
      m.tube('bark_oak', [{ p: [-6, y + .2, -3.4], r: .24 }, { p: [6, y + .2, -3.4], r: .24 }], 6);
      m.tube('bark_oak', [{ p: [-5.8, y + .2, -3.4], r: .24 }, { p: [-5.8, y + .2, 3.4], r: .24 }], 6);
      m.tube('bark_oak', [{ p: [5.8, y + .2, -3.4], r: .24 }, { p: [5.8, y + .2, 3.4], r: .24 }], 6);
    }
    m.tint(.14, .1, .1);
    m.gable('r_slate', 'w_dark', 0, 3.4, 0, 12, 7, 11, .9);
    m.resetTint();
    m.pop();
    winPlate(d, d, -3, 1.2, -1.55, 1.2, 1.4, 'window_warm', { arched: false, sill: 'w_dark' });
    winPlate(d, d, 3, 1.2, -1.55, 1.2, 1.4, 'window_warm', { arched: false, sill: 'w_dark' });
    d.box('w_dark', 0, 0, -1.55, 1.3, 2.3, .1);
    light(fx, -3, 2, -.8, '#ffa040', 12, 2.2); light(fx, 3, 2, -.8, '#ffa040', 12, 2.2);
    // rocking chair
    m.push().translate(4, 0, 12);
    m.tint(.2, .1, .06);
    m.box('w_dark', 0, .5, 0, 1.1, .1, 1.1);
    m.box('w_dark', 0, .6, -.5, 1.1, 1.3, .1);
    for (const x of [-.5, .5]) { m.box('w_dark', x, .05, 0, .1, .1, 1.7); m.box('w_dark', x, .1, .4, .08, .5, .08); m.box('w_dark', x, .1, -.4, .08, .5, .08); }
    m.resetTint();
    m.pop();
  },
  // File_059: stone house on a hill
  stone_cottage(m, d, fx) {
    house(m, d, 0, 0, 0, 10, 7, 4.5, { mat: 'b_cobble', roof: 'r_slate', chimney: true, roofH: 5, win: 'window_warm' });
    m.tint(.6, .6, .7);
    house(m, d, -7, 0, 2.5, 5, 5, 3.4, { mat: 'b_cobble', roof: 'r_slate', roofH: 3, win: 'window_warm', door: false, rot: 90 });
    m.resetTint();
    light(fx, 0, 3, 5, '#ffb060', 11, 1.4);
    smoke(fx, 2.4, 11.3, -1.4, .7);
  },
  // IMG_9437/38: half timber hall with teal windows under the smiling sun
  half_timber_hall(m, d, fx) {
    m.tint(.12, .13, .3);
    halfTimber(m, d, 0, 0, 22, 14, 7);
    halfTimber(m, d, -22, 6, 12, 10, 6, { rot: 20 });
    m.resetTint();
    for (const x of [-7, 7]) light(fx, x, 3.5, 9, '#30ffd0', 14, 2);
    // archway and cobbled court
    archway(m, 16, 0, 10, 5, 3.4, 2, 'b_blocks', { t: .9 });
    for (let i = 0; i < 3; i++) m.tube('bark_dead', [{ p: [24 + i * 3, 0, -10], r: .6 }, { p: [25 + i, 9, -8], r: .34 }, { p: [22 + i, 15, -12], r: .06 }], 6);
  },
  // IMG_9439: little fortress on its hill
  hill_tower(m, d, fx) {
    tower(m, d, 0, 0, 0, 5, 18, { mat: 'b_blocks', roof: 'crenel', win: 'window_blue' });
    tower(m, d, 5, 0, -4, 2.6, 26, { mat: 'b_blocks', roof: 'cone', roofH: 9, win: 'window_warm' });
    wall(m, d, -12, 7, 12, 7, 6, 1.6, { mat: 'b_blocks' });
  },
  // File_037: green stone pit where the pumpkin waits
  gourd_arena(m, d, fx) {
    m.tint(.5, .75, .4);
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * TAU;
      if (i === 4 || i === 5) continue;
      m.push().translate(Math.cos(a) * 34, 0, Math.sin(a) * 34).rotY(-a * 180 / Math.PI + 90);
      m.box('b_moss', 0, -1, 0, 12.5, rnd(10, 16), 3);
      m.pop();
    }
    m.resetTint();
    m.tint(.42, .3, .85).box('b_floor', 0, 0, 0, 56, .2, 56).resetTint();
    for (let i = 0; i < 6; i++) { const a = rnd(TAU); m.sphere('gourd', Math.cos(a) * 24, .6, Math.sin(a) * 24, rnd(.7, 1.2), 10, .8); }
  },
  // File_040: dark spires down the alley
  tower_spire(m, d, fx) {
    m.tint(.18, .2, .22);
    tower(m, d, 0, 0, 0, 7, 44, { mat: 'b_castle', roof: 'cone', roofH: 32, win: null, over: 1.15 });
    tower(m, d, -16, 0, -22, 4.5, 30, { mat: 'b_castle', roof: 'cone', roofH: 24, win: null, over: 1.1 });
    tower(m, d, 18, 0, -26, 3.5, 24, { mat: 'b_castle', roof: 'cone', roofH: 22, win: null, over: 1.1 });
    m.resetTint();
  },
  // File_041, 9494: fat tower across the lake
  tower_round(m, d, fx) {
    m.tint(.24, .2, .22);
    tower(m, d, 0, 0, 0, 11, 30, { mat: 'b_oldstone', roof: 'cone', roofH: 26, win: 'window_warm', over: 1.2 });
    tower(m, d, 15, 0, 8, 4.2, 18, { mat: 'b_oldstone', roof: 'crenel', win: 'window_warm' });
    wall(m, d, 4, 12, 22, 16, 7, 2, { mat: 'b_oldstone' });
    m.resetTint();
  },
  pier(m, d, fx) {
    for (let i = 0; i < 16; i++) {
      m.tint(.3, .14, .1).box('w_planks', 0, .9 + Math.sin(i * .3) * .05, -2 + i * 2.2, 3.6, .22, 2.1).resetTint();
      if (i % 2 === 0) { m.cyl('w_dark', -1.8, -4, -2 + i * 2.2, .16, .16, 5.2, 7); m.cyl('w_dark', 1.8, -4, -2 + i * 2.2, .16, .16, 5.2, 7); }
    }
    for (let i = 0; i < 8; i++) m.box('w_planks', 0, .15 * i - 1.2, -4 - i * .7, 3.6, .2, .9);
  },
  // File_041: little wooden houses on the far bank
  wood_village(m, d, fx) {
    for (const [x, z, r] of [[-20, 0, 20], [0, -16, 0], [22, -2, -25], [-8, 22, 150], [18, 24, 200]]) house(m, d, x, 0, z, 8, 7, 3.6, { mat: 'w_planks', roof: 'r_slate', rot: r, timber: 'w_dark', chimney: true, win: 'window_warm' });
    for (const [x, z] of [[-10, 8], [10, 8]]) lamp(m, d, fx, x, 0, z, 3.6, '#ffa040');
    fire(fx, 0, .5, 6, 1, 'orange');
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.box('b_oldstone', Math.cos(a) * 1.3, 0, 6 + Math.sin(a) * 1.3, .5, .5, .5); }
  },
  // IMG_9474: a mountain wearing a wizard hat with glowing eyes under the brim
  hat_mountain(m, d, fx) {
    m.tint(.4, .5, .55);
    const prof = [[60, -8], [50, 18], [44, 40], [52, 56], [76, 66], [80, 70], [60, 74], [36, 84], [24, 116], [14, 150], [4, 190], [.2, 215]];
    m.lathe('t_mossrock_m', 0, 0, 0, prof, 28);
    m.resetTint();
    for (const x of [-16, 16]) { d.box('glow_amber', x, 58, 49, 14, 3, 1); }
    light(fx, 0, 58, 60, '#ffb040', 44, 3);
    for (let i = 0; i < 26; i++) { const a = rnd(TAU), r = rnd(60, 78); tower(m, d, Math.cos(a) * 54, 4 + rnd(10), Math.sin(a) * 54, rnd(1.2, 2.2), rnd(6, 14), { mat: 'b_castle', win: 'window_warm', roofH: 6, bands: 0, windows: 1 }); }
  },
  // IMG_9473: broken pillars around the well of worlds
  portal_ruin(m, d, fx) {
    m.tint(.5, .5, .75);
    m.box('b_floor', 0, 0, 0, 44, .3, 44);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI + Math.PI; tower(m, d, Math.cos(a) * 18, 0, Math.sin(a) * 18, 3, 12 + rnd(14), { roof: 'broken', mat: 'b_blocks', win: null }); }
    m.resetTint();
    m.cyl('b_blocks', 0, .3, -6, 7, 6.5, 1, 20);
    d.disc('portal_floor', 0, 1.35, -6, 6.2, 28);
    light(fx, 0, 4, -6, '#6080ff', 28, 3);
    for (let i = 0; i < 5; i++) { const a = -rnd(Math.PI); banner(d, Math.cos(a) * 18, 12, Math.sin(a) * 18 + 3, 1.6, 7, 'banner_black'); }
  },
  // IMG_9475: twisted cane garden, spiral stems and black flowers
  twisted_garden(m, d, fx) {
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU, r = rnd(9, 15), x = Math.cos(a) * r, z = Math.sin(a) * r, pts = [];
      for (let k = 0; k <= 14; k++) { const t = k / 14; pts.push({ p: [x + Math.cos(t * 12) * (1 - t) * .9, t * 11, z + Math.sin(t * 12) * (1 - t) * .9], r: .34 * (1 - t) + .03 }); }
      m.tube('bark_dead', pts, 6);
    }
    m.tint(.4, .4, .55).box('b_cobble', 0, 0, 0, 26, .15, 26).resetTint();
    for (let i = 0; i < 8; i++) { const a = rnd(TAU); m.tint(.5, .15, .3).sphere('c_velvet', Math.cos(a) * 11, 1 + rnd(1), Math.sin(a) * 11, .55, 8, .6).resetTint(); }
  },
  // IMG_9476: stone arch across a dark lake with little statues, boat in front
  ferry_arch(m, d, fx) {
    m.tint(.35, .4, .5);
    for (const x of [-14, -6, 2, 10]) archway(m, x, 0, -70, 7, 7, 3, 'b_blocks', { t: 1 });
    m.box('b_blocks', -2, 11, -70, 36, 2.4, 3);
    m.resetTint();
    for (const x of [-10, -3, 6]) { statue(m, x, 3, -66, 1, 'b_marble'); light(fx, x, 5, -66, '#a0ffc0', 10, 1.2); }
    // the boat
    m.push().translate(0, -.9, 28);
    for (const s of [-1, 1]) m.tube('w_planks', [{ p: [0, .7, -3.5], r: .1 }, { p: [s * 1.4, .35, -1.4], r: .12 }, { p: [s * 1.5, .35, 1.4], r: .12 }, { p: [0, 1, 3.8], r: .1 }], 6);
    m.tint(.4, .3, .25);
    m.box('w_planks', 0, .05, 0, 2.3, .3, 5.2);
    m.pop();
    m.resetTint();
  },
  // IMG_9477: stalls of jars and a bubbling blue cauldron
  alchemist_market(m, d, fx) {
    m.tint(.5, .45, .55);
    m.box('b_cobble', 0, 0, 0, 34, .18, 34);
    house(m, d, -14, 0, -13, 9, 7, 5, { mat: 'b_oldstone', roof: 'r_slate', chimney: true, win: 'window_warm' });
    house(m, d, 14, 0, -13, 9, 7, 5, { mat: 'b_oldstone', roof: 'r_slate', win: 'window_warm' });
    m.resetTint();
    for (let k = 0; k < 2; k++) {
      m.box('w_dark', -3 + k * 8, 0, -8, 6, 1, 1);
      for (let i = 0; i < 14; i++) d.lathe(pick(['jar_green', 'jar_blue', 'jar_amber']), -5.4 + k * 8 + i * .36, 1, -8 + rnd(-.3, .3), [[.08, 0], [.14, .1], [.12, .26], [.05, .34], [.06, .4]], 7);
    }
    // cauldron
    m.lathe('iron', 0, 0, 2, [[.9, .1], [1.3, .55], [1.45, 1.1], [1.2, 1.7], [1.25, 1.85]], 16);
    d.disc('brew_blue', 0, 1.7, 2, 1.18, 20);
    m.tube('w_dark', [{ p: [0, 1.3, 2], r: .08 }, { p: [.5, 2.9, 2.3], r: .07 }], 6);
    light(fx, 0, 2.2, 2, '#4060ff', 14, 3);
    fire(fx, 0, .1, 2, .7, 'blue');
  },
  // IMG_9478: a tree shaped like a hand holds a castle, twin falls from the palm
  hand_tree(m, d, fx) {
    const mat = 'bark_oak';
    m.lathe(mat, 0, -2, 0, [[20, 0], [14, 6], [11, 18], [13, 34], [17, 44], [14, 50]], 18);
    const fingers = [[-16, 6], [-7, 13], [4, 15], [14, 8]];
    for (const [fx0, fz] of fingers) m.tube(mat, [{ p: [fx0 * .6, 44, fz * .4], r: 5 }, { p: [fx0, 58, fz], r: 4.2 }, { p: [fx0 * 1.15, 72, fz * .8], r: 3.4 }, { p: [fx0 * 1.05, 84, fz * .2], r: 2 }], 9);
    m.tube(mat, [{ p: [14, 36, 0], r: 4.4 }, { p: [24, 48, 6], r: 3.4 }, { p: [26, 60, 3], r: 2 }], 8);
    m.tint(.3, .28, .3);
    m.push().translate(0, 46, -2);
    tower(m, d, 0, 0, 0, 5, 18, { win: 'window_warm', roofH: 16, over: 1.2 });
    tower(m, d, -7, 0, -3, 3, 12, { win: 'window_warm', roofH: 11, over: 1.2 });
    tower(m, d, 7, 0, -2, 2.6, 15, { win: 'window_warm', roofH: 12, over: 1.2 });
    m.box('b_castle', 0, -1, 0, 16, 8, 12);
    m.pop();
    m.resetTint();
    d.push().translate(0, 46, -2); for (const [x, y, z] of [[0, 12, 5], [-7, 8, 3], [7, 10, 2.7]]) winPlate(d, d, x, y, z, .8, 1.6, 'window_warm', { sill: 'b_castle' }); d.pop();
    waterfall(d, -6, 46, 0, 13.5, 7, .12);
    waterfall(d, 6, 46, 0, 13.5, 7, .12);
    d.disc('foam_pool', 0, .4, 22, 16, 24);
    light(fx, 0, 54, 12, '#ffc070', 20, 2);
  },
  // IMG_9490: the dreamer's mattress of purple rolls
  dreamer_bed(m, d, fx) {
    m.tint(.26, .05, .38);
    for (let i = 0; i < 7; i++) m.sphere('c_velvet', rnd(-4, 4), .5, rnd(-4, 4), rnd(1.4, 2.4), 10, .5);
    m.resetTint();
    m.tint(.7, .18, .05).sphere('c_velvet', 0, .5, 3.5, 2.4, 10, .35).resetTint();
  },
  // IMG_9491: needle city at moonrise
  spire_city(m, d, fx) {
    m.tint(.1, .1, .14);
    tower(m, d, 0, 0, 0, 5, 70, { win: 'window_warm', roofH: 50, over: 1.05, mat: 'b_castle', windows: 16 });
    for (let i = 0; i < 18; i++) {
      const a = rnd(TAU), r = rnd(10, 44), h = (50 - r) * rnd(.7, 1.1) + 8;
      tower(m, d, Math.cos(a) * r, 0, Math.sin(a) * r, rnd(1.6, 3), h, { win: 'window_warm', roofH: h * .5, over: 1.05, mat: 'b_castle' });
    }
    m.resetTint();
    fire(fx, -30, 1, 20, .8, 'orange'); fire(fx, 30, 1, 14, .8, 'orange');
    light(fx, 0, 8, 30, '#ff8030', 40, 2);
  },
  // IMG_9492: tower of pure light
  monolith(m, d, fx) {
    d.box('monolith_glow', 0, -1, 0, 7, 58, 4.4);
    m.box('b_oldstone', 0, -.6, 0, 11, 1, 9);
    light(fx, 0, 20, 8, '#80a0ff', 40, 5);
    fx.push({ t: 'beam', x: 0, y: 58, z: 0, s: 1 });
  },
  // IMG_9496: hollow in the rock where the beasts sleep
  beast_den(m, d, fx) {
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI, r = 20; m.rock('rock_dark', Math.cos(a) * r, Math.sin(a) * r * 1.05 - 2, -20 + rnd(-3, 3), rnd(5, 7.5), n3, 1, 2); }
    for (let i = 0; i < 8; i++) m.rock('rock_dark', rnd(-18, 18), 21, -22, 8, n3, .8, 2);
    light(fx, 0, 8, -6, '#a050ff', 22, 1.6);
  },
  rider_rock(m, d, fx) {
    m.rock('rock_dark', 0, -3, 0, 13, n3, .55, 3);
    m.rock('rock_dark', 10, -3, 6, 8, n3, .5, 2);
  },
  // IMG_9504: library hall, columns and heaped books
  dead_library(m, d, fx) {
    m.tint(.34, .3, .36);
    m.box('b_floor', 0, 0, 0, 34, .2, 40);
    for (const x of [-11, 11]) for (let z = -16; z <= 16; z += 8) column(m, x, 0, z, 1.1, 13, 'b_oldstone');
    m.box('b_oldstone', 0, 13.3, 0, 26, 1.4, 38);
    m.resetTint();
    for (let i = 0; i < 90; i++) {
      const a = rnd(TAU), r = Math.sqrt(rnd(1)) * 9, w = rnd(.5, 1), dp = rnd(.7, 1.3), x = Math.cos(a) * r, z = Math.sin(a) * r + 2, y = rnd(.2, Math.max(.3, 2.6 - r * .3));
      m.push().translate(x, y, z).rotY(rnd(360));
      m.tint(.75, .7, .6).box('paper', 0, 0, 0, w, .12, dp).resetTint();
      m.pop();
    }
    d.push().translate(2, 2.3, 2.6).rotX(-10); d.box('book_glow', 0, 0, 0, 1.4, .1, 1); d.pop();
    light(fx, 2, 3.2, 3, '#30ffb0', 15, 3);
    fx.push({ t: 'probe', x: 0, y: 7, z: 0, w: 26, h: 14, d: 40, c: '#5a2830', e: .8 });
    for (let i = 0; i < 12; i++) { fx.push({ t: 'book', x: rnd(-9, 9), y: rnd(4, 10), z: rnd(-8, 12) }); }
  },
  // IMG_9501: stones and reeds in the fen
  toad_shrine(m, d, fx) {
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; m.rock('rock_a', Math.cos(a) * 5, 0, Math.sin(a) * 5, rnd(.9, 1.7), n3, .7, 2); }
    light(fx, 0, 3, 0, '#c040c0', 12, 1.6);
  },
  // File_061 + IMG_8893 share the galleon hull
  cove_galleon(m, d, fx) { GALLEON(m, d, fx, { hull: 'w_dark', tintHull: [.5, .3, .18], sail: 'sail_grey' }); },
  path_marker(m, d, fx) { m.cyl('b_oldstone', 0, 0, 0, .5, .35, 2.2, 6); d.sphere('glow_blue', 0, 2.5, 0, .28, 8); light(fx, 0, 2.6, 0, '#4070ff', 12, 2); },
  // IMG_9451/59: thatched cottage glowing from the inside
  thatch_cottage(m, d, fx) {
    m.tint(.25, .28, .55);
    house(m, d, 0, 0, 0, 12, 8, 3.4, { mat: 'b_oldstone', roof: 'r_thatch', roofH: 7, over: 1, win: 'window_warm', chimney: true });
    house(m, d, -5, 0, 7, 6, 6, 2.8, { mat: 'b_oldstone', roof: 'r_thatch', roofH: 4.4, over: .8, win: 'window_warm', rot: 90, door: false });
    m.resetTint();
    light(fx, 0, 2, 6, '#ff7040', 14, 2.4);
  },
  // IMG_9453: round table in the grass, one candle, one bottle
  lone_table(m, d, fx) {
    m.tint(.34, .12, .06);
    m.lathe('w_medieval', 0, 0, 0, [[.9, 0], [.5, .12], [.22, .3], [.14, .7], [.24, 1.05], [.12, 1.3]], 14);
    m.cyl('w_medieval', 0, 1.3, 0, 1.5, 1.6, .12, 18);
    m.resetTint();
    d.lathe('bottle', .55, 1.42, .1, [[.09, 0], [.09, .34], [.03, .46], [.03, .6]], 8);
    d.cyl('glass_orange', -.3, 1.42, .3, .07, .08, .12, 8);
    light(fx, -.3, 1.7, .3, '#ff7020', 8, 1.2);
  },
  // IMG_9455: black house, lit windows, reflected in a pool
  dark_house(m, d, fx) {
    m.tint(.05, .05, .08);
    house(m, d, 0, 0, 0, 8, 7, 7, { mat: 'b_oldstone', roof: 'r_slate', roofH: 9, chimney: true, win: 'window_red' });
    m.resetTint();
    smoke(fx, 2, 18, -1.4, 1.3);
    light(fx, 0, 3, 7, '#ff4818', 14, 2.6);
  },
  // IMG_9456: red windowed towers on a black crag, blue fall
  waterfall_castle(m, d, fx) {
    m.rock('rock_dark', 0, 8, 0, 26, n3, .95, 3);
    m.rock('rock_dark', -14, 24, -8, 16, n3, .9, 2);
    m.tint(.28, .1, .1);
    tower(m, d, 6, 26, -2, 6.5, 22, { roof: 'crenel', win: 'window_red', windows: 8, mat: 'b_castlebrick' });
    tower(m, d, -10, 30, 0, 4.4, 15, { roof: 'crenel', win: 'window_red', windows: 5, mat: 'b_castlebrick' });
    tower(m, d, -18, 34, -6, 3.2, 12, { roof: 'crenel', win: 'window_red', windows: 4, mat: 'b_castlebrick' });
    m.resetTint();
    waterfall(d, 0, 26, 0, 24, 9, .22, 'waterfall_blue');
    waterfall(d, 0, 12, 0, 28, 13, .22, 'waterfall_blue');
    d.disc('foam_pool', 0, .3, 36, 13, 22);
    light(fx, 4, 34, 8, '#ff2020', 30, 2.2);
  },
  // IMG_9457: small stone chapel on a grassy hill
  chapel_hill(m, d, fx) {
    m.tint(.5, .5, .62);
    m.box('b_blocks', 0, 0, 0, 7, 6, 14);
    m.gable('r_slate', 'b_blocks', 0, 6, 0, 7, 14, 4.4, .3);
    m.box('b_blocks', 0, 0, -8.5, 4.4, 11, 4.4);
    m.pyramid('r_slate', 0, 11, -8.5, 5, 5, 11);
    m.resetTint();
    d.box('iron', 0, 22, -8.5, .1, 2, .1); d.box('iron', 0, 23, -8.5, 1, .1, .1);
    rockPile(m, 12, 0, 8, 2.4, 'rock_a', 5);
  },
  // File_056: river church, grey rock arch
  church_river(m, d, fx) {
    DARK.church_dark(m, d, fx);
    for (let i = 0; i < 9; i++) m.rock('rock_a', -24 + i * 5, 2, 24, rnd(4, 7), n3, .8, 2);
  },
  // File_062: red table, tankards and supper
  feast_table(m, d, fx) {
    m.tint(.62, .03, .05).box('c_velvet', 0, .8, 0, 3.2, .1, 26).resetTint();
    for (const s of [-1, 1]) { m.box('w_medieval', s * 1.2, 0, -10, .3, .85, .3); m.box('w_medieval', s * 1.2, 0, 10, .3, .85, .3); m.box('w_medieval', s * 12, 0, 0, 1, 1, 1); }
    for (let i = 0; i < 12; i++) {
      const z = -11 + i * 2;
      for (const s of [-1, 1]) {
        d.cyl('w_planks', s * .9 + rnd(-.1, .1), .9, z + rnd(-.3, .3), .14, .16, .42, 10, {});
        if (i % 3 === 0) { d.cyl('plate', s * .6, .9, z + .8, .24, .3, .03, 12, {}); d.sphere('apple_red', s * .6, 1, z + .8, .12, 8, .6); }
      }
      if (i % 4 === 2) { d.cyl('iron', 0, .9, z, .05, .03, .4, 6); d.box('window_warm', 0, 1.3, z, .06, .18, .06); light(fx, 0, 1.8, z, '#ffb060', 7, .8); }
    }
    for (const s of [-1, 1]) m.box('w_planks', s * 2.6, 0, 0, .7, .45, 26);
  },
  // IMG_9440: lantern on a post, log wall, cobbled descent
  lantern_road(m, d, fx) {
    m.tint(.45, .4, .5).box('b_cobble', 0, 0, 0, 12, .15, 52).resetTint();
    for (let i = 0; i < 4; i++) lamp(m, d, fx, i % 2 ? 6.5 : -6.5, 0, -18 + i * 12, 4.4, '#ffb060');
    m.tube('bark_oak', [{ p: [8, .9, -8], r: .9 }, { p: [8, .9, 16], r: 1 }], 10);
  },
};

export function GALLEON(m, d, fx, o = {}) {
  const hull = o.hull || 'w_medieval', sailM = o.sail || 'sail_cream';
  const L = 34, W = 10;
  if (o.tintHull) m.tint(...o.tintHull);
  // hull ribs, lofted along z
  const stations = 12, rings = [];
  for (let i = 0; i <= stations; i++) {
    const t = i / stations, z = (t - .5) * L, w = W * (.4 + Math.sin(Math.PI * Math.pow(t, .7)) * .6), deck = 5 + Math.pow(Math.abs(t - .45) * 2, 2) * 6;
    rings.push({ z, w, deck });
  }
  for (let i = 0; i < stations; i++) {
    const a = rings[i], b = rings[i + 1];
    for (const s of [-1, 1]) {
      const prof = [[.28, -1.4], [.8, .8], [1, 2.6], [1.04, 1]];
      for (let k = 0; k < 3; k++) {
        const fa = (r, q) => [s * r.w / 2 * prof[q][0], q === 3 ? r.deck : prof[q][1] + (q === 2 ? r.deck - 2.6 : 0), r.z];
        const p0 = fa(a, k), p1 = fa(b, k), p2 = fa(b, k + 1), p3 = fa(a, k + 1);
        s > 0 ? m.quad(hull, p0, p1, p2, p3) : m.quad(hull, p1, p0, p3, p2);
      }
    }
    m.quad('w_planks', [-a.w / 2, a.deck - .4, a.z], [a.w / 2, a.deck - .4, a.z], [b.w / 2, b.deck - .4, b.z], [-b.w / 2, b.deck - .4, b.z]);
  }
  if (o.tintHull) m.resetTint();
  // gun deck band and lit stern windows
  d.push().translate(0, 6, -L / 2 + .6);
  for (let i = 0; i < 5; i++) d.box('window_warm', -3 + i * 1.5, 0, 0, .9, 1.1, .1);
  d.pop();
  light(fx, 0, 7, -L / 2 - 2, '#ffb060', 13, 1.8);
  // three masts with square sails
  const masts = [[-9, 26, 3], [2, 32, 4], [11, 24, 3]];
  for (const [z, h, n] of masts) {
    m.cyl('w_dark', 0, 4, z, .42, .14, h, 8);
    for (let i = 0; i < n; i++) {
      const y = 9 + i * (h - 8) / n, w = 15 - i * 3, H = (h - 8) / n - .7;
      m.cyl('w_dark', 0, y + H, z, .1, .1, 0, 3);
      d.push().translate(0, y + H, z).rotZ(90);
      d.cyl('w_dark', 0, -w / 2, 0, .1, .1, w, 5);
      d.pop();
      for (let k = 0; k < 4; k++) {
        const a = k / 4, b = (k + 1) / 4, bulge = (t) => Math.sin(t * Math.PI) * 1.5;
        const y0 = y + H - H * a, y1 = y + H - H * b;
        d.quad(sailM, [-w / 2, y1, z + bulge(b)], [w / 2, y1, z + bulge(b)], [w / 2, y0, z + bulge(a)], [-w / 2, y0, z + bulge(a)], { uv: [[0, b], [1, b], [1, a], [0, a]] });
        d.quad(sailM, [w / 2, y1, z + bulge(b)], [-w / 2, y1, z + bulge(b)], [-w / 2, y0, z + bulge(a)], [w / 2, y0, z + bulge(a)], { uv: [[1, b], [0, b], [0, a], [1, a]] });
      }
    }
    flag(d, 0, h + 5, z, o.flag || 'banner_blue', 3, 1.4);
  }
  // bowsprit
  m.tube('w_dark', [{ p: [0, 7, L / 2 - 3], r: .3 }, { p: [0, 12, L / 2 + 8], r: .1 }], 6);
}
