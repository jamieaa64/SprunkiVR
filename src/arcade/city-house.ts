import * as T from 'three'
import { flight, launch, motion, moving, releaseMotion } from '../physics.mjs'
import { group, box, bake, ball, disk, clamp, vec, type Input } from './common'
import { mitten, wave } from '../characters/actions/gestures'
import { shadow } from '../meadow'

const oak = '#ac6645',
  cream = '#fff5d9',
  honey = '#ffbc37'
const limits = { left: -3.54, right: 3.54, front: 3.54, back: -3.54 }

function bed(g: T.Group, x: number, tint: string) {
  box(g, oak, x, 0.26, -2.4, 1.5, 0.5, 2.5)
  box(g, oak, x, 0.57, -3.68, 1.59, 1.14, 0.13)
  box(g, cream, x, 0.55, -2.4, 1.51, 0.16, 2.5)
  box(g, tint, x, 0.66, -2, 1.52, 0.14, 1.68)
  box(g, cream, x, 0.7, -2.68, 1.53, 0.09, 0.14)
  ball(g, cream, x, 0.73, -3.23, 0.59, 0.15, 0.32)
  for (const s of [-1, 1]) {
    for (const z of [-3.68, -1.16]) {
      box(g, oak, x + s * 0.73, 0.4, z, 0.14, 0.8, 0.14)
      ball(g, honey, x + s * 0.73, 0.83, z, 0.09)
    }
    for (let k = 0; k < 3; k++)
      box(g, cream, x + s * 0.39, 0.735, -1.46 - k * 0.43, 0.18, 0.018, 0.18).rotation.y = Math.PI / 4
  }
  box(g, tint, x, 0.29, -1.135, 1.24, 0.34, 0.06)
  ball(g, honey, x, 0.3, -1.08, 0.055)
}

