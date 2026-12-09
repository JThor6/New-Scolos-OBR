// Doing one thing to many characters (the GM's Stasis Chamber: move / delete several at once). Pure.
// items: [{ id }]; fn(item) -> { ok, error }; at most `max` at a time; one failing never stops the rest.
// step(item, "busy" | "ok" | "bad", error) as each one moves along. -> { ok: [items], bad: [{ item, error }] }
export async function bulkRun(items, fn, { max = 2, step = () => {} } = {}) {
  const line = [...new Map((items || []).map(x => [x.id, x])).values()], out = { ok: [], bad: [] };
  const worker = async () => { for (let it; (it = line.shift());) {
    step(it, "busy"); let r; try { r = await fn(it); } catch (e) { r = { ok: false, error: e?.message || String(e) }; }
    if (r?.ok) { out.ok.push(it); step(it, "ok"); } else { const error = r?.error || "unknown error"; out.bad.push({ item: it, error }); step(it, "bad", error); } } };
  await Promise.all(Array.from({ length: max }, worker));
  return out;
}
// The bridge sometimes does the job but answers too late: anything no longer on the fresh list really did go.
export function bulkSettle(res, freshList) {
  if (!Array.isArray(freshList)) return res;
  const here = new Set(freshList.map(x => x.id)), late = res.bad.filter(b => !here.has(b.item.id));
  return { ok: [...res.ok, ...late.map(b => b.item)], bad: res.bad.filter(b => here.has(b.item.id)) };
}
// Tap twice, but never a fast double-click: the second tap counts between 0.6 and 5 seconds after the first.
export const slowTwice = (armedAt, now) => !!armedAt && now - armedAt >= 600 && now - armedAt <= 5000;
