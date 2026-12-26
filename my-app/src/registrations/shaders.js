/* Everything the graphics card draws. "mode" is the competition's number, 1 to 8; 0 is the emerald stage. */
const HEAD = `#version 300 es
precision highp float;
precision highp int;
const float PI = 3.14159265;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 17.7)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.03 + 7.1) * .27 + noise(p * 4.1 + 3.7) * .15 + noise(p * 8.3) * .08; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec3 paint(float k) { // Chitrakala's poster colours
  return k < .2 ? vec3(.93, .49, .04) : k < .4 ? vec3(.44, .2, .62) : k < .6 ? vec3(.1, .52, .33) : k < .8 ? vec3(.86, .2, .22) : vec3(.36, .62, .85);
}
`;

/* ---------- background: eight worlds, and the way each one takes over from the last ---------- */
export const WORLD_VS = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0., 1.); }`;

export const WORLD_FS = HEAD + `
uniform vec2 uRes, uFocusA, uFocusB; // where the poster is, in the old and the new world
uniform int uFrom, uTo;
uniform float uWipe, uT, uTa, uTb, uFlash;
out vec4 o;

// paint splats: one per cell, reaching past its edges
float splat(vec2 p, float cells, float seed, out float id) {
  vec2 g = p * cells, c = floor(g);
  float best = -1.; id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 k = c + vec2(x, y), r = hash2(k + seed);
    vec2 d = g - k - .2 - r * .6;
    float a = atan(d.y, d.x);
    float spikes = (pow(abs(sin(a * (2. + floor(r.x * 3.)) + r.y * 9.)), 4.) * .2 + noise(vec2(a * 2.4 + r.x * 40., seed)) * .2) * smoothstep(.02, .3, length(d));
    float v = .22 + r.y * .24 + spikes - length(d);
    if (v > best) { best = v; id = hash(k + seed + 3.); }
  }
  return best;
}

vec3 stage(vec2 q, float t) { // emerald, as on the launch page
  float d = length((q - vec2(0., -.12)) / vec2(1.25, .95));
  vec3 c = mix(vec3(.098, .404, .318), vec3(.082, .329, .258), smoothstep(0., .32, d));
  c = mix(c, vec3(.059, .231, .18), smoothstep(.32, .62, d));
  c = mix(c, vec3(.027, .125, .102), smoothstep(.62, 1., d));
  vec2 r = q - vec2(0., .64);
  float a = atan(r.x, -r.y);
  float ray = pow(.5 + .5 * sin(a * 19. + sin(t * .11) * 1.3), 3.) * .6 + pow(.5 + .5 * sin(a * 31. - t * .13), 4.) * .4;
  return c + vec3(.45, .85, .7) * ray * .13 * exp(-abs(a) * 1.7) * smoothstep(1.15, .1, length(r));
}

