// Guest actions are requests. Only a host can place a rider, allocate the
// driving seat, choose rolling stock or advance the service.
export const railActions = [
  'board', 'exitTrain', 'doors', 'pilot', 'route', 'village', 'tunnel',
  'drive', 'stand', 'seat0', 'seat1', 'dock', 'lights', 'horn',
  'transfer', 'lift', 'reverse', 'platform', 'wave',
]
const stages = ['waiting', 'opening', 'boarding', 'boarded', 'closing', 'ready',
  'reopening', 'running', 'docking', 'arrived', 'leaving']
const number = (v, min, max) => Number.isFinite(v) && v >= min && v <= max
const index = (v, max) => Number.isInteger(v) && number(v, 0, max)
const flag = v => typeof v === 'boolean'
const vector = (v, n) => Array.isArray(v) && v.length === n
const yaw = a => number(a, -Math.PI, Math.PI)

function pose(p) {
  return vector(p, 5) && number(p[0], -0.74, 10) && number(p[1], -7.73, 25.76) &&
    yaw(p[2]) && ['walk', 'drive', 'seat0', 'seat1'].includes(p[3]) && flag(p[4])
}

function service(a, below) {
  return vector(a, 13) && index(a[0], 1000000) && index(a[1], below ? 4 : 5) &&
    number(a[2], 0, below ? 340 : 620) && number(a[3], 0, 17) && stages.includes(a[4]) &&
    number(a[5], 0, 1) && number(a[6], 0, 5) && (a[7] === -1 || a[7] === 1) &&
    flag(a[8]) && [0, 50, 75, 150, 175].includes(a[9]) && number(a[10], -1, 1) &&
    number(a[11], 0, 1e9) && index(a[12], 999999)
}

function stock(a, active, paint, below) {
  if (!vector(a, 3)) return false
  const [style, trains, colours] = a
  // Electric and blue are always available. The Underground also lends a Tube.
  return index(style, 7) && index(trains, 255) && index(colours, 63) &&
    !!(trains & 2) && !!(trains & (1 << style)) && !!(colours & 1) && !!(colours & (1 << paint)) &&
    (active === style || (below && active === 5))
}

export function railMessage(kind, a, host) {
  if (host)
    return kind === 'frame' && vector(a, 10) && flag(a[0]) && [-1, 0, 1].includes(a[1]) &&
      pose(a[2]) && pose(a[3]) && index(a[4], 7) && index(a[5], 5) && flag(a[6]) &&
      index(a[7], 255) && service(a[8], a[0]) && stock(a[9], a[4], a[5], a[0])
  if (kind === 'input')
    return vector(a, 5) && flag(a[0]) && yaw(a[1]) && a.slice(2).every(v => number(v, -1, 1))
  return kind === 'action' && vector(a, 4) && flag(a[0]) && index(a[1], 1000000) &&
    stages.includes(a[2]) && railActions.includes(a[3])
}
