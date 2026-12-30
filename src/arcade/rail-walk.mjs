// Train-local coordinates. The gap between the two safe areas is walkable
// only across the threshold of the fully open, aligned sliding doors.
export const coaches = ['Cab', 'Lounge', 'Lookout']
export const spacing = 9.05
export const rear = (coaches.length - 1) * spacing
export const coachAt = z => Math.max(0, Math.min(coaches.length - 1, Math.round(z / spacing)))
export const doorZ = z => coachAt(z) * spacing
export const kioskX = 1.68, kioskZ = -1.83
export const platformEdge = 1.48
export const insideEdge = 0.73
export const atDoor = p => p.x > insideEdge && p.x < platformEdge
export const onPlatform = p => p.x >= platformEdge
export const startWalk = (z = 0) => ({ x: 3.48, z: doorZ(z) - 0.36 })
export const seats = [
  { x: -0.61, z: -1.59 },
  { x: 0.61, z: -1.59 },
]
// Both levels share the same horizontal coordinates. The staircase runs
// alongside the tracks between the first and last coach at Central.
export const depth = 6.4
export const landing = 2.6
export const stairX = 8.7
export const level = z => Math.min(1, Math.max(0, (z - landing) / (rear - landing * 2)))
export const onSteps = p => p.x >= 7.4 && p.z > landing && p.z < rear - landing
export const hasShops = (line, station) => station === 0 || station === line.end
export function walkable(x, z, open, central = false, below = false, cars = coaches.length, shops = false) {
  if (shops && x > 5.57 && x < 7.4 && Math.abs(z - spacing) < 1.75) return false
  if (central && x > 6.12) {
    if (x > 10) return false
    if (x >= 7.4 && z >= -2.4 && z <= rear + 2.4) return true
    return Math.abs(z - (below ? rear : 0)) <= 1.12
  }
  if (x >= platformEdge)
    return !(x < kioskX + 0.48 && Math.abs(z - doorZ(z) - kioskZ) < 0.49) &&
      x <= 6.12 && z >= -7.72 && z <= rear + 8.55 &&
      !(x > 4.65 && (z < -5.7 || z > rear + 4.62)) &&
      !(Math.abs(x - 3.45) < 0.35 && Math.abs(z - rear - 6.3) < 0.35)
  const local = z - doorZ(z)
  if (z > (cars - 1) * spacing + 3.68) return false
  if (x > insideEdge) return open && Math.abs(local) <= 0.39
  if (x < -insideEdge || z < -2.02) return false
  // Clear the seat backs, riders and the grab rails. Allow crossing the
  // aisle in the vestibule but never crossing the wall alongside a window.
  return Math.abs(x) <= 0.25 || Math.abs(local) < 0.51
}
export function walk(p, dx, dz, open, central = false, below = false, cars = coaches.length, shops = false) {
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.06))
  for (let i = 0; i < steps; i++) {
    if (walkable(p.x + dx / steps, p.z, open, central, below, cars, shops)) p.x += dx / steps
    if (walkable(p.x, p.z + dz / steps, open, central, below, cars, shops)) p.z += dz / steps
  }
}

// The centre lane runs between two sets of sliding doors. Keep both
// players clear of the columns, benches and planters along the walls.
export const passageX = 3.8
export const passageLength = 12
export function passageStep(p, dx, dz) {
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.06))
  const fits = (x, z) => {
    const side = Math.abs(x - passageX)
    if (z < 0 || z > passageLength || side > 2.02) return false
    if (z < 0.58 || z > passageLength - 0.58) return side < 0.95
    if (Math.abs(z - 6) < 1.59 || Math.abs(z - 6) > 3.35) return side < 1.55
    return true
  }
  for (let i = 0; i < steps; i++) {
    if (fits(p.x + dx / steps, p.z)) p.x += dx / steps
    if (fits(p.x, p.z + dz / steps)) p.z += dz / steps
  }
}

// The host sends positions at 12 Hz. Walk the guest camera locally between
// those samples, keeping the real walker for interactions, saves and boarding.
export function guestWalk() {
  const eye = { x: 0, z: 0 }
  const timeout = 0.35, maxLead = 1.75 * timeout
  let active = false, quiet = 0, age = 0
  return {
    reset() { active = false; age = 0 },
    get position() { return active ? eye : undefined },
    update(host, received, dt, dx, dz, passage, open, central, below, cars, shops) {
      age = received ? 0 : age + dt
      if (!active || Math.hypot(eye.x - host.x, eye.z - host.z) > 1) {
        eye.x = host.x
        eye.z = host.z
        quiet = 0
        active = true
      }
      const moving = (dx || dz) && age < timeout
      if (moving) {
        const step = 1.75 * dt / Math.max(1, Math.hypot(dx, dz))
        if (passage) passageStep(eye, dx * step, dz * step)
        else walk(eye, dx * step, dz * step, open, central, below, cars, shops)
      }
      // Allow the last inputs to reach the host after release. Never keep
      // walking into a stalled connection. Bound the lead to one input timeout.
      quiet = moving ? 0 : quiet + dt
      const x = host.x - eye.x, z = host.z - eye.z
      const gap = Math.hypot(x, z)
      const correction = age >= timeout || quiet > 0.2
        ? (gap < 0.001 ? 1 : 1 - Math.exp(-18 * dt))
        : gap > maxLead ? 1 - maxLead / gap : 0
      eye.x += x * correction
      eye.z += z * correction
    },
  }
}

// Prime the loop just outside earshot. Smoothstep has a flat derivative
// at both ends, including the point where the band releases a silent voice.
export function passengerLevel(distance) {
  if (distance >= 2.2) return -1
  const t = Math.min(1, Math.max(0, (1.95 - distance) / 1.45))
  return 0.78 * t * t * (3 - 2 * t)
}

// Coordinates here move with the train. Aim for a clear spot in the same
// coach, never a gangway, doorway, bench or the gap beside the platform.
export function nearRider(target, cars, central, below, shops) {
  const { x, z } = target
  if (!Number.isFinite(x) || !Number.isFinite(z) || atDoor(target) || onSteps(target)) return
  if (onPlatform(target)) {
    for (const [dx, dz] of [[0, 0.9], [0, -0.9], [0.9, 0], [-0.9, 0]]) {
      const p = { x: x + dx, z: z + dz }
      if (onPlatform(p) && !onSteps(p) && walkable(p.x, p.z, false, central, below, cars, shops)) return p
    }
    return
  }
  if (coachAt(z) >= cars) return
  const door = doorZ(z)
  const aisle = Math.min(door + 3.1, Math.max(door - 1.5, z + (z > door ? -0.9 : 0.9)))
  if (walkable(0, aisle, false, false, false, cars)) return { x: 0, z: aisle }
}
