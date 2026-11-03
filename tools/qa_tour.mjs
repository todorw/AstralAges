// Writes a dev harness script that visits every landmark and photographs it, for visual QA.
// Usage: node tools/qa_tour.mjs out.txt [start] [count]
import fs from 'node:fs';
const w = JSON.parse(fs.readFileSync('assets/world/world.json'));
const [out, start = 0, count = 999] = process.argv.slice(2);
const lines = ['@new', '@wait 40', '@unlock'];
const list = w.landmarks.slice(+start, +start + +count);
for (const l of list) {
  const rot = l.rot * Math.PI / 180, d = Math.max(l.pad, 14) * .9 + 8;
  const x = l.x + Math.sin(rot) * d, z = l.z + Math.cos(rot) * d;
  lines.push('@heal', `@tp ${x.toFixed(1)} ${z.toFixed(1)} 1.2`, `@look ${rot.toFixed(3)} ${(-.05).toFixed(2)}`, '@wait 48', `@shot t_${l.id}`);
}
lines.push('@quit');
fs.writeFileSync(out, lines.join('\n'));
console.log(list.length, 'stops');
