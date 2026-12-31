// The shared effects list (Combat Options and spells that last): when an effect is still on, and what it does to a roll.
// Pure: fxPlan changes the roll object it's given and returns the list changes for the page to write to the room.
import { INIT, sameName, turnNames, initEntries, memOf } from "../shared.js";
import { W_MEL } from "./combat.js";

// Has their next turn come since the effect started? By place in the order, not "is it their turn right now": that let an effect come back
// once the turn moved on (Dec 31). Someone no longer in the order: a full round. null = can't tell (whoever was up then or now is gone).
function turnCame(e, md, st) {
  const L = initEntries(md), c0 = L.findIndex(x => x.id === e.c0), cur = L.findIndex(x => x.id === st.cur); if (c0 < 0 || cur < 0) return null;
  const by = L.findIndex(x => sameName(x.name, e.by) || memOf(x).some(n => sameName(n, e.by))), i = by < 0 ? c0 : by, now = st.round || 1;
  const r = e.end === "rounds" ? e.r0 + e.n : i > c0 ? e.r0 : e.r0 + 1;
  return now > r || (now === r && cur >= i);
}
export function fxAlive(e, md, now = Date.now()) {
  if (!e || now - (e.ts || 0) > 8 * 3600e3) return false;
  const st = md?.[INIT];
  if (e.sid) {
    if (!st?.open || st.sid !== e.sid) return false;
    if (e.end === "turn" || e.end === "rounds") { const came = turnCame(e, md, st); if (came !== null) return !came; }
    const cur = turnNames(md).cur, moved = (st.round || 1) !== e.r0 || st.cur !== e.c0;
    if (e.end === "turn" && moved && cur && sameName(cur, e.by)) return false;
    if (e.end === "rounds" && (st.round || 1) - e.r0 >= e.n && cur && sameName(cur, e.by)) return false;
  }
  return true;
}
export const fxMine = (e, who) => (e.to || []).some(t => sameName(t, who));

// Bonuses from the list, added to a roll r as it's made.
// ctx: { me: my character's name (rolls from the sheet), whoName: a monster's name (GM rolls), wait: the attack
// waiting for defense or null, tails: () => true/false coin flip }.
// Returns actions: { a: "use", id, who } (that one's use of a "once" effect is spent), { a: "end", id },
// { a: "copies", id, left } (Mirror Images lost a copy).
export function fxPlan(list, r, ctx) {
  const acts = [];
  if (!list.length) return acts;
  // Jake, Dec 1: bonuses and penalties from effects cap at +2 / -2 in total (the game's hard ceiling and floor)
  let sum = 0;
  // free: a daily power's bonus (Weak Spot), outside the Combat Option ceiling, so it adds to Mark Enemy (+3 in all)
  const add = (v0, t, free) => { const v = free ? v0 : Math.max(-2, Math.min(2, sum + v0)) - sum; if (!v) return; if (!free) sum += v;
    r.mod += v; r.total += v; r.label = `${r.label} · ${t} ${v > 0 ? "+" : ""}${v}`.slice(0, 80); };
  let armSum = 0, armBase = null;
  const armBy = (v, o) => { if (armBase === null) armBase = r.ab; armSum = Math.max(-2, armSum + v); r.ab = Math.max(0, armBase + armSum);
    // say it on the roll (Dec 1: "it did nothing" — the armor dropped, but the breakdown never said why)
    r.label = `${r.label} · ${o} ${armBase > 0 ? `armor ${armSum}` : "(no armor to lose)"}`.slice(0, 90); };
  // Jake, Nov 26: the same option never adds up (two Encourages on Raxx = +1, not +2)
  const seen = new Set(), once = (e) => { const k = e.o + "|" + (e.on || e.vs || e.arm || e.dmg); if (seen.has(k)) return false; seen.add(k); return true; };
  // out of a fight, a bonus that would last "until your next turn" is used up by its first roll (Jake, Nov 26);
  // "once" spells (Numb, Heat Shimmer) are gone after one use
  const used = (e, who) => { if (!e.once && (e.sid || e.end !== "turn")) return; acts.push({ a: "use", id: e.id, who }); };
  const defense = /^adroitness/i.test(r.label) && !/initiative/i.test(r.label);
  if (!ctx.whoName) { const me2 = ctx.me; if (!me2) return acts;
    for (const e of list) {
      if (e.on === "adroit" && fxMine(e, me2) && defense && once(e)) { add(e.v, e.o); used(e, me2); }
      if (e.on === "all" && fxMine(e, me2) && once(e)) { add(e.v, e.o); used(e, me2); }
      if (e.vs && r.atk && !r.fl && (r.tg || []).some(n => fxMine(e, n)) && once(e)) { add(e.v, e.lb || "Marked", e.pw); if (!e.sid) acts.push({ a: "end", id: e.id }); }
      // spells (Nov 26): armor, damage, Sneak, and Stone Skin / Deflect stopping a hit
      if (e.on === "armor" && fxMine(e, me2) && r.ab != null && once(e)) r.ab += e.v;
      if (e.on === "dmg" && fxMine(e, me2) && r.atk && r.db != null && once(e)) { r.db += e.v; r.label = `${r.label} · ${e.o} +${e.v} damage`.slice(0, 80); }
      if (e.on === "sneak" && fxMine(e, me2) && /^sneak/i.test(r.label) && once(e)) add(e.v, e.o);
      if (e.nohit && fxMine(e, me2) && defense && once(e)) { const w = ctx.wait;
        if (w && (!e.ranged || !W_MEL.test(w.l || "")) && (w.at ?? 0) >= r.total) { r.blk = e.o; r.label = `${r.label} · ${e.o}: no damage!`.slice(0, 80); used(e, me2); } }
      // Optical Illusion Double: defending while an attack waits flips the coin by itself; tails = the attack hits the double
      if (e.coin && sameName(e.by, me2) && defense && ctx.wait && once(e)) {
        const tails = !!ctx.tails();
        if (tails) r.dbl = e.uses ? 2 : 1; /* 2: a Mirror Images copy */ r.label = `${r.label} · ${e.uses ? "Copy" : "Double"}: ${tails ? "tails, it hits the " + (e.uses ? "copy!" : "double!") : "heads, the real one"}`.slice(0, 80);
        if (tails && e.uses) acts.push({ a: "copies", id: e.id, left: e.uses - 1 }); }
    }
  } else {
    const whoName = ctx.whoName;
    for (const e of list) {
      if (!fxMine(e, whoName)) continue;
      if (r.atk && e.on === "atk" && once(e)) { add(e.v, e.o); used(e, whoName); }
      if (e.on === "all" && once(e)) add(e.v, e.o); // Drain / Weaken spells on a monster
      if (r.atk && e.dmg && r.db != null && once(e)) { r.db += e.dmg; r.label = `${r.label} · ${e.o} ${e.dmg} damage`.slice(0, 80); acts.push({ a: "end", id: e.id }); }
      if (e.arm && r.ab != null && once(e)) armBy(e.arm, e.o); // Destroy Armor / Break Armor: counts when this monster defends (-2 at most)
      if (e.on === "adroit" && defense && once(e)) { add(e.v, e.o); used(e, whoName); } // Heat Shimmer on a monster (#38)
      // Stone Skin / Deflect on a monster (Nov 29 #38): its defense against a hit that would land: no damage
      if (e.nohit && defense && once(e)) { const w = ctx.wait;
        if (w && (!e.ranged || !W_MEL.test(w.l || "")) && (w.at ?? 0) >= r.total) { r.blk = e.o; r.label = `${r.label} · ${e.o}: no damage!`.slice(0, 80); used(e, whoName); } }
    }
  }
  return acts;
}
// One action applied to the list (the page writes the result back to the room)
export function fxAct(l, act) {
  if (act.a === "end") return l.filter(a => a.id !== act.id);
  if (act.a === "use") { const e = l.find(a => a.id === act.id); if (!e) return l;
    const left = (e.to || []).filter(t => !sameName(t, act.who));
    return left.length ? l.map(a => a.id === act.id ? { ...a, to: left } : a) : l.filter(a => a.id !== act.id); }
  if (act.a === "copies") { const left = act.left;
    return left > 0 ? l.map(a => a.id === act.id ? { ...a, uses: left, x: `${left} cop${left === 1 ? "y" : "ies"} left: each attack has a 1 in 2 chance of popping one` } : a) : l.filter(a => a.id !== act.id); }
  return l;
}

