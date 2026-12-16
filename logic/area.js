// Areas around tokens (Dec 9, Jake): "is this ally within 10 ft?" on 5 ft squares, and how long an aura's ally bonus lasts.
// Pure: positions come in already measured (squares between token centres, token sizes in squares).

// Edge to edge: two 1-square tokens side by side are 5 ft apart, one square between them is 10 ft.
// dist: squares between the two centres (Owlbear's grid distance); a / b: each token's size in squares.
export const ftApart = (dist, a = 1, b = 1, ftPerSq = 5) => Math.max(0, (Number(dist) || 0) - (Math.max(1, a) - 1) / 2 - (Math.max(1, b) - 1) / 2) * ftPerSq;
export const withinFt = (dist, ft, a = 1, b = 1, ftPerSq = 5) => ftApart(dist, a, b, ftPerSq) <= ft + 0.01;

// Bullet Stop: allies get +2 "until your next turn". at: { sid, r } (the fight and round it was used in).
// st: the initiative state (open, sid, round); cur: whose turn it is now; owner: the Subject Zero.
export function untilNextTurn(at, st, cur, owner, same = (x, y) => String(x || "").trim().toLowerCase() === String(y || "").trim().toLowerCase()) {
  if (!at || !st?.open) return !at?.sid; // used out of combat: on until the GM ends it; a fight that ended: off
  if (at.sid && st.sid !== at.sid) return false; // a different fight
  const r = Number(st.round) || 1, r0 = Number(at.r) || 1;
  if (r > r0 + 1) return false;
  if (r > r0 && same(cur, owner)) return false; // their next turn has come round
  return true;
}
// Dec 15 (Jake): Bullet Stop's ring stays up until it's gone (the combat ends or the Subject Zero switches it off), and
// allies inside it get +2 Armor Bonus the whole time, from the moment it goes up. Off only if it's left over from
// another fight. (Replaces "until your next turn" for allies.)
export function bulletStopAllyOn(at, st) {
  if (at?.sid && st?.open && st.sid !== at.sid) return false;
  return true;
}
