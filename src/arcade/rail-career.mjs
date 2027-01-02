import { careerFleet as fleet } from './rail-fleet.mjs'
import { handling, perMph, steamPowered } from './rail-engines.mjs'

// Indexed by permanent fleet ID. Prices never depend on purchase order.
const trainPrices = [400, 550, 150, 250, 1250, 700, 850, 1000, 0, 325, 1450, 1750, 750, 950, 820, 1600]
export const careerOrder = [8, 2, 3, 9, 0, 1, 5, 6, 7, 4, 10, 11, 12, 13, 14, 15]
// A train's home line is its Career starting point and specialist unlock.
export const openLine = line => ['valley', 'seaside', 'distance'].includes(line)
export const careerLine = id => id === 13 || id === 14 ? 'newyork' : id === 12 ? 'seaside' :
  id >= 10 ? 'distance' : id === 4 ? 'skyrail' : id === 7 ? 'metro' :
  id === 5 || id === 6 ? 'underground' : 'valley'
export const careerName = id => fleet[id][1]
const locomotive = id => Number(steamPowered(fleet[id][0]))
const fresh = () => [upgrades.map(() => 0), 0, 0]

// Career saves contain permanent improvements only. Start a fresh service
// at Central on every visit so in-flight tickets can never be redeemed twice.
export const upgrades = ['Acceleration', 'Brakes', 'Top speed', 'Carriages', 'Luxury', 'Livery', 'Horn']
// Pin a specific next level, even when the owner parks this train.
export const validGoal = data => Array.isArray(data) && data.length === 3 &&
  bounded(data[0], fleet.length - 1) && (data[1] === -1 ? data[2] === 0 :
    bounded(data[1], upgrades.length - 1) && bounded(data[2], limits[data[0]][data[1]] - 1))
const prices = [45, 40, 60, 100, 50, 35, 30]
// Acceleration, brakes and top speed by permanent ID. Retain every previously
// purchasable level. Trains with a dedicated engine fit one less trailer.
const tuning = [
  [5, 5, 4], // Steam
  [6, 5, 6], // High Speed
  [4, 5, 3], // Wooden
  [5, 4, 3], // Bricks
  [7, 6, 5], // Monorail
  [6, 7, 4], // Echo
  [5, 6, 5], // Lantern
  [7, 7, 4], // Metro
  [4, 4, 3], // Valley Local
  [6, 5, 5], // Electric
  [5, 6, 3], [6, 6, 3], [5, 5, 4], [6, 7, 4], [5, 6, 4], [6, 6, 4],
]
const limits = tuning.map((parts, id) => [...parts, 2 - locomotive(id), 4, 1, 1])
const bounded = (v, max) => Number.isInteger(v) && v >= 0 && v <= max
const validLevels = (id, a) => Array.isArray(a) && a.length === upgrades.length &&
  limits[id].every((max, i) => bounded(a[i], max))
function validTrain(id, levels, paint, horn) {
  return bounded(id, fleet.length - 1) && validLevels(id, levels) &&
    bounded(paint, levels[5] ? 5 : 0) && bounded(horn, levels[6] ? 2 : 0)
}

// Original five fields are the active train. Additional records hold
// the other owned trains only, with each ID appearing exactly once.
export function validCareer(a) {
  if (!Array.isArray(a) || ![5, 7].includes(a.length) || !bounded(a[0], 999999) || !bounded(a[1], 999999)) return false
  const active = a.length === 5 ? 8 : a[5]
  if (!validTrain(active, a[2], a[3], a[4])) return false
  if (a.length === 5) return true
  const ids = new Set([active])
  if (!Array.isArray(a[6]) || a[6].length >= fleet.length) return false
  for (const row of a[6]) {
    if (!Array.isArray(row) || row.length !== 4 || ids.has(row[0]) || !validTrain(row[0], row[1], row[2], row[3])) return false
    ids.add(row[0])
  }
  return ids.has(8)
}

