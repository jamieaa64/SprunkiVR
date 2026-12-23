import * as T from 'three'
import type { cabControls } from './rail-cab'
import type { central, skyLift, terminals } from './rail-central'
import type { concourse, passageEntry } from './rail-concourse'
import type { shops } from './rail-shops'
import type { stationBoards } from './rail-board'
import type { traffic } from './rail-traffic'

type Targets = {
  cabs: ReturnType<typeof cabControls>[]; train: T.Group[]; passing: ReturnType<typeof traffic>
  market: ReturnType<typeof shops>; gate: ReturnType<typeof passageEntry>; lift: ReturnType<typeof skyLift>
  boards: ReturnType<typeof stationBoards>; kiosks: ReturnType<typeof terminals>; interchange: ReturnType<typeof central>
}
type Location = {
  view: number; stairs: number; ride?: number; coach: number; corridor?: ReturnType<typeof concourse>
  hasMarket: boolean; platform: boolean; atLift: boolean; detached: boolean; centralStop: boolean
  hall: boolean; cars: number; driving: boolean; outside: boolean; slide: number
}

// Resolve the same targets for pointer, controller and keyboard aim. Keep
// the last coach-local ray for lever dragging and standing from a seat.
export function railTargets(targets: Targets) {
  const { cabs, train, passing, market, gate, lift, boards, kiosks, interchange } = targets
  const ray = new T.Ray(), inverse = new T.Matrix4()
  function pick(r: T.Ray, state: Location) {
    const { view, stairs, ride, coach: i, corridor, hasMarket, platform, atLift, detached,
      centralStop, hall, cars, driving, outside, slide } = state
    if (view || stairs) return ''
    if (ride !== undefined) {
      const car = passing.cars(ride)[i]
      ray.copy(r).applyMatrix4(inverse.copy(car.matrix).invert())
      const key = cabs[i].pick(ray, false, false)
      if (key === 'threshold' || key === 'doors') return 'alight'
      return ['seat0', 'seat1', 'line'].includes(key) ? key : ''
    }
    if (corridor) return corridor.pick(r)
    if (hasMarket) {
      const counter = market.pick(r)
      if (counter) return counter
    }
    if (platform && gate.pick(r)) return 'walkway'
    const floor = atLift && lift.pick(r)
    if (floor) return floor
    if (platform && boards.pick(r)) return 'departures'
    if (platform && kiosks.pick(r)) return 'stations'
    if (detached) return ''
    if (centralStop) {
      const hit = interchange.pick(r)
      if (hit || hall) return hit
    }
    if (i >= cars) return ''
    ray.copy(r).applyMatrix4(inverse.copy(train[i].matrix).invert())
    const hit = cabs[i].pick(ray, driving, outside)
    if (hit === 'pilot' && slide > 0.2) return 'drive'
    return hit
  }
  return { pick, ray }
}
