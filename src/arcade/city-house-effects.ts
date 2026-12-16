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
export function houseEffects(room: T.Group, shaker: Item) {
  const thanks = bubble('Thank you!', '#fffbea')
  const hint = new T.Sprite(bubble('Shake me!', '#ffe578'))
  hint.name = 'Shake me!'
  hint.scale.set(0.84, 0.28, 1)
  room.add(hint)
  const burst = group(room)
  burst.name = 'Tidy stars'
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
  function show(item: Item) {
    if (shape.geometry !== item.geometry) {
      shape.geometry = item.geometry
      outline.geometry.dispose()
      outline.geometry = new T.EdgesGeometry(item.geometry, 34)
    }
    ghost.position.copy(item.origin)
    ghost.visible = true
  }
  function celebrate(at: T.Vector3) {
    burst.position.copy(at)
    burst.visible = true
  }
  function update(time: number, joy: number, held: Item | undefined, snapped: boolean, eye: T.Vector3) {
    hint.visible =
      shaker.tidy && !held && !joy && eye.distanceTo(shaker.origin) > 2.18 && eye.z > shaker.origin.z
    if (hint.visible) hint.position.copy(shaker.origin).y += 1.15 + 0.042 * Math.sin(time * 4)
    if (ghost.visible) {
      fill.color.set(snapped ? '#a7ff56' : '#4afafa')
      fill.opacity = snapped ? 0.47 : 0.246 + 0.102 * Math.sin(time * 7)
      lines.color.set(snapped ? '#fff89a' : '#eefbff')
    }
    burst.visible = joy > 0
    if (!burst.visible) return
    const t = 1 - joy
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
  return { ghost, thanks, show, celebrate, update }
}
