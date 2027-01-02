// A project is a rail-route 0.1 graph with one active journey. The optional
// atlas catalogue is an index into the SAME tracks, including shared trunks.
import { valleyLine, cavernLine, distanceLine, metroLine, newYorkLine, seasideLine, skyrailLine, metres } from './valley.mjs'
import { railHeight, inlet } from './rail-shore.mjs'
import { engine } from './rail-fleet.mjs'
import { readRoute, vehicles } from './rail-route.mjs'

export const landscapes = ['meadow', 'plain', 'woodland', 'cropland', 'city', 'hill', 'mountain', 'river', 'open water', 'beach']
export const budget = 40000

function journey(style, tracks) {
  return { tracks, index: 0, fraction: 0, moving: false, engine: engine(style)[1],
    traction: ['pacific', 'steam'].includes(style) ? 'steam' : 'modern', cars: style === 'pacific' ? 5 : 2 }
}
export function selectLine(file, index) {
  const line = file.atlas.lines[index]
  file.atlas.active = index
  file.name = line.name
  file.journey = journey(line.style, line.tracks)
  return file
}

export function standardAtlas() {
  const file = { format: 'rail-route', version: '0.1', seed: 4472,
    nodes: [{ id: 'central', at: [0, 0, 0], station: valleyLine.stations[0] }],
    tracks: [], atlas: { active: 0, lines: [], rivers: [
      // Headwaters near River Vale flow past both Valley branches and
      // Crystal Lake to a tidal inlet. The city channel joins the same sea.
      [[-5710, 4990], [-4790, 4745], [-3380, 4090], [-2500, 3000], [-520, 2550],
        [485, 2268], [970, 2100], [1240, 1300], [1450, 990], [1517, 230], [1540, 130]],
      [[-970, 780], [-310, 355], [45, 230], [445, -90], [775, -210], [1210, -690], [1640, -900]],
      [[-650, 3420], [670, 2950], [1760, 2250], [2350, 1650], [2720, 352], [2780, 210]],
      [[5810, 2260], [6010, 1820], [6400, 910], [6420, 810]],
    ] } }
  // Bearings fan out from one Central. Authored districts and vertical
  // profiles leave the individual trees, buildings and beaches to the seed.
  function line(source, style, angle, heights, districts, crossings = []) {
    const tracks = [], stops = []
    let from = 'central'
    const prefix = style + '_'
    const coastal = source === seasideLine
    const underground = source === cavernLine || source === newYorkLine
    const steps = coastal ? source.span / 60 : source === distanceLine ? 10 : 6
    const point = (s, lateral, h) => [
      Math.round(s * Math.cos(angle) - lateral * Math.sin(angle)),
      Math.round(s * Math.sin(angle) + lateral * Math.cos(angle)), h,
    ]
    for (let leg = 0; leg < source.calls.length / 2; leg++) {
      const [left, right] = districts[leg]
      const start = tracks.length
      for (let k = 1; k <= steps; k++) {
        const u = k / steps, smooth = Math.max(0, Math.min(1, (u - .16) / .68))
        const s = (leg + u) * source.span
        const h = coastal ? railHeight(Math.round(s)) : heights[leg] +
          Math.round((heights[leg + 1] - heights[leg]) * smooth ** 2 * (3 - 2 * smooth))
        const offset = Math.sin(Math.PI * smooth) ** 2 * (leg % 2 ? -1 : 1) * source.span * .048
        const id = prefix + tracks.length
        const node = { id, at: point(s * metres, offset, h) }
        if (k === steps) node.station = source.stations[source.calls[leg + 1]]
        file.nodes.push(node)
        const track = { id, from, to: id, left, right }
        if (underground || crossings.includes('-' + id)) track.structure = 'tunnel'
        if (crossings.includes(id) || coastal && inlet(s - 30)) track.structure = 'bridge'
        file.tracks.push(track)
        tracks.push(id)
        from = id
      }
      stops.push(start)
    }
    file.atlas.lines.push({ name: source.name, style, tracks })
    if (source !== valleyLine) return
    // Millbrook diverges from and rejoins the Pine Hollow service.
    const alternate = tracks.slice()
    const first = stops[1] + 1, last = stops[3] - 2
    for (let i = first; i <= last; i++) {
      const id = 'mill_' + i, t = file.tracks[i]
      if (i < last) {
        const s = source.span * (i + 1) / steps
        const at = point(s * metres, -175 * Math.sin(Math.PI * (i - first + 1) / (last - first)) ** 2, file.nodes[i + 1].at[2])
        const node = { id, at }
        if (i === stops[2] - 1) node.station = source.stations[3]
        file.nodes.push(node)
      }
      file.tracks.push({ ...t, id, from: i === first ? t.from : alternate[i - 1], to: i === last ? t.to : id, left: 'cropland' })
      alternate[i] = id
    }
    file.atlas.lines.push({ name: source.name + ' · Millbrook', style, tracks: alternate })
  }
  line(valleyLine, 'express', 1.35, [0, 15, 30, 9, 0],
    [['city', 'meadow'], ['woodland', 'hill'], ['woodland', 'hill'], ['cropland', 'beach']],
    ['express_1', '-express_8', 'express_14', 'express_15', 'express_19'])
  line(distanceLine, 'pacific', 2.38, [0, 42, 6, 90, 4],
    [['city', 'cropland'], ['woodland', 'hill'], ['mountain', 'hill'], ['hill', 'open water']],
    ['pacific_14', '-pacific_24', '-pacific_25'])
  line(seasideLine, 'coast', .15, [], [['city', 'beach'], ['hill', 'beach'], ['meadow', 'beach'], ['city', 'beach']])
  line(metroLine, 'metro', -.53, [0, -10, 0, 5, 4],
    [['city', 'city'], ['city', 'city'], ['city', 'meadow'], ['meadow', 'city']],
    ['-metro_2', '-metro_3', 'metro_14', 'metro_15'])
  line(skyrailLine, 'mono', .73, [0, 13, 19, 12, 24],
    [['city', 'city'], ['city', 'meadow'], ['open water', 'city'], ['city', 'city']])
  line(cavernLine, 'tube', -1.34, [0, -18, -23, -32, -39], Array(4).fill(['hill', 'city']))
  line(newYorkLine, 'gotham', -2.45, [0, -13, -18, -23, -19], Array(4).fill(['city', 'city']))
  return selectLine(file, 0)
}

