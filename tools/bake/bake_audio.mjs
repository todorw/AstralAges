// Synthesises the soundtrack and every sound effect from scratch into assets/audio/*.wav
import fs from 'node:fs';
import path from 'node:path';
import { makeNoise } from './noise.mjs';

const OUT = path.resolve(import.meta.dirname, '../../assets/audio');
fs.mkdirSync(OUT, { recursive: true });
const SR = 22050;
const TAU = Math.PI * 2;

function writeWav(name, L, R, loop = false) {
  const n = L.length, ch = R ? 2 : 1, data = Buffer.alloc(n * ch * 2);
  let peak = .001;
  for (let i = 0; i < n; i++) { peak = Math.max(peak, Math.abs(L[i])); if (R) peak = Math.max(peak, Math.abs(R[i])); }
  const g = Math.min(.92 / peak, 1.6);
  for (let i = 0; i < n; i++) {
    data.writeInt16LE(Math.max(-32767, Math.min(32767, Math.tanh(L[i] * g) * 32767)) | 0, i * ch * 2);
    if (R) data.writeInt16LE(Math.max(-32767, Math.min(32767, Math.tanh(R[i] * g) * 32767)) | 0, i * ch * 2 + 2);
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(ch, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * ch * 2, 28); h.writeUInt16LE(ch * 2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  const f = path.join(OUT, name + '.wav');
  fs.writeFileSync(f, Buffer.concat([h, data]));
  fs.writeFileSync(f + '.import', `[remap]\n\nimporter="wav"\ntype="AudioStreamWAV"\n\n[params]\n\nforce/8_bit=false\nforce/mono=false\nforce/max_rate=false\nedit/trim=false\nedit/normalize=false\nedit/loop_mode=${loop ? 1 : 0}\nedit/loop_begin=0\nedit/loop_end=-1\ncompress/mode=${loop ? 2 : 0}\n`);
}

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
  major: [0, 2, 4, 5, 7, 9, 11], harmonic: [0, 2, 3, 5, 7, 8, 11], pent: [0, 3, 5, 7, 10],
};

class Song {
  constructor(sec, seed) { this.n = Math.floor(sec * SR); this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); this.sL = new Float32Array(this.n); this.sR = new Float32Array(this.n); this.rng = makeNoise(seed); }
  put(i, l, r, send) {
    const k = ((i % this.n) + this.n) % this.n;
    this.L[k] += l; this.R[k] += r; this.sL[k] += l * send; this.sR[k] += r * send;
  }
  // warm pad: a few detuned triangle-ish voices with a slow filter swell
  pad(t, dur, m, vol, pan = 0, send = .7, bright = .4) {
    const f = midi(m), len = Math.floor(dur * SR), s0 = Math.floor(t * SR);
    const dets = [-.09, -.03, .04, .1];
    for (let i = 0; i < len; i++) {
      const tt = i / SR, env = Math.min(1, tt / (dur * .35)) * Math.min(1, (dur - tt) / (dur * .4));
      let v = 0;
      for (const d of dets) {
        const fr = f * Math.pow(2, d / 12), ph = fr * tt;
        v += Math.sin(TAU * ph) + bright * .35 * Math.sin(TAU * ph * 2 + 1) + bright * .2 * Math.sin(TAU * ph * 3);
      }
      v *= env * vol * .25 * (1 + .12 * Math.sin(tt * 1.3 + m));
      this.put(s0 + i, v * (1 - pan * .5), v * (1 + pan * .5), send);
    }
  }
  // plucked string, Karplus-Strong
  pluck(t, m, vol, pan = 0, send = .5, decay = .994) {
    const f = midi(m), P = Math.max(2, Math.round(SR / f)), buf = new Float32Array(P), s0 = Math.floor(t * SR), len = SR * 2;
    for (let i = 0; i < P; i++) buf[i] = this.rng.rnd() * 2 - 1;
    let p = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const c = buf[p], v = (c + last) * .5 * decay; buf[p] = v; last = c; p = (p + 1) % P;
      const e = Math.min(1, i / 30) * vol;
      this.put(s0 + i, c * e * (1 - pan * .5), c * e * (1 + pan * .5), send);
    }
  }
  // glassy FM bell
  bell(t, m, vol, pan = 0, send = .8, dur = 2.4) {
    const f = midi(m), len = Math.floor(dur * SR), s0 = Math.floor(t * SR);
    for (let i = 0; i < len; i++) {
      const tt = i / SR, e = Math.exp(-tt * 3.0 / dur * 2);
      const v = Math.sin(TAU * f * tt + 2.4 * Math.exp(-tt * 3) * Math.sin(TAU * f * 3.01 * tt)) * e * vol;
      this.put(s0 + i, v * (1 - pan * .5), v * (1 + pan * .5), send);
    }
  }
  // saw lead with vibrato for the Ages and Adventure
  lead(t, dur, m, vol, pan = 0, send = .5) {
    const f = midi(m), len = Math.floor(dur * SR), s0 = Math.floor(t * SR);
    for (let i = 0; i < len; i++) {
      const tt = i / SR, env = Math.min(1, tt / .03) * Math.min(1, (dur - tt) / .1), vib = Math.sin(tt * 34) * .006 * Math.min(1, tt * 2), ph = f * tt * (1 + vib);
      let v = 0;
      for (let k = 1; k <= 5; k++) v += Math.sin(TAU * ph * k) / (k * k * .9);
      this.put(s0 + i, v * env * vol * (1 - pan * .5), v * env * vol * (1 + pan * .5), send);
    }
  }
  kick(t, vol) { const s0 = Math.floor(t * SR); for (let i = 0; i < 6000; i++) { const tt = i / SR, v = Math.sin(TAU * (48 * tt + 9 * (1 - Math.exp(-tt * 34)))) * Math.exp(-tt * 9) * vol; this.put(s0 + i, v, v, .05); } }
  hat(t, vol) { const s0 = Math.floor(t * SR); let last = 0; for (let i = 0; i < 1200; i++) { const n = this.rng.rnd() * 2 - 1, v = (n - last) * Math.exp(-i / 240) * vol; last = n; this.put(s0 + i, v, v * .9, .1); } }
  snare(t, vol) { const s0 = Math.floor(t * SR); for (let i = 0; i < 4000; i++) { const tt = i / SR, v = ((this.rng.rnd() * 2 - 1) * .7 + Math.sin(TAU * 190 * tt) * .5) * Math.exp(-tt * 22) * vol; this.put(s0 + i, v, v, .25); } }
  drum(t, vol) { const s0 = Math.floor(t * SR); for (let i = 0; i < 16000; i++) { const tt = i / SR, v = Math.sin(TAU * (62 * tt + 3 * (1 - Math.exp(-tt * 20)))) * Math.exp(-tt * 4) * vol; this.put(s0 + i, v, v, .5); } }
  reverb(mix = .5) {
    const combs = [1557, 1617, 1491, 1422, 1277, 1356], rv = (src, off) => {
      const out = new Float32Array(this.n);
      for (const c of combs) {
        const d = c + off, buf = new Float32Array(d);
        let p = 0;
        for (let pass = 0; pass < 2; pass++) for (let i = 0; i < this.n; i++) { const y = buf[p]; buf[p] = (pass === 0 ? src[i] : src[i]) + y * .84; p = (p + 1) % d; if (pass === 1) out[i] += y; }
      }
      return out;
    };
    const rL = rv(this.sL, 0), rR = rv(this.sR, 23);
    for (let i = 0; i < this.n; i++) { this.L[i] += rL[i] * mix * .16; this.R[i] += rR[i] * mix * .16; }
  }
}

