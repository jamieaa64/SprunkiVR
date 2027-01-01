import * as T from 'three'
import { railwaySky } from './rail-country.mjs'
import { outing } from './rail-outings'
import { routes } from './rail-timetable.mjs'
import { valley } from './rail-valley'
import { underground } from './rail-underground'
import { cityMetro } from './rail-metro'
import { skyrail } from './rail-skyrail'
import { valleyLine, cavernLine, metroLine, skyrailLine, distanceLine, seasideLine, newYorkLine, type service } from './valley.mjs'

type Trip = ReturnType<typeof service>
type Scene = {
  root: T.Group
  update: (trip: Trip, cutaway: boolean, dt: number, time: number, low: boolean) => void
  camera?: (x: number, cutaway: boolean) => void
}

function* build(line: Trip['line'], root: T.Group): Generator<void, Scene> {
  if (line === valleyLine) return { root, update: yield* valley(root) }
  if (line === cavernLine) return { root, ...(yield* underground(root)) }
  if (line === metroLine) {
    const metro = yield* cityMetro(root)
    return { root, update: (trip, cutaway, _, time, low) => metro(time, trip, cutaway, low) }
  }
  if (line === skyrailLine) return { root, update: yield* skyrail(root) }
  return { root, update: yield* outing(root, line) }
}

// Yield between stations and scenery batches. If a player jumps early,
// finish only the requested line, resuming the same partially built scene.
export function prepareLine(line: Trip['line']) {
  const root = new T.Group()
  const steps = build(line, root)
  let scene: Scene | undefined
  function advance() {
    if (!scene) {
      const step = steps.next()
      if (step.done) scene = step.value
    }
    return scene
  }
  function finish() {
    while (!scene) advance()
    return scene
  }
  return { line, root, advance, finish }
}

export function scenery(parent: T.Group, first: ReturnType<typeof prepareLine>, models: Iterator<void>) {
  const sky = railwaySky(parent)
  const lines = new Map(routes.map(line => [line, line === first.line ? first : prepareLine(line)]))
  // One idle budget for both riders, shared train bodies and the other lines.
  const queue = [{ advance: () => models.next().done }, ...lines.values()]
  let active: Scene | undefined
  let idle = 0, timer = 0
  function warm(deadline?: IdleDeadline) {
    const end = performance.now() + 2
    while (queue.length && performance.now() < end && (!deadline || deadline.didTimeout || deadline.timeRemaining() > 1)) {
      if (queue[0].advance()) queue.shift()
    }
    if (!queue.length) return
    if (window.requestIdleCallback) idle = window.requestIdleCallback(warm, { timeout: 160 })
    else timer = window.setTimeout(warm, 32)
  }
  timer = window.setTimeout(warm, 150)
  return {
    update(trip: Trip, cutaway: boolean, dt: number, time: number, low: boolean) {
      const scene = lines.get(trip.line)!.finish()
      if (active !== scene) {
        active?.root.removeFromParent()
        parent.add(scene.root)
        active = scene
      }
      const line = trip.line
      sky(line !== cavernLine && line !== newYorkLine, time, low, line === distanceLine || line === seasideLine)
      scene.update(trip, cutaway, dt, time, low)
    },
    camera(x: number, cutaway: boolean) { active?.camera?.(x, cutaway) },
    detached() {
      clearTimeout(timer)
      if (idle) window.cancelIdleCallback(idle)
      // Detached lines avoid per-frame matrix updates. Include unfinished
      // roots in the normal graphics cleanup when leaving during warmup.
      return [...lines.values()].map(line => line.root).filter(root => root !== active?.root)
    },
  }
}
