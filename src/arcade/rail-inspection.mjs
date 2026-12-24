import { destination, origin } from './rail-career.mjs'

export const fine = 10
export const reach = 3.25
export const catchReach = 1.65
export const canCheck = stage => ['boarding', 'boarded', 'closing', 'reopening', 'ready', 'running', 'docking', 'arrived'].includes(stage)

// One kit per service. The host keeps a punched-ticket bit per seat.
// A through passenger keeps that stamp until their actual destination.
export function inspection() {
  let owner = 0, checked = 0, wrong = 0, runners = 0, bell = 0, missing = 0
  let held = -1, chase = -1, started = 0
  function clear() {
    held = chase = -1
    started = 0
  }
  return {
    get owner() { return owner },
    get checked() { return checked },
    get wrong() { return wrong },
    get runners() { return runners },
    get bell() { return bell },
    get held() { return held },
    get chase() { return chase },
    get started() { return started },
    kind(seat) {
      const bit = 1 << seat
      return missing & bit ? 'missing' : wrong & bit ? 'invalid' : 'valid'
    },
    take(player, aboard, walking, coach) {
      if (owner || !aboard || !walking || coach !== 0) return false
      owner = player
      return true
    },
    release(player) {
      if (player === owner) { owner = 0; clear() }
    },
    doors(player) {
      if (!owner || owner === player) return true
      bell = (bell + 1) % 256
      return false
    },
    board(leg, run) {
      clear()
      runners = 0
      if (!run) {
        checked = 0
        missing = 1 << (2 + (leg + 1) % 2)
        wrong = (1 << (leg % 2)) | missing
        return
      }
      for (let i = 0; i < 12; i++) {
        const ticket = run.tickets[i]
        if (ticket && origin(ticket) !== leg % 4) continue
        checked &= ~(1 << i)
        wrong &= ~(1 << i)
        missing &= ~(1 << i)
        // Rotate the wrong-zone ticket between seats on successive services.
        if (!ticket) continue
        if (i % 4 === (leg + Math.floor(i / 4)) % 3) wrong |= 1 << i
        if ((i === 2 && leg % 3 === 0) || (leg % 3 === 1 && (wrong & (1 << i)))) {
          missing |= 1 << i
          wrong |= 1 << i
        }
      }
    },
    open(leg, run) {
      clear()
      runners = owner ? wrong & ~checked : 0
      if (run) run.tickets.forEach((ticket, i) => {
        if (!ticket || destination(ticket) !== (leg % 4 || 4)) runners &= ~(1 << i)
      })
    },
    // The host resolves each gesture against an occupied seat in reach.
    // Only a completed hand-back, missing ticket or catch can earn a fine.
    interact(player, seat, stage, transfer, now, distance, action) {
      if (!owner || owner !== player || !Number.isInteger(seat) || seat < 0 || seat >= 12 ||
          checked & (1 << seat) || !(distance >= 0 && distance <= reach)) return false
      const exit = stage === 'leaving' && (runners & (1 << seat))
      if (!canCheck(stage) && !exit) return false
      if (exit || chase >= 0) {
        if (action !== 'catch' || distance > catchReach || (!exit && (seat !== chase || now - started < 0.6))) return false
      } else {
        if (held >= 0) {
          if (action !== 'give' || held !== seat) return false
        } else {
          if (action !== 'check') return false
          if (this.kind(seat) !== 'missing') {
            held = seat
            return false
          }
        }
        // Alternate the passengers who bolt. Keep them inside until the stop.
        if (stage === 'running' && (wrong & (1 << seat)) && seat % 2 === 0) {
          held = -1
          chase = seat
          started = now
          return false
        }
      }
      if (!this.punch(player, seat, stage, transfer)) return false
      clear()
      return true
    },
    punch(player, seat, stage, transfer) {
      if (!owner || owner !== player || !Number.isInteger(seat) || seat < 0 || seat >= 12) return false
      const bit = 1 << seat
      if (checked & bit) return false
      const chasing = stage === 'leaving' && transfer < 1.35 && (runners & bit)
      if (!chasing && !canCheck(stage)) return false
      checked |= bit
      return true
    },
    reset() { owner = checked = wrong = runners = missing = 0; clear() },
    frame() { return [owner, checked, wrong, runners, bell, missing, held, chase, Math.round(started * 1000)] },
    follow(data) {
      const [who, done, bad, fleeing, call, absent = 0, hand = -1, runner = -1, ms = 0] = data
      owner = who
      checked = done
      wrong = bad
      runners = fleeing
      bell = call
      missing = absent
      held = hand
      chase = runner
      started = ms / 1000
    },
  }
}
