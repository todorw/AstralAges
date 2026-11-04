// The design of the world. Everything the bake tools and the game agree on lives here:
// 39 regions on a 6144 m island, their terrain recipe, sky, flora and landmarks.
// Reference ids in comments (File_0xx / 9xxx) are the screenshots each thing is built from.

export const WORLD_SIZE = 6144;
export const HMAP = 2048;           // 3 m per texel
export const TERRAIN_LAYERS = ['t_grass', 't_forest', 't_leaves', 't_dirt', 't_beach', 't_desert', 't_snow', 't_rock', 't_darkrock',
  't_mossrock', 't_cobble', 't_paving', 't_redstone', 't_moon', 't_burnt', 't_mud', 't_cracked', 't_gravel'];

export const hex = (s) => {
  const n = parseInt(s.replace('#', ''), 16);
  const f = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)];
};

// ---- skies. Colours are authored in sRGB, the sky shader linearises them. ----
const SKY_BASE = {
  zenith: '#0a0a2e', horizon: '#2a2a6e', cloudA: '#2233aa', cloudB: '#0c0c30', cloud: 0.5, cloudScale: 1.0, cloudSpeed: 0.008,
  stars: 0.0, nebula: '#000000', nebulaAmt: 0.0, streak: 0.0, aurora: '#000000', auroraAmt: 0.0,
  sunAz: 130, sunEl: 42, sunColor: '#aab8ff', sunEnergy: 0.9, ambient: '#3a3f88', ambientEnergy: 0.55,
  fogColor: '#1a1f55', fogDensity: 0.0009, fogHeight: 0.003, volFog: 0.0, exposure: 1.0, glow: 0.8, moons: [],
  particles: 'fireflies',
};
const S = (o) => ({ ...SKY_BASE, ...o });

