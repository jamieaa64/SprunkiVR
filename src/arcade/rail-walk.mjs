import { banks, pairedSeats } from './rail-dimensions.mjs'
// Train-local coordinates. The gap between the two safe areas is walkable
// only across the threshold of the fully open, aligned sliding doors.
export const coaches = ['Cab', 'Lounge', 'Lookout']
export const longCoaches = [...coaches, 'Dining', 'Saloon', 'Observation']
export const spacing = 9.05
// Keep the saved, walkable coach coordinates stable. The full-length teak
// saloons start beyond the first gangway and have longer window bays.
export const saloonLength = 1.5
export const saloonZ = z => z + Math.max(0, z - spacing / 2) * (saloonLength - 1)
// Ease the aisle across beside the water tank and back into the centred
// gangway. Keep collision, input and network coordinates in logical metres.
export function footplatePose(x, z) {
  function ease(a, b) {
    const t = Math.min(1, Math.max(0, (z - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const side = ease(-0.27, 0.58) * (1 - ease(3.36, 4.18))
  const rise = (0.24 + 0.063 * (1 - side)) * (1 - ease(3.21, 4.29))
  return { x: x * (1 - 0.76 * side) + side * 0.493, rise }
}
export const rear = (coaches.length - 1) * spacing
// The last coach opens opposite a level public boardwalk. Share the
// limits with the scenery, guest prediction and room frame validation.
export const promenade = [24, 53, 46, 39, 85]
export const onPromenade = (x, z, end) => x > 6.12 && x <= end && Math.abs(z - rear) <= 1.62
export const coachAt = z => Math.max(0, Math.min(longCoaches.length - 1, Math.round(z / spacing)))
export const doorZ = z => coachAt(z) * spacing
export const kioskX = 1.68, kioskZ = -1.83
export const platformEdge = 1.48
export const insideEdge = 0.73
export const atDoor = p => p.x > insideEdge && p.x < platformEdge
export const onPlatform = p => p.x >= platformEdge
export const startWalk = (z = 0) => ({ x: 3.48, z: doorZ(z) - 0.36 })
// Keep the first pair at indices 0 and 1 for keyboard seating and old
// room frames. The remaining rows follow the actual cushion centres.
const layout = rows => rows.flatMap(z => [-.61, .61].map(x => ({ x, z })))
export const seats = layout([-1.59, 1.59, 2.94])
const pairs = rows => banks.flatMap(offset => rows.flatMap(z => [-offset, offset].map(x => ({ x, z }))))
const teak = pairs([-1.59, 1.59, 2.94, -2.94])
const transverse = pairs([-1.59, 1.59, 2.94])
const metro = layout([-1.297, 1.297, 2.647, -1.883, 1.883, 3.233])
const buckets = layout([-1.59, 1.59, 2.94, 2.265])
const bench = layout([-1.59, 1.59, 2.94, 2.265, -1.07, -1.99, 1.045, 3.48])
export const seatKeys = bench.map((_, i) => 'seat' + i)
export const pacificCoaches = ['Cab', 'First Class', 'Second Class · Compartments', 'Dining Car', 'Second Class', 'Observation']
const facing = xs => [-1.59, 1.59, 2.94, -2.94].flatMap(z => xs.map(x => ({ x, z })))
const firstClass = facing([-banks[0], .65, -banks[1]])
const compartments = facing([-.74, .1, -.32])
export function passengerX(style, coach, side, fallback = .54) {
  if (style === 'pacific') return seatLayout(style, false, coach)[side > 0 ? 1 : 0].x
  return side * (pairedSeats(style) ? banks[0] : fallback)
}
export function seatLayout(style, dining = false, coach = 0) {
  if (style === 'pacific') return coach === 1 ? firstClass : coach === 2 ? compartments : teak
  if (dining || pairedSeats(style)) return transverse
  if (style === 'metro') return metro
  if (style === 'gotham') return buckets
  if (style === 'tube' || style === 'coast' || style === 'rivet') return bench
  return seats
}
export function seatExists(style, dining, i, coach = 0) {
  const pos = seatLayout(style, dining, coach)[i]
  if (!pos) return false
  return i < 6 || dining || !((style === 'coast' && pos.x > 0) || (style === 'rivet' && pos.x < 0))
}

// Heading relative to +Z for the camera and the seated Sprunki.
export function seatYaw(style, { x, z }, dining = false) {
  if (style === 'pacific') return (Math.abs(z) > 2) === (z > 0) ? Math.PI : 0
  if (dining) return z > 2 ? Math.PI : 0
  if (['wood', 'brick', 'heritage', 'tube', 'metro', 'gotham', 'mono'].includes(style) ||
    (style === 'coast' && x < 0) || (style === 'rivet' && x > 0)) return -Math.sign(x) * Math.PI / 2
  return z > 2 || (z > 0 && ['express', 'swift'].includes(style)) ? Math.PI : 0
}
// Both levels share the same horizontal coordinates. The staircase runs
// alongside the tracks between the first and last coach at Central.
export const depth = 6.4
export const landing = 2.6
export const stairX = 8.7
export const level = z => Math.min(1, Math.max(0, (z - landing) / (rear - landing * 2)))
export const onSteps = p => p.x >= 7.4 && p.z > landing && p.z < rear - landing
export const hasShops = (line, station) => station === 0 || station === line.end
// Keep the same coach IDs on the wire even on the projecting rear deck.
// The side corridor returns to centre at both ends and the boarding doors.
export function teakPose(x, z, cars) {
  const coach = coachAt(z), local = z - coach * spacing
  if (coach === 2) {
    const t = Math.min(1, Math.max(0, (Math.abs(local) - .48) / .49),
      Math.max(0, (4.1 - Math.abs(local)) / .62))
    const corridor = .64 + .52 * x + Math.min(0, x + .25) * 2.25
    x += (corridor - x) * t * t * (3 - 2 * t)
  }
  if (coach === cars - 1) z += Math.max(0, local - 3.68) * .8
  return { x, z }
}
export function balconyDoor() {
  let open = false
  return {
    get open() { return open },
    near(z, cars) { return z > (cars - 1) * spacing + 1.2 },
    canToggle(z, cars) { return this.near(z, cars) && z <= (cars - 1) * spacing + 3.68 },
    toggle(z, cars) {
      if (this.canToggle(z, cars)) open = !open
    },
    update(z, cars) {
      if (!this.near(z, cars)) open = false
    },
  }
}
export function walkable(x, z, open, central = false, below = false, cars = coaches.length, shops = false, end = 0, pacific = false, balcony = false) {
  if (onPromenade(x, z, end)) return true
  if (shops && x > 5.57 && x < 7.4 && Math.abs(z - spacing) < 1.75) return false
  if (central && x > 6.12) {
    if (x > 10) return false
    if (x >= 7.4 && z >= -2.4 && z <= rear + 2.4) return true
    return Math.abs(z - (below ? rear : 0)) <= 1.12
  }
  const back = Math.max(rear, (cars - 1) * spacing)
  if (x >= platformEdge)
    return !(x < kioskX + 0.48 && Math.abs(z - doorZ(z) - kioskZ) < 0.49) &&
      x <= 6.12 && z >= -7.72 && z <= back + 8.55 &&
      !(x > 4.65 && (z < -5.7 || z > back + 4.62)) &&
      !(cars <= 3 && Math.abs(x - 3.45) < 0.35 && Math.abs(z - rear - 6.3) < 0.35)
  const local = z - doorZ(z)
  if (z > (cars - 1) * spacing + 3.68)
    return pacific && balcony && z <= (cars - 1) * spacing + 4.49 && Math.abs(x) <= (local > 4.13 ? .69 : .25)
  if (x > insideEdge) return open && Math.abs(local) <= 0.39
  if (x < -insideEdge || z < -2.02) return false
  if (pacific && coachAt(z) === 2 && Math.abs(Math.abs(local) - 2.265) < .23 && x < 0) return true
  // Clear the seat backs, riders and the grab rails. Allow crossing the
  // aisle in the vestibule but never crossing the wall alongside a window.
  return Math.abs(x) <= 0.25 || Math.abs(local) < 0.51
}
export function walk(p, dx, dz, open, central = false, below = false, cars = coaches.length, shops = false, end = 0, pacific = false, balcony = false) {
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.06))
  for (let i = 0; i < steps; i++) {
    // Guide a rider standing at a corner of the deck back between the leaves.
    if (pacific && balcony && dz < 0 && Math.abs(dx) < -.2 * dz && p.z > (cars - 1) * spacing + 4.13)
      p.x -= Math.sign(p.x) * Math.min(Math.abs(p.x), -dz / steps)
    if (walkable(p.x + dx / steps, p.z, open, central, below, cars, shops, end, pacific, balcony)) p.x += dx / steps
    if (walkable(p.x, p.z + dz / steps, open, central, below, cars, shops, end, pacific, balcony)) p.z += dz / steps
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

// Walk locally, keeping the host's position authoritative for boarding,
// interactions and saves. A 12 Hz snapshot already includes all inputs up to
// its acknowledgement. Replay only the newer steps, even after stick release.
export function guestWalk() {
  const eye = { x: 0, z: 0 }, target = { x: 0, z: 0 }
  const pending = []
  let active = false, age = 0, duration = 0
  return {
    reset() { active = false; age = 0; duration = 0; pending.length = 0 },
    get position() { return active ? eye : undefined },
    update(host, received, dt, dx, dz, passage, open, central, below, cars, shops, sequence, ack, end = 0, pacific = false) {
      const advance = (p, step) => {
        if (passage) passageStep(p, step.x, step.z)
        else walk(p, step.x, step.z, open, central, below, cars, shops, end, pacific, pacific)
      }
      age = received ? 0 : age + dt
      // Freeze on missing snapshots before falling back to the last safe
      // position. A brief gap must not throw away the unconfirmed steps.
      const stalled = age >= 0.35
      if (!active || received || age >= 0.8) {
        while (pending.length && (age >= 0.8 || pending[0].sequence <= ack))
          duration -= pending.shift().dt
        Object.assign(target, host)
        for (const step of pending) advance(target, step)
        if (!active || Math.hypot(eye.x - target.x, eye.z - target.z) > 1)
          Object.assign(eye, target)
        active = true
      }
      // Bound both memory and prediction if the other player stops confirming.
      if (!stalled && (dx || dz) && pending.length < 240 && duration < 1.6) {
        const scale = 1.75 * dt / Math.max(1, Math.hypot(dx, dz))
        const step = { sequence, dt, x: dx * scale, z: dz * scale }
        pending.push(step)
        duration += dt
        advance(target, step)
        advance(eye, step)
      }
      const x = target.x - eye.x, z = target.z - eye.z
      const gap = Math.hypot(x, z)
      // Cheetah may hold one sample across several verified ticks during
      // jitter. Don't chase a transient discrepancy while those steps are
      // still in flight. Reconcile fully once the host catches up.
      if (pending.length && gap < 1.75 * 0.2) return
      const correction = gap < 0.001 ? 1 : 1 - Math.exp(-12 * dt)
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
export function nearRider(target, cars, central, below, shops, end = 0) {
  const { x, z } = target
  if (!Number.isFinite(x) || !Number.isFinite(z) || atDoor(target) || onSteps(target)) return
  if (onPlatform(target)) {
    for (const [dx, dz] of [[0, 0.9], [0, -0.9], [0.9, 0], [-0.9, 0]]) {
      const p = { x: x + dx, z: z + dz }
      if (onPlatform(p) && !onSteps(p) && walkable(p.x, p.z, false, central, below, cars, shops, end)) return p
    }
    return
  }
  if (coachAt(z) >= cars) return
  const door = doorZ(z)
  const aisle = Math.min(door + 3.1, Math.max(door - 1.5, z + (z > door ? -0.9 : 0.9)))
  if (walkable(0, aisle, false, false, false, cars)) return { x: 0, z: aisle }
}

// Animate the guest's door panels between snapshots. Only the host changes
// the platform crossing, passenger transfer and departure state.
export function guestDoors() {
  let shown, pending = '', remaining = 0
  return {
    reset() {
      shown = undefined
      pending = ''
    },
    request(stage) {
      if (['waiting', 'arrived', 'ready', 'boarded'].includes(stage)) {
        pending = stage
        remaining = 1.2
      }
    },
    update(dt, stage, door) {
      shown ??= door
      remaining -= dt
      if (pending !== stage || remaining <= 0) pending = ''
      // Leave a visible gap until a close is accepted, and never show a
      // completely open doorway before the host allows boarding.
      let target = door
      if (pending) target = pending === 'boarded' ? 0.16 : 0.84
      else if (stage === 'opening' || stage === 'reopening') target = Math.max(0.96, door)
      else if (stage === 'closing') target = 0
      const step = 1.4 * dt
      shown += Math.max(-step, Math.min(step, target - shown))
      return shown
    },
  }
}
