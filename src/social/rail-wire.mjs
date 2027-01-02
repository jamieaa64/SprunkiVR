import { onPromenade, promenade, seatKeys } from '../arcade/rail-walk.mjs'
import { jobActions, basket } from '../arcade/rail-jobs.mjs'
import { hallMessage } from './hall-wire.mjs'
import { careerLine, openLine, maxCareerSpeed, validRun } from '../arcade/rail-career.mjs'
import { careerFleet, lastTrain, trainMask } from '../arcade/rail-fleet.mjs'

// Guest actions are requests. Only a host can place a rider, allocate the
// driving seat, choose rolling stock or advance the service.
// Keep the Valley and Underground wire identifiers stable.
const extra = ['metro', 'skyrail', 'distance', 'seaside', 'newyork']
const line = v => typeof v === 'boolean' || extra.includes(v)
export const destinations = ['valley', 'underground', ...extra].flatMap((name, i) =>
  Array.from({ length: i ? 5 : 6 }, (_, stop) => name + stop))
export const emotes = ['wave', 'dance', 'cheer', 'bow']
export const railActions = [
  ...jobActions,
  'takeKit', 'returnKit', ...['check', 'give', 'catch'].flatMap(action => Array.from({ length: 12 }, (_, seat) => action + seat)),
  'board', 'exitTrain', 'doors', 'pilot', 'coast', 'route', 'village', 'tunnel',
  'drive', 'stand', ...seatKeys, 'dock', 'lights', 'horn',
  'meet', 'transfer', 'lift', 'reverse', 'platform', ...emotes, 'rejoin', 'cabDoor', ...destinations,
]
const travelKeys = [...destinations, 'lift', 'transfer', 'walkway', 'rejoin', 'finishRide']
const stages = ['waiting', 'opening', 'boarding', 'boarded', 'closing', 'ready',
  'reopening', 'running', 'docking', 'arrived', 'leaving']
const number = (v, min, max) => Number.isFinite(v) && v >= min && v <= max
const index = (v, max) => Number.isInteger(v) && number(v, 0, max)
const flag = v => typeof v === 'boolean'
const vector = (v, n) => Array.isArray(v) && v.length === n
const yaw = a => number(a, -Math.PI, Math.PI)

export function validJobs(a) {
  if (!vector(a, 4) || !index(a[0], 4095) || !index(a[1], 15)) return false
  const [done, , host, guest] = a
  const available = i => i === -1 || (index(i, basket) && !(done & (1 << i)))
  return available(host) && available(guest) && (host === -1 || host !== guest)
}

export function validDuty(a) {
  if (!(vector(a, 5) || vector(a, 9)) || !index(a[0], 2) || !index(a[1], 4095) || !index(a[2], 4095) ||
      !index(a[3], 4095) || (a[3] & ~a[2]) || !index(a[4], 255)) return false
  if (a.length === 5) return true
  const [owner, checked, wrong, , , missing, held, chase, ms] = a
  if (!index(missing, 4095) || (missing & ~wrong) || !index(ms, 1e12)) return false
  if (held !== -1 && (!owner || !index(held, 11) || ((missing | checked) & (1 << held)))) return false
  if (chase === -1) return ms === 0
  return !!owner && held === -1 && index(chase, 11) && !!(wrong & ~checked & (1 << chase))
}

function pose(p, route, service) {
  if (!vector(p, 5) || !number(p[1], -7.73, 71.91)) return false
  if (!number(p[0], -.74, 10)) {
    if (route !== 'seaside' || p[3] !== 'walk' || !Number.isFinite(p[0])) return false
    const stop = service[13] ?? service[1]
    if (!onPromenade(p[0], p[1], promenade[stop])) return false
  }
  return yaw(p[2]) && (p[3] === 'walk' || p[3] === 'drive' || seatKeys.includes(p[3])) && (p[4] === false || emotes.includes(p[4]))
}

