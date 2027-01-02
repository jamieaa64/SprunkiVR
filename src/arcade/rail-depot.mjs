import { careerOrder } from './rail-career.mjs'
import { careerFleet, fleet } from './rail-fleet.mjs'

// Keep the original three paint slots in order.
/** @type {[string, string, number][]} */
export const paints = [
  ['Coast blue', '#147dc5', 0],
  ['Berry red', '#ae326e', 100],
  ['Forest green', '#008269', 250],
  ['Tangerine', '#ec641c', 75],
  ['Violet', '#7849d6', 150],
  ['Sunshine', '#ffbc18', 200],
]
// Slot zero restores the original enamel on tender engines. Keep the
// saved paint index and the free colour's price common across the fleet.
/** @type {Record<string, [string, string]>} */
export const liveries = {
  pacific: ['Sprunkiman green', '#257044'],
  swift: ['Skimmer blue', '#2352a1'],
  king: ['Royal purple', '#682b86'],
}
export const trainPaint = (style, i) => i === 0 && liveries[style] ? liveries[style] : paints[i]

// Use one set of bay IDs in both modes. Only Free Play saves and network
// frames use the older fleet order, where Electric and Valley Local swap.
const freeSlots = careerFleet.map(([key]) => fleet.findIndex(([style]) => style === key))
const owns = (mask, i) => !!(mask & (1 << i))
const all = n => (1 << n) - 1

export function depot(saved) {
  // Honour colours earned by reaching a balance before the depot existed.
  const old = saved?.balance >= 250 ? 7 : saved?.balance >= 100 ? 3 : 1
  const trains = all(fleet.length)
  let colours = (saved?.colours ?? old) | 1
  let style = owns(trains, saved?.style ?? 1) ? saved?.style ?? 1 : 1
  let paint = owns(colours, saved?.paint ?? 0) ? saved?.paint ?? 0 : 0
  let candidate = freeSlots.indexOf(style), tint = paint
  const unlock = () => {
    colours = all(paints.length)
  }
  if (saved?.unlocked) {
    unlock()
    paint = tint = saved.paint
  }
  const trainCost = () => 0
  const paintCost = (i = tint) => owns(colours, i) ? 0 : paints[i][2]
  const cost = () => trainCost() + paintCost()
  return {
    begin(careerStyle = -1) {
      candidate = careerStyle < 0 ? freeSlots.indexOf(style) : careerStyle
      tint = paint
    },
    get candidate() { return candidate },
    inspect(id) {
      if (careerOrder.includes(id)) candidate = id
    },
    cycle(direction) {
      const items = careerOrder
      candidate = items[(items.indexOf(candidate) + direction + items.length) % items.length]
    },
    preview(i) {
      if (Number.isInteger(i) && paints[i]) tint = i
    },
    // Guest trains are session-only. A locked colour can never be bought here.
    spawn() {
      if (cost()) return false
      style = freeSlots[candidate]
      paint = tint
      return true
    },
    apply(trip) {
      if (!trip.spend(cost())) return false
      colours |= 1 << tint
      style = freeSlots[candidate]
      paint = tint
      return true
    },
    unlock, trainCost, paintCost, cost,
    get unlocked() { return trains === all(fleet.length) && colours === all(paints.length) },
    get equipped() { return style === freeSlots[candidate] && paint === tint },
    get selected() { return fleet[style] },
    get example() { return careerFleet[candidate] },
    get count() { return careerOrder.length },
    get number() { return careerOrder.indexOf(candidate) + 1 },
    get paint() { return paint },
    get tint() { return tint },
    paintName: (i = tint) => trainPaint(careerFleet[candidate][0], i)[0] + (careerFleet[candidate][0] === 'electric' ? ' stripe' : ''),
    stock: () => [style, trains, colours],
    follow(stock, colour) {
      // Keep the guest's preview on the train and paint they are inspecting.
      ;[style, , colours] = stock
      paint = colour
    },
    save: () => ({ style, trains, colours }),
  }
}