export function starter() {
  const nodes = [{ id: 'a', station: 'Sprunki Central', at: [0, 0, 0] }, { id: 'b', at: [300, 0, 0] }]
  return selectLine({ format: 'rail-route', version: '0.1', seed: 4472, nodes,
    tracks: [{ id: 'ab', from: 'a', to: 'b', left: 'city', right: 'meadow' }],
    atlas: { lines: [{ name: 'New railway', style: 'electric', tracks: ['ab'] }] } }, 0)
}

// Check every itinerary before accepting an edit to a shared junction.
// Only the bounded, known catalogue fields have behaviour in this game.
export function project(text) {
  const run = readRoute(text)
  const file = run.file
  if (!file.atlas) {
    file.atlas = { active: 0, lines: [{ name: file.name, style: run.style, tracks: file.journey.tracks }] }
  }
  const { active, lines, mode } = file.atlas
  if (mode !== undefined && mode !== 'budget' && mode !== 'creative') throw Error('Invalid build mode.')
  if (mode === 'budget' && price(file) > budget) throw Error('Over budget. Shorten the route or use Creative.')
  if (!Array.isArray(lines) || lines.length > 24 || !Number.isInteger(active) || !lines[active])
    throw Error('Invalid line catalogue.')
  for (const line of lines) {
    if (!vehicles.includes(line?.style)) throw Error('Unknown train.')
    readRoute(JSON.stringify({ ...file, name: line.name, journey: journey(line.style, line.tracks) }))
  }
  if (JSON.stringify(lines[active].tracks) !== JSON.stringify(file.journey.tracks))
    throw Error('Selected line and journey disagree.')
  // Editing always starts the chosen service at its first stop.
  return selectLine(file, active)
}

export function price(file) {
  const points = new Map(file.nodes.map(n => [n.id, n.at]))
  let total = 0
  for (const t of file.tracks) {
    const a = points.get(t.from), b = points.get(t.to)
    const rise = Math.abs(b[2] - a[2])
    total += Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], rise) *
      (t.structure === 'tunnel' ? 12 : t.structure === 'bridge' ? 8 : 3) + rise * 20)
  }
  return total + file.nodes.filter(n => n.station).length * 750
}

export function drawTrack(file, at, after, join) {
  const line = file.atlas.lines[file.atlas.active]
  const tracks = new Map(file.tracks.map(t => [t.id, t]))
  const t = tracks.get(line.tracks[after])
  const ids = new Set([...tracks.keys(), ...file.nodes.map(n => n.id)])
  let serial = 1
  while (ids.has('p' + serial)) serial++
  const id = 'p' + serial
  if (!join) file.nodes.push({ id, at })
  if (after === line.tracks.length - 1) {
    file.tracks.push({ id, from: t.to, to: join ?? id, left: t.left, right: t.right })
    line.tracks.push(id)
  } else {
    const next = tracks.get(line.tracks[after + 1])
    file.tracks.push({ ...next, id, from: id })
    next.to = id
    for (const l of file.atlas.lines)
      l.tracks = l.tracks.flatMap(key => key === next.id ? [key, id] : [key])
  }
  return selectLine(file, file.atlas.active)
}

// Preserve old shared rails if another itinerary still uses them.
export function removePoint(file, index) {
  const active = file.atlas.lines[file.atlas.active]
  const tracks = new Map(file.tracks.map(t => [t.id, t]))
  if (active.tracks.length < 2) throw Error('Keep at least one section.')
  const before = tracks.get(active.tracks[index - 1]), after = tracks.get(active.tracks[index])
  if (before && after) {
    if (file.atlas.lines.some(l => l !== active && l.tracks.includes(before.id)))
      throw Error('This point is on a shared section.')
    before.to = after.to
  }
  const [id] = active.tracks.splice(after ? index : index - 1, 1)
  if (!file.atlas.lines.some(l => l.tracks.includes(id))) file.tracks = file.tracks.filter(t => t.id !== id)
  const used = new Set(file.tracks.flatMap(t => [t.from, t.to]))
  file.nodes = file.nodes.filter(n => used.has(n.id))
  return selectLine(file, file.atlas.active)
}

export function branch(file, start, at) {
  const origin = file.nodes.find(n => n.id === start)
  const style = file.atlas.lines[file.atlas.active].style
  const number = file.atlas.lines.length + 1
  const ids = new Set([...file.nodes, ...file.tracks].map(item => item.id))
  let id = 'branch' + number
  while (ids.has(id)) id += '_'
  file.nodes.push({ id, at: [at[0], at[1], origin.at[2]] })
  file.tracks.push({ id, from: start, to: id, left: 'meadow', right: 'meadow' })
  file.atlas.lines.push({ name: 'Branch ' + number, style, tracks: [id] })
  return selectLine(file, number - 1)
}