export const SKIES = {
  moonteal: S({ zenith: '#04041c', horizon: '#2a2ac8', cloudA: '#3c3ce8', cloudB: '#0a0a3a', cloud: .62, stars: .8, sunColor: '#b4c0ff', sunEnergy: 1.35, sunAz: 120, sunEl: 46,
    ambient: '#4040c0', ambientEnergy: .7, fogColor: '#1a22a0', fogDensity: .0011, moons: [{ tex: 'moon_green', az: 120, el: 46, size: .15 }] }),
  overcastviolet: S({ zenith: '#1a1040', horizon: '#c8c8f0', cloudA: '#ffffff', cloudB: '#2a2070', cloud: .7, cloudScale: 1.3, stars: 0.1, sunColor: '#ccd4ff', sunEnergy: 1.3, sunAz: 100, sunEl: 55,
    ambient: '#5060c0', ambientEnergy: .7, fogColor: '#4048a8', fogDensity: .0008 }),
  cyanstorm: S({ zenith: '#04121a', horizon: '#0e6a60', cloudA: '#28e8c0', cloudB: '#06202a', cloud: .6, stars: .3, sunColor: '#a0fff0', sunEnergy: 1.1, sunAz: 40, sunEl: 40,
    ambient: '#2a48c0', ambientEnergy: .7, fogColor: '#0e3a58', moons: [{ tex: 'moon_cyan', az: 40, el: 40, size: .17 }] }),
  violetvoid: S({ zenith: '#0a0028', horizon: '#6a18c8', cloudA: '#8a2cff', cloudB: '#14063a', cloud: .68, stars: .4, sunColor: '#c8b0ff', sunEnergy: 1.0, sunAz: 200, sunEl: 40,
    ambient: '#4a30a0', ambientEnergy: .65, fogColor: '#3a1a90', fogDensity: .001, particles: 'motes' }),
  starriver: S({ zenith: '#04041a', horizon: '#20206a', cloudA: '#2c30a8', cloudB: '#06061e', cloud: .45, stars: 1, sunColor: '#a8b8ff', sunEnergy: .9, sunAz: 170, sunEl: 50,
    ambient: '#262e90', ambientEnergy: .6, fogColor: '#10124a', moons: [{ tex: 'moon_white', az: 170, el: 62, size: .08 }] }),
  toxicgreen: S({ zenith: '#0a100a', horizon: '#7fa860', cloudA: '#9ccf7a', cloudB: '#1a2a18', cloud: .7, cloudScale: 1.4, sunColor: '#d8ffb0', sunEnergy: 1.5, sunAz: 80, sunEl: 58,
    ambient: '#4a6a3a', ambientEnergy: .55, fogColor: '#3c5a30', fogDensity: .0012, particles: 'ash' }),
  emberdusk: S({ zenith: '#7a1208', horizon: '#ff7a10', cloudA: '#ffb030', cloudB: '#a01408', cloud: .85, cloudScale: 1.2, sunColor: '#ffb070', sunEnergy: 1.6, sunAz: 250, sunEl: 22,
    ambient: '#a05838', ambientEnergy: .7, fogColor: '#c04010', fogDensity: .0008, particles: 'embers' }),
  hagmoon: S({ zenith: '#04040e', horizon: '#14143a', cloudA: '#26264e', cloudB: '#06060e', cloud: .45, stars: .8, sunColor: '#c8d4ff', sunEnergy: 1.1, sunAz: 335, sunEl: 44,
    ambient: '#2a2a60', ambientEnergy: .55, fogColor: '#0a0a24', fogDensity: .001, moons: [{ tex: 'moon_hag', az: 335, el: 38, size: .52, blink: 'moon_hag_open' }] }),
  sunface: S({ zenith: '#0a0a44', horizon: '#ff50d8', cloudA: '#ff80e0', cloudB: '#16104a', cloud: .55, stars: .8, sunColor: '#ffb078', sunEnergy: 1.2, sunAz: 300, sunEl: 34,
    ambient: '#3a30b8', ambientEnergy: .7, fogColor: '#2a1880', moons: [{ tex: 'sun_smile', az: 300, el: 38, size: .3 }, { tex: 'moon_crescent', az: 80, el: 30, size: .17 }] }),
  bloodmoon: S({ zenith: '#16020a', horizon: '#d81c20', cloudA: '#ff3020', cloudB: '#30040c', cloud: .7, sunColor: '#ff5040', sunEnergy: 1.2, sunAz: 60, sunEl: 36,
    ambient: '#5a1040', ambientEnergy: .65, fogColor: '#5a0c2c', fogDensity: .0012, particles: 'embers', moons: [{ tex: 'moon_red', az: 60, el: 36, size: .26 }, { tex: 'moon_blue', az: 180, el: 60, size: .07 }] }),
  bonegarden: S({ zenith: '#04040e', horizon: '#3838a0', cloudA: '#5a5ac8', cloudB: '#0a0a24', cloud: .4, stars: .8, sunColor: '#e0e0c8', sunEnergy: 1.1, sunAz: 15, sunEl: 52,
    ambient: '#3a3a80', ambientEnergy: .6, fogColor: '#20204c', particles: 'motes', moons: [{ tex: 'moon_skull', az: 15, el: 50, size: .3 }] }),
  wizardwell: S({ zenith: '#03030c', horizon: '#3a3ab0', cloudA: '#a02858', cloudB: '#0c0c30', cloud: .5, stars: 1, sunColor: '#c0c8ff', sunEnergy: 1.1, sunAz: 240, sunEl: 40,
    ambient: '#30348c', ambientEnergy: .65, fogColor: '#1a1a50', particles: 'motes', moons: [{ tex: 'portal', az: 240, el: 34, size: .46 }, { tex: 'moon_crescent_plain', az: 120, el: 64, size: .08 }] }),
  warpstars: S({ zenith: '#040a2a', horizon: '#3060c8', cloudA: '#5080e0', cloudB: '#06102a', cloud: .15, stars: 1, streak: 1, nebula: '#ff40c0', nebulaAmt: .2, sunColor: '#c8dcff', sunEnergy: 1.0, sunAz: 150, sunEl: 44,
    ambient: '#3050b8', ambientEnergy: .65, fogColor: '#10204c' }),
  bluenight: S({ zenith: '#02021a', horizon: '#1432e0', cloudA: '#2a54ff', cloudB: '#030312', cloud: .6, cloudScale: .8, stars: .8, sunColor: '#9fc0ff', sunEnergy: 1.1, sunAz: 70, sunEl: 40,
    ambient: '#3048b0', ambientEnergy: .8, fogColor: '#0a18a0', fogDensity: .0008, particles: 'sparkle', moons: [{ tex: 'moon_blue_white', az: 70, el: 44, size: .13 }, { tex: 'galaxy', az: 200, el: 58, size: .4 }] }),
  milkyviolet: S({ zenith: '#080818', horizon: '#c050f0', cloudA: '#7030c0', cloudB: '#0a0a24', cloud: .3, stars: 1, nebula: '#c040ff', nebulaAmt: .9, sunColor: '#c0a8ff', sunEnergy: .9, sunAz: 10, sunEl: 40,
    ambient: '#3030a0', ambientEnergy: .65, fogColor: '#20104c', particles: 'sparkle' }),
  oldmoor: S({ zenith: '#010208', horizon: '#14286a', cloudA: '#2848c0', cloudB: '#02030c', cloud: .45, stars: .5, sunColor: '#c0d0f8', sunEnergy: 1.0, sunAz: 330, sunEl: 34,
    ambient: '#1c2c70', ambientEnergy: .5, fogColor: '#08102c', fogDensity: .0012, volFog: .012, particles: 'motes', moons: [{ tex: 'moon_white', az: 330, el: 30, size: .13 }] }),
  purpleprairie: S({ zenith: '#070a30', horizon: '#6048a8', cloudA: '#3048c0', cloudB: '#0a0a24', cloud: .6, sunColor: '#b0a8ff', sunEnergy: 1.0, sunAz: 340, sunEl: 26,
    ambient: '#46348c', ambientEnergy: .6, fogColor: '#30246c', particles: 'petals' }),
  toadfen: S({ zenith: '#04060a', horizon: '#20303a', cloudA: '#34485a', cloudB: '#06080c', cloud: .5, stars: .3, sunColor: '#c0d0d8', sunEnergy: .9, sunAz: 200, sunEl: 36,
    ambient: '#303a58', ambientEnergy: .55, fogColor: '#121a24', fogDensity: .0022, volFog: .02, particles: 'fireflies', moons: [{ tex: 'moon_gold', az: 200, el: 34, size: .12 }] }),
  covestars: S({ zenith: '#03051c', horizon: '#14207a', cloudA: '#3040c8', cloudB: '#050518', cloud: .4, stars: 1, sunColor: '#a8c0ff', sunEnergy: 1.1, sunAz: 60, sunEl: 52,
    ambient: '#2030a0', ambientEnergy: .7, fogColor: '#0a1050', particles: 'sparkle' }),
  astralcourt: S({ zenith: '#040418', horizon: '#3020c8', cloudA: '#4040f0', cloudB: '#0a0a30', cloud: .55, stars: 1, nebula: '#2840ff', nebulaAmt: .5, sunColor: '#c8c0ff', sunEnergy: 1.5, sunAz: 40, sunEl: 48,
    ambient: '#4030e0', ambientEnergy: 1.0, fogColor: '#1a10a0', fogDensity: .0008, exposure: 1.15, particles: 'sparkle', moons: [{ tex: 'sunmoon', az: 40, el: 40, size: .36 }] }),
  ragesun: S({ zenith: '#080440', horizon: '#ffb020', cloudA: '#ffc030', cloudB: '#1a10a0', cloud: .3, stars: 1, sunColor: '#ffd060', sunEnergy: 1.8, sunAz: 0, sunEl: 40,
    ambient: '#3020d0', ambientEnergy: 1.0, fogColor: '#2a18c0', fogDensity: .0007, exposure: 1.1, particles: 'embers', moons: [{ tex: 'sun_rage', az: 0, el: 34, size: .62 }, { tex: 'eye_lid', az: 330, el: 52, size: .08 }, { tex: 'eye_lid', az: 30, el: 54, size: .1 }, { tex: 'eye_lid', az: 58, el: 42, size: .07 }, { tex: 'eye_lid', az: 300, el: 40, size: .07 }] }),
  // ---- Light fantasy
  rosedawn: S({ zenith: '#3f8fe0', horizon: '#ffe8f0', cloudA: '#ffffff', cloudB: '#d090c0', cloud: .4, sunAz: 110, sunEl: 58, sunColor: '#fff0d8', sunEnergy: 3.2, ambient: '#b0c8f0', ambientEnergy: 1.05,
    fogColor: '#f0d8e8', fogDensity: .0005, exposure: 1.0, glow: .5, particles: 'petals' }),
  pinkmirror: S({ zenith: '#3a6a80', horizon: '#f0c8d8', cloudA: '#ffffff', cloudB: '#b080a0', cloud: .35, cloudScale: 1.4, sunAz: 240, sunEl: 34, sunColor: '#ffe4d0', sunEnergy: 2.8, ambient: '#c0b0d8', ambientEnergy: 1.0,
    fogColor: '#e8c8d8', fogDensity: .0005, glow: .5, particles: 'petals', moons: [{ tex: 'moon_day', az: 200, el: 52, size: .05 }] }),
  crystalnoon: S({ zenith: '#1a58c8', horizon: '#c8e0ff', cloudA: '#ffffff', cloudB: '#a8b0e0', cloud: .42, sunAz: 150, sunEl: 66, sunColor: '#fff4d8', sunEnergy: 3.4, ambient: '#b8d0ff', ambientEnergy: 1.05,
    fogColor: '#d0e0ff', fogDensity: .0004, glow: .55, particles: 'sparkle' }),
  celestial: S({ zenith: '#0a1a48', horizon: '#ffc8c0', cloudA: '#ffe8d8', cloudB: '#c08090', cloud: .5, stars: .6, sunAz: 160, sunEl: 46, sunColor: '#ffe8d0', sunEnergy: 2.8, ambient: '#a0b8e0', ambientEnergy: 1.0,
    fogColor: '#ffd8d0', fogDensity: .0006, glow: .6, particles: 'sparkle', moons: [{ tex: 'planet_teal', az: 30, el: 44, size: .4 }] }),
  fairyforest: S({ zenith: '#3f9ad8', horizon: '#e8f8d0', cloudA: '#ffffff', cloudB: '#a0c8d0', cloud: .35, sunAz: 80, sunEl: 60, sunColor: '#fff0c8', sunEnergy: 3.0, ambient: '#a8d0c0', ambientEnergy: 1.05,
    fogColor: '#d8ecd0', fogDensity: .0007, volFog: .006, glow: .6, particles: 'petals' }),
  // ---- Space fantasy
  meteors: S({ zenith: '#010104', horizon: '#141428', cloudA: '#1c2038', cloudB: '#040408', cloud: .3, stars: 1, streak: .0, aurora: '#ffb040', auroraAmt: .9, sunColor: '#c8d4ff', sunEnergy: .8, sunAz: 40, sunEl: 40,
    ambient: '#26283c', ambientEnergy: .55, fogColor: '#04040a', fogDensity: .0008, particles: 'sparkle' }),
  ringworld: S({ zenith: '#020204', horizon: '#20180c', cloudA: '#2a2010', cloudB: '#050404', cloud: .2, stars: 1, sunColor: '#ffe0a8', sunEnergy: .9, sunAz: 300, sunEl: 44, ambient: '#2c2438', ambientEnergy: .6,
    fogColor: '#08060a', fogDensity: .0006, particles: 'sparkle', moons: [{ tex: 'planet_ring', az: 300, el: 36, size: .62 }, { tex: 'planet_black', az: 60, el: 52, size: .12 }] }),
  crimsonstar: S({ zenith: '#0a0208', horizon: '#a00818', cloudA: '#c03048', cloudB: '#14040c', cloud: .5, stars: .6, nebula: '#ff1020', nebulaAmt: .5, sunColor: '#ffb0a0', sunEnergy: 1.1, sunAz: 180, sunEl: 40, ambient: '#601030', ambientEnergy: .7,
    fogColor: '#3a0410', fogDensity: .0011, particles: 'embers', moons: [{ tex: 'cross_star', az: 180, el: 42, size: .36 }, { tex: 'cross_star_red', az: 150, el: 60, size: .22 }, { tex: 'cross_star_red', az: 215, el: 56, size: .26 }] }),
  voidreef: S({ zenith: '#010106', horizon: '#3a1820', cloudA: '#6a6488', cloudB: '#04040c', cloud: .5, cloudScale: 1.3, stars: 1, sunColor: '#d0d8ff', sunEnergy: 1.0, sunAz: 80, sunEl: 34, ambient: '#2c2440', ambientEnergy: .6,
    fogColor: '#100814', fogDensity: .0009, particles: 'sparkle', moons: [{ tex: 'planet_black', az: 80, el: 30, size: .3 }] }),
  halovale: S({ zenith: '#04040c', horizon: '#f0d8a8', cloudA: '#fff0d0', cloudB: '#604830', cloud: .55, stars: .9, sunColor: '#fff0d0', sunEnergy: 2.2, sunAz: 355, sunEl: 62, ambient: '#a09068', ambientEnergy: .85,
    fogColor: '#c0a880', fogDensity: .0006, glow: .7, particles: 'sparkle', moons: [{ tex: 'halo_disc', az: 355, el: 58, size: .78 }, { tex: 'planet_bronze', az: 60, el: 48, size: .09 }] }),
  // ---- Adventure
  highsummer: S({ zenith: '#3a84d0', horizon: '#dceeff', cloudA: '#ffffff', cloudB: '#90a0b8', cloud: .45, sunAz: 140, sunEl: 52, sunColor: '#fff0d8', sunEnergy: 3.0, ambient: '#a8c0e0', ambientEnergy: .95,
    fogColor: '#c0d4e8', fogDensity: .0005, glow: .45, particles: 'pollen' }),
  goldenhour: S({ zenith: '#5a6a90', horizon: '#ffc080', cloudA: '#ffd8a0', cloudB: '#8a5040', cloud: .55, sunAz: 205, sunEl: 26, sunColor: '#ffdcb0', sunEnergy: 2.6, ambient: '#a8a498', ambientEnergy: .95,
    fogColor: '#e0a878', fogDensity: .0007, glow: .6, particles: 'pollen' }),
  mistpeaks: S({ zenith: '#6a8aa8', horizon: '#d8dce0', cloudA: '#ffffff', cloudB: '#8890a0', cloud: .65, cloudScale: 1.2, sunAz: 200, sunEl: 40, sunColor: '#ffeed8', sunEnergy: 2.2, ambient: '#a0b0c0', ambientEnergy: .95,
    fogColor: '#c8ced4', fogDensity: .001, volFog: .006, glow: .45, particles: 'pollen' }),
  wyvernsunset: S({ zenith: '#7a5a30', horizon: '#ffe8a0', cloudA: '#ffd070', cloudB: '#6a3a18', cloud: .4, sunAz: 275, sunEl: 11, sunColor: '#ffb860', sunEnergy: 3.4, ambient: '#a07840', ambientEnergy: .85,
    fogColor: '#e8b860', fogDensity: .0009, glow: .8, particles: 'pollen' }),
  // ---- The Ages: bright hard painted skies
  agesky: S({ zenith: '#1a70e0', horizon: '#c8e8ff', cloudA: '#ffffff', cloudB: '#a0c0e0', cloud: .42, cloudScale: 1.1, sunAz: 130, sunEl: 54, sunColor: '#fff4e0', sunEnergy: 3.4, ambient: '#b0d0ff', ambientEnergy: 1.0,
    fogColor: '#c8e0f8', fogDensity: .0004, glow: .4, particles: 'birds' }),
  agesmoke: S({ zenith: '#3a78c8', horizon: '#d8c8b0', cloudA: '#ffffff', cloudB: '#7a7068', cloud: .55, sunAz: 120, sunEl: 44, sunColor: '#ffe8c8', sunEnergy: 3.0, ambient: '#a8a8b8', ambientEnergy: .9,
    fogColor: '#b8a890', fogDensity: .0009, glow: .45, particles: 'ash' }),
};

