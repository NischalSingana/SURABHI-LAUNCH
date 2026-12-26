/* The struck and plucked instruments, worked out sample by sample (no audio files). Each function returns
   a list of numbers between -1 and 1 for a sound that starts at once. */
import { dice } from '../lib/dice';

export const RATE = 44100;
const TAU = Math.PI * 2;

const make = (seconds, seed, fill) => {
  const d = new Float32Array(Math.ceil(seconds * RATE));
  const random = dice(seed);
  fill(d, () => random() * 2 - 1, random);
  let peak = 0;
  for (const v of d) peak = Math.max(peak, Math.abs(v));
  const fade = Math.min(d.length, 400);
  for (let i = 0; i < d.length; i++) d[i] = (d[i] / (peak || 1)) * Math.min(1, (d.length - i) / fade);
  return d;
};
// filters that remember their last value
const low = (freq) => {
  const k = 1 - Math.exp((-TAU * freq) / RATE);
  let y = 0;
  return (x) => (y += k * (x - y));
};
const high = (freq) => {
  const l = low(freq);
  return (x) => x - l(x);
};
// a drum whose pitch falls as the skin settles
const drum = (seconds, seed, { from, to, bend, ring, click, drive = 1.4, second = 0 }) => make(seconds, seed, (d, noise) => {
  const slap = low(2600);
  let a = 0;
  let b = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / RATE;
    const f = to + (from - to) * Math.exp(-t * bend);
    a += (TAU * f) / RATE;
    b += (TAU * f * 1.59) / RATE;
    d[i] = Math.tanh(drive * (Math.sin(a) * Math.exp(-t * ring) + second * Math.sin(b) * Math.exp(-t * ring * 2.2) + click * slap(noise()) * Math.exp(-t * 55)));
  }
});
// many partials that don't line up: metal
const metal = (seconds, seed, partials, { hiss = 0, bloom = 0 } = {}) => make(seconds, seed, (d, noise, random) => {
  for (const [freq, level, ring] of partials) {
    const phase = random() * TAU;
    const step = (TAU * freq) / RATE;
    for (let i = 0; i < d.length; i++) {
      const t = i / RATE;
      d[i] += Math.sin(phase + step * i) * level * Math.exp(-t * ring) * (bloom ? 1 - Math.exp(-t * bloom) : 1);
    }
  }
  if (hiss) {
    const h = high(5200);
    for (let i = 0; i < d.length; i++) d[i] += h(noise()) * hiss * Math.exp((-i / RATE) * 2.6);
  }
});

