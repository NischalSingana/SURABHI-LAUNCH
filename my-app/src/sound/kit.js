/* The orchestra for the three launches. A soundtrack is written with these instruments, worked out once
   while the page is waiting, and then simply played: nothing is calculated during the show, and a screen
   that joins late starts the same recording at the right second. */
import { RATE, SAMPLES, string } from './samples';
import { dice } from '../lib/dice';

export const PRE = 0.75; // the launch is announced a moment before it starts: soundtracks may begin this early
export const SA = 146.83; // D3. Everything is tuned to it
/** A note, in semitones above SA. */
export const note = (semitones) => SA * 2 ** (semitones / 12);

// a moment for everything else on the page (a timer would be slowed down in a tab that is not in front)
const pause = () => new Promise((done) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => { port1.close(); done(); };
  port2.postMessage(0);
});

function hall(ctx) { // a big stone hall: a few first echoes, then a tail that gets darker as it fades
  const seconds = 3.4;
  const ir = ctx.createBuffer(2, seconds * RATE, RATE);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    const random = dice(90 + ch);
    let y = 0;
    for (let i = Math.floor(0.018 * RATE); i < d.length; i++) {
      const t = i / RATE;
      const k = 0.08 + 0.72 * Math.exp(-t * 1.9);
      y += k * (random() * 2 - 1 - y);
      d[i] = y * Math.exp(-t * 2.05) * Math.min(1, t * 22);
    }
    for (let n = 0; n < 9; n++) d[Math.floor((0.012 + random() * 0.075) * RATE)] += (random() - 0.5) * 0.9;
    const loud = Math.sqrt(d.reduce((a, v) => a + v * v, 0));
    for (let i = 0; i < d.length; i++) d[i] /= loud;
  }
  return ir;
}

// Evens the instruments out, so that the same gain sounds about as loud on each (measured against the kick)
const EVEN = { conch: 0.28, flute: 0.36, bass: 0.42, choir: 0.72, brass: 0.8, strings: 0.8, santoor: 2, sitar: 1.4, riser: 1.5 };

