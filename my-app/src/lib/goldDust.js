/* Gold dust for the launch: specks spiral in towards the emblem as it closes,
   then scatter outwards once it is whole. Plain 2D canvas, no libraries. */
const COLOURS = ['#fff1c9', '#f3dc9a', '#e2c27a', '#b98c3e'];

export function createGoldDust(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { draw() {}, clear() {} };

  let width = 0;
  let height = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const specks = Array.from({ length: window.innerWidth < 700 ? 90 : 240 }, () => ({
    angle: Math.random() * Math.PI * 2,
    reach: 0.45 + Math.random() * 0.75, // starting distance, as a share of the screen
    turn: 0.8 + Math.random() * 1.6, // how far it travels around the emblem
    delay: Math.random() * 0.45,
    size: 0.6 + Math.random() * 1.7,
    burst: 0.25 + Math.random() * 0.75,
    colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
  }));

  return {
    /** progress: 0–1 while closing. burst: 0–1 after the emblem is whole. centreY and radius in px. */
    draw(progress, burst, centreY, radius) {
      if (canvas.clientWidth !== width || canvas.clientHeight !== height) resize();
      ctx.clearRect(0, 0, width, height);
      const span = Math.max(width, height);
      const big = Math.max(1, height / 700); // specks grow with the screen, so they show on a stage wall
      for (const s of specks) {
        const t = Math.min(1, Math.max(0, (progress - s.delay) / (1 - s.delay)));
        if (t === 0) continue;
        const inward = 1 - Math.pow(1 - t, 2);
        const start = s.reach * span;
        const rest = radius * (1.02 + 0.16 * s.burst);
        const out = 1 - Math.pow(1 - burst, 3);
        const distance = start + (rest - start) * inward + out * s.burst * span * 0.55;
        const angle = s.angle + s.turn * inward;
        ctx.globalAlpha = Math.min(1, t * 4) * (1 - burst) * 0.9;
        ctx.fillStyle = s.colour;
        ctx.beginPath();
        ctx.arc(width / 2 + Math.cos(angle) * distance, centreY + Math.sin(angle) * distance, s.size * big, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    clear() {
      ctx.clearRect(0, 0, width, height);
    },
  };
}
