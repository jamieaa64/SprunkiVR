import { Session, Vec3 } from '@purrnet/cheetah'
import { Simulation } from '@purrnet/three'
import { Ray, type Scene } from 'three'
import { game } from '../game/game.js'
import { sharedButton } from './protocol.mjs'
import { invitations } from './approval'
import { display, Player, RunInput } from './match'
import type { Game } from '../arcade/common'

type Transport = { relay?: string; projectKey?: string }

export async function start(scene: Scene, transport: Transport, name: string, invite: string | undefined, hooks: {
  approve: (letter: string) => Promise<boolean>
  opened: (code: string) => void
  joined: (letter: string) => void
  receive: (packet: string) => void
  ended: (message: string) => void
}) {
  // Cheetah normally consumes these query parameters on load, before our UI
  // could decide which server to create or join.
  const query = new URLSearchParams(location.search)
  if (query.has('host') || query.has('join') || query.has('wait')) throw Error('Open the game without an invite URL')
  const host = !invite
  invitations(name, host ? hooks.approve : undefined)
  const sim = await Simulation.load(game, {
    scene, hosting: 'player-hosted', relay: transport.relay, projectKey: transport.projectKey,
    desyncCheck: import.meta.env.DEV,
    // Room codes can occur in transport diagnostics. Never log them.
    print() {}, printErr() {},
  })
  let closed = false, joined = false, named = false
  let ping = 0, lastFrame = performance.now(), gap = 0, gapAt = lastFrame
  let mine: Player | undefined
  let race: Game | undefined
  const input = new RunInput()
  const prediction: { x: number; z: number; jump: boolean }[] = []
  const runners = [0, 1].map(() => ({ x: 0, z: 0, jump: false, fire: false }))
  let driver: typeof display.rail | undefined
  display.rail = (line, heading, x, z, power, sequence) => {
    if (host && joined && [heading, x, z, power].every(Number.isFinite))
      driver?.(line, heading, x, z, power, Math.max(0, sequence))
  }
  let sampled = 0
  let confirmed = -1, started = false
  const early: string[] = []
  display.begin = xp => {
    if (!race) return
    started = true
    race.teamRank?.(xp)
  }
  const ray = new Ray()
  display.aim = (owner, origin, direction, down) => {
    ray.origin.copy(origin)
    ray.direction.copy(direction).normalize()
    race?.point?.(ray, down, owner ? 0 : 1)
  }
  display.runner = (owner, tick, x, z, jump, fire) => {
    if (!race) return
    if (owner === host) confirmed = tick
    const runner = runners[owner ? 0 : 1]
    runner.x = x
    runner.z = z
    runner.fire = fire
    runner.jump = jump
    sampled |= owner ? 1 : 2
    if (sampled === 3) {
      sampled = 0
      race.update(1 / 60, runners[0], runners[1])
    }
  }
  display.action = (owner, key) => {
    if (!race || !sharedButton(key)) return
    const seat = owner ? 0 : 1
    if (key === 'release') race.release?.(seat)
    else if (race.controls().some(([id]) => id === key)) race.action(key, seat)
  }
  // A confirmed message can arrive in the same frame as the second identity.
  let show: { step: () => void; echo: (value: string) => void } | undefined
  display.pulse = () => show?.step()
  const pending: string[] = []
  display.message = (owner, value) => {
    if (owner === host) return show?.echo(value)
    if (joined) hooks.receive(value)
    else if (pending.length < 8) pending.push(value)
    else hooks.ended('Excessive game data')
  }
  // Only forward fixed labels. The SDK message can contain a private invite.
  const reasons: Record<string, string> = {
    denied: 'Request rejected', 'wrong-build': 'Use the same game version',
    'timed-out': 'Host timed out', 'server-left': 'Host left', failed: 'Connection failed',
    closed: 'Room closed', full: 'Room full', ended: 'Match ended', left: 'Disconnected',
    kicked: 'Removed from room', banned: 'Room access denied',
  }
  const end = (reason: string) => {
    if (!closed) hooks.ended(reasons[reason] ?? 'Room unavailable')
  }
  const unsubscribe = Session.onDisconnected(({ reason }) => queueMicrotask(() => end(reason)))
  return {
    open() {
      const result = invite ? Session.join(invite) : Session.open()
      void result.then(reply => {
        if (closed) return
        if (!reply.ok) end(reply.reason)
        else if (host) hooks.opened(reply.room)
      }, () => end('failed'))
    },
    diagnostics() {
      const now = performance.now()
      const stall = Math.round(Math.max(now - lastFrame, now - gapAt < 10000 ? gap : 0))
      return [ping > 0 && Math.round(ping) + 'ms ping', stall >= 250 && stall + 'ms frame gap',
        document.hidden && 'hidden', !navigator.onLine && 'offline'].filter(Boolean).join(' · ')
    },
    frame() {
      const now = performance.now()
      if (now - lastFrame > gap || now - gapAt >= 10000) {
        gap = now - lastFrame
        gapAt = now
      }
      lastFrame = now
      sim.setInput(input)
      sim.frame()
      if (closed) return
      const status = sim.status
      if (status.state !== 'connected') return
      ping = status.ping
      const players = sim.entities(Player)
      mine = players.find(p => p.isOwner)
      if (mine && race && started) {
        if (early.length) for (const key of early.splice(0)) mine.button(key)
        if (confirmed >= 0 && race.predict) {
          const ahead = mine.tick - confirmed
          const history = mine.history
          // Keep the available tail even when a stall exceeds the window.
          // Both predictors consume these samples synchronously. Reuse their
          // storage, but decode again after rollback even at the same tick.
          const count = Math.min(history.length, Math.max(0, ahead))
          for (let i = 0; i < count; i++) {
            const sample = history[history.length - count + i]
            const step = prediction[i] ??= { x: 0, z: 0, jump: false }
            step.x = ((sample & 255) - 127) / 127
            step.z = (((sample >> 8) & 255) - 127) / 127
            step.jump = !!(sample & 65536)
          }
          prediction.length = count
          race.predict(host ? 0 : 1, prediction)
        }
      }
      if (mine && !named) {
        mine.identify(name)
        named = true
      }
      const other = players.find(p => !p.isOwner)
      if (joined && !other) return hooks.ended('Peer disconnected')
      if (!joined && mine && other && mine.label && /^[A-Z]$/.test(other.label)) {
        joined = true
        hooks.joined(other.label)
        for (const packet of pending.splice(0)) hooks.receive(packet)
      }
    },
    routine(callbacks?: typeof show) { show = callbacks },
    get seed() { return Player.seed },
    send(value: string) { mine?.post(value) },
    run(board?: Game, xp = 0) {
      race = board
      confirmed = -1
      started = false
      early.length = 0
      sampled = 0
      input.x = input.z = 0
      input.jump = input.fire = false
      if (host) mine?.race(!!board, Math.min(50, xp))
    },
    button(key: string) {
      if (!race || !sharedButton(key)) return
      if (started) mine?.button(key)
      else if (early.length < 8) early.push(key)
    },
    aim({ origin, direction }: Ray, down: boolean) {
      mine?.aim(new Vec3(origin.x, origin.y, origin.z), new Vec3(direction.x, direction.y, direction.z), down)
    },
    railDriver(receive?: typeof display.rail) {
      driver = receive
      input.sequence = input.line = input.heading = input.power = input.x = input.z = 0
    },
    railInput(line: number, heading: number, x: number, z: number, power: number, sequence: number) {
      input.sequence = sequence
      input.line = line
      input.heading = heading
      input.x = x
      input.z = z
      input.power = power
    },
    releaseControls() {
      input.x = input.z = input.power = 0
      input.jump = input.fire = false
    },
    controls(x: number, z: number, jump: boolean, fire: boolean) {
      input.sequence++
      input.z = z
      input.fire = fire
      input.x = x
      input.jump = jump
    },
    close() {
      closed = true
      unsubscribe()
      invitations('')
      race = undefined
      show = undefined
      display.pulse = display.message = display.rail = display.runner = display.action = display.aim = display.begin = () => {}
      sim.close()
    },
  }
}
