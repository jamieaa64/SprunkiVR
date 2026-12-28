import * as T from 'three'
import { bake, ball, box, disk, group, vec, type Parts } from './common'
import { spacing } from './rail-walk.mjs'

const smooth = T.MathUtils.smoothstep
const navy = '#152d48', steel = '#a5c5db', gold = '#ffb42c', teal = '#19d5bc'

// Normalise the actual equipped figures, including visitors with tall ears.
function worker(parent: T.Group, pack: Parts['pack'], slot: number, mechanic = false) {
  const root = group(parent)
  const figure = pack.figure(slot)
  const bounds = new T.Box3().setFromObject(figure)
  const size = bounds.getSize(vec())
  const scale = Math.min(1.42 / size.y, 1.17 / size.x)
  figure.scale.multiplyScalar(scale)
  figure.position.y -= scale * bounds.min.y
  root.add(figure)
  if (mechanic) {
    const gear = group(root)
    const h = size.y * scale
    disk(gear, '#1b559e', 0, h * 0.18, 0, 0.27, h * 0.35)
    box(gear, navy, 0, 0.19, 0.26, 0.28, 0.2, 0.08)
    box(gear, steel, 0, 0.25, 0.3, 0.18, 0.04, 0.03)
    const face = size.z * scale * 0.46
    box(gear, navy, 0, h * 0.74, face, 0.65, 0.08, 0.08)
    for (const s of [-1, 1]) {
      box(gear, '#3478d0', s * 0.15, h * 0.35, 0.24, 0.1, 0.24, 0.1)
      disk(gear, gold, s * 0.15, h * 0.31, 0.3, 0.04, 0.02).rotation.x = Math.PI / 2
      disk(gear, navy, s * 0.164, h * 0.74, face, 0.17, 0.11).rotation.x = Math.PI / 2
      disk(gear, '#50dfff', s * 0.164, h * 0.74, face + 0.06, 0.13, 0.03).rotation.x = Math.PI / 2
      ball(gear, '#fff', s * 0.164 - 0.04, h * 0.74 + 0.05, face + 0.08, 0.036)
    }
    bake(gear)
  }
  return root
}

function equipment(root: T.Group) {
  const cabinet = group(root, 1.16, 0.86, -1.96)
  const block = group(cabinet)
  box(block, navy, 0, 0, 0, 0.16, 0.94, 1.61)
  for (let i = 0; i < 7; i++)
    box(block, steel, 0.1, -0.04, -0.6 + i * 0.2, 0.05, 0.6, 0.07)
  bake(block)
  const hatch = group(cabinet, 0.17, 0.47)
  box(hatch, '#196d7c', 0, -0.47, 0, 0.07, 0.94, 1.65)
  box(hatch, gold, 0.04, -0.79, 0, 0.04, 0.1, 1.65)
  bake(hatch)
  const motor = group(cabinet)
  for (const z of [-0.38, 0.38]) {
    disk(motor, navy, 0, 0, z, 0.33, 0.28).rotation.z = Math.PI / 2
    disk(motor, gold, 0.15, 0, z, 0.27, 0.06).rotation.z = Math.PI / 2
    disk(motor, steel, 0.18, 0, z, 0.14, 0.07).rotation.z = Math.PI / 2
  }
  bake(motor)
  const brake = group(root)
  disk(brake, '#b33026', 0, 0, 0, 0.31, 0.1).rotation.z = Math.PI / 2
  disk(brake, steel, 0.06, 0, 0, 0.22, 0.1).rotation.z = Math.PI / 2
  for (let i = 0; i < 6; i++) disk(brake, navy, 0.12, 0.15 * Math.sin(i * 1.047), 0.15 * Math.cos(i * 1.047), 0.035, 0.02).rotation.z = Math.PI / 2
  bake(brake)
  const horn = group(root)
  for (const x of [-0.21, 0.21]) {
    box(horn, navy, x, -0.15, 0, 0.12, 0.31, 0.16)
    disk(horn, gold, x, 0, 0, 0.095, 0.55).rotation.x = Math.PI / 2
    disk(horn, gold, x, 0, -0.27, 0.19, 0.15).rotation.x = Math.PI / 2
    disk(horn, navy, x, 0, -0.35, 0.15, 0.02).rotation.x = Math.PI / 2
  }
  bake(horn)
  const lift = group(root)
  box(lift, navy, 0, -0.1, 0, 1.26, 0.2, 1.29)
  for (const z of [-0.56, 0.56]) {
    box(lift, gold, 0, 0.33, z, 1.23, 0.055, 0.055)
    for (const x of [-0.56, 0.56]) box(lift, gold, x, 0.12, z, 0.055, 0.46, 0.055)
  }
  bake(lift)
  const strut = box(root, '#394f65', 0, 0, 0, 0.46, 1, 0.56)
  const hand = group(root)
  ball(hand, gold, 0, 0, 0, 0.13)
  const wrench = group(hand)
  box(wrench, steel, 0, 0.26, 0, 0.09, 0.73, 0.092)
  for (const s of [-1, 1]) {
    box(wrench, steel, 0, 0.62, s * 0.069, 0.11, 0.21, 0.095).rotation.x = s * 0.75
    box(wrench, steel, 0, 0.76, s * 0.135, 0.11, 0.18, 0.096)
  }
  bake(wrench)
  const can = group(hand)
  disk(can, steel, 0, 0.09, 0, 0.107, 0.38)
  box(can, gold, -0.07, 0.31, 0, 0.19, 0.09, 0.08)
  bake(can)
  return { cabinet, hatch, motor, brake, horn, lift, strut, hand, wrench, can }
}

