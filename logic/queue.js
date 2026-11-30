// Sheet changes made while a save is still on its way (Manage Character taps): kept here, merged (newest value wins),
// and sent as one save when the current one finishes. Pure.
export function cellQueue() {
  let q = null;
  return { add(cells) { q = { ...(q || {}), ...cells }; }, take() { const t = q; q = null; return t; }, clear() { q = null; } };
}
// A call that might never answer: fail after ms instead of waiting forever (the Sheet Bridge can hang).
export function withTimeout(p, ms, what = "It") {
  let t; const stop = new Promise((_, no) => { t = setTimeout(() => no(new Error(`${what} didn't answer in ${Math.round(ms / 1000)} s`)), ms); });
  return Promise.race([p, stop]).finally(() => clearTimeout(t));
}
// At most `max` calls out at once; the rest wait in line. Saves (urgent) go to the front of the line, so a tap never
// waits behind a pile of background sheet reads. run(fn, urgent) -> fn's promise.
export function limiter(max = 3) {
  let out = 0; const line = [];
  const next = () => { while (out < max && line.length) { const { fn, ok, no } = line.shift(); out++;
    Promise.resolve().then(fn).then(ok, no).finally(() => { out--; next(); }); } };
  return { run(fn, urgent = false) { return new Promise((ok, no) => { (urgent ? line.unshift.bind(line) : line.push.bind(line))({ fn, ok, no }); next(); }); },
    get busy() { return out; }, get waiting() { return line.length; } };
}
