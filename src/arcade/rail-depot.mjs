import { careerLine, careerOrder } from './rail-career.mjs'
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
// Use one set of bay IDs in both modes. Only Free Play saves and network
// frames use the older fleet order, where Electric and Valley Local swap.
const freeSlots = careerFleet.map(([key]) => fleet.findIndex(([style]) => style === key))
const group = (id, label, line) => ({ id, label, bays: careerOrder.filter(i => careerLine(i) === line) })
export const categories = [
  group(1, 'Trains', 'valley'),
  group(2, 'Underground', 'underground'),
  group(3, 'Metro', 'metro'),
  group(4, 'Monorail', 'skyrail'),
  group(5, 'Long Distance', 'distance'),
  group(6, 'Seaside', 'seaside'),
  group(7, 'New York', 'newyork'),
  { id: 0, label: 'All', bays: careerOrder },
]
const tabFor = bay => categories.find(tab => tab.bays.includes(bay)) ?? categories[0]
const owns = (mask, i) => !!(mask & (1 << i))
const all = n => (1 << n) - 1

export function depot(saved) {
  // Honour colours earned by reaching a balance before the depot existed.
  const old = saved?.balance >= 250 ? 7 : saved?.balance >= 100 ? 3 : 1
  const trains = all(fleet.length)
  let colours = (saved?.colours ?? old) | 1
  let style = owns(trains, saved?.style ?? 1) ? saved?.style ?? 1 : 1
  let paint = owns(colours, saved?.paint ?? 0) ? saved?.paint ?? 0 : 0
  let initial = freeSlots.indexOf(style), candidate = initial, tint = paint, tab = tabFor(initial)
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
      initial = candidate = careerStyle < 0 ? freeSlots.indexOf(style) : careerStyle
      tint = paint
      tab = tabFor(initial)
    },
    get candidate() { return candidate },
    browse(id, freePlay = false) {
      const next = categories.find(item => item.id === id)
      if (!next) return
      tab = freePlay && id === 5 ? { ...next, bays: [...next.bays, 1, 9] } : next
      if (!tab.bays.includes(candidate)) candidate = tab.bays.includes(initial) ? initial : tab.bays[0]
    },
    inspect(id) {
      if (tab.bays.includes(id)) candidate = id
    },
    cycle(direction) {
      const items = tab.bays
      candidate = items[(items.indexOf(candidate) + direction + items.length) % items.length]
    },
    preview(i) {
      if (Number.isInteger(i) && paints[i]) tint = i
    },
    // Guest trains are session-only. A locked colour can never be bought here.
    spawn() {
      if (cost()) return false
      initial = candidate
      style = freeSlots[candidate]
      paint = tint
      return true
    },
    apply(trip) {
      if (!trip.spend(cost())) return false
      colours |= 1 << tint
      initial = candidate
      style = freeSlots[candidate]
      paint = tint
      return true
    },
    unlock, trainCost, paintCost, cost,
    get unlocked() { return trains === all(fleet.length) && colours === all(paints.length) },
    get equipped() { return style === freeSlots[candidate] && paint === tint },
    get selected() { return fleet[style] },
    get example() { return careerFleet[candidate] },
    get tab() { return tab },
    get count() { return tab.bays.length },
    get number() { return tab.bays.indexOf(candidate) + 1 },
    get paint() { return paint },
    get tint() { return tint },
    paintName: (i = tint) => paints[i][0] + (careerFleet[candidate][0] === 'electric' ? ' stripe' : ''),
    stock: () => [style, trains, colours],
    follow(stock, colour) {
      // Keep the guest's preview on the train and paint they are inspecting.
      ;[style, , colours] = stock
      paint = colour
    },
    save: () => ({ style, trains, colours }),
  }
}
