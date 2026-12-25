// Keys and their order are part of the compact City save.
/** @type {[string, string, string, string, number][]} */
export const fleet = [
  ['steam', 'Steam', '#d5373b', '#ffb722', 510],
  ['electric', 'Electric', '#eefaff', '#147dc5', 327],
  ['wood', 'Wooden', '#c87838', '#ffdda2', 660],
  ['brick', 'Bricks', '#2b61d5', '#ffcd22', 440],
  ['mono', 'Monorail', '#f0fcff', '#0cbfb4', 392],
  ['tube', 'Tube', '#f5f5e8', '#e22c38', 294],
  ['heritage', 'Old Tube', '#ad2434', '#f6d090', 247],
  ['metro', 'Metro', '#9eacbd', '#7751ce', 370],
]
export const railTypes = ['track', 'bridge', 'tunnel', 'beam']
export const engine = (id) => fleet.find(([key]) => key === id) ?? fleet[0]
export const railType = (id) => (railTypes.includes(id) ? id : 'track')

// A request stays queued through simple bends. At a fork, compare exits with
// the incoming heading in the map's clockwise (+x, +z, -x, -z) order.
export function junction(v, adjacent, from, routes) {
  if (routes.length > 1 && v.signal && adjacent.includes(from)) {
    const ahead = adjacent.indexOf(from) + 2
    const offset = { left: -1, right: 1, straight: 0 }[v.signal]
    v.signal = ''
    const target = adjacent[(ahead + offset) % 4]
    if (routes.includes(target)) return target
    if (routes.includes(adjacent[ahead % 4])) return adjacent[ahead % 4]
  }
  return routes[v.turn++ % routes.length]
}

// Both the mesh and the train sample this profile. Each raised tile slopes
// to ground at an open end and meets the next raised span at full height.
export function elevated(cell) {
  return cell?.rail === 'bridge' || cell?.rail === 'beam'
}
export function profile(cells, adjacent) {
  // Four bits for elevated exits and four for exits returning to ground.
  return adjacent.reduce((mask, j, k) => {
    const next = cells[j]
    if (next?.type !== 'track') return mask
    return mask | (1 << (elevated(next) ? k : k + 4))
  }, 0)
}

export function grade(mask, x, z) {
  // A whole tile for the approach when the line is straight.
  if (mask === 0x41) return 0.29 * (0.5 + x)
  if (mask === 0x82) return 0.29 * (0.5 + z)
  if (mask === 0x14) return 0.29 * (0.5 - x)
  if (mask === 0x28) return 0.29 * (0.5 - z)
  // On a corner or fork only descend towards the ground-level exits.
  const ground = mask >> 4
  const distance = Math.max(0, ground & 1 ? x : 0, ground & 2 ? z : 0,
    ground & 4 ? -x : 0, ground & 8 ? -z : 0)
  return 0.29 * Math.max(0, 1 - 2 * distance)
}
