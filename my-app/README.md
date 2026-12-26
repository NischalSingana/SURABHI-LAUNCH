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
- All three pages, `/`, `/trailer` and `/registrations`, and the shared countdown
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

## Guest and console screens

All three launches run at the same moment on every screen that has that page open. The guest taps the button on a tablet, and the PC on the big screen plays along.

| Launch | Guest's tablet | Team's PC (console) |
| --- | --- | --- |
| Website | `/` | `/?console` |
| Trailer | `/trailer` | `/trailer?console` |
| Registrations | `/registrations` | `/registrations?console` |

- The console has no launch button. Until the launch it shows whether it is in sync and how many screens are connected, and a "Turn on sound" button. Browsers only allow sound after a click, so press it beforehand and wait until it says "Sound is on": each soundtrack is worked out on the screen itself, which takes some seconds after the page opens (longest for registrations).
- The guest's tablet plays the sound too. Mute it if the PC is connected to the speakers.
- Each launch only starts its own page: launching the website does nothing to screens on `/trailer`.
- A screen opened or refreshed in the middle joins at the right second.
- If the server can't be reached when the guest taps, the launch still runs on that screen, but only there.

**Stopping other people from launching:** by default anyone who opens one of these pages can press its button, and it starts on every open screen. For the event, set the environment variable `LAUNCH_KEY` (letters and numbers). Then only screens opened with the key can start a launch: `/#<key>`, `/trailer#<key>`, `/registrations#<key>`. Everyone else sees the page without a button, so remove the key after the event if visitors should use the pages themselves.

**How the sync works:** for each launch, `server/launch.js` remembers one thing, the moment it starts, and sends it to every screen. Each screen measures how far its own clock is from the server's (`src/lib/sync.js`) and draws the picture for the current moment. Run a single copy of the server: two copies would not know about each other.

**The sound:** there are no audio files. `src/sound/samples.js` makes the drums, strings and bells, `src/sound/kit.js` is the orchestra and the mixing, and each page has its own score: `src/components/launchSound.js`, `src/trailer/sound.js` and `src/registrations/sound.js`. `src/sound/useSoundtrack.js` plays them in step with the picture.

## Trailer launch (`/trailer`)

A 10-second countdown that runs at the same moment on every open screen, then goes black. The trailer itself is **not** on this site: the team plays it by hand once the screens are black.

**What happens:** the guest clicks, the crowd of lights ignites and takes off (2.4 seconds), then 10 to 1, a burst, and black about 13.6 seconds after the start.

- A screen opened or refreshed during the countdown joins at the right second.
- Black is final. Refresh a screen to use it again, for example after a rehearsal.
- Browsers only allow sound after a click, so press "Turn on sound" on the console screen beforehand.
- If the server can't be reached when the guest clicks, the countdown still runs on that screen, but only there.

| File | What it does |
| --- | --- |
| `src/trailer/timeline.js` | Timing of every moment, shared by picture and sound |
| `src/trailer/scene.js` | The lights (WebGL2, no libraries) |
| `src/trailer/sound.js` | The sound, generated in the browser |
| `src/trailer/TrailerPage.jsx` | The page: guest and team views |

## Registrations launch (`/registrations`)

A 38-second show that introduces the eight competitions, then opens registrations. It starts with "Open registrations" and runs on every open screen at once (see [Guest and console screens](#guest-and-console-screens)).

**What happens:** eight face-down cards gather in a row. One at a time they fly up, the background becomes that competition's world, and the card turns into its poster: painted (Chitrakala), scattered into pages (Sahitya), a runway turn (Vastranaut), a film reel (Cine Carnival), a curtain (Natyaka), piano keys (Raaga), a twirl (Nrithya), smashed and slammed back (Kurukshetra). Then all eight circle the emblem as it closes, and land under "Registrations are open".

- At the end, "Register now" opens `klusurabhi.in/register` and each poster opens its own page on klusurabhi.in. Unlock both there before the launch.
- "Watch again" replays on that screen only, and only a replay can be skipped.
- After a rehearsal, refresh the guest's tablet. The console follows a new launch by itself.
- With "reduce motion" turned on, the posters change places without flying. Without WebGL, the page goes straight to the finished posters.
- While developing, `__registrations(9.2)` in the browser console holds the show 9.2 seconds after the click.

| File | What it does |
| --- | --- |
| `src/registrations/competitions.js` | Names, kinds and lines, in order |
| `src/registrations/timeline.js` | Timing of every moment, shared by picture, words and sound |
| `src/registrations/layout.js` | Where the cards go on any screen |
| `src/registrations/scene.js`, `shaders.js` | The picture (WebGL2, no libraries) |
| `src/registrations/letters.js` | How each name comes in |
| `src/registrations/sound.js` | The sound, generated in the browser |
| `public/competitions/` | The 2027 posters, from klusurabhi.in/competitions |
