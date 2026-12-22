import { fleet as city } from './railway.mjs'

// Save and wire IDs are positional. Preserve the original streamlined
// train at 1 and append the commuter without expanding City's catalogue.
/** @type {typeof city} */
export const fleet = [...city]
fleet[1] = ['express', 'High Speed', '#eefaff', '#147dc5', 327]
fleet.push(['electric', 'Electric', '#fafcf4', '#008168', 384])
export const lastTrain = fleet.length - 1
export const trainMask = (1 << fleet.length) - 1
export const engine = id => fleet.find(([key]) => key === id) ?? fleet[1]
