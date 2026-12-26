/* Where the cards are, for any screen. Positions are card centres in CSS pixels from the top left, and
   both the canvas and the page use them, so the finished posters line up exactly with the real links. */
export const RATIO = 1.414; // the posters' height for a width of 1
const DEG = Math.PI / 180;

export function layout(w, h) {
  const upright = w < h;

  // the deck: a fan of eight under the title (two rows of four on upright screens)
  const deckW = upright ? Math.min(w * 0.205, (h * 0.19) / RATIO) : Math.min(w * 0.104, (h * 0.35) / RATIO);
  const deck = (i) => {
    const cardH = deckW * RATIO;
    if (upright) {
      const row = Math.floor(i / 4);
      const gap = deckW * 0.11;
      return { x: w / 2 + ((i % 4) - 1.5) * (deckW + gap), y: h - 26 - cardH * 1.5 - gap + row * (cardH + gap), h: cardH, rz: 0 };
    }
    const u = (i - 3.5) / 3.5;
    return { x: w / 2 + (i - 3.5) * deckW * 1.09, y: h * 0.745 + u * u * cardH * 0.1, h: cardH, rz: u * 4 * DEG };
  };

  // during the show the deck waits in a small row along the bottom
  const miniH = upright ? Math.min(h * 0.075, w * 0.13) : h * 0.105;
  const mini = (i) => ({ x: w / 2 + (i - 3.5) * (miniH / RATIO) * 1.24, y: h - miniH / 2 - (upright ? 22 : h * 0.03), h: miniH, rz: 0 });

  // the poster on show swaps sides each time, with the words on the other side
  const heroH = upright ? Math.min(h * 0.52, w * 0.78 * RATIO) : Math.min(h * 0.76, w * 0.4 * RATIO);
  const heroW = heroH / RATIO;
  const heroY = upright ? h * 0.045 + heroH / 2 : h * 0.435;
  const hero = (i) => ({ x: upright ? w / 2 : i % 2 ? w * 0.06 + heroW / 2 : w * 0.94 - heroW / 2, y: heroY, h: heroH, rz: 0 });
  const words = (i) => {
    if (upright) return { left: w * 0.06, width: w * 0.88, y: (heroY + heroH / 2 + h - miniH - 22) / 2 };
    const width = w * 0.94 - heroW - w * 0.055 - w * 0.06;
    return { left: i % 2 ? w * 0.06 + heroW + w * 0.055 : w * 0.06, width, y: heroY };
  };

  return { w, h, upright, deck, mini, hero, words };
}
