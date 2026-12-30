// A viewer for the 0.1 single-run profile. No assets, saves or remote lookups.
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
  return { name, seed, length, offset, first, final, journey, sample, path }
}

export function driveRoute(route) {
  let direction = 1, distance = route.offset, speed = route.journey.moving ? 10 : 0
  let pilot = route.journey.moving, effort = 0
  const remaining = () => direction > 0 ? route.length - distance : distance
  const destination = () => (direction > 0 ? route.final : route.first).station ?? 'Terminus'
  return {
    get distance() { return distance },
    get speed() { return speed },
    get direction() { return direction },
    get pilot() { return pilot },
    get effort() { return effort },
    remaining, destination,
    action(key) {
      if (key === 'reverse' && !speed) { direction *= -1; pilot = false; effort = 0 }
      if (key === 'ride') { pilot = true; effort = 0 }
      if (key === 'drive') { pilot = false; effort = 0 }
      if (key === 'go' || key === 'brake') {
        pilot = false
        effort = key === 'go' ? 1 : -1
      }
    },
    update(dt) {
      if (!speed && !pilot && effort <= 0) return
      const grade = direction * route.sample(distance).edge.dz
      const target = Math.min(21, Math.sqrt(3.2 * remaining()))
      if (pilot) effort = Math.max(-1, Math.min(1, (target - speed) * 2))
      const acceleration = effort * (effort < 0 ? 2.6 : 1.5) - grade * 9.81 - .08
      speed = Math.max(0, Math.min(26, speed + acceleration * dt))
      // Automatic end protection applies in manual control too.
      speed = Math.min(speed, Math.sqrt(5.2 * remaining()))
      if (remaining() < .05) {
        distance = direction > 0 ? route.length : 0
        speed = effort = 0
        pilot = false
      } else distance += direction * Math.min(remaining(), speed * dt)
    },
  }
}
