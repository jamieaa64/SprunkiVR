import { arrivalSeconds } from '../arcade/rail-navigation.mjs'
import { validRailClock } from '../arcade/rail-timetable.mjs'
import { railMessage, validDuty } from './rail-wire.mjs'
import { levelCount, levelDistance, maxSeed, validBoosts, bossHearts, validHistory } from '../arcade/hop-course.mjs'
import { gear, frameStatsOffset, totalTags } from '../arcade/blaster-rules.mjs'
import { orbSlots, xpGoal } from '../arcade/blaster-xp.mjs'
import { meadowMoves } from '../characters/actions/social.mjs'
import { validMoves } from '../arcade/simon-rules.mjs'

// This is a closed set of game controls. No player-supplied text, object keys,
// browser events or commands are forwarded to the game.
export const maxPacket = 16384
const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi
const num = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi
const bit = (n) => n === 0 || n === 1
const bool = (n) => typeof n === 'boolean'
const vector = (a, n, max) => Array.isArray(a) && a.length === n && a.every((x) => num(x, -max, max))
const keys = (m, ...fields) =>
  Object.keys(m).length === fields.length + 1 && fields.every((k) => Object.hasOwn(m, k))
const point = (p) => vector(p, 4, 25) && num(p[3], 0.01, 2)
const controls = new Set([
  'auto',
  'move',
  'start',
  'again',
  'left',
  'right',
  'jump',
  'pause',
  'chord',
  'boots',
  ...gear.map((g) => g.id),
  'tempo',
  'heart',
])

function mix(m) {
  if (!keys(m, 'list', 'night', 'elapsed') || !bool(m.night) || !num(m.elapsed, 0, 86400)) return false
  if (!Array.isArray(m.list) || m.list.length !== 20) return false
  const used = new Set()
  for (const slot of m.list) {
    if (!int(slot, -2, 6) || used.has(slot)) return false
    if (slot >= 0) used.add(slot)
  }
  // Only a switch in the tray can accompany either phase.
  const trigger = m.list[19]
  return trigger === -1 || (trigger >= 0) === m.night
}
function walkers(actors) {
  if (!Array.isArray(actors) || actors.length > 23) return false
  const seen = new Set()
  for (const a of actors) {
    if (!Array.isArray(a) || (a.length !== 9 && a.length !== 11)) return false
    if (a.length === 11 && (!int(a[9], 0, meadowMoves.length - 1) || !num(a[10], 0, 1))) return false
    const [id, x, z, h, angle, step, speed, talking, kiss] = a
    if (
      !int(id, 0, 22) ||
      seen.has(id) ||
      !num(x, -4, 4) ||
      !num(z, -7, -2) ||
      !num(h, 0, 6) ||
      !num(angle, -Math.PI, Math.PI) ||
      !num(step, 0, 2e6) ||
      !num(speed, 0, 2) ||
      !bit(talking) ||
      !num(kiss, 0, 1)
    )
      return false
    seen.add(id)
  }
  return true
}

