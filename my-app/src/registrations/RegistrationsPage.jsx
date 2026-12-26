import { useCallback, useEffect, useRef, useState } from 'react';
import { FEST } from '../lib/fest';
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
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const page = useRef(null);
  const canvas = useRef(null);
  const words = useRef(null);
  const scene = useRef(null);
  const ready = useRef(null);
  const audio = useRef(null);
  const show = useRef({ phase: 'waiting', startAt: 0, bareAt: Infinity });
  const L = layout(size.w, size.h);

  const go = useCallback((next) => {
    show.current.phase = next;
    setPhase(next);
  }, []);

  // Browsers only allow sound that is asked for directly in a click
  const openSound = useCallback(() => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.current?.close();
    audio.current = Ctx ? new Ctx() : null;
    audio.current?.resume().catch(() => {});
  }, []);

  useEffect(() => {
    document.title = `${FEST.name} | Registrations`;
    const onSize = () => setSize({ w: page.current.clientWidth, h: page.current.clientHeight });
    onSize();
    const watch = new ResizeObserver(onSize);
    watch.observe(page.current);
    return () => {
      watch.disconnect();
      audio.current?.close();
      audio.current = null;
    };
  }, []);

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
        page.current.dataset.drawn = '';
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

  // The end comes on time even if this tab is in the background and not drawing
  const end = useRef(0);
  const run = useCallback((at) => {
    show.current.startAt = performance.now() - at * 1000;
    show.current.bareAt = Infinity;
    clearTimeout(end.current);
    end.current = setTimeout(() => {
      show.current.bareAt = performance.now() + 400; // after the links have faded in
      go('open');
    }, (END - at) * 1000);
    if (audio.current) schedule(audio.current, at);
    go('show');
  }, [go]);
  useEffect(() => () => clearTimeout(end.current), []);

  const start = async () => {
    openSound();
    await ready.current;
    if (scene.current) run(0);
    else go('open'); // no WebGL: straight to the eight competitions
  };
  const jump = (at) => {
    openSound();
    run(at);
  };

  const c = act >= 0 && phase === 'show' ? COMPETITIONS[act] : null;
  const place = act >= 0 ? L.words(act) : null;

  return (
    <main ref={page} className="reg" data-phase={phase} data-upright={L.upright || undefined}>
      <canvas ref={canvas} className="reg__canvas" aria-hidden="true" />

      <div className="reg__card reg__card--open" inert={phase !== 'waiting'} style={{ height: L.deck(0).y - L.deck(0).h * 0.56 }}>
        <img src="/brand/kl-university.webp" alt="KL (Deemed to be University)" width={480} height={197} className="reg__kl" />
        <h1 className="reg__mark">
          <img src="/brand/wordmark-2027.webp" alt={`${FEST.name}, ${FEST.tagline}`} width={1500} height={436} />
        </h1>
        <p className="reg__line">Eight competitions</p>
        <button type="button" className="reg__button" onClick={start}>Open registrations</button>
      </div>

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
      {phase === 'show' && <button type="button" className="reg__skip" style={c ? { color: c.ink } : undefined} onClick={() => jump(HIT)}>Skip</button>}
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
              <button type="button" className="reg__again" onClick={() => jump(0)}>Watch again</button>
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
