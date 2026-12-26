import { useCallback, useEffect, useRef, useState } from 'react';
import ConsoleBar from '../components/ConsoleBar';
import { FEST } from '../lib/fest';
import { useAwake } from '../lib/useAwake';
import { isConsole, useSharedLaunch } from '../lib/useSharedLaunch';
import { COMPETITIONS, posterOf } from './competitions';
import { layout } from './layout';
import { LETTERS } from './letters';
import { createScene } from './scene';
import { schedule } from './sound';
import { END, HIT, TL, actAt, clamp, startOf } from './timeline';
import './RegistrationsPage.css';

const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const measure = document.createElement('canvas').getContext('2d');

/** The largest size at which the longest word of a name fits the space for it. */
function nameSize(name, width, max) {
  measure.font = '700 100px "Bodoni Moda", Didot, Georgia, serif';
  const widest = Math.max(...name.split(' ').map((word) => measure.measureText(word).width));
  return Math.min(max, (width / widest) * 97);
}

/* waiting -> show -> open. The canvas draws the cards; once they have landed, real links to each
   competition take their place, so the finished page can be clicked, focused and read out. */
export default function RegistrationsPage() {
  const [phase, setPhase] = useState('waiting');
  const [act, setAct] = useState(-1);
  const [drawn, setDrawn] = useState(false); // the canvas is ready
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const [soundOn, setSoundOn] = useState(false);
  const [replay, setReplay] = useState(false); // "Watch again" plays on this screen only
  const page = useRef(null);
  const canvas = useRef(null);
  const words = useRef(null);
  const scene = useRef(null);
  const ready = useRef(null);
  const audio = useRef(null);
  const speaker = useRef(null);
  // shared: following the launch on every screen, not a replay
  const show = useRef({ phase: 'waiting', startAt: 0, bareAt: Infinity, shared: false, heard: false });
  const L = layout(size.w, size.h);

  const go = useCallback((next) => {
    show.current.phase = next;
    setPhase(next);
  }, []);

  // From wherever the show is now. Each showing has its own volume, so a replay can silence the one before.
  const playSound = useCallback(() => {
    const s = show.current;
    const ctx = audio.current;
    if (s.heard || s.phase !== 'show' || ctx?.state !== 'running') return;
    s.heard = true;
    speaker.current = ctx.createGain();
    speaker.current.connect(ctx.destination);
    schedule(ctx, (performance.now() - s.startAt) / 1000, speaker.current);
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

  useEffect(() => {
    document.title = `${FEST.name} | Registrations${isConsole ? ' (console)' : ''}`;
    window.addEventListener('pointerdown', unlockSound);
    window.addEventListener('keydown', unlockSound);
    const onSize = () => setSize({ w: page.current.clientWidth, h: page.current.clientHeight });
    onSize();
    const watch = new ResizeObserver(onSize);
    watch.observe(page.current);
    return () => {
      watch.disconnect();
      window.removeEventListener('pointerdown', unlockSound);
      window.removeEventListener('keydown', unlockSound);
      audio.current?.close();
      audio.current = null;
    };
  }, [unlockSound]);

  // Drawing. The moment shown always comes from the clock, never from counting frames.
  useEffect(() => {
    let gone = false;
    let raf;
    const calm = calmMotion();

    // the name and its two lines arrive letter by letter and leave together
    const setWords = (i, local) => {
      const box = words.current;
      if (!box || Number(box.dataset.act) !== i) return;
      const leave = clamp((local - TL.wordsOut) / 0.3);
      box.style.opacity = calm ? 1 : 1 - leave;
      box.style.transform = calm ? '' : `translateY(calc(-50% + ${leave * leave * -3}svh))`;
      const letters = box.querySelectorAll('[data-letter]');
      letters.forEach((el, n) => {
        const k = calm ? 1 : clamp((local - TL.words - (n / letters.length) * 0.32) / 0.42);
        el.style.opacity = clamp(k * 3);
        el.style.transform = k < 1 ? LETTERS[i](k, n) : '';
      });
      box.querySelectorAll('p').forEach((el, n) => {
        const k = calm ? 1 : clamp((local - TL.words - 0.5 - n * 0.14) / 0.4);
        el.style.opacity = k;
        el.style.transform = `translateY(${(1 - k) ** 3 * 1}em)`;
      });
    };

    const paint = (clock, t) => {
      const box = canvas.current;
      const s = show.current;
      if (t !== null) {
        const now = actAt(t);
        setAct(now);
        if (now >= 0) setWords(now, t - startOf(now));
      }
      scene.current?.draw(clock, t, layout(box.clientWidth, box.clientHeight), s.phase === 'open' && performance.now() > s.bareAt);
    };
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const s = show.current;
      paint(calm ? 4 : now / 1000, s.phase === 'waiting' ? null : (performance.now() - s.startAt) / 1000);
    };

    ready.current = createScene(canvas.current, { calm })
      .then((s) => {
        if (gone) return s.destroy();
        scene.current = s;
        // draw one moment of everything while the canvas is still invisible, so nothing is new to the graphics card later
        const box = canvas.current;
        for (let i = 0; i <= 8; i++) s.draw(0, startOf(i) + 0.9, layout(box.clientWidth, box.clientHeight));
        setDrawn(true);
        raf = requestAnimationFrame(tick);
      })
      .catch((e) => console.error('The show could not start', e));

    if (import.meta.env.DEV) {
      // for checking single moments: __registrations(9.2) holds the show 9.2 s after the click
      window.__registrations = (t) => {
        cancelAnimationFrame(raf);
        const next = t === null ? 'waiting' : t >= END ? 'open' : 'show';
        show.current.bareAt = Infinity;
        go(next);
        paint(5 + (t ?? 0), t);
        return new Promise((r) => setTimeout(() => r(paint(5 + (t ?? 0), t)), 60));
      };
    }
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      scene.current?.destroy();
      scene.current = null;
    };
  }, [go]);

  // startAt is on this page's own clock. The end comes on time even if this tab is in the background.
  const end = useRef(0);
  const run = useCallback((startAt) => {
    const s = show.current;
    Object.assign(s, { startAt, bareAt: Infinity, heard: false });
    clearTimeout(end.current);
    end.current = setTimeout(() => {
      s.bareAt = performance.now() + 400; // after the links have faded in
      s.shared = false;
      go('open');
    }, startAt + END * 1000 - performance.now());
    speaker.current?.disconnect();
    speaker.current = null;
    go('show');
    playSound();
  }, [go, playSound]);
  useEffect(() => () => clearTimeout(end.current), []);

  // Launched, on this screen or any other. A finished page stays as it is for visitors reading it,
  // but the team's screen always follows, so a rehearsal can't leave it behind.
  const begin = useCallback(async (startAt) => {
    const s = show.current;
    if (s.shared || (s.phase !== 'waiting' && !isConsole) || performance.now() > startAt + END * 1000) return;
    s.shared = true;
    await ready.current; // opened late, and the posters are still loading: join as soon as they are here
    setReplay(false);
    if (scene.current) run(startAt);
    else { // no WebGL: straight to the eight competitions
      s.shared = false;
      go('open');
    }
  }, [go, run]);
  const { server, pressed, refused, launch, canLaunch } = useSharedLaunch('registrations', begin);
  useAwake();

  const again = (at) => {
    show.current.shared = false;
    setReplay(true);
    run(performance.now() - at * 1000);
  };

  const c = act >= 0 && phase === 'show' ? COMPETITIONS[act] : null;
  const place = act >= 0 ? L.words(act) : null;

  return (
    <main ref={page} className="reg" data-phase={phase} data-drawn={drawn || undefined} data-upright={L.upright || undefined}>
      <canvas ref={canvas} className="reg__canvas" aria-hidden="true" />

      <div className="reg__card reg__card--open" inert={phase !== 'waiting'} style={{ height: L.deck(0).y - L.deck(0).h * 0.56 }}>
        <img src="/brand/kl-university.webp" alt="KL (Deemed to be University)" width={480} height={197} className="reg__kl" />
        <h1 className="reg__mark">
          <img src="/brand/wordmark-2027.webp" alt={`${FEST.name}, ${FEST.tagline}`} width={1500} height={436} />
        </h1>
        <p className="reg__line">Eight competitions</p>
        {canLaunch && <button type="button" className="reg__button" onClick={launch} disabled={pressed}>Open registrations</button>}
        {refused && <p className="reg__when" role="alert">This link can’t start the launch. Open the guest link you were given.</p>}
      </div>
      {isConsole && phase === 'waiting' && <ConsoleBar server={server} soundOn={soundOn} onSound={unlockSound} />}

      {c && (
        <div
          key={c.slug}
          ref={words}
          data-act={act}
          className="reg__words"
          style={{ left: place.left, width: place.width, top: place.y, color: c.ink }}
        >
          <h2 aria-label={c.name} style={{ fontSize: nameSize(c.name, place.width, L.h * (L.upright ? 0.09 : 0.24)) }}>
            {c.name.split(' ').map((word) => (
              <span key={word} className="reg__word" aria-hidden="true">
                {[...word].map((letter, n) => <span key={n} data-letter="">{letter}</span>)}
              </span>
            ))}
          </h2>
          <p className="reg__kind">{c.kind}</p>
          {c.line && <p className="reg__about">{c.line}</p>}
        </div>
      )}
      {phase === 'show' && replay && <button type="button" className="reg__skip" style={c ? { color: c.ink } : undefined} onClick={() => again(HIT)}>Skip</button>}
      <p className="reg__status" role="status">{phase === 'open' ? 'Registrations are open' : c ? `${c.name}, ${c.kind}` : ''}</p>

      {phase === 'open' && (
        <>
          <div className="reg__card reg__card--done" style={{ height: L.deck(0).y - L.deck(0).h * 0.56 }}>
            <p className="reg__mark reg__mark--small">
              <img src="/brand/wordmark-2027.webp" alt={`${FEST.name}, ${FEST.tagline}`} width={1500} height={436} />
            </p>
            <h2 className="reg__headline">Registrations are open</h2>
            <p className="reg__when">{FEST.dates}, {FEST.venue}</p>
            <div className="reg__actions">
              <a className="reg__button" href={`${FEST.url}/register`}>Register now</a>
              {drawn && <button type="button" className="reg__again" onClick={() => again(0)}>Watch again</button>}
            </div>
          </div>
          <ul className="reg__posters" aria-label="Competitions">
            {COMPETITIONS.map((item, i) => {
              const at = L.deck(i);
              return (
                <li key={item.slug} style={{ left: at.x, top: at.y, height: at.h, rotate: `${at.rz}rad` }}>
                  <a href={`${FEST.url}/competitions/${item.slug}`}>
                    <img src={posterOf(item)} alt={`${item.name}, ${item.kind}`} width={1000} height={1414} />
                  </a>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </main>
  );
}
