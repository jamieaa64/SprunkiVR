// Chrome reports callback timestamps, not compositor frame drops.
// Count unobserved refresh slots relative to the idle picker's cadence.
export function frameStats(gaps, interval) {
  if (!(interval > 0 && Number.isFinite(interval))) throw Error('Missing frame interval')
  let worst = 0, missed = 0
  for (const gap of gaps) {
    worst = Math.max(worst, gap)
    missed += Math.max(0, Math.round(gap / interval) - 1)
  }
  return { worst: +worst.toFixed(1), missed }
}
