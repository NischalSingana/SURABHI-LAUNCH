import { useCallback, useEffect, useRef, useState } from 'react';
import { FEST } from '../lib/fest';
import { createScene } from './scene';
import { schedule } from './sound';
import { joinCountdown } from './sync';
import { COUNT, END, numberAt } from './timeline';
import './TrailerPage.css';

const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* /trailer          the guest's screen, with the launch button
   /trailer?console  the team's screen: same countdown, no button to press by accident
   /trailer#key      the guest's screen when the server has a LAUNCH_KEY */
const isConsole = new URLSearchParams(window.location.search).has('console');
const launchKey = window.location.hash.slice(1);

/* waiting -> countdown -> black. Black is final: the page has to be reloaded to count again,
   so nothing can start over the top of the trailer. */
export default function TrailerPage() {
  const [phase, setPhase] = useState('waiting');
  const [pressed, setPressed] = useState(false);
  const [refused, setRefused] = useState(false);
  const [server, setServer] = useState({ online: false, screens: 0, locked: false });
  const [soundOn, setSoundOn] = useState(false);
  const [plain, setPlain] = useState(false); // no WebGL, or reduced motion: ordinary numbers
  const [number, setNumber] = useState(null);
  const canvas = useRef(null);
  const scene = useRef(null);
  const line = useRef(null);
  const audio = useRef(null);
  const show = useRef({ phase: 'waiting', startAt: null, heard: false });

  const playSound = useCallback(() => {
    const s = show.current;
    if (s.heard || s.phase !== 'countdown' || audio.current?.state !== 'running') return;
    s.heard = true;
    schedule(audio.current, (performance.now() - s.startAt) / 1000);
  }, []);

  // Browsers only allow sound after a click or key press on this screen
  const unlockSound = useCallback(() => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio.current ??= new Ctx();
    audio.current.resume().then(() => {
      setSoundOn(true);
      playSound();
    }).catch(() => {});
  }, [playSound]);

  // startAt is on this page's own clock (performance.now)
  const begin = useCallback((startAt) => {
    const s = show.current;
    if (s.phase !== 'waiting' || performance.now() > startAt + END * 1000) return;
    s.phase = 'countdown';
    s.startAt = startAt;
    setPhase('countdown');
    playSound();
  }, [playSound]);

  useEffect(() => {
    document.title = `${FEST.name} | Trailer launch${isConsole ? ' (console)' : ''}`;
    window.addEventListener('pointerdown', unlockSound);
    window.addEventListener('keydown', unlockSound);
    return () => {
      window.removeEventListener('pointerdown', unlockSound);
      window.removeEventListener('keydown', unlockSound);
    };
  }, [unlockSound]);

  // The shared countdown
  useEffect(() => {
    line.current = joinCountdown({
      onState({ startAt, screens, locked }) {
        setServer((was) => ({ ...was, screens, locked }));
        if (startAt !== null) begin(startAt);
      },
      onLine: (online) => setServer((was) => (was.online === online ? was : { ...was, online })),
    });
    return () => line.current.leave();
  }, [begin]);

  // Drawing. The moment shown always comes from the shared start, never from counting frames.
  useEffect(() => {
    let gone = false;
    let raf;
    let last;
    let clock = 0;
    const calm = calmMotion();

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const s = show.current;
      const dt = Math.min((now - (last ?? now)) / 1000, 0.25);
      last = now;
      if (!calm) clock += dt;
      if (s.phase === 'black') return;
      const t = s.phase === 'countdown' ? (performance.now() - s.startAt) / 1000 : null;
      if (t !== null) setNumber(numberAt(t));
      if (!calm) scene.current?.draw(clock, dt, t);
    };

    createScene(canvas.current)
      .catch((e) => {
        console.error('Countdown scene could not start', e);
        return null;
      })
      .then((s) => {
        if (gone) return s?.destroy();
        scene.current = s;
        if (!s || calm) setPlain(true);
        if (calm) s?.draw(4, 0, null); // one still picture, no movement
        raf = requestAnimationFrame(tick);
      });

    if (import.meta.env.DEV) {
      // for checking single moments: __countdown(4.2) draws the scene 4.2 s after the start
      window.__countdown = (t) => {
        cancelAnimationFrame(raf);
        for (let i = 12; i >= 0; i--) scene.current.draw(5 + t - i / 60, 1 / 60, t - i / 60);
      };
    }
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  // To black on time even if this tab is in the background and not drawing
  useEffect(() => {
    if (phase !== 'countdown') return;
    const left = show.current.startAt + END * 1000 - performance.now();
    const timer = setTimeout(() => {
      show.current.phase = 'black';
      setPhase('black');
      line.current?.leave();
      setTimeout(() => audio.current?.close(), 2500);
    }, left);
    return () => clearTimeout(timer);
  }, [phase]);

  // Keep the screen from going to sleep while everyone waits
  useEffect(() => {
    let lock;
    const hold = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});
    };
    hold();
    document.addEventListener('visibilitychange', hold);
    return () => {
      document.removeEventListener('visibilitychange', hold);
      lock?.release();
    };
  }, []);

  const launch = async () => {
    setPressed(true);
    setRefused(false);
    try {
      await line.current.launch(launchKey);
    } catch (e) {
      if (e.refused) {
        setPressed(false);
        setRefused(true);
        return;
      }
      // the server can't be reached: the guest's moment still happens, on this screen only
      begin(performance.now());
    }
  };

  const canLaunch = !isConsole && (!server.locked || launchKey !== '');

  return (
    <main className="trailer" data-phase={phase} data-pressed={pressed || undefined}>
      <canvas ref={canvas} className="trailer__lights" aria-hidden="true" />

      <div className="trailer__card" inert={phase !== 'waiting'}>
        <img src="/brand/kl-university.webp" alt="KL (Deemed to be University)" width={480} height={197} className="trailer__kl" />
        <h1>
          <img src="/brand/wordmark-2027.webp" alt={`${FEST.name}, ${FEST.tagline}`} width={1500} height={436} />
        </h1>
        <p className="trailer__line">The official trailer</p>
        {canLaunch && (
          <button type="button" className="trailer__button" onClick={launch} disabled={pressed}>Launch the trailer</button>
        )}
        {refused && <p className="trailer__note" role="alert">This link can’t start the launch. Open the guest link you were given.</p>}
      </div>

      {isConsole && phase === 'waiting' && (
        <div className="trailer__console">
          <p role="status">
            <span className="trailer__lamp" data-on={server.online || undefined} />
            {server.online
              ? `In sync. ${server.screens} ${server.screens === 1 ? 'screen' : 'screens'} connected.`
              : 'Not connected. Trying again.'}
          </p>
          {soundOn ? <p>Sound is on</p> : <button type="button" onClick={unlockSound}>Turn on sound</button>}
        </div>
      )}

      {plain && phase === 'countdown' && <p className="trailer__number" aria-hidden="true">{number}</p>}
      <p className="trailer__status" role="status">
        {phase === 'countdown' && number === COUNT ? `Countdown started. ${COUNT} seconds.` : ''}
      </p>
    </main>
  );
}