// Earn insignia from the existing lifetime passenger count. No extra save
// fields, and no rank gates on purchases or routes.
const targets = [0, 10, 50, 150, 400, 1000]
const ranks = ['Trainee', 'Driver', 'Senior driver', 'Express driver', 'Chief driver', 'Rail legend']
export function driverRank(served) {
  const level = targets.filter(value => served >= value).length - 1
  return { level, title: ranks[level], start: targets[level], goal: targets[level + 1] }
}

// Tickets are indexed by seat. The hundreds identify one of 18 actors.
// The last two digits are stops along this four-leg half of the line.
export const actorId = ticket => Math.floor(ticket / 100)
export const origin = ticket => Math.floor(ticket / 10) % 10
export const destination = ticket => ticket % 10
export const fare = ticket => 5 * (destination(ticket) - origin(ticket))
export function validRun(frame) {
  if (!Array.isArray(frame) || frame.length !== 5 || !validCareer(frame[0]) ||
      !bounded(frame[1], 15) || !bounded(frame[2], 12) || !bounded(frame[4], 240) || !Array.isArray(frame[3]) ||
      frame[3].length > (frame[0][2][3] + 1) * 4) return false
  const ids = new Set()
  for (const ticket of frame[3]) {
    if (ticket === 0) continue
    if (!bounded(ticket, 1734) || destination(ticket) > 4 || destination(ticket) <= origin(ticket) ||
        ids.has(actorId(ticket))) return false
    ids.add(actorId(ticket))
  }
  return true
}

const baseEngine = id => handling(fleet[id][0])

const topSpeed = (id, levels) => baseEngine(id).mph + 5 * levels[2]
export const maxCareerSpeed = Math.max(...careerOrder.map(id => topSpeed(id, limits[id]))) * perMph

function performanceFor(id, levels) {
  const [motor, brakes, , trailers] = levels
  const base = baseEngine(id)
  return { mph: topSpeed(id, levels), pull: (base.pull + motor * 0.31) / (1 + trailers * 0.18),
    brake: (base.brake + brakes * 0.39) / (1 + trailers * 0.1), coast: base.coast }
}

