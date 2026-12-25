import * as T from 'three'
import { bake, box, group, vec } from './common'
import type { service } from './valley.mjs'
import { destination, origin } from './rail-career.mjs'

// Watch a door that actually has passengers at this stop. Steam engines
// have no seats, and through tickets can fill an entire coach.
function platformCoach(trip: ReturnType<typeof service>, locomotive: boolean) {
  const run = trip.career
  if (!run) return Number(locomotive)
  const leave = trip.stage === 'leaving' || trip.stage === 'arrived' || trip.stage === 'opening'
  const seat = run.tickets.findIndex(ticket => ticket && (leave
    ? destination(ticket) === (trip.leg % 4 || 4)
    : origin(ticket) === trip.leg % 4))
  return run.firstCoach + Math.max(0, Math.floor(seat / 4))
}

export function doorMonitor(train: T.Group[]) {
  const unit = group(train[0], -0.4, 1.43, -3.51)
  const bezel = group(unit)
  box(bezel, '#0b1929', 0, 0, 0, 0.401, 0.265, 0.045)
  box(bezel, '#364b60', 0, 0, 0.023, 0.386, 0.25, 0.004)
  box(bezel, '#0b1929', 0, 0, 0.026, 0.374, 0.235, 0.004)
  box(bezel, '#59ffd4', 0.154, -0.121, 0.028, 0.029, 0.005, 0.004)
  box(bezel, '#142638', 0, -0.144, -0.03, 0.083, 0.054, 0.064)
  bake(bezel)
  const feed = new T.WebGLRenderTarget(320, 200)
  const screen = new T.Mesh(new T.PlaneGeometry(0.36, 0.225),
    new T.MeshBasicMaterial({ map: feed.texture, toneMapped: false }))
  screen.position.z = 0.03
  unit.add(screen)
  unit.visible = false
  const camera = new T.PerspectiveCamera(56, 1.6)
  const aim = vec()
  let hideAt = 0
  let next = 0, coach = 0, due = false, lastStage = '', lastDoor = 0
  return {
    get visible() { return unit.visible },
    update(active: boolean, trip: ReturnType<typeof service>, locomotive: boolean, time: number) {
      due = false
      const watching = trip.door > 0 || trip.stage === 'opening' || trip.stage === 'reopening'
      if (!active || (!watching && !unit.visible)) {
        unit.visible = false
        hideAt = 0
        return
      }
      // Capture the shut doors once. Hold that final frame briefly without
      // running another camera pass while the train pulls away.
      if (watching) hideAt = 0
      else if (hideAt) {
        if (time >= hideAt) unit.visible = false
        return
      } else hideAt = time + 1
      const changed = lastStage !== trip.stage || !!lastDoor !== !!trip.door
      if (unit.visible && !changed && time < next) return
      unit.visible = due = true
      lastStage = trip.stage
      lastDoor = trip.door
      coach = platformCoach(trip, locomotive)
      const busy = trip.stage === 'boarding' || trip.stage === 'leaving' ||
        (trip.door > 0 && (trip.stage === 'running' || trip.door < 1))
      next = time + (busy ? 1 / 12 : 0.4)
    },
    render(renderer: T.WebGLRenderer, scene: T.Scene) {
      if (!due) return
      due = false
      const matrix = train[coach].matrixWorld
      const scale = matrix.getMaxScaleOnAxis()
      camera.near = 0.04 * scale
      camera.far = 3.52 * scale
      const aisle = lastStage === 'running' && lastDoor > 0
      camera.fov = aisle ? 71 : 56
      camera.updateProjectionMatrix()
      if (aisle) {
        camera.position.set(-0.44, 1.92, -1.29)
        aim.set(0.25, 0.86, 0.1)
      } else {
        // Keep below the low arch and overhead rails on enclosed coaches.
        camera.position.set(-0.79, 1.72, -0.58)
        aim.set(1.12, 0.83, 0.1)
      }
      camera.position.applyMatrix4(matrix)
      camera.lookAt(aim.applyMatrix4(matrix))

      // The table matrices are already current. Capture once for both eyes,
      // without drawing the monitor into its own texture or moving the XR rig.
      const target = renderer.getRenderTarget()
      const xr = renderer.xr.enabled
      const auto = scene.matrixWorldAutoUpdate
      try {
        unit.visible = scene.matrixWorldAutoUpdate = renderer.xr.enabled = false
        renderer.setRenderTarget(feed)
        renderer.render(scene, camera)
      } finally {
        renderer.setRenderTarget(target)
        renderer.xr.enabled = xr
        scene.matrixWorldAutoUpdate = auto
        unit.visible = true
      }
    },
    close() {
      screen.material.map = null
      feed.dispose()
    },
  }
}
