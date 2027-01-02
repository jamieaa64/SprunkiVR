import { canCheck, fine, inspection } from './rail-inspection.mjs'
import { steamPowered } from './rail-engines.mjs'
import { coachAt, insideEdge, spacing } from './rail-walk.mjs'

export const tip = 5
export const basket = 12 // Two rack positions per coach, then the shared basket.
export const offersMeals = style => ['pacific', 'king', 'swift', 'express', 'electric', 'coast', 'gotham', 'rivet', 'metro', 'local'].includes(style)
export const rearPair = style => ['electric', 'gotham', 'metro', 'tube'].includes(style)
export const rackSide = (style, coach, leg, dining) => !dining && style === 'coast' ? 1 :
  !dining && style === 'rivet' ? -1 : (coach + leg) % 2 ? 1 : -1
export const atCounter = z => Math.abs(z - 3 * spacing) < 1.2
export const dinerCoach = i => 4 + Math.floor(i / 2)
export const nearDiner = (z, i) => Math.abs(z - dinerCoach(i) * spacing - 1.59) < 1.55
export const jobActions = ['basket', 'putDown', ...Array.from({ length: 4 }, (_, i) => 'serve' + i),
  ...Array.from({ length: basket }, (_, i) => ['carry' + i, 'stow' + i]).flat()]

// Keep completed jobs on the service when visiting the depot or switching
// lines. Only the host resolves actions. No request contains a price.
/** @typedef {{leg:number, cases:number, meals:number, hands:number[]}} Jobs */
export function passengerJobs() {
  /** @type {WeakMap<object, Jobs>} */
  const records = new WeakMap()
  let current
  function on(trip) {
    let jobs = records.get(trip)
    if (!jobs || jobs.leg !== trip.leg) {
      jobs = { leg: trip.leg, cases: 0, meals: 0, hands: [-1, -1] }
      records.set(trip, jobs)
    }
    if (current !== jobs) {
      current = jobs
      jobs.hands.fill(-1)
    }
    return jobs
  }
  return {
    on,
    frame(trip) {
      const { cases, meals, hands } = on(trip)
      return cases || meals || hands.some(n => n >= 0) ? [cases, meals, ...hands] : undefined
    },
    follow(trip, frame) {
      const jobs = on(trip)
      const [cases, meals, host, guest] = frame ?? [0, 0, -1, -1]
      jobs.cases = cases
      jobs.meals = meals
      jobs.hands[0] = host
      jobs.hands[1] = guest
    },
    act(trip, player, key, aboard, z, buffet, inReach) {
      const jobs = on(trip)
      const hands = jobs.hands, held = hands[player - 1]
      if (key === 'putDown') hands[player - 1] = -1
      else if (held < 0) {
        if (key === 'basket' && buffet && aboard && atCounter(z) && jobs.meals !== 15 && !hands.includes(basket))
          hands[player - 1] = basket
        if (/^carry([0-9]|1[01])$/.test(key)) {
          const slot = Number(key.slice(5))
          if (!(jobs.cases & (1 << slot)) && !hands.includes(slot) && inReach(slot, false))
            hands[player - 1] = slot
        }
      } else if (aboard && held === basket && buffet && /^serve[0-3]$/.test(key)) {
        const i = Number(key.slice(5))
        if (nearDiner(z, i) && !(jobs.meals & (1 << i))) {
          jobs.meals |= 1 << i
          return true
        }
      } else if (aboard && held < basket && key === 'stow' + held && inReach(held, true)) {
        hands[player - 1] = -1
        jobs.cases |= 1 << held
        return true
      }
      return false
    },
  }
}

// On a separately spawned Free Play train the guest simulates the walk.
// Keep its claims separate from the host's service, recheck the layout,
// hands and ticket manifest, and reject repeats and older legs per line.
export function separateJobs() {
  const jobs = passengerJobs(), lines = new Map()
  function start(line, leg, style) {
    const duty = inspection()
    duty.board(leg)
    const trip = { leg, style, wrong: duty.wrong, checked: 0 }
    lines.set(line, trip)
    return trip
  }
  return {
    split(line, leg, style, state, checked) {
      lines.clear()
      const trip = start(line, leg, style)
      jobs.follow(trip, state)
      trip.checked = checked
    },
    act(line, leg, style, stage, key, x, z, count) {
      let trip = lines.get(line)
      if (!trip || leg > trip.leg) trip = start(line, leg, style)
      if (trip.leg !== leg || trip.style !== style || x > 6.12) return 0
      const aboard = x <= insideEdge, long = line === 'distance'
      const coach = i => i === 2 && long && rearPair(style) ? 4 : steamPowered(style) ? Math.max(1, i) : i
      if (key.startsWith('stamp')) {
        const seat = Number(key.slice(5))
        if (!aboard || seat >= count || coachAt(z) !== coach(seat >> 1)) return 0
        const bit = 1 << seat
        if (trip.checked & bit || !(canCheck(stage) || stage === 'leaving' && (trip.wrong & bit))) return 0
        trip.checked |= bit
        return trip.wrong & bit ? fine : tip
      }
      const inReach = (job, stow) => {
        const car = job >> 1, side = job % 2
        const rear = car === 4 && long && rearPair(style)
        if (!rear && (!['express', 'coast', 'rivet', 'local', 'king', 'swift', 'pacific', 'heritage'].includes(style) || car !== coach(car))) return false
        if ((rear ? 4 : car * 2) + side >= count || rackSide(style, car, leg, rear) !== (side ? 1 : -1)) return false
        if (stow) return coachAt(z) === car && Math.abs(z - car * spacing - (rear ? 2.94 : 1.59)) < 3.9
        return ['waiting', 'opening', 'boarding'].includes(stage) && Math.abs(z - car * spacing - 1.59) < 5
      }
      return jobs.act(trip, 2, key, aboard, z, long && offersMeals(style), inReach) ? tip : 0
    },
  }
}
