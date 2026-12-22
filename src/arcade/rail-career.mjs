// Career saves contain permanent improvements only. Start a fresh service
// at Central on every visit so in-flight tickets can never be redeemed twice.
export const upgrades = ['Motor', 'Brakes', 'Speed', 'Carriages', 'Luxury', 'Livery', 'Horn']
const prices = [45, 40, 60, 100, 50, 35, 30]
const maximum = [4, 4, 3, 2, 4, 1, 1]
const bounded = (v, max) => Number.isInteger(v) && v >= 0 && v <= max
const validLevels = a => Array.isArray(a) && a.length === maximum.length && maximum.every((max, i) => bounded(a[i], max))
export function validCareer(a) {
  return Array.isArray(a) && a.length === 5 && bounded(a[0], 999999) && bounded(a[1], 999999) &&
    validLevels(a[2]) && bounded(a[3], a[2][5] ? 5 : 0) && bounded(a[4], a[2][6] ? 2 : 0)
}

// Tickets are indexed by seat. The hundreds identify one of 18 actors.
// The last two digits are stops along this four-leg half of the Valley line.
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

/** @param {any} [saved] */
export function career(saved) {
  const [balance, total, levels, paint, horn] = validCareer(saved) ? saved : [0, 0, maximum.map(() => 0), 0, 0]
  const run = {
    balance, total, levels: levels.slice(), paint, horn,
    tickets: /** @type {number[]} */ ([]),
    rewards: 0, delivered: 0, fares: 0,
    get cars() { return 1 + run.levels[3] },
    get capacity() { return run.cars * 4 },
    get count() { return run.tickets.filter(Boolean).length },
    get stars() { return 1 + run.levels[4] },
    get engine() {
      const [motor, brakes, speed, trailers] = run.levels
      return { mph: 30 + 5 * speed, pull: (1 + motor * 0.31) / (1 + trailers * 0.18),
        brake: (1.47 + brakes * 0.39) / (1 + trailers * 0.1), coast: 0.14 }
    },
    price(i) {
      return run.levels[i] < maximum[i] ? prices[i] * (1 + run.levels[i]) : 0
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
    save(money) { return [money, run.total, run.levels.slice(), run.paint, run.horn] },
    frame(money) { return [run.save(money), run.rewards, run.delivered, run.tickets, run.fares] },
    follow(data) {
      const [profile, rewards, delivered, tickets, fares] = data
      ;[run.balance, run.total, run.levels, run.paint, run.horn] = profile
      run.rewards = rewards
      run.delivered = delivered
      run.tickets = tickets
      run.fares = fares
    },
    board(leg) {
      const start = leg % 4
      const occupied = new Set(run.tickets.filter(Boolean).map(actorId))
      // Keep through passengers in their seats. Busier stations and nicer
      // interiors fill more of the available places.
      const demand = Math.min(run.capacity, 2 * run.cars + 1 + (leg % 3) + run.stars - 1)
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
