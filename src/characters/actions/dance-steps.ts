import { bake, ball, box, disk, group } from '../../arcade/common'
import { clips, glide, jacks, moonFeet } from './clips.mjs'
import { star } from './festive'
import {
  type Scenes,
  blue,
  ease,
  grips,
  ink,
  mint,
  PI,
  pink,
  pulse,
  sin,
  cos,
  tau,
  travel,
  arc,
} from './story'

export const danceSteps: Scenes = {
  moonwalk(root) {
    const floor = group(root)
    box(floor, ink, 0, -0.014, 0, 1.35, 0.034, 0.584)
    for (let i = -4; i <= 4; i++) {
      for (const s of [-1, 1])
        box(floor, i % 2 ? '#6341a6' : '#8056c9', i * 0.147, 0.006, s * 0.139, 0.141, 0.01, 0.269)
      ball(floor, i % 2 ? blue : pink, i * 0.147, 0, -0.292, 0.019)
    }
    bake(floor)
    const streaks = [-1, 1].map((side) => ({
      side,
      strip: box(root, mint, 0, 0.014, 0, 1, 0.006, 0.053),
    }))
    const glint = star(root, 0, 0.085, 0.13, 1)
    const duration = clips.get('moonwalk')!.duration
    return (p) => {
      const t = p * duration,
        end = glide.start + glide.step * glide.count
      const feet = moonFeet(t)
      const ready = ease(t, 0.1, glide.start)
      const finish = ease(t, end, end + 0.92)
      const dancing = ready - finish
      const beat = travel(t, glide.start, end) * glide.count
      const angle = 1.29
      const middle = (glide.count * 0.062 - feet.distance) * dancing
      const x = middle * sin(angle),
        z = middle * cos(angle)
      root.scale.setScalar(ease(t, 0, 0.42) * (1 - ease(t, 5.92, duration)))
      for (const { side, strip } of streaks) {
        const length = 0.246 * pulse(beat % 1, 0, 0.85)
        strip.visible = side * feet.heel < 0 && length > 0.003
        strip.position.set(x + length / 2, 0.014, z - side * 0.072)
        strip.scale.x = length
      }
      glint.position.x = x + 0.12
      glint.rotation.z = t * 6
      glint.scale.setScalar(0.045 * pulse(beat % 1, 0.7, 1))
      const swing = sin(PI * beat)
      return {
        x,
        z,
        ry: angle * ready + (tau - angle) * finish,
        hy: -0.38 * dancing,
        slide: feet.slide * dancing,
        heel: feet.heel * dancing,
        lift: 0.062 * dancing,
        roll: 0.69 * swing,
        hz: 0.06 * swing,
        hx: 0.09 * cos(beat * tau) * dancing,
        y: 0.114 * pulse(t, end, end + 0.92),
        mouth: 'grin',
      }
    }
  },
  'jumping jacks'(root) {
    const hands = grips()
    const count = Array.from({ length: jacks.count }, (_, i) => {
      const badge = group(root, (i - 2) * 0.139, 1.088, 0)
      disk(badge, ink, 0, 0, 0, 0.06, 0.015).rotation.x = PI / 2
      star(badge, 0, 0, 0.014, 0.047)
      return bake(badge)
    })
    const duration = clips.get('jumping jacks')!.duration
    return (p, e) => {
      const beat =
        travel(p * duration, jacks.start, jacks.start + jacks.step * jacks.count) * jacks.count
      const u = beat % 1
      const open = ease(u, 0, 0.41) - ease(u, 0.5, 0.91)
      const jump = 0.109 * arc(travel((u * 2) % 1, 0, 0.82))
      const angle = PI * open
      const reach = 0.182 - 0.126 * open + 0.286 * sin(angle)
      const y = 0.228 + 0.391 * (1 - cos(angle)) + jump
      hands.left.set(-reach, y, 0.093)
      hands.right.set(reach, y, 0.093)
      count.forEach((badge, i) => {
        const lit = travel(beat, i + 0.26, i + 0.46)
        badge.scale.setScalar(0.24 + 0.76 * lit + 0.25 * arc(lit))
        badge.rotation.z = 0.52 * (1 - lit)
      })
      return {
        ...hands,
        y: jump,
        stance: open * 0.139,
        sy: 1 - 0.061 * e * cos(beat * tau * 2),
        mouth: open > 0.7 ? 'round' : 'grin',
        mood: 'happy',
      }
    }
  },
}