vec3 world(int m, vec2 q, vec2 f, float t, float a) {
  vec2 n = vec2(q.x / a, q.y); // -.5 to .5 both ways
  float rim = max(smoothstep(.3, .52, abs(n.x)), smoothstep(.27, .5, abs(n.y)));
  if (m == 1) {
    vec3 c = mix(vec3(.05, .145, .29), vec3(.03, .075, .17), length(q));
    for (int i = 0; i < 3; i++) {
      float id, s = float(i);
      float v = splat(q + vec2(.13 * s, t * .004 * (s + 1.)), 2.1 + s * 1.5, 11. * s + 2., id);
      float in_ = smoothstep(0., .012, v - (1. - rim) * .75);
      c = mix(c, paint(id) * (.72 + .28 * smoothstep(0., .3, v)), in_);
    }
    return c;
  }
  if (m == 2) {
    vec3 c = mix(vec3(.09, .42, .86), vec3(.03, .24, .66), smoothstep(-.35, .5, q.y));
    vec2 d = q - f - vec2(0., .08);
    float g = atan(d.y, d.x);
    c += vec3(1., .93, .7) * (exp(-length(d) * 3.4) * .5 + pow(.5 + .5 * sin(g * 14. + t * .25), 4.) * exp(-length(d) * 2.) * .16);
    float cl = fbm(vec2(q.x * 2.2 + t * .05, q.y * 3.4)) + fbm(vec2(q.x * 5. - t * .03, q.y * 6.)) * .35;
    float bank = smoothstep(.0, .3, cl - .5 - (q.y + .33) * 2.3);
    return mix(c, mix(vec3(.7, .83, .97), vec3(1.), smoothstep(.5, .95, cl)), bank);
  }
  if (m == 3) {
    float floor_ = step(q.y, -.27);
    vec2 p = vec2(q.x, floor_ > .5 ? -.54 - q.y : q.y);
    float panel = .55 + .45 * smoothstep(.0, .25, abs(sin((p.x) * 7.5)));
    float glow = exp(-abs(p.x - f.x) * 2.1) * (.55 + .45 * smoothstep(-.3, .3, p.y));
    vec3 c = vec3(.74, .03, .05) * glow * panel + vec3(.12, .004, .01);
    for (int i = 0; i < 4; i++) { // follow spots swinging across the hall
      float k = float(i), s = (k - 1.5) * a * .3;
      vec2 r = p - vec2(s, .62);
      float w = atan(r.x, -r.y) - sin(t * 1.15 + k * 1.9) * .5;
      c += vec3(1., .3, .27) * smoothstep(.075, .0, abs(w)) * .2 * smoothstep(1.3, .1, length(r));
    }
    return c * (floor_ > .5 ? .34 * smoothstep(-.56, -.27, q.y) + .05 : 1.);
  }
  if (m == 4) {
    float cl = fbm(q * 2.1 + vec2(t * .03, 0.));
    vec3 c = mix(vec3(.13, .06, .13), vec3(.5, .24, .13), smoothstep(-.5, .55, q.y + (cl - .5) * .8));
    c += vec3(1., .56, .2) * exp(-length(q - f) * 2.5) * .5;
    // two strips of film running past behind everything
    for (int i = 0; i < 2; i++) {
      vec2 p = turn(i == 0 ? .2 : -.13) * (q - vec2(0., i == 0 ? .3 : -.27));
      float y = p.y / .1, x = p.x + t * (i == 0 ? .22 : -.16);
      float band = smoothstep(1.02, 1., abs(y));
      float hole = smoothstep(.36, .3, abs(fract(x * 26.) - .5)) * smoothstep(.09, .06, abs(abs(y) - .84));
      float cell = smoothstep(.47, .45, abs(fract(x * 5.2) - .5)) * smoothstep(.68, .66, abs(y));
      vec3 strip = vec3(.07, .03, .05) + vec3(.62, .35, .16) * cell * (.35 + .5 * hash(vec2(floor(x * 5.2), i))) + vec3(.8, .55, .3) * hole;
      c = mix(c, strip, band * .5);
    }
    return c * (.96 + .04 * noise(vec2(t * 14., 1.)));
  }
  if (m == 5) {
    float x = n.x * 11. + sin(q.y * 5. + n.x * 6. + t * .5) * .16;
    float fold = .5 + .5 * sin(x * 2. * PI * .5 + sin(x * 1.7) * .9);
    vec3 c = mix(vec3(.12, .006, .012), vec3(.47, .03, .04), fold * fold);
    c *= .34 + 1.15 * exp(-pow(length((q - f) * vec2(1., .8)) * 1.65, 2.)) + .12 * smoothstep(-.2, .5, q.y);
    float hem = q.y - .43 + .035 * abs(sin(n.x * 11. * PI * .5)); // the pelmet, with its gold fringe
    c = mix(c, vec3(.36, .02, .03) * (.5 + .7 * fold), smoothstep(0., .004, hem));
    return mix(c, vec3(.9, .66, .3), smoothstep(.007, .004, abs(hem)) * .9);
  }
  if (m == 6) {
    vec3 c = mix(vec3(1., .81, .36), vec3(.98, .72, .24), length(q - f));
    for (int i = 0; i < 6; i++) { // strings, still ringing
      float k = float(i), y = -.19 + k * .076;
      float amp = .016 * exp(-t * (.5 + k * .1)) + .0025;
      float w = y + sin(n.x * PI * (2. + mod(k, 3.)) + k) * sin(t * (17. + k * 3.)) * amp * cos(n.x * PI);
      c = mix(c, vec3(.83, .53, .1), smoothstep(.0026, .0008, abs(q.y - w)) * .55);
    }
    float edge = .4 + .035 * sin(q.x * 5.2 + t * .5) + .02 * sin(q.x * 11. - t * .7);
    float e = abs(q.y) - edge;
    c = mix(c, vec3(1., .93, .72), smoothstep(-.014, -.011, e));
    return mix(c, mix(vec3(.05, .21, .33), vec3(.035, .15, .25), noise(q * 9.)), smoothstep(0., .003, e));
  }
  if (m == 7) {
    vec3 c = vec3(.985, .972, .985);
    for (int i = 0; i < 5; i++) { // dupattas in the air
      float k = float(i), x = q.x * (1.1 + k * .13) + t * (.17 + k * .03) + k * 1.7;
      float y = sin(x * 2.3) * .2 + sin(x * 4.1 + k) * .07 + (k - 2.) * .17;
      float w = .035 + .05 * abs(sin(x * 1.4 + k * 2.));
      float d = (q.y - y) / w;
      vec3 v = i == 0 ? vec3(.95, .5, .12) : i == 1 ? vec3(.55, .25, .8) : i == 2 ? vec3(.88, .25, .55) : i == 3 ? vec3(.98, .7, .25) : vec3(.4, .16, .62);
      c = mix(c, v, smoothstep(1., .93, abs(d)) * (.1 + .13 * (d * .5 + .5)));
    }
    return c;
  }
  if (m == 8) {
    vec2 p = vec2(q.x - f.x * .5, (q.y + .06) * 2.3);
    float r = length(p);
    vec3 c = mix(vec3(.115, .115, .135), vec3(.022, .02, .028), smoothstep(.1, 1.1, r)) * (.75 + .5 * fbm(p * 9.));
    float pulse = .6 + .4 * sin(t * 3.3 - r * 7.);
    float ring = smoothstep(.006, .0, abs(fract(r * 3.1) - .5) / 3.1 - .001);
    float spoke = smoothstep(.0035, .0, abs(sin(atan(p.y, p.x) * 8.)) * r / 8.) * step(.17, r);
    c += vec3(1., .13, .06) * (ring * .75 * pulse + spoke * .22) * smoothstep(1.3, .25, r);
    float crack = abs(fbm(q * 3.2 + 5.) - .47);
    c += vec3(1., .2, .05) * smoothstep(.012, .0, crack) * smoothstep(-.05, -.4, q.y) * (.6 + .4 * sin(t * 2.3 + q.x * 8.));
    return c + vec3(.9, .12, .05) * exp(-(q.y + .55) * 7.) * .3;
  }
  return stage(q, t);
}

