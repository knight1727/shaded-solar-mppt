import { curve, MODULES } from '/src/string.js';
import { run } from '/src/simulate.js';
import { TRACKERS } from '/src/trackers.js';
const $ = (s) => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
const el = (t, a = {}, x) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (x !== undefined) n.textContent = x; return n; };
const names = { perturb: 'Perturb and observe', candidates: 'Candidate search', sweep: 'Full sweep' };
const shade = [0, 0, 0, 0, 1, 1, 1, 1, 1, 1]; let kind = 'perturb', trace, c, best, frame = 0, shown = 0;
const buttons = shade.map((s, k) => { const b = document.createElement('button'), t = document.createElement('span'); b.type = 'button'; b.append(t); b.addEventListener('click', () => { shade[k] = 1 - shade[k]; start(); }); $('#mods').append(b); return b; });
for (const k in TRACKERS) { const l = document.createElement('label'), r = document.createElement('input'), t = document.createElement('span'); r.type = 'radio'; r.name = 'kind'; r.checked = k === kind; t.textContent = names[k]; r.addEventListener('change', () => { kind = k; start(); }); l.append(r, t); $('#kinds').append(l); }
const still = matchMedia('(prefers-reduced-motion: reduce)');
function start() {
  const low = $('#sun').value / 100, suns = shade.map((s) => (s ? low : 1));
  $('#sunOut').textContent = `${$('#sun').value}%`;
  buttons.forEach((b, k) => { b.setAttribute('aria-pressed', !!shade[k]); b.setAttribute('aria-label', `Module ${k + 1}, ${Math.round(suns[k] * 100)}% sun`); b.firstChild.textContent = `${Math.round(suns[k] * 100)}%`; });
  c = curve(suns); best = c.best; trace = []; run({ suns: () => suns, seconds: 3, tracker: kind, trace });
  const end = trace.slice(-50), p = end.reduce((s, x) => s + x.p, 0) / end.length, got = p / best.p, v = $('#verdict');
  v.className = got > 0.95 ? 'good' : 'bad'; v.textContent = `Captures ${(got * 100).toFixed(got > 0.9995 ? 0 : 1)}%`;
  $('#sub').textContent = `${Math.round(p)} W of ${Math.round(best.p)} W available`;
  cancelAnimationFrame(frame); shown = still.matches ? trace.length : 1; const t0 = performance.now();
  const tick = (t) => { shown = Math.min(trace.length, Math.max(1, Math.round((t - t0) / 12))); draw(); if (shown < trace.length) frame = requestAnimationFrame(tick); };
  if (still.matches) draw(); else frame = requestAnimationFrame(tick);
}
function draw() {
  if (!trace) return;
  const box = $('#curve'), W = Math.max(280, box.clientWidth), H = 340, L = 48, R = 12, T = 28, B = 42, top = Math.max(1000, Math.ceil((best.p * 1.12) / 500) * 500), px = (v) => L + (v / 420) * (W - L - R), py = (p) => T + (1 - p / top) * (H - T - B);
  const root = el('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': 'Power against voltage with the operating points of the tracker' });
  for (let p = 0; p <= top; p += top > 2000 ? 1000 : 500) root.append(el('line', { class: 'grid', x1: L, x2: W - R, y1: py(p), y2: py(p) }), el('text', { x: L - 6, y: py(p) + 4, 'text-anchor': 'end' }, p));
  for (let v = 0; v <= 400; v += 100) root.append(el('text', { x: px(v), y: H - 22, 'text-anchor': 'middle' }, v));
  root.append(el('text', { x: 0, y: 12 }, 'Power (W)'), el('text', { x: (L + W) / 2, y: H - 3, 'text-anchor': 'middle' }, 'String voltage (V)'));
  const d = []; for (let v = 0; v <= c.v[0]; v += 1) d.push(`${v ? 'L' : 'M'}${px(v).toFixed(1)} ${py(Math.max(0, v * c.current(v))).toFixed(1)}`);
  root.append(el('path', { class: 'line', d: d.join('') }));
  root.append(el('line', { class: 'best', x1: px(best.v), x2: px(best.v), y1: py(best.p) - 6, y2: H - B }), el('text', { class: 'bestT', x: px(best.v), y: py(best.p) - 12, 'text-anchor': 'middle' }, 'Highest peak'));
  for (let k = 0; k < shown - 1; k++) if (k % 2 === 0) root.append(el('circle', { class: 'seen', cx: px(trace[k].v), cy: py(trace[k].p), r: 3 }));
  const n = trace[shown - 1]; root.append(el('circle', { class: 'now', cx: px(n.v), cy: py(n.p), r: 8 })); box.replaceChildren(root);
}
$('#sun').addEventListener('input', start); $('#run').addEventListener('click', start); new ResizeObserver(draw).observe($('main')); start();