// Match the two fixed pack() layouts. Validate counters, flags, actor indices
// and transforms before a guest uses them in the renderer or a local record.
function hopFrame(a) {
  // The rescue history has one mask per previous act.
  const arrival = 111 + levelCount - 1
  const level = a[arrival + 2]
  if (
    a.length !== arrival + 8 ||
    !validBoosts(a[109]) ||
    !int(a[1], 0, 10) ||
    !int(level, 1, levelCount) ||
    !int(a[2], 0, 27 * level) ||
    !bit(a[3]) ||
    !int(a[4], -1, 1) ||
    !int(a[5], 0, levelDistance * level) ||
    (a[110] !== -1 && !num(a[110], 0, a[0])) ||
    !validHistory(a.slice(111, arrival), level, a[arrival + 3]) ||
    (a[arrival] !== -1 && (!num(a[arrival], 0, a[0]) || level % 2 || a[51] !== 0)) ||
    !int(a[arrival + 1], 1, maxSeed) ||
    (level % 2 === 0 && a[101] !== -1)
  )
    return false
  for (let i = 6; i < 24; i += 9) {
    if (
      !num(a[i], -3, 44) ||
      !num(a[i + 1], -4, 8) ||
      !num(a[i + 2], -86400, 2) ||
      !bit(a[i + 3]) ||
      !num(a[i + 4], -1, 1) ||
      !num(a[i + 5], -4, 4) ||
      !num(a[i + 6], 0.1, 3) ||
      !bit(a[i + 7]) ||
      !bit(a[i + 8])
    )
      return false
  }
  for (let i = 24; i < 51; i++) if (!bit(a[i])) return false
  if (!int(a[51], 0, bossHearts(level)) || !num(a[52], -1, a[0])) return false
  // Seven followers, boosts, charge time, rescue history, meadow arrival, course seed, level, previous rescues, then reactions.
  for (let i = arrival + 4; i < a.length; i += 2) {
    if (!int(a[i], 0, 6) || !num(a[i + 1], 0, a[0])) return false
  }
  for (let i = 53; i < 109; i += 8) {
    if (!int(a[i], -1, 1) || !num(a[i + 1], -10, a[0])) return false
    for (const k of [i + 2, i + 5])
      if (!num(a[k], -10, 50) || !num(a[k + 1], -5, 8) || !num(a[k + 2], -2, 2)) return false
  }
  return true
}
function blasterFrame(a) {
  const stats = frameStatsOffset(orbSlots)
  if (
    a.length !== stats + 39 ||
    !int(a[stats], 0, gear.length - 1) ||
    !int(a[203], 0, 8) ||
    !int(a[196], 1, 5) ||
    !int(a[1], 0, totalTags) ||
    !int(a[197], 1, 9) ||
    !int(a[198], 0, xpGoal(a[197]) - 1) ||
    !int(a[199], 0, 8) ||
    !int(a[200], 0, 8) ||
    !int(a[201], 0, 8) ||
    !int(a[202], 0, a[1]) ||
    !int(a[2], 0, (a[196] >= 4 ? 4 : 3) + a[201]) ||
    !int(a[3], 1, 5) ||
    !int(a[4], 0, 5)
  )
    return false
  const unspent = a[197] - 1 - a[199] - a[200] - a[201] - a[203]
  // Once the final wave is clear, remaining orbs can cross multiple
  // thresholds without prompting players to choose powers they cannot use.
  const finishing = a[3] === 5 && a[1] === totalTags
  if (unspent < 0 || (unspent > 1 && !finishing) || (a[4] === 5 && unspent !== 1)) return false
  let earned = a[198]
  for (let i = 1; i < a[197]; i++) earned += xpGoal(i)
  if (earned < 10 * a[202] || earned > 100 * a[202] || earned % 5 !== 0) return false
  for (let i = stats + 1; i < a.length; i += 2) {
    if (![0, 2, 4, 6].includes(a[i + 1]) || !int(a[i], 0, a[i + 1])) return false
  }
  for (let i = 204; i < stats; i += 4)
    if (!int(a[i], 0, 3) || !num(a[i + 1], -29, 29) || !num(a[i + 2], 0, 1) || !num(a[i + 3], -29, 29))
      return false
  for (let i = 5; i < 21; i += 8) {
    if (
      !num(a[i], -24, 24) ||
      !num(a[i + 1], -24, 24) ||
      !num(a[i + 2], -7, 7) ||
      !num(a[i + 3], -1, 1) ||
      !bit(a[i + 4]) ||
      !num(a[i + 5], -86400, 1) ||
      !bit(a[i + 6]) ||
      !bit(a[i + 7])
    )
      return false
  }
  for (let i = 21; i < 63; i += 3)
    if (!bit(a[i]) || !num(a[i + 1], -26, 26) || !num(a[i + 2], -26, 26)) return false
  for (let i = 63; i < 196; i += 7) {
    if (
      !bit(a[i]) ||
      !int(a[i + 1], 0, 3) ||
      !num(a[i + 2], -29, 29) ||
      !num(a[i + 3], -2, 8) ||
      !num(a[i + 4], -29, 29) ||
      !num(a[i + 5], -7, 7) ||
      !num(a[i + 6], a[i] ? 0 : -0.25, 3.2)
    )
      return false
  }
  return true
}
function arcade(m, host) {
  if (!keys(m, 'kind', 'data')) return false
  const a = m.data
  if (host)
    return (
      m.kind === 'frame' && Array.isArray(a) && num(a[0], 0, 86400) && (hopFrame(a) || blasterFrame(a))
    )
  switch (m.kind) {
    case 'action':
      return controls.has(a)
    case 'up':
      return a === 0
    case 'input':
      return vector(a, 4, 2) && bit(a[2]) && bit(a[3])
    case 'point':
      return vector(a, 7, 200) && bit(a[6]) && num(Math.hypot(a[3], a[4], a[5]), 0.99, 1.01)
    default:
      return false
  }
}