function furnish(room: T.Group) {
  const g = group(room)
  // Bake the decor once. Only the extra bed, toys and resident need separate transforms.
  box(g, oak, 0, -0.09, 0, 8, 0.1, 8)
  for (let i = 0; i < 16; i++)
    box(g, i % 2 ? '#edbc83' : '#efc891', 0, -0.054, i * 0.5 - 3.75, 8, 0.11, 0.495)
  for (const s of [-1, 1]) {
    box(g, '#95d8da', s * 4, 1.75, 0, 0.1, 3.5, 8)
    box(g, '#afe7db', 0, 1.75, s * 4, 8, 3.5, 0.1)
    for (const y of [0.1, 3.41]) {
      box(g, cream, s * 3.91, y, 0, 0.1, 0.19, 8)
      box(g, cream, 0, y, s * 3.91, 8, 0.19, 0.1)
    }
    const x = s * 2.58
    bed(g, x, s === 1 ? '#ec618c' : '#4572cb')
    box(g, cream, x, 2.02, -3.92, 2.08, 1.75, 0.12)
    box(g, '#71ccfa', x, 2.02, -3.84, 1.88, 1.56, 0.05)
    for (let j = -1; j <= 1; j++) {
      ball(g, '#fffef1', x - 0.26 + j * 0.22, 2.35, -3.8, 0.24, j ? 0.1 : 0.19, 0.028)
      ball(
        g,
        j ? '#60ba83' : '#65cc57',
        x + j * 0.45,
        1.38,
        -3.79 + j * 0.01,
        0.45,
        j ? 0.24 : 0.43,
        0.04,
      )
    }
    box(g, cream, x, 2, -3.72, 0.08, 1.68, 0.07)
    box(g, cream, x, 2, -3.72, 1.95, 0.08, 0.07)
    box(g, oak, x, 2.98, -3.68, 2.46, 0.07, 0.08)
    for (const side of [-1, 1]) {
      const edge = x + side * 1.01
      ball(g, '#f6854a', edge, 2.52, -3.63, 0.23, 0.58, 0.11)
      ball(g, '#ff9752', edge, 1.54, -3.64, 0.2, 0.54, 0.11)
      box(g, honey, edge, 2.02, -3.62, 0.36, 0.11, 0.18)
    }
    // Bookshelves above the play area.
    for (const y of [1.38, 2.18]) {
      box(g, oak, s * 3.81, y, 0.4, 0.33, 0.09, 2.25)
      for (let j = 0; j < 9; j++) {
        const h = 0.31 + ((j * 7 + Number(s > 0)) % 5) * 0.064
        box(
          g,
          ['#ff7064', '#ffca43', '#80bd64', '#625aa2'][j % 4],
          s * 3.8,
          y + 0.05 + h / 2,
          j * 0.2 - 0.4,
          0.23,
          h,
          0.17,
        )
        box(g, cream, s * 3.68, y + 0.15, j * 0.2 - 0.4, 0.02, 0.04, 0.17)
      }
    }
    box(g, cream, s * 2.39, 1.83, 3.86, 1.67, 1.6, 0.13)
    box(g, '#39527e', s * 2.39, 1.83, 3.78, 1.48, 1.42, 0.08)
    for (let j = 0; j < 3; j++) {
      const x = s * 2.39 + j * 0.41 - 0.41
      disk(
        g,
        j === 1 ? honey : cream,
        x,
        1.83 + 0.2 * Math.sin(j * 4),
        3.7,
        j === 1 ? 0.28 : 0.15,
        0.08,
      ).rotation.x = Math.PI / 2
    }
  }
  box(g, oak, 0, 1.15, 3.91, 1.35, 2.3, 0.14)
  box(g, cream, 0, 1.19, 3.85, 1.55, 2.44, 0.12)
  box(g, '#238980', 0, 1.15, 3.76, 1.32, 2.3, 0.13)
  ball(g, honey, 0.44, 1, 3.65, 0.09)
  // A framed smiling sun faces the door.
  box(g, cream, 0, 2, -3.89, 1.57, 1.58, 0.15)
  box(g, '#345986', 0, 2, -3.79, 1.39, 1.39, 0.09)
  for (let k = 0; k < 12; k++) {
    const a = (Math.PI * k) / 6
    box(g, honey, 0.51 * Math.sin(a), 2 + 0.51 * Math.cos(a), -3.7, 0.09, 0.16, 0.055).rotation.z = -a
  }
  disk(g, '#ffda60', 0, 2, -3.7, 0.377, 0.1).rotation.x = Math.PI / 2
  for (const s of [-1, 1]) ball(g, '#442938', s * 0.146, 2.05, -3.65, 0.039, 0.055, 0.021)
  for (let j = -3; j <= 3; j++) ball(g, '#442938', j * 0.03, 1.87 + j * j * 0.006, -3.65, 0.022)
  disk(g, '#d63b70', 0, 0.016, 0, 1.96, 0.032)
  disk(g, '#ffda89', 0, 0.039, 0, 1.8, 0.018)
  disk(g, '#45beae', 0, 0.054, 0, 1.57, 0.02)
  box(g, cream, 0, 3.54, 0, 8, 0.08, 8)
  disk(g, honey, 0, 3.44, 0, 0.5, 0.08)
  ball(g, '#fffde8', 0, 3.39, 0, 0.44, 0.14, 0.44)
  bake(g)
  const third = group(room)
  bed(third, 0, '#9b5cc7')
  return bake(third)
}

function makeToy(room: T.Group, tint: string, i: number) {
  const origin = vec((i - 2) * 0.69, 0.065, i === 2 ? 0.99 : (i % 2) * 0.69 - 0.36)
  const root = group(room)
  if (i % 2) {
    box(root, tint, 0, 0.24, 0, 0.48)
    for (const k of [-1, 1]) box(root, cream, 0, 0.24, 0.246, 0.065, 0.35, 0.015).rotation.z = k * 0.78
    disk(root, cream, 0, 0.484, 0, 0.14, 0.02)
  } else {
    ball(root, tint, 0, 0.258, 0, 0.265)
    disk(root, cream, 0, 0.26, 0, 0.267, 0.078)
    ball(root, '#fffdfa', -0.08, 0.395, 0.188, 0.05)
  }
  bake(root)
  const shade = shadow(room, 0, 0.07, 0, 0.65, 0.55)
  return { origin, root, shade, body: motion(), delay: 0 }
}

