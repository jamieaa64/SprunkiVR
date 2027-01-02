import type { Link } from '../social/link'
import type { Game } from './common'

// Both boards run locally. Only the controls, discrete actions and initial
// conditions cross the network. The host starts the clock after both load.
export function duo(board: Game, room: Link, xp = 0): Game {
  const match = room.match!
  let held = 0, jumpUntil = 0, pointing = false, lastAim = 0
  match.run(board, xp)
  return {
    ...board,
    get sky() { return board.sky },
    action(key) {
      // HUD preferences and the diagram belong to this screen only.
      if (key === 'jumpPads' || key === 'jumpGuide') return board.action(key)
      if (key === 'left' || key === 'right') held = key === 'left' ? -1 : 1
      // Sample taps like Space so a phone jump participates in prediction.
      else if (key === 'jump') jumpUntil = performance.now() + 70
      else match.button(key)
    },
    point(ray, down) {
      if (!board.point) return
      const now = performance.now()
      if (!down && (!pointing || now - lastAim < 34)) return
      lastAim = now
      pointing = true
      match.aim(ray, down)
    },
    release() {
      held = 0
      if (pointing) match.button('release')
      pointing = false
    },
    update(_dt, input) {
      match.controls(input.x || held, input.z, input.jump || performance.now() < jumpUntil, input.fire)
    },
    close() {
      match.run()
      return board.close?.() ?? []
    },
  }
}
