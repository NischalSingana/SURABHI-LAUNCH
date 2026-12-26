import { useCallback, useEffect, useRef, useState } from 'react';
import { PRE } from './kit';

/** Plays a page's soundtrack in step with the launch. recording: what soundtrack() in kit.js returned.
    play(startAt) can be called before sound is allowed or the recording is ready: it joins in at the right
    second as soon as both are there. startAt is on this page's own clock (performance.now). */
export function useSoundtrack(recording) {
  const [allowed, setAllowed] = useState(false);
  const [made, setMade] = useState('preparing'); // preparing, on or failed
  const ctx = useRef(null);
  const now = useRef({ startAt: null, source: null, stop: null });

  const join = useCallback(async () => {
    const { startAt } = now.current;
    if (startAt === null || ctx.current?.state !== 'running') return;
    const buffer = await recording().catch((e) => console.error('The sound could not be prepared', e));
    const c = ctx.current;
    // things may have changed while it was being prepared
    if (!buffer || !c || now.current.startAt !== startAt || now.current.source) return;
    // speakers are always a little late: start that much further in
    const at = (performance.now() - startAt) / 1000 + PRE + (c.outputLatency || c.baseLatency || 0);
    if (at >= buffer.duration) return;
    const source = c.createBufferSource();
    source.buffer = buffer;
    // a very short fade in and out: cutting into the middle of a sound clicks
    const fade = c.createGain();
    fade.gain.setValueAtTime(0, c.currentTime);
    fade.gain.linearRampToValueAtTime(1, c.currentTime + 0.03);
    source.connect(fade).connect(c.destination);
    source.start(c.currentTime + Math.max(0, -at), Math.max(0, at));
    now.current.source = source;
    now.current.stop = () => {
      fade.gain.setTargetAtTime(0, c.currentTime, 0.02);
      source.stop(c.currentTime + 0.15);
    };
  }, [recording]);

  const play = useCallback((startAt) => {
    now.current.stop?.();
    now.current = { startAt, source: null, stop: null };
    join();
  }, [join]);

  // Browsers only allow sound after a click or key press on this screen
  const unlock = useCallback(() => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ctx.current ??= new Ctx();
    ctx.current.resume().then(() => {
      setAllowed(true);
      join();
    }).catch(() => {});
  }, [join]);

  useEffect(() => {
    let gone = false;
    recording().then(() => 'on', () => 'failed').then((m) => { if (!gone) setMade(m); }); // prepared while everyone waits
    const taps = ['pointerdown', 'click', 'keydown']; // iPads only count the click
    taps.forEach((e) => window.addEventListener(e, unlock));
    return () => {
      gone = true;
      taps.forEach((e) => window.removeEventListener(e, unlock));
      ctx.current?.close();
      ctx.current = null;
    };
  }, [recording, unlock]);

  // off: this screen still needs a click
  return { sound: allowed ? made : 'off', unlock, play };
}