// ---- regions ----
// elev: [base height, hill amp, ridge amp, roughness(0-1)], shape: extra terrain behaviour
const R = (id, name, family, x, z, sky, o) => ({
  id, name, family, x, z, sky, r: 620, elev: [40, 22, 10, .5], shape: 'hills', ground: ['t_grass', 't_forest'], rock: 't_rock', road: 't_cobble',
  tint: '#ffffff', tint2: '#ffffff', grass: .8, grassTall: 1, flower: '#ffffff', flowerAmt: 0, water: '#1848a8', waterGlow: 0, sparkle: 0, flora: {}, enemies: [], tier: 1, music: family, ...o,
});

export const REGIONS = [
  // Row 1: north coast
  R('viking', 'Age of Vikings', 'ages', -2250, -2240, 'agesky', { elev: [70, 40, 110, .7], shape: 'fjord', ground: ['t_grass', 't_gravel'], rock: 't_rock', tint: '#7fa860', tint2: '#a0b070', water: '#0a78a8', flora: { pine: .9 }, enemies: ['skeleton', 'beast'], tier: 9, road: 't_gravel' }),
  R('oldmoor', 'The Old Dark Moor', 'dark', -1300, -2300, 'oldmoor', { elev: [60, 24, 30, .7], ground: ['t_mossrock', 't_grass'], rock: 't_darkrock', tint: '#4a7a40', tint2: '#5a6a48', grass: .7, flower: '#e0e0ff', flowerAmt: .1, water: '#102050', flora: { boulder: .7, dead: .2 }, enemies: ['wraith', 'darkknight'], tier: 10, road: 't_gravel' }),
  R('starfall', 'Starfall Wastes', 'space', -420, -2320, 'meteors', { elev: [28, 8, 14, .7], shape: 'flats', ground: ['t_moon', 't_darkrock'], rock: 't_darkrock', tint: '#4a4238', tint2: '#3a3040', grass: 0, water: '#0a1a50', waterGlow: .7, sparkle: .55, flora: { shard: .3 }, enemies: ['astral', 'eyeball'], tier: 13, road: 't_moon' }),
  R('lightcity', 'The Lanternflats', 'space', 500, -2340, 'ringworld', { elev: [26, 6, 10, .6], shape: 'flats', ground: ['t_moon', 't_gravel'], rock: 't_darkrock', tint: '#3a3028', tint2: '#50442c', grass: 0, water: '#403010', waterGlow: 1, sparkle: .9, flora: { lightspire: .4 }, enemies: ['astral'], tier: 14, road: 't_moon' }),
  R('crimsonstar', 'Crimson Star Valley', 'space', 1400, -2300, 'crimsonstar', { elev: [80, 44, 60, .55], shape: 'valley', ground: ['t_forest', 't_darkrock'], rock: 't_darkrock', tint: '#30604a', tint2: '#802840', grass: .5, water: '#c00810', waterGlow: .6, sparkle: .1, flora: { dead: .2 }, enemies: ['crusader', 'wraith'], tier: 15 }),
  R('voidreef', 'The Void Reef', 'space', 2300, -2280, 'voidreef', { elev: [90, 40, 80, .7], ground: ['t_burnt', 't_darkrock'], rock: 't_darkrock', tint: '#a02030', tint2: '#60181c', grass: .6, grassTall: .6, water: '#101040', waterGlow: .4, sparkle: .3, flora: { redbush: .9, shard: .3 }, enemies: ['astral', 'eyeball'], tier: 17 }),
  // Row 2
  R('medieval', 'Medieval Europe', 'ages', -2280, -1320, 'agesky', { elev: [90, 42, 50, .6], ground: ['t_grass', 't_forest'], rock: 't_rock', tint: '#6fa040', tint2: '#90b050', water: '#1070c0', flower: '#ffd840', flowerAmt: .3, flora: { pine: .5, oak: .3 }, enemies: ['goblin', 'skeleton'], tier: 5 }),
  R('hatmount', 'Hatmount', 'dark', -1350, -1380, 'wizardwell', { elev: [100, 36, 44, .7], ground: ['t_mossrock', 't_forest'], rock: 't_darkrock', tint: '#3a5ac0', tint2: '#3a7a70', water: '#2040c0', flora: { pine: .9, twist: .3 }, enemies: ['wraith', 'eyeball'], tier: 8 }),
  R('crimsonreach', 'The Crimson Reach', 'dark', -780, -1840, 'bloodmoon', { elev: [80, 34, 56, .6], ground: ['t_snow', 't_darkrock'], rock: 't_darkrock', tint: '#6a58ff', tint2: '#3040e0', grass: 0, water: '#c01010', waterGlow: .5, flora: { dead: .5, pine: .2 }, enemies: ['darkknight', 'wraith'], tier: 11 }),
  R('bonegarden', 'The Bonegarden', 'dark', -420, -1360, 'bonegarden', { elev: [52, 18, 10, .5], ground: ['t_grass', 't_dirt'], rock: 't_rock', tint: '#5a8a4a', tint2: '#4a6a60', grass: .7, flower: '#d040d0', flowerAmt: .1, flora: { dead: .5, twist: .4 }, enemies: ['skeleton', 'ghost'], tier: 6 }),
  R('halovale', 'Halo Vale', 'space', 480, -1400, 'halovale', { elev: [50, 22, 30, .55], shape: 'valley', ground: ['t_grass', 't_gravel'], rock: 't_rock', tint: '#6a8040', tint2: '#8a7a40', water: '#a0c0b0', flower: '#f0e0a0', flowerAmt: .15, flora: { oak: .5, pine: .3 }, enemies: ['astral', 'golem'], tier: 12 }),
  R('ragesun', 'Road of the Rage Sun', 'astral', 1400, -1400, 'ragesun', { elev: [70, 20, 34, .4], ground: ['t_grass', 't_moon'], rock: 't_darkrock', tint: '#4030d8', tint2: '#8030d0', grass: .6, sparkle: .5, water: '#2030ff', waterGlow: .8, flora: { pine: .25, star: .3 }, enemies: ['eyeball', 'skeleton'], tier: 19, road: 't_cobble' }),
  R('astralcourt', 'The Astral Court', 'astral', 2300, -1340, 'astralcourt', { elev: [46, 18, 16, .5], ground: ['t_grass', 't_mossrock'], rock: 't_darkrock', tint: '#3a60f0', tint2: '#2ac060', grass: .9, flower: '#ff60c0', flowerAmt: .35, water: '#3040ff', waterGlow: .7, sparkle: .15, flora: { mushroom: .8, gnarl: .3 }, enemies: ['goblin'], tier: 7 }),
  // Row 3
  R('harbor', 'Age of Exploration', 'ages', -2340, -420, 'agesky', { elev: [36, 16, 16, .5], shape: 'coast', ground: ['t_grass', 't_beach'], rock: 't_rock', tint: '#88a858', tint2: '#b0b070', water: '#0a80a0', flora: { cypress: .3 }, enemies: ['skeleton'], tier: 4, road: 't_paving' }),
  R('hamlet', 'Crookchimney Hamlet', 'dark', -1380, -460, 'hagmoon', { elev: [52, 20, 10, .5], ground: ['t_leaves', 't_grass'], rock: 't_darkrock', tint: '#c07a30', tint2: '#3a5a78', flower: '#ffb030', flowerAmt: .1, flora: { pine: .5, dead: .3, gnarl: .3 }, enemies: ['goblin', 'wraith'], tier: 3 }),
  R('moonmere', 'Moonmere Wood', 'dark', -420, -520, 'moonteal', { elev: [58, 24, 8, .5], ground: ['t_grass', 't_forest'], rock: 't_darkrock', tint: '#34c8a8', tint2: '#3a50e0', flower: '#ffd040', flowerAmt: .1, water: '#1c30e0', sparkle: .05, flora: { pine: .9, gnarl: .4 }, enemies: ['goblin', 'beast'], tier: 1 }),
  R('starriver', 'The Violet Starriver', 'dark', 470, -480, 'starriver', { elev: [70, 22, 14, .5], ground: ['t_grass', 't_mossrock'], rock: 't_rock', tint: '#2a8a50', tint2: '#3060a0', flower: '#ffd040', flowerAmt: .25, water: '#3020ff', waterGlow: 1, flora: { pine: .8 }, enemies: ['ghost', 'wraith'], tier: 4 }),
  R('cloudspire', 'Cloudspire', 'light', 1420, -460, 'celestial', { elev: [190, 40, 110, .7], ground: ['t_rock', 't_grass'], rock: 't_rock', tint: '#c0a890', tint2: '#88a060', water: '#70c0e0', flower: '#ffc0d0', flowerAmt: .15, flora: { oak: .2 }, enemies: ['golem'], tier: 12 }),
  R('blueshore', 'The Glowing Shore', 'dark', 2350, -420, 'bluenight', { elev: [34, 16, 40, .6], shape: 'coast', ground: ['t_beach', 't_forest'], rock: 't_darkrock', tint: '#b09878', tint2: '#5a6a58', grass: .4, water: '#0820ff', waterGlow: 1, sparkle: .1, flora: { gnarl: .3, pine: .2 }, enemies: ['ghost'], tier: 9 }),
  // Row 4
  R('cove', 'Starlit Cove', 'dark', -2340, 460, 'covestars', { elev: [34, 14, 34, .55], shape: 'coast', ground: ['t_beach', 't_grass'], rock: 't_rock', tint: '#20b060', tint2: '#d0a860', grass: .5, water: '#0830c8', waterGlow: .8, sparkle: .03, flora: { palm: .7 }, enemies: ['skeleton'], tier: 5 }),
  R('toadfen', 'Toad Fen', 'dark', -1740, 960, 'toadfen', { elev: [18, 5, 2, .4], shape: 'flats', ground: ['t_mud', 't_forest'], rock: 't_mossrock', tint: '#3a5040', tint2: '#505a48', grass: .6, grassTall: 1.4, water: '#0c1a18', flora: { willow: .7, boulder: .2 }, enemies: ['goblin', 'wraith'], tier: 4, road: 't_mud' }),
  R('ember', 'Ember Lake', 'dark', -1320, 330, 'emberdusk', { elev: [36, 14, 10, .4], ground: ['t_leaves', 't_dirt'], rock: 't_darkrock', tint: '#c07040', tint2: '#905030', grass: .3, water: '#10a080', waterGlow: .4, flora: { pine: .6, redtree: .8 }, enemies: ['goblin', 'wraith'], tier: 3 }),
  R('hollow', 'Gourd Hollow', 'dark', -820, 40, 'toxicgreen', { elev: [46, 14, 8, .5], shape: 'canyon', ground: ['t_cracked', 't_dirt'], rock: 't_rock', tint: '#ffcc80', tint2: '#90b860', grass: .25, flora: { dead: .4 }, enemies: ['goblin'], tier: 2, road: 't_cracked' }),
  R('hearth', 'Hearthcross', 'adventure', -300, 460, 'highsummer', { elev: [44, 16, 6, .4], ground: ['t_grass', 't_forest'], rock: 't_rock', tint: '#78a848', tint2: '#90b848', flower: '#ffffff', flowerAmt: .2, flora: { oak: .35, pine: .2 }, enemies: ['beast'], tier: 1 }),
  R('evergrove', 'The Evergrove', 'light', 520, 440, 'fairyforest', { elev: [50, 20, 8, .5], ground: ['t_forest', 't_grass'], rock: 't_mossrock', tint: '#88b040', tint2: '#a8b860', flower: '#ff80a0', flowerAmt: .4, flora: { blossom: .4, oak: .6, appletree: .3 }, enemies: ['golem'], tier: 5 }),
  R('roseterrace', 'The Rose Terraces', 'light', 1420, 470, 'rosedawn', { elev: [80, 26, 16, .4], ground: ['t_grass', 't_paving'], rock: 't_rock', tint: '#88a860', tint2: '#b0b880', flower: '#ff5080', flowerAmt: .8, water: '#50c0c8', flora: { cypress: .5, blossom: .4 }, enemies: ['golem'], tier: 7, road: 't_paving' }),
  R('saltmirror', 'The Rose Salt Mirror', 'light', 2340, 470, 'pinkmirror', { elev: [14, 4, 2, .3], shape: 'flats', ground: ['t_snow', 't_beach'], rock: 't_rock', tint: '#fff0f0', tint2: '#ffd8e0', grass: 0, water: '#ff80b0', waterGlow: .05, flora: { blossom: .15 }, enemies: ['golem'], tier: 8 }),
  // Row 5
  R('greece', 'Ancient Greece', 'ages', -2260, 1400, 'agesky', { elev: [64, 30, 34, .55], shape: 'coast', ground: ['t_gravel', 't_grass'], rock: 't_rock', tint: '#c0c088', tint2: '#90a860', flower: '#ffffff', flowerAmt: .2, water: '#0868c8', flora: { cypress: .5, olive: .6 }, enemies: ['skeleton'], tier: 3, road: 't_paving' }),
  R('cragspire', 'Cragspire', 'adventure', -1300, 1440, 'mistpeaks', { elev: [130, 40, 130, .75], ground: ['t_forest', 't_rock'], rock: 't_rock', tint: '#607a50', tint2: '#70704c', flora: { pine: .9 }, enemies: ['beast', 'goblin'], tier: 8 }),
  R('highlands', 'The Greenmantle Highlands', 'adventure', -420, 1380, 'goldenhour', { elev: [80, 32, 40, .6], ground: ['t_grass', 't_forest'], rock: 't_rock', tint: '#6f9a40', tint2: '#8a9a48', flower: '#e04030', flowerAmt: .3, flora: { oak: .5, pine: .5, redbush: .2 }, enemies: ['beast', 'goblin'], tier: 2 }),
  R('goldenriver', 'Goldenriver', 'adventure', 480, 1400, 'highsummer', { elev: [52, 20, 44, .55], ground: ['t_grass', 't_grass'], rock: 't_rock', tint: '#58b030', tint2: '#90c030', flower: '#ffe060', flowerAmt: .25, water: '#3090a0', flora: { oak: .5 }, enemies: ['beast'], tier: 3 }),
  R('crystaldesert', 'The Crystal Dunes', 'light', 1400, 1380, 'crystalnoon', { elev: [60, 22, 40, .5], shape: 'mesa', ground: ['t_desert', 't_beach'], rock: 't_redstone', tint: '#ffd8a0', tint2: '#e8b080', grass: .1, flower: '#a080ff', flowerAmt: .15, water: '#6080ff', waterGlow: .1, flora: { crystal: .25, desertbush: .4 }, enemies: ['golem'], tier: 10, road: 't_desert' }),
  R('southasia', 'Medieval South Asia', 'ages', 2300, 1440, 'agesky', { elev: [56, 24, 30, .5], shape: 'mesa', ground: ['t_dirt', 't_gravel'], rock: 't_redstone', tint: '#ffb080', tint2: '#d8a060', grass: .35, flower: '#ff8020', flowerAmt: .3, water: '#0a90a0', flora: { palm: .4, oak: .3 }, enemies: ['skeleton', 'golem'], tier: 9, road: 't_paving' }),
  // Row 6: south coast
  R('rome', 'Ancient Rome', 'ages', -2240, 2300, 'agesky', { elev: [40, 12, 16, .4], ground: ['t_grass', 't_gravel'], rock: 't_rock', tint: '#90a858', tint2: '#b0a860', water: '#0a70c0', flower: '#e02020', flowerAmt: .15, flora: { cypress: .6, olive: .3 }, enemies: ['skeleton'], tier: 5, road: 't_paving' }),
  R('florence', 'Renaissance Florence', 'ages', -1340, 2320, 'agesky', { elev: [64, 26, 14, .45], ground: ['t_grass', 't_gravel'], rock: 't_rock', tint: '#88a048', tint2: '#a0a050', water: '#2080b0', flower: '#a080ff', flowerAmt: .2, flora: { cypress: .8, olive: .3 }, enemies: ['skeleton'], tier: 4, road: 't_cobble' }),
  R('wyvern', 'The Sunset Marches', 'adventure', -420, 2320, 'wyvernsunset', { elev: [62, 26, 30, .5], ground: ['t_grass', 't_dirt'], rock: 't_darkrock', tint: '#c07a28', tint2: '#a05020', grassTall: 1.3, water: '#c09040', flora: { pine: .4, redbush: .2 }, enemies: ['beast'], tier: 6 }),
  R('victorian', 'The Victorian Era', 'ages', 500, 2320, 'agesmoke', { elev: [38, 8, 4, .3], shape: 'flats', ground: ['t_grass', 't_gravel'], rock: 't_rock', tint: '#6a8a48', tint2: '#808a50', flora: { oak: .3 }, enemies: ['golem'], tier: 6, road: 't_gravel' }),
  R('industrial', 'The Industrial Revolution', 'ages', 1400, 2340, 'agesmoke', { elev: [34, 5, 3, .3], shape: 'flats', ground: ['t_gravel', 't_burnt'], rock: 't_darkrock', tint: '#a09080', tint2: '#706058', grass: .1, water: '#304840', enemies: ['golem'], tier: 7, road: 't_paving' }),
  R('artdeco', 'Art Deco City', 'ages', 2320, 2340, 'agesky', { elev: [30, 3, 2, .2], shape: 'flats', ground: ['t_paving', 't_gravel'], rock: 't_rock', tint: '#d8c8a8', tint2: '#b0a890', grass: .05, water: '#1080a0', enemies: ['golem'], tier: 8, road: 't_paving' }),
];

