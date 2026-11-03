// The ten historical eras, IMG_8887 to IMG_8896.
import { TAU, n3, rnd, pick, light, fire, smoke, wall, winPlate, tower, flag, banner, column, stairs, archway, arcade, house, castle, waterfall, barrel, crate, lamp, table, bench, statue, rockPile, cypressProp } from './kit_base.mjs';
import { GALLEON } from './kit_dark.mjs';

function urn(m, d, x, y, z, s = 1, flowers = 'flower_red') {
  m.lathe('b_marble', x, y, z, [[.28 * s, 0], [.2 * s, .12 * s], [.3 * s, .3 * s], [.46 * s, .62 * s], [.38 * s, .8 * s]], 10);
  for (let i = 0; i < 7; i++) d.sphere(flowers, x + rnd(-.3, .3) * s, y + .95 * s + rnd(.1) * s, z + rnd(-.3, .3) * s, .17 * s, 6);
}
function balustrade(m, x0, z0, x1, z1, y, mat = 'b_marble') {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / .55), a = Math.atan2(x1 - x0, z1 - z0) * 180 / Math.PI;
  m.push().translate((x0 + x1) / 2, y, (z0 + z1) / 2).rotY(a);
  m.box(mat, 0, 0, 0, .34, .12, L); m.box(mat, 0, .8, 0, .36, .12, L);
  for (let i = 0; i < n; i++) m.lathe(mat, 0, .12, -L / 2 + (i + .5) * L / n, [[.06, 0], [.13, .25], [.06, .68]], 6);
  m.pop();
}
function stall(m, d, x, z, rot, cloth) {
  m.push().translate(x, 0, z).rotY(rot); d.push().translate(x, 0, z).rotY(rot);
  table(m, 0, 0, 0, 3, 1.3, .85, 'w_planks');
  for (const a of [-1.5, 1.5]) { m.box('w_dark', a, 0, -.9, .08, 2.6, .08); m.box('w_dark', a, 0, .9, .08, 2, .08); }
  d.quad(cloth, [-1.8, 2, 1.3], [1.8, 2, 1.3], [1.8, 2.7, -1], [-1.8, 2.7, -1], { uvs: 1 });
  for (let i = 0; i < 8; i++) d.sphere(pick(['apple_red', 'fruit_orange', 'fruit_green']), rnd(-1.2, 1.2), .95, rnd(-.4, .4), .13, 6);
  m.pop(); d.pop();
}
function pediment(m, mat, x, y, z, w, dp, h) {
  m.gable(mat, mat, x, y, z, w, dp, h, .35);
}
function people(fx, list) { for (const p of list) fx.push({ t: 'crowd', ...p }); }

