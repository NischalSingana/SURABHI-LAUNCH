/* This screen's side of a shared launch: finds out how far its clock is from the server's,
   listens for the launch, and turns "starts at 12:00:03.250" into this screen's own time. */
const SILENCE_MS = 10000; // the server speaks every 4 s; longer than this means the line is down

/** name: which launch, see server/launch.js.
    onState({ startAt, screens, locked }): startAt is in this page's performance.now() time, or null.
    onLine(true/false): connected to the server or not. */
export function joinCountdown(name, { onState, onLine }) {
  let source;
  let closed = false;
  let offset = null; // server time minus performance.now()
  let heard = -Infinity;
  let running = false;
  let measuring = null;

  const ask = async () => {
    const sent = performance.now();
    const res = await fetch(`/api/${name}/state`, { cache: 'no-store' });
    const got = performance.now();
    if (!res.ok) throw new Error(`Server answered ${res.status}`);
    const state = await res.json();
    return { state, trip: got - sent, offset: state.now - (sent + got) / 2 };
  };

  // Several quick questions; the fastest answer has the least delay in it, so it is the most exact
  const measure = () => {
    measuring ??= (async () => {
      let best = null;
      for (let i = 0; i < 7; i++) {
        const a = await ask();
        if (!best || a.trip < best.trip) best = a;
      }
      offset = best.offset;
      return best.state;
    })().finally(() => { measuring = null; });
    return measuring;
  };

  const hear = async (state) => {
    if (closed) return;
    heard = performance.now();
    onLine(true);
    if (offset === null) {
      try {
        await measure();
      } catch {
        offset ??= state.now - performance.now(); // rough, but close
      }
      if (closed) return;
    }
    running = state.startAt !== null;
    onState({ ...state, startAt: running ? state.startAt - offset : null });
  };

  const connect = () => {
    source?.close();
    source = new EventSource(`/api/${name}/screens`);
    source.onmessage = (e) => hear(JSON.parse(e.data));
  };
  connect();

  // If the live line is cut or blocked by a network, keep asking the ordinary way
  const watch = setInterval(async () => {
    if (performance.now() - heard < SILENCE_MS) return;
    if (source.readyState === EventSource.CLOSED) connect();
    try {
      hear((await ask()).state);
      heard = -Infinity; // still not live: ask again next time round
    } catch {
      onLine(false); // no way through at all: try again next time round
    }
  }, 1500);

  // clocks drift slowly apart: check again while nothing is happening, and after the computer wakes up
  const refresh = () => {
    if (!running && document.visibilityState === 'visible') measure().catch(() => {});
  };
  const timer = setInterval(refresh, 20000);
  document.addEventListener('visibilitychange', refresh);

  return {
    async launch(key) {
      const res = await fetch(`/api/${name}/launch`, {
        method: 'POST',
        headers: { 'X-Launch': key },
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) throw Object.assign(new Error('Launch refused'), { refused: res.status === 403 });
      await hear(await res.json());
    },
    leave() {
      closed = true;
      source.close();
      clearInterval(watch);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    },
  };
}
