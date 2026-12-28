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

// Approach the platform without advancing a journey, tickets or fares.
// Keep the speed and position in sync until the doors become available.
export const arrivalSeconds = 4.5
export function pullIn(remaining) {
  const fraction = Math.max(0, Math.min(1, remaining / arrivalSeconds))
  const shift = 20 * fraction * fraction
  return { shift, speed: 40 * fraction / arrivalSeconds, travel: 20 - shift, effort: fraction ? -0.85 : 0 }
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