// Post grade and fog per region, Evernight's "one place, one palette": a colour tint over the
// frame, saturation, contrast, and the distance in metres at which the fog has fully closed.
// Night places close in tight; daylight eras keep longer views. Crunch and vignette follow the family.
const FAMILY_GRADE = {
  dark: { crunch: .45, vignette: .58 }, astral: { crunch: .45, vignette: .5 }, space: { crunch: .45, vignette: .55 },
  light: { crunch: .35, vignette: .4 }, adventure: { crunch: .4, vignette: .45 }, ages: { crunch: .35, vignette: .4 },
};
const GRADES = {
  viking: ['#e8f0ff', 1.1, 1.15, 480], oldmoor: ['#e6f4e6', 1.15, 1.2, 220], starfall: ['#f4eaff', 1.3, 1.2, 460],
  lightcity: ['#fff0d8', 1.3, 1.18, 480], crimsonstar: ['#ffe4e8', 1.35, 1.22, 380], voidreef: ['#ffe0e8', 1.4, 1.2, 340],
  medieval: ['#fff8ec', 1.25, 1.12, 600], hatmount: ['#e8eeff', 1.35, 1.18, 280], crimsonreach: ['#ffe8ec', 1.35, 1.22, 300],
  bonegarden: ['#eef6ff', 1.2, 1.18, 240], halovale: ['#fff6e4', 1.25, 1.16, 440], ragesun: ['#f0e8ff', 1.5, 1.16, 380],
  astralcourt: ['#eef0ff', 1.45, 1.16, 340], harbor: ['#f4fbff', 1.25, 1.12, 650], hamlet: ['#fff0e0', 1.35, 1.18, 260],
  moonmere: ['#e6fff8', 1.3, 1.18, 260], starriver: ['#f2eaff', 1.4, 1.18, 300], cloudspire: ['#fffaf0', 1.15, 1.08, 600],
  blueshore: ['#e4f0ff', 1.4, 1.18, 320], cove: ['#e8f4ff', 1.35, 1.18, 340], toadfen: ['#eef8e0', 1.15, 1.2, 200],
  ember: ['#fff0e0', 1.35, 1.18, 300], hollow: ['#f4ffe4', 1.3, 1.18, 260], hearth: ['#fffaf0', 1.22, 1.14, 520],
  evergrove: ['#f8fff0', 1.3, 1.12, 380], roseterrace: ['#fff0f2', 1.25, 1.1, 520], saltmirror: ['#fff4f6', 1.15, 1.08, 700],
  greece: ['#fffaf0', 1.3, 1.12, 640], cragspire: ['#f0f6f4', 1.1, 1.12, 340], highlands: ['#fff2dc', 1.28, 1.14, 560],
  goldenriver: ['#fffaf0', 1.25, 1.14, 560], crystaldesert: ['#fff8ee', 1.2, 1.1, 640], southasia: ['#fff4e6', 1.3, 1.12, 600],
  rome: ['#fff8ee', 1.25, 1.12, 620], florence: ['#fff6ea', 1.22, 1.12, 600], wyvern: ['#ffeedd', 1.3, 1.16, 480],
  victorian: ['#f6f2ea', 1.05, 1.14, 360], industrial: ['#f4eee4', .95, 1.18, 300], artdeco: ['#fff8f0', 1.2, 1.15, 560],
};
for (const r of REGIONS) {
  const [tint, saturation, contrast, fogFar] = GRADES[r.id];
  const t = parseInt(tint.slice(1), 16);
  r.grade = { tint: [((t >> 16) & 255) / 255, ((t >> 8) & 255) / 255, (t & 255) / 255], saturation, contrast, ...FAMILY_GRADE[r.family] };
  r.fogFar = fogFar;
}

