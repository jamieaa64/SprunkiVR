// Valley Line tuning. These are gameplay values, independent of City's
// vehicle dimensions and saved fleet indexes. Rates use track units per s².
const engines = {
  local:    { mph: 30, pull: 1, brake: 1.47, coast: 0.14 },
  electric: { mph: 46, pull: 1.59, brake: 2.44, coast: 0.14 },
  express:  { mph: 58, pull: 1.25, brake: 2.1, coast: 0.12 },
  steam:    { mph: 40, pull: 0.82, brake: 1.52, coast: 0.09 },
  wood:     { mph: 31, pull: 0.96, brake: 1.7, coast: 0.18 },
  brick:    { mph: 35, pull: 1.43, brake: 2.2, coast: 0.22 },
  mono:     { mph: 57, pull: 1.52, brake: 2.32, coast: 0.07 },
  tube:     { mph: 44, pull: 1.85, brake: 2.85, coast: 0.16 },
  heritage: { mph: 38, pull: 1.04, brake: 1.88, coast: 0.14 },
  metro:    { mph: 49, pull: 1.68, brake: 2.56, coast: 0.11 },
}

// Signed notches run from full brake (-2) through coast (0) to full traction (3).
const efforts = [-1, -0.5, 0, 0.45, 0.72, 1]
export const leverEffort = notch => efforts[notch + 2]
export const leverNotch = effort => Math.round(effort * (effort < 0 ? 2 : 3))
export function manualLimit(mph, effort) {
  if (effort === leverEffort(1)) return Math.min(25, Math.round(mph * 0.58))
  if (effort === leverEffort(2)) return Math.min(35, Math.round(mph * 0.8))
  return mph
}

export const handling = style => Object.hasOwn(engines, style) ? engines[style] : engines.express
export const steamPowered = style => style === 'steam' || style === 'wood'
export const metres = 1.55
export const perMph = 0.44704 / metres
export const stopDistance = (speed, brake) => speed ** 2 / (2 * brake)

export function specification(style) {
  const { mph, pull, brake } = handling(style)
  const testSpeed = 25 * perMph
  return mph + ' mph  ·  0–25 in ' + (testSpeed / pull).toFixed(1) + ' s  ·  ' +
    Math.round(stopDistance(testSpeed, brake) * metres) + ' m to stop from 25'
}
