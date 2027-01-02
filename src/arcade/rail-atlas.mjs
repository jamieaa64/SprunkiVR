// A project is a rail-route 0.1 graph with one active journey. The optional
// atlas catalogue is an index into the SAME tracks, including shared trunks.
import standard from './rail-standard.rail.json' with { type: 'json' }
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
  return structuredClone(standard)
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