export const SAMPLES = {
  // --- big drums
  taiko: () => drum(2.4, 1, { from: 128, to: 47, bend: 16, ring: 2.5, click: 1.5, second: 0.4, drive: 1.9 }),
  kick: () => drum(0.6, 2, { from: 190, to: 46, bend: 34, ring: 7, click: 0.5, drive: 1.8 }),
  dhol: () => drum(0.7, 3, { from: 150, to: 74, bend: 20, ring: 7, click: 1.6, second: 0.5, drive: 1.7 }),
  tili: () => make(0.3, 4, (d, noise) => { // the dhol's thin side, hit with a cane
    const h = high(900);
    for (let i = 0; i < d.length; i++) {
      const t = i / RATE;
      d[i] = h(noise()) * Math.exp(-t * 42) * 0.8 + Math.sin(TAU * 392 * t) * Math.exp(-t * 26) * 0.7 + Math.sin(TAU * 731 * t) * Math.exp(-t * 34) * 0.4;
    }
  }),
  // --- tabla
  ge: () => make(0.9, 5, (d, noise) => { // the left hand presses the skin and the note swoops
    const slap = low(1400);
    let a = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / RATE;
      a += (TAU * (72 + 62 * (1 - Math.exp(-t * 11)) * Math.exp(-t * 2.6))) / RATE;
      d[i] = Math.tanh(1.5 * (Math.sin(a) * Math.exp(-t * 4.4) + 0.22 * Math.sin(a * 2) * Math.exp(-t * 7) + slap(noise()) * Math.exp(-t * 90)));
    }
  }),
  na: () => make(0.6, 6, (d, noise) => { // a tuned drum: its overtones really are 2, 3, 4, 5
    const h = high(1800);
    for (let i = 0; i < d.length; i++) {
      const t = i / RATE;
      let v = h(noise()) * Math.exp(-t * 170) * 0.9;
      for (const [n, level, ring] of [[1, 0.2, 9], [2, 1, 9], [3, 0.75, 12], [4, 0.32, 17], [5, 0.2, 24]]) v += Math.sin(TAU * 293.66 * n * t) * level * Math.exp(-t * ring) * 0.6;
      d[i] = v;
    }
  }),
  te: () => make(0.16, 7, (d, noise) => {
    const l = low(2100);
    for (let i = 0; i < d.length; i++) d[i] = l(noise()) * Math.exp((-i / RATE) * 60) + Math.sin((TAU * 330 * i) / RATE) * Math.exp((-i / RATE) * 70) * 0.4;
  }),
  // --- small things
  clap: () => make(0.4, 8, (d, noise) => {
    const h = high(850);
    const l = low(6500);
    for (let i = 0; i < d.length; i++) {
      const t = i / RATE;
      let e = Math.exp(-Math.max(0, t - 0.03) * 17) * (t > 0.03 ? 1 : 0);
      for (const at of [0, 0.011, 0.021]) if (t >= at) e += Math.exp(-(t - at) * 260) * 0.8;
      d[i] = l(h(noise())) * e;
    }
  }),
  shaker: () => make(0.09, 9, (d, noise) => {
    const h = high(6200);
    for (let i = 0; i < d.length; i++) d[i] = h(noise()) * Math.sin((Math.PI * i) / d.length) ** 2;
  }),
  tick: () => make(0.05, 10, (d, noise) => {
    const h = high(2400);
    for (let i = 0; i < d.length; i++) d[i] = h(noise()) * Math.exp((-i / RATE) * 240) + Math.sin((TAU * 2300 * i) / RATE) * Math.exp((-i / RATE) * 190) * 0.6;
  }),
  ghungroo: () => make(0.5, 11, (d, _, random) => { // ankle bells: a handful of tiny ones, never quite together
    for (let n = 0; n < 26; n++) {
      const [at, f, level] = [Math.floor(random() ** 2 * 0.09 * RATE), 3600 + random() * 6200, 0.3 + random()];
      for (let i = at; i < d.length; i++) d[i] += Math.sin((TAU * f * (i - at)) / RATE) * level * Math.exp((-(i - at) / RATE) * (16 + n));
    }
  }),
  page: () => make(0.34, 12, (d, noise) => { // a sheet of paper turning
    const h = high(1700);
    const l = low(8200);
    const flap = low(38);
    for (let i = 0; i < d.length; i++) {
      const k = i / d.length;
      d[i] = l(h(noise())) * Math.sin(Math.PI * k ** 0.7) * (0.25 + Math.abs(flap(noise())) * 9);
    }
  }),
  splat: () => make(0.4, 13, (d, noise) => { // wet paint
    let a = 0;
    let y = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / RATE;
      const k = 1 - Math.exp((-TAU * (250 + 5200 * Math.exp(-t * 26))) / RATE);
      y += k * (noise() - y);
      a += (TAU * (170 + 620 * Math.exp(-t * 34))) / RATE;
      d[i] = y * Math.exp(-t * 15) * 1.3 + Math.sin(a) * Math.exp(-t * 19) * 0.6;
    }
  }),
  shutter: () => make(0.13, 14, (d, noise) => {
    const h = high(2900);
    for (let i = 0; i < d.length; i++) {
      const t = i / RATE;
      d[i] = h(noise()) * (Math.exp(-t * 330) + (t > 0.055 ? Math.exp(-(t - 0.055) * 210) * 0.8 : 0));
    }
  }),
  shatter: () => make(1.6, 15, (d, noise, random) => { // stone and glass
    const l = low(900);
    for (let i = 0; i < d.length; i++) d[i] = Math.tanh(l(noise()) * 9 * Math.exp((-i / RATE) * 9)) * 0.9;
    for (let n = 0; n < 90; n++) {
      const at = Math.floor(random() ** 2.2 * 1.1 * RATE);
      const [f, level, ring] = [1100 + random() ** 1.6 * 8200, 0.1 + random() * 0.32, 28 + random() * 70];
      for (let i = at; i < Math.min(d.length, at + 9000); i++) d[i] += Math.sin((TAU * f * (i - at)) / RATE) * level * Math.exp((-(i - at) / RATE) * ring);
    }
  }),
  // --- metal
  crash: () => metal(3.4, 16, Array.from({ length: 70 }, (_, i) => [420 * 1.052 ** i * (1 + ((i * 7919) % 13) / 90), 0.5 / (1 + i * 0.012), 1.1 + i * 0.035]), { hiss: 2.4 }),
  gong: () => metal(5.5, 17, [[73, 1, 0.5], [109, 0.8, 0.6], [147, 0.7, 0.7], [193, 0.6, 0.8], [251, 0.5, 0.9], [322, 0.45, 1], [408, 0.4, 1.2], [517, 0.36, 1.4], [660, 0.3, 1.6], [842, 0.26, 1.9], [1090, 0.2, 2.2], [1420, 0.16, 2.6], [1880, 0.12, 3]], { bloom: 7 }),
  bell: () => metal(4, 18, [[0.5, 0.35, 0.8], [1, 1, 1], [1.189, 0.6, 1.4], [1.5, 0.42, 1.6], [2, 0.75, 1.9], [2.52, 0.3, 2.8], [2.67, 0.26, 3], [3.01, 0.3, 3.4], [4.17, 0.2, 4.8], [5.43, 0.14, 6.5]].map(([r, l, k]) => [r * 587.33, l, k])),
  // a tuned chime, for sparkle
  chime: () => metal(2.2, 19, [[587.33, 1, 2.2], [587.33 * 2.76, 0.45, 4], [587.33 * 5.4, 0.22, 7]]),
};