function puzzleBoard(b) {
  return !!b && typeof b === 'object' && !Array.isArray(b) && Object.keys(b).length === 14 &&
    int(b.speed, 0, 2) && bool(b.rain) && int(b.incoming, 0, 3) &&
    Array.isArray(b.cells) && b.cells.length === 60 && b.cells.every(n => int(n, 0, 6)) &&
    int(b.x, 0, 5) && int(b.y, 0, 9) && int(b.turn, 0, 3) &&
    int(b.x + [1, 0, -1, 0][b.turn], 0, 5) && int(b.y + [0, 1, 0, -1][b.turn], 0, 9) &&
    [b.a, b.b, b.nextA, b.nextB].every(n => int(n, 1, 3)) &&
    int(b.score, 0, 1e9) && int(b.chain, 0, 15) && ['fall', 'plunge', 'burst', 'won', 'lost'].includes(b.state)
}

export function validMessage(m, sender) {
  if (!m || typeof m !== 'object' || Array.isArray(m) || !['host', 'guest'].includes(sender))
    return false
  const host = sender === 'host'
  switch (m.type) {
    case 'leave':
    case 'menu':
      return keys(m)
    case 'clear':
    case 'shuffle':
    case 'ready':
      return !host && keys(m)
    case 'says':
      return keys(m, 'moves') && validMoves(m.moves)
    case 'rail': {
      const pilot = Object.hasOwn(m, 'pilot') ? ['pilot'] : []
      if (pilot.length && (!Number.isInteger(m.pilot) || m.pilot < 0 || m.pilot >= 19 || m.data?.[8]?.[8] !== true))
        return false
      return (keys(m, 'kind', 'data') || (host && m.kind === 'frame' &&
        validRailClock(m.clock) && (keys(m, 'kind', 'data', 'clock', ...pilot) ||
          (keys(m, 'kind', 'data', 'clock', 'arrival') && Number.isInteger(m.arrival) &&
            m.arrival > 0 && m.arrival <= arrivalSeconds * 1000 && m.data?.[8]?.[4] === 'waiting' &&
            m.data[8][8] === false && !m.data[8][2] && !m.data[8][3] && !m.data[8][5]) ||
          (keys(m, 'kind', 'data', 'clock', 'duty', ...pilot) && validDuty(m.duty)) ||
          ((keys(m, 'kind', 'data', 'clock', 'ride', ...pilot) ||
            (keys(m, 'kind', 'data', 'clock', 'ride', 'requested', ...pilot) && bool(m.requested))) && Number.isInteger(m.ride) &&
            m.ride >= 0 && m.ride < (m.data?.[0] === false ? 16 : 8)) ||
          (keys(m, 'kind', 'data', 'clock', 'passage', ...pilot) && Number.isInteger(m.passage) &&
            m.passage >= 1 && m.passage <= (m.data?.[0] === false ? 5 : 4) &&
            m.passage === (m.data?.[8]?.[13] ?? m.data?.[8]?.[1]))))) && railMessage(m.kind, m.data, host)
    }
    case 'puzzle':
      if (!host) return keys(m, 'action') && ['ready', 'left', 'right', 'turn', 'drop', 'weather', 'speed', 'finish'].includes(m.action)
      return keys(m, 'ready', 'boards', 'winner') && int(m.winner, -1, 2) && int(m.ready, 0, 3) &&
        Array.isArray(m.boards) && m.boards.length === 2 && m.boards.every(puzzleBoard)
    case 'play':
      if (m.mode === 'rail')
        return host && keys(m, 'mode', 'hero', 'enabled', 'pack') && m.enabled === false &&
          ['J', 'E'].includes(m.hero) && ['sprunki', 'dino', 'mixed'].includes(m.pack)
      if (m.mode === 'simon')
        return (
          host &&
          keys(m, 'mode', 'hero', 'enabled') &&
          (m.hero === 'oren' || m.hero === 'pinki') &&
          m.enabled === false
        )
      return (
        host &&
        (keys(m, 'mode', 'hero', 'enabled') ||
          (keys(m, 'mode', 'hero', 'enabled', 'pack') &&
            (m.mode === 'hop' || m.mode === 'blaster') &&
            (m.pack === 'dino' || m.pack === 'sprunki' || m.pack === 'mixed'))) &&
        ['E', 'J'].includes(m.hero) &&
        ['vanilla', 'dino', 'hop', 'blaster', 'drop'].includes(m.mode) &&
        bool(m.enabled) &&
        (!m.enabled || m.mode === 'vanilla' || m.mode === 'dino')
      )
    case 'mix':
      return host && mix(m)
    case 'walkers':
      return host && keys(m, 'actors') && walkers(m.actors)
    case 'arcade':
      return arcade(m, host)
    case 'toggle':
      return !host && keys(m, 'i') && int(m.i, 0, 19)
    case 'take':
      return keys(m, 'i', 'handoff') && int(m.i, 0, 22) && bool(m.handoff)
    case 'motion':
      return keys(m, 'i', 'p') && int(m.i, 0, 22) && point(m.p)
    case 'release':
      return keys(m, 'i') && int(m.i, 0, 22)
    case 'drop':
      return (
        (keys(m, 'i', 'slot', 'p') || (keys(m, 'i', 'slot', 'p', 'v') && vector(m.v, 3, 4))) &&
        int(m.i, 0, 22) &&
        point(m.p) &&
        (m.slot === null || int(m.slot, -2, 6))
      )
    default:
      return false
  }
}

