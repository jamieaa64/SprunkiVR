import * as T from 'three'
import { clamp, group, vec, type Hero } from './common'

type Card = { name: string; color: string }
type Plate = { material: T.SpriteMaterial; aspect: number }
const above = new Map<Card, Plate>()
const below = new Map<Card, Plate>()

// Share textures across profiles and only allocate them as residents arrive.
function nameplate(card: Card, under: boolean) {
  const materials = under ? below : above
  const cached = materials.get(card)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const font = '700 50px Fredoka,sans-serif'
  ctx.font = font
  canvas.width = Math.ceil(ctx.measureText(card.name).width) + 83
  canvas.height = 96
  const w = canvas.width
  const ink = '#24314e'
  ctx.save()
  if (under) {
    ctx.translate(0, canvas.height)
    ctx.scale(1, -1)
  }
  ctx.beginPath()
  ctx.roundRect(4, 4, w - 8, 73, 36)
  ctx.moveTo(w / 2 - 12, 76)
  ctx.lineTo(w / 2, 91)
  ctx.lineTo(w / 2 + 12, 76)
  ctx.lineWidth = 7
  ctx.lineJoin = 'round'
  ctx.strokeStyle = ink
  ctx.stroke()
  ctx.fillStyle = '#fffdf5'
  ctx.fill()
  ctx.restore()
  const center = under ? 55 : 41
  ctx.beginPath()
  ctx.arc(34, center, 14, 0, 2 * Math.PI)
  ctx.strokeStyle = ink
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.fillStyle = card.color
  ctx.fill()
  ctx.fillStyle = ink
  ctx.font = font
  ctx.textBaseline = 'middle'
  ctx.fillText(card.name, 59, center + 1)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const plate = { material: new T.SpriteMaterial({ map, depthWrite: false }), aspect: w / canvas.height }
  materials.set(card, plate)
  return plate
}

const passengers = {
  E: { name: 'E', color: '#93dc53' },
  J: { name: 'J', color: '#ffac40' },
}
export function passengerBadge(name: Hero) {
  const { material, aspect } = nameplate(passengers[name], false)
  const badge = new T.Sprite(material)
  badge.name = 'Passenger ' + name
  badge.scale.set(0.6 * aspect, 0.6, 1)
  badge.visible = false
  return badge
}

export function residentNames(world: T.Group, residents: { root: T.Group; body: T.Group }[]) {
  const layer = group(world)
  const tags: T.Sprite[] = []
  const bounds = residents.map(() => new T.Box2())
  const placed: T.Box2[] = []
  const relative = vec()
  const up = vec()
  const toward = vec(),
    right = vec()
  function arrange(cards: Card[], view: { eye: T.Vector3; look: T.Vector3; fov: number }, xr: boolean) {
    // City cameras look down the Z axis. Use the camera's up direction in
    // tabletop coordinates so labels stay upright even during a throw.
    toward.subVectors(view.eye, view.look)
    const distance = toward.length()
    toward.normalize()
    right.set(toward.z, 0, -toward.x).normalize()
    up.crossVectors(toward, right)
    const pixel = (2 * distance * Math.tan(T.MathUtils.degToRad(view.fov / 2))) / innerHeight
    const height = xr ? 0.46 : clamp(23 * pixel, 0.28, 1.15)
    placed.length = 0
    for (let i = 0; i < residents.length; i++) {
      const { root, body } = residents[i]
      if (!root.visible) break
      const { material, aspect } = nameplate(cards[i], false)
      if (!tags[i]) {
        const tag = new T.Sprite(material)
        tag.center.set(0.5, 0)
        layer.add(tag)
        tags.push(tag)
      }
      const tag = tags[i]
      tag.visible = false
      const box = bounds[i]
      // Keep both eyes on the same layout. In a crowd try the other side
      // of the resident, then wait for space instead of drawing over a name.
      for (const under of [false, true]) {
        tag.position
          .copy(root.position)
          .addScaledVector(up, under ? -0.15 : body.scale.x * 0.81 + 0.075)
          .addScaledVector(toward, xr ? 0.65 : 0)
        relative.subVectors(tag.position, view.eye)
        const scale = -relative.dot(toward) / distance
        if (scale <= 0) break
        const x = relative.dot(right) / scale
        const y = relative.dot(up) / scale - (under ? height : 0)
        const half = height * (aspect / 2 + 0.05)
        box.min.set(x - half, y)
        box.max.set(x + half, y + height)
        if (placed.some((other) => box.intersectsBox(other))) continue
        placed.push(box)
        tag.center.y = under ? 1 : 0
        tag.material = under ? nameplate(cards[i], true).material : material
        // On a flat screen signs can overlap scenery. In a headset they
        // belong in the world so nearby objects can pass in front of them.
        tag.material.depthTest = xr
        tag.scale.set(height * aspect * scale, height * scale, 1)
        tag.visible = true
        break
      }
    }
  }
  return { layer, arrange }
}
