import { tread, capWidth } from './rail-dimensions.mjs'
import * as T from 'three'
import { bake, box, group } from './common'
import { branchX, fork, merge, type service } from './valley.mjs'
import { branchAspect, movePoints } from './rail-signalling.mjs'
import { signal } from './rail-signals'

export const bladeLength = 12
const throwWidth = 0.28

// Each blade pivots at the fixed inner rail. The open blade pulls away
// from its stock rail while the opposite tip closes against the other one.
function turnout(world: T.Group, at: number) {
  const root = group(world)
  const direction = at === fork ? 1 : -1
  const blades = [-1, 1].map(side => {
    const x = (u: number) => branchX(fork + u, side) - side * tread
    const hinge = group(root, x(bladeLength), 0, -direction * bladeLength)
    for (let u = 0; u < bladeLength; u += 2) {
      const dx = x(u + 2) - x(u)
      const part = group(hinge, x(u) + dx / 2 - hinge.position.x, 0, direction * (bladeLength - u - 1))
      part.rotation.y = -direction * Math.atan2(dx, 2)
      const length = Math.hypot(2, dx) + 0.015
      box(part, '#394359', 0, -0.17, 0, capWidth * .8, 0.092, length)
      box(part, '#f4faff', 0, -0.108, 0, capWidth, 0.028, length)
    }
    return { hinge: bake(hinge), side }
  })
  const motor = group(root, 1.34, 0, -direction)
  box(motor, '#313d51', 0, -0.13, 0, 0.56, 0.29, 0.85)
  box(motor, '#ffad25', 0, 0.044, 0, 0.52, 0.08, 0.8)
  for (const z of [-0.25, 0, 0.25]) box(motor, '#202735', 0, 0.09, z, 0.53, 0.022, 0.1)
  bake(motor)
  const tie = group(root, 0, -0.18, -direction)
  box(tie, '#ffc343', 0.53, 0, 0, 1.96, 0.06, 0.137)
  for (const side of [-1, 1]) box(tie, '#f6901a', side * 0.41, 0, 0, 0.17, 0.083, 0.22)
  bake(tie)
  return (distance: number, active: boolean, position: number) => {
    root.position.z = distance - at
    root.visible = active && Math.abs(root.position.z) < 203
    if (!root.visible) return
    tie.position.x = -position * throwWidth / 2
    for (const { hinge, side } of blades)
      hinge.rotation.y = direction * (side - position) * throwWidth / (2 * bladeLength)
  }
}

export function junction(world: T.Group) {
  const entry = turnout(world, fork), exit = turnout(world, merge)
  const left = signal(world, branchX(fork + 36, -1) + 1.62, fork + 36)
  const right = signal(world, branchX(fork + 36, 1) + 1.62, fork + 36)
  // A mechanical arrow stays legible from the cab even at a standstill.
  const indicator = group(world, 1.59, 0.81)
  const post = group(indicator)
  box(post, '#192a40', 0, -0.44, 0, 0.105, 0.88, 0.1)
  box(post, '#ffc343', 0, 0, 0, 1.23, 1.05, 0.14)
  box(post, '#192a40', 0, 0, 0.07, 1.13, 0.95, 0.1)
  bake(post)
  const arrow = group(indicator, 0, 0, 0.14)
  box(arrow, '#fffbed', -0.05, 0, 0, 0.73, 0.14, 0.04)
  for (const side of [-1, 1])
    box(arrow, '#fffbed', 0.19, side * 0.14, 0, 0.46, 0.14, 0.04).rotation.z = -side * Math.PI / 4
  bake(arrow)
  let position = -1
  return (trip: ReturnType<typeof service>, dt: number) => {
    const { distance, split, route } = trip
    position = movePoints(position, trip, dt)
    indicator.position.z = distance - fork - 1
    indicator.visible = split && Math.abs(indicator.position.z) < 160
    arrow.rotation.z = (1 - position) * Math.PI / 2
    entry(distance, split, position)
    exit(distance, split, position)
    left(distance, branchAspect(position, route, -1), split)
    right(distance, branchAspect(position, route, 1), split)
  }
}
