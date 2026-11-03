// Harness script for a real play session: walks out of the keep, climbs a course, fights the Gourd
// with actual sword swings, uses every move. Usage: node tools/qa_play.mjs out.txt
import fs from 'node:fs';
const w = JSON.parse(fs.readFileSync('assets/world/world.json'));
const L = [];
const lm = (id) => w.landmarks.find((x) => x.id === id);

// out of the bedroom through the door: door is at local (6.4, 2), spawn at local (1, -2)
const keep = lm('sleeper_keep'), rot = keep.rot * Math.PI / 180;
const local = [5.4, 4];
const yaw = Math.atan2(-local[0], -local[1]) + rot;
L.push('@new', '@wait 90', `@look ${yaw.toFixed(3)} -0.1`, '@log', '@press forward', '@wait 100', '@release forward', '@log', '@shot w_door');

// moves on open ground, somewhere without enemies
const r = lm('reader_ruin');
L.push(`@tp ${r.x + 6} ${r.z + 24}`, '@wait 20', '@press forward', '@press sprint', '@wait 50', '@release sprint', '@release forward', '@log');
L.push('@tap jump', '@wait 8', '@log', '@wait 40', '@tap roll', '@wait 40', '@log');
for (let i = 0; i < 3; i++) L.push('@tap attack', '@wait 18');
L.push('@wait 30', '@tap bolt', '@wait 40', '@log');

// the fight
const g = lm('hollow_arena');
L.push(`@tp ${g.x - 8} ${g.z + 3}`, '@wait 70', '@log');
for (let i = 0; i < 70; i++) {
  L.push('@heal', `@face boss`, '@tap attack', '@wait 22');
  if (i === 20) L.push('@shot w_fight');
}
L.push('@wait 120', '@log', '@state');

// a real launch pad from the course in Greece
L.push('@course_test age_greece', '@wait 60', '@log');
L.push('@quit');
fs.writeFileSync(process.argv[2], L.join('\n'));
