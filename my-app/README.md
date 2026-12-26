# Surabhi 2027 – Launch Page

Single-page launch site for **Surabhi 2027, International Cultural Fest** (KL University), 8 to 13 March 2027. Emerald, cream and gold, taken from the 2027 logo art. The two halves of the Surabhi emblem frame the title. Pressing the launch button brings them together, then the page opens [klusurabhi.in](https://klusurabhi.in).

## Stack

- **React** + **Vite**
- **Tailwind CSS** (colour and font tokens) and plain CSS for the stage (`src/components/LaunchStage.css`)
- 2D canvas for the gold dust (`src/lib/goldDust.js`)

Dates, venue and the site link are in `src/lib/fest.js`. The page title and link-preview text are in `index.html`.

## Setup

```bash
npm install
```

## Scripts

- `npm run dev` – start dev server
- `npm run build` – production build (output in `dist/`)
- `npm run preview` – preview production build locally
- `npm start` – run the production server on port 3000 (after `npm run build`)

## Deploy

The site needs its own small server (`server/index.js`) for the shared countdown, so deploy it with Docker. On static hosts such as Netlify or Vercel, the pages open but the countdown is not shared between screens.

### Docker / Coolify

**Build and run locally:**
```bash
docker build -t surabhi-launch .
docker run -p 3000:3000 surabhi-launch
```

**Or with docker-compose:**
```bash
docker-compose up -d
```

**Deploy to Coolify:**
1. Connect your Git repository to Coolify
2. Coolify will detect the Dockerfile automatically
3. Set the port to `3000` (default)
4. Deploy!

The Dockerfile uses a multi-stage build:
- **Build stage:** Node.js 20 Alpine to build the app
- **Production stage:** Node.js 20 Alpine running `server/index.js`

Includes:
- Both pages, `/` and `/trailer`, and the shared countdown
- Health check
- Lightweight Alpine-based image

## Behaviour

1. **Launch page:** the emblem parts to show the 2027 wordmark, "8 to 13 March 2027" and one button, "Launch Surabhi 2027".
2. **On click:** the halves close over about 4 seconds while the rangoli rings light up and a percentage counts from 0% to 100%.
3. **At 100%:** the wordmark appears under the finished emblem for 1.7 seconds, then `https://klusurabhi.in` opens in the same tab.

With "reduce motion" turned on, the emblem and dust stay still and only the percentage and rings change.

## Stage wall (26 x 12 ft)

On very wide screens (19:10 and wider) both pages size everything from the screen's height, so they look the same on the wall at any resolution. The rules are in the `min-aspect-ratio: 19/10` blocks of `LaunchStage.css` and `TrailerPage.css`.

Send the wall a picture in its own shape, 13:6 (for example 2600 x 1200 or 1950 x 900), and open the browser full screen. If the computer sends 16:9 and the wall stretches it to fit, everything looks about 22% too wide.

## Trailer launch (`/trailer`)

A 10-second countdown that runs at the same moment on every open screen, then goes black. The trailer itself is **not** on this site: the team plays it by hand once the screens are black.

| Address | For |
| --- | --- |
| `/trailer` | The guest. Has the "Launch the trailer" button. |
| `/trailer?console` | The team. Same countdown, no launch button. Shows whether it is in sync, how many screens are connected, and a "Turn on sound" button. |

**What happens:** the guest clicks, the crowd of lights ignites and takes off (2.4 seconds), then 10 to 1, a burst, and black about 13.6 seconds after the start.

- A screen opened or refreshed during the countdown joins at the right second.
- Black is final. Refresh a screen to use it again, for example after a rehearsal.
- Browsers only allow sound after a click, so press "Turn on sound" on the console screen beforehand.
- If the server can't be reached when the guest clicks, the countdown still runs on that screen, but only there.

**Stopping other people from launching:** by default anyone who opens `/trailer` can press the button. Set the environment variable `LAUNCH_KEY` (letters and numbers), and only `/trailer#<key>` can start it.

**How the sync works:** `server/launch.js` remembers one thing, the moment the countdown starts, and sends it to every screen. Each screen measures how far its own clock is from the server's (`src/trailer/sync.js`) and draws the picture for the current moment. Run a single copy of the server: two copies would not know about each other.

| File | What it does |
| --- | --- |
| `src/trailer/timeline.js` | Timing of every moment, shared by picture and sound |
| `src/trailer/scene.js` | The lights (WebGL2, no libraries) |
| `src/trailer/sound.js` | The sound, generated in the browser |
| `src/trailer/TrailerPage.jsx` | The page: guest and team views |
