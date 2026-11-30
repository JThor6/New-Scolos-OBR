// Sheet changes made while a save is still on its way (Manage Character taps): kept here, merged (newest value wins),
// and sent as one save when the current one finishes. Pure.
export function cellQueue() {
  let q = null;
  return { add(cells) { q = { ...(q || {}), ...cells }; }, take() { const t = q; q = null; return t; }, clear() { q = null; } };
}
