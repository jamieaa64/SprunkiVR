import * as T from 'three'
import { vec } from './common'

type Target = T.Object3D | T.Box3 | undefined

export function entryRing<T>(world: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const ring = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, depthWrite: false }))
  ring.name = 'Hold to enter'
  ring.visible = false
  ring.renderOrder = 950
  world.add(ring)
  let target: T | undefined,
    position: T.Vector3,
    started = 0
  function cancel() {
    target = undefined
    ring.visible = false
  }
  function start(value: T, origin: T.Vector3) {
    target = value
    position = origin
    started = performance.now()
    ring.visible = true
  }
  function update() {
    if (target === undefined) return
    // A carriage keeps travelling while the player holds it.
    ring.position.copy(position).y += 1.05
    const progress = (performance.now() - started) / 560
    if (progress >= 1) {
      const value = target
      cancel()
      return value
    }
    c.clearRect(0, 0, 128, 128)
    c.beginPath()
    c.arc(64, 64, 59, 0, Math.PI * 2)
    c.fillStyle = '#182344df'
    c.fill()
    c.beginPath()
    c.arc(64, 64, 49, 0, Math.PI * 2)
    c.strokeStyle = '#ffffff55'
    c.lineWidth = 12
    c.stroke()
    c.beginPath()
    c.arc(64, 64, 49, -Math.PI / 2, (2 * progress - 0.5) * Math.PI)
    c.lineCap = 'round'
    c.strokeStyle = '#66ffe0'
    c.stroke()
    c.fillStyle = '#fff'
    c.fillRect(48, 41, 32, 46)
    c.fillStyle = '#182344'
    c.fillRect(69, 62, 6, 6)
    map.needsUpdate = true
  }
  return {
    ring,
    start,
    update,
    cancel,
    get target() {
      return target
    },
  }
}

async function pulse(pad: Gamepad) {
  try {
    const motor = pad.hapticActuators?.[0]
    if (motor?.pulse) await motor.pulse(0.23, 36)
    else
      await pad.vibrationActuator?.playEffect('dual-rumble', {
        duration: 36,
        weakMagnitude: 0.23,
        strongMagnitude: 0.09,
      })
  } catch {
    // Some runtimes advertise a motor but reject requests during session changes.
  }
}

// Share the source geometry. A slightly larger back face gives a fine rim
// without an extra render pass over the whole city.
export function cityFeedback(table: T.Group) {
  const rim = new T.MeshBasicMaterial({
    color: '#fff9bc',
    side: T.BackSide,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
  })
  const center = vec()
  function cursor() {
    const box = new T.Box3Helper(new T.Box3(), new T.Color('#fff9bc'))
    Object.assign(box.material, { transparent: true, opacity: 0.55, depthWrite: false })
    box.visible = false
    table.add(box)
    const copies: { source: T.Mesh; mesh: T.Mesh; expand: T.Matrix4 }[] = []
    let current: Target,
      lastPulse = -Infinity
    function show(target?: Target, pad?: Gamepad) {
      if (current === target) return
      current = target
      for (const { mesh } of copies) mesh.removeFromParent()
      copies.length = 0
      box.visible = target instanceof T.Box3
      if (!target) return
      if (pad && performance.now() - lastPulse > 125) {
        lastPulse = performance.now()
        void pulse(pad)
      }
      if (target instanceof T.Box3) {
        box.box.copy(target)
        return
      }
      target.traverseVisible((source) => {
        if (!(source instanceof T.Mesh) || source.material.transparent) return
        const geometry = source.geometry
        if (!geometry.boundingBox) geometry.computeBoundingBox()
        geometry.boundingBox.getCenter(center)
        const expand = new T.Matrix4().makeScale(1.065, 1.065, 1.065)
        expand.setPosition(center.multiplyScalar(-0.065))
        const mesh = new T.Mesh(geometry, rim)
        mesh.matrixWorldAutoUpdate = false
        mesh.renderOrder = 30
        table.add(mesh)
        copies.push({ source, mesh, expand })
      })
    }
    function update() {
      for (const { source, mesh, expand } of copies)
        mesh.matrixWorld.multiplyMatrices(source.matrixWorld, expand)
    }
    return { show, update }
  }
  const left = cursor(),
    right = cursor()
  return {
    show(id: number | XRInputSource, target?: Target) {
      const side = typeof id !== 'number' && id.handedness === 'left' ? left : right
      side.show(target, typeof id === 'number' ? undefined : id.gamepad)
    },
    clear() {
      left.show()
      right.show()
    },
    update() {
      left.update()
      right.update()
    },
  }
}
