/* The registrations show, drawn with WebGL2 and no libraries. A deck of eight face-down cards: each one
   goes up, brings its own world with it and turns into its poster in the manner of its art. Then all
   eight circle the emblem. The picture depends only on the time it is given (see timeline.js). */
import { COMPETITIONS, posterOf } from './competitions';
import { RATIO } from './layout';
import { AIR_FS, AIR_VS, CARD_FS, CARD_VS, SPRITE_FS, SPRITE_VS, WORLD_FS, WORLD_VS } from './shaders';
import { FINALE, FIRST, HIT, STEP, TL, clamp, easeBack, easeInOut, easeOut, lerp, span, startOf } from './timeline';

const AIR = 420;

// chance, but the same chance everywhere: every screen breaks the card into the same pieces
function dice(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let v = Math.imul(s ^ (s >>> 15), 1 | s);
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- pieces: how each card is cut up ---------- */
function pieces(random) {
  const data = [];
  const put = (u, v, cell, rnd) => data.push(u, v, cell[0], cell[1], ...rnd);
  // one rectangle, divided further if it has to bend; corners run anticlockwise, so the front is the front
  const sheet = (u0, v0, u1, v1, nx, ny, rnd) => {
    const cell = [(u0 + u1) / 2, (v0 + v1) / 2];
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const [a, b] = [lerp(u0, u1, x / nx), lerp(u0, u1, (x + 1) / nx)];
      const [c, d] = [lerp(v0, v1, y / ny), lerp(v0, v1, (y + 1) / ny)];
      for (const [u, v] of [[a, c], [a, d], [b, d], [a, c], [b, d], [b, c]]) put(u, v, cell, rnd);
    }
  };
  const chance = (w = 0) => [random(), random(), random(), w];
  const grid = (nx, ny) => {
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) sheet(x / nx, y / ny, (x + 1) / nx, (y + 1) / ny, 1, 1, chance());
  };
  const shards = (nx, ny) => {
    const at = [];
    for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) {
      const inside = x > 0 && x < nx && y > 0 && y < ny;
      const shift = () => (inside ? (random() - 0.5) * 0.75 : 0);
      at.push([(x + shift()) / nx, (y + shift()) / ny]);
    }
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const i = y * (nx + 1) + x;
      const [a, b, c, d] = [at[i], at[i + nx + 1], at[i + nx + 2], at[i + 1]];
      for (const tri of random() < 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
        const cell = [0, 1].map((k) => (tri[0][k] + tri[1][k] + tri[2][k]) / 3);
        const rnd = chance();
        for (const [u, v] of tri) put(u, v, cell, rnd);
      }
    }
  };
  const cuts = [
    () => sheet(0, 0, 1, 1, 1, 1, chance()), // at rest
    () => sheet(0, 0, 1, 1, 1, 1, chance()), // Chitrakala: painted, not cut
    () => grid(5, 7), //                        Sahitya: pages
    () => sheet(0, 0, 1, 1, 1, 1, chance()), // Vastranaut: turns in one piece
    () => sheet(0, 0, 1, 1, 1, 48, chance()), // Cine Carnival: bends like film
    () => { sheet(0, 0, 1, 1, 1, 1, chance()); sheet(0, 0, 0.5, 1, 80, 12, chance(1)); sheet(0.5, 0, 1, 1, 80, 12, chance(1)); },
    () => grid(12, 1), //                       Raaga: keys
    () => sheet(0, 0, 1, 1, 10, 80, chance()), // Nrithya: twists
    () => shards(7, 10), //                     Kurukshetra
  ];
  const ranges = cuts.map((cut) => {
    const first = data.length / 8;
    cut();
    return [first, data.length / 8 - first];
  });
  return { data: new Float32Array(data), ranges };
}

/* ---------- pictures ---------- */
// not img.decode(): that waits for the tab to be drawn, and the button must never hang
const load = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error(`${src} could not be loaded`));
  img.src = src;
});

