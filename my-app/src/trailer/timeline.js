/* The countdown, in seconds from the shared start. Picture (scene.js) and sound (sound.js) both read this. */
export const COUNT = 10;
export const TL = {
  spark: 0.1, // one light comes on in the middle of the crowd
  wave: 0.3, //  ...and the rest of the crowd lights up outwards from it
  lift: 1.0, //  the lights take off
  first: 2.4, // "10" is formed: ten seconds to go
  morph: 0.42, // how long one number takes to turn into the next
};
TL.zero = TL.first + COUNT; // the burst
TL.sink = TL.zero - 0.62; //   everything starts falling into one point
export const END = TL.zero + 1.2; // the screen is black from here on

/** The number on screen at time t: 10 to 1, or null before and after. */
export const numberAt = (t) => (t < TL.first || t >= TL.zero ? null : COUNT - Math.floor(t - TL.first));
