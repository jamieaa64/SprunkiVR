import * as T from 'three'
import { vec } from './common'

export type HomeStyle = 'studio' | 'cottage' | 'villa'

// Starter lots 4,4 and 4,6 are studios. The east house has a kitchen and a
// washroom wing from day one. Local leisure upgrades make room for a bedroom.
export const homeStyle = (variant: number, upgraded: boolean): HomeStyle =>
  upgraded ? 'villa' : [1, 2, 5].includes(variant) ? 'cottage' : 'studio'

const wing = 3.4
type Zone = 'Kitchen' | 'Lounge' | 'Bedroom' | 'Bathroom' | 'Toilet'
type Gate = { x: number; z: number; dx: number; dz: number; from: Zone; to: Zone }
type Wall = { x: number; z: number; w: number; d: number }
export function floorPlan(style: HomeStyle) {
  const wide = style !== 'studio'
  const deep = style === 'villa'
  const extension = wide ? wing : 0
  const rear = deep ? wing : 0
  const width = 4 + extension
  const limits = { left: -width + 0.45, right: width - 0.45, front: 3.55, back: -3.55 - rear }
  const walls: Wall[] = []
  const gates: Gate[] = []
  function gate(
    from: Zone,
    to: Zone,
    x: number,
    z: number,
    dx: number,
    dz: number,
    a: number,
    b: number,
  ) {
    gates.push({ x, z, dx, dz, from, to })
    const center = dx ? z : x
    for (const [lo, hi] of [
      [a, center - 0.93],
      [center + 0.93, b],
    ]) {
      const mid = (lo + hi) / 2
      if (mid <= lo) continue
      walls.push(dx ? { x, z: mid, w: 0.14, d: hi - lo } : { x: mid, z, w: hi - lo, d: 0.14 })
    }
  }
  if (wide) {
    gate('Lounge', 'Kitchen', -4, 0.22, -1, 0, -4, 4)
    gate('Lounge', 'Bathroom', 4, 2.1, 1, 0, -4, 4)
    gate('Bathroom', 'Toilet', 5.25, 0, 0, -1, 4, width)
    if (deep) gate('Lounge', 'Bedroom', 0, -3.26, 0, -1, -4, 4)
  }
  const walls3d = walls.map(({ x, z, w, d }) =>
    new T.Box3().setFromCenterAndSize(vec(x, 1.75, z), vec(w, 3.5, d)),
  )
  // The bedroom projects beyond the two side wings. Its outer corners
  // should also block reaching through a wall with the controller.
  if (deep) {
    const corner = 4 + wing / 2
    for (const side of [-1, 1])
      walls3d.push(
        new T.Box3().setFromCenterAndSize(vec(side * corner, 1.75, -corner), vec(wing, 3.5, wing)),
      )
  }
  const point = vec()
  function range(ray: T.Ray) {
    let nearest = Infinity
    for (const wall of walls3d) {
      if (ray.intersectBox(wall, point)) nearest = Math.min(nearest, point.distanceTo(ray.origin))
    }
    return nearest
  }
  function solid(x: number, z: number, margin = 0) {
    if (deep && Math.abs(x) > 3.94 - margin && z < -3.94 + margin) return true
    for (const wall of walls) {
      if (Math.abs(x - wall.x) < wall.w / 2 + margin && Math.abs(z - wall.z) < wall.d / 2 + margin)
        return true
    }
    return false
  }
  function zone(x: number, z: number): Zone {
    if (wide && x < -4) return 'Kitchen'
    if (wide && x > 4) return z < 0 ? 'Toilet' : 'Bathroom'
    return deep && z < -3.26 ? 'Bedroom' : 'Lounge'
  }

  // Rooms form a tree, with the WC reached through the bathroom. Route both
  // daily routines and rescue trips to dropped toys through the door centres.
  const across = (g: Gate, room: Zone) =>
    g.to === room || (g.to === 'Bathroom' && room === 'Toilet')
  function steer(at: T.Vector3, goal: T.Vector3) {
    const a = zone(at.x, at.z),
      b = zone(goal.x, goal.z)
    if (a === b) return false
    // Prefer going out of the current room before entering the next one.
    const g =
      gates.find((d) => d.to === a && !across(d, b)) ??
      gates.find((d) => d.from === a && across(d, b))
    if (!g) return false
    const sign = g.from === a ? 1 : -1
    const lateral = Math.abs(g.dx ? at.z - g.z : at.x - g.x)
    const step = (lateral > 0.43 ? -0.48 : 0.44) * sign
    goal.set(g.x + g.dx * step, 0, g.z + g.dz * step)
    return true
  }
  return { style, width, extension, rear, limits, gates, walls, range, solid, zone, steer }
}
export type FloorPlan = ReturnType<typeof floorPlan>
