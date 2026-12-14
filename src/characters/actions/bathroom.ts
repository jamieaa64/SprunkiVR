import * as T from 'three'
import { bake, ball, box, disk, group } from '../../arcade/common'
import { toiletDuration, washDuration, washStart } from './clips.mjs'

const { sin, cos, PI } = Math
const smooth = T.MathUtils.smoothstep
const cream = '#fff9df',
  ink = '#252654',
  aqua = '#39e6d0',
  teal = '#0e7a8d',
  gold = '#ffbd32'
export const flushTime = 2.55
export const tapTime = (cmd: string) => (cmd === 'wash hands' ? 0 : washStart) + 0.79

export function bathroomLine(cmd: string, time: number) {
  if (cmd === 'pick nose') {
    if (time < 2.45) return 'Pick your nose!'
    if (time < washStart) return 'Get a tissue!'
  } else if (cmd !== 'poo' && cmd !== 'wee' && cmd !== 'wash hands') return
  if (time >= tapTime(cmd) + 1.52) return 'All clean!'
  if (cmd === 'wash hands' || time >= 3.68) return 'Wash your hands!'
  if (time >= flushTime) return 'Flush!'
  return 'To the loo!'
}

// Bake the walls and fixtures separately from the hinged door so the room
// is solid from every angle, even when viewed from above in a headset.
function cubicle(parent: T.Group) {
  const room = group(parent, -0.096, 0, -0.132)
  const shell = group(room)
  box(shell, teal, 0, 0.021, 0, 0.54, 0.042, 0.47)
  box(shell, '#9ffbed', 0, 0.405, -0.21, 0.51, 0.78, 0.035)
  for (const side of [-1, 1]) {
    box(shell, '#2abeb2', 0.248 * side, 0.405, 0, 0.038, 0.78, 0.44)
    disk(shell, teal, 0.25 * side, 0.397, 0.21, 0.028, 0.76)
  }
  box(shell, teal, 0, 0.786, 0, 0.565, 0.066, 0.49)
  box(shell, aqua, 0, 0.825, 0, 0.556, 0.026, 0.482)
  for (const s of [-1, 1]) ball(shell, aqua, s * 0.255, 0.807, 0, 0.032, 0.031, 0.246)
  box(shell, cream, 0, 0.243, -0.148, 0.23, 0.137, 0.077)
  box(shell, '#bad9fb', 0, 0.315, -0.148, 0.249, 0.024, 0.091)
  box(shell, gold, -0.07, 0.277, -0.1, 0.06, 0.016, 0.022)
  disk(shell, cream, 0, 0.1, -0.086, 0.082, 0.13)
  ball(shell, cream, 0, 0.156, -0.058, 0.12, 0.075, 0.135)
  disk(shell, '#93c7ff', 0, 0.213, -0.058, 0.125, 0.026, 0.139)
  disk(shell, '#4bc4fa', 0, 0.228, -0.058, 0.083, 0.008, 0.099)
  disk(shell, cream, 0.184, 0.34, 0.07, 0.04, 0.085).rotation.z = PI / 2
  box(shell, cream, 0.184, 0.302, 0.108, 0.085, 0.088, 0.006)
  bake(shell)

  const door = group(room, -0.227, 0, 0.224)
  box(door, aqua, 0.227, 0.397, 0, 0.453, 0.71, 0.029)
  box(door, cream, 0.227, 0.397, 0.017, 0.386, 0.638, 0.014)
  const plaque = group(door, 0.227, 0.537, 0.026)
  disk(plaque, ink, 0, 0, 0, 0.143, 0.012).rotation.x = PI / 2
  disk(plaque, teal, 0, 0, 0.008, 0.13, 0.01).rotation.x = PI / 2
  // Raised WC lettering stays sharp in VR.
  for (const [i, x] of [-0.099, -0.071, -0.043, -0.015].entries())
    box(plaque, cream, x, 0, 0.016, 0.019, 0.094, 0.011).rotation.z = i % 2 ? -0.29 : 0.29
  box(plaque, cream, 0.036, 0, 0.016, 0.02, 0.098, 0.011)
  for (const s of [-1, 1]) box(plaque, cream, 0.066, s * 0.04, 0.016, 0.067, 0.019, 0.011)
  for (const side of [-1, 1]) {
    ball(door, gold, 0.391, 0.329, 0.034 * side, 0.036)
    box(door, teal, 0.227, 0.161 + side * 0.03, 0.026, 0.228, 0.017, 0.012)
  }
  disk(door, ink, 0.391, 0.388, 0.032, 0.03, 0.014).rotation.x = PI / 2
  bake(door)
  const engaged = ball(door, '#ff3655', 0.391, 0.388, 0.042, 0.021)
  const free = ball(door, '#58ff65', 0.391, 0.388, 0.042, 0.021)
  return (t: number) => {
    const size = smooth(t, 0.28, 0.78) * (1 - smooth(t, 4.54, 5.03))
    room.visible = size > 0
    const locked = t >= 2.44 && t < 3.62
    const flush = sin(PI * smooth(t, flushTime, 3.55))
    room.scale.set(size, size * (1 + 0.022 * flush * sin(27 * t)), size)
    door.rotation.y =
      -1.85 *
      (smooth(t, 0.78, 1.16) - smooth(t, 2, 2.45) + smooth(t, 3.62, 4.02) - smooth(t, 4.74, 5.03))
    engaged.visible = locked
    free.visible = !locked
    return locked
  }
}