function service(a, route, career) {
  return (vector(a, 13) || (vector(a, 14) && a[8] === true && index(a[13], route ? 4 : 5))) &&
    index(a[0], 1000000) && index(a[1], route ? 4 : 5) &&
    number(a[2], 0, (route === 'distance' ? 3000 : route === 'seaside' ? 1200 : route === 'newyork' ? 460 : route === 'skyrail' ? 400 : route === 'metro' ? 360 : route ? 320 : 600) + (career || route === 'distance' ? 82 : 35)) && number(a[3], 0, career ? maxCareerSpeed : 33) && stages.includes(a[4]) &&
    number(a[5], 0, 1) && number(a[6], 0, 5) && (a[7] === -1 || a[7] === 1) &&
    flag(a[8]) && (career ? index(a[9], 280) && a[9] % 5 === 0 : [0, 50, 75, 150, 175].includes(a[9])) && number(a[10], -1, 1) &&
    number(a[11], 0, 1e9) && index(a[12], 999999)
}

function stock(a, active, paint, route) {
  if (!vector(a, 3)) return false
  const [style, trains, colours] = a
  // High Speed and blue are always available. Each urban line can lend its own train.
  return index(style, lastTrain) && index(trains, trainMask) && index(colours, 63) &&
    !!(trains & 2) && !!(trains & (1 << style)) && !!(colours & 1) && !!(colours & (1 << paint)) &&
    (route === 'skyrail' ? active === 4 : active === style || (route === true && active === 5) || (route === 'metro' && active === 7) ||
      (route === 'distance' && active === 10) || (route === 'seaside' && active === 12) || (route === 'newyork' && active === 13))
}

export function railMessage(kind, a, host) {
  if (kind === 'shift') return !host && vector(a, 7) && line(a[0]) && index(a[1], 1000000) &&
    index(a[2], lastTrain) && stages.includes(a[3]) &&
    (jobActions.includes(a[4]) || typeof a[4] === 'string' && /^stamp[0-5]$/.test(a[4])) &&
    number(a[5], -.74, 6.12) && number(a[6], -7.73, a[0] === 'distance' ? 50 : 23)
  if (kind === 'separate') return vector(a, 1) && (host ? a[0] === 'spawn' : a[0] === 'spawn' || destinations.includes(a[0]) || a[0] === 'join')
  if (kind === 'jump') return vector(a, 2) && line(a[0]) && index(a[1], 1000000)
  if (kind === 'travel') {
    if (!vector(a, 3) || !index(a[0], 1000000) || !travelKeys.includes(a[1])) return false
    if (destinations.includes(a[1]) && (host ? ['hostOnly', 'guestOnly'].includes(a[2]) : a[2] === 'stay')) return true
    return host ? ['ask', 'wait', 'done', 'cancel'].includes(a[2]) : ['yes', 'no'].includes(a[2])
  }
  if (typeof kind === 'string' && kind.startsWith('hall')) return hallMessage(kind, a, host)
  if (host) {
    const career = vector(a, 12)
    if (career) {
      if (a[1] !== 0 || !validRun(a[11]) || !Array.isArray(a[8]) || !vector(a[9], 3)) return false
      const [balance, , , paint, , active = 8, parked = []] = a[11][0]
      const route = typeof a[0] === 'boolean' ? a[0] ? 'underground' : 'valley' : a[0]
      const owned = parked.reduce((mask, [id]) => mask | (1 << id), 1 << active)
      // Original Valley-only peers also marked Free Play's default express as owned.
      const legacy = a[11][0].length === 5 && a[9][1] === 258
      if ((!openLine(route) && route !== careerLine(active)) || a[4] !== active || a[9][0] !== active ||
          (!legacy && a[9][1] !== owned) || a[9][2] !== (1 | (1 << paint)) ||
          balance !== a[8][12] || paint !== a[5]) return false
    }
    return kind === 'frame' && (vector(a, 10) || ((vector(a, 11) || career) && flag(a[10]))) && line(a[0]) && [-1, 0, 1].includes(a[1]) &&
      service(a[8], a[0], career) && pose(a[2], a[0], a[8]) && pose(a[3], a[0], a[8]) &&
      index(a[4], career ? careerFleet.length - 1 : lastTrain) && index(a[5], 5) && flag(a[6]) &&
      index(a[7], 255) && (career || stock(a[9], a[4], a[5], a[0]))
  }
  return kind === 'action' && vector(a, 4) && line(a[0]) && index(a[1], 1000000) &&
    stages.includes(a[2]) && railActions.includes(a[3])
}
