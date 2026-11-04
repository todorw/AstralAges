// Astral Court, Light, Space and Adventure fantasy landmarks.
import { TAU, N, n3, rnd, pick, light, fire, smoke, wall, winPlate, tower, flag, banner, column, stairs, archway, house, castle, waterfall, barrel, crate, lamp, table, bench, statue, rockPile, cypressProp } from './kit_base.mjs';

function shardSpire(m, x, y, z, r, h, mat = 'crystal', tilt = 0) {
  m.push().translate(x, y, z).rotZ(tilt);
  m.cyl(mat, 0, 0, 0, r, r * .78, h * .8, 6, { top: false });
  m.cyl(mat, 0, h * .8, 0, r * .78, 0, h * .2, 6, { top: false });
  m.pop();
}
function whiteSpire(m, d, x, y, z, r, h, o = {}) {
  m.lathe(o.mat || 'b_marble', x, y, z, [[r, 0], [r * .96, h * .3], [r * .7, h * .32], [r * .68, h * .56], [r * .48, h * .58], [r * .44, h * .78], [r * .28, h * .8], [.04, h]], 12);
  d.cyl('gold', x, y + h - .4, z, .1, .02, 2.6, 5);
}
function flowerBed(d, x, y, z, w, dp, mats, n = 70) {
  for (let i = 0; i < n; i++) d.sphere(pick(mats), x + rnd(-w / 2, w / 2), y + rnd(.2, .6), z + rnd(-dp / 2, dp / 2), rnd(.16, .34), 6, .7);
}
function bigMush(m, d, x, z, s, capMat) {
  m.lathe('mush_stem', x, 0, z, [[.9 * s, 0], [.5 * s, .7 * s], [.42 * s, 3 * s], [.5 * s, 4 * s]], 10);
  m.lathe(capMat, x, 0, z, [[.6 * s, 3.85 * s], [2.8 * s, 4.1 * s], [2.7 * s, 4.7 * s], [1.6 * s, 5.5 * s], [.04, 5.9 * s]], 14);
}
function gear(m, x, y, z, r, teeth, mat = 'iron_black') {
  m.push().translate(x, y, z).rotX(90);
  m.cyl(mat, 0, -.3, 0, r, r, .6, 22, {});
  for (let i = 0; i < teeth; i++) { const a = i / teeth * 360; m.push().rotY(a); m.box(mat, r + .2, -.3, 0, .6, .6, r * .24); m.pop(); }
  m.pop();
}
function arcing(m, mat, from, to, h, r, n = 10) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push({ p: [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + Math.sin(t * Math.PI) * h, from[2] + (to[2] - from[2]) * t], r }); }
  m.tube(mat, pts, 6);
}

