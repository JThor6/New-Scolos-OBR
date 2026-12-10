// The upper-right spot (Jake, Dec 10 2026): REFERENCE / Roll History, the Party pop-out and the initiative list all
// open in the same corner, stacked. Whatever is on top sets the height and everything underneath takes the same
// height, so nothing peeks out below it (a short Roll History over a long Party pop-out looked broken).
// panes: { name: { open, at, want, w } }  at = when it was opened (the newest open one is on top), want = the height
// it would pick for itself, w = the width it opened at. Returns { name: { h, w } } for every open pane (w only when
// known), or {} when no open pane has a height yet. Width too: the Analog Dice Uplink is wider (380) than the rest
// (340), so under a narrower pane it would show a strip down the side.
export function spotPlan(panes) {
  const open = Object.entries(panes || {}).filter(([, p]) => p && p.open).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  // the one on top may not have measured itself yet (just opened): go by the next one down until it has
  const top = open.find(([, p]) => p.want > 0);
  if (!top) return {};
  const h = Math.round(top[1].want), w = open[0][1].w > 0 ? Math.round(open[0][1].w) : 0, out = {};
  for (const [k, p] of open) out[k] = w ? { h, w } : p.w > 0 ? { h, w: Math.round(p.w) } : { h };
  return out;
}
// The pane on top right now (the newest open one), or ""
export function spotTop(panes) {
  const open = Object.entries(panes || {}).filter(([, p]) => p && p.open).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  return open.length ? open[0][0] : "";
}
