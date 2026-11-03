// Runs every landmark kit and writes one GLB per landmark kit plus a manifest of lights and particles.
import fs from 'node:fs';
import path from 'node:path';
import { Mesh, writeGLB } from './meshkit.mjs';
import { LANDMARKS } from './landmarks.mjs';
import { DARK } from './kit_dark.mjs';
import { AGES } from './kit_ages.mjs';
import { FANTASY } from './kit_fantasy.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'assets/models/landmarks');
fs.mkdirSync(OUT, { recursive: true });
const KITS = { ...DARK, ...AGES, ...FANTASY };
const only = process.argv[2];

const needed = [...new Set(LANDMARKS.map((l) => l.kit))];
const missing = needed.filter((k) => !KITS[k]);
if (missing.length) { console.log('MISSING KITS', missing); process.exit(1); }

const manifest = fs.existsSync(path.join(ROOT, 'assets/world/kits.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/world/kits.json'), 'utf8')) : {};
const mats = new Set();
let total = 0;
for (const kit of needed) {
  if (only && kit !== only) continue;
  const m = new Mesh('body'), d = new Mesh('deco'), fx = [];
  try {
    KITS[kit](m, d, fx);
  } catch (e) { console.log('ERROR in', kit, e.stack.split('\n').slice(0, 3).join(' | ')); process.exit(1); }
  writeGLB(path.join(OUT, kit + '.glb'), [{ name: 'body', mesh: m }, { name: 'deco', mesh: d }]);
  manifest[kit] = fx;
  for (const k of [...m.groups.keys(), ...d.groups.keys()]) mats.add(k);
  const t = m.count() + d.count();
  total += t;
  console.log(kit.padEnd(22), String(m.count()).padStart(7), String(d.count()).padStart(7), 'fx', fx.length);
}
fs.writeFileSync(path.join(ROOT, 'assets/world/kits.json'), JSON.stringify(manifest));
console.log('total tris', total, 'kits', needed.length);
console.log('materials', [...mats].sort().join(' '));