// the back of every card: emerald, a gold frame, the emblem in the middle
function cardBack(left, right, rings) {
  const c = document.createElement('canvas');
  const [w, h] = [c.width, c.height] = [700, 990];
  const g = c.getContext('2d');
  const glow = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, h * 0.62);
  glow.addColorStop(0, '#1f7a60');
  glow.addColorStop(0.5, '#0f4636');
  glow.addColorStop(1, '#08261e');
  g.fillStyle = glow;
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.5;
  g.drawImage(rings, w / 2 - 560, h / 2 - 560, 1120, 1120);
  g.globalAlpha = 1;
  const e = 400;
  g.shadowColor = 'rgba(3,20,15,.6)';
  g.shadowBlur = 40;
  g.drawImage(left, w / 2 - e * 0.509, h / 2 - e / 2 + e * 0.0025, e * 1.0183 * 0.5856, e * 1.0183 * 0.5856 * (left.naturalHeight / left.naturalWidth));
  g.drawImage(right, w / 2 - e * 0.509 + e * 1.0183 * 0.4513, h / 2 - e / 2, e * 1.0183 * 0.5487, e * 1.0183 * 0.5487 * (right.naturalHeight / right.naturalWidth));
  g.shadowBlur = 0;
  g.strokeStyle = '#e2c27a';
  for (const [inset, line] of [[26, 7], [44, 2]]) {
    g.lineWidth = line;
    g.beginPath();
    g.roundRect(inset, inset, w - inset * 2, h - inset * 2, 22);
    g.stroke();
  }
  return c;
}

/* ---------- where every card is at time t ---------- */
const mix = (a, b, k) => ({
  x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), h: lerp(a.h, b.h, k), z: lerp(a.z || 0, b.z || 0, k),
  rx: lerp(a.rx || 0, b.rx || 0, k), ry: lerp(a.ry || 0, b.ry || 0, k), rz: lerp(a.rz || 0, b.rz || 0, k),
});
const CIRCLE = [FINALE + 0.1, HIT]; // the posters go round
const spun = (t) => 0.55 * t + 0.62 * t * t; // faster and faster

function onCircle(i, t, L) {
  const a = (i / 8) * Math.PI * 2 + spun(t - CIRCLE[0]);
  const r = L.upright ? L.w * 0.44 : Math.min(L.w * 0.36, L.h * 0.74);
  const pull = 1 - 0.25 * easeInOut(span(t, [HIT - 0.7, HIT])); // drawn in just before the emblem closes
  return {
    x: L.w / 2 + Math.sin(a) * r * pull, y: L.h * (0.47 + 0.15 * Math.cos(a) + 0.02 * Math.sin(a * 2)), z: (Math.cos(a) - 0.6) * r * pull, // seen from a little above
    h: L.upright ? L.h * 0.2 : L.h * 0.37, ry: a, rx: 0, rz: 0,
  };
}

function cardAt(i, t, clock, L, calm) {
  const deck = L.deck(i);
  if (t === null) {
    if (calm) return { ...deck, p: 0 };
    return { ...deck, y: deck.y + Math.sin(clock * 1.3 + i * 0.7) * L.h * 0.006, ry: Math.sin(clock * 0.9 + i * 0.7) * 0.1, p: 0 };
  }
  const mini = L.mini(i);
  if (calm) { // no flights: the cards simply change places
    if (t >= FINALE) return { ...deck, p: 1 };
    const local = t - startOf(i);
    return local < 0 ? { ...mini, p: 0 } : local < TL.back[1] ? { ...L.hero(i), p: 1, up: 1 } : { ...mini, p: 1 };
  }
  const local = t - startOf(i);
  if (local < 0) {
    const k = easeInOut(span(t, [i * 0.055, 0.95 + i * 0.055]));
    return { ...mix(deck, { ...mini, ry: Math.PI * 2 }, k), z: Math.sin(k * Math.PI) * L.h * 0.12, p: 0 };
  }
  if (t < CIRCLE[0] + 0.04 * i || local < TL.back[1]) {
    const sway = local - TL.turn[1];
    const hero = {
      ...L.hero(i),
      ry: Math.sin(sway * 1.1) * 0.05, rx: Math.sin(sway * 0.8 + 1) * 0.025,
      z: L.h * 0.035 * clamp(sway / 2, 0, 1),
    };
    const up = easeOut(span(local, [0, TL.lift]));
    const back = easeInOut(span(local, TL.back));
    const at = back > 0 ? mix(hero, mini, back) : mix(mini, hero, up);
    const arc = back > 0 ? Math.sin(back * Math.PI) * 0.1 : Math.sin(up * Math.PI) * 0.22;
    return {
      ...at, z: at.z + arc * L.h, rx: at.rx - (back > 0 ? 0 : Math.sin(up * Math.PI) * 0.7),
      p: span(local, TL.turn), up: back > 0 ? 1 - back : up, glow: sway > 0 ? Math.exp(-sway * 6) * 0.35 : 0,
    };
  }
  const join = easeInOut(span(t, [CIRCLE[0] + 0.04 * i, CIRCLE[0] + 0.85 + 0.04 * i]));
  if (t < HIT) {
    const ring = onCircle(i, t, L);
    return { ...mix(mini, ring, join), ry: ring.ry * join, p: 1 };
  }
  // out of the circle and down into the deck, face up
  const ring = onCircle(i, HIT, L);
  ring.ry = Math.atan2(Math.sin(ring.ry), Math.cos(ring.ry));
  const k = clamp((t - HIT - 0.05 - 0.035 * i) / 0.85);
  const land = mix(ring, deck, easeBack(k));
  return { ...land, z: ring.z * (1 - easeOut(k)), p: 1 };
}

