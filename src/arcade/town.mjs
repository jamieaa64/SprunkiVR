import { cast } from '../characters/catalog.mjs'
// Simulation uses one-metre squares. A vehicle's target is always an adjacent
// square of the right kind. Dead ends reverse and isolated vehicles wait.
export const cols = 13,
  rows = 11
export const types = ['home', 'shop', 'park', 'road', 'track']
export const index = (x, z) => (x < 0 || z < 0 || x >= cols || z >= rows ? -1 : z * cols + x)
export const col = (i) => i % cols
export const row = (i) => Math.floor(i / cols)
export const neighbors = (i) =>
  [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ].map(([x, z]) => index(col(i) + x, row(i) + z))
const zone = (t) => t === 'home' || t === 'shop' || t === 'park'
const newCell = (type = '', progress = 0) => ({ type, progress })
function vehicle(kind, at) {
  return { kind, at, to: at, prev: -1, fraction: 0, turn: 0 }
}
export function town(saved) {
  const cells = Array.from({ length: rows * cols }, () => newCell())
  const units = []
  let people = 3,
    arrival = 0
  const valid = (i) => Number.isInteger(i) && i >= 0 && i < cells.length
  if (
    saved?.version === 1 &&
    Array.isArray(saved.plots) &&
    saved.plots.length === cells.length &&
    saved.plots.every(
      (c) =>
        c &&
        [...types, ''].includes(c.type) &&
        Number.isFinite(c.progress) &&
        c.progress >= 0 &&
        c.progress <= 1,
    )
  ) {
    saved.plots.forEach((c, i) => (cells[i] = newCell(c.type, c.progress)))
    if (Array.isArray(saved.units))
      for (const v of saved.units.slice(0, 12)) {
        if (valid(v?.at) && ['road', 'track'].includes(v.kind) && cells[v.at].type === v.kind)
          units.push(vehicle(v.kind, v.at))
      }
    if (Number.isInteger(saved.people)) people = Math.min(cast.length, Math.max(3, saved.people))
  } else {
    for (let z = 1; z <= 9; z++)
      for (let x = 1; x <= 11; x++)
        if (x === 1 || x === 11 || z === 1 || z === 9) cells[index(x, z)] = newCell('track')
    for (let x = 2; x <= 10; x++) cells[index(x, 5)] = newCell('road')
    for (const [x, z, t] of [
      [4, 4, 'home'],
      [5, 4, 'shop'],
      [6, 4, 'park'],
      [8, 6, 'home'],
      [9, 6, 'shop'],
      [4, 6, 'home'],
    ])
      cells[index(x, z)] = newCell(t, 1)
    units.push(vehicle('track', index(2, 9)), vehicle('road', index(4, 5)))
  }
  const workers = Array.from({ length: cast.length }, (_, i) => ({
    x: 4 + (i % 5),
    z: i % 2 ? 5 : 6,
    goal: -1,
    work: false,
    walking: false,
  }))
  function paint(i, tool) {
    if (!valid(i)) return false
    const type = cells[i].type
    if (tool === 'train' || tool === 'car') {
      if (
        type !== (tool === 'train' ? 'track' : 'road') ||
        units.length >= 12 ||
        units.some((v) => v.at === i || v.to === i)
      )
        return false
      units.push(vehicle(type, i))
      return true
    }
    if (tool !== 'erase' && !types.includes(tool)) return false
    if (type === tool || (!type && tool === 'erase')) return false
    // Painting a zone never destroys a route or a completed building by accident.
    if (type && tool !== 'erase') return false
    cells[i] = newCell(tool === 'erase' ? '' : tool)
    for (let k = units.length - 1; k >= 0; k--) {
      const v = units[k]
      if (v.at === i) units.splice(k, 1)
      else if (v.to === i) {
        v.to = v.at
        v.fraction = 0
      }
    }
    for (const w of workers) if (w.goal === i) w.goal = -1
    return true
  }
  // Sample a quarter circle through a bend instead of snapping through its centre.
  function travel(v) {
    const a = v.fraction < 0.5 ? v.at : v.to
    const adj = neighbors(a).filter((j) => cells[j]?.type === v.kind)
    const dx = col(v.to) - col(v.at),
      dz = row(v.to) - row(v.at)
    if (
      v.at !== v.to &&
      adj.length === 2 &&
      col(adj[0]) !== col(adj[1]) &&
      row(adj[0]) !== row(adj[1])
    ) {
      const to = v.fraction < 0.5 ? v.to : adj.find((j) => j !== v.at)
      const from = adj.find((j) => j !== to)
      const ax = col(from) - col(a),
        az = row(from) - row(a),
        bx = col(to) - col(a),
        bz = row(to) - row(a)
      const angle = ((v.fraction + 0.5) % 1) * Math.PI * 0.5
      const u = Math.sin(angle),
        w = Math.cos(angle)
      return {
        x: col(a) + 0.5 * (ax * (1 - u) + bx * (1 - w)),
        z: row(a) + 0.5 * (az * (1 - u) + bz * (1 - w)),
        dx: bx * u - ax * w,
        dz: bz * u - az * w,
      }
    }
    return { x: col(v.at) + dx * v.fraction, z: row(v.at) + dz * v.fraction, dx, dz }
  }
  function drive(v, dt) {
    if (v.at !== v.to) {
      v.fraction += dt * (v.kind === 'track' ? 1.24 : 0.98)
      if (v.fraction >= 1) {
        v.prev = v.at
        v.at = v.to
        v.fraction -= 1
      }
    }
    if (v.to === v.at) {
      const next = neighbors(v.at).filter((j) => cells[j]?.type === v.kind)
      if (!next.length) return
      const routes = next.length === 1 ? next : next.filter((j) => j !== v.prev)
      v.to = routes[v.turn++ % routes.length]
    }
  }
  let tick = 0
  function step(dt) {
    units.forEach((v) => drive(v, dt))
    const available = []
    let capacity = 3
    for (const [i, c] of cells.entries()) {
      if (!zone(c.type)) continue
      if (c.progress < 1) {
        if (!workers.some((w) => w.goal === i && w.work)) available.push(i)
      } else capacity += c.type === 'home' ? 2 : 1
    }
    arrival += dt
    if (arrival > 5 && people < Math.min(cast.length, capacity)) {
      people++
      arrival = 0
    }
    const done = []
    for (let i = 0; i < people; i++) {
      const w = workers[i]
      if (w.goal < 0 || (!w.work && available.length)) {
        w.work = available.length > 0
        w.goal = w.work
          ? available.shift()
          : index(1 + ((i * 7 + tick * 3) % 11), 1 + ((i * 3 + tick * 5) % 9))
        tick++
      }
      const x = col(w.goal) - w.x,
        z = row(w.goal) - w.z + (w.work ? 0.38 : 0)
      const d = Math.hypot(x, z)
      w.walking = d > 0.06
      if (w.walking) {
        const t = Math.min(1, (dt * (w.work ? 2 : 0.64)) / d)
        w.x += x * t
        w.z += z * t
      } else if (w.work) {
        const plot = cells[w.goal]
        plot.progress = Math.min(1, plot.progress + dt / 3.2)
        if (plot.progress === 1) {
          done.push(w.goal)
          w.goal = -1
          w.work = false
        }
      } else w.goal = -1
    }
    return done
  }
  return {
    cells,
    units,
    workers,
    paint,
    step,
    travel,
    get people() {
      return people
    },
    save: () => ({
      version: 1,
      plots: cells,
      units: units.map(({ kind, at }) => ({ kind, at })),
      people,
    }),
  }
}