// Token buckets allow short bursts after a network stall. Apply the cheaper
// traffic bound before JSON parsing, with a separate budget for button presses.
function bucket(rate, capacity) {
  let left = capacity,
    last = 0
  return (now, cost = 1) => {
    left = Math.min(capacity, left + (Math.max(0, now - last) * rate) / 1000)
    last = now
    left -= cost
    return left >= 0
  }
}
export function receiver(sender, clock = () => performance.now()) {
  const packets = bucket(185, 300),
    bytes = bucket(256 * 1024, 448 * 1024),
    actions = bucket(18, 32)
  let recent = [],
    closed = false
  return (raw) => {
    if (closed) return null
    const now = clock()
    if (typeof raw !== 'string' || raw.length > maxPacket || !packets(now) || !bytes(now, raw.length)) {
      closed = true
      return null
    }
    let m
    try {
      m = JSON.parse(raw)
    } catch {}
    if (!validMessage(m, sender)) {
      recent = recent.filter((t) => now - t < 10000)
      recent.push(now)
      if (recent.length < 3) return undefined
      closed = true
      return null
    }
    const motion =
      (m.type === 'rail' && m.kind !== 'action' && m.kind !== 'hallAction') ||
      (m.type === 'puzzle' && sender === 'host') ||
      m.type === 'walkers' ||
      m.type === 'motion' ||
      (m.type === 'arcade' && ['frame', 'input', 'point'].includes(m.kind))
    if (!motion && !actions(now)) {
      closed = true
      return null
    }
    return m
  }
}
