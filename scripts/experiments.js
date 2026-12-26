// Reproduces every number in the report. Output: report/results.json
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { run, rng, shadow, clouds } from '../src/simulate.js';
import { curve } from '../src/string.js';
import { lossTotal, losses, DEVICES } from '../src/converter.js';

if (!isMainThread) {
  parentPort.postMessage(workerData.map((j) => { const r = rng(j.seed), suns = j.set === 'fixed' ? shadow(r) : clouds(r, j.seconds); return { ...j, ...run({ suns, seconds: j.seconds, tracker: j.tracker, seed: j.seed, from: j.set === 'fixed' ? 3 : 0 }) }; }));
  process.exit();
}
const all = async (jobs) => { const n = Math.max(1, Math.min(6, availableParallelism() - 2)); return (await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, bad) => new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % n === k) }).once('message', ok).once('error', bad))))).flat(); };
const kinds = ['perturb', 'candidates', 'sweep'], devices = ['igbt', 'sic'], jobs = [];
for (const tracker of kinds) { for (let k = 0; k < 300; k++) jobs.push({ set: 'fixed', tracker, seed: 100 + k, seconds: 5 }); for (let k = 0; k < 60; k++) jobs.push({ set: 'clouds', tracker, seed: 9000 + k, seconds: 60 }); }
const data = await all(jobs), sum = (a) => a.reduce((x, y) => x + y, 0);
const pick = (set, tracker) => data.filter((d) => d.set === set && d.tracker === tracker).sort((a, b) => a.seed - b.seed);
const fixed = kinds.map((k) => { const a = pick('fixed', k); return { tracker: k, mean: sum(a.map((d) => d.tracking)) / a.length, found: a.filter((d) => d.tracking > 0.95).length / a.length, worst: Math.min(...a.map((d) => d.tracking)), sorted: a.map((d) => d.tracking).sort((x, y) => x - y) }; });
const cloud = kinds.map((k) => ({ tracker: k, ...Object.fromEntries(devices.map((d) => { const a = pick('clouds', k); return [d, { tracking: sum(a.map((x) => x.pv)) / sum(a.map((x) => x.available)), output: sum(a.map((x) => x.out[d])) / sum(a.map((x) => x.available)) }]; })) }));
const wins = pick('clouds', 'candidates').filter((d, i) => d.pv > pick('clouds', 'perturb')[i].pv).length;
// Is the best PV point also the best output point once losses are counted?
let moved = 0, gain = []; for (let k = 0; k < 300; k++) { const c = curve(shadow(rng(100 + k))()), net = (v, i) => v * i - lossTotal(v, i, DEVICES.igbt); let b = { p: -1 }; c.v.forEach((v, q) => { if (v > 20 && net(v, c.i[q]) > b.p) b = { p: net(v, c.i[q]), v }; }); if (Math.abs(b.v - c.best.v) > 15) moved++; gain.push(b.p / net(c.best.v, c.best.i) - 1); }
const eff = devices.map((d) => ({ device: d, points: [100, 150, 200, 250, 300, 340].map((v) => [v, 1 - lossTotal(v, 9.6, DEVICES[d]) / (v * 9.6)]) })), full = Object.fromEntries(devices.map((d) => [d, losses(342, 9.6, DEVICES[d])]));
const trace = {}; for (const k of ['perturb', 'candidates']) { const t = []; run({ suns: clouds(rng(9001), 60), seconds: 40, tracker: k, seed: 1, trace: t }); trace[k] = t.filter((_, i) => i % 10 === 0).map((x) => [+x.t.toFixed(2), Math.round(x.p), Math.round(x.best)]); }
writeFileSync('report/results.json', JSON.stringify({ fixed, cloud, wins, clouds: 60, moved: moved / 300, maxGain: Math.max(...gain), eff, full, trace }));
console.table(fixed.map(({ sorted, ...f }) => f)); for (const c of cloud) console.log(c.tracker, JSON.stringify(c)); console.log({ wins, moved, maxGain: Math.max(...gain) }); console.log(eff.map((e) => e.device + ' ' + e.points.map((p) => p[1].toFixed(4))).join('\n'), full);
