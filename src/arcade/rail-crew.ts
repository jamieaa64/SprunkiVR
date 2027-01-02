import { breadth } from './rail-dimensions.mjs'
import * as T from 'three'
import { emotes } from '../social/rail-wire.mjs'
import { inspectorKit } from './rail-kit'
import { createCompanion, createHero, type Hero } from '../characters'
import { passengerBadge } from './city-names'
import { group, vec } from './common'
import { atDoor, coaches, coachAt, depth, doorZ, teakPose, footplatePose, level, onPlatform, passageStep, passageX, rear, saloonZ, seatKeys, seatLayout, seatYaw, startWalk, walk } from './rail-walk.mjs'

type Role = 'walk' | `seat${number}` | 'drive'
export type Pose = [number, number, number, Role, string | false]
export const angle = (yaw: number) => Math.atan2(Math.sin(yaw), Math.cos(yaw))
export const partner = (who: Hero) => who === 'J' ? 'E' : 'J'

// Face slightly towards one another, with the train in view between us.
export const meetAt = (below: boolean, guest: boolean) => ({
  x: 3.95, z: (below ? rear : 0) + (guest ? 1.55 : -1.55),
})
export const meetYaw = (guest: boolean) => guest ? -0.69 : 0.69 - Math.PI

// The host applies stick input in train coordinates, using the same bounds
// and doorway checks as the local walker. Each verified input advances exactly one tick.
export function visitor(cars = () => coaches.length, footplate = () => false) {
  let p = meetAt(false, true)
  let role: Role = 'walk', yaw = meetYaw(true), emote = '', remaining = 0
  let emoteTime = 0
  let dx = 0, dz = 0, drive = 0, released = 0
  function place(x: number, z: number, next: Role) {
    p = { x, z }
    drive = released = 0
    role = next
    remaining = 0
  }
  function platform(below: boolean) {
    p = meetAt(below, true)
    role = 'walk'
    drive = released = 0
    yaw = meetYaw(true)
    remaining = 0
  }
  return {
    get role() { return role },
    get coach() { return coachAt(p.z) },
    get aboard() { return !onPlatform(p) && !atDoor(p) },
    get outside() { return onPlatform(p) },
    // A pilot request can overtake the next periodic neutral sample.
    // Suppress repeats of the previous notch until neutral or a new notch.
    releasePower() {
      if (drive) released = drive
      drive = 0
    },
    get power() { return role === 'drive' && remaining > 0 ? drive : 0 },
    get position() { return p },
    pose(): Pose { return [p.x, p.z, yaw, role, emoteTime > 0 && emote] },
    platform,
    passage() { place(passageX + 0.52, 10.45, 'walk') },
    meet(x: number, z: number) {
      place(x, z, 'walk')
    },
    rejoin() { place(0, 1.04, 'walk') },
    handover() { place(0, 0.42, 'walk') },
    input(heading: number, x: number, z: number, power: number) {
      yaw = heading
      dx = x
      dz = z
      if (power !== released) released = 0
      drive = released ? 0 : power
      remaining = 0.35
    },
    update(dt: number) {
      emoteTime -= dt
      remaining -= dt
    },
    step(open: boolean, central: boolean, below: boolean, passage: boolean, scheduled: boolean, shops: boolean, end = 0) {
      if (role !== 'walk') return
      const step = 1.75 / 60 / Math.max(1, Math.hypot(dx, dz))
      if (passage) passageStep(p, dx * step, dz * step)
      else walk(p, dx * step, dz * step, open && !scheduled, central, below, scheduled ? 2 : cars(), shops, end, footplate(), footplate())
      if (!passage && footplate() && this.aboard) p.z = Math.max(-0.39, p.z)
    },
    act(key: string, open: boolean) {
      if (emotes.includes(key)) {
        emote = key
        emoteTime = 1.8
      }
      if (key === 'stand' && role !== 'walk')
        place(0, role === 'drive' ? (footplate() ? 0.42 : -1.42) : doorZ(p.z) - 0.46, 'walk')
      if (role !== 'walk') return
      if (open && key === 'board' && !this.aboard && this.coach < cars()) place(0, doorZ(p.z) + 0.18, 'walk')
      if (open && key === 'exitTrain' && this.aboard) platformAtDoor()
      if (!this.aboard) return
      if (key === 'drive' && !this.coach) place(0, -1.42, 'drive')
      if (seatKeys.includes(key)) place(0, doorZ(p.z), key as Role)
    },
  }
  function platformAtDoor() {
    const pos = startWalk(p.z)
    place(pos.x, pos.z, 'walk')
  }
}

