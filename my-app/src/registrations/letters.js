/* How each competition's name comes in. k runs from 0 (not here yet) to 1 (in place) for every letter. */
import { easeBack, easeOut } from './timeline';

const chance = (i, n) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1 - 0.5;

export const LETTERS = [
  (k, i) => `translateY(${(1 - easeOut(k)) * -0.5}em) rotate(${(1 - k) * chance(i, 1) * 90}deg) scale(${easeBack(k)})`, // thrown like paint
  (k) => `translateY(${(1 - easeOut(k)) * 0.35}em) rotateX(${(1 - easeOut(k)) * -95}deg)`, // a page turning up
  (k) => `translateX(${(1 - easeOut(k)) * 1.6}em) skewX(${(1 - easeOut(k)) * -18}deg)`, // walks on
  (k) => `translateY(${(1 - easeBack(k)) * -1.1}em)`, // drops into the frame
  (k) => `scaleX(${easeOut(k)})`, // drawn open
  (k, i) => `translateY(${(1 - easeBack(k)) * (i % 2 ? -0.7 : 0.7)}em)`, // keys
  (k) => `rotateY(${(1 - easeOut(k)) * 270}deg)`, // a spin
  (k, i) => { // flies together and slams
    const away = 1 - k * k * k;
    return `translate(${chance(i, 2) * away * 3}em, ${chance(i, 3) * away * 3}em) rotate(${chance(i, 4) * away * 160}deg) scale(${1 + away * 0.9})`;
  },
];