export const AGES = {
  // IMG_8887: stairs, statues, urns, temple on the rock, white town by the sea
  greek_acropolis(m, d, fx) {
    const W = 26, L = 54, mat = 'b_marble', st = 5;
    m.tint(1, .96, .86);
    for (let i = 0; i < 4; i++) m.box(mat, 0, i * .45, -10, W + 8 - i * 1.6, .45, L + 8 - i * 1.6);
    const base = 1.8;
    for (let i = 0; i < 8; i++) {
      for (const z of [-L / 2 + 2 - 10, L / 2 - 2 - 10]) column(m, -W / 2 + 1.8 + i * (W - 3.6) / 7, base, z, .95, 11, mat, { seg: 14 });
    }
    for (let i = 1; i < 16; i++) for (const x of [-W / 2 + 1.8, W / 2 - 1.8]) column(m, x, base, -L / 2 + 2 - 10 + i * (L - 4) / 16, .95, 11, mat, { seg: 14 });
    m.box(mat, 0, base + 11.4, -10, W + 1, 1.5, L + 1);
    m.tint(.95, .9, .78);
    pediment(m, 'b_whitestone', 0, base + 12.9, -10, W + .6, L + .6, 4.4);
    m.tint(1, .96, .86);
    m.box('b_whitestone', 0, base, -10, W - 9, 10.8, L - 12);
    for (let k = 0; k < 3; k++) { // frieze of triglyphs on the front
      m.box('b_marble', -8 + k * 8, base + 11.5, L / 2 - 9.4, 1.4, 1.3, .3);
    }
    m.resetTint();
    // grand stair down the hill front
    m.tint(.96, .9, .76);
    for (let i = 0; i < 22; i++) m.box('b_blocks', 0, -i * .46, 22 + i * .95, 22, .46, 1.05);
    m.resetTint();
    balustrade(m, -11.4, 18, -11.4, 42, 0); balustrade(m, 11.4, 18, 11.4, 42, 0);
    for (const s of [-1, 1]) { statue(m, s * 14.5, 0, 22, 2.4, 'b_marble', { raise: s > 0 }); urn(m, d, s * 13, 0, 32, 1.4); urn(m, d, s * 13, 0, 12, 1.4); }
    cypressProp(d, -22, 0, 6, 1.4); cypressProp(d, 24, 0, 2, 1.5); cypressProp(d, -24, 0, 20, 1.2); cypressProp(d, 22, 0, 16, 1.3);
    // white houses down the seaward slope
    for (let i = 0; i < 16; i++) house(m, d, -36 - rnd(14), -10 - rnd(24), rnd(-30, 56), rnd(5, 8), rnd(5, 7), rnd(3, 5), { mat: 'b_stucco', roof: 'r_clay', rot: rnd(4) * 90 | 0, roofH: 1.5, win: 'window_dark' });
  },
  // IMG_8889: colosseum, triumphal arch, red banners, market, aqueduct
  rome_forum(m, d, fx) {
    const cx = 0, cz = -76, Rx = 62, bays = 40, tiers = 4, mat = 'b_sandstone', bh = 8.4;
    m.tint(1, .92, .78);
    for (let t = 0; t < tiers; t++) {
      for (let i = 0; i < bays; i++) {
        const a = i / bays * TAU, deg = -a * 180 / Math.PI;
        const ring = i % bays;
        m.push().translate(cx + Math.cos(a) * Rx, t * bh, cz + Math.sin(a) * Rx * .84).rotY(deg + 90);
        const hideTop = t === 3;
        if (hideTop) { m.box(mat, 0, 0, 0, Rx * .17, bh * .7, 3); for (let w = 0; w < 1; w++) { d.box('window_dark', 0, 2, 1.55, 1.4, 1.8, .05); } }
        else archway(m, 0, 0, 0, 4.2, 3.2, 3.4, mat, { t: (Rx * TAU / bays - 4.2) / 2, seg: 6 });
        if (!hideTop) m.box(mat, 0, 5.6, 0, Rx * .17, bh - 5.6, 3.4);
        m.box(mat, 0, bh - .22, 1.8, Rx * .17, .44, .5);
        m.pop();
      }
    }
    m.lathe(mat, cx, 0, cz, [[Rx * .8, 0], [Rx * .55, 10], [Rx * .4, 20]], 28);
    m.resetTint();
    // plaza
    m.tint(.95, .88, .78).box('b_floor', 0, 0, 40, 92, .2, 104).resetTint();
    // triumphal arch
    m.tint(1, .95, .85);
    m.push().translate(22, 0, 60).rotY(-30);
    m.box('b_marble', -8, 0, 0, 5, 12, 5); m.box('b_marble', 8, 0, 0, 5, 12, 5);
    archway(m, 0, 0, 0, 11, 7, 5, 'b_marble', { t: 0 });
    m.box('b_marble', 0, 12, 0, 22, 4, 5.4);
    for (const x of [-9, -6.6, 6.6, 9]) column(m, x, 0, 2.8, .36, 11.4, 'b_marble');
    statue(m, 0, 16, 0, 2, 'b_marble', { raise: true, plinth: 'b_marble' });
    m.pop();
    m.resetTint();
    // colonnade with red banners
    for (let i = 0; i < 11; i++) {
      const z = -6 + i * 9;
      column(m, -30, .2, z, 1.1, 13, 'b_marble', { capMat: 'gold' });
      if (i % 2 === 0) banner(d, -30, 12.4, z + 1.3, 2.2, 8, 'banner_roman');
      statue(m, 32, .2, z, 1.1, 'b_marble');
    }
    m.box('b_marble', -30, 13.8, 39, 3.4, 1.4, 96);
    // market stalls and crowd
    for (let i = 0; i < 8; i++) stall(m, d, 6 + (i % 2) * 12, 28 + i * 7, 90 * (i % 2 ? 1 : -1), pick(['awning_red', 'awning_cream']));
    urn(m, d, -24, .2, 72, 1.8); urn(m, d, -24, .2, 30, 1.8);
    for (let i = 0; i < 26; i++) people(fx, [{ x: rnd(-22, 24), y: .2, z: rnd(6, 88), k: 'roman' }]);
    // aqueduct marching off
    m.tint(1, .92, .78);
    m.push().translate(92, 0, -30).rotY(0);
    arcade(m, 0, -80, 80, 12, 8, 14, 3, mat, { x: 0 });
    m.box(mat, 0, 22, 0, 4, 2, 164);
    m.pop();
    m.resetTint();
    for (let i = 0; i < 8; i++) cypressProp(d, -40 + rnd(-6, 6), .2, -10 + i * 13, 1.4);
    // fountain
    m.lathe('b_marble', -4, .2, 86, [[6, 0], [6, .7], [5.6, .7], [5.5, .4], [1, .4], [.6, 2.4], [1.8, 3], [.5, 3.2], [.3, 4.4]], 22);
    d.disc('water_pool', -4, .7, 86, 5.5, 24);
  },
  // IMG_8890: Duomo above terracotta roofs, cobbled lane with awnings and easels
  florence_city(m, d, fx) {
    const X = 10, Z = -66;
    const base = 'b_whitestone';
    m.tint(1, .95, .84);
    m.push().translate(X, 0, Z);
    m.box(base, 0, 0, 34, 26, 22, 48);
    m.gable('r_clay', base, 0, 22, 34, 26, 48, 7, .4);
    m.lathe(base, 0, 0, 0, [[22, 0], [22, 18], [18, 22], [17, 34]], 8);
    for (const a of [0, 120, 240]) { m.push().rotY(a); m.dome('r_clay', 21, 18, 0, 8, 7, 12, 6); m.pop(); }
    m.tint(.85, .35, .18);
    const dome = []; for (let i = 0; i <= 12; i++) { const t = i / 12; dome.push([17.2 * Math.pow(Math.cos(t * Math.PI / 2), .8) + .05, 34 + Math.pow(Math.sin(t * Math.PI / 2), .85) * 30]); }
    m.lathe('r_clay', 0, 0, 0, dome, 8);
    m.tint(1, .97, .9);
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) / 8 * TAU, pts = [];
      for (let k = 0; k < dome.length; k++) pts.push({ p: [Math.cos(a) * (dome[k][0] + .1), dome[k][1], Math.sin(a) * (dome[k][0] + .1)], r: .32 });
      m.tube('b_marble', pts, 5);
    }
    column(m, 0, 63, 0, 1.2, 6, 'b_marble');
    m.cyl('b_marble', 0, 69, 0, 1, 0, 6, 10, { top: false });
    d.sphere('gold', 0, 75, 0, .5, 8);
    // round windows in the drum
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; d.push().translate(Math.cos(a) * 17.2, 28, Math.sin(a) * 17.2).rotY(90 - a * 180 / Math.PI); d.cyl('window_dark', 0, 0, 0, 2, 2, .02, 12, { top: false }); d.pop(); }
    m.pop();
    // campanile
    m.tint(1, .95, .85);
    m.box(base, X + 22, 0, Z + 54, 9, 58, 9);
    m.box('b_marble', X + 22, 58, Z + 54, 11, 1, 11);
    m.resetTint();
    // roofs
    for (let i = 0; i < 70; i++) {
      const a = rnd(TAU), r = rnd(46, 112), x = Math.cos(a) * r + X, z = Math.sin(a) * r + Z + 30;
      if (Math.abs(x) < 8 && z > 0) continue;
      house(m, d, x, 0, z, rnd(7, 11), rnd(7, 10), rnd(6, 13), { mat: pick(['b_plaster', 'b_stucco', 'b_sandstone']), roof: 'r_clay', rot: rnd(4) * 90 | 0, roofH: 2.2, win: 'window_dark', door: false, over: .7 });
    }
    // the lane
    m.tint(.9, .8, .68).box('b_cobble', 0, 0, 56, 12, .1, 96).resetTint();
    for (let i = 0; i < 6; i++) {
      for (const s of [-1, 1]) {
        house(m, d, s * 11, 0, 16 + i * 13, 9, 12, 9 + (i * 3) % 4, { mat: pick(['b_plaster', 'b_sandstone']), roof: 'r_clay', rot: s * -90, roofH: 2, win: 'window_dark', over: .7 });
        if (i % 2) banner(d, s * 6.3, 7, 14 + i * 13, 1.2, 4, 'banner_blue_fleur', { rod: false });
      }
    }
    for (let i = 0; i < 4; i++) stall(m, d, -4.2, 22 + i * 16, 90, 'awning_cream');
    for (const z of [30, 62]) lamp(m, d, fx, 5, .1, z, 4.2);
    // easels with landscapes (the artist's stall)
    for (let i = 0; i < 3; i++) {
      const z = 42 + i * 2.4;
      m.tube('w_planks', [{ p: [4, 0, z], r: .03 }, { p: [4.1, 1.8, z], r: .03 }], 4);
      d.quad('painting', [4.2, .9, z - .55], [4.2, .9, z + .55], [4.2, 1.8, z + .55], [4.2, 1.8, z - .55], { uv: [[0, 1], [1, 1], [1, 0], [0, 0]] });
    }
    for (let i = 0; i < 12; i++) cypressProp(d, rnd(-120, 120), 0, rnd(-120, 120), rnd(1.1, 1.8));
    for (let i = 0; i < 12; i++) people(fx, [{ x: rnd(-4, 4), y: .1, z: rnd(14, 92), k: 'florentine' }]);
  },
  // IMG_8888: castle on the cliff, tall viaduct, falls
  medieval_valley(m, d, fx) {
    castle(m, d, fx, { size: 38, wallH: 13, keepH: 26, mat: 'b_blocks', roofMat: 'r_slate', tint: [1, .93, .78], bannerMat: 'banner_blue_fleur', flag: 'banner_blue', win: 'window_dark', spireK: 4.5 });
    m.tint(.85, .78, .62);
    m.push().translate(0, -60, 110).rotY(0);
    arcade(m, 0, -60, 60, 5, 15, 40, 8, 'b_blocks', { x: 0 });
    m.box('b_blocks', 0, 60, 0, 11, 2, 126);
    m.pop();
    m.box('b_blocks', 0, -1, 56, 11, 1.2, 22);
    m.resetTint();
    for (const x of [-5.4, 5.4]) for (let z = 58; z < 164; z += 3) m.box('b_blocks', x, 2, z, .6, 1, 1.5);
    waterfall(d, -56, 0, -80, 60, 12, .3);
    waterfall(d, 60, -8, -70, 40, 9, .3);
    for (let i = 0; i < 10; i++) house(m, d, rnd(-50, 50), rnd(-70, -60), rnd(90, 150), 8, 7, 4, { mat: 'b_plaster', roof: 'r_clay', timber: 'w_dark', rot: rnd(360), win: 'window_dark' });
  },
  // IMG_8894: dragon ship, shields, striped sail, longhouses on piles
  viking_port(m, d, fx) {
    m.tint(.8, .65, .45);
    m.box('w_planks', 0, -.6, -30, 46, .8, 10);
    for (let i = 0; i < 16; i++) m.cyl('w_dark', -22 + i * 3, -7, -26, .3, .28, 7, 7);
    m.resetTint();
    for (const [x, z, r] of [[-30, 10, 10], [0, 14, 0], [30, 8, -8], [-20, 40, 30], [22, 42, -24]]) {
      m.push().translate(x, 0, z).rotY(r);
      m.tint(.6, .46, .32).box('w_medieval', 0, 0, 0, 16, 4, 9).resetTint();
      m.tint(.62, .5, .38);
      m.gable('r_thatch', 'w_medieval', 0, 4, 0, 16, 9, 6, .8);
      m.resetTint();
      for (const k of [-1, 1]) m.tube('w_dark', [{ p: [k * 7.6, 3, 4.6], r: .16 }, { p: [k * 8.4, 9, 4.6], r: .1 }, { p: [k * 7, 11, 4.6], r: .05 }], 5);
      m.pop();
    }
    for (let i = 0; i < 6; i++) banner(d, -24 + i * 9, 6.4, -26, 1.2, 4, 'banner_viking');
    fire(fx, 0, .4, 28, 1.1, 'orange'); light(fx, 0, 2, 28, '#ff9040', 16, 1.6);
    longship(m, d, fx, 0, -3.5, -46);
    longship(m, d, fx, 34, -3.5, -48);
    longship(m, d, fx, -34, -3.5, -50);
    for (let i = 0; i < 8; i++) barrel(m, -18 + i * 5, 0, -27, 1.2);
  },
  // IMG_8893: galleon at the quay, town climbing the hill behind
  exploration_port(m, d, fx) {
    m.tint(.85, .72, .55).box('w_planks', 0, -.5, -22, 80, .7, 16).resetTint();
    for (let i = 0; i < 22; i++) m.cyl('w_dark', -40 + i * 4, -7, -14, .36, .36, 7, 8);
    d.push().translate(0, 0, 0);
    d.pop();
    m.push().translate(0, -3.6, -44).rotY(90); d.push().translate(0, -3.6, -44).rotY(90);
    GALLEON(m, d, fx, { hull: 'w_medieval', tintHull: [.7, .5, .3], sail: 'sail_fleur' });
    m.pop(); d.pop();
    for (let i = 0; i < 14; i++) { barrel(m, -30 + i * 4 + rnd(-1, 1), 0, -18 + rnd(-2, 2), 1.3); if (i % 3 === 0) crate(m, -28 + i * 4, 0, -24, 1.3); }
    for (let i = 0; i < 6; i++) { m.lathe('c_sack', -26 + i * 9, 0, -16, [[.5, 0], [.6, .3], [.5, .6]], 10); m.cyl('c_sack', -26 + i * 9, .45, -16, .7, .7, .08, 10); m.cyl('w_dark', -26 + i * 9, 0, -16, .22, .22, 1.4, 8); }
    for (let i = 0; i < 40; i++) {
      const x = rnd(-46, 46), z = rnd(0, 70);
      const hy = Math.round(z / 11) * 3, hw = rnd(6, 9), hd = rnd(6, 8);
      m.box('b_sandstone', x, 0, z + 8, hw + .6, hy + .2, hd + .6);      // terraces step up the hill
      house(m, d, x, hy, z + 8, hw, hd, rnd(5, 9), { mat: pick(['b_sandstone', 'b_stucco', 'b_plaster']), roof: 'r_clay', rot: (rnd(4) | 0) * 90, roofH: 2.4, win: 'window_dark', door: false });
    }
    tower(m, d, 36, 8, 34, 5, 22, { mat: 'b_sandstone', roof: 'cone', roofMat: 'r_clay', roofH: 10, win: 'window_dark', flag: 'banner_blue' });
    archway(m, 0, 0, 2, 7, 5, 4, 'b_sandstone', { t: 2 });
    m.box('b_sandstone', 0, 8.6, 2, 13, 4, 4);
    for (const x of [-10, 10]) lamp(m, d, fx, x, 0, -8, 4.4);
  },
  // IMG_8891: the steam train under the iron and glass roof
  victorian_station(m, d, fx) {
    const L = 120, W = 44, H = 22;
    // rails and bed run along z
    for (const x of [-7, 7]) rails(m, x, -130, 130);
    m.tint(.7, .68, .66);
    m.box('b_cobble', 0, 0, 0, 7, 1, L + 40);
    m.box('b_cobble', 15.5, 0, 0, 11, 1, L + 40);
    m.box('b_cobble', -15.5, 0, 0, 11, 1, L + 40);
    m.resetTint();
    // iron ribs and glass panes
    const ribs = 15;
    for (let i = 0; i <= ribs; i++) {
      const z = -L / 2 + i * L / ribs;
      const pts = [];
      for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; pts.push({ p: [Math.cos(a) * W / 2, 8 + Math.sin(a) * H, z], r: .32 }); }
      m.tube('iron_black', pts, 5);
      m.cyl('iron_black', -W / 2, 0, z, .5, .34, 8.2, 10);
      m.cyl('iron_black', W / 2, 0, z, .5, .34, 8.2, 10);
      if (i % 2) banner(d, -W / 2 + 2.8, 15, z, 2.2, 8, 'banner_victorian');
      if (i % 3 === 1) lamp(m, d, fx, W / 2 - 4, 1, z + 2, 4.2, '#ffc070', { light: i % 6 === 1 });
    }
    for (let i = 0; i < ribs; i++) for (let k = 0; k < 16; k++) {
      const a0 = Math.PI * k / 16, a1 = Math.PI * (k + 1) / 16, z0 = -L / 2 + i * L / ribs, z1 = z0 + L / ribs;
      const P = (a, z) => [Math.cos(a) * W / 2, 8 + Math.sin(a) * H, z];
      d.quad('glass_roof', P(a1, z0), P(a0, z0), P(a0, z1), P(a1, z1), { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] });
    }
    // end screen with big fan window ring
    for (const z of [-L / 2]) {
      const pts = []; for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; pts.push({ p: [Math.cos(a) * W * .36, 8 + Math.sin(a) * H * .72, z], r: .22 }); }
      m.tube('iron_black', pts, 5);
    }
    // clock tower and gothic front beyond
    m.tint(.72, .62, .55);
    m.box('b_brick', 30, 0, -70, 12, 44, 12);
    m.pyramid('r_slate', 30, 44, -70, 13, 13, 16);
    d.push().translate(30, 36, -63.9); d.rotX(90); d.cyl('clock_face', 0, 0, 0, 3.6, 3.6, .1, 22, {}); d.pop();
    castle(m, d, fx, { size: 22, wallH: 9, keepH: 14, mat: 'b_brick', roofMat: 'r_slate', tint: [.72, .62, .55], win: 'window_warm', spires: [[-40, -70, 4, 36], [-30, -74, 3, 30]] });
    m.resetTint();
    // locomotive with carriages
    locomotive(m, d, fx, 7, 1, 14);
    for (let i = 0; i < 5; i++) carriage(m, d, 7, 1, -12 - i * 17);
    for (let i = 0; i < 14; i++) people(fx, [{ x: rnd(12, 20), y: 1, z: rnd(-50, 50), k: 'victorian' }]);
    light(fx, 7, 8, 26, '#ffe0a0', 26, 2);
  },
  // IMG_8896: brick cathedral of industry, stacks, flywheels, iron bridges
  industrial_works(m, d, fx) {
    const mat = 'b_factory';
    for (const [x, z, w, dp, h] of [[-44, -40, 30, 44, 26], [44, -46, 34, 40, 30], [0, -80, 46, 30, 36], [-54, 40, 24, 32, 22], [50, 36, 26, 30, 20]]) {
      m.tint(.86, .55, .42);
      m.box(mat, x, 0, z, w, h, dp);
      m.gable('r_slate', mat, x, h, z, w, dp, 6, .5);
      m.resetTint();
      for (let i = 0; i < 5; i++) {
        d.push().translate(x, 0, z + dp / 2 + .03);
        for (let f = 0; f < 3; f++) winPlate(d, d, -w * .38 + i * w * .19, 4 + f * 7, 0, 2.2, 3.8, 'window_grid', { sill: mat, bars: false });
        d.pop();
      }
    }
    m.tint(.78, .46, .36);
    for (const [x, z, r, h] of [[-30, -74, 3.5, 66], [-16, -74, 3.2, 72], [16, -76, 3.4, 78], [30, -74, 3.2, 66], [60, -20, 3, 56], [-68, 0, 3, 52]]) {
      m.lathe('b_brick', x, 0, z, [[r * 1.4, 0], [r * 1.05, 6], [r * .72, h * .96], [r * .9, h]], 14);
      smoke(fx, x, h + 1, z, 3);
    }
    m.resetTint();
    // giant flywheel
    m.push().translate(-22, 12, 6).rotY(90);
    const wr = 11, pts = [];
    for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; pts.push({ p: [Math.cos(a) * wr, Math.sin(a) * wr, 0], r: .55 }); }
    m.tube('iron_black', pts, 6);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.tube('iron_black', [{ p: [0, 0, 0], r: .34 }, { p: [Math.cos(a) * wr, Math.sin(a) * wr, 0], r: .25 }], 5); }
    m.cyl('iron_black', 0, -1, 0, 1.6, 1.6, 2, 12);
    m.pop();
    // iron bridges at two heights
    for (const [z, y] of [[16, 10], [-8, 18]]) {
      m.box('iron_black', 0, y, z, 120, .8, 7);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 26; i++) { m.box('iron_black', -60 + i * 4.8, y + .8, z + s * 3.4, .25, 2.6, .25); }
        m.box('iron_black', 0, y + 3.4, z + s * 3.4, 120, .3, .3);
      }
      for (let k = 0; k < 5; k++) { archway(m, -48 + k * 24, 0, z, 16, y - 8, 4, 'iron_black', { t: 1.2, seg: 8 }); }
    }
    for (const x of [-7, 7]) rails(m, x, -130, 130, 'wood');
    // crane with crate
    m.box('iron_black', 34, 0, 8, 1.4, 28, 1.4);
    m.push().translate(34, 28, 8).rotY(-30); m.box('iron_black', -8, 0, 0, 26, 1, 1.2); m.cyl('iron', -20, -8, 0, .03, .03, 8, 4); crate(m, -20, -11, 0, 3); m.pop();
    for (let i = 0; i < 18; i++) { crate(m, rnd(-30, 30), 0, rnd(36, 64), rnd(1, 2.2)); barrel(m, rnd(-30, 30), 0, rnd(36, 64), 1.4); }
    // minecart string
    for (let i = 0; i < 6; i++) { m.box('w_dark', 7, 1, 40 - i * 7, 3.4, 2, 6); m.tint(.5, .4, .3).rock('rock_dark', 7, 3, 40 - i * 7, 1.5, n3, .7, 1).resetTint(); }
    for (let i = 0; i < 10; i++) people(fx, [{ x: rnd(-34, 34), y: 0, z: rnd(26, 70), k: 'worker' }]);
  },
  // IMG_8895: setback towers, gold fins, marquee of bulbs, rain slick street
  deco_city(m, d, fx) {
    m.tint(.32, .3, .3).box('b_floor', 0, 0, 0, 280, .12, 280).resetTint();
    const hero = (x, z, w, h) => {
      m.tint(1, .88, .66);
      let y = 0, W = w;
      for (let i = 0; i < 6; i++) {
        const H = h * [.34, .22, .16, .12, .1, .06][i];
        m.box('b_sandstone', x, y, z, W, H, W);
        for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) {
          m.box('gold', x + k * W * .18, y + 1, z + s * (W / 2 + .1), .4, H - 1.4, .3);
          m.box('gold', x + s * (W / 2 + .1), y + 1, z + k * W * .18, .3, H - 1.4, .4);
          if (k < 2) {
            d.box('window_warm', x + (k + .5) * W * .18, y + 2, z + s * (W / 2 + .05), W * .1, H - 3.5, .05);
            d.box('window_warm', x + s * (W / 2 + .05), y + 2, z + (k + .5) * W * .18, .05, H - 3.5, W * .1);
          }
        }
        y += H; W *= .78;
      }
      m.cyl('gold', x, y, z, W * .3, 0, h * .18, 8, { top: false });
      m.resetTint();
    };
    hero(-26, -60, 38, 190);
    hero(46, -76, 30, 150); hero(-74, -34, 26, 120); hero(84, -20, 24, 112); hero(16, -128, 34, 170); hero(-70, -110, 30, 136); hero(90, -110, 28, 124);
    // the theatre with the marquee (foreground of IMG_8895)
    m.tint(.75, .2, .15);
    m.box('b_redstone', -32, 0, 18, 30, 24, 30);
    m.resetTint();
    m.push().translate(-16.5, 8, 24).rotY(90);
    m.tint(.9, .75, .38);
    m.box('gold', 0, 0, 0, 16, 1, 6);
    m.pyramid('gold', 0, 1, 0, 16, 6, 2.6, 13, 2);
    m.resetTint();
    m.pop();
    for (let i = 0; i < 28; i++) { d.sphere('bulb', -14 + (i % 14 === 0 ? 0 : 0), 8.1, 16 + i * .6, .13, 6); d.sphere('bulb', -19.6, 8.1, 16 + i * .6, .13, 6); }
    light(fx, -15, 7, 24, '#ffd080', 22, 3.2);
    banner(d, -17.2, 20, 12, 2.4, 13, 'banner_deco'); banner(d, -17.2, 20, 36, 2.4, 13, 'banner_deco');
    // elevated iron viaduct down the avenue
    m.box('iron_black', 22, 15, -10, 8, 1, 200);
    for (let k = 0; k < 5; k++) { m.push().translate(22, 0, -80 + k * 36).rotY(90); archway(m, 0, 0, 0, 18, 7, 8, 'iron_black', { t: 1.4, seg: 8 }); m.pop(); }
    for (let i = 0; i < 10; i++) lamp(m, d, fx, i % 2 ? 11 : -11, .1, -50 + i * 12, 5.4, '#ffc070', { light: i % 3 === 0 });
    for (const [x, z, c] of [[-4, 32, 'car_red'], [5, 18, 'car_black'], [-4, -8, 'car_blue'], [5, -30, 'car_black']]) car(m, d, x, .1, z, c);
    for (let i = 0; i < 14; i++) people(fx, [{ x: rnd(-14, -9), y: .1, z: rnd(-50, 60), k: 'deco' }]);
    for (const [x, z] of [[14, 36], [-40, 60], [40, 44]]) { m.cyl('bark_oak', x, 0, z, .2, .15, 3.5, 6); d.sphere('leaf_solid', x, 5, z, 2.4, 8); }
    // reflective puddle strips
    d.box('wet_street', 0, .14, 0, 20, .01, 160, {});
  },
  // IMG_8892: red fort, carved balconies, gateway, bazaar
  south_asia_fort(m, d, fx) {
    const mat = 'b_redstone';
    m.tint(1, .62, .42);
    // terraced palace rising behind the gate
    for (let t = 0; t < 5; t++) {
      const w = 130 - t * 18, y = t * 20, z = -40 - t * 12;
      m.box(mat, 0, y, z, w, 20, 30);
      const n = Math.floor(w / 13);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + .5) * w / n;
        jharokha(m, d, x, y + 8 + (i % 2) * 3, z + 15.2);
      }
      for (let i = 0; i < n + 1; i += 2) chhatri(m, -w / 2 + i * w / n, y + 20, z + 12, 3.2 + (i % 4));
    }
    // gateway
    m.push().translate(0, 0, 10);
    m.box(mat, -16, 0, 0, 16, 32, 10); m.box(mat, 16, 0, 0, 16, 32, 10);
    archway(m, 0, 0, 0, 14, 10, 10, mat, { t: 1, seg: 10 });
    m.box(mat, 0, 17, 0, 18, 15, 10);
    for (const x of [-16, 16]) { tower(m, d, x * 1.5, 0, 2, 7, 30, { mat, roof: 'dome', roofMat: 'b_whitestone', win: null, domeH: 1.1 }); }
    m.pop();
    m.resetTint();
    banner(d, -12, 28, 15.2, 3.4, 14, 'banner_red'); banner(d, 12, 28, 15.2, 3.4, 14, 'banner_red');
    // ramparts
    m.tint(1, .62, .42);
    wall(m, d, -90, 5, -26, 8, 18, 5, { mat }); wall(m, d, 26, 8, 90, 5, 18, 5, { mat });
    m.resetTint();
    // the bazaar
    m.tint(.95, .78, .6).box('b_floor', 0, 0, 50, 70, .15, 70).resetTint();
    for (let i = 0; i < 14; i++) stall(m, d, (i % 2 ? 1 : -1) * rnd(10, 26), 24 + i * 4.5, rnd(360), pick(['awning_red', 'awning_teal', 'awning_cream']));
    for (let i = 0; i < 6; i++) { m.lathe('brass', rnd(-20, 20), .15, rnd(24, 70), [[.2, 0], [.5, .4], [.45, .8], [.2, 1.1], [.26, 1.3]], 10); }
    elephant(m, 16, .15, 40, -40);
    for (let i = 0; i < 16; i++) people(fx, [{ x: rnd(-20, 20), y: .15, z: rnd(22, 78), k: 'indian' }]);
    for (let i = 0; i < 6; i++) { const z = 22 + i * 10; d.quad('carpet', [-8, .2, z], [-5, .2, z], [-5, .2, z + 2], [-8, .2, z + 2], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], n: [0, 1, 0] }); }
  },
};

