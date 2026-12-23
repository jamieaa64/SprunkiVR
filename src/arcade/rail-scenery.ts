import * as T from 'three'
import { valley } from './rail-valley'
import { underground } from './rail-underground'
import { cityMetro } from './rail-metro'
import { skyrail } from './rail-skyrail'
import { valleyLine, cavernLine, metroLine, type service } from './valley.mjs'

type Trip = ReturnType<typeof service>
function build(line: Trip['line']) {
  const root = new T.Group()
  let update: (trip: Trip, cutaway: boolean, dt: number, time: number) => void
  let camera: ((x: number, cutaway: boolean) => void) | undefined
  if (line === valleyLine) update = valley(root)
  else if (line === cavernLine) {
    const tunnel = underground(root)
    update = tunnel.update
    camera = tunnel.camera
  } else if (line === metroLine) {
    const metro = cityMetro(root)
    update = (trip, cutaway, _, time) => metro(time, trip, cutaway)
  } else update = skyrail(root)
  return { root, update, camera }
}

// Hidden Three groups still propagate world matrices through all children.
// Keep only the current line attached. Reuse the others on the return trip
// and give them all back to the shared graphics disposer on exit.
export function scenery(parent: T.Group) {
  const loaded = new Map<Trip['line'], ReturnType<typeof build>>()
  let active: ReturnType<typeof build> | undefined
  return {
    update(trip: Trip, cutaway: boolean, dt: number, time: number) {
      const { line } = trip
      if (!loaded.has(line)) loaded.set(line, build(line))
      const scene = loaded.get(line)!
      if (active !== scene) {
        active?.root.removeFromParent()
        parent.add(scene.root)
        active = scene
      }
      scene.update(trip, cutaway, dt, time)
    },
    camera(x: number, cutaway: boolean) { active?.camera?.(x, cutaway) },
    detached() { return [...loaded.values()].filter(scene => scene !== active).map(scene => scene.root) },
  }
}
