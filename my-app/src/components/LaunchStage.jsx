import { useCallback, useEffect, useRef, useState } from 'react';
import { FEST } from '../lib/fest';
import { createGoldDust } from '../lib/goldDust';
import { useAwake } from '../lib/useAwake';
import { isConsole, useSharedLaunch } from '../lib/useSharedLaunch';
import { useSoundtrack } from '../sound/useSoundtrack';
import ConsoleBar from './ConsoleBar';
import { launchSound } from './launchSound';
import './LaunchStage.css';

const OPEN_MS = 1500; // page load: the emblem parts and shows the title
const LAUNCH_MS = 4200; // launch: the two halves come back together, 0% to 100%
const HOLD_MS = 1700; // the finished emblem stays up before the site opens

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function LaunchStage() {
  // ready -> launching -> done
  const [phase, setPhase] = useState('ready');
  const stage = useRef(null);
  const emblem = useRef(null);
  const canvas = useRef(null);
  const meter = useRef(null);
  const percent = useRef(null);
  const show = useRef(null); // when the launch starts, on this page's clock (performance.now). null = not yet

  const { soundOn, unlock, play } = useSoundtrack(launchSound);

  // Launched, on this screen or any other. A screen that opens late joins at the right moment.
  const begin = useCallback((startAt) => {
    if (show.current !== null || performance.now() > startAt + LAUNCH_MS + HOLD_MS) return;
    show.current = startAt;
    setPhase('launching');
    play(startAt);
  }, [play]);
  const { server, pressed, refused, launch, canLaunch } = useSharedLaunch('site', begin);
  useAwake();

  // --join: 0 = halves apart, 1 = whole emblem. --progress: how much of the rangoli is lit.
  const setJoin = (v) => stage.current?.style.setProperty('--join', v.toFixed(4));
  const setProgress = useCallback((v) => {
    const n = Math.round(v * 100);
    stage.current?.style.setProperty('--progress', v.toFixed(4));
    if (percent.current) percent.current.textContent = `${n}%`;
    meter.current?.setAttribute('aria-valuenow', String(n));
  }, []);

  // Page load: the halves part like stage curtains
  useEffect(() => {
    if (phase !== 'ready') return;
    setProgress(0);
    if (reducedMotion()) {
      setJoin(0);
      return;
    }
    let raf;
    let start;
    const tick = (now) => {
      start ??= now;
      const t = Math.min((now - start) / OPEN_MS, 1);
      setJoin(1 - easeInOut(t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, setProgress]);

  // Launch: the halves close, the rangoli lights up ring by ring, gold dust gathers
  useEffect(() => {
    if (phase !== 'launching') return;
    const calm = reducedMotion();
    const dust = calm ? null : createGoldDust(canvas.current);
    const from = parseFloat(stage.current.style.getPropertyValue('--join')) || 0;
    if (calm) setJoin(1);
    let raf;
    const start = show.current;
    const tick = (now) => {
      const t = Math.min(Math.max((now - start) / LAUNCH_MS, 0), 1);
      const burst = Math.min(Math.max((now - start - LAUNCH_MS) / 1100, 0), 1);
      const eased = easeInOut(t);
      if (t < 1 || burst === 0) {
        setProgress(eased);
        if (!calm) setJoin(from + (1 - from) * eased);
      }
      if (dust) {
        const box = emblem.current.getBoundingClientRect();
        dust.draw(t, burst, box.top + box.height / 2, box.height / 2);
      }
      if (t < 1 || (dust && burst < 1)) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // timers, not frames: the site still opens if the tab is in the background
    const left = start + LAUNCH_MS - performance.now();
    const done = setTimeout(() => {
      setProgress(1);
      setJoin(1);
      stage.current?.setAttribute('data-phase', 'done');
      meter.current?.setAttribute('aria-valuetext', `Opening ${FEST.host}`);
    }, left);
    const go = setTimeout(() => {
      window.location.href = FEST.url;
    }, left + HOLD_MS);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(done);
      clearTimeout(go);
      dust?.clear();
    };
  }, [phase, setProgress]);

  // Coming back with the browser's Back button: a fresh launch page, connected again, not a finished loader
  useEffect(() => {
    const onShow = (e) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  const launching = phase !== 'ready';

  return (
    <main ref={stage} className="stage" data-phase={phase} style={{ '--join': 1, '--progress': 0 }}>
      <div className="stage__rays" aria-hidden="true" />
      <div className="stage__rings" aria-hidden="true">
        <img src="/brand/rings.svg" alt="" className="stage__rings-dim" />
        <img src="/brand/rings.svg" alt="" className="stage__rings-lit" />
      </div>
      <div className="stage__bloom" aria-hidden="true" />
      <canvas ref={canvas} className="stage__dust" aria-hidden="true" />

      <div ref={emblem} className="emblem" aria-hidden="true">
        <img src="/brand/emblem-left.webp" alt="" className="emblem__half emblem__half--left" draggable={false} fetchPriority="high" />
        <img src="/brand/emblem-right.webp" alt="" className="emblem__half emblem__half--right" draggable={false} fetchPriority="high" />
      </div>

      <div className="title" inert={launching}>
        <img src="/brand/kl-university.webp" alt="KL (Deemed to be University)" width={480} height={197} className="title__kl" />
        <h1 className="title__wordmark">
          <img src="/brand/wordmark-2027.webp" alt={`${FEST.name}, ${FEST.tagline}`} width={1500} height={436} />
        </h1>
        <p className="title__dates">
          <time dateTime={`${FEST.startDate}/${FEST.endDate}`}>{FEST.dates}</time>
        </p>
        <p className="title__venue">{FEST.venue}</p>
        {canLaunch && (
          <button type="button" className="title__launch" onClick={launch} disabled={pressed}>
            Launch {FEST.name}
          </button>
        )}
        {refused && <p className="title__note" role="alert">This link can’t start the launch. Open the guest link you were given.</p>}
      </div>
      {isConsole && !launching && <ConsoleBar server={server} soundOn={soundOn} onSound={unlock} />}

      {launching && (
        <div className="finale">
          <div
            ref={meter}
            className="finale__meter"
            role="progressbar"
            aria-label={`Launching ${FEST.name}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
          >
            <span ref={percent}>0%</span>
          </div>
          <div className="finale__done" aria-hidden="true">
            <img src="/brand/wordmark-2027.webp" alt="" width={1500} height={436} />
            <p>Opening {FEST.host}</p>
          </div>
        </div>
      )}
    </main>
  );
}
