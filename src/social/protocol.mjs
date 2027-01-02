import { arrivalSeconds } from '../arcade/rail-navigation.mjs'
import { validRailClock } from '../arcade/rail-timetable.mjs'
import { railMessage, validDuty, validJobs } from './rail-wire.mjs'
import { gear } from '../arcade/blaster-rules.mjs'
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
  'readyAuto',
  'readyManual',
  'readyBoost',
  'move',
  'start',
  'again',
  'left',
  'right',
  'jump',
  'dive',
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
    if (!Array.isArray(a) || ![9, 11, 14, 16].includes(a.length)) return false
    const paths = a.length === 14 || a.length === 16
    if (paths) {
      const [x, z, ...velocity] = a.slice(-5)
      if (!num(x, -4, 4) || !num(z, -7, 0) || !velocity.every(v => num(v, -25, 25))) return false
    }
    if ((a.length === 11 || a.length === 16) && (!int(a[9], 0, meadowMoves.length - 1) || !num(a[10], 0, 1))) return false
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

export function sharedButton(key) {
  return controls.has(key) || key === 'release'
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
      const optional = Object.hasOwn(m, 'ack') ? ['ack'] : []
      if (optional.length && !int(m.ack, 0, 2147483647)) return false
      if (Object.hasOwn(m, 'jobs')) {
        if (!host || m.kind !== 'frame' || !validJobs(m.jobs)) return false
        optional.push('jobs')
      }
      const pilot = Object.hasOwn(m, 'pilot') ? ['pilot'] : []
      if (pilot.length && (!Number.isInteger(m.pilot) || m.pilot < 0 || m.pilot >= 19 || m.data?.[8]?.[8] !== true))
        return false
      return (keys(m, 'kind', 'data') || (host && m.kind === 'frame' &&
        validRailClock(m.clock) && (keys(m, 'kind', 'data', 'clock', ...optional, ...pilot) ||
          (keys(m, 'kind', 'data', 'clock', ...optional, 'arrival') && Number.isInteger(m.arrival) &&
            m.arrival > 0 && m.arrival <= arrivalSeconds * 1000 && m.data?.[8]?.[4] === 'waiting' &&
            m.data[8][8] === false && !m.data[8][2] && !m.data[8][3] && !m.data[8][5]) ||
          (keys(m, 'kind', 'data', 'clock', ...optional, 'duty', ...pilot) && validDuty(m.duty)) ||
          ((keys(m, 'kind', 'data', 'clock', ...optional, 'ride', ...pilot) ||
            (keys(m, 'kind', 'data', 'clock', ...optional, 'ride', 'requested', ...pilot) && bool(m.requested))) && Number.isInteger(m.ride) &&
            m.ride >= 0 && m.ride < (m.data?.[0] === false ? 16 : 8)) ||
          (keys(m, 'kind', 'data', 'clock', ...optional, 'passage', ...pilot) && Number.isInteger(m.passage) &&
            m.passage >= 1 && m.passage <= (m.data?.[0] === false ? 5 : 4) &&
            m.passage === (m.data?.[8]?.[13] ?? m.data?.[8]?.[1]))))) && railMessage(m.kind, m.data, host)
    }
    case 'chess':
      if (!int(m.turn, 0, 2147483647)) return false
      if (m.kind === 'settled' || (host && m.kind === 'restart')) return keys(m, 'kind', 'turn')
      return m.kind === (host ? 'move' : 'request') &&
        (host ? keys(m, 'kind', 'turn', 'from', 'to', 'promotion', 'elapsed') && int(m.elapsed, 0, 2147483647)
          : keys(m, 'kind', 'turn', 'from', 'to', 'promotion')) &&
        typeof m.from === 'string' && /^[a-h][1-8]$/.test(m.from) &&
        typeof m.to === 'string' && /^[a-h][1-8]$/.test(m.to) && m.from !== m.to &&
        ['', 'q', 'r', 'b', 'n'].includes(m.promotion)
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
        ['vanilla', 'dino', 'hop', 'blaster', 'chess'].includes(m.mode) &&
        bool(m.enabled) &&
        (!m.enabled || m.mode === 'vanilla' || m.mode === 'dino')
      )
    case 'mix':
      return host && mix(m)
    case 'walkers':
      return host && keys(m, 'actors') && walkers(m.actors)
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
export function receiver(sender, clock = () => performance.now(), report = (reason) => {}) {
  const packets = bucket(185, 300),
    bytes = bucket(256 * 1024, 448 * 1024),
    actions = bucket(18, 32)
  let recent = [],
    closed = false
  function reject(reason) {
    closed = true
    report(reason)
    return null
  }
  return (raw) => {
    if (closed) return null
    const now = clock()
    if (typeof raw !== 'string' || raw.length > maxPacket) return reject('Invalid packet')
    if (!packets(now)) return reject('Packet rate limit')
    if (!bytes(now, raw.length)) return reject('Data rate limit')
    let m
    try {
      m = JSON.parse(raw)
    } catch {}
    if (!validMessage(m, sender)) {
      recent = recent.filter((t) => now - t < 10000)
      recent.push(now)
      if (recent.length < 3) return undefined
      return reject('Invalid messages')
    }
    const motion =
      (m.type === 'rail' && m.kind !== 'action' && m.kind !== 'hallAction' && m.kind !== 'travel' && m.kind !== 'jump' && m.kind !== 'separate') ||
      m.type === 'walkers' ||
      m.type === 'motion'
    if (!motion && !actions(now)) return reject('Action rate limit')
    return m
  }
}
