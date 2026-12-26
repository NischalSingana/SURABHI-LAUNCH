/* Sound for the show, made in the browser (no audio files). A tanpura drone and a tabla pulse carry it;
   every competition lands on its third beat with a sound of its own. */
import { BEAT, FINALE, FIRST, HIT, STEP, TL, startOf } from './timeline';

const SA = 146.83; // D: everything is tuned to this
const NOTES = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3]; // Raga Bhoopali

/** at: where the show is right now, in seconds (negative = it has not started yet). Anything already past
    is left out. to: where the sound goes, so it can be cut off. */
export function schedule(ctx, at, to = ctx.destination) {
  const zero = ctx.currentTime - at;
  const due = (when) => zero + when >= ctx.currentTime;

  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -16;
  out.ratio.value = 6;
  const master = ctx.createGain();
  master.gain.value = 0.7;
  out.connect(master).connect(to);

  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const hall = ctx.createConvolver();
  const tail = ctx.createBuffer(2, ctx.sampleRate * 2.4, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = tail.getChannelData(ch);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  }
  hall.buffer = tail;
  const wet = ctx.createGain();
  wet.gain.value = 0.25;
  hall.connect(wet).connect(out);

  const env = (when, attack, peak, length, pan = 0) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, zero + when);
    g.gain.exponentialRampToValueAtTime(peak, zero + when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, zero + when + length);
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    g.connect(p);
    p.connect(out);
    p.connect(hall);
    return g;
  };
  const tone = (when, from, to, bend, peak, length, { type = 'sine', attack = 0.004, pan = 0 } = {}) => {
    if (!due(when)) return;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, zero + when);
    o.frequency.exponentialRampToValueAtTime(to, zero + when + bend);
    o.connect(env(when, attack, peak, length, pan));
    o.start(zero + when);
    o.stop(zero + when + length);
  };
  const hiss = (when, type, from, to, peak, length, { attack = 0.003, q = 0.8, pan = 0 } = {}) => {
    if (!due(when)) return;
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, zero + when);
    f.frequency.exponentialRampToValueAtTime(to, zero + when + length);
    s.connect(f).connect(env(when, attack, peak, length, pan));
    s.start(zero + when);
    s.stop(zero + when + length);
  };
  // a plucked string: a few harmonics that die away at different speeds
  const pluck = (when, freq, peak, length = 1.4, pan = 0) => {
    for (const [n, level] of [[1, 1], [2, 0.5], [3, 0.32], [4, 0.16], [6, 0.08]]) {
      tone(when, freq * n * 1.004, freq * n, 0.05, peak * level, length / (0.6 + n * 0.4), { pan });
    }
  };
  const ge = (when, hard) => { tone(when, 150, 72, 0.14, hard, 0.5); tone(when, 88, 98, 0.2, hard * 0.4, 0.4); };
  const na = (when, hard, pan = 0.15) => { tone(when, SA * 3, SA * 2.96, 0.05, hard * 0.5, 0.22, { type: 'triangle', pan }); hiss(when, 'bandpass', 3200, 1800, hard * 0.4, 0.05, { pan }); };
  const boom = (when, hard = 1) => { tone(when, 110, 34, 0.45, hard, 1.5); hiss(when, 'lowpass', 2600, 160, hard * 0.4, 0.6); };

  // --- the drone, under everything
  const drone = (when, length, level) => {
    if (zero + when + length < ctx.currentTime) return;
    const from = Math.max(zero + when, ctx.currentTime);
    const to = zero + when + length;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(260, from);
    f.frequency.linearRampToValueAtTime(1500, to - 1);
    g.gain.setValueAtTime(0.0001, from);
    g.gain.exponentialRampToValueAtTime(level, from + 1);
    g.gain.setValueAtTime(level, to - 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, to);
    f.connect(g).connect(out);
    for (const [ratio, cents] of [[0.5, -4], [0.5, 5], [0.75, 0], [1, 3]]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = SA * ratio;
      o.detune.value = cents;
      o.connect(f);
      o.start(from);
      o.stop(to);
    }
  };
  drone(0, HIT, 0.035);

  // --- the click, then the deck gathering: eight cards
  boom(0, 0.7);
  for (let i = 0; i < 8; i++) hiss(0.25 + i * 0.09, 'bandpass', 1800 + i * 260, 900, 0.16, 0.12, { q: 2, pan: (i - 3.5) / 5 });
  hiss(FIRST - 0.9, 'bandpass', 300, 3200, 0.35, 0.95, { attack: 0.85, q: 1.4 });

  const signature = [
    (t, hit) => { // Chitrakala: wet splats
      for (const [d, f, pan] of [[-0.75, 900, -0.5], [-0.48, 620, 0.4], [-0.3, 1200, 0.1], [-0.12, 760, -0.2], [0, 420, 0.2]]) {
        hiss(hit + d, 'lowpass', f * 4, f * 0.4, 0.5, 0.16, { pan });
        tone(hit + d, f, f * 0.35, 0.09, 0.2, 0.14, { pan });
      }
    },
    (t, hit) => { // Sahitya: a flurry of pages, then bells
      for (let i = 0; i < 12; i++) hiss(t + 0.45 + i * 0.075, 'highpass', 2400 + (i % 4) * 700, 5200, 0.1 + 0.05 * (i % 3), 0.09, { attack: 0.03, pan: Math.sin(i * 2) * 0.6 });
      [4, 5, 7].forEach((n, i) => tone(hit + i * BEAT * 0.5, SA * 2 * NOTES[n], SA * 2 * NOTES[n], 0.1, 0.13, 1.8, { pan: (i - 1) * 0.4 }));
    },
    (t, hit) => { // Vastranaut: footsteps on the ramp, and shutters
      for (let i = 0; i < 4; i++) { tone(hit + i * BEAT, 58, 44, 0.12, 0.7, 0.3); hiss(hit + i * BEAT, 'highpass', 5000, 8000, 0.12, 0.05); }
      for (const d of [0.12, 0.6, 0.86, 1.4]) { hiss(hit + d, 'bandpass', 5200, 4200, 0.2, 0.03, { q: 3, pan: d - 0.7 }); hiss(hit + d + 0.06, 'bandpass', 3800, 3000, 0.16, 0.03, { q: 3, pan: d - 0.7 }); }
    },
    (t, hit) => { // Cine Carnival: the projector running down to a stop
      for (let k = 0, d = 0; d < 1.0; k++, d += 0.028 + 0.0035 * k * 0.6) hiss(t + 0.42 + d, 'bandpass', 2300, 1700, 0.2, 0.025, { q: 4, pan: 0.2 });
      [0, 2, 3].forEach((n) => tone(hit, SA * NOTES[n], SA * NOTES[n], 0.1, 0.1, 2.0, { type: 'triangle', attack: 0.05 }));
    },
    (t, hit) => { // Natyaka: the curtain, then a gong
      hiss(t + 0.4, 'bandpass', 500, 1500, 0.4, 1.1, { attack: 0.7, q: 0.7 });
      for (const [r, l] of [[1, 0.3], [1.48, 0.16], [2.09, 0.12], [2.76, 0.07]]) tone(hit, SA * 0.75 * r * 1.01, SA * 0.75 * r, 0.3, l, 2.4);
    },
    (t, hit) => { // Raaga: a run up the scale, one note per few keys, then the strings answer
      NOTES.forEach((n, i) => pluck(t + 0.45 + i * 0.105, SA * 2 * n, 0.17, 0.9, (i - 4) / 6));
      [0, 3, 5, 7].forEach((n, i) => pluck(hit + 0.1 + i * 0.03, SA * NOTES[n], 0.15, 2.2, (i - 1.5) / 3));
      [5, 4, 3, 2].forEach((n, i) => pluck(hit + BEAT * (1 + i * 0.75), SA * 2 * NOTES[n], 0.15, 1.1, 0.2));
    },
    (t, hit) => { // Nrithya: ankle bells and a quick tabla run
      for (let i = 0; i < 26; i++) hiss(t + 0.45 + i * 0.1, 'bandpass', 6800 + (i % 3) * 900, 6200, 0.15 * (i % 4 ? 0.6 : 1), 0.07, { q: 6, pan: Math.sin(i) * 0.5 });
      [0, 1, 1.5, 2, 2.5, 2.75, 3, 3.25, 3.5].forEach((b, i) => (i % 3 ? na(hit + b * BEAT, 0.55) : ge(hit + b * BEAT, 0.6)));
    },
    (t, hit) => { // Kurukshetra: the crack, the silence, the slam
      hiss(t + 0.42, 'highpass', 900, 3800, 0.6, 0.35);
      tone(t + 0.42, 200, 40, 0.3, 0.7, 0.6);
      tone(hit, 73, 30, 0.6, 0.95, 1.7, { type: 'triangle' });
      tone(hit, SA * 0.5, SA * 0.5, 0.1, 0.16, 1.6, { type: 'sawtooth' });
      hiss(hit, 'lowpass', 5200, 180, 0.6, 1);
    },
  ];
  signature.forEach((play, i) => {
    const t = startOf(i);
    const hit = t + TL.turn[1];
    hiss(t, 'bandpass', 420, 2600, 0.24, 0.6, { attack: 0.35, q: 1.2, pan: i % 2 ? -0.3 : 0.3 }); // the card goes up
    if (i !== 7) boom(hit, 0.65);
    play(t, hit);
    // the pulse that carries on from one competition to the next
    for (const b of [4, 5, 6, 7]) { if (i !== 6) ge(t + b * BEAT, 0.38); if (i !== 2) na(t + (b + 0.5) * BEAT, 0.3); }
    if (i < 7) for (const b of [7.25, 7.5, 7.75]) na(t + b * BEAT, 0.34);
  });

  // --- the circle: drums that double, a rise, and the emblem closes
  for (let b = 0; b < 4; b++) { ge(FINALE + b * BEAT, 0.55); na(FINALE + (b + 0.5) * BEAT, 0.4); }
  for (let b = 4; b < 6; b += 0.5) { ge(FINALE + b * BEAT, 0.6); na(FINALE + (b + 0.25) * BEAT, 0.45); }
  for (let b = 6; b < 7.75; b += 0.25) (b % 0.5 ? na : ge)(FINALE + b * BEAT, 0.5 + (b - 6) * 0.2);
  hiss(FINALE + STEP * 0.3, 'bandpass', 240, 5200, 0.7, STEP * 0.7, { attack: STEP * 0.68, q: 1.5 });
  NOTES.forEach((n, i) => pluck(HIT - 0.72 + i * 0.075, SA * 2 * n, 0.1, 0.8, (i - 4) / 5));
  boom(HIT, 1);
  hiss(HIT, 'highpass', 4200, 7000, 0.3, 2.2);
  for (const [r, pan] of [[0.5, 0], [1, -0.4], [1.25, 0.4], [1.5, -0.2], [2, 0.2], [2.5, 0]]) {
    tone(HIT, SA * r, SA * r, 0.1, 0.13, 4.5, { type: 'triangle', attack: 0.02, pan });
    tone(HIT, SA * r * 1.004, SA * r, 0.1, 0.04, 3.4, { type: 'sawtooth', attack: 0.05, pan: -pan });
  }
  [5, 6, 7, 8].forEach((n, i) => tone(HIT + 0.3 + i * 0.16, SA * 2 * NOTES[n], SA * 2 * NOTES[n], 0.1, 0.1, 2.2, { pan: (i - 1.5) / 2 }));
}