export const FANTASY = {
  // IMG_9443: the goblin tavern. Vaulted hall, red and black chequered floor, long tables, stained glass.
  goblin_tavern(m, d, fx) {
    const W = 28, L = 50, H = 9, mat = 'b_cobble';
    m.tint(.78, .64, .52);
    m.box(mat, -W / 2, 0, 0, 1, H, L);
    m.box(mat, W / 2, 0, 0, 1, H, L);
    m.box(mat, 0, 0, -L / 2, W, H, 1);
    m.box(mat, -9, 0, L / 2, 10, H, 1); m.box(mat, 9, 0, L / 2, 10, H, 1); m.box(mat, 0, 4.2, L / 2, 8, H - 4.2, 1);
    // barrel vault
    const pts = 12;
    for (let i = 0; i < pts; i++) {
      const a0 = i / pts * Math.PI, a1 = (i + 1) / pts * Math.PI, P = (a, z) => [Math.cos(a) * W / 2, H + Math.sin(a) * 9, z];
      m.quad(mat, P(a1, -L / 2), P(a0, -L / 2), P(a0, L / 2), P(a1, L / 2), { uvs: .5 });
      m.quad(mat, P(a0, -L / 2), P(a1, -L / 2), P(a1, L / 2), P(a0, L / 2), { uvs: .5 });
    }
    m.resetTint();
    for (let i = 0; i < 2; i++) { const z = i ? L / 2 : -L / 2; const s = i ? 1 : -1; for (let k = 0; k < 8; k++) { const a0 = k / 8 * Math.PI, a1 = (k + 1) / 8 * Math.PI; const P0 = [Math.cos(a0) * W / 2, H + Math.sin(a0) * 9, z], P1 = [Math.cos(a1) * W / 2, H + Math.sin(a1) * 9, z]; m.tri('b_cobble', [0, H, z], P0, P1); m.tri('b_cobble', [0, H, z], P1, P0); } }
    for (let i = 0; i < 16; i++) for (let k = 0; k < 28; k++) {
      m.tint(...((i + k) % 2 ? [.5, .05, .06] : [.1, .1, .22]));
      m.box('b_floor', -W / 2 + 1 + i * 1.8, .02, -L / 2 + 1 + k * 1.8, 1.78, .1, 1.78, { uvs: .6 });
    }
    m.resetTint();
    for (const s of [-1, 1]) {
      m.tint(.5, .25, .15).box('w_planks', s * 7, .8, 0, 2.6, .18, L - 8).resetTint();
      for (const z of [-L * .3, L * .3]) m.box('w_planks', s * 7, 0, z, 1.4, .8, .4);
      m.box('w_planks', s * 4.6, 0, 0, .7, .45, L - 8); m.box('w_planks', s * 9.4, 0, 0, .7, .45, L - 8);
      for (let i = 0; i < 12; i++) d.cyl('w_planks', s * 7 + rnd(-.8, .8), .98, -20 + i * 3.6, .14, .17, .42, 8, {});
      for (let i = 0; i < 6; i++) { barrel(m, s * 12.6, .1, -20 + i * 8, 1.5); }
    }
    // stained glass end wall and pennant strings
    d.push().translate(0, 0, -L / 2 + .6);
    d.lathe('stained_glass', 0, 8, 0, [[.1, 0], [5.8, 0]], 24);
    d.pop();
    for (let i = 0; i < 4; i++) {
      const z = -18 + i * 12;
      for (let k = 0; k < 16; k++) { const t = k / 16, x = -W / 2 + 1 + t * (W - 2), y = 13 + Math.sin(t * Math.PI) * -2.5 + 2.5; d.tri(pick(['banner_red', 'banner_blue', 'banner_gold']), [x, y, z], [x + .5, y, z], [x + .25, y - .7, z]); }
    }
    // chandeliers
    for (const z of [-14, 8]) {
      d.cyl('iron', 0, 13, z, .05, .05, 4.6, 5);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; d.tube('iron', [{ p: [0, 13.2, z], r: .05 }, { p: [Math.cos(a) * 2.4, 13, z + Math.sin(a) * 2.4], r: .04 }], 4); d.box('window_warm', Math.cos(a) * 2.4, 13.05, z + Math.sin(a) * 2.4, .08, .3, .08); }
      light(fx, 0, 12.4, z, '#ffb060', 32, 6);
    }
    light(fx, -9, 4, -6, '#ff9050', 18, 3); light(fx, 9, 4, -6, '#ff9050', 18, 3);
    light(fx, -9, 4, 12, '#ff9050', 18, 3); light(fx, 9, 4, 12, '#ff9050', 18, 3);
    light(fx, 0, 8, -22, '#5080ff', 18, 3);
    fx.push({ t: 'probe', x: 0, y: 8, z: 0, w: W, h: 18, d: L, c: '#a86a3c', e: 1.0 });
    // outside: a big inn sign
    m.box('w_dark', 7, 4, L / 2 + 2, .3, 5, .3); d.box('banner_gold', 7, 5, L / 2 + 3, .1, 2, 2.4);
  },
  // IMG_9442: goblin DJ decks, potions, purple lamps
  dj_stage(m, d, fx) {
    m.tint(.22, .24, .7).box('b_cobble', 0, 0, 0, 24, .9, 16).resetTint();
    stairs(m, 0, 0, 10, 8, 3, .3, .6, 'b_cobble', -1);
    m.tint(.05, .08, .4).box('m_plate', 0, .9, 2, 9, 1, 3).resetTint();
    m.tint(.02, .02, .02); for (const x of [-3, 3]) m.cyl('m_plate', x, 1.9, 2, 1.1, 1.1, .1, 22, {}); m.resetTint();
    for (const x of [-3, 3]) { d.cyl('deck_ring', x, 2, 2, .3, .3, .02, 14, {}); }
    for (let i = 0; i < 46; i++) d.box(pick(['glow_yellow', 'glow_green', 'glow_red']), rnd(-1.3, 1.3), 1.93, rnd(1, 3), .1, .04, .22);
    for (const x of [-13, 13]) { for (let i = 0; i < 3; i++) m.tint(.05, .05, .1).box('m_plate', x, .9 + i * 2.2, -4, 3.4, 2.2, 3).resetTint(); light(fx, x, 7, -2, '#c040ff', 20, 3); }
    tower(m, d, -9, 0, -12, 3, 22, { mat: 'b_cobble', roofH: 14, win: 'window_violet' });
    tower(m, d, 10, 0, -12, 2.4, 28, { mat: 'b_cobble', roofH: 12, win: 'window_violet' });
    for (const [x, c] of [[-7, 'potion_green'], [7, 'potion_green'], [-5, 'glow_magenta']]) { d.lathe(c, x, .9, 4, [[.1, 0], [.5, .3], [.46, .7], [.14, 1], [.14, 1.4]], 10); }
    for (let i = 0; i < 6; i++) fx.push({ t: 'orb', x: rnd(-10, 10), y: rnd(5, 9), z: rnd(-6, 4) });
    fx.push({ t: 'music', x: 0, y: 2, z: 2, s: 'dj' });
  },
  // IMG_9445: chef's kitchen under the towers. Giant cauldron on blue flames.
  chef_kitchen(m, d, fx) {
    m.tint(.32, .34, .7).box('b_cobble', 0, 0, 0, 56, .2, 56).resetTint();
    tower(m, d, -22, 0, -22, 6, 24, { mat: 'b_cobble', roof: 'witch', roofH: 16, win: 'window_warm' });
    tower(m, d, 22, 0, -22, 5, 28, { mat: 'b_cobble', roof: 'witch', roofH: 14, win: 'window_warm' });
    m.tint(.1, .12, .3);
    m.lathe('m_plate', 0, 0, -4, [[3, .2], [6, 1.2], [7.4, 3.6], [7.2, 6], [7.4, 6.4], [7.1, 6.4]], 22);
    m.resetTint();
    d.disc('stew', 0, 5.9, -4, 7, 24);
    for (let i = 0; i < 16; i++) { const a = rnd(TAU), r = rnd(5.5); d.sphere(pick(['veg_red', 'veg_orange', 'veg_green', 'veg_purple']), Math.cos(a) * r, 6.05, -4 + Math.sin(a) * r, rnd(.4, .85), 8, .7); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; fire(fx, Math.cos(a) * 6, .3, -4 + Math.sin(a) * 6, 1.5, 'blue'); }
    light(fx, 0, 2, -4, '#3060ff', 24, 4.4);
    light(fx, 0, 8, -4, '#ff8030', 14, 2);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 1; m.push().translate(Math.cos(a) * 14, 0, Math.sin(a) * 14 - 2); for (const k of [-.3, .3]) m.tube('w_dark', [{ p: [k, 0, k], r: .08 }, { p: [k * .4, 1, k * .4], r: .08 }], 4); m.cyl('w_dark', 0, 1, 0, .5, .5, .1, 10, {}); m.pop(); }
  },
  // IMG_9446: cobbled yard, giant gears
  goblin_mill(m, d, fx) {
    m.tint(.36, .36, .75);
    m.box('b_cobble', 0, 0, -8, 20, 12, 12);
    m.gable('r_slate', 'b_cobble', 0, 12, -8, 20, 12, 6, .5);
    m.resetTint();
    gear(m, -6, 6, -1.6, 4.4, 14); gear(m, 3, 4, -1.6, 2.6, 10); gear(m, 7, 8, -1.6, 2, 8);
    m.tint(.12, .1, .2);
    gear(m, 0, 3, 8, 2.2, 10, 'b_castlebrick');
    m.resetTint();
    m.tint(.15, .15, .3); m.cyl('b_cobble', 12, 0, 8, 2, 2, 5, 14); m.resetTint();
    d.box('glow_blue', 12, 3, 10.1, .8, .8, .1);
    light(fx, 8, 5, 4, '#6080ff', 14, 1.8);
  },
  // IMG_9447: mushroom forest, bean bag throne, waterfall behind
  mushroom_court(m, d, fx) {
    for (let i = 0; i < 14; i++) { const a = rnd(TAU), r = rnd(13, 36); bigMush(m, d, Math.cos(a) * r, Math.sin(a) * r, rnd(.6, 1.7), pick(['mush_red', 'mush_orange', 'mush_blue', 'mush_pink'])); }
    m.tint(.14, .08, .85);
    for (let i = 0; i < 9; i++) m.sphere('c_velvet', rnd(-1.8, 1.8), rnd(.6, 1.5), rnd(-1.8, 1.8), rnd(1, 1.7), 10, .8);
    m.resetTint();
    for (const [x, y] of [[-20, 12], [10, 15]]) {
      m.rock('rock_a', x, y, -38, 13, n3, 1.1, 2);
    }
    waterfall(d, -6, 20, 0, -28, 14, .1);
    d.disc('foam_pool', -6, .3, -23, 12, 20);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; lamp(m, d, fx, Math.cos(a) * 9, 0, Math.sin(a) * 9, 4.4, '#60ff90'); }
    m.tube('bark_dead', [{ p: [30, 0, -24], r: 2 }, { p: [31, 10, -26], r: 1.3 }, { p: [26, 18, -20], r: .5 }], 8);
  },
  // IMG_9444: lawn and flowers before little turrets
  court_towers(m, d, fx) {
    for (const [x, z] of [[-28, -20], [28, -24], [-44, 6], [46, -2]]) tower(m, d, x, 0, z, 4, 14, { mat: 'b_cobble', roof: 'crenel', win: 'window_warm' });
    wall(m, d, -28, -20, 28, -24, 6, 2, { mat: 'b_cobble' });
    flowerBed(d, -20, 0, -8, 30, 8, ['flower_white', 'flower_pink'], 120);
    flowerBed(d, 22, 0, -8, 30, 8, ['flower_white', 'flower_pink'], 120);
  },
  // IMG_9448: bridge between two star rivers to a palace of lit windows
  star_castle(m, d, fx) {
    m.tint(.25, .25, .6);
    castle(m, d, fx, { size: 22, wallH: 9, keepH: 22, mat: 'b_cobble', roofMat: 'r_slate', win: 'window_warm', spireK: 5, spires: [[0, -4, 4, 44], [-10, -8, 2.6, 34], [10, -8, 2.6, 36], [-14, 6, 2, 26], [14, 6, 2, 28], [0, 8, 2.4, 30], [-5, -12, 2, 40], [5, -12, 2, 40]] });
    m.resetTint();
    m.tint(.4, .4, .8).box('b_cobble', 0, 0, 34, 8, .2, 40).resetTint();
    d.box('star_water', -12, .12, 40, 12, .02, 52);
    d.box('star_water', 12, .12, 40, 12, .02, 52);
    light(fx, 0, 8, 26, '#ffa040', 26, 2);
    for (let i = 0; i < 10; i++) m.tube('bark_dead', [{ p: [rnd(-30, 30), 0, rnd(-26, -40)], r: 1 }, { p: [rnd(-34, 34), rnd(12, 20), rnd(-16, -46)], r: .5 }, { p: [rnd(-40, 40), rnd(30, 40), rnd(-10, -40)], r: .05 }], 6);
  },
  // IMG_9469: walled causeway of blue stars with star lanterns
  rage_road(m, d, fx) {
    const L = 340;
    m.tint(.4, .32, .8);
    for (const s of [-1, 1]) {
      for (let z = -L / 2; z < L / 2; z += 8) { m.box('b_cobble', s * 11, 0, z, 2, 2.2 + (Math.abs(z) % 16 < 8 ? .5 : 0), 8.1); }
    }
    m.resetTint();
    d.box('star_road', 0, .1, 0, 20, .02, L, {});
    for (let z = -L / 2 + 10; z < L / 2; z += 30) for (const s of [-1, 1]) { star(m, d, fx, s * 11, 2.6, z); }
  },
  // IMG_9469: castle under the Rage Sun
  rage_castle(m, d, fx) {
    m.tint(.28, .22, .72);
    castle(m, d, fx, { size: 30, wallH: 13, keepH: 22, mat: 'b_cobble', roofMat: 'r_slate', win: 'window_warm', spireK: 4.8, flag: 'banner_gold' });
    m.resetTint();
    m.tint(.32, .28, .76);
    m.box('b_floor', 0, 0, 56, 22, .2, 44);
    m.resetTint();
    light(fx, 0, 10, 40, '#ffb040', 40, 3);
  },
  // IMG_9511: glass rotunda on a reflecting pool
  rose_rotunda(m, d, fx) {
    m.tint(1, .95, .88);
    stairs(m, 0, 0, 13, 22, 3, .3, .8, 'b_marble', -1);
    m.cyl('b_marble', 0, 0, 0, 15, 15, .9, 28);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; if (i === 3 || i === 4) continue; column(m, Math.cos(a) * 12, .9, Math.sin(a) * 12, .85, 11, 'b_marble', { capMat: 'gold', seg: 12 }); }
    m.cyl('b_marble', 0, 12.5, 0, 14, 14, 1.4, 28);
    m.dome('r_clay', 0, 13.9, 0, 13, 9, 24, 8);
    m.resetTint();
    // stained glass window slabs between the back columns
    for (let i = 7; i < 12; i++) {
      const a = (i + .5) / 14 * TAU, x = Math.cos(a) * 12, z = Math.sin(a) * 12;
      d.push().translate(x, 1, z).rotY(90 - a * 180 / Math.PI);
      d.quad('stained_glass', [-2.5, 0, 0], [2.5, 0, 0], [2.5, 11, 0], [-2.5, 11, 0], { uv: [[0, 1], [1, 1], [1, 0], [0, 0]] });
      d.quad('stained_glass', [2.5, 0, -.05], [-2.5, 0, -.05], [-2.5, 11, -.05], [2.5, 11, -.05], { uv: [[1, 1], [0, 1], [0, 0], [1, 0]] });
      d.pop();
    }
    d.disc('water_pool_teal', 0, .35, 22, 16, 28);
    m.tint(1, .95, .9); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; m.box('b_marble', Math.cos(a) * 16.3, 0, 22 + Math.sin(a) * 16.3, 2.3, .55, 1); } m.resetTint();
    flowerBed(d, -18, .1, 2, 8, 10, ['flower_pink', 'flower_red', 'flower_white'], 70);
    flowerBed(d, 18, .1, 2, 8, 10, ['flower_pink', 'flower_red', 'flower_white'], 70);
    cypressProp(d, -26, 0, -6, 1.6); cypressProp(d, 26, 0, -6, 1.6);
    light(fx, 0, 7, 3, '#ffe0a0', 18, 1.6);
  },
  // IMG_9524: fountain terrace overlooking the valley
  rose_garden(m, d, fx) {
    m.tint(1, .92, .78).box('b_floor', 0, 0, 0, 70, .2, 100).resetTint();
    m.tint(.95, .9, .86);
    for (const [cx, cz, r] of [[0, 8, 9], [0, -18, 6]]) {
      m.lathe('b_marble', cx, .2, cz, [[r + .7, 0], [r + .7, .8], [r + .2, .8], [r, .4], [1.3, .4], [.8, 2.2], [2.6, 2.7], [.7, 2.9], [.6, 3.4], [1.5, 3.8], [.4, 4], [.28, 5]], 24);
      d.disc('water_pool_teal', cx, .85, cz, r + .1, 24);
      fx.push({ t: 'fountain', x: cx, y: 5.2, z: cz });
    }
    for (const s of [-1, 1]) { for (let z = -46; z <= 46; z += 3) { m.box('b_marble', s * 34, .2, z, .5, .3, 3); m.cyl('b_marble', s * 34, .5, z, .14, .1, .8, 6); m.box('b_marble', s * 34, 1.3, z, .6, .14, 3); } }
    m.resetTint();
    for (const [x, z] of [[-24, 30], [24, 30], [-24, -10], [24, -10], [-16, 44], [16, 44], [-26, 10], [26, 10], [-22, -34], [22, -34]]) {
      flowerBed(d, x, .2, z, 9, 6, ['flower_pink', 'flower_red', 'flower_white', 'flower_yellow', 'flower_violet'], 110);
    }
    m.tint(1, .95, .9);
    tower(m, d, 42, 0, -38, 5, 20, { mat: 'b_whitestone', roof: 'cone', roofMat: 'r_clay', roofH: 12, win: 'window_dark' });
    m.resetTint();
    for (let i = 0; i < 6; i++) cypressProp(d, (i % 2 ? 1 : -1) * 30, .2, -40 + i * 16, 1.3);
  },
  // IMG_9523: garden of roses overgrowing a thorn gate
  thorn_court(m, d, fx) {
    m.tint(.4, .38, .3).box('b_oldstone', 0, 0, -10, 32, 8, 2).resetTint();
    archway(m, 0, 0, -10, 7, 5, 3, 'b_oldstone', { t: 1 });
    for (let i = 0; i < 18; i++) {
      const pts = []; let x = rnd(-24, 24), z = rnd(-14, 18), y = 0;
      for (let k = 0; k < 9; k++) { pts.push({ p: [x, y, z], r: .1 }); x += rnd(-1.6, 1.6); y += rnd(.3, 1.2); z += rnd(-1.6, 1.6); }
      m.tube('bark_dead', pts, 4);
      for (const q of pts) for (let t = 0; t < 2; t++) m.cyl('bark_dead', q.p[0] + rnd(-.1, .1), q.p[1], q.p[2] + rnd(-.1, .1), .05, 0, .4, 3, { top: false });
    }
    flowerBed(d, 0, 0, 2, 44, 34, ['rose_pink', 'rose_red'], 170);
  },
  salt_marker(m, d, fx) {
    for (let i = 0; i < 14; i++) m.tint(1, .96, .96).rock('rock_a', rnd(-14, 14), 0, rnd(-14, 14), rnd(.7, 2.2), n3, .5, 2).resetTint();
    for (let i = 0; i < 4; i++) { m.cyl('bark_dead', 16, 0, -10 + i * 7, .2, .1, 4, 5); d.sphere('flower_pink', 16 + rnd(-1, 1), 5, -10 + i * 7, 2, 8); }
  },
  // IMG_9513/14: spires of quartz, arcades of white stone, a pond of crystal
  crystal_palace(m, d, fx) {
    m.tint(1, .97, .92);
    m.box('b_marble', 0, 0, 0, 70, 1, 60);
    for (const x of [-22, -7, 7, 22]) archway(m, x, 1, 30, 9, 8, 4, 'b_marble', { t: 1.4 });
    m.box('b_marble', 0, 14, 30, 58, 6, 4);
    m.resetTint();
    shardSpire(m, 0, 0, -6, 12, 120); shardSpire(m, -22, 0, -2, 7, 78); shardSpire(m, 22, 0, -3, 7.4, 86);
    shardSpire(m, -38, 0, 8, 4.6, 54); shardSpire(m, 38, 0, 8, 4.6, 48); shardSpire(m, -10, 0, 14, 4, 44); shardSpire(m, 12, 0, 14, 3.4, 52);
    for (let i = 0; i < 24; i++) { const a = rnd(TAU), r = rnd(8, 34); shardSpire(m, Math.cos(a) * r, 0, Math.sin(a) * r * .8, rnd(1, 2.6), rnd(10, 30), 'crystal', rnd(-8, 8)); }
    light(fx, 0, 30, 34, '#ffe8ff', 40, 2);
    // crystals in the pond before the gate (IMG_9514)
    for (let i = 0; i < 7; i++) shardSpire(m, rnd(-16, 16), -1, 70 + rnd(-12, 12), rnd(.7, 1.6), rnd(4, 11), 'crystal', rnd(-12, 12));
    d.disc('water_pool_teal', 0, .05, 70, 26, 28);
  },
  // IMG_9515: the singing pillar
  crystal_pillar(m, d, fx) {
    m.lathe('gold', 0, 0, 0, [[2.4, 0], [1.8, .9], [1.4, 1.2]], 14);
    d.cyl('opal_pillar', 0, 1.2, 0, 1.3, 1.3, 11, 18, {});
    m.lathe('gold', 0, 11.7, 0, [[1.4, .4], [2.2, 1.6], [2.8, 2.2], [1.4, 3], [.3, 3.2]], 14);
    for (let i = 0; i < 90; i++) { const a = rnd(TAU), r = rnd(1, 3.2); d.sphere(pick(['flower_pink', 'flower_white']), Math.cos(a) * r, 15 + rnd(2.4), Math.sin(a) * r, rnd(.3, .6), 6); }
    m.box('b_marble', 0, 0, 0, 13, .3, 13);
    light(fx, 0, 6, 0, '#ffe0f8', 16, 1.8);
    flowerBed(d, 6, .3, 6, 10, 10, ['flower_pink', 'flower_white', 'flower_blue'], 70);
  },
  // IMG_9518: a small snowfall that never leaves this glade
  snow_glade(m, d, fx) {
    m.tint(1, 1, 1.05).box('t_snow_m', 0, 0, 0, 44, .22, 44).resetTint();
    for (let i = 0; i < 8; i++) { const a = rnd(TAU), r = rnd(10, 20); m.rock('t_snow_m', Math.cos(a) * r, 0, Math.sin(a) * r, rnd(1.2, 2.6), n3, .5, 2); }
    for (let i = 0; i < 16; i++) d.sphere('rose_pink', rnd(-16, 16), rnd(.3, 1.2), rnd(-16, 16), .28, 6);
    fx.push({ t: 'snow', x: 0, y: 16, z: 0, s: 30 });
  },
  // IMG_9519: white gothic city above the clouds
  cloud_city(m, d, fx) {
    m.tint(1, .96, .9);
    m.box('b_marble', 0, 0, 0, 76, 1.2, 76);
    for (let i = 0; i < 26; i++) {
      const a = rnd(TAU), r = rnd(0, 34), h = (50 - r) * rnd(.9, 1.5) + 12;
      whiteSpire(m, d, Math.cos(a) * r, 1, Math.sin(a) * r, rnd(2.4, 5), h);
    }
    whiteSpire(m, d, 0, 1, 0, 11, 120);
    m.resetTint();
    // the great stair down the mountain
    m.tint(.95, .9, .82);
    for (let i = 0; i < 90; i++) m.box('b_marble', 0, -i * .9, 38 + i * 1.8, 12, .9, 1.9);
    m.resetTint();
    for (let i = 0; i < 40; i++) fx.push({ t: 'cloud', x: rnd(-70, 70), y: rnd(-60, -15), z: rnd(-70, 150), s: rnd(10, 26) });
  },
  // IMG_9520: the sword, the stone
  sword_stone(m, d, fx) {
    m.rock('rock_a', 0, 0, 0, 7, n3, .6, 3);
    m.rock('rock_a', -6, 0, 4, 3, n3, .7, 2);
    m.push().translate(1, 4.4, -1).rotZ(4);
    m.tint(.7, .75, .9).box('steel', 0, 0, 0, .46, 10, .1).resetTint();
    m.pyramid('steel', 0, 10, 0, .46, .1, .9);
    m.box('gold', 0, 10.6, 0, 2.6, .34, .34);
    m.cyl('c_leather', 0, 10.9, 0, .15, .13, 1.8, 8);
    m.sphere('gold', 0, 12.9, 0, .32, 8);
    m.pop();
  },
  meteor_camp(m, d, fx) {
    for (let i = 0; i < 6; i++) { const a = rnd(TAU), r = rnd(7, 20); m.rock('rock_dark', Math.cos(a) * r, 0, Math.sin(a) * r, rnd(1.6, 4), n3, .8, 2); d.sphere('glow_blue', Math.cos(a) * r, 2, Math.sin(a) * r, .2, 6); }
    fire(fx, 0, .3, 8, 1, 'blue');
    light(fx, 0, 3, 8, '#5080ff', 20, 2);
    fx.push({ t: 'meteors', x: 0, y: 100, z: 0 });
  },
  // IMG_9525: patterned carpet laid on bare rock
  carpet_altar(m, d, fx) {
    d.quad('carpet', [-9, .06, 8], [9, .06, 8], [9, .06, -8], [-9, .06, -8], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], n: [0, 1, 0] });
    m.tint(.75, .68, .5);
    for (const s of [-1, 1]) m.rock('rock_a', s * 13, 3, -8, 8, n3, 1.4, 2);
    m.resetTint();
  },
  // IMG_9526/28: a jewelled city of lit needles around still water
  lantern_city(m, d, fx) {
    for (let i = 0; i < 44; i++) {
      const a = rnd(TAU), r = rnd(120, 330), h = rnd(20, 90), x = Math.cos(a) * r, z = Math.sin(a) * r, rr = h * .09;
      m.lathe('rock_dark', x, -2, z, [[rr, 0], [rr * .5, h * .4], [.05, h]], 7);
      for (let k = 0; k < h * 2.4; k++) {
        const t = rnd(1), y = t * t * h, ang = rnd(TAU), q = (1 - Math.sqrt(t)) * rr + .05;
        d.box(pick(['glow_gold', 'glow_gold', 'glow_blue', 'glow_violet']), x + Math.cos(ang) * q, y, z + Math.sin(ang) * q, .4, .7, .4);
      }
    }
    light(fx, 0, 20, 0, '#ffc060', 60, 1.5);
  },
  burnt_ring(m, d, fx) {
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; m.cyl('bark_dead', Math.cos(a) * 22, 0, Math.sin(a) * 22, .3, .05, rnd(2, 5), 5); fire(fx, Math.cos(a) * 18, .4, Math.sin(a) * 18, 2, 'orange'); }
    light(fx, 0, 4, 0, '#ff4010', 32, 3);
  },
  wyrm_arena(m, d, fx) {
    for (let i = 0; i < 16; i++) { if (i === 4) continue; const a = i / 16 * TAU; m.rock('rock_dark', Math.cos(a) * 44, 2, Math.sin(a) * 44, rnd(4, 9), n3, 1.3, 2); }
    m.tint(.5, .1, .15); for (let i = 0; i < 30; i++) { const a = rnd(TAU), r = rnd(30, 42); m.rock('rock_dark', Math.cos(a) * r, 0, Math.sin(a) * r, rnd(.5, 1.5), n3, .7, 1); } m.resetTint();
  },
  // IMG_9537: cumulus mountain under the beam
  cloud_mound(m, d, fx) {
    m.tint(.85, .78, .55);
    for (let i = 0; i < 6; i++) { m.rock('rock_a', rnd(-14, 14), 16 + i * 7, -40, 26 - i * 3, n3, .9, 2); }
    m.resetTint();
    tower(m, d, -46, 0, -22, 8, 60, { mat: 'b_sandstone', roof: 'cone', roofH: 20, roofMat: 'b_sandstone', win: 'window_warm' });
    for (let i = 0; i < 18; i++) { const a = rnd(TAU), r = rnd(0, 30); tower(m, d, -46 + Math.cos(a) * r, 0, -22 + Math.sin(a) * r, rnd(1.5, 3), rnd(14, 40), { mat: 'b_sandstone', roof: 'cone', roofMat: 'b_sandstone', roofH: 6, win: 'window_warm', windows: 1 }); }
    for (let i = 0; i < 30; i++) fx.push({ t: 'cloud', x: rnd(-40, 40), y: rnd(40, 90), z: rnd(-70, -20), s: rnd(16, 34) });
    light(fx, 0, 40, -30, '#fff0c0', 80, 2);
  },
  // Hearthcross, the crossroads town
  hearth_town(m, d, fx) {
    m.tint(.75, .7, .6).box('b_cobble', 0, 0, 0, 50, .14, 50).resetTint();
    for (const [x, z, r] of [[-30, -18, 12], [30, -22, -14], [-34, 14, 80], [34, 18, -80], [-12, -34, 4], [14, -36, -6], [-24, 34, 150], [20, 36, 200]]) house(m, d, x, 0, z, rnd(9, 13), rnd(8, 10), rnd(4, 6), { mat: 'b_plaster', roof: 'r_thatch', timber: 'w_dark', chimney: true, rot: r, roofH: 4.4, win: 'window_warm' });
    m.lathe('b_cobble', 0, 0, 0, [[2.4, 0], [2.4, 1], [2, 1], [1.9, .3]], 18);
    for (const s of [-1, 1]) m.box('w_dark', s * 1.9, 1, 0, .2, 2.4, .2);
    m.box('w_dark', 0, 3.4, 0, 4.4, .2, .3); m.gable('r_thatch', 'w_dark', 0, 3.6, 0, 3, 2, 1, .2);
    // forge
    m.box('b_oldstone', -18, 0, 12, 3, 1.2, 2); fire(fx, -18, 1.2, 12, .8, 'orange'); light(fx, -18, 2, 12, '#ff8030', 12, 1.6);
    for (const [x, z] of [[-14, 14], [14, 14], [-14, -14], [14, -14]]) lamp(m, d, fx, x, .1, z, 3.8);
    m.box('w_dark', 0, 0, 22, .3, 3, .3);
    for (const [ang, y] of [[20, 2.6], [120, 2.2], [240, 1.8]]) { m.push().translate(0, y, 22).rotY(ang); m.box('w_planks', 1, 0, 0, 2, .3, .08); m.pop(); }
  },
  // IMG_9548: rose-roofed castle on the spur
  castle_rose(m, d, fx) { castle(m, d, fx, { size: 30, wallH: 11, keepH: 22, mat: 'b_sandstone', tint: [1, .86, .72], roofMat: 'r_clay', win: 'window_dark', flag: 'banner_red', bannerMat: 'banner_red', spireK: 3.6 }); },
  // IMG_9549: grey stone towers with dark cones
  castle_stone(m, d, fx) { castle(m, d, fx, { size: 34, wallH: 13, keepH: 28, mat: 'b_castlebrick', tint: [.9, .8, .72], roofMat: 'r_slate', win: 'window_dark', flag: 'banner_blue', spireK: 3.2 }); },
  // IMG_9550: gold palace and bridge at the head of the river
  golden_palace(m, d, fx) {
    m.tint(.95, .82, .4);
    m.box('b_sandstone', 0, 0, 0, 90, 8, 56);
    for (let i = 0; i < 9; i++) archway(m, -40 + i * 10, 0, 28.5, 6, 3.4, 1.4, 'b_sandstone', { t: 1 });
    for (const [x, z, r, h] of [[0, -6, 11, 52], [-30, -8, 7, 40], [30, -8, 7, 40], [-44, 18, 4, 24], [44, 18, 4, 24]]) {
      tower(m, d, x, 8, z, r, h, { mat: 'b_sandstone', roof: 'dome', roofMat: 'gold', win: 'window_warm', domeH: 1.6 });
    }
    m.box('b_sandstone', 0, 8, -2, 40, 18, 28);
    m.gable('gold', 'b_sandstone', 0, 26, -2, 40, 28, 10, .5);
    m.resetTint();
    m.tint(.9, .85, .7);
    for (let i = 0; i < 6; i++) archway(m, -30 + i * 12, -8, 90, 8, 5, 5, 'b_sandstone', { t: 2 });
    m.box('b_sandstone', 0, 1, 90, 74, 1, 5);
    m.resetTint();
  },
  // IMG_9551/52: castle grown from the top of a crag
  crag_castle(m, d, fx) {
    m.tint(.7, .64, .56);
    for (const [x, z, r, h] of [[0, 0, 7, 40], [-14, 8, 4, 28], [14, 4, 4.4, 30], [-8, -14, 4, 34], [10, -14, 3.4, 26], [0, 18, 3, 20]]) tower(m, d, x, 0, z, r, h, { mat: 'b_oldstone', roof: 'cone', roofH: r * 3.4, win: 'window_warm' });
    wall(m, d, -14, 8, 0, 18, 11, 2, { mat: 'b_oldstone' }); wall(m, d, 14, 4, 0, 18, 11, 2, { mat: 'b_oldstone' });
    m.box('b_oldstone', 0, 0, 0, 22, 18, 22);
    m.gable('r_slate', 'b_oldstone', 0, 18, 0, 22, 22, 8, .5);
    m.resetTint();
    for (let i = 0; i < 14; i++) m.tint(.8, .72, .6).rock('rock_a', rnd(-30, 30), -14 + rnd(6), rnd(-30, 30), rnd(8, 14), n3, .9, 2).resetTint();
  },
  wyvern_nest(m, d, fx) {
    for (let i = 0; i < 20; i++) { if (i === 5) continue; const a = i / 20 * TAU; m.rock('rock_dark', Math.cos(a) * 33, 1, Math.sin(a) * 33, rnd(3, 6), n3, 1.1, 2); }
    for (let i = 0; i < 40; i++) { const a = rnd(TAU), r = rnd(6, 13); m.tube('bark_dead', [{ p: [Math.cos(a) * r, .3, Math.sin(a) * r], r: .14 }, { p: [Math.cos(a + 1) * r, .6, Math.sin(a + 1) * r], r: .08 }], 4); }
    for (let i = 0; i < 3; i++) m.sphere('egg', rnd(-3, 3), .9, rnd(-3, 3), 1, 10, 1.3);
  },
};

function star(m, d, fx, x, y, z) {
  m.cyl('iron_black', x, y - 1, z, .12, .08, 3.8, 6);
  const c = 4.2, pts = 5, R1 = 1.15, R2 = .44, dp = .26;
  for (let i = 0; i < pts * 2; i++) {
    const a0 = i / (pts * 2) * TAU + 1.57, a1 = (i + 1) / (pts * 2) * TAU + 1.57, r0 = i % 2 ? R2 : R1, r1 = i % 2 ? R1 : R2;
    const P = [x + Math.cos(a0) * r0, y + c + Math.sin(a0) * r0, z], Q = [x + Math.cos(a1) * r1, y + c + Math.sin(a1) * r1, z];
    d.tri('star_glow', [x, y + c, z + dp], P, Q); d.tri('star_glow', [x, y + c, z - dp], Q, P);
  }
  if (Math.abs(z) % 90 < 30) light(fx, x, y + c, z, '#ff9020', 14, 2);
}