// above 0: the new world has arrived here. Each art takes the screen in its own way.
float arrive(int m, vec2 q, vec2 f, float k, float a) {
  vec2 n = vec2(q.x / a, q.y);
  float r = length(q - f);
  if (k <= 0.) return -1.;
  if (k >= 1.) return 1.;
  if (m == 1) { // thrown paint
    float id, v = splat(q + 3., 3.4, 5., id);
    return max(k * (a + 1.3) - r - fbm(q * 4.) * .8, v + (k * 2.6 - r * 1.25 - id * .55) * .5 - .5);
  }
  if (m == 2) { // sheets landing one by one
    vec2 g = vec2(q.x, q.y) * 7., c = floor(g), d = abs(fract(g) - .5);
    float w = k * 2.1 - length((c + .5) / 7. - f) / (a * .75) * .95 - hash(c) * .35;
    return clamp(w * 1.4, 0., .53) - max(d.x, d.y) - .001;
  }
  if (m == 3) return k * k * (a * 1.3) - abs(q.x - f.x) - .001; // doors opening on a catwalk
  if (m == 4) return k * 1.3 - .65 - q.y * .8 - .1 * step(.5, fract(n.x * 4.)) * (1. - k); // the reel pulls it up
  if (m == 5) return k * .62 - abs(n.x) + .025 * sin(q.y * 9. + k * 7.) * (1. - k); // curtains
  if (m == 6) { // keys pressed left to right
    float c = floor((n.x + .5) * 14.);
    float w = clamp(k * 2.1 - c / 14. * .9 - .12 * mod(c, 2.), 0., 1.);
    return w * w * (3. - 2. * w) * 1.02 - (.5 - q.y) - .001;
  }
  if (m == 7) { // a twirl
    float g = atan(q.y - f.y, q.x - f.x) / (2. * PI) + .5;
    return k * 1.75 - fract(g + r * .9 - k * .6) * .72 - r * .42 - .04;
  }
  if (m == 8) { // the ground breaks
    vec2 g = q * 6., c = floor(g); float b = 9.; vec2 who = c;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 h = c + vec2(x, y); float d = length(g - h - hash2(h));
      if (d < b) { b = d; who = h; }
    }
    return k * (a + .9) - length((who + .5) / 6. - f) - hash(who) * .45;
  }
  return k * (a + .35) - r;
}

