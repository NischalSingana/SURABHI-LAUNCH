# Surabhi 2026 – Launch Page

Single-page launch / coming-soon site for **Surabhi International Cultural Fest 2026** (KL University). Dark theme, red/orange accents, one primary CTA. On click, a full-screen loading experience runs (3D, particles, progress 0%→100%), then redirects to [klusurabhi.in](https://klusurabhi.in).

## Stack

- **React** + **Vite**
- **React Three Fiber** + **@react-three/drei** + **@react-three/postprocessing** (3D scene, particles, bloom)
- **Framer Motion** (UI and loading animations)
- **Tailwind CSS** (styling)

## Setup

```bash
npm install
```

*(The project uses an `.npmrc` with `legacy-peer-deps=true` so install works with React 19 and the R3F/drei stack.)*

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
docker run -p 3000:80 surabhi-launch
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

1. **Launch page:** Surabhi 2026 branding, "International Cultural Fest", "March 2–7, 2026", one CTA: "Launch Surabhi 2026".
2. **On CTA click:** Full-screen loader mounts (3D scene with stars, ember-like particles, floating wireframe shape, stage-style lights, bloom). Progress bar and percentage animate from 0% to 100% over ~5 seconds.
3. **At 100%:** Short hold (~0.8s), then `window.location.href = "https://klusurabhi.in"` (same tab).

No backend; redirect is client-side after the loading sequence.
