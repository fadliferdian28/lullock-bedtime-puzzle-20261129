// Light falls smoothly with the settled threads, then breathes at the close.
export function createDimmer() {
  let shown = 1;
  let settled = 0;
  let breath = 0;
  return {
    update(progress, breathValue, elapsed, phase) {
      settled = progress;
      breath = phase === 'breath' ? breathValue : 0;
      const target = 1 - 0.72 * eased(progress) + breath * 0.08;
      shown += (target - shown) * Math.min(1, elapsed * 1.4);
      return Math.max(0.2, Math.min(1, shown));
    },
    get light() { return shown; },
    get quiet() { return 1 - settled; },
    get breath() { return breath; },
  };
}

function eased(value) {
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * (3 - 2 * clamped);
}
