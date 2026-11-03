// Harness script for close-ups of the character tableaux, with the hero hidden so nothing blocks the view.
// Usage: node tools/qa_closeups.mjs out.txt id id id ...
import fs from 'node:fs';
const w = JSON.parse(fs.readFileSync('assets/world/world.json'));
const [out, ...pick] = process.argv.slice(2);
const L = ['@new', '@wait 40', '@unlock', '@hide', '@wait 420'];
const ids = pick.length ? pick : w.landmarks.filter((l) => l.actors.length).map((l) => l.id);
for (const id of ids) {
  const l = w.landmarks.find((x) => x.id === id);
  const a = l.actors[0] || { x: 0, z: 0 };
  const r = l.rot * Math.PI / 180;
  const ax = a.x * Math.cos(r) + a.z * Math.sin(r), az = -a.x * Math.sin(r) + a.z * Math.cos(r);
  const px = l.x + ax + Math.sin(r + .6) * 5.2, pz = l.z + az + Math.cos(r + .6) * 5.2;
  L.push('@heal', `@tp ${px.toFixed(1)} ${pz.toFixed(1)} 1.2`, `@look ${(r + .6).toFixed(3)} -0.04`, '@wait 50', `@shot c_${id}`);
}
L.push('@quit');
fs.writeFileSync(out, L.join('\n'));
console.log(ids.length, 'close-ups');
