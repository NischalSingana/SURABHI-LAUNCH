/* The music of the registrations show, made in the browser (no audio files). One pulse and one tune run all
   the way through; every competition lands on its third beat and plays the tune in its own voice. */
import { soundtrack } from '../sound/kit';
import { BEAT, FINALE, FIRST, HIT, TL, startOf } from './timeline';

// the harmony, one chord to a competition (semitones above D): bright, then theatre's shadow, then the arena
const CHORDS = [
  { root: 0, notes: [0, 4, 7, 12] }, //    Chitrakala: D
  { root: -7, notes: [-3, 0, 5, 9] }, //   Sahitya: G
  { root: -3, notes: [-3, 0, 4, 9] }, //   Vastranaut: B minor
  { root: -5, notes: [-1, 2, 7, 11] }, //  Cine Carnival: A
  { root: -4, notes: [-4, 0, 3, 8] }, //   Natyaka: B flat
  { root: 0, notes: [0, 7, 12, 16] }, //   Raaga: D
  { root: -7, notes: [-3, 0, 5, 9] }, //   Nrithya: G
  { root: 0, notes: [0, 3, 7, 12] }, //    Kurukshetra: D minor
];

// each competition's own sound. t: its start. hit: the poster lands. b(n): the nth beat
const VOICES = [
  (k, t, hit, b) => { // Chitrakala: paint thrown at a canvas, then a santoor
    [[-0.98, 0.8], [-0.8, 1.15], [-0.62, 0.9], [-0.47, 1.3], [-0.33, 1], [-0.22, 0.75], [-0.11, 1.2], [0, 0.6]].forEach(([d, rate], i) => k.hit('splat', hit + d, 0.42 + i * 0.03, { rate, pan: Math.sin(i * 2.4) * 0.7, send: 0.2 }));
    [[3.5, 12], [4, 16], [4.5, 19], [5, 24], [5.5, 21], [6, 19], [6.5, 16], [7, 19]].forEach(([n, s], i) => k.santoor(b(n), s, 0.36, { pan: i % 2 ? 0.35 : -0.35 }));
  },
  (k, t, hit, b) => { // Sahitya: a storm of pages, then a flute
    for (let i = 0; i < 17; i++) k.hit('page', t + 0.36 + i * 0.061, 0.22 + 0.2 * Math.sin((i / 16) * Math.PI), { rate: 0.85 + ((i * 7) % 5) * 0.12, pan: Math.sin(i * 1.9) * 0.85, send: 0.25 });
    k.flute([[b(3.25), 12], [b(4), 17], [b(4.75), 21], [b(5.5), 19], [b(6), 17], [b(6.5), 14]], b(7.4), 0.4, { pan: 0.15 });
    [17, 21, 24, 29].forEach((s, i) => k.chime(hit + i * 0.07, s, 0.18, { pan: (i - 1.5) / 2 }));
  },
  (k, t, hit, b) => { // Vastranaut: the runway beat, with cameras
    for (let n = 3; n < 8; n++) { k.hit('kick', b(n), 0.85, { send: 0.03 }); k.hit('shaker', b(n + 0.5), 0.5, { pan: 0.2 }); }
    for (const n of [4, 6, 7.75]) k.hit('clap', b(n), 0.55, { send: 0.35 });
    for (const n of [3, 3.75, 4.5, 5, 5.75, 6.5, 7]) k.bass(b(n), n === 4.5 || n === 6.5 ? -12 : -15, 0.15, 0.55);
    [0.1, 0.33, 0.52, 0.95, 1.02, 1.4, 1.62].forEach((d, i) => k.hit('shutter', hit + d, 0.34, { pan: Math.sin(i * 2.1) * 0.9, rate: 0.9 + (i % 3) * 0.12, send: 0.15 }));
    k.air(t + 0.45, 0.98, { from: 500, to: 3000, gain: 0.3, pan: [0.9, -0.7] });
    [[4.5, 21], [4.75, 24], [6.5, 28], [6.75, 24]].forEach(([n, s]) => k.bow(b(n), [s - 12, s], 0.42));
  },
  (k, t, hit, b) => { // Cine Carnival: the projector runs down to a stop, and the film score begins
    for (let i = 0, d = 0; d < 1.0; i++, d += 0.026 + 0.0021 * i) k.hit('tick', t + 0.4 + d, 0.42, { rate: 0.75, pan: 0.15, send: 0.08 });
    k.strings(hit, [-1, 7, 11, 14, 19], b(7.5) - hit, 0.55, { attack: 0.25, from: 1600, to: 5200 });
    k.brass(b(5), [-17, -5, 2], b(7) - b(5), 0.45);
    [[3, 19], [4, 23], [4.75, 26], [5.5, 31], [6.5, 26]].forEach(([n, s]) => k.chime(b(n), s, 0.17, { pan: -0.3 }));
  },
  (k, t, hit, b) => { // Natyaka: the curtain, a gong, and something in the shadows
    k.air(t + 0.36, 1.05, { from: 350, to: 1300, gain: 0.5, q: 0.7, pan: [0, 0] });
    for (let i = 0; i < 9; i++) k.hit('tick', t + 0.4 + i * 0.1, 0.14, { rate: 0.5 });
    k.hit('gong', hit, 0.75, { send: 0.55 });
    k.choir(hit, [-4, 0, 3, 8], b(7.3) - hit, 0.5, { attack: 0.3 });
    [[3.5, -4], [3.75, 0], [4, 3], [4.5, 8], [5, 7], [5.5, 3], [6, 0], [6.5, -1], [7, 0]].forEach(([n, s]) => k.bow(b(n), [s, s + 12], 0.55, { pan: -0.2 }));
  },
  (k, t, hit, b) => { // Raaga: one string for every key that turns, then a sitar
    [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24].forEach((s, i) => k.sitar(t + 0.42 + i * 0.092, s, 0.4, { pan: (i - 5) / 7 }));
    [0, 7, 12, 16].forEach((s, i) => k.sitar(hit + 0.02 + i * 0.025, s - 12, 0.36, { pan: (i - 1.5) / 3 }));
    [[3.5, 12], [4, 16], [4.25, 14], [4.5, 12], [5, 19], [5.5, 21], [5.75, 19], [6, 16], [6.5, 14], [6.75, 16], [7, 12]].forEach(([n, s]) => k.sitar(b(n), s, 0.5, { pan: 0.1 }));
    [3, 4, 5, 6, 7].forEach((n) => k.tanpura(b(n), n % 2 ? -5 : 0, 0.3, { pan: -0.35 }));
  },
  (k, t, hit, b) => { // Nrithya: ankle bells, and feet and tabla answering each other
    for (let i = 0; i < 11; i++) k.hit('ghungroo', t + 0.4 + i * 0.094, 0.18 + i * 0.022, { pan: Math.sin(i * 1.1) * 0.6, rate: 0.95 + (i % 3) * 0.05 });
    for (let n = 3; n < 8; n += 0.5) k.hit('ghungroo', b(n), n % 1 ? 0.24 : 0.42, { pan: n % 1 ? 0.4 : -0.2 });
    [[3, 1], [3.5, 0], [3.75, 0], [4, 1], [4.33, 0], [4.67, 0], [5, 1], [5.25, 0], [5.5, 2], [5.75, 0], [6, 1], [6.25, 2], [6.5, 0], [6.75, 2], [7, 1], [7.17, 0], [7.33, 0], [7.5, 1], [7.67, 0], [7.83, 0]].forEach(([n, stroke]) => {
      k.hit(['na', 'ge', 'te'][stroke], b(n), [0.5, 0.75, 0.45][stroke], { pan: stroke === 1 ? -0.2 : 0.25 });
      if (stroke === 1) k.hit('na', b(n), 0.4, { pan: 0.25 });
    });
    k.flute([[b(3), 17], [b(3.5), 21], [b(4), 24], [b(4.5), 21], [b(5), 19], [b(5.5), 21], [b(6), 17], [b(6.5), 19], [b(7), 14]], b(7.5), 0.34, { pan: -0.15 });
  },
  (k, t, hit, b) => { // Kurukshetra: the crack, a held breath, the slam, war drums
    k.hit('shatter', t + 0.4, 0.8, { send: 0.4 });
    k.sub(t + 0.4, 0.6, { from: 110, to: 40, length: 0.6 });
    k.into('crash', hit, 0.65, { length: 0.75 });
    k.brass(hit, [-24, -12, -5, 0], b(4.6) - hit, 0.55);
    k.brass(b(5), [-23, -11, -4, 1], b(6) - b(5), 0.48);
    k.brass(b(6.5), [-24, -12, 0, 3], b(7.6) - b(6.5), 0.5);
    for (const [n, hard] of [[3.75, 0.5], [4, 0.8], [4.5, 0.55], [4.75, 0.55], [5, 0.9], [5.75, 0.5], [6, 0.8], [6.25, 0.5], [6.5, 0.9], [7, 0.7], [7.25, 0.75], [7.5, 0.85], [7.75, 0.95]]) k.hit('taiko', b(n), hard * 0.6, { send: 0.35, rate: n % 1 ? 1.25 : 1, pan: n % 1 ? 0.3 : -0.2 });
    k.choir(hit, [0, 3, 7, 12], b(7.5) - hit, 0.4, { attack: 0.1 });
  },
];

