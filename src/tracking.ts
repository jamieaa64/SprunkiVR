import * as T from 'three'
import { glove } from './hands'
import type { runtime } from './runtime'

type Cursor = T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>
type Controls = {
  start: () => void
  finish: () => void
  suspend: () => void
  lost: (source: XRInputSource) => void
  grab: (source: XRInputSource, ray: T.Ray) => void
  release: (source: XRInputSource, ray: T.Ray) => void
  update: (dt: number, frame: XRFrame, space: XRReferenceSpace) => void
  readonly directTouch: boolean
  fingers: (source: XRInputSource, index: T.Vector3, thumb: T.Vector3) => void
  point: (source: XRInputSource, ray: T.Ray, dot: Cursor) => void
}

// Controllers and hand tracking both supply an XR target ray. Keep the
// session lifecycle here so each game only handles its own hit testing.
export function tracking({ scene, player, renderer }: ReturnType<typeof runtime>, controls: Controls) {
  const { xr } = renderer
  const cursors = new Map<XRInputSource, Cursor>()
  const gloves = { left: glove(player, 'left'), right: glove(player, 'right') }
  const index = new T.Vector3(),
    thumb = new T.Vector3()
  const ray = new T.Ray()
  const orientation = new T.Quaternion()
  function target(frame: XRFrame, source: XRInputSource) {
    const space = xr.getReferenceSpace()
    if (!space || frame.session.visibilityState !== 'visible') return
    const pose = frame.getPose(source.targetRaySpace, space)
    if (!pose) return
    const { position: p, orientation: q } = pose.transform
    ray.origin.set(p.x, p.y, p.z).applyMatrix4(player.matrixWorld)
    ray.direction
      .set(0, 0, -1)
      .applyQuaternion(orientation.set(q.x, q.y, q.z, q.w).premultiply(player.quaternion))
    return ray
  }
  function remove(source: XRInputSource) {
    controls.lost(source)
    const dot = cursors.get(source)
    if (!dot) return
    scene.remove(dot)
    dot.geometry.dispose()
    dot.material.dispose()
    cursors.delete(source)
  }
  function cursor(source: XRInputSource) {
    const existing = cursors.get(source)
    if (existing) return existing
    const dot = new T.Mesh(
      new T.SphereGeometry(0.009, 12, 8),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.94,
        depthTest: false,
        depthWrite: false,
      }),
    )
    dot.renderOrder = 1000
    cursors.set(source, dot)
    scene.add(dot)
    return dot
  }
  function suspend() {
    for (const dot of cursors.values()) dot.visible = false
    gloves.left.mesh.visible = gloves.right.mesh.visible = false
    controls.suspend()
  }
  xr.addEventListener('sessionstart', () => {
    controls.start()
    const session = xr.getSession()!
    session.addEventListener('visibilitychange', () => {
      if (session.visibilityState !== 'visible') suspend()
    })
    session.addEventListener('selectstart', ({ frame, inputSource }) => {
      const r = target(frame, inputSource)
      if (r) controls.grab(inputSource, r)
    })
    session.addEventListener('selectend', ({ frame, inputSource }) => {
      const r = target(frame, inputSource)
      if (r) controls.release(inputSource, r)
      else controls.lost(inputSource)
    })
    session.addEventListener('inputsourceschange', (e) => e.removed.forEach(remove))
  })
  xr.addEventListener('sessionend', () => {
    suspend()
    for (const source of cursors.keys()) remove(source)
    controls.finish()
  })
  return (frame: XRFrame, dt: number) => {
    const space = xr.getReferenceSpace()
    if (!space || frame.session.visibilityState !== 'visible') return false
    controls.update(dt, frame, space)
    gloves.left.mesh.visible = gloves.right.mesh.visible = false
    for (const source of frame.session.inputSources) {
      const side = source.handedness
      const tips =
        side === 'left' || side === 'right' ? gloves[side].update(frame, source, space) : undefined
      // A tracked hand can keep typing even while its target ray is unavailable.
      const direct = controls.directTouch
      if (direct && tips)
        controls.fingers(
          source,
          index.copy(tips.index).applyMatrix4(player.matrixWorld),
          thumb.copy(tips.thumb).applyMatrix4(player.matrixWorld),
        )
      const r = target(frame, source)
      const dot = cursor(source)
      dot.visible = !!r
      if (r) controls.point(source, r, dot)
      if (direct && side !== 'none' ? !tips : !r) controls.lost(source)
    }
    return true
  }
}
