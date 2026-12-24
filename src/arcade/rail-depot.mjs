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
const prices = [200, 0, 80, 120, 450, 250, 350, 300, 0]
// Keep browsing order independent of the fleet indexes stored in saves.
export const categories = ['All', 'Trains', 'Underground', 'Metro', 'Monorail']
const groups = [[8, 1, 0, 2, 3], [5, 6], [7], [4]]
const catalogues = [groups.flat(), ...groups]
const careers = [careerOrder, careerOrder.filter(id => careerLine(id) === 'valley'), ...groups.slice(1)]
const owns = (mask, i) => !!(mask & (1 << i))
const all = n => (1 << n) - 1

export function depot(saved) {
  // Honour colours earned by reaching a balance before the depot existed.
  const old = saved?.balance >= 250 ? 7 : saved?.balance >= 100 ? 3 : 1
  let trains = (saved?.trains ?? 2) | 2
  let colours = (saved?.colours ?? old) | 1
  let style = owns(trains, saved?.style ?? 1) ? saved?.style ?? 1 : 1
  let paint = owns(colours, saved?.paint ?? 0) ? saved?.paint ?? 0 : 0
  let lists = catalogues
  let initial = style, candidate = style, tint = paint, category = 0
  const unlock = () => {
    trains = all(fleet.length)
    colours = all(paints.length)
  }
  if (saved?.unlocked) {
    unlock()
    paint = tint = saved.paint
  }
  const trainCost = () => owns(trains, candidate) ? 0 : prices[candidate]
  const paintCost = (i = tint) => owns(colours, i) ? 0 : paints[i][2]
  const cost = () => trainCost() + paintCost()
  return {
    begin(careerStyle = -1) {
      lists = careerStyle < 0 ? catalogues : careers
      initial = candidate = careerStyle < 0 ? style : careerStyle
      tint = paint
      category = 0
    },
    get candidate() { return candidate },
    browse(id) {
      if (!Number.isInteger(id) || !lists[id]) return
      category = id
      const items = lists[id]
      if (!items.includes(candidate)) candidate = items.includes(initial) ? initial : items[0]
    },
    inspect(id) {
      if (!lists[0].includes(id)) return
      if (!lists[category].includes(id)) category = 0
      candidate = id
    },
    cycle(direction) {
      const items = lists[category]
      candidate = items[(items.indexOf(candidate) + direction + items.length) % items.length]
    },
    preview(i) {
      if (Number.isInteger(i) && paints[i]) tint = i
    },
    apply(trip) {
      if (!trip.spend(cost())) return false
      trains |= 1 << candidate
      colours |= 1 << tint
      initial = style = candidate
      paint = tint
      return true
    },
    unlock, trainCost, paintCost, cost,
    get unlocked() { return trains === all(fleet.length) && colours === all(paints.length) },
    get equipped() { return style === candidate && paint === tint },
    get selected() { return fleet[style] },
    get example() { return (lists === careers ? careerFleet : fleet)[candidate] },
    get category() { return category },
    get count() { return lists[category].length },
    get number() { return lists[category].indexOf(candidate) + 1 },
    get paint() { return paint },
    get tint() { return tint },
    paintName: (i = tint) => paints[i][0] + (fleet[candidate][0] === 'electric' ? ' stripe' : ''),
    stock: () => [style, trains, colours],
    follow(stock, colour) {
      // Keep the guest's preview on the train and paint they are inspecting.
      ;[style, trains, colours] = stock
      paint = colour
    },
    save: () => ({ style, trains, colours }),
  }
}
