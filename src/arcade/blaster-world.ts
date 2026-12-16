import * as T from 'three'
import { group, bake, box, disk, ball, cone, vec } from './common'
import { gear, radius } from './blaster-rules.mjs'

// One shared floor, with record grooves, crossing paths and four neon dance floors.
let floorArt: T.CanvasTexture | undefined
function vinyl() {
  if (floorArt) return floorArt
  const canvas = document.createElement('canvas')
  const size = (canvas.width = canvas.height = 2048)
  const c = canvas.getContext('2d')!
  c.translate(size / 2, size / 2)
  const r = size / 2
  c.fillStyle = '#292152'
  c.fillRect(-r, -r, size, size)
  function circle(rad: number, color: string, weight = 0) {
    c.beginPath()
    c.arc(0, 0, rad, 0, Math.PI * 2)
    c.fillStyle = c.strokeStyle = color
    if (weight) {
      c.lineWidth = weight
      c.stroke()
    } else c.fill()
  }
  for (let i = -r; i < r; i += 80)
    for (let j = -r; j < r; j += 80) {
      c.fillStyle = ((i - j) / 80) % 2 ? '#392c70' : '#3c3077'
      c.fillRect(i + 22, j + 22, 76, 76)
    }
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2)
    const accent = ['#52f1df', '#ff96ce', '#ffd069', '#9fa7ff'][i]
    c.fillStyle = '#282256'
    c.fillRect(-50, 0, 100, r)
    c.fillStyle = accent
    for (let j = 0; j < r; j += 60) c.fillRect(-12, j, 24, 6)
    c.save()
    c.translate(0, 610)
    circle(218, '#251d4d')
    for (let k = 1; k <= 7; k++) circle(30 * k, k === 7 ? accent : '#423774', k === 7 ? 6 : 3)
    circle(106, accent)
    circle(86, '#302759')
    c.font = 'bold 105px sans-serif'
    c.textAlign = 'center'
    c.fillStyle = accent
    c.fillText(['♫', '★', '♥', '♪'][i], 0, 36)
    c.restore()
  }
  circle(175, '#292154')
  for (let i = 1; i <= 6; i++) circle(28 * i, i === 6 ? '#9f96ff' : '#4c4186', 4)
  circle(61, '#6052a5')
  circle(15, '#2b2152')
  circle(r - 14, '#4ff1ff', 12)
  circle(r - 38, '#f099d7', 5)
  floorArt = new T.CanvasTexture(canvas)
  floorArt.colorSpace = T.SRGBColorSpace
  floorArt.anisotropy = 4
  return floorArt
}
export function disco(world: T.Group) {
  const g = group(world)
  const floor = new T.Mesh(
    new T.CircleGeometry(radius + 0.9, 128),
    new T.MeshBasicMaterial({ map: vinyl() }),
  )
  floor.rotation.x = -Math.PI / 2
  world.add(floor)
  for (let i = 0; i < 104; i++) {
    const theta = (i * Math.PI) / 52,
      x = Math.sin(theta),
      z = Math.cos(theta)
    const tint = ['#ff75db', '#8c7afa', '#5df3f3', '#ffe774'][i % 4]
    const h = 1 + Math.cos(theta * 13) * 0.58
    const tower = group(g, x * 27, -0.85, z * 27)
    tower.rotation.y = theta
    box(tower, '#282150', 0, 0, 0, 1.22, 2 * h, 1.4)
    box(tower, tint, 0, h, 0, 1.24, 0.15, 1.42)
    if (i % 4 === 0) {
      cone(tower, tint, 0, h + 0.69, 0, 0.43, 1.2)
      ball(tower, '#fff6e0', 0, h + 1.34, 0, 0.13)
    }
  }
  bake(g)
}

// Gear follows the aim direction, independent of the hero's animated lean.
export function equipment(world: T.Group) {
  const anchor = group(world)
  const models = gear.map(({ color, id }) => {
    const g = group(anchor, 0.32, 0.57, 0.22)
    box(g, '#282041', 0, -0.075, 0, 0.13, 0.34, 0.18).rotation.x = -0.24
    if (id === 'chopper') {
      box(g, '#f8d056', 0, 0, 0.11, 0.31, 0.14, 0.15)
      box(g, color, 0, 0, 1.02, 0.17, 0.15, 1.72)
      box(g, '#fffafa', 0, 0.073, 1.02, 0.084, 0.027, 1.68)
      ball(g, color, 0, 0, 1.87, 0.085)
    } else {
      box(g, '#251e47', 0, 0, 0.16, 0.31, 0.28, 0.47)
      box(g, color, 0, 0.13, 0.15, 0.18, 0.085, 0.34)
      const count = id === 'spread' ? 3 : id === 'rapid' ? 2 : 1
      for (let i = 0; i < count; i++) {
        const barrel = group(g, (i - (count - 1) / 2) * 0.155, 0, 0.36)
        barrel.rotation.y = (i - (count - 1) / 2) * 0.15
        const w = count === 1 ? 0.21 : 0.135
        box(barrel, '#ede9ff', 0, 0, 0.11, w, w, 0.35)
        box(barrel, color, 0, 0, 0.29, w + 0.023, w + 0.023, 0.1)
      }
    }
    return bake(g)
  })
  const trail = new T.Mesh(
    new T.RingGeometry(1.62, 2.15, 24, 1, -1.11, 2.22),
    new T.MeshBasicMaterial({
      color: '#ffb9ff',
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  trail.rotation.x = Math.PI / 2
  trail.rotation.z = Math.PI / 2
  trail.position.y = 0.54
  anchor.add(trail)
  return (pos: T.Vector3, angle: number, id: number, left: number, delay: number, visible: boolean) => {
    anchor.visible = visible
    anchor.position.copy(pos)
    models.forEach((m, i) => (m.visible = i === id))
    const sweep = id === 3 ? Math.max(0, 1 - (delay - Math.max(0, left)) / 0.25) : 0
    anchor.rotation.y = angle
    models[3].rotation.y = sweep ? 1.06 - 2.12 * sweep : 0
    trail.visible = sweep > 0
    trail.material.opacity = sweep * 0.66
  }
}

export function foeSigns(world: T.Group) {
  const bar = group(world)
  bar.rotation.x = -0.88
  box(bar, '#241633', 0, 0, 0, 1.54, 0.23, 0.042)
  const fill = box(bar, '#ff668c', 0, 0, 0.035, 1.43, 0.145, 0.035)
  const arrow = group(world)
  cone(arrow, '#ffcc4a', 0, 0, 0, 0.22, 0.46).rotation.x = Math.PI / 2
  const d = vec()
  return (pos: T.Vector3, origin: T.Vector3, hp: number, max: number, aspect: number) => {
    bar.visible = hp > 0 && max > 2
    if (bar.visible) {
      bar.position.copy(pos).y += max === 6 ? 2.55 : 1.95
      bar.position.z -= max === 6 ? 1.02 : 0.8
      fill.scale.x = (1.43 * hp) / max
      fill.position.x = (fill.scale.x - 1.43) / 2
    }
    d.subVectors(pos, origin).setY(0)
    const edge = Math.max(Math.abs(d.x) / Math.min(10, 5.7 * aspect), Math.abs(d.z) / 5.5)
    arrow.visible = hp > 0 && edge > 1.26
    if (arrow.visible) {
      arrow.position.copy(origin).addScaledVector(d, 1 / edge).y = 0.27
      arrow.rotation.y = Math.atan2(d.x, d.z)
    }
  }
}
