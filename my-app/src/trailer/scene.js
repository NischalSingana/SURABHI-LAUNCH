/* The night crowd: tens of thousands of phone lights, drawn with WebGL2 and no libraries.
   Each light knows its place in the crowd and its place in every number from 10 to 1. The vertex shader
   blends between them, so the CPU only sends a few numbers per frame. The picture depends only on the
   time it is given: two screens asked for the same moment show the same moment. */
import { COUNT, END, TL } from './timeline';

const HEAD = '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n';
const ROW = 512; // width of the texture that holds the numbers

const POINT_VS = HEAD + `
layout(location=0) in vec4 aSeed;
layout(location=1) in vec3 aSpot;   // x, z in the crowd; role: 0 stays, 1 number, 2 ring
uniform sampler2D uShapes;          // where each light sits in each number
uniform int uFrom, uTo, uRows;      // which number we are leaving, which one we are forming
uniform float uT, uWave, uUp, uTurn, uSink, uBlast, uSweep, uPulse, uBeat, uPitch, uRise, uAspect, uH, uRing, uHeat;
uniform vec2 uSpark;
out vec3 vColour;
const float PI = 3.14159265, LENS = 2.1445, AWAY = 12.0;

float ease(float x) { x = clamp(x, 0., 1.); return x * x * x * (x * (x * 6. - 15.) + 10.); }
// the same move for every light, but each one sets off at its own moment
float go(float u, float when, float spread) { return ease(u * (1. + spread) - when * spread); }
vec3 wind(vec3 p, float t) {
  return vec3(sin(p.y * .9 + t * 1.3 + p.z * .5) + sin(p.z * 1.7 - t),
              sin(p.x * .8 - t * 1.1) + cos(p.z * .9 + t * .7),
              sin(p.y * 1.1 + t) + cos(p.x * 1.3 - t * .9));
}
vec2 spun(vec2 v, float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)) * v; }
vec2 shape(int number) {
  return texelFetch(uShapes, ivec2(gl_VertexID % ${ROW}, number * uRows + gl_VertexID / ${ROW}), 0).xy;
}
void main() {
  float role = aSpot.z;
  // --- standing in the crowd, arm in the air, swaying together
  vec3 p = vec3(aSpot.x, -1.55 + aSeed.x * .5, aSpot.y);
  p.x += sin(uT * 1.5 + aSpot.x * .12 + aSeed.y * 1.6) * .13;
  p.y += abs(cos(uT * 1.5 + aSpot.x * .12 + aSeed.y * 1.6)) * .05;
  float away = length(vec2(aSpot.x, aSpot.y + 9.));
  float front = uWave * 85.;
  float crest = exp(-pow((away - front) / 3.2, 2.)) * step(.001, uWave) * (1. - smoothstep(.85, 1., uWave));
  float lit = smoothstep(front, front - 5., away) * step(.001, uWave);
  // every second a ripple runs out through the crowd
  float ripple = exp(-pow((away - uBeat * 58.) / 4., 2.)) * (1. - uBeat) * step(0., uBeat);
  p.y += crest * 1.1 + ripple * .55 - uRise;
  float c = cos(uPitch), s = sin(uPitch);
  p = vec3(p.x, p.y * c + p.z * s, p.z * c - p.y * s);

  float idle = step(.91, aSeed.w) * (.6 + .4 * sin(uT * (.6 + aSeed.x * 1.4) + aSeed.y * 40.)) + .018;
  float holds = step(.6, aSeed.w); // two in five have a light in the air
  float twinkle = .72 + .28 * sin(uT * (2. + aSeed.x * 5.) + aSeed.y * 60.);
  float bright = mix(idle, .03 + .8 * holds * twinkle, lit) + (crest + ripple * .9) * (.12 + holds);
  float depth = -p.z;
  float size = mix(.022, .058, aSeed.y * aSeed.y) * (1. + crest * .6 + ripple * .4);
  bright *= mix(1., .5, smoothstep(12., 65., depth));
  vec3 colour = mix(vec3(1., .86, .58), vec3(.93, 1., .95), step(.62, aSeed.x));
  colour = mix(colour, vec3(.45, 1., .74), step(.9, aSeed.x));

  // --- taking off and forming the numbers
  if (role > .5) {
    float up = go(uUp, aSeed.z, .9);
    float k = go(uTurn, fract(aSeed.w * 7.3 + aSeed.x), .55);
    vec2 a = shape(uFrom), b = shape(uTo);
    vec3 q = vec3(mix(a, b, k), (aSeed.z - .5) * .16);
    if (role < 1.5) {
      // each change has its own way of coming apart
      float loose = sin(PI * k);
      int way = uTo % 4;
      if (way == 1) q.xy = spun(q.xy, loose * (1.5 - length(q.xy)) * 1.5);
      else if (way == 2) q.y += loose * (aSeed.y - .5) * 1.5;
      else if (way == 3) q.xy *= 1. + loose * aSeed.y * .75;
      else q.z += loose * (aSeed.y - .15) * 1.0;
      q += wind(q * 4., uT * 2.) * loose * .07;
    }
    float lean = sin(uT * .9) * .2;
    q = vec3(q.x * cos(lean) + q.z * sin(lean), q.y, q.z * cos(lean) - q.x * sin(lean));
    q = q * uRing * (1. + uPulse * .055) + vec3(0., .3, -AWAY);

    float air = sin(PI * up);
    p = mix(p, q, up) + wind(p * .33, uT * .8) * air * 1.4;
    p.y += air * (aSeed.y - .3) * 3.;

    float star = step(.955, aSeed.y); // a few big lights among the fine ones
    float sky = mix(.36, 1.25, star);
    if (role > 1.5) {
      // cinema countdown: the ring is wiped clockwise once per second
      float angle = fract(atan(a.x, a.y) / (2. * PI) + 1.);
      sky *= mix(.16, .85, step(angle, uSweep)) + 1.6 * exp(-pow((angle - uSweep) * 30., 2.));
    }
    bright = mix(bright, sky * (.65 + .35 * twinkle) * (1. + uPulse * 1.2), up);
    size = mix(size, mix(.0095, .03, star), up);
    // starts as pale emerald-white, ends as deep gold
    vec3 cool = mix(vec3(.6, 1., .8), vec3(1., .95, .8), aSeed.y);
    vec3 warm = mix(vec3(1., .58, .14), vec3(1., .84, .46), aSeed.y);
    colour = mix(colour, mix(cool, warm, uHeat), up);
    depth = -p.z;
  }
  vec2 at = p.xy * LENS / max(depth, .3);
  at.x /= uAspect;
  float px = clamp(size * LENS / max(depth, .3) * uH * 1.6, 1.3, uH * .03);
  if (depth < .6) { bright = 0.; at = vec2(3.); }

  // --- falling into one point
  float sink = clamp(uSink * 1.55 - aSeed.w * .55, 0., 1.);
  sink *= sink * sink;
  // the crowd is drawn straight in, the ring and number spiral; anything off screen just goes out
  bright *= 1. - smoothstep(.95, 1.35, max(abs(at.x), abs(at.y))) * smoothstep(0., .02, uSink);
  vec2 off = (at - uSpark) * vec2(uAspect, 1.);
  off = spun(off, sink * (role > .5 ? 1.8 + aSeed.x * 1.6 : .25)) * (1. - sink);
  bright *= 1. - .93 * smoothstep(.75, 1., sink);

  // --- zero: thrown outwards, past the edges of the screen
  if (uBlast > 0.) {
    float a = aSeed.x * 2. * PI;
    float reach = (1. - pow(1. - uBlast, 3.)) * (.02 + 2.8 * aSeed.y) * max(uAspect, 1.);
    off = spun(vec2(cos(a), sin(a)) * reach, (1. - uBlast) * .5);
    bright = pow(1. - uBlast, 2.) * (.3 + aSeed.z);
    px = mix(1.6, 6., aSeed.w * aSeed.w) * uH / 900.;
    colour = mix(vec3(1., .62, .2), vec3(1., .93, .75), aSeed.z);
  }
  at = uSpark + off / vec2(uAspect, 1.);
  gl_Position = vec4(at, 0., 1.);
  gl_PointSize = px;
  vColour = colour * bright;
}`;

