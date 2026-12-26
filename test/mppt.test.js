import test from 'node:test';
import assert from 'node:assert/strict';
import { curve, moduleVoltage, MODULE } from '../src/string.js';
import { run } from '../src/simulate.js';
import { losses, DEVICES } from '../src/converter.js';
const flat = Array(10).fill(1), shaded = [0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 1, 1, 1, 1];

test('module matches its nameplate', () => {
  assert.ok(Math.abs(moduleVoltage(0, 1) - 41.1) < 0.05);
  const b = curve([1]).best; assert.ok(Math.abs(b.p - 330) < 5, `${b.p} W`); assert.ok(Math.abs(b.v - 34.4) < 0.6);
  assert.equal(moduleVoltage(9, 0.5), -MODULE.bypass);
});
test('curve lookup agrees with the model', () => {
  const c = curve(shaded), volts = (i) => shaded.reduce((s, x) => s + moduleVoltage(i, x), 0);
  for (const v of [60, 130, 200, 300, 380]) { let lo = 0, hi = 11; while (hi - lo > 1e-6) { const m = (lo + hi) / 2; if (volts(m) > v) lo = m; else hi = m; } assert.ok(Math.abs(c.current(v) - lo) < 0.025, `${v} V`); }
});
test('shading creates a second peak', () => { const c = curve(shaded), p = c.v.map((v, k) => v * c.i[k]); let peaks = 0; for (let k = 1; k < p.length - 1; k++) if (p[k] > p[k - 1] && p[k] > p[k + 1]) peaks++; assert.equal(peaks, 2); });
test('all trackers work in full sun', () => { for (const tracker of ['perturb', 'candidates', 'sweep']) assert.ok(run({ suns: () => flat, seconds: 4, tracker, from: 2 }).tracking > 0.99, tracker); });
test('searching trackers find the global peak that plain climbing misses', () => {
  const go = (tracker) => run({ suns: () => shaded, seconds: 4, tracker, from: 2 }).tracking;
  assert.ok(go('perturb') < 0.9); assert.ok(go('candidates') > 0.98); assert.ok(go('sweep') > 0.98);
});
test('losses are positive and output stays below input', () => {
  for (const d of Object.values(DEVICES)) for (const x of Object.values(losses(300, 9, d))) assert.ok(x > 0);
  const r = run({ suns: () => flat, seconds: 2, tracker: 'perturb' }); assert.ok(r.out.igbt < r.pv && r.out.sic < r.pv && r.pv <= r.available);
});
