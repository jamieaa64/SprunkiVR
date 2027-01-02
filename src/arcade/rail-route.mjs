import { inspection } from './rail-inspection.mjs'
import { handling, leverEffort, leverNotch, manualLimit, metres, stopDistance } from './rail-engines.mjs'

// A viewer for the 0.1 single-run profile. No assets, saves or remote lookups.
export const vehicles = ['express', 'electric', 'steam', 'pacific', 'metro', 'mono', 'tube', 'coast', 'gotham']
export const routeBytes = 1024 * 1024
const check = (ok, reason) => { if (!ok) throw Error(reason) }
const label = s => typeof s === 'string' && s.trim() && s.length <= 100 && !/[\x00-\x1f]/.test(s)
const id = s => typeof s === 'string' && /^[a-zA-Z0-9_-]{1,40}$/.test(s)
const bounded = list => Array.isArray(list) && list.length > 0 && list.length <= 2048

export function readRoute(text) {
  check(typeof text === 'string' && text.length <= routeBytes && new TextEncoder().encode(text).length <= routeBytes, 'Choose a route under 1 MiB.')
  let file
  try { file = JSON.parse(text) } catch { throw Error('Choose a JSON route file.') }
  check(file?.format === 'rail-route' && file.version === '0.1', 'Choose a rail-route 0.1 file.')
  const { name, seed, nodes, tracks, journey } = file
  check(label(name) && Number.isSafeInteger(seed), 'Invalid route name or seed.')
  check(bounded(nodes) && bounded(tracks) && bounded(journey?.tracks), 'Invalid route size.')
  const points = new Map(), links = new Map()
  for (const n of nodes) {
    check(id(n?.id) && !points.has(n.id), 'Invalid or duplicate node.')
    check(Array.isArray(n.at) && n.at.length === 3 && n.at.every(v => Number.isFinite(v) && Math.abs(v) <= 1e6), 'Invalid position at ' + n.id)
    check(n.station === undefined || label(n.station), 'Invalid station at ' + n.id)
    points.set(n.id, n)
  }
  for (const t of tracks) {
    check(id(t?.id) && !links.has(t.id), 'Invalid or duplicate track.')
    const a = points.get(t.from), b = points.get(t.to)
    check(a && b, 'Missing endpoint on ' + t.id)
    check([undefined, 'bridge', 'tunnel'].includes(t.structure), 'Unsupported crossing on ' + t.id)
    check([t.left, t.right].every(v => v === undefined || label(v)), 'Invalid scenery on ' + t.id)
    const [dx, dy, dz] = b.at.map((v, i) => v - a.at[i])
    const length = Math.hypot(dx, dy, dz)
    check(length >= 30 && length <= 2000 && Math.abs(dz) <= length * 0.12, 'Invalid length or slope on ' + t.id)
    links.set(t.id, { ...t, a, b, length, dx: dx / length, dy: dy / length, dz: dz / length })
  }
  const { index, fraction, moving, engine, traction, cars } = journey
  check(Number.isInteger(index) && index >= 0 && index < journey.tracks.length &&
    Number.isFinite(fraction) && fraction >= 0 && fraction <= 1, 'Invalid train position.')
  check(typeof moving === 'boolean' && label(engine) && ['steam', 'modern'].includes(traction) &&
    Number.isInteger(cars) && cars >= 0 && cars <= 32, 'Invalid train details.')
  let length = 0, last
  const path = journey.tracks.map(key => {
    const t = links.get(key)
    check(t, 'Unknown track in journey.')
    check(!last || last.to === t.from, 'Disconnected track ' + key)
    check(!last || last.dx * t.dx + last.dy * t.dy > -0.95, 'Split the run at the reversal on ' + key)
    last = t
    const start = length
    length += t.length
    return { ...t, start, end: length }
  })
  const first = path[0].a, final = path.at(-1).b
  const offset = path[index].start + path[index].length * fraction
  // Keep distances authoritative. A short quadratic rounds each tile corner
  // for both the wheels and rails without changing which section we are on.
  function sample(distance) {
    let lo = 0, hi = path.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (path[mid].end <= distance) lo = mid + 1
      else hi = mid
    }
    const edge = path[lo], d = distance - edge.start
    const next = d < edge.length / 2 ? path[lo - 1] : path[lo + 1]
    const radius = next ? Math.min(28, edge.length * .4, next.length * .4) : 0
    const cut = radius ? Math.max(0, radius - Math.min(d, edge.length - d)) ** 2 / (4 * radius) : 0
    const k = d < edge.length / 2 ? -cut : cut
    const along = axis => edge[axis] * d + (k ? k * (next[axis] - edge[axis]) : 0)
    return {
      x: edge.a.at[0] - first.at[0] + along('dx'),
      y: edge.a.at[2] - first.at[2] + along('dz'),
      z: first.at[1] - edge.a.at[1] - along('dy'), edge,
    }
  }
  const rivers = file.atlas?.rivers ?? []
  check(Array.isArray(rivers) && rivers.length <= 16 && rivers.every(channel =>
    Array.isArray(channel) && channel.length > 0 && channel.length <= 32 && channel.every(p =>
      Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(v) && Math.abs(v) <= 1e6))),
    'Use up to 16 rivers with 1–32 points each.')
  const selected = file.atlas?.lines?.[file.atlas?.active]
  const style = vehicles.find(key => key === selected?.style) ?? (journey.traction === 'steam' ? 'steam' : 'electric')
  const stops = [{ at: 0, name: first.station ?? 'Origin' }]
  for (const edge of path) if (edge.b.station || edge.end === length)
    stops.push({ at: edge.end, name: edge.b.station ?? 'Terminus' })
  return { name, seed, length, offset, first, final, journey, sample, path, stops, style, rivers, file }
}