void main() {
  float a = uRes.x / uRes.y;
  vec2 q = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  float d = arrive(uTo, q, uFocusB, uWipe, a);
  float px = 1.5 / uRes.y;
  float k = smoothstep(-px, px, d);
  vec3 c = vec3(0.);
  if (k < 1.) c = world(uFrom, q, uFocusA, uTa, a);
  if (k > 0.) c = mix(c, world(uTo, q, uFocusB, uTb, a), k);
  if (uWipe > 0. && uWipe < 1.) { // a lit edge where the two meet
    vec3 e = uTo == 8 ? vec3(1., .25, .06) : uTo == 6 ? vec3(.05, .2, .32) : uTo == 7 ? vec3(.86, .3, .55) : vec3(1., .86, .55);
    float w = exp(-abs(d) * (uTo == 6 || uTo == 2 ? 160. : 55.));
    c = uTo == 6 || uTo == 7 ? mix(c, e, w * .8) : c + e * w * .7;
  }
  float v = length(vec2(q.x / a, q.y) * vec2(.95, 1.));
  if (uTo != 7) c *= 1. - .3 * smoothstep(.4, .78, v);
  c += vec3(1., .93, .74) * uFlash * exp(-length(q) * 1.7);
  c += (hash(gl_FragCoord.xy + fract(uT) * 91.) - .5) / 160.; // no banding on big screens
  o = vec4(c, 1.);
}`;

/* ---------- the cards: a face-down card (uP = 0) becomes its poster (uP = 1) ---------- */
export const CARD_VS = HEAD + `
layout(location=0) in vec2 aUv;    // on the poster, from the top left
layout(location=1) in vec2 aCell;  // the middle of the piece this corner belongs to
layout(location=2) in vec4 aRnd;   // chance values for the piece; w = 1 for Natyaka's curtain
uniform vec2 uView, uSize;
uniform vec3 uPos, uRot;
uniform int uMode;
uniform float uP, uT;
out vec2 vUv, vBack;
out vec3 vWorld;
out float vLayer, vHeat;

float ease(float x) { x = clamp(x, 0., 1.); return x * x * x * (x * (x * 6. - 15.) + 10.); }
float late(float when, float spread) { return ease(uP * (1. + spread) - when * spread); }
mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
mat3 ry(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
mat3 rz(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0, -s, c, 0, 0, 0, 1); }

