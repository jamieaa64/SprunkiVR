// Cut a map-space river into the lateral intervals visible in a 10 m tile.
// The right vector is perpendicular to the railway. Clip each segment in
// the travel direction, then merge adjacent spans to bound the mesh count.
export function riverBands(rivers, east, north, rightX, rightY) {
  const bands = []
  for (const river of rivers) {
    let x, y
    for (const [e, n] of river) {
      const a = (e - east) * rightX + (n - north) * rightY
      const b = (n - north) * rightX - (e - east) * rightY
      if (x !== undefined && Math.min(y, b) <= 17 && Math.max(y, b) >= -17) {
        const at = v => x + (a - x) * Math.max(0, Math.min(1, (v - y) / (b - y)))
        const l = b === y ? x : at(-17), r = b === y ? a : at(17)
        const lo = Math.max(-110, Math.min(l, r) - 12), hi = Math.min(110, Math.max(l, r) + 12)
        if (lo < hi) bands.push([lo, hi])
      }
      x = a
      y = b
    }
  }
  bands.sort((a, b) => a[0] - b[0])
  const merged = []
  for (const span of bands) {
    const last = merged.at(-1)
    if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1])
    else merged.push(span)
  }
  return merged
}
