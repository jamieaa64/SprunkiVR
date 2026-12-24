import { bins } from './rail-cleanup.mjs'

// The platform entrance, map shortcut and hall gates share the same stop rules.
export const hallLines = ['valley', 'underground', 'metro', 'skyrail']
export const gateX = [-8.4, -5.08, 5.08, 8.4]
export const shiftsEnabled = (standalone, paired) => !standalone || paired
export const price = 2
export function hallStep(p, dx, dz, central) {
  const side = central ? 10 : 5.4
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.08))
  const fits = (x, z) => {
    if (z < 2.1 && bins.some(bin => Math.hypot(x - bin.x, z - bin.z) < 0.54)) return false
    if (z < 1.5) return central && z > -4 && gateX.some(mid => Math.abs(x - mid) < 1.08)
    if (z > (central ? 12 : 8) || Math.abs(x) > side) return false
    if (central && z > 11.32 && Math.abs(Math.abs(x) - 5.27) < 1.86) return false
    if (Math.abs(x) > side - 1.32 && Math.abs(z - 6) < 2.35) return false
    return true
  }
  for (let i = 0; i < steps; i++) {
    if (fits(p.x + dx / steps, p.z)) p.x += dx / steps
    if (fits(p.x, p.z + dz / steps)) p.z += dz / steps
  }
  if (p.z < -3.3) {
    p.z = -2.9
    return hallLines[gateX.findIndex(x => Math.abs(x - p.x) < 1.08)]
  }
}

// A short handoff is immediate. Across the hall, aim a gentle toss at the
// other player's chest. They can step aside before the food arrives.
export function passVelocity(p, to) {
  const dx = to.x - p.x, dz = to.z - p.z
  const d = Math.hypot(dx, dz)
  if (d < 1.2) return
  const seconds = 0.26 + 0.091 * d
  return { vx: dx / seconds, vy: (0.84 - p.y) / seconds + 4.905 * seconds, vz: dz / seconds }
}

export function counterStock() {
  const recipes = { pizza: [], bakery: [] }
  let credit = 0
  return {
    recipes,
    serve(key, recipe) {
      const shelf = recipes[key]
      shelf.unshift(recipe)
      if (shelf.length > 3) shelf.pop()
      credit += price
    },
    buy(pay) {
      if (!credit) return pay(price)
      credit -= price
      return true
    },
    get credit() { return credit },
    syncCredit(orders) { credit = orders * price },
  }
}