// Rivers: polylines of [x, z] in world metres. Lakes: flat discs with a level.
export const RIVERS = [
  // The star river of File_056/9450: flows from the church of the Starriver down toward the Glowing Shore
  { id: 'starriver', width: 22, depth: 3, pts: [[300, -760], [380, -640], [430, -520], [520, -400], [640, -340], [800, -300], [1000, -210]], style: 'stars' },
  { id: 'moonbrook', width: 14, depth: 2.4, pts: [[-760, -760], [-620, -640], [-500, -560], [-380, -560], [-260, -640]], style: 'water' },
  { id: 'goldenriver', width: 30, depth: 3, pts: [[420, 1120], [480, 1260], [460, 1380], [520, 1500], [640, 1640], [700, 1860], [760, 2040]], style: 'water' },
  { id: 'bluepath', width: 12, depth: 2, pts: [[1980, -700], [2080, -620], [2160, -520], [2240, -460], [2380, -420], [2600, -420]], style: 'stars' },
  { id: 'bloodfall', width: 14, depth: 2.5, pts: [[-900, -1660], [-800, -1600], [-700, -1500], [-600, -1460]], style: 'blood' },
  { id: 'lavaflow', width: 12, depth: 2, pts: [[1320, -2460], [1400, -2340], [1460, -2200], [1400, -2080]], style: 'blood' },
  { id: 'astralroad', width: 16, depth: 2, pts: [[1400, -1120], [1400, -1260], [1400, -1400], [1400, -1560]], style: 'stars' },
];

