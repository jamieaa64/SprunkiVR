import { destination, origin } from './rail-career.mjs'

export const fine = 10
// One kit per service. The host keeps a punched-ticket bit per seat.
// A through passenger keeps that stamp until their actual destination.
export function inspection() {
  let owner = 0, checked = 0, wrong = 0, runners = 0, bell = 0
  return {
    get owner() { return owner },
    get checked() { return checked },
    get wrong() { return wrong },
    get runners() { return runners },
    get bell() { return bell },
    take(player, aboard, walking, coach) {
      if (owner || !aboard || !walking || coach !== 0) return false
      owner = player
      return true
    },
    release(player) {
      if (player === owner) owner = 0
    },
    doors(player) {
      if (!owner || owner === player) return true
      bell = (bell + 1) % 256
      return false
    },
    board(leg, run) {
      runners = 0
      if (!run) {
        checked = 0
        wrong = 1 << (leg % 2)
        return
      }
      for (let i = 0; i < 12; i++) {
        const ticket = run.tickets[i]
        if (ticket && origin(ticket) !== leg % 4) continue
        checked &= ~(1 << i)
        wrong &= ~(1 << i)
        // Rotate the wrong-zone ticket between seats on successive services.
        if (ticket && i % 4 === (leg + Math.floor(i / 4)) % 3) wrong |= 1 << i
      }
    },
    open(leg, run) {
      runners = owner ? wrong & ~checked : 0
      if (run) run.tickets.forEach((ticket, i) => {
        if (!ticket || destination(ticket) !== (leg % 4 || 4)) runners &= ~(1 << i)
      })
    },
    punch(player, seat, stage, transfer) {
      if (!owner || owner !== player || !Number.isInteger(seat) || seat < 0 || seat >= 12) return false
      const bit = 1 << seat
      if (checked & bit) return false
      const chasing = stage === 'leaving' && transfer < 1.35 && (runners & bit)
      if (!chasing && !['running', 'docking', 'arrived'].includes(stage)) return false
      checked |= bit
      return true
    },
    reset() { owner = checked = wrong = runners = 0 },
    frame() { return [owner, checked, wrong, runners, bell] },
    follow(data) { [owner, checked, wrong, runners, bell] = data },
  }
}
