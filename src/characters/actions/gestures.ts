import * as T from 'three'
import { bake, ball, group } from '../../arcade/common'
import { star } from './festive'
import { meadowScale, meetingOffset } from './social.mjs'

const { abs, sin, cos, PI } = Math
const ease = T.MathUtils.smoothstep

export function mitten(parent: T.Group, tint: string, s: number) {
  const hand = group(parent)
  ball(hand, '#fff9ed', 0, 0, 0, 0.052, 0.055, 0.05)
  ball(hand, '#fff9ed', -s * 0.039, 0.014, 0.021, 0.023)
  ball(hand, tint, 0, -0.038, 0, 0.047, 0.017, 0.045)
  return bake(hand)
}

// Simon Says uses the full pose. A frozen city figure can perform the same
// choreography with two mittens and a moving base, without a second face rig.
export class Gesture {
  x = 0
  y = 0
  rz = 0
  ry = 0
  hz = 0
  lift = 0
  spread = 0
  depth = 0
  step = 0
  stride = 0

  pose(cmd: string, p: number, e: number) {
    const a = 2 * PI * p
    this.x = this.y = this.rz = this.ry = this.hz = 0
    this.lift = this.spread = this.depth = this.step = this.stride = 0
    switch (cmd) {
      case 'talk':
        this.step = sin(3 * a) * e
        this.lift = 0.17 * e + 0.07 * this.step
        this.hz = 0.13 * this.step
        this.depth = 0.09 * e
        break
      case 'jump':
      case 'happy':
        this.y = abs(sin(2 * a)) * e * (cmd === 'jump' ? 0.38 : 0.14)
        this.lift = 0.35 * e
        this.rz = 0.19 * sin(a) * e
        break
      case 'angry':
        this.rz = 0.13 * sin(7 * a) * e
        this.spread = -0.08 * e
        this.lift = 0.22 * e
        break
      case 'sad':
        this.hz = -0.54 * e
        this.lift = -0.12 * e
        this.y = -0.06 * e
        break
      case 'wave':
        this.hz = -0.18 * e
        break
      case 'clap':
        this.depth = 0.235 * e
        this.spread = -0.139 * abs(sin(2 * a)) * e
        this.lift = 0.06 * e
        this.y = 0.022 * abs(sin(2 * a)) * e
        break
      case 'dance':
        this.x = 0.135 * sin(2 * a) * e
        this.rz = 0.27 * e * sin(3 * a)
        this.hz = -this.rz * 1.5
        this.lift = 0.12 * e
        this.step = sin(4 * a) * e
        this.stride = 0.084
        this.ry = 0.53 * this.step
        break
      case 'cheer':
        this.lift = e * (0.33 + abs(sin(3 * a)) * 0.149)
        this.spread = 0.098 * e
        this.y = e * 0.125 * abs(sin(2 * a))
        break
    }
  }
}

export function wave(point: T.Vector3, p: number, e: number) {
  point.x += (0.126 + 0.061 * sin(8 * PI * p)) * e
  point.y += (0.312 + 0.036 * cos(8 * PI * p)) * e
}

// Work in the meadow frame so the palms meet even when the two walkers
// are still turning. The left performer owns the single shared gold star.
function highFive(g: T.Group, hands: T.Group[]) {
  const spark = star(g, 0, 0, 0, 0.07)
  const target = new T.Vector3()
  const middle = meetingOffset / meadowScale
  function play(p: number, side: number, yaw: number) {
    const reach = ease(p, 0.16, 0.41) - ease(p, 0.55, 0.78)
    const contact = ease(p, 0.34, 0.44) - ease(p, 0.52, 0.66)
    const hand = hands[side > 0 ? 1 : 0]
    const x = side * (middle - 0.059 - 0.106 * (1 - contact))
    const z = 0.106
    target.set(x * cos(yaw) - z * sin(yaw), 0.477 + 0.079 * contact, x * sin(yaw) + z * cos(yaw))
    hand.position.lerp(target, reach)
    if (reach > 0) hand.rotation.z = -side * reach * 0.29
    hand.scale.multiplyScalar(1 + reach * 0.31)
    const flash = ease(p, 0.405, 0.49) - ease(p, 0.53, 0.69)
    spark.visible = side > 0 && flash > 0
    spark.position.set(
      middle * cos(yaw) - z * sin(yaw),
      0.688 + 0.12 * (p - 0.43),
      middle * sin(yaw) + z * cos(yaw),
    )
    spark.rotation.set(0, -yaw, 4 * (p - 0.47))
    spark.scale.setScalar(0.092 * flash)
  }
  return { play, spark }
}

export function crowdGestures(body: T.Group, tint: string, id: string) {
  const pose = new Gesture()
  const props = group(body)
  const hands = [mitten(props, tint, -1), mitten(props, tint, 1)]
  const wide = id === 'computer' || id === 'mr-tree' || id === 'mr-sun'
  let five: ReturnType<typeof highFive> | undefined
  let active = false
  return (cmd = '', p = 0, face = 0, yaw = 0) => {
    if (!cmd) {
      if (active) {
        body.position.set(0, 0, 0)
        body.rotation.set(0, 0, 0)
      }
      active = props.visible = false
      return
    }
    active = props.visible = true
    const e = ease(p, 0, 0.14) * (1 - ease(p, 0.81, 1))
    pose.pose(cmd, p, e)
    const greeting = cmd === 'high five'
    const hop = greeting ? 0.093 * sin(PI * ease(p, 0.27, 0.65)) : 0
    body.position.set(0.74 * pose.x, pose.y + hop, 0)
    body.rotation.set(0, pose.ry, pose.rz + 0.46 * pose.hz)
    for (let i = 0; i < 2; i++) {
      const s = 2 * i - 1,
        hand = hands[i]
      const space = wide && cmd !== 'clap' ? 0.091 : 0
      hand.position.set(
        s * (0.188 + pose.spread + space),
        0.19 + pose.lift,
        0.075 + pose.depth + (wide ? 0.08 : 0) - s * pose.step * pose.stride,
      )
      hand.rotation.z = s * (0.54 + pose.lift * 2 + pose.step)
      hand.scale.setScalar(e)
      if (cmd === 'wave' && s > 0) wave(hand.position, p, e)
    }
    if (greeting) {
      five ??= highFive(props, hands)
      five.play(p, Math.sign(face), yaw)
    } else if (five) five.spark.visible = false
  }
}