/** A plucked string (Karplus and Strong): a burst of noise going round and round a loop as long as the note.
    bright 0-1, ring in seconds; buzz is the sitar's flat bridge. */
export const string = (freq, { seconds = 2.2, bright = 0.5, ring = 1.6, buzz = 0, seed = 21 }) => make(seconds, seed + Math.round(freq), (d, noise) => {
  const damp = 0.5 * (1 - bright) + 0.02;
  const length = RATE / freq - damp;
  const n = Math.floor(length);
  const part = length - n;
  const keep = 0.001 ** (1 / (freq * ring * 2.2));
  const soft = low(1200 + bright * 9000);
  const burst = Array.from({ length: n }, () => soft(noise()));
  const pick = Math.floor(n * 0.17); // plucked near the bridge
  const at = (i) => (i < 1 ? 0 : d[i] * (1 - part) + d[i - 1] * part);
  for (let i = 0; i < d.length; i++) {
    const first = i < n ? burst[i] - (i >= pick ? burst[i - pick] : 0) : 0;
    d[i] = first + (i > n ? keep * ((1 - damp) * at(i - n) + damp * at(i - n - 1)) : 0);
  }
  if (buzz) {
    const h = high(700);
    for (let i = 0; i < d.length; i++) d[i] = d[i] * (1 - buzz * 0.4) + h(Math.tanh(d[i] * 7)) * buzz * 0.34 * Math.exp((-i / RATE) * 1.3);
  }
});
