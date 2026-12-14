import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { shadow } from './meadow'
import { shape } from './shape'
import { launch, type Velocity } from './physics.mjs'
import { meadowScale, meetingOffset } from './characters/actions/social.mjs'
import { bounds, stroll } from './stroll.mjs'
import { field } from './mix.mjs'
import { joint } from './cel'
import { createHero, createCompanion, visitors as guests } from './characters'

const ink = '#221d36'

function symbol(heart: boolean) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  ctx.strokeStyle = ink
  ctx.lineWidth = 7
  ctx.fillStyle = heart ? '#ff5487' : '#fffef4'
  ctx.beginPath()
  if (heart) {
    ctx.moveTo(64, 112)
    ctx.bezierCurveTo(-40, 42, 34, -5, 64, 38)
    ctx.bezierCurveTo(94, -5, 168, 42, 64, 112)
  } else {
    ctx.roundRect(6, 25, 116, 70, 32)
    ctx.moveTo(42, 91)
    ctx.lineTo(38, 111)
    ctx.lineTo(65, 93)
  }
  ctx.fill()
  ctx.stroke()
  if (!heart)
    for (const x of [36, 64, 92]) {
      ctx.fillStyle = ink
      ctx.beginPath()
      ctx.arc(x, 60, 8, 0, Math.PI * 2)
      ctx.fill()
    }
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  return new T.SpriteMaterial({ map: texture, depthWrite: false })
}

