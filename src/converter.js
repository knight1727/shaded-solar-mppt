// Boost converter from the string to a 400 V DC bus: averaged model plus device losses.
export const BUS = 400, L = 1e-3, C = 100e-6, RL = 0.1, DT = 20e-6;
// Typical values assumed for this study, not taken from one data sheet.
export const DEVICES = {
  igbt: { name: 'Silicon IGBT, 20 kHz', fsw: 20e3, on: (i) => (0.9 + 0.05 * i) * i, diode: (i) => (1 + 0.04 * i) * i, energy: 65e-6 },
  sic: { name: 'SiC MOSFET, 60 kHz', fsw: 60e3, on: (i) => 0.08 * i * i, diode: (i) => (0.95 + 0.05 * i) * i, energy: 12e-6 },
};
export function losses(v, i, dev) {
  const d = Math.min(0.95, Math.max(0, 1 - v / BUS)), sw = dev.energy * i * dev.fsw;
  return { conduction: d * dev.on(i) + (1 - d) * dev.diode(i), switching: d > 0 ? sw : 0, inductor: RL * i * i, control: 4 };
}
export const lossTotal = (v, i, dev) => { const l = losses(v, i, dev); return l.conduction + l.switching + l.inductor + l.control; };
