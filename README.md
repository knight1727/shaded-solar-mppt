# Shaded solar tracking

Keeps a partly shaded solar string at its highest power peak, with converter losses counted.

**This is a simulation.** No panel or converter was built, and device losses are typical values.

![Tool](report/figures/tool.png)

## Features

- Ten-module string with bypass diodes and moving clouds
- Boost converter model with silicon and SiC losses
- Candidate search: one test voltage per possible number of active modules, with early stop
- Browser tool: shade a module and watch the tracker

## Results

| Method | Fixed shade | Moving clouds |
|---|---|---|
| Perturb and observe | 81.2 % | 93.9 % |
| Full sweep | 99.8 % | 86.7 % |
| Candidate search | 99.7 % | 95.2 % |

Share of the available panel energy that was captured. Method and limits: [report](report/report.pdf).

## Run it

Needs Node.js 22 or newer. There are no packages to install.

```
npm start              # http://127.0.0.1:4340
npm test
npm run experiments    # repeats the study, about 40 s
```

Developed with AI assistance (Claude).
