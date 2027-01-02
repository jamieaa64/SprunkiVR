// Each entry links two patrol areas. The metres left after building the
// crossings become flat stretches of different lengths, including a clear
// takeoff area for the optional upper path.
const layouts = [
  ['block', 'hill', 'hill', 'run', 'retry', 'down', 'block', 'hill'],
  ['hill', 'block', 'down', 'retry', 'run', 'hill', 'retry', 'down'],
  ['run', 'moon', 'hill', 'moon', 'down', 'moon', 'retry', 'hill'],
  ['moon', 'hill', 'moon', 'moon', 'run', 'moon', 'moon', 'pit'],
  ['jet', 'down', 'run', 'hill', 'pit', 'down', 'retry', 'hill'],
  ['jet', 'pit', 'down', 'run', 'pit', 'pit', 'jet', 'down'],
  ['climb', 'down', 'run', 'down', 'run', 'climb', 'down', 'down'],
  ['hill', 'climb', 'down', 'run', 'pit', 'down', 'climb', 'down'],
  ['hill', 'glide', 'run', 'down', 'pit', 'run', 'pit', 'hill'],
  ['glide', 'run', 'pit', 'hill', 'run', 'glide', 'run', 'pit'],
  ['dash', 'run', 'moon', 'hill', 'moon', 'dash', 'run', 'hill'],
  ['moon', 'dash', 'run', 'hill', 'run', 'moon', 'dash', 'pit'],
  ['jet', 'down', 'block', 'run', 'down', 'block', 'jet', 'down'],
  ['block', 'jet', 'down', 'down', 'block', 'run', 'jet', 'down'],
]

const widths = {
  block: 1.52,
  hill: 2.28,
  down: 2.16,
  run: 0.23,
  retry: 2.08,
  moon: 1.92,
  pit: 1.58,
  jet: 2.86,
  climb: 1.05,
  glide: 4.8,
  dash: 4.6,
}

const round = (n) => Math.round(n * 100) / 100

export function terrain(level, roll) {
  const kinds = [...layouts[level - 1]]
  const rest = level % 2 ? 3 : 4
  // Trade a hurdle, climb or crossing with a nearby stretch on repeat runs.
  const [a, b] = [
    [5, 6],
    [1, 2],
    [4, 5],
    [1, 2],
    [4, 5],
    [1, 2],
    [1, 2],
    [4, 5],
    [4, 5],
    [2, 3],
    [1, 2],
    [0, 1],
    [1, 2],
    [4, 5],
  ][level - 1]
  if (roll() < 0.5) [kinds[a], kinds[b]] = [kinds[b], kinds[a]]
  const spans = kinds.map((kind) => round(widths[kind] * (0.91 + roll() * 0.15)))
  const restWidth = 4.65
  const flatWidth = 2.12
  const budget = 38.2 - 4 - restWidth - 6 * flatWidth
  const total = spans.reduce((n, w) => n + w, 0)
  if (total > budget) {
    for (let i = 0; i < spans.length; i++) spans[i] *= budget / total
  }
  const spare = Math.max(0, budget - total)
  const weights = spans.slice(0, 7).map(() => 0.2 + roll())
  const sum = weights.reduce((n, w) => n + w, 0)
  const islands = [[-3, 4, 0]]
  const links = []
  const bridges = []
  const vents = []
  for (const [i, kind] of kinds.entries()) {
    const [, x, floor] = islands[i]
    const end = i === 7 ? 38.2 : round(x + spans[i])
    const rise = 0.86 + roll() * 0.42
    let y = floor
    if (kind === 'hill') y = level === 10 || level === 12 ? 1.46 : Math.min(2.18, floor + rise)
    if (kind === 'down') y = Math.max(-0.32, floor - rise)
    if (kind === 'retry') y += 0.64
    if (kind === 'pit') y += roll() * 0.74 - 0.34
    // Keep the lip above a single jump. The second jump must still
    // leave enough height to land on a springing patrol.
    if (kind === 'jet' || kind === 'climb') y += 2.16 + roll() * 0.2
    if (i === 5 && (level === 6 || level === 8)) y = Math.min(1.09, y)
    if (kind === 'glide') y -= 0.24
    if (level === 9 && kind === 'pit') y = Math.max(y, 0.08)
    if (level === 10 && kind === 'pit' && i < 7) y = Math.max(y, -0.08)
    if (i + 2 === rest && level === 6) y = Math.min(y, 1.7)
    if (i + 2 === rest && level === 8) y = Math.min(y, 2.25)
    if (level >= 13 && i === 5) y = Math.min(1.09, y)
    if (i === 7) y = 1.62
    else y = round(Math.min(3.45, y))
    if (kind === 'moon') bridges.push([x, end, floor])
    if (kind === 'jet') vents.push([x - 0.36, floor])
    // From the hollow the near lip is one jump up, the far lip is just
    // beyond a single jump. A missed crossing costs time, never a heart.
    let base = floor
    if (kind === 'retry') base = round(floor - 1.56)
    if (kind === 'climb') base = round(floor - 0.45)
    if (kind === 'block') base = round(floor + (i ? 0.94 + roll() * 0.39 : 0.68))
    links.push({ kind, x, end, floor, y, base })
    const right =
      i === 7
        ? 44
        : round(end + (i + 1 === rest ? restWidth : flatWidth) + (spare * weights[i]) / sum)
    islands.push([end, right, y])
  }
  return { islands, links, rest, bridges, vents }
}

