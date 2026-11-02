// Downloads the CC0 PBR texture library (Poly Haven) and OFL fonts into assets/.
// Safe to re-run: files that already exist are skipped.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'assets/textures/pbr');

// game name -> Poly Haven id
export const TEXTURES = {
  // terrain
  t_grass: 'grass_ground', t_forest: 'forest_floor', t_leaves: 'leaves_forest_ground', t_dirt: 'brown_mud_02',
  t_beach: 'coast_sand_01', t_desert: 'red_sand', t_snow: 'snow_02', t_rock: 'aerial_rocks_02', t_darkrock: 'dark_rock',
  t_mossrock: 'mossy_rock', t_cobble: 'cobblestone_large_01', t_paving: 'monastery_stone_floor',
  t_redstone: 'cliff_side', t_moon: 'moon_01', t_burnt: 'burned_ground_01', t_mud: 'brown_mud_03',
  t_cracked: 'cracked_red_ground', t_gravel: 'gravelly_sand',
  // architecture
  b_castle: 'castle_wall_slates', b_castlebrick: 'castle_brick_01', b_blocks: 'medieval_blocks_02',
  b_moss: 'mossy_stone_wall', b_oldstone: 'old_stone_wall_02', b_sandstone: 'sandstone_blocks_04',
  b_redstone: 'large_red_bricks', b_whitestone: 'white_sandstone_bricks_03', b_marble: 'marble_01',
  b_factory: 'factory_brick', b_brick: 'red_brick_03', b_stucco: 'white_stucco', b_plaster: 'yellow_plaster_02',
  b_cobble: 'cobblestone_floor_01', b_floor: 'stone_floor',
  r_slate: 'roof_slates_02', r_clay: 'clay_roof_tiles', r_thatch: 'thatch_roof_angled',
  w_medieval: 'medieval_wood', w_dark: 'dark_planks', w_planks: 'brown_planks_05', w_floor: 'wood_floor',
  m_rust: 'rusty_metal_02', m_plate: 'metal_plate', m_iron: 'corrugated_iron',
  // nature + cloth
  n_pine: 'pine_bark', n_bark: 'bark_brown_02', n_willow: 'bark_willow',
  c_linen: 'rough_linen', c_velvet: 'velour_velvet', c_leather: 'brown_leather', c_sack: 'hessian_230',
};

const MAPS = { albedo: ['Diffuse'], normal: ['nor_gl'], rough: ['Rough', 'rough', 'arm'] };
const RES = '1k';

async function getJson(url) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'AstralAges-asset-fetch/1.0' } });
      if (r.ok) return await r.json();
      if (r.status === 404) return null;
    } catch {}
    await new Promise(res => setTimeout(res, 800 * (i + 1)));
  }
  throw new Error('fetch failed ' + url);
}
async function dl(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return false;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) { fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer())); return true; }
    } catch {}
    await new Promise(res => setTimeout(res, 800 * (i + 1)));
  }
  throw new Error('download failed ' + url);
}

async function one(name, id) {
  const files = await getJson(`https://api.polyhaven.com/files/${id}`);
  if (!files) { console.log('MISSING', name, id); return; }
  const dir = path.join(OUT, name);
  fs.mkdirSync(dir, { recursive: true });
  for (const [kind, keys] of Object.entries(MAPS)) {
    const key = keys.find(k => files[k]);
    const entry = key && files[key][RES] && (files[key][RES].jpg || files[key][RES].png);
    if (!entry) { console.log('no map', name, kind); continue; }
    await dl(entry.url, path.join(dir, `${kind}.jpg`));
  }
}

const list = Object.entries(TEXTURES);
const POOL = 6;
let idx = 0;
await Promise.all(Array.from({ length: POOL }, async () => {
  while (idx < list.length) { const [n, id] = list[idx++]; await one(n, id); }
}));

const FONTS = {
  'Cinzel.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/cinzel/Cinzel%5Bwght%5D.ttf',
  'EBGaramond.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/ebgaramond/EBGaramond%5Bwght%5D.ttf',
  'CinzelDecorative.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/cinzeldecorative/CinzelDecorative-Bold.ttf',
};
for (const [f, u] of Object.entries(FONTS)) await dl(u, path.join(ROOT, 'assets/fonts', f));
console.log('done');