type Player = { root: T.Group; name: string }
export function visitors(scene: T.Scene, players: Player[]) {
  const bank = joint(scene, 0, 1.17, -4.65)
  const lawn = joint(bank)
  shape(lawn, '#669c42', 0, -0.89, 0, 1, 1, 1, new RoundedBoxGeometry(6.15, 1.24, 2.65, 3, 0.24))
  const rim = new RoundedBoxGeometry(6.35, 0.56, 2.88, 4, 0.24)
  shape(lawn, '#6ac148', 0, -0.34, 0, 1, 1, 1, rim)
  shape(lawn, '#97da55', 0, -0.28, 0, 1, 1, 1, rim)
  const marker = new T.Mesh(
    new T.RingGeometry(0.19, 0.225, 40),
    new T.MeshBasicMaterial({ color: '#fff5a2' }),
  )
  marker.rotation.x = -Math.PI / 2
  marker.visible = false
  scene.add(marker)
  const cast = stroll([...guests, ...players].map((p) => p.name))
  const chat = symbol(false),
    heart = symbol(true)
  const people = cast.actors.map((a, i) => {
    const root = i < 3 ? joint(scene) : players[i - 3].root
    const rig = i === 2 ? createCompanion() : i < 2 ? createHero(i === 1 ? 'E' : 'J') : null
    const model = rig?.root ?? root
    if (rig) root.add(model)
    const animate = rig?.animate
    const bubble = new T.Sprite(chat)
    scene.add(bubble)
    const shade = shadow(scene, 0, 0, 0, i === 2 ? 0.36 : 0.5, 0.38)
    return { name: a.name, root, model, animate, bubble, shade, a }
  })
  const friends = people.slice(0, 3)
  const point = new T.Vector3()
  const top = new T.Vector3()
  function hit(ray: T.Ray) {
    // A capsule covers the boots through the hood, even mid-stride.
    let best = 0.2 ** 2,
      found = -1
    friends.forEach(({ root, model }, i) => {
      point.copy(root.position)
      point.y += model.position.y + (i === 2 ? 0.15 : 0.2)
      top.copy(point)
      top.y += i === 2 ? 0.07 : 0.38
      const d = ray.distanceSqToSegment(point, top)
      if (d < best) {
        best = d
        found = i
      }
    })
    return found
  }
  function spot(ray: T.Ray) {
    if (ray.direction.z >= -0.04) return false
    ray.at((-4.65 - ray.origin.z) / ray.direction.z, point)
    if (Math.abs(point.x) > 3.46 || point.y < bank.position.y - 0.32 || point.y > bank.position.y + 1.02)
      return false
    const z =
      ray.direction.y < -0.05
        ? ray.origin.z + ((bank.position.y - ray.origin.y) * ray.direction.z) / ray.direction.y
        : -5.65
    point.z = T.MathUtils.clamp(z, bounds.back, bounds.front)
    point.x = T.MathUtils.clamp(
      ray.origin.x + ((point.z - ray.origin.z) * ray.direction.x) / ray.direction.z,
      bounds.left,
      bounds.right,
    )
    marker.position.set(point.x, bank.position.y + 0.012, point.z)
    return true
  }
  function move(i: number, ray: T.Ray, depth: number) {
    if (ray.direction.z >= -0.04) return
    const person = people[i]
    person.a.z = T.MathUtils.clamp(depth, bounds.back, bounds.front)
    ray.at((person.a.z - ray.origin.z) / ray.direction.z, point)
    person.a.x = T.MathUtils.clamp(point.x, bounds.left, bounds.right)
    person.a.motion.height = T.MathUtils.clamp(point.y - bank.position.y - 0.25, 0.22, 1.34)
    person.root.position.set(person.a.x, bank.position.y + person.a.motion.height, person.a.z)
  }
  function hold(i: number, held: boolean, velocity?: Velocity) {
    const p = people[i]
    if (held) {
      cast.leave(p.a)
      launch(p.a.motion, p.a.motion.height)
      p.a.landing.reset()
      p.root.scale.y = p.root.scale.x
      p.root.rotation.z = 0
    }
    p.a.held = held
    if (!held && i < 3) cast.drop(i, p.a.x, p.a.z, p.a.motion.height, velocity)
  }
  function sync(positions: number[], xr: boolean) {
    bank.position.y = xr ? 1.62 : 1.17
    for (const [i, pos] of positions.entries()) {
      const p = people[i + 3]
      if (pos !== field) {
        cast.leave(p.a)
        p.a.active = false
        p.root.rotation.z = 0
        p.bubble.visible = p.shade.visible = false
      }
    }
  }
  function drop(index: number, velocity?: Velocity) {
    cast.drop(index + 3, marker.position.x, marker.position.z, 0.18, velocity)
  }
  function update(dt: number, time: number, hover: number, night: boolean, following = false) {
    dt = Math.min(0.05, dt)
    if (!following) cast.tick(dt)
    people.forEach((person, i) => {
      const { root, model, animate, shade, bubble, a } = person
      if (!a.active) return
      const focus = hover === (i < 3 ? players.length + i : i - 3)
      if (!a.held) {
        root.rotation.z = -a.motion.vx * 0.078
        const size = i < 3 ? 1 : meadowScale
        root.scale.set(size, size * (1 + a.landing.step(dt)), size)
        const lean = a.kiss * 0.157 * Math.sign(a.face)
        root.position.set(a.x + lean, bank.position.y + a.motion.height, a.z)
        root.rotation.y = T.MathUtils.damp(root.rotation.y, a.face, 8, dt)
      }
      const step = a.held ? Math.sin(time * 9) : Math.sin(a.step) * Math.min(1, a.speed * 5)
      const bounce = 0.033 * Math.abs(step) + (a.talking ? 0.02 * Math.abs(Math.sin(time * 10)) : 0)
      if (i < 3) {
        model.position.y = bounce
        model.rotation.z = a.held ? 0.11 * Math.sin(time * 7) : 0
        animate?.(time, step, focus || a.held || a.talking, a.talking, night)
      } else if (!a.held) root.position.y += bounce
      shade.visible = true
      shade.position.set(a.x, bank.position.y + 0.008, a.z)
      const kiss = a.kiss > 0.32 && a.face > 0
      bubble.visible = !a.held && (kiss || a.talking)
      if (bubble.visible) {
        bubble.material = kiss ? heart : chat
        bubble.position.set(
          a.x + (kiss ? meetingOffset : 0),
          bank.position.y + (i >= 3 ? 0.72 : 0.91) + 0.03 * Math.sin(time * 8),
          a.z,
        )
        bubble.scale.setScalar(kiss ? 0.28 * a.kiss : 0.32)
      }
    })
  }
  return { bank, lawn, friends, hit, move, hold, sync, update, spot, marker, drop, actors: cast.actors }
}