function compose(name, o) {
  const beat = 60 / o.bpm, bars = o.bars, bar = beat * o.meter, sec = bars * bar;
  const s = new Song(sec, name.length * 991 + 7);
  const scale = SCALES[o.scale], root = o.root;
  const deg = (d, oct = 0) => { const n = scale.length, q = Math.floor(d / n), r = ((d % n) + n) % n; return root + scale[r] + 12 * (q + oct); };
  const prog = o.prog;
  let walker = 7;
  for (let b = 0; b < bars; b++) {
    const t = b * bar, d = prog[b % prog.length];
    // pads hold across the bar
    if (o.pad) for (const k of [0, 2, 4]) s.pad(t, bar * 1.15, deg(d + k, -1), o.pad, (k - 2) * .15, .8, o.bright ?? .4);
    if (o.drone) s.pad(t, bar * 1.15, deg(d, -3), o.drone, 0, .2, .1);
    // arpeggio
    if (o.arp) for (let i = 0; i < o.meter * o.arpDiv; i++) {
      if (s.rng.rnd() > (o.arpDens ?? .85)) continue;
      const tt = t + i * beat / o.arpDiv, k = [0, 2, 4, 7, 4, 2][i % 6];
      const m = deg(d + k, o.arpOct ?? 0);
      (o.arp === 'bell' ? s.bell(tt, m, .13, Math.sin(i), .9, 1.6) : s.pluck(tt, m, .24, Math.sin(i * 1.3) * .6, .5));
    }
    // a wandering melody that stays on the scale
    if (o.melody) {
      const steps = o.meter * (o.melDiv ?? 1);
      for (let i = 0; i < steps; i++) {
        if (s.rng.rnd() > o.melDens) continue;
        walker += Math.floor(s.rng.rnd() * 5) - 2;
        walker = Math.max(3, Math.min(14, walker));
        const m = deg(walker, o.melOct ?? 0), tt = t + i * beat / (o.melDiv ?? 1), dur = beat / (o.melDiv ?? 1) * (1 + Math.floor(s.rng.rnd() * 3));
        if (o.melody === 'lead') s.lead(tt, dur, m, .15, .1, .6);
        else if (o.melody === 'bell') s.bell(tt, m, .2, -.2, .9, 3);
        else s.pluck(tt, m, .3, -.1, .6);
      }
    }
    if (o.drums) for (let i = 0; i < o.meter * 2; i++) {
      const tt = t + i * beat / 2;
      if (o.drums === 'march') { if (i % 2 === 0) s.drum(tt, .35); if (i % 4 === 2) s.snare(tt, .1); }
      if (o.drums === 'club') { if (i % 2 === 0) s.kick(tt, .6); if (i % 2 === 1) s.hat(tt, .1); if (i % 4 === 2) s.snare(tt, .16); s.hat(tt + beat / 4, .05); }
      if (o.drums === 'war') { if (i % 2 === 0) s.drum(tt, .55); if (i % 3 === 0) s.drum(tt, .3); if (i % 4 === 3) s.snare(tt, .2); }
    }
  }
  s.reverb(o.verb ?? .7);
  writeWav('mus_' + name, s.L, s.R, true);
  console.log('track', name, sec.toFixed(0) + 's');
}

