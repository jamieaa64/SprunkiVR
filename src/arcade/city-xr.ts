import * as T from 'three'
import { vec, clamp } from './common'
import type { cityZoom } from './city-zoom'

type View = ReturnType<typeof cityZoom>
type Gesture = 'pan' | 'tilt' | 'zoom' | 'turn'

// Use a flat heading even when looking down at the table. Keep the last
// heading when looking straight down, where the projected ray vanishes.
export function cityMotion(view: View) {
  const heading = vec(0, 0, -1)
  const direction = vec()
  let axis: 'turn' | 'zoom' | undefined
  const grip = modelGrip(view)
  function reset() {
    heading.set(0, 0, -1)
    axis = undefined
    grip.reset()
  }
  return {
    reset,
    grip,
    walk(x: number, z: number, viewer: T.Matrix4) {
      direction.set(0, 0, -1).transformDirection(viewer).setY(0)
      if (direction.lengthSq() > 0.01) heading.copy(direction).normalize()
      const length = Math.max(1, Math.hypot(x, z))
      return {
        x: (-heading.z * x - heading.x * z) / length,
        z: (heading.x * x - heading.z * z) / length,
      }
    },
    // Lock the dominant axis until the thumbstick returns to neutral.
    // Inside, turn in discrete steps so we never pitch the headset.
    steer(x: number, z: number, dt: number, inside: boolean) {
      const magnitude = Math.max(Math.abs(x), Math.abs(z))
      if (magnitude < 0.16) axis = undefined
      if (!axis && magnitude > (inside ? 0.58 : 0.24)) {
        axis = Math.abs(x) > Math.abs(z) ? 'turn' : 'zoom'
        if (inside && axis === 'turn') return (Math.sign(x) * Math.PI) / 6
      }
      if (!inside && axis === 'turn') view.rotate(-x * dt * 1.65)
      if (!inside && axis === 'zoom') view.magnify(Math.exp(-z * dt * 1.3))
      return 0
    },
  }
}

function modelGrip(view: View) {
  const start = vec(),
    mid = vec(),
    previous = vec(),
    delta = vec()
  let owner: XRInputSource | undefined, partner: XRInputSource | undefined
  let gesture: Gesture | undefined
  let span = 0,
    angle = 0,
    lastSpan = 0,
    lastAngle = 0
  function reset() {
    owner = partner = gesture = undefined
  }
  function move(
    table: T.Group,
    a: XRInputSource,
    p: DOMPointReadOnly,
    b?: XRInputSource,
    q?: DOMPointReadOnly,
  ) {
    mid.set(p.x, p.y, p.z)
    if (q) mid.set((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2)
    const distance = q ? Math.max(0.09, Math.hypot(q.x - p.x, q.z - p.z)) : 0
    const rotation = q ? Math.atan2(q.z - p.z, q.x - p.x) : 0
    if (owner !== a || partner !== b) {
      owner = a
      partner = b
      gesture = undefined
      start.copy(mid)
      previous.copy(mid)
      span = lastSpan = distance
      angle = lastAngle = rotation
      return
    }
    const wrap = (n: number) => Math.atan2(Math.sin(n), Math.cos(n))
    if (!gesture) {
      const slide = Math.hypot(mid.x - start.x, mid.z - start.z)
      const lift = q ? Math.abs(mid.y - start.y) : 0
      const spread = Math.abs(distance - span) / 2
      const twist = (Math.abs(wrap(rotation - angle)) * span) / 2
      const largest = Math.max(slide, lift, spread, twist)
      if (largest < (q ? 0.022 : 0.009)) return
      gesture =
        largest === spread ? 'zoom' : largest === twist ? 'turn' : largest === lift ? 'tilt' : 'pan'
    }
    if (gesture === 'pan') {
      delta.subVectors(previous, mid).setY(0)
      // Undo foreshortening and the tabletop's rotation in that order.
      delta.z /= Math.max(0.45, Math.cos(table.rotation.x))
      view.pan(
        delta
          .multiplyScalar(1 / table.scale.x)
          .applyAxisAngle(T.Object3D.DEFAULT_UP, -table.rotation.y),
      )
    } else if (gesture === 'tilt') view.incline((mid.y - previous.y) * 2.4)
    else if (gesture === 'turn') view.rotate(clamp(wrap(rotation - lastAngle), -0.15, 0.15))
    else view.magnify(clamp(distance / lastSpan, 0.8, 1.25))
    previous.copy(mid)
    lastSpan = distance
    lastAngle = rotation
  }
  return { reset, move }
}
