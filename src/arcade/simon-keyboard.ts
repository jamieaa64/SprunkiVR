import * as T from 'three'

export type Key = { x: number; y: number; w: number; h: number; click: (() => void) | 'move' }

// Metres in the recentered stage, with the viewer at (0, 2.83, 0.53).
// The 44 cm board keeps 4 cm letter keys within reach of either hand.
// Position once in world space so leaning in does not push the keys away.
const metres = 0.44 / 1440
const home = new T.Vector3(0, 2.5, 0.21)
const lower = new T.Vector3(-0.43, 2.12, -0.18)
const upper = new T.Vector3(0.43, 2.68, 0.27)
export function floatingKeyboard(scene: T.Scene, map: T.CanvasTexture, keys: Key[]) {
  const board = new T.Mesh(
    new T.PlaneGeometry(1440 * metres, 624 * metres),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false }),
  )
  board.rotation.x = -0.72
  board.renderOrder = 930
  board.visible = false
  scene.add(board)
  const inverse = new T.Matrix4()
  function place(position: T.Vector3) {
    board.position.copy(position).clamp(lower, upper)
    board.updateMatrixWorld()
    inverse.copy(board.matrixWorld).invert()
  }
  const local = new T.Vector3()
  const plane = new T.Plane(new T.Vector3(0, 0, 1), 0)
  const ray = new T.Ray()
  function hit(r: T.Ray) {
    if (!board.visible) return
    ray.copy(r).applyMatrix4(inverse)
    if (ray.direction.z >= 0 || !ray.intersectPlane(plane, local)) return
    if (Math.abs(local.x) > 720 * metres || Math.abs(local.y) > 312 * metres) return
    return ray.origin.distanceTo(local)
  }
  function keyAt() {
    const u = 720 + local.x / metres,
      v = 312 - local.y / metres
    for (const key of keys)
      if (u >= key.x && u < key.x + key.w && v >= key.y && v < key.y + key.h) return key
  }
  const delta = new T.Vector3()
  const target = new T.Vector3()
  let held: XRInputSource | undefined
  let distance = 0
  let gripDrag = false
  function grab(id: XRInputSource, at: T.Vector3, byGrip = false) {
    held = id
    gripDrag = byGrip
    for (const tip of Object.values(tips)) {
      tip.armed = false
      tip.light.visible = false
    }
    delta.subVectors(board.position, at)
  }
  // Controller rays remain available when the board is out of reach.
  function point(id: XRInputSource, r: T.Ray, down: boolean) {
    if (!board.visible || id.hand) return
    const grip = !!id.gamepad?.buttons[1]?.pressed
    if (held === id) {
      if (gripDrag && !grip) release(id)
      else place(r.at(distance, target).add(delta))
      return
    }
    if ((!down && !grip) || held) return
    const d = hit(r)
    if (d === undefined) return
    const key = keyAt()
    if (grip || key?.click === 'move') {
      distance = d
      grab(id, r.at(d, target), grip)
    } else key?.click()
  }

  // A separate highlight per index finger. No canvas redraws on hover.
  function finger() {
    const light = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }),
    )
    light.renderOrder = 931
    light.visible = false
    board.add(light)
    return { light, armed: false, previous: new T.Vector3() }
  }
  const tips = { left: finger(), right: finger() }
  function release(id?: XRInputSource) {
    if (!id || held === id) {
      held = undefined
      gripDrag = false
    }
    for (const side of ['left', 'right'] as const)
      if (!id || id.handedness === side) {
        tips[side].armed = false
        tips[side].light.visible = false
      }
  }
  function fingers(id: XRInputSource, index: T.Vector3, thumb: T.Vector3) {
    if (!board.visible || id.handedness === 'none') return
    const tip = tips[id.handedness]
    const light = tip.light
    light.visible = false
    if (held) {
      tip.armed = false
      if (held === id && id.hand) {
        if (index.distanceTo(thumb) > 0.045) release(id)
        else place(target.copy(index).add(delta))
      }
      return
    }
    local.copy(index).applyMatrix4(inverse)
    const gap = local.z
    // A curled controller finger should not also tap as the trigger fires.
    if (!id.hand && (id.gamepad?.buttons[0]?.pressed || id.gamepad?.buttons[1]?.pressed)) {
      tip.armed = false
      return
    }
    const pinch = !!id.hand && index.distanceTo(thumb) < 0.026
    // Cross the key once, then lift before the next press. Intersect the
    // fingertip path with the key face so fast taps survive a skipped frame.
    const contact = 0.009
    if (gap > 0.026) tip.armed = true
    const press = tip.armed && gap <= contact
    if (press) {
      tip.armed = false
      const previous = tip.previous
      if (gap < 0 && previous.z > contact && previous.distanceTo(local) < 0.16)
        local.lerp(previous, (contact - gap) / (previous.z - gap))
    } else if (tip.armed) tip.previous.copy(local)
    if (gap > 0.068 || local.z < -0.035) return
    const key = keyAt()
    if (!key) return
    light.position.set((key.x + key.w / 2 - 720) * metres, (312 - key.y - key.h / 2) * metres, 0.001)
    light.scale.set(key.w * metres * 0.94, key.h * metres * 0.92, 1)
    light.material.color.set(tip.armed ? '#55baff' : '#ffac20')
    light.material.opacity = tip.armed ? 0.38 : 0.63
    light.visible = true
    if (key.click === 'move') {
      if (pinch) grab(id, index)
    } else if (press && !pinch) key.click()
  }
  return {
    board,
    point,
    fingers,
    distance: hit,
    release,
    show(on: boolean) {
      release()
      if (on) place(home)
      board.visible = on
    },
  }
}
