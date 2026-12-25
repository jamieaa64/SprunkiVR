import { group, ball, box, disk, bake } from '../../arcade/common'
import { clips, golf, golfBall } from './clips.mjs'
import { star } from './festive'
import {
  type Scenes,
  ease,
  travel,
  arc,
  pulse,
  sin,
  cos,
  PI,
  grips,
  ring,
  gold,
  ink,
  cream,
  blue,
} from './story'

export const golfScene: Scenes = {
  'play golf'(root) {
    const duration = clips.get('play golf')!.duration
    const cup = golfBall(golf.drop)
    const green = group(root)
    disk(green, '#22785b', 0.51, 0.019, cup.z, 0.32, 0.106, 0.283)
    disk(green, '#8de052', 0.51, 0.087, cup.z, 0.34, 0.03, 0.298)
    disk(green, '#55c960', 0.51, 0.103, cup.z, 0.28, 0.006, 0.232)
    disk(green, cream, cup.x, 0.108, cup.z, 0.08, 0.006)
    disk(green, ink, cup.x, 0.112, cup.z, 0.069, 0.004)
    const pole = group(green, cup.x + 0.048, 0.11, cup.z - 0.086)
    for (let i = 0; i < 6; i++) disk(pole, i % 2 ? cream : ink, 0, 0.04 + i * 0.08, 0, 0.009, 0.08)
    ball(pole, gold, 0, 0.49, 0, 0.021)
    box(pole, '#fa254b', 0.098, 0.389, 0, 0.19, 0.13, 0.014)
    box(pole, cream, 0.098, 0.39, 0.009, 0.019, 0.082, 0.008)
    box(pole, cream, 0.084, 0.417, 0.009, 0.038, 0.017, 0.008).rotation.z = 0.48
    box(pole, cream, 0.098, 0.35, 0.009, 0.062, 0.015, 0.008)
    bake(green)

    const tee = golfBall(0)
    disk(root, '#fa254b', tee.x, 0.024, tee.z, 0.012, 0.048)
    disk(root, gold, tee.x, 0.046, tee.z, 0.026, 0.009)
    const club = group(root)
    disk(club, '#a0d9ff', 0, -0.15, 0, 0.011, 0.29)
    disk(club, ink, 0, 0, 0, 0.022, 0.184)
    for (const y of [-0.088, 0.088]) disk(club, gold, 0, y, 0, 0.023, 0.014)
    ball(club, ink, 0.014, -0.285, 0, 0.061, 0.038, 0.05)
    ball(club, blue, 0.012, -0.279, 0.012, 0.049, 0.03, 0.044)
    box(club, cream, 0.067, -0.285, 0, 0.014, 0.064, 0.075).rotation.z = -0.32
    bake(club)
    const shot = group(root)
    ball(shot, '#ffffff', 0, 0, 0, 0.044)
    ring(shot, blue, 0.043, 0.003).rotation.x = PI / 2
    bake(shot)
    const trail = Array.from({ length: 10 }, (_, i) =>
      ball(root, i % 2 ? gold : cream, 0, 0, 0, 0.025 - i * 0.002),
    )
    const sparks = Array.from({ length: 7 }, () => star(root, 0, 0, 0, 1))
    const hands = grips()

    return (p, e) => {
      const t = p * duration
      root.scale.setScalar(ease(t, 0, 0.45) * (1 - ease(t, 7.48, duration)))
      const pos = golfBall(t)
      shot.visible = t < golf.drop
      shot.position.set(pos.x, pos.y, pos.z)
      shot.rotation.z = -Math.max(0, t - golf.hit) * 7
      trail.forEach((bead, i) => {
        const past = t - (i + 1) * 0.044
        bead.visible = past > golf.hit && past < golf.land
        if (bead.visible) {
          const point = golfBall(past)
          bead.position.set(point.x, point.y, point.z)
        }
      })

      const wind = ease(t, 1.05, 1.72) - ease(t, 1.73, golf.hit)
      const follow = ease(t, golf.hit, 2.31) - ease(t, 2.66, 3.55)
      const angle = 0.32 - wind * 2.57 + follow * 1.98 + 0.085 * sin(14 * t) * pulse(t, 0, 1.1)
      const release = ease(t, 3.05, 3.68)
      club.rotation.z = angle
      club.position.set(-0.13 - wind * 0.065 + follow * 0.31, 0.34 + 0.1 * (wind + follow), tee.z)
      club.scale.setScalar(1 - release)
      club.visible = release < 1

      const cheer = ease(t, golf.drop, 6.08)
      const squat = pulse(t, 6.33, golf.jump) + 0.5 * pulse(t, 7.35, 7.65)
      const jump = arc(travel(t, golf.jump, 7.35))
      const arms = ease(t, 6.5, 6.89) - ease(t, 7.22, 7.65)
      for (const hand of [hands.left, hands.right]) {
        const s = hand === hands.left ? -1 : 1
        hand.set(s * 0.19, 0.24 + 0.08 * cheer, 0.1)
        hand.lerp(club.position, 1 - release)
        hand.x += s * (0.045 * sin(angle) * (1 - release) + arms * 0.103)
        hand.y += -s * 0.045 * cos(angle) * (1 - release) + arms * 0.36 + jump * 0.31 - squat * 0.08
        hand.z += arms * 0.12
      }
      const victory = t >= golf.jump
      const burst = victory ? travel(t, golf.jump, 7.61) : travel(t, golf.drop, 6.49)
      sparks.forEach((spark, i) => {
        const a = (i / (sparks.length - 1) - 0.5) * PI
        const r = victory ? 0.33 + burst * 0.19 : burst * 0.23
        spark.visible = burst > 0 && burst < 1
        spark.position.set(
          (victory ? 0 : cup.x) + sin(a) * r,
          (victory ? 0.55 + jump * 0.31 : 0.12 + arc(burst) * 0.1) + cos(a) * r,
          victory ? 0.22 : cup.z,
        )
        spark.rotation.z = a + burst * 3
        spark.scale.setScalar(arc(burst) * (victory ? 0.061 : 0.038))
      })

      const watch = ease(t, golf.hit, 2.6) - cheer
      return {
        ...hands,
        y: jump * 0.31,
        sy: 1 - 0.15 * squat - 0.075 * wind + 0.055 * jump,
        rz: wind * 0.18 - follow * 0.16,
        ry: -0.46 * wind + 0.83 * watch,
        hy: 0.29 * wind + 0.32 * watch,
        hx: e * (1 - cheer) * (0.32 - 0.68 * pulse(t, golf.hit, golf.land)) - 0.13 * jump,
        mouth: cheer > 0.4 ? 'grin' : watch > 0.1 ? 'round' : 'line',
        mood: cheer > 0.4 ? 'happy' : undefined,
        eyesClosed: jump > 0.7,
      }
    }
  },
}