function basin(parent: T.Group) {
  const sink = group(parent, 0, 0, 0.26)
  const fixtures = group(sink)
  disk(fixtures, teal, 0, 0.028, 0, 0.114, 0.042, 0.084)
  disk(fixtures, aqua, 0, 0.097, 0, 0.07, 0.15)
  ball(fixtures, cream, 0, 0.163, 0, 0.204, 0.069, 0.132)
  disk(fixtures, '#b2e7ff', 0, 0.205, 0, 0.204, 0.04, 0.132)
  disk(fixtures, '#24baff', 0, 0.225, 0, 0.172, 0.012, 0.1)
  const chrome = '#7294c5'
  disk(fixtures, chrome, 0.15, 0.302, -0.033, 0.018, 0.183)
  box(fixtures, chrome, 0.093, 0.389, -0.033, 0.147, 0.034, 0.034)
  disk(fixtures, ink, 0.035, 0.368, -0.033, 0.021, 0.04)
  ball(fixtures, gold, 0.15, 0.42, -0.033, 0.034, 0.018, 0.031)
  box(fixtures, '#ff76a2', -0.15, 0.26, 0, 0.065, 0.083, 0.059)
  disk(fixtures, cream, -0.15, 0.317, 0, 0.014, 0.041)
  box(fixtures, cream, -0.127, 0.34, 0, 0.063, 0.012, 0.021)
  bake(fixtures)
  const water = disk(sink, '#3fdfff', 0.035, 0.292, -0.033, 0.014, 0.121)
  return (t: number) => {
    const size = smooth(t, 0.4, 0.79) * (1 - smooth(t, 2.32, 2.88))
    sink.visible = size > 0
    sink.scale.setScalar(size)
    water.visible = t >= 0.79 && t < 2.24
    water.scale.x = water.scale.z = 0.016 + 0.003 * sin(34 * t)
  }
}

export function bathroom(parent: T.Group) {
  const root = group(parent)
  const booth = cubicle(root),
    sink = basin(root)
  const suds = Array.from({ length: 10 }, (_, i) => {
    const foam = group(root)
    ball(foam, i % 3 ? '#87edff' : '#f2fdff', 0, 0, 0, 0.033)
    ball(foam, '#ffffff', -0.009, 0.013, 0.024, 0.009)
    return bake(foam)
  })
  function play(cmd: string, p: number) {
    root.visible = true
    const visit = cmd !== 'wash hands'
    const t = visit ? p * toiletDuration : washStart + p * washDuration
    const washTime = t - washStart
    const hidden = booth(visit ? t : toiletDuration)
    sink(washTime)
    const flush = visit && t >= flushTime && t < 3.84
    const wash = smooth(washTime, 0.49, 0.86) - smooth(washTime, 2.15, 2.48)
    const clean = smooth(washTime, 2.2, 2.52) - smooth(washTime, 2.68, 3)
    suds.forEach((bubble, i) => {
      const f = flush ? (t - flushTime - i * 0.065) / 0.64 : (washTime - 0.78 - i * 0.107) / 0.74
      bubble.visible = f > 0 && f < 1
      if (!bubble.visible) return
      bubble.scale.setScalar(sin(PI * f) * (flush ? 1.5 : 1) * (1 + 0.33 * cos(i * 5)))
      const side = i % 2 ? 1 : -1
      bubble.position.set(
        flush ? -0.096 + 0.22 * sin(7 * f + i) : side * (0.04 + 0.28 * f),
        flush ? 0.835 + f * 0.33 : 0.26 + f * 0.31,
        flush ? 0 : 0.318 + 0.04 * cos(i),
      )
    })
    const side = visit ? smooth(t, 0, 0.51) - smooth(t, 1.07, 1.62) : 0
    const inside = visit ? smooth(t, 1.16, 1.98) - smooth(t, 4, 4.72) : 0
    const moving = visit
      ? smooth(t, 0, 0.16) - smooth(t, 1.87, 2) + smooth(t, 3.96, 4.12) - smooth(t, 4.73, 4.98)
      : 0
    const step = moving * sin(t * (cmd === 'wee' ? 22 : 15))
    const small = visit ? smooth(t, 0, 0.54) - smooth(t, 4.35, 4.91) : 0
    return {
      hidden,
      wash,
      clean,
      step,
      scrub: sin(27 * washTime) * wash,
      size: 1 - 0.32 * small,
      x: 0.244 * side - 0.096 * inside,
      z: visit
        ? 0.242 * (smooth(t, 0, 0.48) - smooth(t, 1.31, 1.98)) +
          0.18 * (smooth(t, 4, 4.67) - smooth(t, 4.67, 5.07)) -
          0.072 * inside
        : 0,
      y: 0.045 * inside + Math.abs(step) * (cmd === 'wee' ? 0.06 : 0.027),
      turn: visit ? -PI * (smooth(t, 0.53, 1.32) - smooth(t, 2.49, 3.54)) : 0,
    }
  }
  return { root, play }
}
