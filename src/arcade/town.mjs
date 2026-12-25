import { cityGestures } from '../characters/actions/social.mjs'
import { elevated, engine, grade, junction, profile, railType, railTypes } from './railway.mjs'
import { transit } from './city-transit.mjs'
import { arrivalGesture, happiness, nextStop, setPersonalities } from './resident-life.mjs'
import { cityGoals } from './city-goals.mjs'
import { motion, launch, flight, moving } from '../physics.mjs'
import {
  attractions,
  prices,
  day,
  landSales,
  districts,
  district,
  neighbourhood,
  cols,
  rows,
} from './districts.mjs'
import { cast } from '../characters/catalog.mjs'
// Simulation uses one-metre squares. A vehicle's target is always an adjacent
// square of the right kind. Dead ends reverse and isolated vehicles wait.
export { cols, rows }
export const types = [
  'home',
  'shop',
  'park',
  'road',
  'track',
  'fountain',
  'wheel',
  'carousel',
  'pond',
  'observatory',
  'station',
  'pizza',
]
export const cupcakePrice = 2
export const area = cols * rows
export const index = (x, z) => {
  const d = district(x, z)
  if (d < 0) return -1
  return d * area + (z - districts[d][1] * rows) * cols + x - districts[d][0] * cols
}
export const col = (i) => (i % cols) + districts[Math.floor(i / area)][0] * cols
export const row = (i) => Math.floor((i % area) / cols) + districts[Math.floor(i / area)][1] * rows
export const neighbors = (i) =>
  [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ].map(([x, z]) => index(col(i) + x, row(i) + z))
const zone = (t) =>
  t === 'home' || t === 'shop' || t === 'pizza' || t === 'station' || Object.hasOwn(attractions, t)
