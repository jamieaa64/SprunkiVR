import * as T from 'three'
import { Piece, joint } from '../../cel'
import { group, ball, bake } from '../../arcade/common'
import { littleRex, rexHood, rexTail } from '../friends'
import { roarAt, roarLength } from './clips.mjs'
import { sparkles } from './showtime'

const { sin, PI } = Math
const ease = T.MathUtils.smoothstep

// E's hood and tail are modelled in millimetres. The onesie fits the
// performer's narrower torso, leaving the face and feet free to move.
function costume(head: T.Group, body: T.Group) {
  const hood = joint(head, 0, 0.034, 0)
  const p = new Piece()
  rexHood(p)
  p.finish(hood).scale.setScalar(0.00124)
  const suit = joint(body)
  suit.scale.setScalar(0.001)
  p.form('#62b62a', [
    [4, 84, 87],
    [20, 103, 98],
    [103, 99, 91],
    [218, 77, 76],
    [309, 94, 89],
    [337, 90, 82],
  ])
  p.oval('#ffdb76', 0, 133, 69, 68, 125, 41)
  for (const y of [70, 113, 156, 199]) p.oval('#f6b147', 0, y, 108 - 0.0013 * (y - 133) ** 2, 47, 4, 5)
  for (const side of [-1, 1]) {
    for (const y of [51, 102, 144]) p.oval('#338441', side * (99 - y * 0.086), y, 0, 7, 12, 12)
    p.oval('#9edf25', side * 73, 232, 27, 36, 48, 47)
  }
  p.finish(suit)
  const tail = rexTail(suit, 94, -58, 1.21)
  return { hood, suit, tail }
}

// The little visitor has its own feet, jaw and tail. Keep its path relative
// to this stage so two players can each have a visitor at the same time.
function visitor(stage: T.Group) {
  const pet = group(stage)
  const animate = littleRex(pet)
  const surprise = group(stage)
  ball(surprise, '#ffba12', 0, 0.072, 0, 0.021, 0.05, 0.019)
  ball(surprise, '#ffba12', 0, 0, 0, 0.019)
  bake(surprise)
  const puffs = Array.from({ length: 5 }, () => ball(stage, '#fff6da', 0, 0, 0, 1))
  return (t: number) => {
    const enter = ease(t, 1.23, 2.67)
    const startle = sin(PI * ease(t, roarAt + 0.18, roarAt + 0.89))
    const turn = ease(t, roarAt + 0.51, roarAt + 1.18)
    const run = ease(t, 4.87, 6.49)
    const stride =
      sin((PI * (t - 1.23)) / 0.29) * sin(PI * enter) + sin((PI * (t - 4.87)) / 0.146) * sin(PI * run)
    const step = Math.abs(stride)
    const size = 0.94 * ease(t, 1.22, 1.79) * (1 - ease(t, 5.4, 6.49))
    pet.visible = size > 0
    pet.scale.setScalar(size)
    pet.position.set(
      0.085 + 0.176 * enter + 0.35 * run + 0.041 * startle,
      0.025 * step + 0.204 * startle,
      -0.235 + 0.31 * enter - 0.635 * run * run,
    )
    pet.rotation.set(
      -0.11 * enter - 0.195 * startle + 0.25 * turn,
      0.61 - 1.51 * ease(t, 1.93, 2.83) + 2.42 * turn + run,
      0.16 * startle,
      'YXZ',
    )
    animate(t, stride)
    surprise.visible = startle > 0
    surprise.position.copy(pet.position)
    surprise.position.y += 0.403
    surprise.scale.setScalar(Math.sqrt(startle))
    surprise.rotation.z = -0.27
    puffs.forEach((puff, i) => {
      const f = ease(t, 5.02 + i * 0.207, 5.56 + i * 0.207)
      puff.visible = f > 0 && f < 1
      puff.position.set(0.226 + i * 0.066 - f * 0.036, 0.023 + f * 0.073, 0.064 - 0.021 * i * i)
      puff.scale.setScalar((0.055 - i * 0.005) * sin(PI * f))
    })
  }
}

export function rexAdventure(stage: T.Group, body: T.Group, head: T.Group, headwear: T.Group) {
  const { hood, suit, tail } = costume(head, body)
  const scene = group(stage)
  const visit = visitor(scene)
  const sparkle = sparkles(scene, 10)
  const rays = [-1, 0, 1].map((side) => {
    const ray = group(head, 0, -0.079, 0.238)
    ray.rotation.x = side * 0.36
    ball(ray, '#ffcc28', 0, 0, 0.089, 0.012, 0.014, side ? 0.057 : 0.078)
    return ray
  })
  function hide() {
    if (!scene.visible) return
    headwear.visible = true
    hood.visible = suit.visible = scene.visible = false
    for (const ray of rays) ray.visible = false
  }
  function play(t: number) {
    // Swap hats when the performer's back is turned during each spin.
    const change = ease(t, 0.08, 0.96) - ease(t, 6.72, 7.53)
    const dressed = change > 0.5
    hood.visible = suit.visible = dressed
    headwear.visible = !dressed
    scene.visible = true
    sparkle(t < 4 ? (t - 0.29) / 0.86 : (t - 6.59) / 0.98, -0.084, 0.296, 0.235, 0.458)
    tail.rotation.y = 0.59 + 0.32 * sin(7 * t)
    visit(t)
    const watch = ease(t, 1.46, 2.54) - ease(t, 5.9, 6.63)
    const inhale = ease(t, 2.85, roarAt - 0.11) - ease(t, roarAt - 0.11, roarAt + 0.16)
    const roar =
      ease(t, roarAt, roarAt + 0.16) - ease(t, roarAt + roarLength - 0.19, roarAt + roarLength)
    for (const ray of rays) {
      ray.visible = roar > 0
      ray.scale.setScalar(roar * (0.94 + 0.16 * sin(24 * t)))
    }
    return { change, watch, inhale, roar }
  }
  return { hide, play }
}
