import { motion, launch, flight, moving } from '../physics.mjs'
import { attractions, prices, day, landSales, district, neighbourhood } from './districts.mjs'
import { cast } from '../characters/catalog.mjs'
// Simulation uses one-metre squares. A vehicle's target is always an adjacent
// square of the right kind. Dead ends reverse and isolated vehicles wait.
export const cols = 13,
  rows = 11
export const types = ['home', 'shop', 'park', 'road', 'track', 'fountain', 'wheel']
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
const zone = (t) => t === 'home' || t === 'shop' || Object.hasOwn(attractions, t)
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
  let money = 135,
    land = 0,
    clock = 0,
    tax = 0,
    grant = 0,
    reason = ''
  const level = (i) => district(col(i), row(i))
  const owned = (i) => valid(i) && level(i) <= land
  const restored =
    saved &&
    (saved.version === 1 || saved.version === 2) &&
    Array.isArray(saved.plots) &&
    saved.plots.length === cells.length
  if (
    restored &&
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
    if (saved.version === 2) {
      if (Number.isInteger(saved.money) && saved.money >= 0 && saved.money <= 999999) money = saved.money
      if (Number.isInteger(saved.land) && saved.land >= 0 && saved.land <= landSales.length)
        land = saved.land
      if (Number.isFinite(saved.clock) && saved.clock >= 0 && saved.clock < day) clock = saved.clock
      if (Number.isFinite(saved.arrival) && saved.arrival >= 0 && saved.arrival < 5)
        arrival = saved.arrival
    } else land = landSales.length
    for (const [i, c] of cells.entries()) if (c.type) land = Math.max(land, level(i))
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
    z: i % 2 ? 5 : 7,
    goal: -1,
    work: false,
    walking: false,
    gesture: '',
    gestureDuration: 0,
    progress: 0,
    home: -1,
    job: -1,
    play: -1,
    offset: ((i % 3) - 1) * 0.26,
    visit: i % 3,
    wait: 0,
    route: [],
    held: false,
    motion: motion(),
  }))
  const distance = (a, b) => Math.hypot(col(a) - col(b), row(a) - row(b))
  let stats
  function plan() {
    stats = neighbourhood(cells, people, distance)
    for (const [i, entry] of stats.roster.entries()) {
      const w = workers[i]
      if (!w.work && (w.home !== entry.home || w.job !== entry.job || w.play !== entry.play)) w.goal = -1
      Object.assign(w, entry)
    }
  }
  plan()
  function expand() {
    const sale = landSales[land]
    if (!sale) return false
    if (people < sale.people) {
      reason = 'Reach ' + sale.people + ' Sprunkis first'
      return false
    }
    if (money < sale.price) {
      reason = 'Save ' + (sale.price - money) + ' more coins'
      return false
    }
    money -= sale.price
    land++
    return true
  }
  function paint(i, tool) {
    reason = ''
    if (!valid(i)) return false
    if (!owned(i)) {
      reason = 'Buy more space with Land'
      return false
    }
    const type = cells[i].type
    const vehicleTool = tool === 'train' || tool === 'car'
    if (!vehicleTool && tool !== 'erase' && !types.includes(tool)) return false
    if (vehicleTool) {
      if (
        type !== (tool === 'train' ? 'track' : 'road') ||
        units.length >= 12 ||
        units.some((v) => v.at === i || v.to === i)
      ) {
        reason = 'Pick a free ' + (tool === 'train' ? 'rail' : 'road') + ' · 12 vehicles max'
        return false
      }
    } else {
      if (type === tool || (!type && tool === 'erase')) return false
      if (type && tool !== 'erase') {
        reason = 'Erase the old tile first'
        return false
      }
    }
    const price = tool === 'erase' ? 0 : prices[tool]
    if (money < price) {
      reason = 'Save ' + (price - money) + ' more coins'
      return false
    }
    money -= price
    if (vehicleTool) {
      units.push(vehicle(type, i))
      return true
    }
    cells[i] = newCell(tool === 'erase' ? '' : tool)
    for (let k = units.length - 1; k >= 0; k--) {
      const v = units[k]
      if (v.at === i) units.splice(k, 1)
      else if (v.to === i) {
        v.to = v.at
        v.fraction = 0
      }
    }
    for (const w of workers) {
      if (w.goal === i) {
        w.goal = -1
        w.work = false
      }
      w.route = []
    }
    plan()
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
  // These visual reactions run alongside the existing routes and tax clock.
  function react(w, gesture, seconds) {
    w.gesture = gesture
    w.gestureDuration = seconds
    w.progress = 0
  }
  // Walk along plot edges and make the last stretch to the doorway.
  function visit(w, i, building) {
    if (building) w.gesture = ''
    w.goal = i
    w.work = building
    w.wait = 0
    const x = col(i) + (building ? 0 : w.offset),
      z = row(i) + 0.46
    const lane = Math.floor(w.x) + 0.5
    w.route = [
      { x: lane, z: w.z },
      { x: lane, z },
      { x, z },
    ]
  }
  function interrupt(w) {
    w.goal = -1
    w.route = []
    w.work = w.walking = false
    w.gesture = ''
    w.progress = 0
  }
  const bounds = { left: -0.23, right: cols - 0.77, back: -0.23, front: rows - 0.77 }
  function pick(i) {
    const w = workers[i]
    if (!w || i >= people || w.held) return false
    interrupt(w)
    w.held = true
    launch(w.motion, Math.max(0.88, w.motion.height))
    return true
  }
  function hold(i, x, z, height) {
    const w = workers[i]
    if (!w?.held) return
    w.x = Math.max(bounds.left, Math.min(bounds.right, x))
    w.z = Math.max(bounds.back, Math.min(bounds.front, z))
    w.motion.height = Math.max(0.6, Math.min(4, height))
  }
  function drop(i, velocity) {
    const w = workers[i]
    if (!w?.held) return
    w.held = false
    launch(w.motion, w.motion.height, velocity)
  }
  function step(dt) {
    units.forEach((v) => drive(v, dt))
    tax = grant = 0
    clock += dt
    if (clock >= day) {
      clock -= day
      tax = stats.income
      // An empty town always has a way to restart the economy.
      if (!tax) {
        const starter = (stats.beds ? 0 : prices.home) + (stats.jobs ? 0 : prices.shop)
        grant = Math.max(0, starter - money)
      }
      money = Math.min(999999, money + tax + grant)
    }
    if (people < Math.min(cast.length, stats.capacity)) {
      arrival += dt
      if (arrival >= 5 / (1 + 0.15 * Math.min(5, stats.upgrades.size))) {
        react(workers[people], 'wave', 2.1)
        people++
        arrival = 0
        plan()
      }
    } else arrival = 0

    const available = [],
      done = []
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i]
      if (zone(c.type) && c.progress < 1 && !workers.some((w) => w.work && w.goal === i))
        available.push(i)
    }
    for (let i = 0; i < people; i++) {
      const w = workers[i]
      if (w.held) continue
      if (moving(w.motion)) {
        flight(w.motion, w, dt, bounds)
        if (!moving(w.motion)) {
          const at = index(Math.round(w.x), Math.round(w.z))
          if (zone(cells[at]?.type)) w.z = row(at) + 0.46
        }
        continue
      }
      if (w.gesture) {
        w.progress = Math.min(1, w.progress + dt / w.gestureDuration)
        if (w.progress === 1) w.gesture = ''
      }
      if (!w.work && available.length) visit(w, available.shift(), true)
      else if (w.goal < 0) {
        const dest = [w.job, w.play, w.home][w.visit++ % 3]
        visit(w, dest >= 0 ? dest : index(3 + ((i * 7 + w.visit) % 7), 3 + ((i + w.visit) % 5)), false)
      }
      if (!w.route.length && !w.wait) visit(w, w.goal, w.work)
      const dest = w.route[0]
      w.walking = !!dest
      if (dest) {
        const dx = dest.x - w.x,
          dz = dest.z - w.z
        const speed = w.work ? 2.65 : 1.06 + (i % 4) * 0.105
        const d = Math.hypot(dx, dz)
        if (d <= speed * dt) {
          w.x = dest.x
          w.z = dest.z
          w.route.shift()
          if (!w.route.length) {
            w.wait = 1.2 + (i % 4) * 0.25
            if (!w.work) {
              if (w.goal === w.play) react(w, 'dance', w.wait)
              else if (w.goal === w.home) react(w, 'wave', w.wait)
              else if (w.goal === w.job) react(w, 'clap', w.wait)
            }
          }
        } else {
          w.x += dx * speed * dt
          w.z += dz * speed * dt
        }
      } else if (w.work) {
        const plot = cells[w.goal]
        plot.progress = Math.min(1, plot.progress + dt / 4.2)
        if (plot.progress === 1) {
          done.push(w.goal)
          interrupt(w)
          react(w, 'cheer', 1.8)
          plan()
        }
      } else if ((w.wait -= dt) <= 0) w.goal = -1
    }
    return done
  }
  return {
    cells,
    units,
    workers,
    paint,
    owned,
    expand,
    pick,
    hold,
    drop,
    get land() {
      return land
    },
    get sale() {
      return landSales[land]
    },
    get money() {
      return money
    },
    get tax() {
      return tax
    },
    get grant() {
      return grant
    },
    get stats() {
      return stats
    },
    get reason() {
      return reason
    },
    get payday() {
      return Math.ceil(day - clock)
    },
    step,
    travel,
    get people() {
      return people
    },
    save: () => ({
      version: 2,
      money,
      land,
      clock,
      arrival,
      plots: cells,
      units: units.map(({ kind, at }) => ({ kind, at })),
      people,
    }),
  }
}