export const halfWidth = 0.24
export const heroHeight = 1.08

// Both faces of an elevated platform matter. A floor joined to a slope
// has no wall at that seam. The same endpoints drive the rendered mesh.
export function solidsFor({ islands, links, bridges, high, biome }) {
  const surfaces = []
  function add(a, b, y, bottom = -6, endY = y, bridge = -1) {
    const face = { a, b, y, bottom, endY, bridge, left: true, right: true }
    surfaces.push(face)
    return face
  }
  const floors = islands.map(([a, b, y]) => add(a, b, y))
  for (const [i, { kind, x, end, floor, y, base }] of links.entries()) {
    if (kind === 'block' || kind === 'retry' || kind === 'climb') {
      add(x, end, base, kind === 'block' ? floor : -6)
    } else if (kind === 'run' || kind === 'hill' || kind === 'down') {
      const ramp = add(x, end, floor, -6, y)
      ramp.left = ramp.right = floors[i].right = floors[i + 1].left = false
    }
  }
  for (const [i, [a, b, y]] of bridges.entries()) add(a, b, y, y - 0.2, y, i)
  const depth = biome === 2 ? 0.31 : biome === 4 ? 0.48 : 0.18
  for (const [a, b, y] of high) add(a, b, y, y - depth)
  return surfaces
}

export function moonTimeLeft(time, index, act) {
  return (act === 1 ? 3.5 : 2.75) - ((time + index * 0.56) % 4.8)
}

function active(route, s, time) {
  return s.bridge < 0 || moonTimeLeft(time, s.bridge, route.act) > 0
}

function top(s, x) {
  return s.y + (s.endY - s.y) * Math.min(1, Math.max(0, (x - s.a) / (s.b - s.a)))
}

function overlaps(s, x) {
  return (
    x >= s.a - (s.left ? halfWidth - 0.0001 : 0) && x <= s.b + (s.right ? halfWidth - 0.0001 : 0)
  )
}

export function floorAt(route, x, feet, time) {
  let floor = -Infinity
  for (const s of route.solids) {
    if (!overlaps(s, x) || !active(route, s, time)) continue
    const y = top(s, x)
    if (y <= feet + 0.002 && y > floor) floor = y
  }
  return floor
}

// Sweep each axis from the previous position, including the whole runner,
// so even a long frame cannot carry the head through a thin shelf.
export function moveRunner(route, p, x, dt, time) {
  const { pos } = p
  const feet = pos.y
  const head = feet + heroHeight
  for (const s of route.solids) {
    if (!active(route, s, time)) continue
    if (head > s.bottom + 0.0001) {
      const left = s.a - halfWidth,
        right = s.b + halfWidth
      if (s.left && pos.x <= left && x > left && feet < s.y - 0.0001) {
        x = left
        p.vx = 0
      }
      if (s.right && pos.x >= right && x < right && feet < s.endY - 0.0001) {
        x = right
        p.vx = 0
      }
    }
  }

  let next = feet + (p.vy - 9 * dt) * dt
  p.vy -= 18 * dt
  let landed = false
  for (const s of route.solids) {
    if (!active(route, s, time)) continue
    const ramp = s.y !== s.endY
    if (!overlaps(s, x) && !(ramp && overlaps(s, pos.x))) continue
    const oldTop = top(s, pos.x)
    const newTop = top(s, x)
    // Sticky feet keep a downhill run grounded. Compare both endpoints
    // in the air too, since a rising slope can catch a jump near its apex.
    const walking = ramp && p.grounded && Math.abs(feet - oldTop) < 0.002
    if (walking || (feet >= oldTop - 0.0001 && next <= newTop)) {
      next = newTop
      landed = true
    } else if (head <= s.bottom + 0.0001 && next + heroHeight >= s.bottom) {
      next = s.bottom - heroHeight
      p.vy = 0
    }
  }
  pos.x = x
  pos.y = next
  p.grounded = landed
  const impact = landed ? p.vy : 0
  if (landed) p.vy = 0
  return impact
}

// A fixed-height pass leaves the low floor and the upper catwalks safe.
// The verified simulation and both views use the same clock and hit box.
export const metroHeight = 1.77
export const metroCycle = 10
export const metroSpeed = 11
export const metroX = time => 44 - metroSpeed * (time % metroCycle - 4)
export function metroHit(time, x, feet) {
  return x >= 3 && x < 37 && Math.abs(metroX(time) - x) < 1.22 &&
    feet < metroHeight + 0.33 && feet + heroHeight > metroHeight - 0.33
}
