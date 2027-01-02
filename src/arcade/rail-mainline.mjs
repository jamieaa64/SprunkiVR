import standard from './rail-standard.rail.json' with { type: 'json' }
import { metres } from './rail-engines.mjs'
import { breadth } from './rail-dimensions.mjs'

const nodes = new Map(standard.nodes.map(n => [n.id, n]))
const edges = new Map(standard.tracks.map(t => [t.id, t]))
const services = standard.atlas.lines
function path(line) {
  const tracks = line.tracks.map(id => edges.get(id))
  return [nodes.get(tracks[0].from), ...tracks.map(t => nodes.get(t.to))]
}
export function serviceLine(id) {
  const line = services.find(l => l.service === id)
  const stops = line => path(line).filter(n => n.station).map(n => n.station)
  const stations = stops(line)
  const calls = stations.map((_, i) => i)
  const valley = id === 'valley'
  if (valley) {
    // Millbrook is the alternative third stop, with a separate save ID.
    stations.splice(3, 0, stops(services.find(l => l.variantOf === id))[2])
    calls[3]++
    calls[4]++
  }
  calls.push(...calls.slice(1, -1).reverse())
  return { name: line.name, stations, calls, span: Number(line.legMetres) / metres, limit: Number(line.limit),
    splits: valley ? [0, 1, 4, 5] : [], branch: valley ? 2 : -1, end: stations.length - 1 }
}

// Project each station pair onto the moving game's longitudinal axis. Keep
// service mileage fixed, with a level approach and the same 60-unit chords
// for track, ground, passengers, through trains and the driving camera.
const line = services.find(l => l.service === 'distance')
const points = path(line)
export const mainlineSpan = Number(line.legMetres) / metres
const span = mainlineSpan, step = 60
const samples = []
let start = 0
for (let end = 1; end < points.length; end++) {
  if (!points[end].station) continue
  const [x, y] = points[start].at
  const dx = points[end].at[0] - x, dy = points[end].at[1] - y
  const length = Math.hypot(dx, dy)
  const section = points.slice(start, end + 1).map(({ at: [a, b, h] }) =>
    ({ x: ((a - x) * dy - (b - y) * dx) / length / breadth, y: h }))
  for (let s = 0; s < span; s += step) {
    const u = s / span * (end - start), j = Math.floor(u), t = u - j
    const curve = key => {
      if (s <= 120 || s >= span - 120) return 0
      const a = section[j][key], b = section[j + 1][key]
      const m = j ? (b - section[j - 1][key]) / 2 : 0
      const n = j + 2 < section.length ? (section[j + 2][key] - a) / 2 : 0
      return a + (b - a) * t * t * (3 - 2 * t) + t * (1 - t) * ((1 - t) * m - t * n)
    }
    const edge = edges.get(line.tracks[start + j])
    samples.push({ x: curve('x'), y: edge.structure === 'bridge' || t === 0 && j &&
      edges.get(line.tracks[start + j - 1]).structure === 'bridge' ? 0 : curve('y'), edge })
  }
  start = end
}
const size = samples.length
export function mainline(leg, s, axis) {
  const at = (leg * span + s) / step
  const n = ((at % (2 * size)) + 2 * size) % (2 * size)
  const back = n >= size
  const u = back ? 2 * size - n : n
  const i = Math.min(size - 1, Math.floor(u))
  const a = samples[i], b = samples[(i + 1) % size]
  if (axis === 'edge') return a.edge
  if (!a[axis] && !b[axis]) return 0
  return (axis === 'x' && back ? -1 : 1) * (a[axis] + (u - i) * (b[axis] - a[axis]))
}
