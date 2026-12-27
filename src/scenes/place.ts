// Where the wide picture stands on the laptop (docs/FEATURE-ROUND-3B.md § 15). It always covers the
// window. A window wider than the drawing cuts it off above or below, and this says how much where:
// his feet stand just above the cards, and his head never goes behind the menu.

/** The drawing, and in it the line his feet stand on and the top of the tallest head. Every wide picture shares both. */
export const DRAWN = { w: 1440, h: 900, feet: 528, head: 126 };
/** The menu's lower edge, with a little air under it. */
export const MENU = 106;

export interface Place {
  /** How far below "on the window's lower edge" the picture sits, in px. */
  down: number;
  /** How much bigger it gets, from its lower edge up. */
  lift: number;
}

/** `cards`: how much room the cards take from the lower edge up; 0 on a page with its one card at the side, and where it is only a blurred colour. */
export function placeOf(cards: number, w: number, h: number): Place {
  const s = Math.max(w / DRAWN.w, h / DRAWN.h);
  const over = DRAWN.h * s - h;
  // With the card at the side there is only floor under him: the whole top of the drawing may show.
  if (!cards) return { down: Math.round(over), lift: 1 };
  const forHead = MENU - (DRAWN.head * s - over);
  const forFeet = h - cards - (DRAWN.feet * s - over);
  const down = Math.min(over, Math.max(0, forHead, forFeet));
  if (down > 0) return { down: Math.round(down), lift: 1 };
  const feet = cards / ((DRAWN.h - DRAWN.feet) * s);
  const head = (h - MENU) / ((DRAWN.h - DRAWN.head) * s);
  return { down: 0, lift: Math.min(1.14, Math.max(1, Math.min(feet, head))) };
}