export const registrationsSound = soundtrack(HIT + 6.2, (k) => {
  // --- the click: the deck gathers, card by card
  k.conch(-0.6, 1.9, 0.42);
  k.boom(0, 0.6);
  [[0, 0], [0.5, -5], [0.95, 0], [1.4, -12]].forEach(([t, s]) => k.tanpura(t, s, 0.32));
  for (let i = 0; i < 8; i++) {
    k.hit('page', 0.2 + i * 0.09, 0.24, { rate: 1.3 + i * 0.05, pan: (i - 3.5) / 4.5 });
    k.chime(0.25 + i * 0.09, [12, 14, 16, 19, 21, 24, 26, 28][i], 0.1, { pan: (i - 3.5) / 4.5 });
  }
  k.strings(0.1, [-24, -12, -5, 0], FIRST - 0.1, 0.4, { attack: 1.5, from: 300, to: 2200 });

  // --- eight competitions
  VOICES.forEach((voice, i) => {
    const t = startOf(i);
    const hit = t + TL.turn[1];
    const b = (n) => t + n * BEAT;
    const { root, notes } = CHORDS[i];
    const grow = i / 7; // the whole thing gets bigger as it goes

    k.air(t - 0.05, 0.6, { from: 380, to: 3400, gain: 0.34, attack: 0.36, pan: i % 2 ? [0.5, -0.6] : [-0.5, 0.6] }); // up goes the card
    if (i !== 7) k.into('crash', hit, 0.26 + 0.12 * grow, { length: 0.9 });
    k.boom(hit, 0.66 + 0.12 * grow);
    k.strings(t, notes, hit - t, 0.2 + 0.08 * grow, { attack: 0.6, release: 0.2, from: 500, to: 2400 });
    if (i !== 3) k.strings(hit, notes, b(7.8) - hit, (i === 5 ? 0.14 : 0.24) + 0.1 * grow, { attack: 0.12, from: 2600 + 1400 * grow, to: 1300 });
    if (i !== 2) for (let n = 3; n < 8; n += 0.5) k.bass(b(n), root - 12 + (n % 2 === 1.5 ? 12 : 0), 0.17, 0.32 + 0.1 * grow);

    // the pulse: tabla and dhol, with a little run into the next one
    if (i !== 6) {
      for (const n of [0, 1, 2]) k.hit('ge', b(n), 0.36);
      for (const n of [0.5, 1.5, 2.25, 2.5]) k.hit('na', b(n), 0.26, { pan: 0.25 });
      if (i !== 7 && i !== 2) {
        for (const n of [4, 5, 6, 7]) k.hit('ge', b(n), 0.55);
        for (const n of [3.5, 4.5, 4.75, 5.5, 6.5, 6.75]) k.hit('na', b(n), 0.36, { pan: 0.25 });
        if (i !== 5) for (const n of [4, 6]) k.hit('dhol', b(n), 0.34 + 0.16 * grow, { pan: -0.2 });
      }
    }
    if (i !== 1) for (let n = 3; n < 8; n += 0.25) k.hit('shaker', b(n), n % 1 ? 0.13 : 0.24, { pan: 0.45, send: 0.05 });
    if (i < 7) [7, 7.25, 7.5, 7.75].forEach((n, j) => { k.hit('dhol', b(n), 0.26 + j * 0.09, { pan: -0.25 }); k.hit('tili', b(n + 0.125), 0.2 + j * 0.05, { pan: 0.3 }); });

    voice(k, t, hit, b);
  });

  // --- the circle: B flat, C, A, with the drums doubling, and the emblem closes on D
  const f = (n) => FINALE + n * BEAT;
  k.boom(FINALE, 0.62);
  [[0, 3, [-4, 0, 3, 8]], [3, 6, [-2, 2, 5, 10]], [6, 7.7, [-5, -1, 2, 7]]].forEach(([from, to, chord], i) => {
    k.strings(f(from), [chord[0] - 12, ...chord, chord[1] + 12], f(to) - f(from), 0.3 + i * 0.07, { attack: 0.15, release: 0.15, from: 1300 + i * 900, to: 2600 + i * 1700 });
    k.choir(f(from), chord.map((s) => s + 12), f(to) - f(from), 0.22 + i * 0.07, { attack: 0.3, release: 0.2 });
    k.brass(f(from), [chord[0] - 12, chord[0]], f(to) - f(from) - 0.2, 0.26 + i * 0.07);
  });
  for (let n = 0; n < 7.7; n += n < 4 ? 0.5 : 0.25) {
    const near = n / 8;
    k.hit('dhol', f(n), 0.2 + 0.24 * near, { pan: -0.2 });
    if (n % 1 === 0) { k.hit('ge', f(n), 0.36); k.hit('taiko', f(n), 0.24 + 0.2 * near, { send: 0.35 }); }
    k.hit(n % 0.5 ? 'tili' : 'na', f(n + 0.125), 0.24 + 0.24 * near, { pan: 0.3 });
    k.bow(f(n), [[-4, 0, 3, 8], [-2, 2, 5, 10], [-5, -1, 2, 7]][n < 3 ? 0 : n < 6 ? 1 : 2].map((s) => s + 12), 0.24 + 0.24 * near);
  }
  for (let i = 0; i < 15; i++) k.santoor(HIT - 0.98 + i * 0.062, [-5, -3, 0, 2, 4][i % 5] + 12 * Math.floor(i / 5) + 5, 0.16 + i * 0.012, { pan: (i - 7) / 9 });
  k.riser(f(2), HIT - 0.12, 0.45);
  k.into('crash', HIT, 0.45, { length: 1.9 });

  // --- registrations are open
  k.boom(HIT, 1);
  k.hit('dhol', HIT, 0.7);
  k.hit('taiko', HIT, 0.6, { rate: 0.8, send: 0.5 });
  k.hit('gong', HIT, 0.5, { send: 0.5 });
  k.brass(HIT, [-24, -12, -5, 0, 4], 1.7, 0.75);
  k.strings(HIT, [0, 7, 12, 16, 19, 24], 3, 0.6, { attack: 0.04, release: 2, from: 5600, to: 1500 });
  k.choir(HIT, [0, 7, 12, 16], 2.6, 0.6, { attack: 0.08, release: 2 });
  k.conch(HIT + 0.05, 1.9, 0.34, { pan: 0.25 });
  [24, 28, 31, 36, 40, 43, 48].forEach((s, i) => k.chime(HIT + 0.12 + i * 0.09, s, 0.2, { pan: (i - 3) / 3.5 }));
  // the tune once more, over the finished page
  [[2, 12], [2.5, 16], [3, 19], [4, 24], [5, 21], [5.5, 19], [6.5, 24]].forEach(([n, s]) => k.santoor(HIT + n * BEAT, s, 0.3, { pan: 0.2 }));
  [[0, 0], [2, -5], [4, 0], [6, -12]].forEach(([n, s]) => k.tanpura(HIT + n * BEAT, s, 0.34, { pan: -0.3 }));
  k.bell(HIT + 6.5 * BEAT, 24, 0.2);
}, { drive: 1.35, fade: 2 });