// Follow E in the same coordinate system as her feet, even when her own
// first-person avatar is hidden. Switch parents at the door or gangway.
function companion() {
  const { root, animate } = createCompanion()
  root.name = "Rail · E's T-rex"
  root.scale.setScalar(1.25)
  return (parent: T.Group, feet: T.Vector3, show: boolean, aboard: boolean, dt: number, time: number) => {
    const p = root.position
    if (show && (!root.visible || root.parent !== parent || p.distanceToSquared(feet) > 2.5 ** 2)) {
      parent.add(root)
      p.copy(feet)
      if (aboard) p.x = 0
      p.z += (aboard ? feet.z < 0 : feet.z < rear / 2) ? 0.55 : -0.55
    }
    root.visible = show
    if (!show) return
    const dx = feet.x - p.x, dz = feet.z - p.z
    const gap = Math.hypot(dx, dz)
    const speed = T.MathUtils.clamp((gap - 0.52) * 7, 0, 4)
    if (speed > 0) {
      const step = Math.min(1, speed * dt / gap)
      p.x += dx * step
      p.z += dz * step
      root.rotation.y += angle(Math.atan2(dx, dz) - root.rotation.y) * (1 - Math.exp(-14 * dt))
    }
    p.y = feet.y
    animate(time, Math.min(1, speed) * Math.sin(time * 17))
  }
}

// Keep the first-person camera clear. Attach riders to their coach so they
// stay with the train on bends even when the observer changes cameras.
export function avatar(world: T.Group, train: T.Group[], name: Hero) {
  const { root, animate } = createHero(name, false)
  const rex = name === 'E' ? companion() : undefined
  const node = group(world)
  node.name = 'Rail · ' + name
  const badge = passengerBadge(name)
  badge.visible = true
  badge.scale.multiplyScalar(0.45)
  node.add(root, badge)
  const kit = inspectorKit(root, true)
  root.scale.setScalar(1.38)
  const target = vec()
  let previous = '', stride = 0
  return (pose: Pose, show: boolean, below: boolean, dt: number, time: number, options: {
    coach?: T.Group; inspector?: boolean; indoor?: boolean; jump?: number; showPet?: boolean; seaside?: boolean
  } = {}) => {
    const { coach, inspector = false, indoor, jump = 0, showPet = show } = options
    node.visible = show
    const [x, z, yaw, role, emote] = pose
    const stairs = x > 6.12 && !options.seaside
    const seated = role.startsWith('seat')
    const index = role === 'drive' ? 0 : coachAt(z)
    const parent = coach ?? (role === 'walk' && (stairs || onPlatform({ x })) ? world : train[index])
    const { style, dining } = parent.userData
    node.scale.x = indoor ? 1 : 1 / breadth
    const chairs = seatLayout(style, dining, index)
    const seat = chairs[Number(role.slice(4))] ?? chairs[0]
    const rise = stairs ? depth * (Number(below) - level(z)) : 0
    if (indoor) target.set(x, 0, z)
    else if (seated) target.set(seat.x, 0.45, seat.z)
    else if (role === 'drive') target.set(0, 0.48, -2.74)
    else if (style === 'pacific' && !onPlatform({ x })) {
      const point = teakPose(x, z, parent.userData.tail ? index + 1 : train.length)
      target.set(point.x, .4, point.z - doorZ(z))
    }
    else target.set(x, 0.4 + rise, onPlatform({ x }) ? (train[1].scale.z > 1 ? saloonZ(z) : z) : z - doorZ(z))
    if (!index && parent === train[0] && role === 'walk' && train[0].userData.footplate) {
      const local = footplatePose(x, z)
      target.x = local.x
      target.y += local.rise
    }
    rex?.(parent, target, showPet && role === 'walk', !indoor && !onPlatform({ x }), dt, time)
    if (!show) { previous = ''; return }
    if (role === 'walk') target.y += jump
    const direction = role === 'drive' ? Math.PI : seated ? seatYaw(style, seat, dining) : Math.PI - yaw
    if (node.parent !== parent || previous !== role || target.distanceToSquared(node.position) > 1) {
      if (node.parent !== parent) parent.add(node)
      node.position.copy(target)
      root.rotation.y = direction
    }
    previous = role
    const smoothing = 1 - Math.exp(-25 * dt)
    stride = T.MathUtils.damp(stride, target.distanceToSquared(node.position) > 0.001 ? 1 : 0, 12, dt)
    node.position.lerp(target, smoothing)
    root.rotation.y += angle(direction - root.rotation.y) * smoothing
    kit.visible = inspector
    badge.position.y = inspector ? 1.4 : 1.25
    const beat = Math.sin(time * 9)
    const dance = emote === 'dance'
    const cheer = emote === 'cheer'
    root.rotation.z = dance ? beat * 0.25 : 0
    root.rotation.x = emote === 'bow' ? 0.38 * (1 - Math.cos(time * 4)) : 0
    root.position.y = cheer && !seated ? 0.17 * Math.abs(beat) : 0
    const step = dance ? beat : role === 'walk' ? stride * Math.sin(time * 11) : 0
    animate(time, step, emote === 'wave' || dance, cheer, false, cheer ? 0.93 : 0, seated)
  }
}
