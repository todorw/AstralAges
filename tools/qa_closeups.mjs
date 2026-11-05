// Harness script for close-ups of the character tableaux: the camera frames the first actor
// of each landmark face on, with the hero hidden. Usage: node tools/qa_closeups.mjs out.txt id id ...
import fs from 'node:fs';
const w = JSON.parse(fs.readFileSync('assets/world/world.json'));
const [out, ...pick] = process.argv.slice(2);
const L = ['@new', '@wait 40', '@unlock', '@hide', '@hud off', '@wait 300'];
const ids = pick.length ? pick : w.landmarks.filter((l) => l.actors.length).map((l) => l.id);
for (const id of ids) {
  const l = w.landmarks.find((x) => x.id === id);
  const a = l.actors[0] || { x: 0, z: 0, r: 0 };
  const r = l.rot * Math.PI / 180, sc = l.scale || 1;
  const ax = (a.x * Math.cos(r) + a.z * Math.sin(r)) * sc, az = (-a.x * Math.sin(r) + a.z * Math.cos(r)) * sc;
  const yaw = (a.r + l.rot) * Math.PI / 180 + .35;
  L.push('@heal', `@frame ${(l.x + ax).toFixed(2)} ${(l.z + az).toFixed(2)} ${yaw.toFixed(3)} 3.4 -0.6`, '@wait 70', `@shot c_${id}`);
}
L.push('@quit');
fs.writeFileSync(out, L.join('\n'));
console.log(ids.length, 'close-ups');
