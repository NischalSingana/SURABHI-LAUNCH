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

## Deploy

### Static Hosting

Build output is static. Deploy the `dist/` folder to any static host.

- **Vercel:** `vercel` (or connect the repo and use build command `npm run build`, output directory `dist`)
- **Netlify:** build command `npm run build`, publish directory `dist`

Use a custom domain or subdomain (e.g. `launch.klusurabhi.in`) in the host's dashboard.

### Docker / Coolify

The project includes a Dockerfile for containerized deployment.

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
- **Production stage:** Node.js 20 Alpine with `serve` to serve static files

Includes:
- SPA routing support (via `serve`)
- Health check
- Lightweight Alpine-based image

## Behaviour

1. **Launch page:** the emblem parts to show the 2027 wordmark, "8 to 13 March 2027" and one button, "Launch Surabhi 2027".
2. **On click:** the halves close over about 4 seconds while the rangoli rings light up and a percentage counts from 0% to 100%.
3. **At 100%:** the wordmark appears under the finished emblem for 1.7 seconds, then `https://klusurabhi.in` opens in the same tab.

With "reduce motion" turned on, the emblem and dust stay still and only the percentage and rings change. No backend.
