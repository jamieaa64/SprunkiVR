import { perMph } from './rail-engines.mjs'
import { valleyLine, cavernLine, metroLine, skyrailLine, distanceLine, seasideLine, newYorkLine } from './valley.mjs'

// One clock for the whole network. Services are one station apart.
// At any instant a train dwells or advances exactly one stop per period.
export const routes = [valleyLine, cavernLine, metroLine, skyrailLine, distanceLine, seasideLine, newYorkLine]
export const labels = ['Valley Line', 'Underground', 'City Metro', 'Skyrail', 'Long Distance', 'Seaside', 'New York Underground']
const periods = [60, 42, 46, 50, 136, 82, 56]
const first = [6, 13, 3, 12, 7, 9, 5]
export const dwell = 12
export const clamp01 = n => Math.max(0, Math.min(1, n))
export function clock(time) {
  const s = (8 * 3600 + Math.floor(time)) % 86400
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':')
}

export function schedule(line, time) {
  const index = routes.indexOf(line)
  const period = periods[index]
  const cycle = Math.floor((time - first[index]) / period)
  const arrival = first[index] + cycle * period
  const phase = time - arrival
  const stopped = phase < dwell
  const departure = arrival + dwell + (stopped ? 0 : period)
  const remaining = Math.ceil(departure - time)
  const status = stopped ? phase < 1 ? 'Arrived' : phase < 5 ? 'Alighting' :
    phase < 10.5 ? 'Boarding' : 'Closing' : remaining <= dwell + 6 ? 'Arriving' : 'In ' + remaining + 's'
  const doors = clamp01(Math.min(phase, dwell - phase - 0.2))
  // A trapezoidal speed curve gives constant cruising speed with gentle
  // acceleration and braking. Position and velocity meet at both ends.
  const runtime = period - dwell, ramp = 6
  const t = Math.max(0, phase - dwell)
  const top = line.span / (runtime - ramp)
  const speed = top * Math.min(1, t / ramp, (runtime - t) / ramp)
  const distance = t < ramp ? speed * t / 2 : t > runtime - ramp
    ? line.span - speed * (runtime - t) / 2 : top * (t - ramp / 2)
  return { index, period, cycle, phase, departure, remaining, status, doors, distance, speed, stopped }
}

// A through train passes midway between a departure and the next arrival.
// Measure its centre relative to the platform midpoint. The same train
// continues through the next station when the clock wraps by one period.
export function throughService(line, time, local = schedule(line, time)) {
  const { period, phase, index } = local
  const since = phase - (period + dwell) / 2
  const speed = line.span / period
  const passing = since >= -6 && since <= 3
  return {
    name: ['Freight', 'Night Mail', 'City Express', 'Sky Express', 'North Mail', 'Coastal Limited', 'Crosstown'][index],
    position: since * speed, speed, passing,
    at: time - since + (since > 3 ? period : 0),
  }
}

export function callingAt(trip) {
  const { line, leg, station, next, distance } = trip
  const ahead = distance > line.span / 2
  const position = (leg + Number(ahead)) % line.calls.length
  let reverse = line.calls[(position + line.calls.length - 1) % line.calls.length]
  if (reverse === line.branch && trip.alternate) reverse++
  return { station: ahead ? next : station, z: distance - (ahead ? line.span : 0),
    opposite: reverse, onward: ahead ? line.calls[(position + 1) % line.calls.length] : next }
}

// Walkways join existing stations without changing their save or map IDs.
// Each end names the other line and the platform reached on foot.
// Only genuine neighbours share a concourse. The river railway meets
// the coast, the two parks share a stop, and the city lines cross downtown.
// Rural Highbridge and the Metro harbour are separate destinations.
export const lineColours = ['#087a70', '#b4501a', '#6742bb', '#007b99', '#942443', '#1873c4', '#475465']
const links = [
  [[4, 1], [5, 1]], [[4, 2], [5, 2]], [[0, 5], [5, 4]],
  [[0, 1], [3, 2]], [[0, 2], [1, 2]],
  [[1, 1], [2, 1]], [[1, 3], [3, 3]], [[2, 2], [3, 1]],
]
const neighbours = routes.map(route => route.stations.map(() => null))
for (const [a, b] of links) {
  neighbours[a[0]][a[1]] = b
  neighbours[b[0]][b[1]] = a
}
export const hasConnection = (line, stop) => stop === 0 || !!neighbours[line]?.[stop]
export function interchange(from, stop) {
  if (!stop) return [(from + 1) % routes.length, 0]
  const neighbour = neighbours[from]?.[stop]
  if (!neighbour) throw new RangeError('No connecting platform')
  return neighbour
}

