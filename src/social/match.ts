import {
  Events, Input, Simulated, Vec3, View, command, on, simulate, withOwnership, type i32,
} from '@purrnet/cheetah'

// Only confirmed ticks can touch profiles, switch games or trigger audio.
export const display = {
  message: (host: boolean, value: string) => {},
  begin: (xp: number) => {},
  aim: (host: boolean, origin: Vec3, direction: Vec3, down: boolean) => {},
  rail: (line: number, heading: number, x: number, z: number, power: number) => {},
  runner: (host: boolean, x: number, z: number, jump: boolean, fire: boolean) => {},
  action: (host: boolean, key: string) => {},
}

export class RunInput extends Input {
  x = 0
  z = 0
  line: i32 = 0
  heading = 0
  power = 0
  fire = false
  jump = false
}

export class Player extends Simulated {
  host = false
  label = ''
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
    if (!Player.running || origin.lengthSq() > 120000 || Math.abs(direction.lengthSq() - 1) > 0.02) return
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
    const x = Math.min(1, Math.max(-1, input.x))
    const z = Math.min(1, Math.max(-1, input.z))
    if (!Player.running) {
      const line = input.line
      if (host || line < 1 || line > 4) return
      const heading = Math.max(-Math.PI, Math.min(Math.PI, input.heading))
      const power = Math.min(1, Math.max(-1, input.power))
      View({ verified: true }, () => display.rail(line, heading, x, z, power))
      return
    }
    const fire = input.fire
    const jump = input.jump
    View({ verified: true }, () => display.runner(host, x, z, jump, fire))
  }
}