export function house(world: T.Group) {
  const room = group(world)
  room.visible = false
  const third = furnish(room)
  const toys = ['#ff6844', '#f5c327', '#5989ed', '#e860bc', '#5ce8c5'].map((c, i) => makeToy(room, c, i))
  type Toy = (typeof toys)[number]
  const cleaner = group(room),
    body = group(cleaner)
  const hands = [mitten(cleaner, honey, -1), mitten(cleaner, honey, 1)]
  hands.forEach((h) => h.scale.setScalar(1.8))
  const rest = vec(0, 0.08, -0.72)
  const eye = vec(),
    target = vec(),
    center = vec()
  let yaw = 0,
    held: Toy | undefined,
    task: Toy | undefined,
    carrying = false,
    aiming = false
  let sample = releaseMotion()

  function start(figure: T.Group, beds = 2) {
    room.visible = true
    third.visible = beds > 2
    eye.set(0, 1.48, 3.15)
    yaw = 0
    body.clear()
    body.add(figure)
    cleaner.position.copy(rest)
    cleaner.rotation.y = 0
    figure.scale.setScalar(1.85)
    task = held = undefined
    carrying = aiming = false
    for (const t of toys) {
      t.root.position.copy(t.origin)
      t.root.rotation.set(0, 0, 0)
      launch(t.body, 0)
      t.delay = 0
    }
  }

  function overBed(x: number, z: number, margin = 0) {
    return (
      z < -1.1 + margin && (Math.abs(x) > 1.8 - margin || (third.visible && Math.abs(x) < 0.8 + margin))
    )
  }
  function floor(p: T.Vector3) {
    if (overBed(p.x, p.z)) return p.z < -2.86 ? 0.86 : 0.75
    return p.x * p.x + p.z * p.z < 3.85 ? 0.065 : 0
  }
  function point(ray: T.Ray, down: boolean) {
    if (down) {
      let closest = Infinity
      for (const t of toys) {
        center.copy(t.root.position).y += 0.25
        const d = ray.origin.distanceTo(center)
        if (ray.distanceToPoint(center) < 0.35 && d < closest) {
          held = t
          closest = d
        }
      }
      aiming = !held
      sample = releaseMotion()
      if (held && task === held) {
        task = undefined
        carrying = false
      }
    }
    if (!held) return
    ray.at(2.05, target)
    target.x = clamp(target.x, limits.left, limits.right)
    target.z = clamp(target.z, limits.back, limits.front)
    target.y = clamp(target.y - 0.14, Math.max(0.34, floor(target) + 0.1), 2.83)
    held.root.position.copy(target)
    sample.sample(target.x, target.y, target.z, performance.now() / 1000)
  }
  function release() {
    aiming = false
    if (!held) return
    const v = sample.velocity(performance.now() / 1000)
    const p = held.root.position
    launch(held.body, p.y - floor(p), v ? { vx: v.vx * 2, vy: v.vy + 2, vz: v.vz * 2 } : undefined)
    held.delay = 1.2
    held = undefined
  }

  function bounce(t: Toy, dt: number) {
    const p = t.root.position,
      m = t.body
    const old = floor(p),
      x = p.x,
      z = p.z
    flight(m, p, dt, limits)
    // Translate between the current support and the next one. A low throw
    // bounces off the bed frame. A high one can land on the quilt.
    if (floor(p) > old + m.height + 0.14) {
      if (overBed(p.x, z)) {
        p.x = x
        m.vx *= -0.58
      }
      if (overBed(p.x, p.z)) {
        p.z = z
        m.vz *= -0.58
      }
    }
    const base = floor(p)
    m.height = clamp(old + m.height - base, 0, 2.87 - base)
    if (m.height + base >= 2.87) m.vy = -Math.abs(m.vy) * 0.5
    p.y = m.height + base
    t.root.rotation.y += dt * m.vx
  }

  function tidy(dt: number, time: number) {
    const p = cleaner.position
    const returning = !task && Math.hypot(rest.x - p.x, rest.z - p.z) > 0.04
    const dest = task ? (carrying ? task.origin : task.root.position) : returning ? rest : eye
    const dx = dest.x - p.x,
      dz = dest.z - p.z,
      d = Math.hypot(dx, dz)
    const angle = Math.atan2(dx, dz) - cleaner.rotation.y
    cleaner.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-12 * dt))
    const walking = returning || (task && d > 0.42)
    if (walking) {
      const step = Math.min(dt * 1.86, d) / d
      p.x += dx * step
      p.z += dz * step
    }
    body.rotation.z = walking ? 0.07 * Math.sin(time * 10) : 0
    const y = floor(p) + 0.03 + (walking ? 0.095 : 0.025) * Math.abs(Math.sin(time * (walking ? 10 : 3)))
    p.y = T.MathUtils.damp(p.y, y, 18, dt)
    for (let i = 0; i < 2; i++) {
      const hand = hands[i].position
      hand.set((i ? 1 : -1) * (carrying ? 0.27 : 0.34), carrying ? 0.44 : 0.32, carrying ? 0.45 : 0.16)
      if (!task && i) wave(hand, (time % 4) / 4, Math.max(0, Math.sin((time * Math.PI) / 2)))
    }
    if (!task) return
    if (carrying) {
      target.set(0.51 * Math.sin(cleaner.rotation.y), 0.29, 0.51 * Math.cos(cleaner.rotation.y)).add(p)
      task.root.position.lerp(target, 1 - Math.exp(-14 * dt))
    }
    if (d <= 0.42) {
      if (carrying) {
        task.root.position.copy(task.origin)
        task.root.rotation.y = 0
        task = undefined
      }
      carrying = !carrying
    }
  }

  function update(dt: number, input: Input, time: number) {
    const step = (dt * 2.6) / Math.max(1, Math.hypot(input.x, input.z))
    const x = eye.x + step * (input.x * Math.cos(yaw) - input.z * Math.sin(yaw))
    const z = eye.z + step * (input.z * Math.cos(yaw) + input.x * Math.sin(yaw))
    // Slide along a bed instead of blocking both movement axes.
    if (!overBed(x, eye.z, 0.19)) eye.x = clamp(x, -3.39, 3.39)
    if (!overBed(eye.x, z, 0.19)) eye.z = clamp(z, -3.39, 3.39)
    for (const t of toys) {
      if (t === held || (task === t && carrying)) continue
      if (moving(t.body)) bounce(t, dt)
      else if (!task && (t.delay -= dt) <= 0 && t.root.position.distanceTo(t.origin) > 0.05) task = t
    }
    tidy(dt, time)
    for (const t of toys) {
      const p = t.root.position
      t.shade.position.set(p.x, floor(p) + 0.008, p.z)
      t.shade.visible = p.y < 1.65
    }
  }
  return {
    room,
    start,
    point,
    release,
    update,
    pan(dx: number) {
      if (aiming) yaw += dx * 3
    },
    turn() {
      yaw += Math.PI / 4
    },
    status: () =>
      held
        ? 'Release to throw'
        : task
          ? 'Tidying up!'
          : 'Walk with arrows or stick · Drag to look or throw',
    camera: () => ({
      eye: eye.clone(),
      look: eye.clone().add(vec(Math.sin(yaw), -0.255, -Math.cos(yaw))),
      ride: true,
      fov: 76,
    }),
  }
}