/** Where the lights point: the poster on show, in the background's units (height 1, y up). */
const focusOf = (i, L) => {
  if (i < 0) return [0, 0];
  const h = L.hero(i);
  return [(h.x - L.w / 2) / L.h, 0.5 - h.y / L.h];
};

/* ---------- WebGL ---------- */
function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'Shader could not link');
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(p, i);
    at[name] = gl.getUniformLocation(p, name);
  }
  return { p, at };
}

/** Loads the posters and prepares everything. calm: reduced motion, so nothing flies, spins or flashes. */
export async function createScene(canvas, { calm = false } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 is not available');

  const [left, right, rings, ...posters] = await Promise.all(
    ['/brand/emblem-left.webp', '/brand/emblem-right.webp', '/brand/rings.svg', ...COMPETITIONS.map(posterOf)].map(load),
  );

  const world = program(gl, WORLD_VS, WORLD_FS);
  const card = program(gl, CARD_VS, CARD_FS);
  const sprite = program(gl, SPRITE_VS, SPRITE_FS);
  const air = program(gl, AIR_VS, AIR_FS);

  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const texture = (source, width) => {
    let from = source;
    if (width) { // SVGs need a size, and phones don't need full-size posters
      from = document.createElement('canvas');
      from.width = width;
      from.height = Math.round((width * source.naturalHeight) / source.naturalWidth) || width;
      from.getContext('2d').drawImage(source, 0, 0, from.width, from.height);
    }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, from);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  };
  const art = {
    back: texture(cardBack(left, right, rings)),
    rings: texture(rings, 1400),
    left: texture(left),
    right: texture(right),
    posters: posters.map((p) => texture(p, small ? 640 : 0)),
  };

  const random = dice(2027);
  const { data, ranges } = pieces(random);
  const cardShape = gl.createVertexArray();
  gl.bindVertexArray(cardShape);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  [[2, 0], [2, 8], [4, 16]].forEach(([size, offset], i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 32, offset);
  });
  const airShape = gl.createVertexArray();
  gl.bindVertexArray(airShape);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: AIR * 4 }, random), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 1);
  const flat = gl.createVertexArray();

  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthFunc(gl.LEQUAL);

  const bind = (unit, t) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
  };

  const drawSprite = (L, { x, y, w, h, turn = 0, z = 0, kind = 0, tex = art.rings, tint = [1, 1, 1, 1], blur = 1, add = 0 }) => {
    const { at } = sprite;
    bind(0, tex);
    gl.uniform1i(at.uTex, 0);
    gl.uniform2f(at.uView, L.w, L.h);
    gl.uniform4f(at.uBox, x - L.w / 2, L.h / 2 - y, w, h);
    gl.uniform2f(at.uTurnZ, turn, z);
    gl.uniform1i(at.uKind, kind);
    gl.uniform4f(at.uTint, ...tint);
    gl.uniform1f(at.uBlur, blur);
    gl.uniform1f(at.uAdd, add);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  /** clock: seconds since the page opened. t: seconds since the click, or null while waiting.
      L: the layout for the canvas's size. bare: leave the cards out (the real links have taken over). */
  function draw(clock, t, L, bare = false) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (L.w * L.h)));
    const [W, H] = [Math.round(L.w * dpr), Math.round(L.h * dpr)];
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    gl.viewport(0, 0, W, H);

    // --- which world, and how far it has taken over
    const act = t === null || t < FIRST ? -1 : Math.min(8, Math.floor((t - FIRST) / STEP));
    const local = act < 0 ? 0 : t - startOf(act);
    const to = act < 0 || act === 8 ? 0 : act + 1;
    const from = act <= 0 ? 0 : act;
    const wipe = act < 0 ? 1 : calm ? 1 : easeInOut(span(local, act === 8 ? [0.1, 1.2] : TL.wipe)) * 0.55 + span(local, act === 8 ? [0.1, 1.2] : TL.wipe) * 0.45;
    const hit = t === null ? -1 : t - HIT;
    const flash = calm || hit < -0.12 ? 0 : hit < 0 ? (hit + 0.12) / 0.12 : Math.exp(-hit * 2.6);

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(flat);
    gl.useProgram(world.p);
    gl.uniform2f(world.at.uRes, W, H);
    gl.uniform2f(world.at.uFocusA, ...focusOf(act > 0 && act < 9 ? act - 1 : -1, L));
    gl.uniform2f(world.at.uFocusB, ...focusOf(act < 8 ? act : -1, L));
    gl.uniform1i(world.at.uFrom, from);
    gl.uniform1i(world.at.uTo, to);
    gl.uniform1f(world.at.uWipe, wipe);
    gl.uniform1f(world.at.uT, clock);
    gl.uniform1f(world.at.uTa, act <= 0 ? clock : calm ? 3 : local + STEP);
    gl.uniform1f(world.at.uTb, to === 0 ? clock : calm ? 3 : local);
    gl.uniform1f(world.at.uFlash, flash * 0.9);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    const cards = COMPETITIONS.map((_, i) => cardAt(i, t, clock, L, calm));

    // --- things in the air: loose ones drift behind the poster, thrown ones fly in front of everything
    const scatter = (front) => {
      if (calm || t === null) return;
      gl.useProgram(air.p);
      gl.bindVertexArray(airShape);
      gl.uniform2f(air.at.uView, L.w, L.h);
      const some = (mode, time, fade, f) => {
        if (fade <= 0 || front !== [0, 1, 8].includes(mode)) return;
        gl.uniform1i(air.at.uMode, mode);
        gl.uniform1f(air.at.uT, time);
        gl.uniform1f(air.at.uFade, fade);
        gl.uniform2f(air.at.uFocus, f[0] * L.h, f[1] * L.h);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, AIR);
      };
      if (act > 0) some(act, local + STEP, 1 - span(local, [0, 0.6]), focusOf(act - 1, L));
      if (act >= 0 && act < 8) some(act + 1, local, span(local, [0.3, 0.9]), focusOf(act, L));
      if (hit > 0) some(0, hit, 1, [0, 0.05]);
    };
    scatter(false);

    // --- rangoli rings turn behind the finale
    gl.useProgram(sprite.p);
    gl.bindVertexArray(flat);
    const round = t === null ? 0 : span(t, [FINALE + 0.5, HIT - 0.2]);
    if (round > 0) {
      const size = L.h * (L.upright ? 0.95 : 1.55) * (0.8 + 0.2 * easeOut(round));
      const fade = calm ? 0.3 : hit > 0 ? lerp(0.7, 0.22, easeOut(clamp(hit / 1.4))) : round * 0.7;
      drawSprite(L, { x: L.w / 2, y: L.h * 0.47, w: size, h: size, turn: calm ? 0 : clock * 0.12 + spun(Math.min(t, HIT) - CIRCLE[0]) * 0.12, tint: [fade, fade, fade, 1], add: 1 });
    }

    if (!bare) {
      // --- shadows under the cards, softer the higher they are
      if (round === 0 || hit > 0.4) {
        cards.forEach((c, i) => {
          const w = c.h / RATIO;
          const high = c.up || 0;
          const blur = c.h * (0.07 + 0.05 * high);
          // a card in pieces, or edge on, has next to no shadow
          const whole = c.p > 0 && c.p < 1 && ![0, 3, 4].includes(i) ? Math.abs(Math.cos(c.p * Math.PI)) ** 3 : 1;
          drawSprite(L, { x: c.x, y: c.y + c.h * (0.02 + 0.03 * high), w: w + blur * 1.6, h: c.h + blur * 1.6, turn: -c.rz, kind: 1, blur, tint: [0, 0, 0, 0.5 * whole] });
        });
      }

      // --- the emblem in the middle of the circle, closing. Posters pass in front of it and behind it.
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      if (round > 0 && hit < 0.9) {
        const e = L.upright ? L.w * 0.62 : L.h * 0.5;
        const join = easeInOut(span(t, [FINALE + 1, HIT]));
        const show = calm ? 0 : clamp(round * 4) * (hit > 0.35 ? clamp(1 - (hit - 0.35) / 0.5) : 1);
        const apart = (1 - join) * e * 0.5;
        const grow = hit > 0 ? 1 + easeOut(clamp(hit / 0.8)) * 0.22 : 1;
        const [w, y0] = [e * 1.0183, L.h * 0.42];
        gl.depthMask(false);
        for (const [img, tex, start, width, side] of [[left, art.left, 0, 0.5856, -1], [right, art.right, 0.4513, 0.5487, 1]]) {
          const pw = w * width * grow;
          const ph = pw * (img.naturalHeight / img.naturalWidth);
          drawSprite(L, {
            x: L.w / 2 + (start + width / 2 - 0.5) * w * grow + side * apart, y: y0 - (e / 2) * grow + ph / 2, w: pw, h: ph,
            turn: -side * (1 - join) * 0.12, tex, tint: [1, 1, 1, show], z: -L.h * 0.2,
          });
        }
        gl.depthMask(true);
      }

      // --- the cards, the one on show last
      gl.useProgram(card.p);
      gl.bindVertexArray(cardShape);
      gl.uniform2f(card.at.uView, L.w, L.h);
      gl.uniform1f(card.at.uT, clock);
      gl.uniform1i(card.at.uFront, 0);
      gl.uniform1i(card.at.uBackTex, 1);
      bind(1, art.back);
      const order = cards.map((_, i) => i).sort((a, b) => (cards[a].up || 0) - (cards[b].up || 0) || (cards[a].z || 0) - (cards[b].z || 0));
      for (const i of order) {
        const c = cards[i];
        const mode = c.p > 0 && c.p < 1 ? i + 1 : 0;
        if (c.up) gl.clear(gl.DEPTH_BUFFER_BIT); // always over the little ones
        bind(0, art.posters[i]);
        gl.uniform2f(card.at.uSize, c.h / RATIO, c.h);
        gl.uniform3f(card.at.uPos, c.x - L.w / 2, L.h / 2 - c.y, c.z || 0);
        gl.uniform3f(card.at.uRot, c.rx || 0, c.ry || 0, -(c.rz || 0));
        gl.uniform1i(card.at.uMode, mode);
        gl.uniform1f(card.at.uP, c.p);
        gl.uniform1f(card.at.uGlow, c.glow || 0);
        // on the far side of the circle they fall into shade
        gl.uniform1f(card.at.uDim, round > 0 && hit < 0 ? clamp(1 + (c.z || 0) / (L.h * 1.6), 0.35, 1) : 1);
        gl.drawArrays(gl.TRIANGLES, ...ranges[mode]);
      }
      gl.disable(gl.DEPTH_TEST);
    }

    scatter(true);
  }

  return {
    draw,
    destroy() {
      for (const { p } of [world, card, sprite, air]) gl.deleteProgram(p);
      for (const t of [art.back, art.rings, art.left, art.right, ...art.posters]) gl.deleteTexture(t);
    },
  };
}
