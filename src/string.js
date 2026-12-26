// Ten 330 W modules in series, each with a bypass diode. Single-diode model at 25 °C cell temperature.
export const MODULES = 10, MODULE = { isc: 10.2, voc: 41.1, a: 1.6185, rs: 0.21, rsh: 400, bypass: 0.5 };
const I0 = (MODULE.isc - MODULE.voc / MODULE.rsh) / (Math.exp(MODULE.voc / MODULE.a) - 1);

export function moduleVoltage(i, sun) { // sun in per unit of 1000 W/m2
  const iph = MODULE.isc * sun * (1 + MODULE.rs / MODULE.rsh);
  if (i >= iph) return -MODULE.bypass;
  let x = MODULE.a * Math.log((iph - i) / I0 + 1); // start from the open form without the shunt path
  for (let k = 0; k < 8; k++) { const e = I0 * Math.exp(x / MODULE.a), f = iph - i - e + I0 - x / MODULE.rsh, d = f / (e / MODULE.a + 1 / MODULE.rsh); x += d; if (Math.abs(d) < 1e-9) break; }
  return Math.max(-MODULE.bypass, x - i * MODULE.rs);
}
const POINTS = 480, TOP = 1.02 * MODULE.isc * 1.1;
// String voltage on a current grid, fine enough for quick lookup in both directions
export function curve(suns) {
  const levels = new Map(); for (const s of suns) levels.set(s, (levels.get(s) ?? 0) + 1);
  const v = new Float64Array(POINTS + 1), i = new Float64Array(POINTS + 1);
  for (let k = 0; k <= POINTS; k++) { i[k] = (TOP * k) / POINTS; for (const [s, n] of levels) v[k] += n * moduleVoltage(i[k], s); }
  let best = { p: 0 };
  for (const s of new Set(suns)) { // exact search near each knee, where the peaks are
    for (let q = 0.88; q <= 1; q += 0.002) { const c = MODULE.isc * s * q; let u = 0; for (const [z, n] of levels) u += n * moduleVoltage(c, z); if (u * c > best.p) best = { p: u * c, v: u, i: c }; }
  }
  return { v, i, best, current: (volts) => { if (volts >= v[0]) return Math.max(-2, (v[0] - volts) * 0.5); let lo = 0, hi = POINTS; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (v[m] >= volts) lo = m; else hi = m; } return i[lo] + ((v[lo] - volts) / (v[lo] - v[hi] || 1)) * (i[hi] - i[lo]); } };
}