function delivery(root: T.Group, pack: Parts['pack']) {
  const door = group(root)
  for (let i = 0; i < 17; i++)
    box(door, i % 2 ? '#36597c' : '#456d94', 0, 0.14 + i * 0.26, 0, 5.9, 0.264, 0.13)
  box(door, gold, 0, 0, 0, 6, 0.33, 0.23)
  for (let i = -6; i <= 6; i++) box(door, navy, i * 0.45, 0, -0.124, 0.2, 0.34, 0.03).rotation.z = 0.43
  bake(door)
  const lamps = group(root)
  for (const x of [-0.62, 0.62]) {
    const bulb: T.Mesh = ball(lamps, '#ffffbf', x, 0, 0, 0.175)
    bulb.material = new T.MeshBasicMaterial({ color: '#ffffcc' })
    const beam = new T.Mesh(new T.CylinderGeometry(0.16, 0.78, 2.5, 16),
      new T.MeshBasicMaterial({ color: '#fff6b2', opacity: 0.22, transparent: true, depthWrite: false }))
    beam.rotation.x = Math.PI / 2
    beam.position.set(x, 0, -1.25)
    lamps.add(beam)
  }
  const steam = Array.from({ length: 18 }, (_, i) => ball(root, i % 2 ? '#e9f4f4' : '#fff', 0, 0, 0, 1))
  const team = [-1, 1].map((s, i) => {
    const friend = worker(root, pack, i + 1)
    const hands = [-1, 1].map(side => ball(friend, '#ffdc9c', side * 0.53, 0, 0.22, 0.12))
    return { friend, hands, s }
  })
  return (t: number, nose: number, rotation: number) => {
    door.visible = t < 0.38
    door.position.set(0, -0.23, 0.82)
    door.scale.y = 1 - smooth(t, 0.035, 0.38)
    door.position.y += (1 - door.scale.y) * 4.4
    lamps.position.set(0, 0.78, nose - 0.14)
    lamps.scale.setScalar(1 - smooth(t, 0.48, 0.8))
    steam.forEach((p, i) => {
      const a = (t - 0.08 - i % 5 * 0.048) / 0.48
      p.visible = a > 0 && a < 1
      if (!p.visible) return
      p.position.set((i % 2 ? 1 : -1) * (0.48 + 2.1 * a), 0.1 + a * (0.68 + i % 3 * 0.52), nose - 0.44 + i % 4 * 0.37)
      p.scale.setScalar(0.44 * Math.sin(a * Math.PI))
    })
    for (const { friend, hands, s } of team) {
      const bounce = Math.abs(Math.sin(t * 24 + s))
      friend.position.set(s * 2.35, -0.28 + bounce * 0.28, -3.31)
      friend.rotation.y = 2.18 - rotation + s * 0.24
      friend.scale.setScalar(1.24 * smooth(t, 0.3, 0.45) * (1 - smooth(t, 0.9, 1)))
      for (const hand of hands) hand.position.y = 0.6 + bounce * 0.47
    }
  }
}

