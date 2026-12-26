import { MODULES, MODULE } from './string.js';
// Every tracker gets the measured voltage and current once per control step and returns the next voltage reference.
const VMIN = 25, VMAX = 390, clamp = (v) => Math.min(VMAX, Math.max(VMIN, v)), START = 0.8 * MODULES * MODULE.voc;

function climber(step = 2.5) { // perturb and observe
  let lastP = 0, dir = -1;
  return { reset(p) { lastP = p; }, next(v, ref, p) { if (p < lastP) dir = -dir; lastP = p; return clamp(ref + dir * step); } };
}
export function perturb() { const c = climber(); let ref = START; return { name: 'Perturb and observe', next: (v, i) => (ref = c.next(v, ref, v * i)) }; }

// Tests a falling list of voltages, takes the best, then climbs. A lasting power change starts a new search.
// stop: end the search once no lower voltage can win, because the current can never exceed the full-sun value.
// patient: wait longer before the next search each time a search returns to the same region.
function searcher(list, name, { stop, patient, first = 50, longest = 800 }) {
  const c = climber(), top = MODULE.isc * 1.02;
  let queue, best, ref, skip, searching, count = 0, base = 0, hold = first, from = START;
  const begin = () => { searching = true; queue = [...list]; best = { p: -1 }; ref = queue.shift(); skip = 1; return ref; };
  begin();
  return { name, get searching() { return searching; }, next(v, i) {
    const p = v * i;
    if (searching) {
      if (skip-- > 0) return ref; // let the filter settle for one step
      if (p > best.p) best = { p, v: ref };
      if (queue.length && !(stop && queue[0] * top < best.p)) { ref = queue.shift(); skip = 1; return ref; }
      searching = false; count = 0; c.reset(0);
      if (patient) hold = Math.abs(best.v - from) < 25 ? Math.min(longest, hold * 2) : first;
      return (ref = best.v);
    }
    count++;
    if (count === 15) base = p;
    if (count > 15) {
      base += (p - base) * 0.02;
      if ((Math.abs(p - base) > 0.06 * base + 5 && count > hold) || count > 1500) { from = ref; return begin(); }
    }
    return (ref = c.next(v, ref, p));
  } };
}
const range = (a, b, n) => Array.from({ length: n }, (_, k) => a + ((b - a) * k) / (n - 1));
export const sweep = () => searcher(range(VMAX, 30, 60), 'Full sweep', {});
// With k modules carrying the current, a peak lies near k times the module peak voltage. One test per k is enough.
export const candidates = () => searcher(range(MODULES, 1, MODULES).map((k) => clamp(k * 0.835 * MODULE.voc - (MODULES - k) * MODULE.bypass)), 'Candidate search', { stop: true, patient: true });
export const TRACKERS = { perturb, candidates, sweep };
