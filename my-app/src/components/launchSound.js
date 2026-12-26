/* The website launch, in sound: a conch calls, the drums gather while the emblem closes, a santoor climbs
   as the rangoli lights up, and everything lands when it is whole. */
import { soundtrack } from '../sound/kit';

export const HIT = 4.2; //  LAUNCH_MS in LaunchStage.jsx
const END = 5.85; //        just before the site opens and cuts the sound off
const SCALE = [0, 2, 4, 7, 9]; // Raga Bhoopali

export const launchSound = soundtrack(END, (k) => {
  // --- the call
  k.conch(-0.7, 2.3, 0.62);
  k.boom(0, 0.42);
  k.hit('gong', 0, 0.3, { send: 0.5 });
  [[-0.35, -5], [0, 0], [0.4, 0], [0.8, -12], [1.4, -5], [1.8, 0], [2.2, 0], [2.6, -12]].forEach(([t, s], i) => k.tanpura(t, s, 0.34, { pan: i % 2 ? 0.3 : -0.3 }));
  k.strings(0, [-24, -12, -5, 0, 7], HIT - 0.16, 0.5, { attack: 3, release: 0.12, from: 320, to: 4600 });
  k.choir(1.7, [0, 7, 12], HIT - 1.88, 0.34, { attack: 2.1, release: 0.15 });

  // --- the drums come closer and closer together
  let t = 0.5;
  for (let i = 0; t < HIT - 0.22; i++) {
    const near = t / HIT;
    const hard = 0.16 + near * near * 0.34;
    if (i % 4 === 0) k.hit('ge', t, hard);
    if (i % 2 === 0) k.hit('dhol', t, hard * 0.8, { pan: -0.25 });
    k.hit(i % 2 ? 'na' : 'tili', t, hard * 0.55, { pan: 0.3 });
    t += Math.max(0.068, 0.36 * (1 - near) ** 1.15);
  }
  [2.1, 2.8, 3.3, 3.65, 3.9].forEach((at, i) => k.hit('taiko', at, 0.24 + i * 0.05, { send: 0.35, rate: 1 + i * 0.045 }));

  // --- one note for every step of the rings
  for (let i = 0; i < 24; i++) {
    const lit = (i + 1) / 25;
    const u = lit < 0.5 ? Math.cbrt(lit / 4) : 1 - Math.cbrt((1 - lit) * 2) / 2; // easeInOut, the other way round
    k.santoor(u * HIT, SCALE[i % 5] + 12 * Math.floor(i / 5), 0.16 + 0.2 * lit, { pan: Math.sin(i * 0.9) * 0.6 });
  }
  k.riser(1.5, HIT - 0.12, 0.45); // stops just short: a breath, then the landing
  k.into('crash', HIT, 0.42, { length: 2.2 });

  // --- whole
  k.boom(HIT, 1);
  k.hit('dhol', HIT, 0.7);
  k.hit('gong', HIT, 0.5, { send: 0.5, rate: 1 });
  k.brass(HIT, [-24, -12, -5, 0], 1.0, 0.75);
  k.strings(HIT, [0, 7, 12, 16, 19], 1.2, 0.5, { attack: 0.03, from: 5200, to: 2200 });
  k.choir(HIT, [0, 7, 12, 16], 1.2, 0.65, { attack: 0.06 });
  k.conch(HIT, 1.2, 0.3, { pan: 0.3 });
  k.bell(HIT, 24, 0.34);
  [24, 28, 31, 36, 40, 43].forEach((s, i) => k.chime(HIT + 0.1 + i * 0.085, s, 0.2, { pan: (i - 2.5) / 3 }));
}, { drive: 1.25, fade: 0.5 });