function jharokha(m, d, x, y, z) {
  m.box('b_redstone', x, y, z + .7, 4.4, .4, 1.8);
  for (const s of [-1, 1]) m.cyl('b_redstone', x + s * 1.9, y + .4, z + 1.3, .14, .12, 2.2, 6);
  m.dome('b_whitestone', x, y + 2.8, z + .8, 2.2, 1.6, 10, 4);
  d.box('window_dark', x, y + .6, z + .05, 2.6, 2.2, .05);
}
function chhatri(m, x, y, z, r) {
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.cyl('b_redstone', x + Math.cos(a) * r * .7, y, z + Math.sin(a) * r * .7, .2, .16, r * 1.2, 6); }
  m.dome('b_whitestone', x, y + r * 1.2, z, r, r * .9, 12, 5);
  m.cyl('gold', x, y + r * 2.1, z, .12, .02, r * .6, 5);
}
function elephant(m, x, y, z, rot) {
  m.push().translate(x, y, z).rotY(rot);
  m.tint(.36, .34, .36);
  m.sphere('c_leather', 0, 2.8, 0, 2, 12, .9);
  m.sphere('c_leather', 0, 2.9, 2.4, 1.2, 10, .95);
  for (const [a, b] of [[-1, -1.2], [1, -1.2], [-1, 1.2], [1, 1.2]]) m.cyl('c_leather', a, 0, b, .5, .46, 2.4, 8);
  m.tube('c_leather', [{ p: [0, 2.8, 3.3], r: .42 }, { p: [0, 1.8, 3.9], r: .28 }, { p: [0, .6, 3.8], r: .16 }, { p: [0, .4, 3.4], r: .1 }], 7);
  for (const s of [-1, 1]) m.quad('c_leather', [s * .9, 2, 2.2], [s * 2.4, 2, 1.6], [s * 2.4, 3.8, 1.6], [s * .9, 3.8, 2.2]);
  m.resetTint();
  m.tint(.8, .1, .12).box('c_velvet', 0, 4.4, 0, 3, .3, 3.4).resetTint();
  m.tint(.95, .75, .3).box('gold', 0, 4.7, 0, 1.8, 1.2, 1.8).resetTint();
  m.pop();
}
function rails(m, x, z0, z1, kind) {
  for (let z = z0; z < z1; z += 1.1) m.tint(.32, .24, .18).box('w_dark', x, 1, z, 3.6, .16, .4).resetTint();
  for (const s of [-.8, .8]) m.box('iron', x + s, 1.16, (z0 + z1) / 2, .12, .18, z1 - z0);
}
function locomotive(m, d, fx, x, y, z) {
  m.push().translate(x, y + .6, z); d.push().translate(x, y + .6, z);
  m.tint(.03, .04, .05);
  m.push().rotX(90);
  m.lathe('iron_glossy', 0, -7, -3.3, [[1.6, 0], [1.6, 12]], 18);
  m.pop();
  m.resetTint();
  m.tint(.5, .06, .05);
  m.box('iron_glossy', 0, 1.1, -8.5, 3, 4, 4.6);
  m.gable('iron_glossy', 'iron_glossy', 0, 5.1, -8.5, 3.2, 4.8, .5, .2);
  m.box('iron_glossy', 0, .3, 0, 3.4, .5, 17);
  m.resetTint();
  d.box('window_warm', 1.55, 3, -8.5, .05, 1.1, 1.6);
  m.cyl('iron_glossy', 0, 4.8, 3, .55, .8, 2.6, 12);
  m.lathe('brass', 0, 4.8, -1, [[.6, 0], [.42, .5], [.5, .9], [.1, 1.3]], 10);
  m.lathe('brass', 0, 4.8, -4, [[.6, 0], [.42, .5], [.5, .9], [.1, 1.3]], 10);
  // cow catcher
  m.tint(.5, .06, .05);
  for (let i = 0; i < 7; i++) { const s = (i - 3) * .45; m.quad('iron_glossy', [s - .15, -.3, 9.4], [s + .15, -.3, 9.4], [s + .1, 1.4, 7.4], [s - .1, 1.4, 7.4]); }
  m.resetTint();
  d.cyl('window_warm', 0, 2.4, 7.1, .5, .5, .05, 12, {});
  for (const zz of [5.5, 1.6, -2.4, -6.2]) for (const s of [-1, 1]) {
    m.push().translate(s * 1.65, .2, zz).rotZ(90);
    const r = zz > 4 ? .8 : 1.5;
    m.cyl('iron_black', 0, -.12, 0, r, r, .24, 16, {});
    m.pop();
  }
  // drive rod
  for (const s of [-1, 1]) m.box('brass', s * 1.85, .3, -.4, .1, .22, 8);
  m.pop(); d.pop();
  smoke(fx, x, y + 8, z + 3, 3.6);
  smoke(fx, x + 1.6, y + .9, z + 2, 1.5);
  light(fx, x, y + 3.2, z + 9, '#ffd080', 18, 3);
}
function carriage(m, d, x, y, z) {
  m.push().translate(x, y + .6, z);
  m.tint(.34, .06, .07);
  m.box('iron_glossy', 0, .9, 0, 3.2, 3.1, 15);
  m.resetTint();
  m.tint(.1, .1, .12).gable('r_slate', 'iron_glossy', 0, 4, 0, 3.3, 15.2, .6, .1).resetTint();
  m.pop();
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) d.box('window_warm', x + s * 1.62, y + 2.7, z - 6 + i * 2, .03, 1.1, 1.1);
  for (const a of [-5, 5]) for (const s of [-1, 1]) { m.push().translate(x + s * 1.6, y + 1, z + a).rotZ(90); m.cyl('iron_black', 0, -.1, 0, .75, .75, .2, 12, {}); m.pop(); }
}
function car(m, d, x, y, z, paint) {
  m.push().translate(x, y, z); d.push().translate(x, y, z);
  m.box(paint, 0, .5, 0, 1.8, .7, 4.6);
  m.box(paint, 0, 1.2, -.5, 1.6, .9, 2.2);
  m.lathe(paint, 0, .5, 1.8, [[.7, 0], [.8, .35], [.7, .7]], 10);
  d.box('window_warm', -.6, .9, 2.35, .35, .35, .08); d.box('window_warm', .6, .9, 2.35, .35, .35, .08);
  m.box('brass', 0, .55, 2.5, 1.9, .16, .16); m.box('brass', 0, .55, -2.4, 1.9, .16, .16);
  for (const a of [-1.5, 1.5]) for (const s of [-1, 1]) { m.push().translate(s * .95, .42, a).rotZ(90); m.cyl('iron_black', 0, -.16, 0, .42, .42, .32, 12, {}); m.pop(); }
  m.pop(); d.pop();
}
export function longship(m, d, fx, x, y, z) {
  m.push().translate(x, y, z); d.push().translate(x, y, z);
  const L = 26, st = 14, rows = [];
  for (let i = 0; i <= st; i++) {
    const t = i / st, q = t * 2 - 1, w = (1 - q * q) * 3.4 + .1, h = .9 + q * q * q * q * 8, zz = q * L / 2;
    rows.push([w, h, zz]);
  }
  for (let i = 0; i < st; i++) for (const s of [-1, 1]) {
    const a = rows[i], b = rows[i + 1];
    const q0 = [s * a[0] * .2, -.6, a[2]], q1 = [s * b[0] * .2, -.6, b[2]], q2 = [s * b[0], b[1] * .8, b[2]], q3 = [s * a[0], a[1] * .8, a[2]];
    s > 0 ? m.quad('w_medieval', q0, q1, q2, q3) : m.quad('w_medieval', q1, q0, q3, q2);
  }
  m.box('w_planks', 0, .3, 0, 4.6, .15, 19);
  // serpent head and tail
  m.tube('w_medieval', [{ p: [0, 7, L / 2 - 1], r: .42 }, { p: [0, 9, L / 2 + .6], r: .3 }, { p: [0, 9.6, L / 2 + 1.8], r: .34 }, { p: [0, 9.2, L / 2 + 3.1], r: .1 }], 7);
  // shields down the rail
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) {
    const zz = -9 + i * 1.8;
    d.push().translate(s * 3.45, 1.1, zz).rotZ(s * 90);
    d.cyl(i % 2 ? 'shield_red' : 'shield_cream', 0, 0, 0, .68, .68, .05, 12, {});
    d.pop();
  }
  m.cyl('w_dark', 0, .3, 0, .22, .1, 16, 7);
  const w = 11, H = 8.4, top = 14;
  for (let k = 0; k < 4; k++) {
    const a = k / 4, b = (k + 1) / 4, bu = (t) => Math.sin(t * Math.PI) * 1.1;
    d.quad('sail_stripes', [-w / 2, top - H * b, bu(b)], [w / 2, top - H * b, bu(b)], [w / 2, top - H * a, bu(a)], [-w / 2, top - H * a, bu(a)], { uv: [[0, b], [1, b], [1, a], [0, a]] });
    d.quad('sail_stripes', [w / 2, top - H * b, bu(b)], [-w / 2, top - H * b, bu(b)], [-w / 2, top - H * a, bu(a)], [w / 2, top - H * a, bu(a)], { uv: [[1, b], [0, b], [0, a], [1, a]] });
  }
  m.pop(); d.pop();
}