compose('title', { bpm: 52, meter: 4, bars: 12, scale: 'phrygian', root: 50, prog: [0, -2, 1, 0, -3, -2, 0, 1], pad: .5, drone: .5, arp: 'bell', arpDiv: 1, arpDens: .5, arpOct: 1, melody: 'bell', melDens: .3, melOct: 0 });
compose('dark', { bpm: 58, meter: 4, bars: 14, scale: 'minor', root: 45, prog: [0, 5, 3, 4, 0, 5, 1, 4], pad: .45, drone: .5, arp: 'pluck', arpDiv: 1, arpDens: .6, melody: 'pluck', melDens: .35, melOct: 0 });
compose('astral', { bpm: 112, meter: 4, bars: 24, scale: 'harmonic', root: 45, prog: [0, 0, 5, 4], pad: .22, drone: .3, arp: 'bell', arpDiv: 2, arpDens: .9, arpOct: 1, drums: 'club', melody: 'lead', melDens: .4, melDiv: 2, melOct: 0, verb: .4, bright: .9 });
compose('light', { bpm: 66, meter: 3, bars: 18, scale: 'lydian', root: 53, prog: [0, 1, 4, 3, 0, 5, 1, 4], pad: .35, arp: 'pluck', arpDiv: 2, arpDens: .95, arpOct: 1, melody: 'bell', melDens: .5, melOct: 1 });
compose('space', { bpm: 44, meter: 4, bars: 10, scale: 'dorian', root: 47, prog: [0, 3, 1, 4], pad: .5, drone: .55, arp: 'bell', arpDiv: 2, arpDens: .35, arpOct: 2, melody: 'bell', melDens: .22, melOct: 1, bright: .8, verb: 1 });
compose('adventure', { bpm: 92, meter: 4, bars: 20, scale: 'dorian', root: 50, prog: [0, 3, 4, 0, 5, 3, 4, 4], pad: .28, arp: 'pluck', arpDiv: 2, arpDens: .9, melody: 'lead', melDens: .6, melOct: 1, drums: 'march', verb: .5 });
compose('ages', { bpm: 104, meter: 3, bars: 26, scale: 'major', root: 55, prog: [0, 3, 4, 0, 5, 1, 4, 0], pad: .2, arp: 'pluck', arpDiv: 2, arpDens: 1, melody: 'lead', melDens: .75, melDiv: 2, melOct: 1, drums: 'march', verb: .45 });
compose('boss', { bpm: 138, meter: 4, bars: 24, scale: 'phrygian', root: 40, prog: [0, 1, 0, -2], pad: .24, drone: .4, arp: 'pluck', arpDiv: 2, arpDens: 1, arpOct: 1, melody: 'lead', melDens: .5, melDiv: 2, melOct: 1, drums: 'war', verb: .35, bright: .9 });