export function connection(from, start, stop = 0) {
  const [to, platform] = interchange(from, stop)
  const line = routes[to]
  const { departure, period } = schedule(line, start + 16)
  const target = line.calls[(line.calls.indexOf(platform) + line.calls.length - 1) % line.calls.length]
  return { to, platform, target, departure, destination: line.stations[target], arrival: departure + period - dwell }
}
export function connectionStage(from, start, now, stop = 0) {
  const { departure, arrival } = connection(from, start, stop)
  if (now < start + 8) return 'Changing'
  if (now < departure - 6) return 'Waiting'
  if (now < departure) return 'Boarding'
  if (now < arrival) return 'On board'
  return 'Arrived'
}

// Rotate four pack slots per line so a connecting rider has time to finish
// the next leg before appearing on another inbound service.
const parties = [[11, 2, 3, 0], [8, 4, 6, 1], [5, 9, 10, 12], [16, 13, 14, 17]]
export const throughActor = (line, cycle) => parties[line % parties.length][(cycle + 4) % 4]

// Each arrival has one through passenger. Rotate the interchange along the
// line. These journeys are derived from the shared clock, even off screen.
export function scheduledTransfers(time) {
  const rows = []
  for (const [from, line] of routes.entries()) {
    const { cycle, period } = schedule(line, time)
    for (let n = cycle; n >= 0 && n >= cycle - 3; n--) {
      const start = first[from] + n * period
      const stop = (n + from) % line.stations.length
      if (hasConnection(from, stop) && time < connection(from, start, stop).arrival + 7)
        rows.push([from, throughActor(from, n), start, stop])
    }
  }
  return rows
}

// A train's call index decreases as the timetable cycle increases. Their
// sum identifies the same pair of coaches across stops and late room joins.
export function serviceId(platform, time) {
  const { line, leg, station } = platform
  return (leg + schedule(line, time).cycle + line.calls.length) % line.calls.length +
    (line === valleyLine && station === 3 ? line.calls.length : 0)
}

export function passengerService(trip, id, now) {
  const { line } = trip
  const length = line.calls.length
  const train = { ...trip }
  const platform = { ...trip, alternate: id >= length }
  const stop = n => {
    const index = line.calls[(n + length) % length]
    return id >= length && index === line.branch ? index + 1 : index
  }
  function update(time) {
    const { cycle, phase, distance, speed, doors, stopped, period } = schedule(line, time)
    const leg = ((id - cycle) % length + length) % length
    const stage = !stopped ? 'running' : phase < 1 ? 'opening' : phase < 5 ? 'leaving' :
      phase < 10.5 ? 'boarding' : 'closing'
    Object.assign(train, {
      station: stop(leg), next: stop(leg - 1), leg, distance, speed, stage, door: doors,
      mph: Math.round(speed / perMph), limit: line.limit, automatic: true,
      effort: stopped ? 0 : phase < dwell + 6 ? 1 : phase > period - 6 ? -1 : 0,
      travel: cycle * line.span + distance, terminus: leg === 0 || leg > length / 2 ? line.end : 0,
      route: id >= length ? 1 : -1,
    })
    // The scenery is authored facing platform 1. Rebase it in reverse
    // while the camera stays attached to the actual platform 2 coach.
    const section = (leg + length - Number(!stopped)) % length
    Object.assign(platform, {
      leg: section, station: stop(section), next: stop(section + 1), stage, door: doors,
      distance: stopped ? 0 : line.span - distance, split: line.splits.includes(section), route: train.route,
    })
  }
  update(now)
  return { id, train, platform, update }
}

export function validRailClock(data) {
  if (!Array.isArray(data) || data.length < 1 || data.length > routes.length + 1 ||
      !Number.isSafeInteger(data[0]) || data[0] < 0 || data[0] > 1e10) return false
  const seen = new Set()
  for (let i = 1; i < data.length; i++) {
    const row = data[i]
    if (!Array.isArray(row) || (row.length !== 3 && row.length !== 4) || !row.every(Number.isSafeInteger)) return false
    const [from, actor, start, stop = 0] = row
    if (from < 0 || from >= routes.length || seen.has(from) || !routes[from].stations[stop] || !hasConnection(from, stop) || actor < 0 || actor >= 19 ||
        start < 0 || start > data[0] || data[0] - start > Math.max(150000, 2 * periods[interchange(from, stop)[0]] * 1000 + 24000)) return false
    seen.add(from)
  }
  return true
}