function newCell(type = '', progress = 0, rail = 'track') {
  return type === 'track' && railType(rail) !== 'track'
    ? { type, progress, rail }
    : { type, progress }
}
function vehicle(kind, at, style = 'steam') {
  return {
    kind, at, to: at, prev: -1, fraction: 0, turn: 0, dwell: 0, history: [],
    style: engine(style)[0], signal: '', backward: false, stopped: false,
    doors: false, lights: true, slow: false, turnaround: 0, platform: -1,
  }
}
/** @param {string | string[]} [pack] Bank name or ordered character IDs for a custom town. */
export function town(saved, pack = 'sprunki') {
  const cells = Array.from({ length: area * districts.length }, () => newCell())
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
  const level = (i) => Math.floor(i / area)
  const owned = (i) => valid(i) && level(i) <= land
  const restored =
    saved &&
    [1, 2, 3].includes(saved.version) &&
    Array.isArray(saved.plots) &&
    [area, cells.length].includes(saved.plots.length)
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
    saved.plots.forEach((c, i) => (cells[i] = newCell(c.type, c.progress, c.rail)))
    if (saved.version >= 2) {
      if (Number.isInteger(saved.money) && saved.money >= 0 && saved.money <= 999999)
        money = saved.money
      if (Number.isInteger(saved.land) && saved.land >= 0 && saved.land <= landSales.length)
        land = saved.land
      if (Number.isFinite(saved.clock) && saved.clock >= 0 && saved.clock < day) clock = saved.clock
      if (Number.isFinite(saved.arrival) && saved.arrival >= 0 && saved.arrival < 5)
        arrival = saved.arrival
    } else land = 0
    for (const [i, c] of cells.entries()) if (c.type) land = Math.max(land, level(i))
    if (Array.isArray(saved.units))
      for (const v of saved.units.slice(0, 12)) {
        if (valid(v?.at) && ['road', 'track'].includes(v.kind) && cells[v.at].type === v.kind)
          units.push(vehicle(v.kind, v.at, v.style))
      }
    if (Number.isInteger(saved.people)) people = Math.min(cast.length, Math.max(3, saved.people))
  } else {
    for (let z = 1; z <= 9; z++)
      for (let x = 1; x <= 11; x++)
        if (x === 1 || x === 11 || z === 1 || z === 9) cells[index(x, z)] = newCell('track')
    for (let z = 3; z <= 7; z++) cells[index(11, z)] = newCell('track', 0, 'bridge')
    for (let x = 3; x <= 5; x++) cells[index(x, 1)] = newCell('track', 0, 'tunnel')
    for (let x = 2; x <= 10; x++) cells[index(x, 5)] = newCell('road')
    for (const [x, z, t] of [
      [4, 4, 'home'],
      [5, 4, 'shop'],
      [6, 4, 'park'],
      [8, 6, 'home'],
      [9, 6, 'shop'],
      [4, 6, 'home'],
      [3, 6, 'pizza'],
      [8, 2, 'station'],
      [6, 8, 'station'],
    ])
      cells[index(x, z)] = newCell(t, 1)
    units.push(vehicle('track', index(2, 9)), vehicle('road', index(4, 5)))
  }
  let earned =
    Number.isInteger(saved?.earned) && saved.earned >= 0 && saved.earned <= 63 ? saved.earned : 0
  const construction = new Set()
  cells.forEach((c, i) => {
    if (zone(c.type) && c.progress < 1) construction.add(i)
  })
  const preferences = Array.from({ length: cast.length }, (_, i) => {
    const h = saved?.homes?.[i]
    return valid(h) && cells[h].type === 'home' ? h : -1
  })
  const options = {
    mixed: saved?.mixed === true,
    info: ['Off', 'On', 'Hover'].includes(saved?.info) ? saved.info : 'Hover',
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
    visit: 0,
    wait: 0,
    route: [],
    held: false,
    ride: null,
    rideTime: 0,
    seat: 0,
    queue: -1,
    transitDelay: i < 2 ? 0 : 6 + i,
    boarding: 0,
    disembark: 0,
    exitSpot: null,
    friend: -1,
    favoriteJob: '',
    favoriteFun: '',
    happiness: 0,
    activity: '',
    routine: 'early',
    arrivals: 0,
    face: 0,
    motion: motion(),
  }))
  setPersonalities(workers, pack, options.mixed)
  const slopes = new Uint8Array(cells.length)
  function refreshSlope(i) {
    if (i >= 0) slopes[i] = elevated(cells[i]) ? profile(cells, neighbors(i)) : 0
  }
  cells.forEach((_, i) => refreshSlope(i))
  function refreshLine(i) {
    refreshSlope(i)
    neighbors(i).forEach(refreshSlope)
  }
  const trains = transit({ cells, units, workers, neighbors, col, row, visit, interrupt, react })
  trains.rebuild()
  const distance = (a, b) => Math.hypot(col(a) - col(b), row(a) - row(b))
  let stats
  /** @type {ReturnType<typeof cityGoals> | undefined} */
  let goals
  function awards() {
    return (goals ??= cityGoals({ stats, people, land }, earned))
  }
  function tidyReward(roll = Math.random()) {
    const reward = Math.min(999999 - money, roll < 0.05 ? 3 : roll < 0.45 ? 2 : 1)
    money += reward
    return reward
  }
  function claim(id) {
    const all = awards()
    const i = all.findIndex((g) => g.id === id)
    if (i < 0 || !all[i].ready) return 0
    const prize = Math.min(999999 - money, all[i].reward)
    if (!prize) return 0
    earned |= 1 << i
    money += prize
    goals = undefined
    return prize
  }
  function plan() {
    goals = undefined
    stats = neighbourhood(cells, people, distance, preferences, workers)
    for (const [i, entry] of stats.roster.entries()) {
      if (preferences[i] !== entry.home) preferences[i] = -1
      const w = workers[i]
      if (
        !w.work &&
        w.queue < 0 &&
        (w.home !== entry.home || w.job !== entry.job || w.play !== entry.play)
      )
        w.goal = -1
      Object.assign(w, entry)
      w.happiness = happiness(w, cells)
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
    goals = undefined
    land++
    return true
  }
  function paint(i, tool, style = 'steam') {
    reason = ''
    if (!valid(i)) return false
    if (!owned(i)) {
      reason = 'Buy more space with Land'
      return false
    }
    const type = cells[i].type
    const rail = railTypes.includes(tool)
    const refit = rail && type === 'track'
    if (refit && (cells[i].rail ?? 'track') === tool) return false
    const vehicleTool = tool === 'train' || tool === 'car'
    if (!rail && !vehicleTool && tool !== 'erase' && !types.includes(tool)) return false
    if (vehicleTool) {
      if (
        type !== (tool === 'train' ? 'track' : 'road') ||
        units.length >= 12 ||
        units.some((v) => v.at === i || v.to === i)
      ) {
        reason = 'Pick a free ' + (tool === 'train' ? 'rail' : 'road') + ' · 12 vehicles max'
        return false
      }
    } else if (!refit) {
      if (type === tool || (!type && tool === 'erase')) return false
      if (type && tool !== 'erase') {
        reason = 'Erase the old tile first'
        return false
      }
    }
    if (tool === 'station' && trains.platformSide(i) < 0) {
      reason = 'Place a station beside a rail'
      return false
    }
    const price = tool === 'erase' ? 0 : prices[tool] - (refit ? prices.track : 0)
    if (money < price) {
      reason = 'Save ' + (price - money) + ' more coins'
      return false
    }
    money -= price
    if (refit) {
      cells[i] = newCell('track', 0, tool)
      refreshLine(i)
      return true
    }
    if (vehicleTool) {
      units.push(vehicle(type, i, style))
      if (tool === 'train') trains.rebuild()
      return true
    }
    // Resolve the Jobs tool once. Never reinterpret bakeries or offices in old saves.
    const pizzeria = tool === 'shop' && (col(i) + row(i)) % 3 === 0
    cells[i] = rail ? newCell('track', 0, tool) : newCell(tool === 'erase' ? '' : pizzeria ? 'pizza' : tool)
    if (zone(tool)) construction.add(i)
    else construction.delete(i)
    for (let k = units.length - 1; k >= 0; k--) {
      const v = units[k]
      if (v.history.includes(i)) v.history = []
      if (v.at === i) {
        for (const w of workers) if (w.ride === v) trains.leave(w)
        units.splice(k, 1)
      } else if (v.to === i) {
        v.to = v.at
        v.fraction = 0
      }
    }
    trains.checkVisitors()
    if (rail || type === 'track') refreshLine(i)
    if (rail || type === 'track' || type === 'station') trains.rebuild()
    // Roads and rails do not change home, job or leisure assignments.
    if (!zone(type) && !zone(tool)) return true
    for (const w of workers) {
      if (w.queue >= 0) continue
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
    if (v.at === v.to && v.history.length)
      return { x: col(v.at), z: row(v.at), dx: col(v.at) - col(v.history[0]), dz: row(v.at) - row(v.history[0]) }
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
  function heightAt(x, z) {
    const a = Math.round(x), b = Math.round(z)
    const i = index(a, b)
    if (!elevated(cells[i])) return 0
    return grade(slopes[i], x - a, z - b)
  }

  function drive(v, dt) {
    if (trains.exchange(v, dt) || v.stopped || v.doors) return
    if (v.turnaround > 0) {
      v.turnaround -= dt
      return
    }
    const distance = dt * (v.kind === 'track' ? (v.slow ? 0.58 : 1.24) : 0.98)
    // Roll the same path backwards under the wheels. Never spin the cab or
    // swap the engine with a passenger when the direction button changes.
    if (v.backward && (v.at !== v.to || v.history.length)) {
      v.fraction -= distance
      if (v.fraction >= 0) return
      const tail = v.history.at(-1) ?? v.at
      const front = v.history.at(-2) ?? (v.history.length ? v.at : v.to)
      const adjacent = neighbors(tail)
      const routes = adjacent.filter((j) => j !== front && cells[j]?.type === 'track')
      if (v.at !== v.to) trains.arrive(v)
      // The last coach has reached the buffer. Pull away with everyone
      // still on board instead of swallowing a carriage at each square.
      if (!v.history.length || (!routes.length && v.at !== v.to && v.history.length === 2)) {
        v.backward = false
        v.fraction = 0
        v.turnaround = 0.4
        return
      }
      v.to = v.at
      v.at = v.history.shift()
      v.prev = v.history[0] ?? -1
      v.fraction += 1
      if (routes.length) v.history.push(junction(v, adjacent, front, routes))
      return
    }
    if (v.at !== v.to) {
      v.fraction += distance
      if (v.fraction >= 1) {
        v.history.unshift(v.at)
        v.history.length = Math.min(v.history.length, 2)
        v.prev = v.at
        v.at = v.to
        v.fraction -= 1
        if (v.kind === 'track') trains.arrive(v)
      }
    }
    if (v.to === v.at) {
      const adjacent = neighbors(v.at)
      const next = adjacent.filter((j) => cells[j]?.type === v.kind)
      if (!next.length) return
      const routes = next.length === 1 ? next : next.filter((j) => j !== v.prev)
      if (v.kind === 'track' && next.length === 1 && next[0] === v.prev && v.history.length) {
        v.backward = true
        v.turnaround = 0.4
        v.fraction = 0
        return
      }
      v.to = junction(v, adjacent, v.prev, routes)
      // Populate the coaches immediately when loading a train on a continuous track.
      if (v.kind === 'track' && !v.history.length) {
        let front = v.to,
          at = v.at
        for (let n = 0; n < 2; n++) {
          const last = neighbors(at).find((i) => i !== front && cells[i]?.type === 'track')
          if (last === undefined) break
          v.history.push(last)
          front = at
          at = last
        }
      }
    }
  }
  // These visual reactions run alongside the existing routes and tax clock.
  function react(w, gesture, seconds) {
    w.face = 0
    w.gesture = gesture
    w.gestureDuration = seconds
    w.progress = 0
  }
  // Walk along plot edges and make the last stretch to the doorway.
  function visit(w, i, building) {
    if (building) {
      w.gesture = ''
      w.activity = 'Building'
    }
    w.goal = i
    w.work = building
    w.wait = 0
    const x = col(i) + (building ? 0 : w.offset),
      z = row(i) + 0.46
    const lane = Math.floor(w.x) + 0.5
    // A pair of unlocked edge districts can surround a locked corner.
    const across = owned(index(Math.round(w.x), row(i)))
    w.route = [
      { x: lane, z: w.z },
      ...(across
        ? [{ x: lane, z }]
        : [
            { x: lane, z: 5.5 },
            { x: 6.5, z: 5.5 },
            { x: 6.5, z },
          ]),
      { x, z },
    ]
  }
  function interrupt(w) {
    trains.cancel(w)
    w.goal = -1
    w.route = []
    w.work = w.walking = false
    w.gesture = ''
    w.progress = 0
  }
  const bounds = {
    left: -cols - 0.23,
    right: 2 * cols - 0.77,
    back: -rows - 0.23,
    front: 2 * rows - 0.77,
  }
  function settle(i, home, vehicle, seat = 0) {
    const w = workers[i]
    if (!w?.held) return false
    if (vehicle && units.includes(vehicle)) {
      if (!trains.vacant(vehicle, seat)) {
        reason = seat ? 'Choose an empty carriage' : 'Already has a driver'
        return false
      }
      trains.board(w, vehicle, seat)
    } else {
      if (cells[home]?.type !== 'home' || cells[home].progress !== 1) return false
      const other = workers.slice(0, people).filter((a) => a !== w && a.home === home)
      if (other.length >= (stats.upgrades.has(home) ? 3 : 2)) {
        reason = 'No spare beds here'
        return false
      }
      preferences[i] = home
      plan()
      w.x = col(home) + w.offset
      w.z = row(home) + 0.46
      react(w, cityGestures.celebration, 1.6)
    }
    w.held = false
    launch(w.motion, 0)
    return true
  }
  function pick(i) {
    const w = workers[i]
    if (!w || i >= people || w.held) return false
    interrupt(w)
    if (w.ride) trains.leave(w)
    w.disembark = 0
    w.held = true
    launch(w.motion, Math.max(0.88, w.motion.height))
    return true
  }
  function hold(i, x, z, height) {
    const w = workers[i]
    if (!w?.held) return
    if (!owned(index(Math.round(x), Math.round(z)))) return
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
    trains.checkVisitors()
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
        react(workers[people], cityGestures.arrival, 2.1)
        people++
        arrival = 0
        plan()
      }
    } else arrival = 0

    const available = [],
      done = []
    for (const i of construction)
      if (!workers.some((w) => w.work && w.goal === i)) available.push(i)
    for (let i = 0; i < people; i++) {
      const w = workers[i]
      if (w.held) continue
      if (w.disembark && w.exitSpot) {
        const t = Math.min(1, dt / (0.38 * w.disembark))
        w.x += (w.exitSpot.x - w.x) * t
        w.z += (w.exitSpot.z - w.z) * t
        w.disembark = Math.max(0, w.disembark - dt / 0.38)
        continue
      }
      if (w.ride) {
        const v = w.ride
        const coach = v.history[w.seat - 1]
        if (w.seat && (coach === undefined || coach === v.to)) {
          // The coach disappears at a reversal or if its track is erased.
          trains.leave(w)
        } else {
          const at = travel(w.seat ? { ...v, at: coach, to: v.history[w.seat - 2] ?? v.at } : v)
          const t = w.boarding ? Math.min(1, dt / (0.38 * w.boarding)) : 1
          w.x += (at.x - w.x) * t
          w.z += (at.z - w.z) * t
          w.boarding = Math.max(0, w.boarding - dt / 0.38)
          if ((w.rideTime -= dt) > 0) continue
          trains.leave(w)
        }
        w.z += 0.43
      }
      w.transitDelay = Math.max(0, w.transitDelay - dt)
      if (w.queue >= 0 && (!w.transitDelay || available.length)) interrupt(w)
      if (moving(w.motion)) {
        const x = w.x,
          z = w.z
        flight(w.motion, w, dt, bounds)
        if (!owned(index(Math.round(w.x), Math.round(w.z)))) {
          w.x = x
          w.z = z
          w.motion.vx *= -0.4
          w.motion.vz *= -0.4
        }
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
      else if (w.goal < 0 && !trains.commute(w, people)) {
        const dest = nextStop(w, workers)
        visit(
          w,
          dest >= 0 ? dest : index(3 + ((i * 7 + w.visit) % 7), 3 + ((i + w.visit) % 5)),
          false,
        )
      }
      if (w.queue >= 0 && !w.route.length) {
        w.walking = false
        continue
      }
      if (!w.route.length && !w.wait) visit(w, w.goal, w.work)
      const dest = w.route[0]
      w.walking = !!dest
      if (dest) {
        const dx = dest.x - w.x,
          dz = dest.z - w.z
        const speed =
          w.queue >= 0 ? 1.84 : w.work || w.arrivals % 4 === 2 ? 2.65 : 1.06 + (i % 4) * 0.105
        const d = Math.hypot(dx, dz)
        if (d <= speed * dt) {
          w.x = dest.x
          w.z = dest.z
          w.route.shift()
          if (!w.route.length && w.queue >= 0) {
            react(w, 'wave', 0.9)
          } else if (!w.route.length) {
            w.wait = 1.2 + (i % 4) * 0.25
            if (!w.work) {
              const expression = arrivalGesture(w, i)
              // Friends arriving at the same stop can turn to each other for a short chat.
              const friend = workers.find(
                (other) =>
                  other !== w &&
                  other.goal === w.goal &&
                  !other.work &&
                  other.wait > 0 &&
                  !other.route.length &&
                  other.gesture !== 'talk' &&
                  Math.abs(other.x - w.x) > 0.1,
              )
              if (friend && w.arrivals % 2 === 0) {
                friend.wait = w.wait
                react(w, 'talk', w.wait)
                react(friend, 'talk', w.wait)
                w.face = Math.sign(friend.x - w.x)
                friend.face = -w.face
              } else react(w, expression, w.wait)
            }
          }
        } else {
          // Commuters walk at constant speed so they can catch the train.
          const delta = (speed * dt) / (w.queue >= 0 ? d : 1)
          w.x += dx * delta
          w.z += dz * delta
        }
      } else if (w.work) {
        const plot = cells[w.goal]
        plot.progress = Math.min(1, plot.progress + dt / 4.2)
        if (plot.progress === 1) {
          if (plot.type === 'station') trains.rebuild()
          construction.delete(w.goal)
          done.push(w.goal)
          interrupt(w)
          react(w, cityGestures.celebration, 1.8)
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
    options,
    recast(next) {
      pack = next
      setPersonalities(workers, pack, options.mixed)
      plan()
    },
    toggleMixed() {
      options.mixed = !options.mixed
      setPersonalities(workers, pack, options.mixed)
      plan()
    },
    settle,
    owned,
    expand,
    awards,
    claim,
    tidyReward,
    sellCupcake() {
      const amount = Math.min(cupcakePrice, 999999 - money)
      money += amount
      return amount
    },
    buyCupcake() {
      if (money < cupcakePrice) return false
      money -= cupcakePrice
      return true
    },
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
    boardVisitor: trains.boardVisitor,
    queueSize: trains.queueSize,
    platformSide: trains.platformSide,
    travel,
    heightAt,
    get people() {
      return people
    },
    save: () => ({
      version: 3,
      earned,
      ...options,
      homes: [...preferences],
      money,
      land,
      clock,
      arrival,
      plots: cells,
      units: units.map(({ kind, at, style }) =>
        kind === 'track' && style !== 'steam' ? { kind, at, style } : { kind, at },
      ),
      people,
    }),
  }
}