// Destroy Armor (Jake, Dec 1): on one opponent, and a second use on the same opponent (by anyone) stacks to -2, no further.
// list: the effects list; e: the new effect; max: how many uses stack. Returns the new list.
export function fxStack(list, e, max = 2) {
  const key = (a) => String(a.o || "").toLowerCase() + "|" + (a.to || []).map(t => String(t).toLowerCase().trim()).sort().join("|");
  const old = (list || []).find(a => key(a) === key(e));
  if (!old) return [...(list || []), e];
  const arm = Math.max(-max, (old.arm || 0) + (e.arm || 0));
  return list.map(a => a === old ? { ...old, arm, x: `Armor Bonus ${arm} for the rest of the combat (counted in Success Delta)`, ts: e.ts || old.ts } : a);
}
// Someone broke free of a hold (Void Grasp, Ice Prison...): take just them off it; nobody left means the effect is gone
export function holdFree(list, id, who) {
  return (list || []).map(e => e.id === id ? { ...e, to: (e.to || []).filter(n => !sameName(n, who)) } : e)
    .filter(e => e.id !== id || e.to.length);
}
// An instant-save spell (Flare, Stun Touch, Dream Gas): who resisted comes off; who failed stays, marked failed
export function saveDone(list, id, who, made) {
  return (list || []).map(e => { if (e.id !== id || !e.save) return e;
    const pend = (e.save.pend || []).filter(n => !sameName(n, who)), failed = (e.save.failed || []).filter(n => !sameName(n, who));
    if (!made) failed.push(who);
    return { ...e, to: made ? (e.to || []).filter(n => !sameName(n, who)) : e.to, save: { ...e.save, pend, failed } }; })
    .filter(e => e.id !== id || (e.to || []).length);
}
// The turn moved from prev to cur: which failed saves wear off ("start": cur's turn starts; "after": prev's turn ended)
export function saveTurnClears(list, prev, cur) {
  const out = [];
  for (const e of list || []) { if (!e.save) continue;
    for (const n of e.save.failed || []) {
      if ((e.save.ends === "start" && cur && sameName(n, cur)) || (e.save.ends === "after" && prev && sameName(n, prev) && !sameName(n, cur))) out.push({ id: e.id, who: n }); } }
  return out;
}
