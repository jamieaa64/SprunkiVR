import * as T from 'three'
import { star } from '../characters/actions/festive'
import { group } from './common'
import type { Item } from './city-house-decor'

export function bubble(text: string, fill: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 128
  const c = canvas.getContext('2d')!
  c.strokeStyle = '#2d2348'
  c.lineWidth = 9
  c.fillStyle = fill
  c.beginPath()
  c.roundRect(5, 5, 374, 96, 47)
  c.moveTo(171, 98)
  c.lineTo(192, 121)
  c.lineTo(213, 98)
  c.stroke()
  c.fill()
  c.font = '700 52px Fredoka,sans-serif'
  c.fillStyle = '#2d2348'
  c.textAlign = 'center'
  c.fillText(text, 192, 71)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.SpriteMaterial({ map, depthWrite: false })
}
// Draw at a fixed viewing distance. Use the actual render camera after the room
// transform and head tracking have both been applied. Share one pose across eyes.
function tidyPointer(ghost: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!
  const path = new Path2D('M 12 45 H 60 V 15 L 116 64 L 60 113 V 83 H 12 Z')
  c.lineJoin = 'round'
  c.strokeStyle = '#fffef3'
  c.lineWidth = 19
  c.stroke(path)
  c.strokeStyle = '#241b46'
  c.lineWidth = 11
  c.stroke(path)
  c.fillStyle = '#4cf7ea'
  c.fill(path)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.SpriteMaterial({ map, depthWrite: false, depthTest: false, fog: false })
  const arrow = new T.Sprite(material)
  arrow.name = 'Tidy arrow'
  arrow.renderOrder = 52
  arrow.frustumCulled = false
  arrow.matrixWorldAutoUpdate = false
  ghost.add(arrow)
  const center = new T.Vector3(),
    view = new T.Vector3()
  arrow.onBeforeRender = (renderer, _scene, camera) => {
    const xr = renderer.xr.isPresenting
    const eye = xr ? renderer.xr.getCamera() : camera
    view.copy(center).applyMatrix4(ghost.matrixWorld).applyMatrix4(eye.matrixWorldInverse)
    const proj = eye.projectionMatrix.elements
    const depth = -view.z
    let x = view.x * proj[0],
      y = view.y * proj[5]
    // The outline is depth-independent. Only guide while its centre is outside
    // the viewport, leaving a little clearance at the edge for small objects.
    const limit = xr ? 0.81 : 0.96
    if (depth > 0.03 && Math.abs(x) < depth * limit && Math.abs(y) < depth * limit) {
      material.opacity = 0
      return
    }
    if (depth <= 0.03) {
      // A target behind the player calls for a turn, never an inverted arrow.
      x = Math.sign(view.x || 1)
      y = 0
    }
    material.opacity = 1
    material.rotation = Math.atan2(y / proj[5], x / proj[0])
    const edge = Math.max(Math.abs(x) / (xr ? 0.59 : 0.86), Math.abs(y) / (xr ? 0.56 : 0.68))
    const distance = 1.55
    view
      .set(x / edge / proj[0], y / edge / proj[5], -1)
      .multiplyScalar(distance)
      .applyMatrix4(eye.matrixWorld)
    const size = (distance * (xr ? 0.17 : 0.21)) / Math.max(proj[0], proj[5])
    arrow.matrixWorld.makeScale(size, size, 1).setPosition(view)
  }
  return { arrow, center }
}

export function houseEffects(room: T.Group, shaker: Item) {
  // Rock only the baked model, keeping its grab target stable. One short
  // demonstration per hover keeps a parked headset pointer from looping it.
  const toy = shaker.root.children[0]
  const axis = new T.Vector3(0, 0, 3.15).sub(shaker.origin).setY(0).normalize()
  let hovering = false,
    previewStart = 0
  function previewShake(over: boolean) {
    if (over === hovering) return
    hovering = over
    previewStart = 0
    if (!over) toy.rotation.set(0, 0, 0)
  }
  const thanks = bubble('Thank you!', '#fffbea')
  const burst = group(room)
  burst.name = 'Tidy stars'
  const amounts = [1, 2, 3].map((n) => bubble('+$' + n, n === 3 ? '#ffdb47' : '#abffbf'))
  const payment = new T.Sprite(amounts[0])
  payment.name = 'Tidy reward'
  // The upper shelf must not cut across the reward for the book below.
  for (const material of amounts) material.depthTest = false
  payment.renderOrder = 54
  burst.add(payment)
  const stars = Array.from({ length: 9 }, () => star(burst, 0, 0, 0, 0.1))

  // Show the actual shape above the target, including the spine of a book,
  // even if another toy has landed on top of it.
  const ghost = group(room)
  ghost.name = 'Tidy outline'
  const fill = new T.MeshBasicMaterial({
    color: '#55faff',
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    depthTest: false,
  })
  const lines = new T.LineBasicMaterial({
    color: '#eaffff',
    transparent: true,
    depthWrite: false,
    depthTest: false,
  })
  const shape = new T.Mesh(shaker.geometry, fill)
  const outline = new T.LineSegments(new T.EdgesGeometry(shaker.geometry, 34), lines)
  shape.renderOrder = 50
  outline.renderOrder = 51
  ghost.add(shape, outline)
  const { arrow, center } = tidyPointer(ghost)
  function show(item: Item) {
    if (shape.geometry !== item.geometry) {
      shape.geometry = item.geometry
      outline.geometry.dispose()
      outline.geometry = new T.EdgesGeometry(item.geometry, 34)
    }
    center.copy(item.center)
    arrow.visible = true
    ghost.position.copy(item.origin)
    ghost.visible = true
  }
  function celebrate(at: T.Vector3, prize: number) {
    payment.visible = prize > 0
    if (prize > 0) payment.material = amounts[prize - 1]
    burst.position.copy(at)
    burst.visible = true
  }
  function update(time: number, joy: number, snapped: boolean) {
    if (hovering) {
      previewStart ||= time
      const t = Math.min(1, (time - previewStart) / 1.1)
      toy.quaternion.setFromAxisAngle(axis, 0.38 * Math.sin(t * Math.PI) * Math.sin(t * Math.PI * 6))
    }
    arrow.visible = ghost.visible && !snapped
    if (ghost.visible) {
      fill.color.set(snapped ? '#a7ff56' : '#4afafa')
      fill.opacity = snapped ? 0.47 : 0.246 + 0.102 * Math.sin(time * 7)
      lines.color.set(snapped ? '#fff89a' : '#eefbff')
    }
    burst.visible = joy > 0
    if (!burst.visible) return
    const t = 1 - joy
    const width = (payment.material === amounts[2] ? 1.18 : 0.92) * Math.min(1, joy * 5)
    payment.scale.set(width, width / 3, 1)
    payment.position.y = 0.65 + t * 0.53
    for (let i = 0; i < stars.length; i++) {
      const a = (i * Math.PI * 2) / stars.length
      const r = (0.11 + 0.63 * Math.sqrt(t)) * (i % 2 ? 0.85 : 1)
      const m = stars[i]
      m.position.set(
        Math.sin(a) * r,
        0.23 + Math.cos(a) * r * 0.64 + t * 0.75,
        Math.sin(2 * a) * r * 0.76,
      )
      m.scale.setScalar((0.07 + 0.087 * Math.sin(Math.PI * t)) * Math.min(1, joy * 4))
      m.rotation.set(0, a + 4 * t, 5 * t)
    }
  }
  return { ghost, thanks, show, celebrate, update, previewShake }
}
