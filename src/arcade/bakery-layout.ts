// Room coordinates shared by the furniture, collision tests and staff routes.
export const counter = { x: 1.56, z: -0.66, width: 2.56, depth: 0.72, height: 0.69 }
export const bin = { x: -1.95, z: -1.5, radius: 0.34, height: 0.68 }

export function bakeryFloor(x: number, z: number, margin: number) {
  if (
    Math.abs(x - counter.x) < counter.width / 2 + margin &&
    Math.abs(z - counter.z) < counter.depth / 2 + margin
  )
    return counter.height
  if (Math.hypot(x - bin.x, z - bin.z) < bin.radius + margin) return bin.height
  return Math.hypot(x, z) < 1.98 ? 0.065 : 0.027
}

// When a worker needs to cross the counter, walk around its left end.
// Keep the route clear of the register even when returning from the oven.
export function aisleCorner(p: { x: number; z: number }, goal: { x: number; z: number }) {
  const left = counter.x - counter.width / 2 - 0.18
  if (p.x <= left && goal.x <= left) return
  const front = counter.z + counter.depth / 2
  const back = counter.z - counter.depth / 2
  const toBack = p.z > back - 0.16 && goal.z < back - 0.16
  const toFront = p.z < front + 0.16 && goal.z > front + 0.16
  if (!toBack && !toFront) return
  const approach = p.x > left && (toBack ? p.z > front : p.z < back)
  goal.x = left - 0.23
  goal.z = (approach ? toBack : toFront) ? front + 0.32 : back - 0.32
  return true
}