void main() {
  vec3 c = vec3((aCell.x - .5) * uSize.x, (.5 - aCell.y) * uSize.y, 0.);
  vec3 p = vec3((aUv.x - .5) * uSize.x, (.5 - aUv.y) * uSize.y, 0.);
  vec3 q = p - c;
  float H = uSize.y, mid = sin(PI * clamp(uP, 0., 1.));
  vUv = aUv;
  vBack = vec2(2. * aCell.x - aUv.x, aUv.y); // a piece turned over still shows its own part of the back
  vLayer = 0.; vHeat = 0.;

  if (uMode == 1) { // painted on where it stands (see CARD_FS)
    vBack = aUv;
  } else if (uMode == 2) { // the card scatters into pages and gathers again
    float e = late(aRnd.x, .5), s = sin(PI * e);
    vec3 dir = vec3((aCell.x - .5) * 1.7 + (aRnd.y - .5) * .9, (.5 - aCell.y) * .9 + aRnd.z * .55, .25 + aRnd.y * .5);
    q = rz(s * (aRnd.z - .5) * 4.) * rx(s * (aRnd.y - .5) * 7.) * ry(PI * (1. - e) * (aRnd.z > .5 ? 1. : 3.)) * q;
    p = c + q + dir * s * H * .8;
  } else if (uMode == 3) { // a runway turn
    float e = ease(uP);
    p = ry(PI * 3. * (1. - e)) * p;
    p.z -= sin(PI * uP) * H * .55;
  } else if (uMode == 4) { // bent round a film reel while it runs
    float b = mid * 1.7 + .0001, g = (aUv.y - .5) * b;
    p = vec3(p.x, -sin(g) / b * H, (cos(g) - 1.) / b * H + mid * H * .1);
    vBack = aUv;
  } else if (uMode == 5) { // two curtains in front of the poster
    vBack = aUv;
    if (aRnd.w > .5) {
      float side = aCell.x < .5 ? -1. : 1.;
      float open = ease(uP);
      float in_ = abs(p.x) / (.5 * uSize.x); // 0 in the middle, 1 at the edge
      float rise = 1. - (1. - aUv.y) * .25 * mid;
      float x = mix(in_, 1. - (1. - in_) * .02, open * rise);
      p.x = side * x * .5 * uSize.x * (1. + .12 * open);
      p.z = 2. + (sin(in_ * PI * 9.) * .5 + .5) * H * .035 * smoothstep(0., .25, uP);
      vLayer = 1.;
    }
  } else if (uMode == 6) { // piano keys, turned one after another
    float e = late(aCell.x, 1.1), s = sin(PI * e);
    q = ry(PI * (1. - e)) * q;
    p = c + q + vec3(0., -s * H * .09, s * H * .16);
  } else if (uMode == 7) { // a twirl that runs from the feet up
    float e = late(1. - aUv.y, .85), s = sin(PI * e);
    p = ry(PI * 5. * (1. - e)) * (p * vec3(1. - .35 * s, 1., 1.));
    p.x += sin(aUv.y * 5. + uP * 9.) * s * H * .06;
  } else if (uMode == 8) { // smashed, held in the air, slammed back
    float fly = smoothstep(0., .22, uP) * (1. - pow(smoothstep(.55, 1., uP), 2.));
    fly += .12 * sin(PI * smoothstep(.1, .7, uP));
    float e = ease((uP - .1) / .85), s = sin(PI * clamp(uP, 0., 1.));
    vec3 dir = vec3((aCell - .5) * vec2(2.1, -1.8), .25 + aRnd.x * 1.1) + (aRnd.xyz - .5) * .7;
    q = rx(s * (aRnd.y - .5) * 6.) * rz(s * (aRnd.z - .5) * 3.) * ry(2. * PI * e) * q;
    vBack = aUv;
    vLayer = step(.25, e); // a full turn: edge on a quarter of the way round, the poster takes over
    p = c + q + dir * fly * H * .62;
    vHeat = fly * (.35 + aRnd.x * .65);
  } else { // at rest: face down or face up
    p = ry(PI * (1. - uP)) * p;
  }

  p = rz(uRot.z) * ry(uRot.y) * rx(uRot.x) * p + uPos;
  vWorld = p;
  float D = uView.y * 1.6, w = max(1. - p.z / D, .05);
  gl_Position = vec4(p.xy * 2. / uView, -p.z / D * .2, w);
}`;

export const CARD_FS = HEAD + `
in vec2 vUv, vBack;
in vec3 vWorld;
in float vLayer, vHeat;
uniform sampler2D uFront, uBackTex;
uniform vec2 uSize;
uniform int uMode;
uniform float uP, uT, uDim, uGlow;
out vec4 o;

