// Harness script that stands next to every boss long enough to see every attack, then finishes
// the game: all four Sigils, the Rage Sun, the ending. Usage: node tools/qa_bosses.mjs out.txt
import fs from 'node:fs';
const w = JSON.parse(fs.readFileSync('assets/world/world.json'));
const L = ['@new', '@wait 40', '@unlock', '@levelup'];
const bosses = w.landmarks.filter((l) => l.boss);
for (const l of bosses) {
  if (l.boss === 'ragesun') continue;
  L.push(`@tp ${l.x + 16} ${l.z + 16} 1.2`, '@wait 60');
  for (let i = 0; i < 14; i++) L.push('@heal', '@wait 40', '@tap bolt');
  L.push(`@shot b_${l.boss}`, '@log', '@bosskill', '@wait 60');
}
L.push('@state');
const s = bosses.find((l) => l.boss === 'ragesun');
L.push(`@tp ${s.x} ${s.z + 70} 1.2`, '@look 0 -0.5', '@wait 90', '@log');
for (let i = 0; i < 14; i++) L.push('@heal', '@wait 40', '@tap bolt');
L.push('@shot b_ragesun', '@log', '@wait 30', '@bosskill', '@wait 200', '@shot b_ending', '@state', '@quit');
fs.writeFileSync(process.argv[2], L.join('\n'));
console.log(bosses.map((b) => b.boss).join(' '));
