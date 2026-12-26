import { curve, MODULES } from './string.js';
import { BUS, L, C, RL, DT, DEVICES, lossTotal } from './converter.js';
import { TRACKERS } from './trackers.js';

export function rng(seed) { let a = seed >>> 0; const u = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; u.range = (lo, hi) => lo + (hi - lo) * u(); u.normal = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); return u; }
export const STEP = 0.01; // control period, s

// suns(t) gives the ten module irradiances. Energy is counted from time `from`.
export function run({ suns, seconds, tracker, seed = 1, from = 0, trace }) {
  const t = TRACKERS[tracker](), kinds = Object.entries(DEVICES), r = rng(seed), inner = Math.round(STEP / DT), steps = Math.round(seconds / STEP);
  let v = 0.95 * 41.1 * MODULES, il = 0, ref = v, key = '', c, pv = 0, out = { igbt: 0, sic: 0 }, available = 0;
  for (let n = 0; n < steps; n++) {
    const s = suns(n * STEP), k = s.join(); if (k !== key) { c = curve(s); key = k; }
    let sv = 0, si = 0, sp = 0; const sl = { igbt: 0, sic: 0 };
    const target = 1 - ref / BUS;
    for (let q = 0; q < inner; q++) { // averaged converter, semi-implicit Euler
      const i = c.current(v), duty = Math.min(0.95, Math.max(0, target));
      il = Math.max(0, il + (DT / L) * (v - RL * il - (1 - duty) * BUS)); v = Math.max(0, v + (DT / C) * (i - il));
      sp += v * i; if (q % 50 === 0) for (const [k, dev] of kinds) sl[k] += lossTotal(v, il, dev) * 50;
      if (q >= inner * 0.6) { sv += v; si += i; }
    }
    const m = inner - Math.ceil(inner * 0.6), mv = (sv / m) * (1 + 0.001 * r.normal()), mi = Math.max(0, (si / m) * (1 + 0.002 * r.normal()) + 0.005 * r.normal());
    if (n * STEP >= from) { pv += (sp / inner) * STEP; for (const k in out) out[k] += Math.max(0, (sp - sl[k]) / inner) * STEP; available += c.best.p * STEP; }
    trace?.push({ t: (n + 1) * STEP, v: sv / m, p: sp / inner, best: c.best.p, searching: !!t.searching });
    ref = t.next(mv, mi);
  }
  return { tracking: pv / available, pv, out, available };
}
// Random fixed shadow: one to eight modules at one or two shade levels
export function shadow(r) { const s = Array(MODULES).fill(1), a = r.range(0.15, 0.8), b = r.range(0.15, 0.8), n = 1 + Math.floor(r() * 8); for (let k = 0; k < n; k++) s[k] = +(r() < 0.5 ? a : b).toFixed(3); return () => s; }
// Clouds crossing the string from one end to the other
export function clouds(r, seconds) {
  const list = Array.from({ length: Math.round(seconds / 10) }, (_, k) => ({ start: k * 10 + r.range(0, 4), speed: r.range(1.2, 6), size: r.range(3, 14), depth: r.range(0.3, 0.8) }));
  return (t) => Array.from({ length: MODULES }, (_, m) => { let s = 1; for (const c of list) { const x = (t - c.start) * c.speed - m, edge = Math.min(1, Math.max(0, x)) - Math.min(1, Math.max(0, x - c.size)); s *= 1 - c.depth * edge; } return Math.round(s * 200) / 200; });
}