// ---- sound effects ----
const R = makeNoise(77);
const noise = () => R.rnd() * 2 - 1;
function fx(name, sec, fn) {
  const n = Math.floor(sec * SR), a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = fn(i / SR, i / n);
  writeWav('sfx_' + name, a, null, false);
}
const env = (t, a, d) => Math.min(1, t / a) * Math.exp(-t * d);
function filtered(sec, cutoff, fn) { let y = 0; return (t, u) => { const c = typeof cutoff === 'function' ? cutoff(u) : cutoff; y += (noise() - y) * c; return y * fn(t, u); }; }
const sweep = (f0, f1, t, sec) => { const k = Math.log(f1 / f0) / sec; return f0 * (Math.exp(k * t) - 1) / k; };

fx('jump', .18, (t) => Math.sin(TAU * sweep(240, 600, t, .18)) * env(t, .005, 16) * .5);
fx('jump2', .26, (t) => (Math.sin(TAU * sweep(420, 1200, t, .26)) + Math.sin(TAU * sweep(630, 1800, t, .26)) * .5) * env(t, .005, 12) * .4);
fx('land', .2, filtered(.2, .12, (t) => env(t, .002, 26)));
fx('step', .09, filtered(.09, .3, (t) => env(t, .002, 60) * .7));
fx('swing', .24, filtered(.24, (u) => .08 + Math.sin(u * 3.14) * .42, (t, u) => Math.sin(u * 3.14) * .75));
fx('hit', .16, (t) => (noise() * env(t, .001, 36) + Math.sin(TAU * 180 * t) * env(t, .001, 22)) * .8);
fx('hurt', .3, (t) => (Math.sin(TAU * sweep(300, 120, t, .3)) + noise() * .3) * env(t, .005, 10) * .6);
fx('kill', .5, (t) => (Math.sin(TAU * sweep(420, 60, t, .5)) * .7 + noise() * .25) * env(t, .005, 6));
fx('bolt', .35, (t) => (Math.sin(TAU * sweep(1400, 220, t, .35)) * .6 + Math.sin(TAU * sweep(2100, 330, t, .35)) * .3) * env(t, .005, 8));
fx('block', .14, (t) => (Math.sin(TAU * 2100 * t) + Math.sin(TAU * 3170 * t) * .7 + noise() * .4) * env(t, .001, 40) * .5);
fx('roll', .3, filtered(.3, .1, (t, u) => Math.sin(u * 3.14) * .8));
fx('dash', .3, filtered(.3, (u) => .5 - u * .4, (t, u) => (1 - u) * .8));
fx('potion', .5, (t) => (Math.sin(TAU * (400 + Math.sin(t * 60) * 120) * t)) * env(t, .01, 6) * .4);
fx('levelup', 1.1, (t) => { let v = 0; [523, 659, 784, 1047].forEach((f, i) => { const s = t - i * .1; if (s > 0) v += Math.sin(TAU * f * s) * Math.exp(-s * 3.4); }); return v * .3; });
fx('vision', 1.8, (t) => { let v = 0; [988, 1319, 1976, 2637].forEach((f, i) => { const s = t - i * .14; if (s > 0) v += Math.sin(TAU * f * s + 2 * Math.exp(-s * 5) * Math.sin(TAU * f * 3 * s)) * Math.exp(-s * 2.2); }); return v * .24; });
fx('quest', 1, (t) => { let v = 0; [392, 494, 587].forEach((f, i) => { const s = t - i * .13; if (s > 0) v += (Math.sin(TAU * f * s) + .4 * Math.sin(TAU * 2 * f * s)) * Math.exp(-s * 3); }); return v * .28; });
fx('waystone', 1.4, (t) => (Math.sin(TAU * 196 * t) + Math.sin(TAU * 294 * t) + Math.sin(TAU * 440 * t + Math.sin(t * 9))) * env(t, .3, 2) * .22);
fx('talk', .08, (t) => Math.sin(TAU * 520 * t) * env(t, .002, 40) * .22);
fx('click', .05, (t) => Math.sin(TAU * 1200 * t) * env(t, .001, 90) * .3);
fx('buy', .3, (t) => (Math.sin(TAU * 1760 * t) + Math.sin(TAU * 2637 * Math.max(0, t - .07))) * env(t, .002, 12) * .25);
fx('deny', .22, (t) => Math.sin(TAU * 140 * t) * env(t, .005, 10) * .5);
fx('alert', .3, (t) => (Math.sin(TAU * sweep(200, 90, t, .3)) + noise() * .2) * env(t, .01, 8) * .3);
fx('slam', .7, (t) => (Math.sin(TAU * sweep(120, 40, t, .7)) + noise() * .5 * Math.exp(-t * 12)) * env(t, .002, 5) * .9);
fx('meteor', .6, filtered(.6, (u) => .4 * (1 - u) + .03, (t, u) => env(t, .002, 4)));
fx('bossdead', 2.4, (t) => (Math.sin(TAU * sweep(300, 30, t, 2.4)) + noise() * .4 * Math.exp(-t * 1.6)) * env(t, .01, 1.4) * .8);
fx('death', 1.2, (t) => Math.sin(TAU * sweep(240, 50, t, 1.2)) * env(t, .01, 2.4) * .6);
fx('pad', .3, (t) => Math.sin(TAU * sweep(180, 900, t, .3)) * env(t, .002, 9) * .5);
fx('mantle', .14, filtered(.14, .2, (t) => env(t, .002, 24) * .6));
fx('whistle', .6, (t) => Math.sin(TAU * (1500 + Math.sin(t * 20) * 240) * t) * Math.sin(Math.min(1, t / .6) * 3.14) * .3);
console.log('audio done');
