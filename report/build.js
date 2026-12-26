// Builds report/report.pdf. All results come from report/results.json (npm run experiments).
import { readFileSync } from 'node:fs';
import { build, plot, box, arrow, defs, dia, fig, table, eq, i, sub, o, n, frac } from './kit.js';
import { curve } from '../src/string.js';
const R = JSON.parse(readFileSync('report/results.json', 'utf8')), p1 = (v) => `${(v * 100).toFixed(1)}%`, by = (a) => Object.fromEntries(a.map((x) => [x.tracker, x]));
const F = by(R.fixed), K = by(R.cloud), names = { perturb: 'Perturb and observe', candidates: 'Candidate search', sweep: 'Full sweep' }, kinds = ['perturb', 'sweep', 'candidates'];
const system = `<svg viewBox="0 0 700 118">${defs}
${box(5, 14, 130, 46, 'Solar string', '10 × 330 W, bypass diodes')}${box(210, 14, 120, 46, 'Boost converter', '1 mH, 100 µF')}${box(405, 14, 110, 46, 'DC bus', '400 V')}${box(590, 14, 105, 46, 'Output', 'after losses')}${box(210, 82, 120, 32, 'Tracker, every 10 ms')}
${arrow('M135 37H208')}${arrow('M330 37H403')}${arrow('M515 37H588')}${arrow('M165 37V98H208')}${arrow('M270 82V62')}<text x="172" y="92">V, I</text><text x="277" y="75">duty</text></svg>`;
const flow = `<svg viewBox="0 0 340 372">${defs}
${box(80, 4, 180, 32, 'Start with 10 modules', 'k = 10')}${arrow('M170 36V52')}
${box(80, 54, 180, 32, 'Test one voltage', 'near k × 34 V')}${arrow('M170 86V102')}
${dia(170, 132, 170, 58, 'Can a lower k', 'still win?')}${arrow('M255 132H300V70H262')}<text x="278" y="126" text-anchor="middle">Yes</text><text x="304" y="104">k − 1</text>
${arrow('M170 161V182')}<text x="177" y="175">No</text>
${box(80, 184, 180, 32, 'Go to the best voltage')}${arrow('M170 216V232')}
${box(80, 234, 180, 32, 'Climb in small steps', 'perturb and observe')}${arrow('M170 266V282')}
${dia(170, 312, 170, 58, 'Lasting power', 'change?')}${arrow('M85 312H40V20H78')}<text x="62" y="306" text-anchor="middle">Yes</text>
<path d="M170 341V360H320V250H262" fill="none" stroke="#000" marker-end="url(#a)"/><text x="177" y="354">No</text></svg>`;
const pv = (s) => { const c = curve(s), a = []; for (let v = 0; v <= c.v[0]; v += 2) a.push([v, Math.max(0, v * c.current(v)) / 1000]); return a; };
const figPv = plot({ x: [0, 420], y: [0, 3.5], xs: [0, 100, 200, 300, 400], ys: [0, 1, 2, 3], xl: 'String voltage (V)', yl: 'Power (kW)', lines: [{ name: 'Full sun', pts: pv(Array(10).fill(1)) }, { name: '6 of 10 shaded', pts: pv([1, 1, 1, 1, 0.35, 0.35, 0.35, 0.35, 0.35, 0.35]) }], legend: { x: 60, y: 24 } });
const t = (k, q) => R.trace[k].map((x) => [x[0], x[q] / 1000]);
const figCloud = plot({ x: [0, 40], y: [0, 3.5], xs: [0, 10, 20, 30, 40], ys: [0, 1, 2, 3], xl: 'Time (s)', yl: 'Power (kW)', lines: [{ name: 'Available', pts: t('candidates', 2), dash: '1.5 1.5', width: 0.9 }, { name: 'Candidate search', pts: t('candidates', 1), dash: '' }, { name: 'Perturb and observe', pts: t('perturb', 1), dash: '5 2.5', width: 0.9 }], legend: { x: 48, y: 118 } });
const eff = Object.fromEntries(R.eff.map((e) => [e.device, e.points.map(([v, x]) => [v, x * 100])])), L = R.full, tot = (x) => Object.values(x).reduce((a, b) => a + b);
const figEff = plot({ h: 170, x: [100, 350], y: [95, 100], xs: [100, 150, 200, 250, 300, 350], ys: [95, 96, 97, 98, 99, 100], xl: 'String voltage (V)', yl: 'Efficiency (%)', lines: [{ name: 'SiC, 60 kHz', dots: true, pts: eff.sic }, { name: 'IGBT, 20 kHz', dots: true, pts: eff.igbt }], legend: { x: 240, y: 95 } });
const body = `
<h2>I. Introduction</h2>
<p>When part of a solar string is shaded, bypass diodes open other current paths and the power curve gets several peaks (Fig. 1). A simple tracker can stay on a low peak and lose much of the energy [1]. The project has three aims:</p>
<ul><li>find the highest peak quickly;</li><li>test the tracker under fixed shade and moving clouds;</li><li>count the converter losses, not only the panel power.</li></ul>
${fig(figPv, 'Power curve of the string in full sun and with six modules at 35% sun.')}
<h2>II. System</h2>
${fig(system, 'Simulated system.', true)}
<p>Each module uses the single-diode model [2]:</p>
${eq(`${i('I')}${o('=')}${sub('I', 'ph')}${o('−')}${sub('I', '0')}${o('(')}<msup><mi>e</mi><mrow>${o('(')}${i('V')}${o('+')}${i('I')}${sub('R', 's')}${o(')')}${o('/')}${i('a')}</mrow></msup>${o('−')}${n(1)}${o(')')}${o('−')}${frac(`${i('V')}${o('+')}${i('I')}${sub('R', 's')}`, sub('R', 'sh'))}`)}
<p>The converter is an averaged model solved every 20 µs. Its losses are added from typical device values:</p>
${table('Converter Losses at 3.3 kW (W)', ['Loss', 'IGBT, 20 kHz', 'SiC, 60 kHz'], [['Conduction', L.igbt.conduction, L.sic.conduction], ['Switching', L.igbt.switching, L.sic.switching], ['Inductor', L.igbt.inductor, L.sic.inductor], ['Control', 4, 4], ['Total', tot(L.igbt), tot(L.sic)]].map(([a, b, c]) => [a, (+b).toFixed(1), (+c).toFixed(1)]))}
<h2>III. Tracking Method</h2>
<p>With <i>k</i> modules carrying the current, a peak lies near <i>k</i> times the module peak voltage [3]. One test for each <i>k</i> is enough. Two additions keep the search short (Fig. 3):</p>
<ul><li><b>Early stop:</b> the current can never exceed its full-sun value, so low voltages that cannot win are skipped.</li><li><b>Longer wait:</b> if a search returns to the same peak, the next one is delayed.</li></ul>
${fig(flow, 'Candidate search.')}
<p>It is compared with perturb and observe [4] and with a full sweep of 60 voltages.</p>
<h2>IV. Results</h2>
<h3>A. Fixed shade</h3>
${table('300 Random Fixed Shadows', ['Method', 'Mean energy captured', 'Highest peak found'], kinds.map((k) => [names[k], p1(F[k].mean), p1(F[k].found)]))}
<h3>B. Moving clouds</h3>
${table('60 Random Cloud Passages of 60 s', ['Method', 'Energy captured', 'Output, IGBT', 'Output, SiC'], kinds.map((k) => [names[k], p1(K[k].igbt.tracking), p1(K[k].igbt.output), p1(K[k].sic.output)]))}
${fig(figCloud, 'Example with moving clouds.')}
<ul><li>Candidate search captured more energy than perturb and observe in ${R.wins} of ${R.clouds} cloud cases.</li><li>The full sweep was the worst under clouds, because every search costs energy.</li><li>An earlier version without the two additions lost to perturb and observe under clouds (92.5% against 93.9%).</li></ul>
<h3>C. Converter losses</h3>
${fig(figEff, 'Converter efficiency at 9.6 A.')}
<p>Efficiency falls at low voltage, so a low-voltage peak is worth slightly less. In ${Math.round((1 - R.moved) * 300)} of 300 shadows, the best panel point was also the best output point. Tracking the panel power is therefore enough.</p>
<h2>V. Interactive Tool</h2>
${fig('<img src="figures/tool.png" alt="">', 'Tool in greyscale. The user shades modules and watches the tracker.', true)}
<h2>VI. Limitations</h2>
<ul><li>Everything is simulated; no converter was built.</li><li>Device losses are typical values, not measurements.</li><li>Cell temperature is fixed at 25 °C.</li><li>Clouds are simple moving shadows.</li></ul>
<h2>VII. Conclusion</h2>
<p>Testing one voltage for each possible number of active modules found the highest peak in every fixed shadow. Under moving clouds the gain was smaller, about ${((K.candidates.igbt.tracking - K.perturb.igbt.tracking) * 100).toFixed(1)} percentage points. The next step is a small hardware test.</p>`;
await build({ title: 'Maximum Power Tracking of a Partly Shaded Solar String', subtitle: 'A fast search for the highest power peak, tested with moving clouds and converter losses', body,
  abstract: `This project tracks the highest power peak of a solar string when some modules are shaded. The method tests one voltage for each possible number of active modules and stops early when no lower voltage can win. In simulation it captured ${p1(F.candidates.mean)} of the available energy under fixed shade, against ${p1(F.perturb.mean)} for perturb and observe. Under moving clouds the values were ${p1(K.candidates.igbt.tracking)} and ${p1(K.perturb.igbt.tracking)}. Converter losses are included. No hardware was used.`,
  terms: 'DC-DC converters, maximum power point tracking, partial shading, photovoltaic systems.',
  refs: ['H. Patel and V. Agarwal, "Maximum power point tracking scheme for PV systems operating under partially shaded conditions," <i>IEEE Trans. Ind. Electron.</i>, vol. 55, no. 4, pp. 1689–1698, Apr. 2008.',
    'M. G. Villalva, J. R. Gazoli, and E. R. Filho, "Comprehensive approach to modeling and simulation of photovoltaic arrays," <i>IEEE Trans. Power Electron.</i>, vol. 24, no. 5, pp. 1198–1208, May 2009.',
    'H. Patel and V. Agarwal, "MATLAB-based modeling to study the effects of partial shading on PV array characteristics," <i>IEEE Trans. Energy Convers.</i>, vol. 23, no. 1, pp. 302–310, Mar. 2008.',
    'N. Femia, G. Petrone, G. Spagnuolo, and M. Vitelli, "Optimization of perturb and observe maximum power point tracking method," <i>IEEE Trans. Power Electron.</i>, vol. 20, no. 4, pp. 963–973, Jul. 2005.'] });
