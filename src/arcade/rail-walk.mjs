// Train-local coordinates. The gap between the two safe areas is walkable
// only across the threshold of the fully open, aligned sliding doors.
export const coaches = ['Cab', 'Lounge', 'Lookout']
export const spacing = 8.6
export const rear = (coaches.length - 1) * spacing
export const coachAt = z => Math.max(0, Math.min(coaches.length - 1, Math.round(z / spacing)))
export const doorZ = z => coachAt(z) * spacing
export const platformEdge = 1.48
export const insideEdge = 0.73
export const atDoor = p => p.x > insideEdge && p.x < platformEdge
export const onPlatform = p => p.x >= platformEdge
export const startWalk = (z = 0) => ({ x: 3.48, z: doorZ(z) - 0.36 })
export const seats = [
  { x: -0.61, z: -1.59 },
  { x: 0.61, z: -1.59 },
]
export function walkable(x, z, open) {
  if (x >= platformEdge)
    return x <= 6.12 && z >= -7.72 && z <= rear + 8.55 &&
      !(x > 4.65 && (z < -5.7 || z > rear + 4.62)) &&
      !(Math.abs(x - 3.45) < 0.35 && Math.abs(z - rear - 6.3) < 0.35)
  const local = z - doorZ(z)
  if (x > insideEdge) return open && Math.abs(local) <= 0.39
  if (x < -insideEdge || z < -2.02 || z > rear + 3.68) return false
  // Clear the seat backs, riders and the grab rails. Allow crossing the
  // aisle in the vestibule but never crossing the wall alongside a window.
  return Math.abs(x) <= 0.25 || Math.abs(local) < 0.51
}
export function walk(p, dx, dz, open) {
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.06))
  for (let i = 0; i < steps; i++) {
    if (walkable(p.x + dx / steps, p.z, open)) p.x += dx / steps
    if (walkable(p.x, p.z + dz / steps, open)) p.z += dz / steps
  }
}
