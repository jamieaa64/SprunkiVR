import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { shadow, shape } from './meadow'
import { bounds, stroll } from './stroll.mjs'
import { field } from './mix.mjs'

const ink = '#221d36',
  lime = '#79d92f',
  leaf = '#48ae30',
  orange = '#ffa929',
  violet = '#9046ec'
const cone = new T.ConeGeometry(1, 1, 12)
function part(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
function eyes(head: T.Group, x: number, y: number, z: number, s: number) {
  const pivots = [-1, 1].map((side) => {
    const eye = part(head, x * side, y, z)
    eye.rotation.y = side * 0.34
    shape(eye, ink, 0, 0, 0, 0.069, 0.073, 0.04)
    shape(eye, '#fffff8', 0, 0, 0.004, 0.064, 0.068, 0.04)
    shape(eye, ink, -side * 0.004, 0, 0.026, 0.044, 0.049, 0.024)
    shape(eye, 'white', -0.015, 0.019, 0.048, 0.009)
    return eye
  })
  return (blink: boolean) => pivots.forEach((p) => p.scale.set(s, blink ? 0.085 : s, s))
}

function visitor(root: T.Group, e: boolean) {
  const suit = e ? lime : violet
  const head = part(root, 0, 0.432, 0)
  head.rotation.x = -0.19
  shape(root, suit, 0, 0.177, 0, 1, 1, 1, new T.CylinderGeometry(0.075, 0.122, 0.29, 32))
  shape(root, e ? '#ffed97' : '#6523ab', 0, 0.157, 0.077, 0.078, 0.116, 0.04)
  const hair = e ? '#f59424' : '#883f26'
  shape(head, e ? leaf : hair, 0, 0.016, -0.032, 0.22, 0.217, 0.206)
  shape(head, '#ffca91', 0, -0.012, 0.019, 0.199, 0.188, 0.182)
  const blink = eyes(head, 0.083, -0.005, 0.172, 1)
  const mouth = shape(
    head,
    ink,
    0,
    -0.1,
    0.174,
    0.042,
    0.03,
    0.011,
    new T.SphereGeometry(1, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
  )
  for (const side of [-1, 1]) {
    shape(head, '#ff8a78', side * 0.126, -0.077, 0.139, 0.027, 0.013, 0.012)
    shape(head, hair, side * 0.171, 0.036, 0.075, 0.043, 0.122, 0.064).rotation.z = side * 0.14
  }
  for (let i = -1; i <= 1; i++)
    shape(head, hair, i * 0.09, 0.136, 0.113, 0.079, 0.051, 0.067).rotation.z = 0.36
  if (e) {
    shape(head, lime, 0, 0.14, -0.003, 0.233, 0.145, 0.22)
    shape(head, lime, 0, 0.155, 0.151, 0.2, 0.072, 0.134)
    for (const side of [-1, 1]) {
      shape(head, '#fff', side * 0.114, 0.233, 0.124, 0.049)
      shape(head, ink, side * 0.11, 0.235, 0.164, 0.027)
      shape(head, leaf, side * 0.055, 0.183, 0.273, 0.015, 0.01, 0.01)
      shape(head, 'white', side * 0.124, 0.093, 0.212, 0.022, 0.057, 0.022, cone).rotation.z = Math.PI
    }
    for (let i = 0; i < 4; i++) {
      shape(
        head,
        orange,
        0,
        0.292 - 0.017 * i * i,
        0.078 - 0.078 * i,
        0.039,
        0.084,
        0.044,
        cone,
      ).rotation.x = -i * 0.33
      shape(root, lime, 0, 0.102 + 0.011 * i, -0.119 - i * 0.048, 0.072 - 0.012 * i)
      shape(root, orange, 0, 0.184, -0.119 - i * 0.048, 0.019, 0.043, 0.024, cone)
    }
  } else {
    shape(head, '#a5522a', -0.042, 0.183, 0.041, 0.172, 0.073, 0.12).rotation.z = 0.18
    shape(head, '#c46a31', -0.101, 0.219, 0.034, 0.054, 0.078, 0.054, cone).rotation.z = 0.72
    shape(root, '#30e8ff', 0, 0.155, 0.117, 0.05, 0.05, 0.014)
    shape(root, '#ffea62', 0, 0.155, 0.13, 0.027, 0.027, 0.008)
  }
  const legs: T.Group[] = []
  const arms = [-1, 1].map((side) => {
    const leg = part(root, 0.06 * side, 0.063, 0)
    shape(leg, e ? '#ff86d7' : ink, 0, -0.013, 0, 0.042, 0.044, 0.043)
    shape(leg, e ? violet : '#fff', 0, -0.035, 0.024, 0.054, 0.03, 0.071)
    legs.push(leg)
    const arm = part(root, 0.095 * side, 0.22, 0)
    shape(arm, suit, 0, -0.057, 0, 0.037, 0.075, 0.04)
    shape(arm, '#ffce98', 0, -0.124, 0.01, 0.046)
    if (!e) {
      const stick = part(arm, 0.015 * side, -0.119, 0.051)
      stick.rotation.z = -side * 1.48
      shape(stick, ink, 0, 0, 0, 0.02, 0.079, 0.02)
      const colour = side < 0 ? '#ff4897' : '#12eeff'
      const baton = shape(
        stick,
        colour,
        0,
        0.197,
        0,
        1,
        1,
        1,
        new T.CapsuleGeometry(0.017, 0.262, 4, 10),
      )
      baton.material.emissive.set(colour)
      baton.material.emissiveIntensity = 0.5
      shape(stick, '#fff', 0, 0.055, 0, 0.028, 0.017, 0.028)
    }
    return arm
  })
  return (time: number, step: number, wave: boolean, talk: boolean) => {
    blink((time + (e ? 2 : 0)) % 4.1 < 0.135)
    head.rotation.z = 0.054 * step
    mouth.scale.y = talk ? 0.045 + 0.023 * Math.sin(time * 21) : 0.026
    legs.forEach((leg, i) => {
      const sign = i ? 1 : -1
      leg.rotation.x = step * sign * 0.7
      arms[i].rotation.x = step * 0.32 * sign - 0.24
      arms[i].rotation.z = sign * (wave && i === 1 ? 1.83 + Math.sin(time * 8) * 0.36 : e ? 0.52 : 0.79)
    })
  }
}
function littleRex(root: T.Group) {
  const head = part(root, 0, 0.232, 0.046)
  shape(root, leaf, 0, 0.127, 0, 0.103, 0.105, 0.129)
  shape(head, lime, 0, 0, 0, 0.138, 0.122, 0.116)
  shape(head, '#98e138', 0, -0.051, 0.068, 0.131, 0.063, 0.096)
  shape(head, ink, 0, -0.067, 0.143, 0.062, 0.011, 0.023)
  const blink = eyes(head, 0.062, 0.031, 0.093, 0.59)
  const legs = [-1, 1].map((side) => {
    shape(head, '#fff', 0.042 * side, -0.073, 0.16, 0.011, 0.028, 0.01, cone).rotation.z = Math.PI
    const leg = part(root, 0.069 * side, 0.093, 0)
    shape(leg, lime, 0, -0.04, 0, 0.043, 0.052, 0.047)
    shape(leg, leaf, 0, -0.069, 0.02, 0.048, 0.024, 0.069)
    shape(root, lime, side * 0.085, 0.13, 0.086, 0.023, 0.027, 0.049)
    return leg
  })
  for (let i = 0; i < 4; i++) {
    shape(root, leaf, 0, 0.11 + i * 0.012, -0.11 - i * 0.041, 0.056 - i * 0.01)
    shape(head, orange, 0, 0.13 - i * i * 0.018, 0.043 - i * 0.052, 0.024, 0.056, 0.028, cone)
  }
  return (time: number, step: number) => {
    blink(time % 3 < 0.11)
    legs[0].rotation.x = step * 0.57
    legs[1].rotation.x = -step * 0.57
    head.rotation.z = step * 0.09
  }
}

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
  const bank = part(scene, 0, 1.17, -4.65)
  shape(bank, '#669c42', 0, -0.89, 0, 1, 1, 1, new RoundedBoxGeometry(6.15, 1.24, 2.65, 3, 0.24))
  const rim = new RoundedBoxGeometry(6.35, 0.56, 2.88, 4, 0.24)
  shape(bank, '#6ac148', 0, -0.34, 0, 1, 1, 1, rim)
  shape(bank, '#97da55', 0, -0.28, 0, 1, 1, 1, rim)
  const marker = new T.Mesh(
    new T.RingGeometry(0.19, 0.225, 40),
    new T.MeshBasicMaterial({ color: '#fff5a2' }),
  )
  marker.rotation.x = -Math.PI / 2
  marker.visible = false
  scene.add(marker)
  const cast = stroll(['J', 'E', 'T-rex', ...players.map((p) => p.name)])
  const chat = symbol(false),
    heart = symbol(true)
  const people = cast.actors.map((a, i) => {
    const root = i < 3 ? part(scene) : players[i - 3].root
    const model = part(root)
    const animate = i === 2 ? littleRex(model) : i < 2 ? visitor(model, i === 1) : null
    const bubble = new T.Sprite(chat)
    scene.add(bubble)
    const shade = shadow(scene, 0, 0, 0, i === 2 ? 0.36 : 0.5, 0.38)
    return { name: a.name, root, model, animate, bubble, shade, a, vy: 0, lift: 0 }
  })
  const friends = people.slice(0, 3)
  const point = new T.Vector3()
  function hit(ray: T.Ray) {
    let best = 0.25,
      found = -1
    friends.forEach(({ root }, i) => {
      point.copy(root.position)
      point.y += i === 2 ? 0.18 : 0.33
      const d = ray.distanceToPoint(point)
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
  function move(i: number, ray: T.Ray) {
    if (ray.direction.z >= -0.04) return
    const person = people[i]
    ray.at((-4.55 - ray.origin.z) / ray.direction.z, point)
    person.a.x = T.MathUtils.clamp(point.x, bounds.left, bounds.right)
    person.lift = T.MathUtils.clamp(point.y - bank.position.y - 0.25, 0.22, 1.34)
    person.root.position.set(person.a.x, bank.position.y + person.lift, person.a.z)
  }
  function hold(i: number, held: boolean) {
    const p = people[i]
    if (held) cast.leave(p.a)
    p.a.held = held
    p.vy = 0
    if (!held && i < 3) cast.drop(i, p.a.x, p.a.z)
  }
  function sync(positions: number[], xr: boolean) {
    bank.position.y = xr ? 1.62 : 1.17
    for (const [i, pos] of positions.entries()) {
      const p = people[i + 3]
      if (pos !== field) {
        cast.leave(p.a)
        p.a.active = false
        p.bubble.visible = p.shade.visible = false
      }
    }
  }
  function drop(index: number) {
    const p = people[index + 3]
    cast.drop(index + 3, marker.position.x, marker.position.z)
    p.lift = 0.13
    p.vy = 0
  }
  function update(dt: number, time: number, hover: number) {
    dt = Math.min(0.05, dt)
    cast.tick(dt)
    people.forEach((person, i) => {
      const { root, model, animate, shade, bubble, a } = person
      if (!a.active) return
      const focus = hover === (i < 3 ? players.length + i : i - 3)
      if (!a.held) {
        person.vy -= dt * 5
        person.lift = Math.max(0, person.lift + person.vy * dt)
        const lean = a.kiss * 0.157 * Math.sign(a.face)
        root.position.set(a.x + lean, bank.position.y + person.lift, a.z)
        root.rotation.y = T.MathUtils.damp(root.rotation.y, a.face, 8, dt)
        if (i >= 3) root.scale.setScalar(0.8)
      }
      const step = a.held ? Math.sin(time * 9) : Math.sin(a.step) * Math.min(1, a.speed * 5)
      const bounce = 0.033 * Math.abs(step) + (a.talking ? 0.02 * Math.abs(Math.sin(time * 10)) : 0)
      if (i < 3) {
        model.position.y = bounce
        model.rotation.z = a.held ? 0.11 * Math.sin(time * 7) : 0
        animate?.(time, step, focus || a.held || a.talking, a.talking)
      } else if (!a.held) root.position.y += bounce
      shade.visible = !a.held
      shade.position.set(a.x, bank.position.y + 0.008, a.z)
      const kiss = a.kiss > 0.32 && a.face > 0
      bubble.visible = !a.held && (kiss || a.talking)
      if (bubble.visible) {
        bubble.material = kiss ? heart : chat
        bubble.position.set(
          a.x + (kiss ? 0.32 : 0),
          bank.position.y + (i >= 3 ? 0.72 : 0.91) + 0.03 * Math.sin(time * 8),
          a.z,
        )
        bubble.scale.setScalar(kiss ? 0.28 * a.kiss : 0.32)
      }
    })
  }
  return { friends, hit, move, hold, sync, update, spot, marker, drop, actors: cast.actors }
}
