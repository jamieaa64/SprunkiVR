import { fleet as city } from './railway.mjs'

// Save and wire IDs are positional. Preserve the original streamlined
// train at 1 and append the commuter without expanding City's catalogue.
/** @type {typeof city} */
export const fleet = [...city]
fleet[1] = ['express', 'High Speed', '#eefaff', '#147dc5', 327]
fleet[5] = ['tube', 'Echo', '#22435a', '#ffab3d', 294]
fleet[6] = ['heritage', 'Lantern', '#ad2434', '#f6d090', 247]
fleet.push(['electric', 'Electric', '#fafcf4', '#008168', 384])
// Career saves already use 8 for the starter. Keep Free Play slot 8
// as Electric and give that train its own purchasable Career slot.
export const careerFleet = [...fleet, fleet[8]]
careerFleet[8] = ['local', 'Valley Local', '#fff2cd', '#147dc5', 296]
fleet.push(careerFleet[8])
export const lastTrain = fleet.length - 1
export const trainMask = (1 << fleet.length) - 1
export const engine = id => careerFleet.find(([key]) => key === id) ?? fleet[1]