const POINT_FS = HEAD + `
in vec3 vColour; out vec4 o;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float glow = exp(-r * r * 5.) * (1. - smoothstep(.8, 1., r));
  o = vec4(vColour * glow, 1.);
}`;

const QUAD_VS = HEAD + `
out vec2 uv;
void main() { uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;

const COPY_FS = HEAD + `
in vec2 uv; out vec4 o; uniform sampler2D uTex; uniform float uGain;
void main() { o = vec4(texture(uTex, uv).rgb * uGain, 1.); }`;

const TRAIL_FS = HEAD + `
in vec2 uv; out vec4 o; uniform sampler2D uTex, uPast; uniform float uGain;
void main() { o = vec4(max(texture(uTex, uv).rgb, texture(uPast, uv).rgb * uGain), 1.); }`;

const BLUR_FS = HEAD + `
in vec2 uv; out vec4 o; uniform sampler2D uTex; uniform vec2 uStep;
void main() {
  vec3 c = texture(uTex, uv).rgb * .227;
  c += (texture(uTex, uv + uStep * 1.385).rgb + texture(uTex, uv - uStep * 1.385).rgb) * .316;
  c += (texture(uTex, uv + uStep * 3.231).rgb + texture(uTex, uv - uStep * 3.231).rgb) * .0703;
  o = vec4(c, 1.);
}`;

const FINAL_FS = HEAD + `
in vec2 uv; out vec4 o;
uniform sampler2D uTex, uGlow;
uniform float uT, uAspect, uHorizon, uNight, uBeams, uFlash, uStreak, uCore, uShock, uFade;
uniform vec2 uSpark;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = uv * 2. - 1.;
  float up = p.y - uHorizon;
  // night sky: emerald haze sitting on the horizon
  vec3 sky = mix(vec3(.004, .016, .012), vec3(.006, .028, .021), exp(-abs(up) * 1.2));
  sky += vec3(.035, .19, .135) * exp(-abs(up) * (up > 0. ? 3.4 : 7.)) * exp(-p.x * p.x * .7) * .8;
  // stage beams rising from the horizon
  float beams = 0.;
  for (int i = 0; i < 7; i++) {
    float f = float(i) - 3.;
    vec2 q = vec2((p.x - f * .2) * uAspect, up + .03);
    float a = atan(q.x, max(q.y, .0001)) - f * .17 - sin(uT * (.5 + .07 * f) + f * 2.1) * .34;
    beams += (exp(-a * a * 260.) * .55 + exp(-a * a * 2600.) * .5) * step(0., q.y) * exp(-q.y * 1.05) * smoothstep(0., .05, q.y);
  }
  sky += mix(vec3(.16, .62, .44), vec3(.9, .72, .38), .3) * beams * uBeams * .5;
  vec3 c = sky * uNight;
  c += texture(uTex, uv).rgb + texture(uGlow, uv).rgb * 1.1;
  // the spark, with a lens streak
  vec2 s = (p - uSpark) * vec2(uAspect, 1.);
  float d = length(s);
  c += vec3(1., .93, .76) * uCore * (.0016 / (d * d + .0011) + .02 / (d + .06));
  c += vec3(1., .88, .62) * uStreak * exp(-abs(s.y) * 130.) * exp(-abs(s.x) * 1.5);
  c += vec3(1., .92, .74) * uFlash * exp(-d * 1.5);
  // zero: a ring of light racing outwards
  float edge = uShock * 2.6 * max(uAspect, 1.);
  c += vec3(1., .82, .5) * (exp(-pow((d - edge) * 9., 2.)) + .25 * exp(-max(edge - d, 0.) * 5.) * step(d, edge)) * step(.001, uShock) * pow(1. - uShock, 2.);
  c *= 1. - .22 * dot(p, p) * uNight;
  c = 1. - exp(-c * 1.35);
  c += (hash(uv * 913. + fract(uT)) - .5) / 170.;
  c *= uFade;
  o = vec4(c, 1.);
}`;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const x = clamp01(v); return x * x * (3 - 2 * x); };
const span = (t, from, length) => clamp01((t - from) / length);

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'Shader failed to link');
  const at = {};
  return { p, set: (name) => (at[name] ??= gl.getUniformLocation(p, name)) };
}

/* Points inside a number, drawn once in the fest's own typeface. Ring radius = 1. */
function numberPoints(text) {
  const n = 420;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true });
  // "10" is made a little smaller so it fits the ring
  x.font = `700 ${n * (text.length > 1 ? 0.62 : 0.78)}px "Bodoni Moda", Didot, serif`;
  x.textAlign = 'center';
  x.fillStyle = x.strokeStyle = '#fff';
  x.lineWidth = n * 0.02;
  const m = x.measureText(text);
  const y = n / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  const left = n / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
  x.fillText(text, left, y);
  x.strokeText(text, left, y);
  const data = x.getImageData(0, 0, n, n).data;
  const hits = [];
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) hits.push((i - 3) / 4);
  return () => {
    const h = hits[Math.floor(Math.random() * hits.length)];
    return [(((h % n) + Math.random()) / n - 0.5) * 2, (0.5 - (Math.floor(h / n) + Math.random()) / n) * 2];
  };
}

export async function createScene(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  await document.fonts.load('700 100px "Bodoni Moda"', '0123456789');

  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const count = small ? 34000 : 80000;

  // --- one row of numbers per light, and its place in each of the numbers
  const FLOATS = 7;
  const data = new Float32Array(count * FLOATS);
  const rows = Math.ceil(count / ROW);
  const shapes = new Float32Array(ROW * rows * COUNT * 2);
  const numbers = Array.from({ length: COUNT }, (_, i) => numberPoints(String(COUNT - i)));
  const r = Math.random;
  const spread = Math.max(1.05, (window.innerWidth / window.innerHeight) * 0.52); // the crowd reaches both edges of a wide wall
  for (let i = 0; i < count; i++) {
    const z = -(3.2 + 72 * Math.pow(r(), 1.25));
    const pick = r();
    const role = pick < 0.34 ? 0 : pick < 0.8 ? 1 : 2;
    const a = r() * Math.PI * 2;
    const radius = r() < 0.72 ? 1 + (r() - 0.5) * 0.02 : 1.09 + (r() - 0.5) * 0.008;
    const onRing = [Math.sin(a) * radius, Math.cos(a) * radius];
    for (let n = 0; n < COUNT; n++) shapes.set(role === 2 ? onRing : numbers[n](), (n * ROW * rows + i) * 2);
    data.set([r(), r(), r(), r(), (r() - 0.5) * 2 * (Math.abs(z) * spread + 3), z, role], i * FLOATS);
  }
  const shapeTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shapeTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, ROW, rows * COUNT, 0, gl.RG, gl.FLOAT, shapes);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  let offset = 0;
  [4, 3].forEach((n, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, FLOATS * 4, offset * 4);
    offset += n;
  });
  const empty = gl.createVertexArray();

  const points = program(gl, POINT_VS, POINT_FS);
  const copy = program(gl, QUAD_VS, COPY_FS);
  const mix = program(gl, QUAD_VS, TRAIL_FS);
  const blur = program(gl, QUAD_VS, BLUR_FS);
  const final = program(gl, QUAD_VS, FINAL_FS);

  // light trails need more than 8 bits, or they never quite fade out
  const deep = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const target = () => ({ tex: gl.createTexture(), fb: gl.createFramebuffer() });
  let [now, before, glowA, glowB, fresh] = [target(), target(), target(), target(), target()];
  const shape = (t, w, h) => {
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    if (deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };

  let W = 0;
  let H = 0;
  let cssW = 0;
  let cssH = 0;
  let quality = 1;
  const resize = () => {
    cssW = canvas.clientWidth;
    cssH = canvas.clientHeight;
    const fit = Math.sqrt((2560 * 1440) / Math.max(1, cssW * cssH));
    const scale = Math.min(window.devicePixelRatio || 1, 2, fit) * quality;
    W = canvas.width = Math.max(2, Math.round(cssW * scale));
    H = canvas.height = Math.max(2, Math.round(cssH * scale));
    shape(now, W, H);
    shape(before, W, H);
    shape(fresh, W, H);
    shape(glowA, Math.ceil(W / 4), Math.ceil(H / 4));
    shape(glowB, Math.ceil(W / 4), Math.ceil(H / 4));
  };

  const quad = (prog, to, w, h, tex) => {
    gl.useProgram(prog.p);
    gl.bindVertexArray(empty);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(prog.set('uTex'), 0);
  };

  // slow graphics card: draw fewer pixels instead of dropping frames
  let slow = 0;
  const pace = (dt) => {
    slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 24 && quality > 0.5) {
      quality *= 0.8;
      slow = 0;
      resize();
    }
  };

  /** clock: seconds, drives the swaying. t: seconds since the shared start, or null while waiting. */
  function draw(clock, dt, t) {
    if (canvas.clientWidth !== cssW || canvas.clientHeight !== cssH) resize();
    if (t === null) pace(dt);
    const run = t ?? -1;
    const aspect = W / H;
    const into = run - TL.first; // seconds into the ten
    const counting = into >= 0 && run < TL.zero;
    const beat = counting ? into % 1 : -1;
    const pulse = counting ? Math.exp(-beat * 5) : 0;
    const heat = smooth(into / (COUNT - 2));
    const closing = clamp01(into / COUNT); // the whole scene tightens as zero gets closer
    // a number starts changing just before its second begins, and is readable just after
    const index = Math.min(COUNT - 1, Math.max(0, Math.floor(into + 0.38)));
    const turn = index === 0 ? 1 : span(into, index - 0.38, TL.morph);
    const crane = smooth(span(run, 0.2, 1.4));
    const lookUp = smooth(span(run, TL.lift, 1.3));
    const pitch = 0.13 - 0.15 * crane + 0.29 * lookUp;
    const blast = span(run, TL.zero, END - TL.zero);
    const sy = 0.054; // middle of the ring

    // 1. the lights
    gl.bindFramebuffer(gl.FRAMEBUFFER, fresh.fb);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(points.p);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shapeTex);
    gl.uniform1i(points.set('uShapes'), 0);
    gl.uniform1i(points.set('uRows'), rows);
    gl.uniform1i(points.set('uFrom'), Math.max(0, index - 1));
    gl.uniform1i(points.set('uTo'), index);
    const u = {
      uT: clock, uWave: Math.pow(span(run, TL.wave, 2), 1.5),
      uUp: span(run, TL.lift, TL.first + 0.08 - TL.lift), uTurn: turn,
      uSink: span(run, TL.sink, TL.zero - TL.sink), uBlast: blast,
      uSweep: counting ? beat : 0, uPulse: pulse * (0.7 + 0.6 * closing), uBeat: beat,
      uPitch: pitch, uRise: 1.5 * crane, uAspect: aspect, uH: H, uHeat: heat,
      uRing: Math.min(4.1, 0.4 * 11.19 * aspect) * (0.86 + 0.14 * closing),
    };
    for (const k in u) gl.uniform1f(points.set(k), u[k]);
    gl.uniform2f(points.set('uSpark'), 0, sy);
    if (blast < 1) gl.drawArrays(gl.POINTS, 0, count);
    gl.disable(gl.BLEND);

    // ...and the trails they leave: a fading copy of the frames before
    [now, before] = [before, now];
    quad(mix, now.fb, W, H, fresh.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, before.tex);
    gl.uniform1i(mix.set('uPast'), 1);
    const trail = !deep || t === null ? 0 : blast > 0 ? 0.6 : 0.88;
    gl.uniform1f(mix.set('uGain'), trail ? Math.pow(trail, Math.max(dt, 0.004) * 60) : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 2. glow, at a quarter of the size
    const gw = Math.ceil(W / 4);
    const gh = Math.ceil(H / 4);
    quad(copy, glowA.fb, gw, gh, now.tex);
    gl.uniform1f(copy.set('uGain'), 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    for (const wide of [1, 2.4]) {
      quad(blur, glowB.fb, gw, gh, glowA.tex);
      gl.uniform2f(blur.set('uStep'), wide / gw, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      quad(blur, glowA.fb, gw, gh, glowB.tex);
      gl.uniform2f(blur.set('uStep'), 0, wide / gh);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // 3. sky, beams, spark and lens streak
    quad(final, null, W, H, now.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, glowA.tex);
    gl.uniform1i(final.set('uGlow'), 1);
    // the first light is down in the crowd; the last one is in the middle of the ring
    const opening = run >= 0 && run < TL.sink;
    const first = opening ? span(run, TL.spark, 0.12) * Math.exp(-Math.max(0, run - 0.3) * 2.2) : 0;
    const gather = run < TL.zero ? smooth(span(run, TL.sink + 0.2, TL.zero - TL.sink - 0.2)) : 0;
    const after = run >= TL.zero ? Math.exp(-(run - TL.zero) * 4.5) : 0;
    const f = {
      uT: clock, uAspect: aspect,
      uHorizon: -2.1445 * Math.tan(pitch),
      uNight: (1 - smooth(span(run, TL.sink, 0.5))) * (1 + pulse * 0.4),
      uBeams: smooth(span(run, 0.8, 1.2)) * (0.55 + 0.75 * closing + pulse * 0.7),
      uFlash: pulse * (0.03 + 0.09 * closing) + after * 1.6,
      uStreak: first * 0.8 + pulse * closing * 0.35 + gather * 0.9 + after * 1.6,
      uCore: first * 0.7 + gather + after * 2,
      uShock: blast,
      uFade: 1 - smooth(span(run, TL.zero + 0.35, END - TL.zero - 0.35)),
    };
    for (const k in f) gl.uniform1f(final.set(k), f[k]);
    gl.uniform2f(final.set('uSpark'), 0, first > 0.02 ? -2.1445 * Math.tan(pitch) - 0.33 : sy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function destroy() {
    for (const t of [now, before, glowA, glowB, fresh]) {
      gl.deleteTexture(t.tex);
      gl.deleteFramebuffer(t.fb);
    }
    for (const p of [points, copy, mix, blur, final]) gl.deleteProgram(p.p);
    gl.deleteTexture(shapeTex);
    gl.deleteBuffer(buffer);
    gl.deleteVertexArray(vao);
    gl.deleteVertexArray(empty);
  }

  return { draw, destroy };
}