// Only the depot owns these props. All timings use simulation frames, so
// changing bays or leaving the depot needs no queued callbacks or timers.
export function workshopScene(parent: T.Group, pack: Parts['pack'], sound: Parts['sound']) {
  const root = group(parent)
  const arrival = group(root), fitting = group(root)
  const unveil = delivery(arrival, pack)
  const mechanic = worker(fitting, pack, 0, true)
  const tools = equipment(fitting)
  const flecks = Array.from({ length: 16 }, (_, i) =>
    box(fitting, i % 2 ? gold : '#fff8a2', 0, 0, 0, 0.045, 0.14, 0.045))
  const tint = new T.MeshBasicMaterial()
  const mist = Array.from({ length: 15 }, () => {
    const dot: T.Mesh = ball(fitting, teal, 0, 0, 0, 0.04)
    dot.material = tint
    return dot
  })
  const track = group(root)
  for (const x of [-0.75, 0.75]) box(track, steel, x, -0.26, 0, 0.16, 0.08, 23)
  bake(track)
  let testSound: (() => void) | undefined
  let part = -2, age = 0, fitted = false, oldPaint = 0
  const pose = { angle: 0, travel: 0, gap: 0, zoom: 1, coach: false, before: false, oldPaint: 0 }
  return {
    start(id: number, paint: number, play?: () => void) {
      testSound = play
      part = id
      oldPaint = paint
      age = 0
      fitted = false
    },
    cancel() {
      part = -2
      testSound = undefined
    },
    update(dt: number, selected: number, offset: number, spin: number, colour: string) {
      if (selected !== part || part < -1 || (age >= 1 && part !== 3)) {
        part = -2
        root.visible = false
        return
      }
      root.visible = true
      const t = age = Math.min(1, age + dt / (part < 0 ? 3.6 : 2.65))
      const enter = smooth(t, 0, 0.17), fade = 1 - smooth(t, 0.84, 1)
      const weight = enter * fade
      const coach = part === 3, luxury = part === 4, paint = part === 5, horn = part === 6
      const speed = part === 2, brakes = part === 1, engine = speed || part === 0
      const roll = smooth(t, 0.23, 0.7)
      const view = coach ? enter : weight
      pose.angle = spin + (part < 0 ? -0.96 * (1 - smooth(t, 0.56, 0.96)) : luxury ? 0 : 0.34 * view)
      pose.travel = part < 0 ? (5.55 + offset) * (1 - roll) : coach ? -spacing / 2 * enter : 0
      pose.gap = coach ? (1 - roll) * 2.7 + 6 * (1 - enter) : 0
      pose.zoom = 1 + (coach ? 0.62 : -0.18) * view
      pose.coach = coach
      pose.before = t < 0.5
      pose.oldPaint = oldPaint
      root.rotation.y = pose.angle
      arrival.visible = part < 0
      track.visible = coach
      fitting.visible = part >= 0 && t < 1
      if (coach && t >= 1 && fitted) return pose
      if (!fitted && t >= (coach || horn ? 0.7 : 0.5)) {
        fitted = true
        if (testSound) testSound()
        else if (coach || brakes) sound(160, 54, 0.14)
        else if (!horn) sound(670, 1180, 0.19)
      }
      if (part < 0) {
        unveil(t, pose.travel - 4 - offset, pose.angle)
        return pose
      }
      fitting.position.z = offset
      const z = coach ? 0 : luxury ? 2.31 : brakes ? 2.42 : horn ? -3.26 : paint ? 3.65 - 7.3 * smooth(t, 0.16, 0.84) : -1.96
      const y = horn ? 1.45 : luxury ? 0.4 : brakes ? -0.32 : 0.02
      const sway = Math.sin(t * 31)
      mechanic.position.set(luxury ? 0 : 2.37, y, z + (luxury ? 0 : 0.64))
      mechanic.scale.setScalar(weight * (luxury ? 0.83 : 1.21))
      mechanic.rotation.set(0, luxury ? Math.PI : -2.18 - 1.81 * smooth(t, 0.65, 0.79), 0.09 * sway)
      const { cabinet, hatch, motor, brake, horn: trumpet, lift, strut, hand, wrench, can } = tools
      lift.visible = strut.visible = !luxury && !brakes && !coach
      lift.position.copy(mechanic.position)
      lift.scale.setScalar(weight)
      strut.position.set(lift.position.x, (y - 0.3) / 2, lift.position.z)
      strut.scale.set(0.46 * weight, y + 0.3, 0.56 * weight)
      cabinet.visible = engine
      cabinet.scale.setScalar(weight)
      hatch.rotation.z = 1.8 * smooth(t, 0.14, 0.3) * (1 - smooth(t, 0.68, 0.86))
      motor.position.x = 0.2 + (speed ? 1.22 * (1 - smooth(t, 0.17, 0.54)) : 0)
      motor.scale.setScalar(speed ? enter : 0.78)
      brake.visible = brakes
      brake.position.set(1.02 + 1.1 * (1 - roll), 0.074, z)
      brake.rotation.x = 9 * roll
      brake.scale.setScalar(weight)
      trumpet.visible = horn
      trumpet.position.set(0, 2.5 + 1.6 * (1 - roll), z)
      trumpet.scale.setScalar(weight)
      hand.position.set(luxury ? 0.29 : 1.84, y + (brakes ? 0.37 : 0.64) + sway * 0.06, z)
      hand.scale.setScalar(weight)
      hand.position.y += 0.4 * smooth(t, 0.64, 0.82)
      wrench.visible = !paint
      wrench.rotation.x = -0.42 + sway * 0.54
      wrench.rotation.z = engine || brakes ? 0.58 : 0
      can.visible = paint
      if (paint) tint.color.set(colour)
      mist.forEach((p, i) => {
        p.visible = paint && t > 0.15 && t < 0.85
        if (!p.visible) return
        const a = (t * 9 + i / mist.length) % 1
        p.position.set(1.73 - a * 0.62, 0.88 + a * 0.24 * Math.cos(i * 3), z + a * Math.sin(i) * 0.37)
      })
      flecks.forEach((p, i) => {
        p.visible = !paint && t > (coach ? 0.69 : 0.28) && t < 0.78
        if (!p.visible) return
        const a = (t * 6 + i / flecks.length) % 1
        const r = (luxury ? 0.31 : 0.74) * a
        p.position.set(luxury ? 0.39 : horn ? 0.52 : 1.45, y + (brakes ? 0.46 : 0.73) + r * Math.cos(i * 2) - r * r, z + r * Math.sin(i * 2))
        p.rotation.x = i * 2
        p.scale.y = (1 - a) * 0.21
      })
      return pose
    },
  }
}
