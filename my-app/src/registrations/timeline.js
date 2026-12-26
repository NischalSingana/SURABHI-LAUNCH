/* The show, in seconds from the click. Picture, words and sound all read this. */
export const BEAT = 0.475;
export const STEP = BEAT * 8; // one competition: two bars
export const FIRST = BEAT * 4; // the deck gathers, then the first card goes up
export const TL = {
  // within one competition
  lift: 0.62, //       the card is up
  wipe: [0.16, 1.05], // the background changes
  turn: [0.4, BEAT * 3], // the card becomes the poster, landing on the third beat
  words: 0.82,
  wordsOut: 3.3,
  back: [3.36, 4.0], // the poster goes back to the deck, as the next card rises
};
export const FINALE = FIRST + STEP * 8; // the posters circle the emblem
export const HIT = FINALE + BEAT * 8; //   the emblem closes: registrations are open
export const END = HIT + 1.5;

export const startOf = (i) => FIRST + i * STEP;
/** Which competition is on at time t: 0 to 7, or -1 before and after. */
export const actAt = (t) => (t < FIRST || t >= FINALE ? -1 : Math.min(7, Math.floor((t - FIRST) / STEP)));

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const span = (t, [a, b]) => clamp((t - a) / (b - a));
export const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const easeOut = (k) => 1 - Math.pow(1 - k, 3);
export const easeBack = (k) => 1 + 2.5 * Math.pow(k - 1, 3) + 1.5 * Math.pow(k - 1, 2);
