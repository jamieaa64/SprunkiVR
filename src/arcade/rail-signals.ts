import { elevation } from './rail-shore.mjs'
import * as T from 'three'
import { bake, ball, box, group } from './common'
import { approach, cabAspect } from './rail-signalling.mjs'
import { type service } from './valley.mjs'

export const aspects = { red: '#ff394f', amber: '#ffbc26', green: '#40ff97' }
const levels = { red: 2.39, amber: 1.99, green: 1.59 }
type Aspect = keyof typeof aspects
const navy = '#172840'

export function signal(world: T.Group, x: number, at: number, suspended = false) {
  const pole = group(world, x)
  const frame = group(pole)
  box(frame, navy, 0, 0.68, 0, 0.12, 2.54, 0.12)
  if (suspended) box(frame, navy, -x / 2, -0.53, 0, x, 0.15, 0.26)
  else box(frame, '#616c79', 0, -0.08, 0, 0.36, 0.31, 0.38)
  box(frame, '#ccd4d5', 0, 1.99, -0.03, 0.62, 1.38, 0.18)
  box(frame, navy, 0, 1.99, 0.04, 0.56, 1.31, 0.18)
  for (const y of Object.values(levels)) {
    ball(frame, '#081121', 0, y, 0.13, 0.173, 0.173, 0.09)
    box(frame, navy, 0, y + 0.18, 0.2, 0.41, 0.04, 0.21)
  }
  bake(frame)
  const lamp = ball(pole, '#081121', 0, 0, 0.17, 0.16, 0.16, 0.095)
  lamp.material = lamp.material.clone()
  return (distance: number, aspect: Aspect, active = true) => {
    pole.position.z = distance - at
    pole.visible = active && Math.abs(pole.position.z) < 203
    if (!pole.visible || lamp.position.y === levels[aspect]) return
    lamp.position.y = levels[aspect]
    lamp.material.emissive.set(aspects[aspect])
  }
}

export function lineSignals(world: T.Group, span: number, x: number, at: number, curve?: (s: number, leg?: number) => number) {
  const departure = signal(world, x, at)
  const caution = span - approach(span)
  const warning = group(world, curve?.(caution) ?? 0)
  const distant = signal(warning, x, caution, !!curve)
  const arrival = signal(world, x, span + at)
  return (trip: ReturnType<typeof service>) => {
    const { distance } = trip
    departure(distance, distance < at ? cabAspect(trip) : 'red')
    if (curve) warning.position.x = curve(caution, trip.leg)
    warning.position.y = elevation(trip, caution)
    distant(distance, 'amber')
    arrival(distance, 'red')
  }
}