function createKit(ctx) {
  const random = dice(2027);
  const at = (when) => Math.max(0, when + PRE);
  const sum = ctx.createGain();
  const warm = ctx.createWaveShaper(); // a little tape-like warmth
  warm.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * 1.25) / Math.tanh(1.25));
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -9;
  glue.ratio.value = 2;
  glue.attack.value = 0.012;
  glue.release.value = 0.18;
  const rumble = ctx.createBiquadFilter();
  rumble.type = 'highpass';
  rumble.frequency.value = 27;
  sum.gain.value = 0.3; // room to spare, so the big hits stay bigger than everything else
  sum.connect(rumble).connect(glue).connect(warm).connect(ctx.destination);

  const room = ctx.createConvolver();
  room.normalize = false;
  room.buffer = hall(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.9;
  const clear = ctx.createBiquadFilter(); // no mud in the echo
  clear.type = 'highpass';
  clear.frequency.value = 170;
  clear.connect(room).connect(wet).connect(sum);

  const music = ctx.createGain(); // steps back for a moment at every big hit
  music.connect(sum);
  const ducks = [];

  const out = (gain, { pan = 0, send = 0.2, bus = sum } = {}) => {
    const g = ctx.createGain();
    g.gain.value = gain;
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    const s = ctx.createGain();
    s.gain.value = send;
    g.connect(p);
    p.connect(bus);
    p.connect(s).connect(clear);
    return g;
  };

  // --- recorded sounds. There are over a thousand of these in a soundtrack, and an audio node for each would
  // take a tablet far too long, so they are only noted down here and mixed by hand in finish()
  const shelf = new Map();
  const shelve = (name, build) => {
    if (!shelf.has(name)) shelf.set(name, build());
    return shelf.get(name);
  };
  const notes = [];
  const start = (name, build, when, gain, { rate = 1, pan = 0, send = 0.2, bus = sum } = {}) => {
    if (when + PRE >= 0) notes.push({ sound: () => shelve(name, build), at: (when + PRE) * RATE, gain, rate, pan, send, bus });
  };
  /** Plays one of SAMPLES. rate changes pitch and speed together. */
  const hit = (name, when, gain = 1, where) => start(name, SAMPLES[name], when, gain, where);
  /** The same sound backwards, ending exactly at "when": pulls the ear towards the hit. */
  const into = (name, when, gain, { length = 2, ...where } = {}) => {
    const from = Math.min(length, when + PRE);
    const backwards = () => shelve(name, SAMPLES[name]).slice(0, Math.floor(from * RATE)).reverse();
    start(`${name} into ${from}`, backwards, when - from, gain, where);
  };
  const plucked = (family, options) => (when, semitones, gain, where) => {
    const f = note(semitones);
    start(`${family}${semitones}`, () => string(f, options), when, gain, { bus: music, send: 0.3, ...where });
  };
  const pluck = plucked('sitar', { bright: 0.86, ring: 2.2, buzz: 0.9, seconds: 2.8 });
  const sitar = (when, semitones, gain, where) => pluck(when, semitones, gain * EVEN.sitar, where);
  const tanpura = plucked('tanpura', { bright: 0.8, ring: 5, buzz: 0.7, seconds: 5 });
  const strike = plucked('santoor', { bright: 0.95, ring: 1.5, seconds: 2 });
  const santoor = (when, semitones, gain, where) => { // two strings to a note, a hair apart
    strike(when, semitones, gain * EVEN.santoor * 0.7, where);
    strike(when + 0.012, semitones, gain * EVEN.santoor * 0.5, { ...where, rate: 1.004 });
  };
  const chime = (when, semitones, gain, where) => hit('chime', when, gain, { rate: 2 ** ((semitones - 24) / 12), send: 0.6, ...where });
  const bell = (when, semitones, gain, where) => hit('bell', when, gain, { rate: 2 ** ((semitones - 24) / 12), send: 0.55, ...where });

  // --- held sounds
  const env = (g, when, length, attack, release, peak) => {
    const [a, b] = [at(when), at(when + length)];
    g.gain.setValueAtTime(0.0001, a);
    g.gain.linearRampToValueAtTime(peak, Math.min(a + attack, b));
    g.gain.setValueAtTime(peak, b);
    g.gain.exponentialRampToValueAtTime(0.0001, b + release);
  };
  // many slightly different voices on one note make a section. They share three places in the stereo picture
  // and two vibratos: a node each would take a tablet too long to work out
  const voices = (target, freqs, when, length, release, { type = 'sawtooth', count = 4, spread = 9, vibrato = 0, slide = 0 }) => {
    const [a, b] = [at(when), at(when + length + release) + 0.02];
    const places = count < 2 ? [target] : [-0.7, 0, 0.7].map((pan) => {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      p.connect(target);
      return p;
    });
    const sways = (vibrato ? [4.8, 5.6] : []).map((speed) => {
      const v = ctx.createOscillator();
      v.frequency.value = speed + random() * 0.4;
      const depth = ctx.createGain();
      depth.gain.setValueAtTime(0, a);
      depth.gain.linearRampToValueAtTime(vibrato, at(when + 0.5));
      v.connect(depth);
      v.start(a);
      v.stop(b);
      return depth;
    });
    freqs.forEach((f, n) => {
      for (let i = 0; i < count; i++) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(f * 2 ** (-slide / 12), a);
        if (slide) o.frequency.exponentialRampToValueAtTime(f, at(when + 0.09));
        o.detune.value = count > 1 ? ((i / (count - 1)) * 2 - 1) * spread + (random() - 0.5) * 3 : 0;
        if (vibrato) sways[(i + n) % 2].connect(o.detune);
        o.connect(places[(i + n) % places.length]);
        o.start(a);
        o.stop(b);
      }
    });
  };
  const held = (when, length, gain, { attack = 0.3, release = 0.5, from = 900, to = 2600, q = 0.6, send = 0.35, bus = music } = {}) => {
    const g = out(1, { send, bus });
    const level = ctx.createGain();
    env(level, when, length, attack, release, gain);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(from, at(when));
    f.frequency.exponentialRampToValueAtTime(to, at(when + length));
    f.connect(level).connect(g);
    return f;
  };
  /** A string section. semis: the chord. */
  const strings = (when, semis, length, gain, o = {}) => voices(held(when, length, (gain * EVEN.strings) / semis.length, { attack: 0.35, release: 0.6, ...o }), semis.map(note), when, length, o.release ?? 0.6, { count: 5, spread: 13, vibrato: 7 });
  /** Short bow strokes, for urgency. */
  const bow = (when, semis, gain, o = {}) => voices(held(when, 0.075, gain / semis.length, { attack: 0.008, release: 0.11, from: 3400, to: 1500, send: 0.22, ...o }), semis.map(note), when, 0.075, 0.11, { count: 3, spread: 9 });
  /** Low brass, opening up like the big films. */
  const brass = (when, semis, length, gain, o = {}) => voices(held(when, length, (gain * EVEN.brass) / semis.length, { attack: 0.05, release: 0.7, from: 380, to: 1900, q: 1.1, ...o }), semis.map(note), when, length, o.release ?? 0.7, { count: 4, spread: 8, slide: 0.7 });
  const bass = (when, semis, length, gain, o = {}) => {
    voices(held(when, length, gain * EVEN.bass, { attack: 0.006, release: 0.07, from: 900, to: 260, send: 0.02, ...o }), [note(semis)], when, length, 0.07, { count: 2, spread: 5 });
    voices(held(when, length, gain * EVEN.bass * 0.9, { attack: 0.006, release: 0.07, from: 400, to: 300, send: 0, ...o }), [note(semis)], when, length, 0.07, { type: 'sine', count: 1 });
  };
  /** A choir singing "aah". */
  const choir = (when, semis, length, gain, { attack = 0.5, release = 0.9, send = 0.7 } = {}) => {
    const level = ctx.createGain();
    env(level, when, length, attack, release, (gain * EVEN.choir) / semis.length);
    level.connect(out(1, { send, bus: music }));
    const throat = ctx.createGain();
    for (const [f, q, g] of [[720, 6, 1], [1180, 8, 0.62], [2750, 10, 0.3], [3500, 11, 0.16]]) {
      const b = ctx.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = f;
      b.Q.value = q;
      const m = ctx.createGain();
      m.gain.value = g * 3.4;
      throat.connect(b).connect(m).connect(level);
    }
    voices(throat, semis.map(note), when, length, release, { count: 5, spread: 17, vibrato: 16 });
  };
  /** A bamboo flute. tune: [when, semitones] in order; it slides from one note to the next. */
  const flute = (tune, end, gain, { pan = 0 } = {}) => {
    const [first] = tune;
    const g = out(gain * EVEN.flute, { send: 0.6, pan, bus: music });
    const level = ctx.createGain();
    env(level, first[0], end - first[0], 0.09, 0.35, 1);
    level.connect(g);
    const sway = ctx.createOscillator();
    sway.frequency.value = 5.3;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, at(first[0]));
    depth.gain.linearRampToValueAtTime(18, at(end));
    sway.connect(depth);
    sway.start(at(first[0]));
    sway.stop(at(end + 0.4));
    for (const [n, l] of [[1, 0.8], [2, 0.2], [3, 0.09]]) {
      const o = ctx.createOscillator();
      const m = ctx.createGain();
      m.gain.value = l;
      o.frequency.setValueAtTime(note(first[1] - 1) * n, at(first[0]));
      tune.forEach(([when, s]) => o.frequency.setTargetAtTime(note(s) * n, at(when), 0.022));
      depth.connect(o.detune);
      o.connect(m).connect(level);
      o.start(at(first[0]));
      o.stop(at(end + 0.4));
    }
    air(first[0], end - first[0], { from: 2600, to: 2600, gain: 0.05, q: 1.5, attack: 0.05, target: level });
  };
  const noise = ctx.createBuffer(1, RATE * 3, RATE);
  const hiss = noise.getChannelData(0);
  for (let i = 0; i < hiss.length; i++) hiss[i] = random() * 2 - 1;
  /** Wind: noise through a moving filter. */
  function air(when, length, { from = 300, to = 4000, gain = 0.4, q = 1.2, attack = length * 0.6, release = 0.12, pan = [0, 0], send = 0.3, target } = {}) {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(from, at(when));
    f.frequency.exponentialRampToValueAtTime(to, at(when + length));
    const level = ctx.createGain();
    env(level, when, length, attack, release, gain);
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(pan[0], at(when));
    p.pan.linearRampToValueAtTime(pan[1], at(when + length));
    s.connect(f).connect(level).connect(p).connect(target || out(1, { send }));
    s.start(at(when), random() * 2);
    s.stop(at(when + length + release) + 0.02);
  }
  /** The conch that opens a celebration. */
  const conch = (when, length, gain, { semis = 0, pan = 0 } = {}) => {
    const g = out(1, { send: 0.75, pan });
    const level = ctx.createGain();
    env(level, when, length, 0.28, 0.5, gain * EVEN.conch);
    level.connect(g);
    const mouth = ctx.createGain();
    for (const [f, q, l] of [[note(semis + 12), 2.5, 1], [900, 3, 0.8], [1750, 4, 0.35]]) {
      const b = ctx.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = f;
      b.Q.value = q;
      const m = ctx.createGain();
      m.gain.value = l * 1.6;
      mouth.connect(b).connect(m).connect(level);
    }
    for (const cents of [-5, 6]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.detune.value = cents;
      const f = note(semis + 12);
      o.frequency.setValueAtTime(f * 0.8, at(when)); // the lips find the note
      o.frequency.exponentialRampToValueAtTime(f, at(when + Math.min(0.4, length * 0.4)));
      o.frequency.setValueAtTime(f, at(when + length * 0.85));
      o.frequency.exponentialRampToValueAtTime(f * 1.03, at(when + length + 0.5));
      o.connect(mouth);
      o.start(at(when));
      o.stop(at(when + length + 0.5));
    }
    air(when, length, { from: 700, to: 1100, gain: gain * 0.12, attack: 0.1, q: 0.8 });
  };
  /** Everything climbs towards "to". */
  const riser = (from, to, level) => {
    const gain = level * EVEN.riser;
    const length = to - from;
    air(from, length, { from: 240, to: 6800, gain: gain * 0.55, attack: length * 0.96, release: 0.05, q: 1.5, pan: [-0.5, 0.4] });
    const f = held(from, length, gain * 0.16, { attack: length * 0.95, release: 0.05, from: 300, to: 5200, q: 2 });
    for (const [s, cents] of [[0, -9], [0, 9], [7, 0], [12, 5]]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.detune.value = cents;
      o.frequency.setValueAtTime(note(s - 12), at(from));
      o.frequency.exponentialRampToValueAtTime(note(s), at(to));
      o.connect(f);
      o.start(at(from));
      o.stop(at(to) + 0.06);
    }
  };
  /** The floor shakes: a pure low note that sinks. */
  const sub = (when, gain, { from = 72, to = 30, length = 1.6 } = {}) => {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(from, at(when));
    o.frequency.exponentialRampToValueAtTime(to, at(when + length * 0.6));
    const g = out(1, { send: 0 });
    const level = ctx.createGain();
    env(level, when, 0.05, 0.006, length, gain);
    o.connect(level).connect(g);
    o.start(at(when));
    o.stop(at(when + length + 0.1));
  };
  /** A big landing. hard: 0 to 1. */
  const boom = (when, hard = 1) => {
    hit('taiko', when, hard, { send: 0.45 });
    hit('taiko', when + 0.012, hard * 0.5, { send: 0.5, rate: 1.34, pan: 0.35 });
    hit('kick', when, hard * 0.7, { send: 0.05 });
    sub(when, hard * 0.6);
    hit('crash', when, hard * 0.26, { send: 0.4, pan: -0.25 });
    ducks.push([when, hard]);
  };

  const mix = async () => {
    const tracks = [sum, music, clear].map((bus) => ({ bus, buffer: ctx.createBuffer(2, ctx.length, RATE) }));
    const [dry, tune, echo] = tracks.map(({ buffer }) => [buffer.getChannelData(0), buffer.getChannelData(1)]);
    let rested = performance.now();
    for (const n of notes) {
      const d = n.sound();
      const x = ((Math.max(-1, Math.min(1, n.pan)) + 1) * Math.PI) / 4;
      const [l, r] = [Math.cos(x) * n.gain, Math.sin(x) * n.gain];
      const [left, right] = n.bus === music ? tune : dry;
      const from = Math.round(n.at);
      const count = Math.min(ctx.length - from, Math.floor((d.length - 1) / n.rate));
      for (let i = 0; i < count; i++) {
        const p = i * n.rate;
        const k = Math.floor(p);
        const v = d[k] + (d[k + 1] - d[k]) * (p - k);
        left[from + i] += v * l;
        right[from + i] += v * r;
        echo[0][from + i] += v * l * n.send;
        echo[1][from + i] += v * r * n.send;
      }
      if (performance.now() - rested > 10) { // let the page draw
        await pause();
        rested = performance.now();
      }
    }
    for (const { bus, buffer } of tracks) {
      const s = ctx.createBufferSource();
      s.buffer = buffer;
      s.connect(bus);
      s.start();
    }
  };

  const finish = async () => {
    ducks.sort((a, b) => a[0] - b[0]);
    for (const [when, hard] of ducks) {
      music.gain.setTargetAtTime(1 - 0.55 * hard, at(when), 0.008);
      music.gain.setTargetAtTime(1, at(when + 0.09), 0.13);
    }
    await mix();
  };
  return { hit, into, sitar, tanpura, santoor, chime, bell, strings, bow, brass, bass, choir, flute, air, conch, riser, sub, boom, finish };
}

