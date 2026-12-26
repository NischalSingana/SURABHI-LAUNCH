/* Keeps every open /trailer screen on the same countdown. It holds one fact, the moment the countdown
   starts, and tells every connected screen. Each screen then works out its own position from that moment
   and the server's clock, so nothing has to be sent while the countdown runs. */
const LEAD_MS = 800; // head start, so every screen has heard before the first light comes on
const SHOW_MS = 14000; // a little longer than the animation (END in src/trailer/timeline.js)
const BEAT_MS = 4000;

// a clock that never jumps, even if the machine corrects its time during the event
const now = () => performance.timeOrigin + performance.now();

/** key: if set, only screens that know it can start the countdown (LAUNCH_KEY in the environment). */
export function createLaunch({ key = process.env.LAUNCH_KEY || '' } = {}) {
  const screens = new Set();
  let startAt = null;

  const state = () => {
    if (startAt !== null && now() > startAt + SHOW_MS) startAt = null; // over: ready for the next one
    return { now: now(), startAt, screens: screens.size, locked: Boolean(key) };
  };
  const tellAll = () => {
    const message = `data: ${JSON.stringify(state())}\n\n`;
    for (const res of screens) res.write(message);
  };
  setInterval(tellAll, BEAT_MS).unref();

  const json = (res, status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  };

  /** Returns true if the request was for the countdown, false if someone else should answer it. */
  return function handle(req, res) {
    const path = req.url.split('?')[0];
    if (!path.startsWith('/api/')) return false;

    if (path === '/api/state' && req.method === 'GET') {
      json(res, 200, state());
    } else if (path === '/api/screens' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no', // proxies must pass messages on at once
      });
      req.socket.setNoDelay(true);
      screens.add(res);
      res.on('close', () => screens.delete(res));
      res.write(`retry: 1000\ndata: ${JSON.stringify(state())}\n\n`);
    } else if (path === '/api/launch' && req.method === 'POST') {
      req.resume();
      if (req.headers['x-launch'] === undefined) json(res, 400, { error: 'Not a launch request' });
      else if (key && req.headers['x-launch'] !== key) json(res, 403, { error: 'This screen can’t start the launch' });
      else {
        // a second click while it is running joins the same countdown instead of restarting it
        if (state().startAt === null) {
          startAt = now() + LEAD_MS;
          tellAll();
        }
        json(res, 200, state());
      }
    } else {
      json(res, 404, { error: 'Not found' });
    }
    return true;
  };
}