float corner(vec2 uv) { // the card's rounded outline
  vec2 s = uSize, d = abs(uv - .5) * s - s * .5 + s.y * .02;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - s.y * .02;
}
void main() {
  bool face = gl_FrontFacing;
  vec2 bx = vBack;
  // sample both before any branching, so the mipmaps stay right
  vec3 front = texture(uFront, vUv).rgb, back = texture(uBackTex, bx).rgb;
  vec3 c = face ? front : back;
  vec2 shape = face ? vUv : bx;
  if (uMode == 0 && uP <= 0. && face) c = texture(uBackTex, vUv).rgb; // no peeking before its turn

  if (uMode == 8) { c = vLayer > .5 ? front : texture(uBackTex, vUv).rgb; shape = vUv; }
  if (uMode == 1 && uP < 1.) { // the poster is painted on
    c = texture(uBackTex, vUv).rgb; shape = vUv;
    vec2 g = vUv * vec2(1., 1.414);
    float k = uP * 2.3 - length(g - vec2(.5, .7)) * 1.05 - fbm(g * 4.5) * 1.05;
    for (int i = 0; i < 7; i++) {
      float s = float(i); vec2 at = vec2(hash(vec2(s, 1.)), hash(vec2(s, 2.)) * 1.414), d = g - at;
      float a = atan(d.y, d.x), start = s * .085;
      float r = .3 * smoothstep(start, start + .16, uP) * (1. + .4 * pow(abs(sin(a * 3. + s)), 5.) + .35 * noise(vec2(a * 3., s)));
      k = max(k, r - length(d));
    }
    vec3 wet = paint(fbm(g * 2.3 + 4.) * 1.7 - .35);
    c = mix(c, wet, smoothstep(0., .008, k));
    c = mix(c, front, smoothstep(.07, .078, k + (fbm(g * 9.) - .5) * .05));
  }
  if (uMode == 4 && uP < 1.) { // frames running through the gate
    shape = vUv;
    float left = pow(1. - uP, 2.4), y0 = vUv.y + left * 6.;
    float speed = 6. * 2.4 * pow(1. - uP, 1.4) * smoothstep(0., .12, uP);
    c = vec3(0.);
    for (int i = 0; i < 9; i++) {
      float y = y0 + (float(i) - 4.) * speed * .0045, id = floor(y), v = fract(y);
      vec2 z = id < .5 ? vec2(vUv.x, v) : vec2(vUv.x, v) * .42 + vec2(hash(vec2(id, 3.)), hash(vec2(id, 7.))) * .55;
      vec3 s = id > 5.5 ? textureLod(uBackTex, vec2(vUv.x, v), 0.).rgb : textureLod(uFront, z, 1.).rgb;
      c += s * smoothstep(0., .02, min(v, 1. - v) + smoothstep(.1, .0, speed));
    }
    c /= 9.;
    float run = smoothstep(.2, 2.5, speed), x = min(vUv.x, 1. - vUv.x);
    float hole = smoothstep(.032, .026, abs(x - .05)) * smoothstep(.3, .24, abs(fract(y0 * 11.) - .5));
    c = mix(c, mix(vec3(.05, .025, .03), vec3(1., .8, .5), hole), run * smoothstep(.102, .096, x));
    c *= 1. + run * .25 * (noise(vec2(uT * 30., 2.)) - .3);
  }
  if (uMode == 5 && vLayer > .5) {
    shape = vec2(.5);
    vec3 b = texture(uBackTex, bx).rgb;
    float cloth = .75 + .25 * noise(vUv * vec2(40., 9.));
    c = mix(b, vec3(.62, .04, .06) * cloth + b * vec3(.35, .12, .06), smoothstep(0., .22, uP));
    if (uP >= 1. || corner(vUv) > 0.) discard;
  } else if (uMode == 5) { c = front; shape = vUv; if (uP <= 0.) c = texture(uBackTex, vUv).rgb; }

  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  float up = abs(n.z);
  c *= mix(.42, 1., smoothstep(.1, .98, up));
  if (up < .985) c += vec3(1., .95, .82) * pow(max(0., 1. - abs(up - .8) * 5.), 3.) * .2; // light catching the card as it turns

  if (uMode == 3 && uP < 1. && uP > 0.) { // spotlights find it
    vec2 g = vUv * vec2(1., 1.414);
    float a = length(g - vec2(.5 + .4 * sin(uP * 11.), .6)), b = length(g - vec2(.5 - .4 * sin(uP * 9.), .85));
    float lit = .2 + smoothstep(.42, .3, a) + smoothstep(.42, .3, b);
    c *= mix(1., mix(lit, 1.15, smoothstep(.62, .95, uP)), smoothstep(0., .15, uP));
  }
  c = mix(c, c * vec3(1., .4, .28) + vec3(.34, .035, .0), min(vHeat, 1.));
  c += c * uGlow;

  float d = corner(shape), w = fwidth(d) + .0001;
  float alpha = 1. - smoothstep(-w, 0., d);
  if (alpha < .01) discard;
  o = vec4(c * uDim * alpha, alpha);
}`;

/* ---------- flat pictures: shadows, the rangoli rings, the emblem ---------- */
export const SPRITE_VS = HEAD + `
uniform vec2 uView;
uniform vec4 uBox;   // centre x, y, width, height
uniform vec2 uTurnZ; // rotation, depth
out vec2 vUv;
void main() {
  vUv = vec2(gl_VertexID % 2, gl_VertexID / 2);
  vec2 p = turn(uTurnZ.x) * ((vUv - .5) * vec2(1., -1.) * uBox.zw) + uBox.xy;
  float D = uView.y * 1.6;
  gl_Position = vec4(p * 2. / uView, -uTurnZ.y / D * .2, 1. - uTurnZ.y / D);
}`;
export const SPRITE_FS = HEAD + `
in vec2 vUv;
uniform sampler2D uTex;
uniform int uKind;   // 0 picture, 1 shadow, 2 glow
uniform vec4 uTint;
uniform vec4 uBox;
uniform float uBlur, uAdd;
out vec4 o;
void main() {
  if (uKind == 1) {
    vec2 s = uBox.zw, d = abs(vUv - .5) * s - s * .5 + uBlur;
    float k = 1. - clamp((length(max(d, 0.)) + min(max(d.x, d.y), 0.)) / uBlur, 0., 1.);
    o = vec4(0., 0., 0., uTint.a * k * k * (3. - 2. * k));
  } else if (uKind == 2) {
    float k = max(0., 1. - length(vUv - .5) * 2.);
    o = vec4(uTint.rgb * uTint.a * k * k, 0.);
  } else {
    vec4 t = texture(uTex, vUv);
    o = vec4(t.rgb * uTint.rgb, t.a * (1. - uAdd)) * uTint.a;
  }
}`;

/* ---------- things in the air: paint, paper, flashes, dust, notes, petals, embers, gold ---------- */
export const AIR_VS = HEAD + `
layout(location=0) in vec4 aSeed;
uniform vec2 uView, uFocus; // px from the middle, y up
uniform int uMode;
uniform float uT, uFade;
out vec2 vP;
out vec4 vTint;
flat out int vShape;
void main() {
  vec2 k = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2. - 1.;
  vP = k; vShape = 0;
  float H = uView.y, a = aSeed.x * 2. * PI, t = uT;
  vec2 p = vec2(0.), size = vec2(H * .004);
  float show = 1.;
  vec3 col = vec3(1., .87, .56);
  if (uMode == 1) { // drops thrown outwards
    float u = max(t - .45 - aSeed.w * .25, 0.);
    float v = .35 + aSeed.y * 1.1;
    p = uFocus + vec2(cos(a), sin(a)) * H * v * (1. - exp(-u * 3.)) * .75 - vec2(0., H * .32 * u * u);
    size = vec2(H * mix(.003, .017, aSeed.z * aSeed.z));
    col = paint(aSeed.w); show = step(.001, u) * step(aSeed.x, .8);
  } else if (uMode == 2) { // loose pages
    float u = fract(aSeed.w + t * (.05 + aSeed.y * .06));
    p = vec2((aSeed.x - .5) * uView.x * 1.1 + sin(t * .8 + aSeed.y * 20.) * H * .06, (u - .5) * H * 1.2);
    size = H * vec2(.015, .021) * (.6 + aSeed.z * 6.);
    size.x *= cos(t * (1. + aSeed.y * 2.) + aSeed.w * 20.);
    k = turn(sin(t + aSeed.x * 30.) * 1.2) * k;
    col = vec3(mix(.82, 1., abs(cos(t * (1. + aSeed.y * 2.) + aSeed.w * 20.)))); vShape = 1;
    show = .55 * step(aSeed.z, .11) * smoothstep(0., .1, u) * smoothstep(1., .85, u) * smoothstep(.4, 1.2, t);
  } else if (uMode == 3) { // cameras in the front rows
    float slot = t * 1.4 + aSeed.w * 7., n = floor(slot), u = fract(slot);
    p = vec2((hash(vec2(n, aSeed.x)) - .5) * uView.x, (-.5 + .22 * hash(vec2(aSeed.y, n))) * H);
    size = vec2(H * .035 * (.4 + aSeed.z)); vShape = 2; col = vec3(1., .95, .93);
    show = step(aSeed.x, .12) * exp(-u * 11.) * smoothstep(.5, 1., t);
  } else if (uMode == 4 || uMode == 5) { // dust in the projector's beam, or in the footlights
    p = vec2((aSeed.x - .5) * uView.x + sin(t * .4 + aSeed.y * 30.) * H * .05, (fract(aSeed.w + t * .025 * (1. + aSeed.z)) - .5) * H);
    size = vec2(H * mix(.0016, uMode == 4 ? .016 : .005, pow(aSeed.z, 5.)));
    col = uMode == 4 ? vec3(1., .74, .42) : vec3(1., .8, .5); vShape = 3;
    show = (.25 + .5 * abs(sin(t * (.7 + aSeed.y) + aSeed.x * 40.))) * exp(-length(p - uFocus) / H * .9);
  } else if (uMode == 6) { // notes off the strings
    float u = fract(aSeed.w + t * .16);
    p = vec2((aSeed.x - .5) * uView.x * 1.05, -.42 * H + u * H * .95) + vec2(sin(u * 9. + aSeed.y * 9.) * H * .03, 0.);
    size = vec2(H * (.012 + .014 * aSeed.z)); k = turn(sin(u * 7. + aSeed.x * 9.) * .3) * k; vShape = 4;
    col = aSeed.y < .5 ? vec3(.05, .2, .32) : aSeed.y < .75 ? vec3(.13, .55, .5) : vec3(.86, .4, .1);
    show = step(aSeed.z, .16) * smoothstep(0., .12, u) * smoothstep(1., .7, u) * smoothstep(.5, 1.1, t);
  } else if (uMode == 7) { // petals caught in the twirl
    float g = a + t * (1.5 + aSeed.y) * (1. + 1.8 * exp(-max(t - .4, 0.) * 1.6)), r = H * (.34 + .55 * aSeed.z) * smoothstep(.2, 1.4, t);
    p = uFocus + vec2(cos(g) * r, sin(g) * r * .5 + (aSeed.w - .5) * H * .5);
    size = H * vec2(.011, .0055) * (.6 + aSeed.w); k = turn(g * 2. + aSeed.y * 6.) * k; vShape = 5;
    col = aSeed.y < .35 ? vec3(.95, .5, .1) : aSeed.y < .7 ? vec3(.5, .2, .75) : vec3(.87, .24, .52);
    show = step(aSeed.x, .6) * .9;
  } else if (uMode == 8) { // embers
    float u = fract(aSeed.w + t * (.14 + aSeed.y * .2));
    p = vec2((aSeed.x - .5) * uView.x + sin(u * 8. + aSeed.y * 20.) * H * .04, (-.55 + u * 1.1) * H);
    size = vec2(H * mix(.0014, .0055, aSeed.z * aSeed.z)); vShape = 3; col = vec3(1., mix(.18, .5, aSeed.y), .08);
    show = (1. - u) * 1.3;
  } else { // gold, thrown when the emblem closes, then falling
    float u = max(t, 0.), v = .3 + aSeed.y * .95;
    p = vec2(cos(a), sin(a)) * H * v * (1. - exp(-u * 2.6)) * vec2(1.5, .95) - vec2(sin(u * 1.4 + aSeed.z * 9.) * H * .02, H * .035 * u * (1. + aSeed.w) * min(u, 1.5)) + uFocus;
    float spin = u * (2. + aSeed.z * 5.) + aSeed.x * 9.;
    size = H * vec2(.0052 * abs(cos(spin)) + .0008, .0032) * (.6 + aSeed.z); k = turn(spin * .7) * k; vShape = 1;
    col = mix(vec3(.75, .52, .2), vec3(1., .93, .72), abs(cos(spin)));
    show = step(.0001, t) * smoothstep(7., 3., u + aSeed.w * 2.);
  }
  vTint = vec4(col, show * uFade);
  gl_Position = vTint.a < .004 ? vec4(2., 2., 2., 1.) : vec4((p + k * size) * 2. / uView, 0., 1.);
}`;
export const AIR_FS = HEAD + `
in vec2 vP;
in vec4 vTint;
flat in int vShape;
out vec4 o;
void main() {
  float r = length(vP), k = smoothstep(1., .8, r), add = 0.;
  if (vShape == 1) k = 1.;
  if (vShape == 2) { k = exp(-r * 7.) * 1.3 + smoothstep(.05, .0, abs(vP.x)) * exp(-abs(vP.y) * 3.5) + smoothstep(.05, .0, abs(vP.y)) * exp(-abs(vP.x) * 3.5); k *= smoothstep(1., .7, r); add = 1.; }
  if (vShape == 3) { k = pow(max(0., 1. - r), 1.6); add = 1.; }
  if (vShape == 4) {
    vec2 h = turn(.4) * (vP - vec2(-.3, -.62));
    k = smoothstep(1., .85, length(h / vec2(.36, .26)));
    k = max(k, step(abs(vP.x - .0), .06) * step(-.6, vP.y) * step(vP.y, .85));
    k = max(k, smoothstep(.12, .09, abs(vP.y - .85 + vP.x * .75)) * step(-.05, vP.x) * step(vP.x, .5));
  }
  if (vShape == 5) k = smoothstep(1., .85, r + .35 * abs(vP.y) * (1. + vP.x));
  float a = vTint.a * min(k, 1.);
  o = vec4(vTint.rgb * a, a * (1. - add));
}`;
