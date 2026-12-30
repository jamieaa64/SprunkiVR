import {
  Events, Input, Simulated, Vec3, View, command, on, simulate, withOwnership, type i32,
} from '@purrnet/cheetah'

// Only confirmed ticks can touch profiles, switch games or trigger audio.
export const display = {
  message: (host: boolean, value: string) => {},
  pulse: () => {},
  begin: (xp: number) => {},
  aim: (host: boolean, origin: Vec3, direction: Vec3, down: boolean) => {},
  rail: (line: number, heading: number, x: number, z: number, power: number, sequence: number) => {},
  runner: (host: boolean, tick: number, x: number, z: number, jump: boolean, fire: boolean) => {},
  action: (host: boolean, key: string) => {},
}

export class RunInput extends Input {
  x = 0
  z = 0
  line: i32 = 0
  sequence: i32 = 0
  heading = 0
  power = 0
  fire = false
  jump = false
}

export class Player extends Simulated {
  host = false
  label = ''
  // A bounded input history rolls back with the player. It covers a
  // round trip plus jitter without storing a copy of the Three.js world.
  tick: i32 = 0
  lastSequence: i32 = -1
  repeats: i32 = 0
  history: i32[] = []
  static seed: i32 = 0
  static running = false

  @on(Events.Started) static start() {
    Player.seed = Math.floor(Math.random() * 999999) + 1
  }

  @on(Events.PlayerJoined) static join(e: Events.PlayerJoined) {
    let first = true
    for (const p of Player.findAll()) {
      if (p.owner === e.player) return
      first = false
    }
    Player.spawn({ owner: e.player, host: first })
  }

  @on(Events.PlayerLeft) static leave(e: Events.PlayerLeft) {
    for (const p of Player.findAll()) if (p.owner === e.player) p.destroy()
    Player.running = false
  }

  @command @withOwnership identify(letter: string) {
    if (this.label.length === 0 && letter.length === 1) this.label = letter
  }

  @command @withOwnership post(value: string) {
    if (value.length > 16384) return
    const host = this.host
    View({ verified: true }, () => display.message(host, value))
  }

  @command @withOwnership race(active: boolean, rankXP: i32) {
    if (!this.host) return
    Player.running = active
    if (active) {
      const xp = Math.min(50, Math.max(0, rankXP))
      View({ verified: true }, () => display.begin(xp))
    }
  }

  @command @withOwnership aim(origin: Vec3, direction: Vec3, down: boolean) {
    if (!Player.running || !(origin.lengthSq() <= 120000 && Math.abs(direction.lengthSq() - 1) <= 0.02)) return
    const host = this.host
    View({ verified: true }, () => display.aim(host, origin, direction, down))
  }

  @command @withOwnership button(key: string) {
    if (!Player.running) return
    if (key.length > 12) return
    const host = this.host
    View({ verified: true }, () => display.action(host, key))
  }

  @simulate move(input: RunInput) {
    const host = this.host
    // A frozen phone or interrupted connection can leave Cheetah repeating
    // the last sample. Allow 200 ms of jitter, then release held controls.
    // Count simulation ticks so prediction and rollback agree on both clients.
    if (input.sequence !== this.lastSequence) {
      this.lastSequence = input.sequence
      this.repeats = 0
    } else if (this.repeats < 12) this.repeats++
    // A held left/right button can add one to the horizontal stick axis.
    // Positive bounds also reject non-finite samples before packing history.
    const fresh = this.repeats < 12 && Math.abs(input.x) <= 2 && Math.abs(input.z) <= 1
    const x = fresh ? Math.min(1, Math.max(-1, input.x)) : 0
    const z = fresh ? Math.min(1, Math.max(-1, input.z)) : 0
    if (!Player.running) {
      if (host) {
        View({ verified: true }, () => display.pulse())
        return
      }
      const line = input.line, sequence = input.sequence
      if (line < 1 || line > 4) return
      const heading = Math.max(-Math.PI, Math.min(Math.PI, input.heading))
      const power = fresh ? Math.min(1, Math.max(-1, input.power)) : 0
      View({ verified: true }, () => display.rail(line, heading, x, z, power, sequence))
      return
    }
    const fire = fresh && input.fire
    const jump = fresh && input.jump
    // Two signed axes biased into bytes, followed by a jump bit.
    const movement = (Math.round(x * 127) + 127) + (Math.round(z * 127) + 127) * 256
    this.history.push(movement + (jump ? 65536 : 0))
    if (this.history.length > 72) this.history.shift()
    this.tick++
    const tick = this.tick
    View({ verified: true }, () => display.runner(host, tick, x, z, jump, fire))
  }
}
