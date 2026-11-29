// Every colour and pace lives here so the whole session stays slow and low contrast.
export const TUNING = {
  breathSeconds: 7.4,
  ringRadius: 0.282,
  topCradle: 0.052,
  settledBand: 0.055,
};

export const PALETTE = {
  deep: '#0b0e17',
  dusk: '#171d2e',
  haze: '#263049',
  thread: '#b8c8d8',
  warm: '#e8d6b4',
  lilac: '#b6aed6',
  rest: '#9fb6b0',
};

export function mixColor(from, to, amount) {
  const parse = (hex) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  const left = parse(from);
  const right = parse(to);
  const part = Math.max(0, Math.min(1, amount));
  return `rgb(${left.map((value, index) => Math.round(value + (right[index] - value) * part)).join(',')})`;
}