export const LAKES = [
  { id: 'emberlake', x: -1320, z: 340, r: 250, level: 30, style: 'water' },
  { id: 'moonmere', x: -520, z: -260, r: 130, level: 50, style: 'water' },
  { id: 'wizardlake', x: -1500, z: -1200, r: 170, level: 92, style: 'water' },
  { id: 'oldmirror', x: -1100, z: -2140, r: 140, level: 54, style: 'water' },
  { id: 'starpool', x: 340, z: -2360, r: 230, level: 20, style: 'stars' },
  { id: 'meteorpool', x: -420, z: -2200, r: 120, level: 22, style: 'stars' },
  { id: 'crystalpond', x: 1500, z: 1240, r: 110, level: 56, style: 'water' },
  { id: 'crimsonlake', x: 1440, z: -2080, r: 180, level: 42, style: 'blood' },
  { id: 'halomere', x: 520, z: -1300, r: 170, level: 38, style: 'water' },
  { id: 'fen1', x: -1800, z: 880, r: 180, level: 15, style: 'water' },
  { id: 'fen2', x: -1620, z: 1060, r: 130, level: 15, style: 'water' },
  { id: 'rosebasin', x: 1420, z: 620, r: 44, level: 79, style: 'water' },
  { id: 'greengem', x: 460, z: 1240, r: 120, level: 44, style: 'water' },
];
