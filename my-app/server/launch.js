/* Keeps every open screen of a launch on the same moment. For each of the three launches it holds one
   fact, the moment it starts, and tells every screen that has that page open. Each screen then works out
   its own position from that moment and the server's clock, so nothing has to be sent while it runs.
   Addresses: /api/<launch>/state, /api/<launch>/screens and /api/<launch>/launch. */
const LEAD_MS = 800; // head start, so every screen has heard before anything moves
const BEAT_MS = 4000;
const SHOWS = { // how long each one runs: a little longer than its animation
  site: 6200, //          LAUNCH_MS + HOLD_MS in src/components/LaunchStage.jsx
  trailer: 14000, //      END in src/trailer/timeline.js
  registrations: 38000, // END in src/registrations/timeline.js
};

// a clock that never jumps, even if the machine corrects its time during the event
const now = () => performance.timeOrigin + performance.now();

/** key: if set, only screens that know it can start a launch (LAUNCH_KEY in the environment). */
export function createLaunch({ key = process.env.LAUNCH_KEY || '' } = {}) {
  const shows = new Map(Object.entries(SHOWS).map(([name, length]) => [name, { length, startAt: null, screens: new Set() }]));

  const state = (show) => {
    if (show.startAt !== null && now() > show.startAt + show.length) show.startAt = null; // over: ready for the next one
    return { now: now(), startAt: show.startAt, screens: show.screens.size, locked: Boolean(key) };
  };
  const tellAll = (show) => {
    const message = `data: ${JSON.stringify(state(show))}\n\n`;
    for (const res of show.screens) res.write(message);
  };
  setInterval(() => shows.forEach(tellAll), BEAT_MS).unref();

  const json = (res, status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  };

  /** Returns true if the request was for a launch, false if someone else should answer it. */
  return function handle(req, res) {
    const [, api, name, what] = req.url.split('?')[0].split('/');
    if (api !== 'api') return false;
    const show = shows.get(name);

    if (show && what === 'state' && req.method === 'GET') {
      json(res, 200, state(show));
    } else if (show && what === 'screens' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no', // proxies must pass messages on at once
      });
      req.socket.setNoDelay(true);
      show.screens.add(res);
      res.on('close', () => show.screens.delete(res));
      res.write(`retry: 1000\ndata: ${JSON.stringify(state(show))}\n\n`);
    } else if (show && what === 'launch' && req.method === 'POST') {
      req.resume();
      if (req.headers['x-launch'] === undefined) json(res, 400, { error: 'Not a launch request' });
      else if (key && req.headers['x-launch'] !== key) json(res, 403, { error: 'This screen can’t start the launch' });
      else {
        // a second click while it is running joins the same launch instead of restarting it
        if (state(show).startAt === null) {
          show.startAt = now() + LEAD_MS;
          tellAll(show);
        }
        json(res, 200, state(show));
      }
    } else {
      json(res, 404, { error: 'Not found' });
    }
    return true;
  };
}
