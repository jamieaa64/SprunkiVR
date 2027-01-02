import { fork } from './valley.mjs'

// Distances use the same track units as the service. Pass the caution
// board before the final 25 mph section, even on the shortest line.
export const approach = span => span >= 3000 ? 460 : span >= 1200 ? 270 : 180

export function cabAspect(trip) {
  if (trip.stage === 'ready') return 'green'
  if (trip.stage !== 'running' || trip.distance >= trip.line.span) return 'red'
  return trip.distance >= trip.line.span - approach(trip.line.span) ? 'amber' : 'green'
}

// Animate only the visible mechanism. The host's route remains authoritative.
// A late choice or a skipped network frame must never leave moving blades
// underneath the nose of the train.
export function movePoints(position, trip, dt) {
  const { route, distance, split } = trip
  if (!split || distance >= fork - 6) return route
  const step = 2 * dt / 0.42
  return position + Math.max(-step, Math.min(step, route - position))
}

export function branchAspect(position, route, side) {
  return position === route && route === side ? 'green' : 'red'
}
