import { valleyLine, cavernLine, metroLine, skyrailLine } from './valley.mjs'

// One clock for the whole network. Services are one station apart.
// At any instant a train dwells or advances exactly one stop per period.
export const routes = [valleyLine, cavernLine, metroLine, skyrailLine]
export const labels = ['Valley Line', 'Underground', 'City Metro', 'Skyrail']
const periods = [60, 42, 46, 50]
const first = [6, 13, 3, 12]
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

export function callingAt(trip) {
  const { line, leg, station, next, distance } = trip
  const ahead = distance > line.span / 2
  const position = (leg + Number(ahead)) % line.calls.length
  const reverse = line.calls[(position + line.calls.length - 1) % line.calls.length]
  return { station: ahead ? next : station, z: distance - (ahead ? line.span : 0),
    opposite: reverse, onward: ahead ? line.calls[(position + 1) % line.calls.length] : next }
}

// A connecting rider takes the next line around Central. Leave enough
// time to cross the concourse before the boarding window closes.
export function connection(from, start) {
  const to = (from + 1) % routes.length
  const { departure, period } = schedule(routes[to], start + 16)
  return { to, departure, destination: routes[to].stations[1], arrival: departure + period - dwell }
}
export function connectionStage(from, start, now) {
  const { departure, arrival } = connection(from, start)
  if (now < start + 8) return 'Changing'
  if (now < departure - 6) return 'Waiting'
  if (now < departure) return 'Boarding'
  if (now < arrival) return 'On board'
  return 'Arrived'
}
// The first inbound Valley passenger changes for Museum. This public
// service runs even when the player never leaves the starting platform.
export function firstTransfer(time) {
  const start = first[0]
  return time >= start && time < connection(0, start).arrival + 7
    ? [0, 11, start] : undefined
}

export function validRailClock(data) {
  if (!Array.isArray(data) || data.length < 1 || data.length > 5 ||
      !Number.isSafeInteger(data[0]) || data[0] < 0 || data[0] > 1e10) return false
  const seen = new Set()
  for (let i = 1; i < data.length; i++) {
    const row = data[i]
    if (!Array.isArray(row) || row.length !== 3 || !row.every(Number.isSafeInteger)) return false
    const [from, actor, start] = row
    if (from < 0 || from > 3 || seen.has(from) || actor < 0 || actor >= 19 ||
        start < 0 || start > data[0] || data[0] - start > 150000) return false
    seen.add(from)
  }
  return true
}
