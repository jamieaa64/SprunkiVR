import * as T from 'three'
import type { Link, Message } from '../social/link'
import type { Game, Input } from './common'

// Host owns collisions, pickups and scores. The guest sends controls in
// board coordinates, so a tablet and a headset can use different views.
export function duo(game: Game, room: Link): Game {
  if (!game.pack || !game.apply) throw Error('This game is solo')
  const host = room.role === 'host'
  const size = game.pack().length
  const command = (kind: string, data: unknown) => room.send({ type: 'arcade', kind, data })
  let elapsed = 1,
    timeout = 0,
    pointing = false,
    lastAim = 0
  let input: Input = { x: 0, z: 0, jump: false, fire: false }
  const aim = new T.Ray()
  function receive({ kind, data }: Message) {
    if (!host) {
      if (
        kind === 'frame' &&
        Array.isArray(data) &&
        data.length === size &&
        data.every((n) => Number.isFinite(n) && Math.abs(n) < 1e6)
      )
        game.apply!(data)
      return
    }
    if (kind === 'action' && typeof data === 'string' && game.controls().some((a) => a[0] === data))
      game.action(data, 1)
    if (kind === 'up') game.release?.(1)
    if (!Array.isArray(data) || !data.every((n) => Number.isFinite(n) && Math.abs(n) < 200)) return
    if (kind === 'input' && data.length === 4) {
      timeout = 0.5
      const [x, z, jump, fire] = data
      input = {
        x: T.MathUtils.clamp(x, -1, 1),
        z: T.MathUtils.clamp(z, -1, 1),
        jump: !!jump,
        fire: !!fire,
      }
    }
    if (kind === 'point' && data.length === 7) {
      aim.origin.fromArray(data)
      aim.direction.fromArray(data, 3).normalize()
      game.point?.(aim, !!data[6], 1)
    }
  }
  return {
    ...game,
    get sky() {
      return game.sky
    },
    receive,
    action(key) {
      if (host) game.action(key)
      else command('action', key)
    },
    release() {
      pointing = false
      if (host) game.release?.()
      else command('up', 0)
    },
    point(ray, down) {
      if (host) return game.point?.(ray, down)
      const now = performance.now()
      if (!down && (!pointing || now - lastAim < 34)) return
      lastAim = now
      pointing = true
      command('point', [...ray.origin.toArray(), ...ray.direction.toArray(), +down])
    },
    update(dt, local) {
      elapsed += dt
      if (host) {
        if (timeout > 0 && (timeout -= dt) <= 0) {
          game.release?.(1)
          input = { x: 0, z: 0, jump: false, fire: false }
        }
        game.update(dt, local, input)
        if (elapsed >= 1 / 25) {
          elapsed = 0
          command('frame', game.pack!())
        }
      } else if (
        elapsed >= 1 / 15 ||
        local.jump !== input.jump ||
        local.fire !== input.fire ||
        local.x !== input.x ||
        local.z !== input.z
      ) {
        elapsed = 0
        input = local
        command('input', [local.x, local.z, +local.jump, +local.fire])
      }
    },
  }
}
