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
  function pick(r: T.Ray, state: Location, bounds?: T.Box3) {
    const { view, stairs, ride, coach: i, corridor, hasMarket, platform, atLift, detached,
      centralStop, hall, cars, driving, outside, slide } = state
    if (view || stairs) return ''
    if (ride !== undefined) {
      const car = passing.cars(ride)[i]
      ray.copy(r).applyMatrix4(inverse.copy(car.matrix).invert())
      const key = cabs[i].pick(ray, false, false, bounds, car)
      if (key) bounds?.applyMatrix4(car.matrix)
      if (key === 'threshold' || key === 'doors') return 'alight'
      return key.startsWith('seat') || key === 'line' ? key : ''
    }
    if (corridor) return corridor.pick(r, bounds)
    if (hasMarket) {
      const counter = market.pick(r, bounds)
      if (counter) return counter
    }
    if (platform && gate.pick(r, bounds)) return 'walkway'
    const floor = atLift && lift.pick(r, bounds)
    if (floor) return floor
    if (platform && boards.pick(r, bounds)) return 'departures'
    if (platform && kiosks.pick(r, bounds)) return 'stations'
    if (detached) return ''
    if (centralStop) {
      const hit = interchange.pick(r, bounds)
      if (hit || hall) return hit
    }
    if (i >= cars) return ''
    ray.copy(r).applyMatrix4(inverse.copy(train[i].matrix).invert())
    const hit = cabs[i].pick(ray, driving, outside, bounds)
    if (hit) bounds?.applyMatrix4(train[i].matrix)
    if (hit === 'pilot' && !train[i].userData.footplate && slide > 0.2) return 'drive'
    return hit
  }
  return { pick, ray }
}
