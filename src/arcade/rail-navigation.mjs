// A local train keeps moving if the player visits another platform. Riding
// a scheduled service changes which section of the world we draw around it.
export function platformView(trip, ride, platform) {
  const focus = ride?.platform ?? (trip.detached ? platform : trip)
  if (!ride && trip.detached && focus.station !== trip.away) focus.visit(trip.away)
  if (!ride) return { focus, shift: trip.offset }
  let shift = Infinity
  if (!trip.detached && trip.station === focus.station) shift = focus.distance
  if (!trip.detached && trip.station === focus.next) shift = focus.distance - trip.line.span
  return { focus, shift }
}

// Presentation only. The train rolls 20 track units under constant
// braking, then stands for half a second. Never advance tickets or fares.
export const arrivalSeconds = 4.5
export function pullIn(remaining) {
  const braking = Math.max(0, Math.min(4, remaining - 0.5))
  const shift = 1.25 * braking * braking
  return { shift, speed: 2.5 * braking, travel: 20 - shift, effort: braking ? -0.85 : 0 }
}

export function moveToStation(trip, target, stop, leaveTrain) {
  if (leaveTrain) trip.leaveAt(target === trip ? stop : trip.next)
  if (target.away < 0) return target.visit(stop)
  target.leaveAt(stop)
  return true
}

export function contextAction(mode, inHall, aboard, open, trip) {
  if (inHall) return 'transfer'
  if (!aboard) return open ? 'board' : 'doors'
  if (mode === 'drive') return trip.dock ? 'dock' : trip.stage === 'running' ? 'horn' : 'doors'
  return mode === 'seat' ? 'stand' : 'sit'
}
