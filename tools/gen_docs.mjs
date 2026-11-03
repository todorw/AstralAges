// Writes docs/VISIONS.md: which screenshot became what, and where to find it in the world.
import fs from 'node:fs';
const w = JSON.parse(fs.readFileSync('assets/world/world.json'));
const name = Object.fromEntries(w.regions.map((r) => [r.id, r.name]));
const rows = [];
for (const l of w.landmarks) for (const v of l.vis) rows.push({ v, title: w.visions[v].title, land: l.name, region: name[l.region], x: Math.round(l.x), z: Math.round(l.z), boss: !!l.boss });
rows.sort((a, b) => a.v.localeCompare(b.v));
const out = ['# Visions: every screenshot and where it lives', '',
  `All ${rows.length} unique screenshots from \`media/\` are placed in the world as Visions you collect for the Atlas. The other 11 files in the folder are byte-identical copies.`,
  'Visions marked with a star are earned by beating the boss there.', '',
  '| Screenshot | Vision | Landmark | Region | Map x, z |', '|---|---|---|---|---|'];
for (const r of rows) out.push(`| ${r.v} | ${r.title}${r.boss ? ' ★' : ''} | ${r.land} | ${r.region} | ${r.x}, ${r.z} |`);
fs.writeFileSync('docs/VISIONS.md', out.join('\n') + '\n');
console.log(rows.length, 'rows');