/** Evens out the peaks so it is as loud as it can cleanly be, then fades the very end. */
function master(b, drive, fade) {
  const [l, r] = [b.getChannelData(0), b.getChannelData(1)];
  const top = 0.89;
  let peak = 0;
  for (let i = 0; i < l.length; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  const lift = (top / (peak || 1)) * drive;
  const ahead = Math.round(0.004 * RATE); // sees a peak coming, so it can step back without a click
  const back = Math.exp(-1 / (0.09 * RATE));
  // the lowest gain needed in the next few milliseconds, then smoothed
  const need = new Float32Array(l.length + ahead).fill(1);
  for (let i = 0; i < l.length; i++) need[i] = Math.min(1, top / (Math.max(Math.abs(l[i]), Math.abs(r[i])) * lift || 1));
  const queue = new Int32Array(need.length);
  let [head, tail, g, run] = [0, 0, 1, ahead + 1];
  const recent = new Float32Array(ahead + 1).fill(1);
  for (let j = 0; j < need.length; j++) {
    while (tail > head && need[queue[tail - 1]] >= need[j]) tail--;
    queue[tail++] = j;
    if (queue[head] < j - ahead) head++;
    const least = need[queue[head]];
    g = Math.min(least, 1 - (1 - g) * back); // drops at once (the average below softens it), returns slowly
    const slot = j % (ahead + 1);
    run += g - recent[slot];
    recent[slot] = g;
    const i = j - ahead;
    if (i < 0) continue;
    const end = Math.min(1, (l.length - i) / (fade * RATE));
    const k = (run / (ahead + 1)) * lift * end;
    l[i] *= k;
    r[i] *= k;
  }
  return b;
}

/** Writes a soundtrack down once. length: seconds from the start of the launch until silence.
    Returns a function that gives the finished recording, however often it is asked. */
export function soundtrack(length, compose, { drive = 1.6, fade = 0.4 } = {}) {
  let ready = null;
  return () => {
    ready ??= (async () => {
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const ctx = new Offline(2, Math.ceil((PRE + length) * RATE), RATE);
      const kit = createKit(ctx);
      compose(kit);
      await kit.finish();
      return master(await ctx.startRendering(), drive, fade);
    })();
    return ready;
  };
}