/** @param {any} [saved] */
export function career(saved) {
  const [balance, total, levels, paint, horn, style = 8, parked = []] =
    validCareer(saved) ? saved : [0, 0, ...fresh()]
  const garage = new Map()
  for (const [id, parts, tint, pitch] of parked) garage.set(id, [parts.slice(), tint, pitch])
  const run = {
    balance, total, levels: levels.slice(), paint, horn, style,
    owns(id) { return id === run.style || garage.has(id) },
    forLine(line) {
      return openLine(line) || run.line === line ? run.style : careerOrder.find(id => careerLine(id) === line && run.owns(id))
    },
    get line() { return careerLine(run.style) },
    get mask() { return careerOrder.reduce((bits, id) => run.owns(id) ? bits | (1 << id) : bits, 0) },
    cost(id) { return run.owns(id) ? 0 : trainPrices[id] },
    preview(id) {
      const [levels, paint] = id === run.style ? [run.levels, run.paint] : garage.get(id) ?? fresh()
      return { paint, stars: levels[4] + 1, seats: 4 * (1 + levels[3]), mph: topSpeed(id, levels), maxMph: topSpeed(id, limits[id]) }
    },
    select(id, trip) {
      if (!bounded(id, fleet.length - 1) || id === run.style || !trip.spend(run.cost(id))) return false
      garage.set(run.style, [run.levels, run.paint, run.horn])
      const [levels, paint, horn] = garage.get(id) ?? fresh()
      garage.delete(id)
      Object.assign(run, { style: id, levels, paint, horn })
      run.resetTrip(0)
      return true
    },
    unlock() {
      for (const id of careerOrder) {
        const levels = limits[id].slice()
        if (id === run.style) run.levels = levels
        else garage.set(id, [levels, ...((garage.get(id) ?? fresh()).slice(1))])
      }
    },
    tickets: /** @type {number[]} */ ([]),
    rewards: 0, delivered: 0, fares: 0,
    get firstCoach() { return locomotive(run.style) },
    get cars() { return run.firstCoach + 1 + run.levels[3] },
    get capacity() { return (1 + run.levels[3]) * 4 },
    get count() { return run.tickets.filter(Boolean).length },
    get stars() { return 1 + run.levels[4] },
    get engine() { return performanceFor(run.style, run.levels) },
    limit(i) { return limits[run.style][i] },
    nextEngine(i) {
      const next = run.levels.slice()
      if (run.price(i)) next[i]++
      return performanceFor(run.style, next)
    },
    /** @param {number} [id] */
    price(i, id) {
      id ??= run.style
      const parts = id === run.style ? run.levels : garage.get(id)?.[0]
      if (!parts || !bounded(i, upgrades.length - 1) || parts[i] >= limits[id][i]) return 0
      const multiplier = 1 + trainPrices[id] / 2500
      return 5 * Math.round(prices[i] * multiplier * (1 + parts[i]) / 5)
    },
    goalPrice(goal) {
      if (!validGoal(goal)) return 0
      const [id, part, level] = goal
      if (part === -1) return run.cost(id)
      const parts = id === run.style ? run.levels : garage.get(id)?.[0]
      return parts?.[part] === level ? run.price(part, id) : 0
    },
    buy(i, trip) {
      const price = run.price(i)
      if (!price || !trip.spend(price)) return false
      run.levels[i]++
      if (i === 5) run.paint = 1
      if (i === 6) run.horn = 1
      if (trip.stage === 'waiting') run.board(trip.leg)
      return true
    },
    save(money) {
      const active = [money, run.total, run.levels.slice(), run.paint, run.horn]
      return garage.size ? [...active, run.style, Array.from(garage, ([id, [parts, tint, horn]]) =>
        [id, parts.slice(), tint, horn])] : active
    },
    frame(money) { return [run.save(money), run.rewards, run.delivered, run.tickets, run.fares] },
    follow(data) {
      const [profile, rewards, delivered, tickets, fares] = data
      ;[run.balance, run.total, run.levels, run.paint, run.horn, run.style = 8] = profile
      garage.clear()
      for (const [id, ...parts] of profile[6] ?? []) garage.set(id, parts)
      run.rewards = rewards
      run.delivered = delivered
      run.tickets = tickets
      run.fares = fares
    },
    board(leg) {
      const start = leg % 4
      const occupied = new Set(run.tickets.filter(Boolean).map(actorId))
      // A busy stop can fill the first trailer without buying luxury.
      // Better seats attract riders at quieter stops as well.
      const busy = leg % 3
      const demand = Math.min(run.capacity, 3 + busy + (busy ? 3 : 2) * run.levels[3] + run.levels[4])
      let id = (leg * 5) % 18
      for (let seat = 0; seat < run.capacity && occupied.size < demand; seat++) {
        if (run.tickets[seat]) continue
        while (occupied.has(id)) id = (id + 1) % 18
        const stops = 1 + ((seat + start) % 3)
        run.tickets[seat] = id * 100 + start * 10 + Math.min(4, start + stops)
        occupied.add(id)
      }
    },
    resetTrip(leg) {
      run.tickets = []
      run.rewards = run.delivered = run.fares = 0
      run.board(leg)
    },
    miss(leg) {
      const here = leg % 4 || 4
      run.tickets = run.tickets.map(ticket => destination(ticket) === here ? 0 : ticket)
      run.rewards = run.delivered = run.fares = 0
    },
    settle(leg, attended) {
      let fares = 0
      run.delivered = 0
      const here = leg % 4 || 4
      run.tickets.forEach((ticket, seat) => {
        if (ticket && destination(ticket) === here) {
          run.tickets[seat] = 0
          run.delivered++
          fares += fare(ticket)
        }
      })
      const full = run.count + run.delivered === run.capacity
      if (full) run.rewards |= 8
      run.fares = fares
      const bonus = (run.rewards & 1 ? 10 : 0) + (run.rewards & 2 ? 10 : 0) +
        (run.rewards & 4 ? 5 : 0) + (full ? 15 : 0)
      run.board(leg)
      if (!attended || !run.delivered) return 0
      run.total = Math.min(999999, run.total + run.delivered)
      return fares + bonus
    },
  }
  run.board(0)
  return run
}
