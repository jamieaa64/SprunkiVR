// Validate local board snapshots used to exercise the game rules in isolation.
// These snapshots are never accepted as multiplayer messages.
import { levelCount, levelDistance, maxSeed, validBoosts, bossHearts, validHistory } from '../src/arcade/hop-course.mjs'
import { gear, frameStatsOffset, totalTags } from '../src/arcade/blaster-rules.mjs'
import { orbSlots, xpGoal } from '../src/arcade/blaster-xp.mjs'

const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi
const num = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi
const bit = (n) => n === 0 || n === 1

function hopFrame(a) {
  // The rescue history has one mask per previous act.
  const arrival = 118 + levelCount - 1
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
    !int(a[113], 0, 10) || !bit(a[114]) || !bit(a[115]) ||
    [111, 112, 116, 117].some(i => a[i] !== -1 && !num(a[i], 0, a[0])) ||
    !validHistory(a.slice(118, arrival), level, a[arrival + 3]) ||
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
    if (!int(a[i], 0, 8) || !num(a[i + 1], 0, a[0])) return false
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

export function validBoard(a) {
  return Array.isArray(a) && num(a[0], 0, 86400) && (hopFrame(a) || blasterFrame(a))
}
