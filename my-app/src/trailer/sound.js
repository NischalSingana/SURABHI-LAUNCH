/* Sound for the countdown, made in the browser (no audio files): a low boom as the first light comes on,
   a drum on every number, a heartbeat between the last five, a rise, and the hit at zero. Then silence. */
import { COUNT, TL } from './timeline';

/** at: where the countdown is right now, in seconds (negative = it has not started yet).
    Screens that join late simply miss the sounds that have already gone. */
export function schedule(ctx, at) {
  const zero = ctx.currentTime - at; // the audio clock's time at the shared start
  const due = (when) => zero + when >= ctx.currentTime;

  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -14;
  const master = ctx.createGain();
  master.gain.value = 0.75;
  out.connect(master).connect(ctx.destination);

  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  // a short hall, so the drums sound like they are in a big open ground
  const hall = ctx.createConvolver();
  const tail = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = tail.getChannelData(ch);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
  }
  hall.buffer = tail;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  hall.connect(wet).connect(out);

  const env = (when, attack, peak, length) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, zero + when);
    g.gain.exponentialRampToValueAtTime(peak, zero + when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, zero + when + length);
    g.connect(out);
    g.connect(hall);
    return g;
  };
  const tone = (when, from, to, bend, peak, length, type = 'sine') => {
    if (!due(when)) return;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, zero + when);
    o.frequency.exponentialRampToValueAtTime(to, zero + when + bend);
    o.connect(env(when, 0.004, peak, length));
    o.start(zero + when);
    o.stop(zero + when + length);
  };
  const hiss = (when, type, from, to, peak, length, attack = 0.003, q = 0.8) => {
    if (!due(when)) return;
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, zero + when);
    f.frequency.exponentialRampToValueAtTime(to, zero + when + length);
    s.connect(f).connect(env(when, attack, peak, length));
    s.start(zero + when);
    s.stop(zero + when + length);
  };

  // first light, then the wave through the crowd
  tone(TL.spark, 95, 36, 0.5, 0.85, 1.7);
  hiss(TL.spark, 'highpass', 5000, 9000, 0.08, 0.25);
  hiss(TL.wave, 'bandpass', 220, 1500, 0.75, 2.2, 1.5);

  // 10 to 1: every drum a little harder and higher than the last
  for (let i = 0; i < COUNT; i++) {
    const when = TL.first + i;
    const hard = 0.55 + 0.4 * (i / (COUNT - 1));
    const lift = 1 + 0.035 * i;
    tone(when, 210 * lift, 62, 0.11, hard, 0.7);
    tone(when, 430 * lift, 190, 0.05, 0.3 * hard, 0.18, 'triangle');
    hiss(when, 'bandpass', 2400, 700, 0.35 * hard, 0.13);
    if (i >= COUNT - 5) tone(when + 0.5, 120, 48, 0.08, 0.3 + 0.07 * (i - COUNT + 5), 0.32);
    if (i >= COUNT - 3) {
      tone(when + 0.25, 150, 60, 0.06, 0.28, 0.2);
      tone(when + 0.75, 150, 60, 0.06, 0.34, 0.2);
    }
  }

  // the rise over the last three seconds, then zero
  hiss(TL.zero - 3, 'bandpass', 260, 5600, 0.9, 3, 2.95, 1.6);
  tone(TL.zero, 82, 28, 0.7, 1, 2.2);
  hiss(TL.zero, 'lowpass', 7000, 240, 0.5, 1.4);
}
