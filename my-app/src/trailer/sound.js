/* Sound for the countdown, made in the browser (no audio files): a low boom as the first light comes on, a
   big drum on every number with an orchestra building behind it, a heartbeat between the last five, a breath
   held as the lights fall into one point, and the hit at zero. Then it rings out into silence. */
import { soundtrack } from '../sound/kit';
import { COUNT, END, TL } from './timeline';

// the bass walks down while everything else climbs: D minor, for tension
const ROOTS = [0, 0, -2, -2, -4, -4, -5, -5, -7, -5];
const CHORDS = { 0: [0, 3, 7], '-2': [-2, 2, 5], '-4': [-4, 0, 3], '-7': [-7, -4, 0], '-5': [-5, -1, 2] };

export const countdownSound = soundtrack(END + 2.4, (k) => {
  // --- first light, then the wave through the crowd
  k.into('crash', TL.spark, 0.2, { length: 0.8 });
  k.boom(TL.spark, 0.75);
  k.hit('gong', TL.spark, 0.45, { send: 0.6, rate: 0.75 });
  k.bell(TL.spark, 24, 0.14);
  k.air(TL.wave, 2.1, { from: 200, to: 3200, gain: 0.5, attack: 1.7, pan: [-0.8, 0.8], q: 0.8 });
  k.strings(TL.wave, [-24, -12, -5, 0], TL.first - TL.wave, 0.4, { attack: 1.8, release: 0.3, from: 260, to: 1800 });
  k.into('crash', TL.first, 0.4, { length: 1.5 });
  k.hit('taiko', TL.first - 0.25, 0.3);
  k.hit('taiko', TL.first - 0.125, 0.42);

  // --- 10 to 1
  for (let i = 0; i < COUNT; i++) {
    const t = TL.first + i;
    const near = i / (COUNT - 1);
    const root = ROOTS[i];
    const chord = CHORDS[root];
    const last = i === COUNT - 1;
    const length = last ? TL.sink - t : 0.95;
    k.boom(t, 0.55 + 0.35 * near);
    k.hit('dhol', t, 0.4 + 0.3 * near, { pan: 0.2, rate: 1 + near * 0.12 });
    k.bell(t, 12 + (i % 2 ? 7 : 0), 0.1 + 0.05 * near, { pan: i % 2 ? 0.4 : -0.4 });
    k.brass(t, [root - 24, root - 12, ...(i > 4 ? [root - 5] : [])], last ? length : 0.6, 0.35 + 0.35 * near, { to: 900 + 1700 * near });
    k.strings(t, chord.map((s) => s + 12), length, 0.12 + 0.26 * near, { attack: 0.2, release: 0.12, from: 700 + 1500 * near, to: 1200 + 4200 * near });
    if (i >= 5) k.choir(t, chord.map((s) => s + 12), length, 0.16 + 0.1 * (i - 5), { attack: 0.18, release: 0.2 });
    // bows and a clock, twice as fast from "5"
    const steps = i < 5 ? 4 : 8;
    for (let n = 0; n < steps; n++) {
      const at = t + n / steps;
      if (at > TL.sink) break;
      k.bow(at, [root - 12 + [0, 7, 12, 7][n % 4], root + [0, 7, 12, 7][n % 4]], (n % 4 ? 0.28 : 0.42) * (0.5 + 0.7 * near), { pan: n % 2 ? 0.3 : -0.3 });
      k.hit('tick', at, (n ? 0.1 : 0.2) + 0.06 * near, { pan: n % 2 ? 0.55 : -0.55, send: 0.3 });
    }
    // a heartbeat in the last five, then the drums run
    if (i >= COUNT - 5 && !last) { k.hit('kick', t + 0.5, 0.5); k.hit('kick', t + 0.66, 0.32); k.hit('taiko', t + 0.5, 0.26 + 0.05 * (i - 5)); }
    if (i >= COUNT - 3) for (const n of [0.25, 0.375, 0.625, 0.75, 0.875]) if (t + n < TL.sink) k.hit('taiko', t + n, 0.22 + 0.24 * n, { rate: 1.18 + n * 0.25, pan: n > 0.5 ? 0.35 : -0.35 });
  }

  // --- the rise, and the held breath
  k.riser(TL.zero - 4, TL.sink, 0.62);
  k.into('crash', TL.zero, 0.75, { length: TL.zero - TL.sink });
  k.into('gong', TL.zero, 0.5, { length: TL.zero - TL.sink });
  k.hit('kick', TL.sink, 0.5);

  // --- zero
  k.boom(TL.zero, 1);
  k.hit('taiko', TL.zero, 0.9, { rate: 0.72, send: 0.6 });
  k.sub(TL.zero, 0.8, { from: 84, to: 26, length: 2.6 });
  k.hit('crash', TL.zero, 0.6, { send: 0.6 });
  k.hit('gong', TL.zero, 0.6, { rate: 0.7, send: 0.6 });
  k.brass(TL.zero, [-24, -12, -5, 0, 7], 0.7, 0.8, { from: 2600, to: 500 });
  k.choir(TL.zero, [0, 7, 12, 16], 0.6, 0.6, { attack: 0.02, release: 1.6 });
}, { drive: 1.3, fade: 1.4 });