export function driveRoute(route) {
  const engine = handling(route.style)
  const line = { name: route.name, span: route.length / metres,
    stations: route.stops.map(s => s.name) }
  let travel = 0, direction = 1, distance = route.offset, speed = route.journey.moving ? 10 : 0
  let pilot = route.journey.moving, effort = 0, notch = 0, door = 0, opening = false
  let dwell = 0
  function nextStop() {
    if (direction > 0) {
      const i = route.stops.findIndex(s => s.at > distance)
      return i < 0 ? route.stops.length - 1 : i
    }
    for (let i = route.stops.length - 1; i > 0; i--) if (route.stops[i].at < distance) return i
    return 0
  }
  let targetStop = nextStop()
  const remaining = () => Math.abs(route.stops[targetStop].at - distance)
  const destination = () => line.stations[targetStop]
  const grade = () => direction * route.sample(distance + direction * .001).edge.dz
  const brake = engine.brake * metres
  function select(value) {
    if (opening || door || !Number.isInteger(value)) return
    pilot = false
    notch = Math.max(-2, Math.min(3, value))
    effort = leverEffort(notch)
  }
  // The standard cab and sound effects measure distances in Rail units.
  // Keep the simulation in metres and convert at the shared interface.
  const duty = inspection()
  let leg = 0
  duty.board(leg)
  const dial = {
    line, duty,
    get speed() { return speed / metres },
    get travel() { return travel / metres },
    get effort() { return effort },
    get distance() { return (route.length - remaining()) / metres },
    get next() { return targetStop },
    get mph() { return Math.round(speed / .44704) },
    get automatic() { return pilot },
    get door() { return door },
    get stage() { return door ? opening ? 'opening' : 'closing' : speed ? 'running' : remaining() ? 'ready' : 'arrived' },
    get guide() {
      if (pilot || !speed || remaining() >= 160) return
      const margin = remaining() - stopDistance(speed, Math.max(.1, brake / 2 + grade() * 9.81 + .08))
      return Math.round(Math.max(-36, Math.min(36, margin)))
    },
    get braking() { return speed && remaining() <= stopDistance(speed, brake) + speed * 1.25 ? 'Stop' : '' },
    limit: engine.mph, dock: false,
  }
  return {
    dial, select,
    get notch() { return pilot ? leverNotch(effort) : notch },
    get distance() { return distance },
    get speed() { return speed },
    get direction() { return direction },
    get pilot() { return pilot },
    get effort() { return effort },
    get opening() { return opening },
    remaining, destination,
    get dwell() { return dwell },
    action(key) {
      if (key === 'doors' && !speed) {
        opening = !opening
        pilot = false
        effort = notch = 0
      }
      if (opening || door) return
      if (key === 'reverse' && !speed) {
        if (!remaining()) duty.board(++leg)
        direction *= -1
        targetStop = nextStop()
        dwell = 0
        select(0)
      }
      if (key === 'ride' && remaining()) { pilot = true; effort = notch = 0 }
      if (key === 'drive') select(0)
      if (key === 'go') select(3)
      if (key === 'brake') select(-2)
    },
    update(dt) {
      if (dwell > 0) { dwell = Math.max(0, dwell - dt); return }
      door = Math.max(0, Math.min(1, door + (opening ? dt : -dt)))
      if (door || opening || (!speed && !pilot && effort <= 0)) return
      const max = (pilot ? engine.mph : manualLimit(engine.mph, effort)) * .44704
      const target = Math.min(max, Math.sqrt(3.2 * remaining()))
      const slope = grade() * 9.81
      if (pilot) effort = Math.max(-1, Math.min(1, (target - speed) * 2 + (slope + .08) / 1.5))
      const acceleration = effort * (effort < 0 ? brake : 1.5) - slope - .08
      const cap = Math.max(max, speed - dt * .5)
      speed = Math.max(0, Math.min(cap, speed + acceleration * dt))
      // Automatic end protection applies in manual control too.
      speed = Math.min(speed, Math.sqrt(2 * brake * remaining()))
      travel += Math.min(remaining(), speed * dt)
      if (remaining() < .05) {
        distance = route.stops[targetStop].at
        speed = effort = notch = 0
        const next = nextStop()
        if (next === targetStop) pilot = false
        else {
          targetStop = next
          if (pilot) dwell = 3
        }
      } else distance += direction * Math.min(remaining(), speed * dt)
    },
  }
}
