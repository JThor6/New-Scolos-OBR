// WHERE THINGS SIT AT THE BOTTOM OF THE MAP (Jan 1 2027). The roll cards, the Success Delta card and END TURN share the strip beside the panel.
// END TURN was centered on the whole screen, and cards open after it, so the roll you just made landed on top of the button. Pure.
// left: where the free map starts (the open panel's width + 40, or 0)
export const CARD = { w: 210, h: 106, gap: 6, per: 4, sd: 280, foot: 80 }, TURN = { w: 260, h: 64 };
// The roll cards' row: room is always kept on its left for the Success Delta card, unless the screen is too small for it (then it's the compact one at the right edge)
export function rowLayout(vw, left) {
  const { w, gap, per: max, sd } = CARD, keep = vw - left - 16 >= sd + 10 ? sd + gap + 8 : 0, lo = left + keep, space = vw - lo - 20;
  const per = Math.max(1, Math.min(max, Math.floor((space + gap) / (w + gap)))), rowW = per * w + (per - 1) * gap;
  return { per, x0: Math.max(lo, lo + (vw - lo - rowW) / 2), lo, rowW };
}
// END TURN: on the strip itself, in the middle of the roll cards' stretch, clear of the Success Delta card. While it's up the roll cards stack above it
// (cardBottom), however many rows there are. { x: its center, y: its bottom edge, w }
export function turnSpot(vw, vh, left) { const r = rowLayout(vw, left), w = Math.min(TURN.w, vw - r.lo - 12), x = Math.min(Math.max(r.x0 + r.rowW / 2, r.lo + w / 2), vw - w / 2 - 6); return { x: Math.round(x), y: Math.round(vh - CARD.foot), w: Math.round(w) }; }
export const cardBottom = (vh, row, turnUp) => vh - CARD.foot - (turnUp ? TURN.h + 10 : 0) - row * (CARD.h + CARD.gap);
