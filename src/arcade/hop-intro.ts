import { MathUtils } from 'three'
import type { hero, Parts } from './common'

const { smoothstep: ease, lerp } = MathUtils
const arc = (t: number) => 4 * t * (1 - t)
const beat = (t: number, from: number, to: number) => Math.sin(Math.PI * ease(t, from, to))

// Seconds since landing outside the portal, shared by the rig, props and camera.
export const portalTime = 1.18
export const equip = 2.08, takeoff = 2.78, activate = 3.48, fold = 4.64, lessonTime = 6.42
export const landing = (biome: number) => biome === 3 ? 4.72 : biome === 4 ? 4.9 : 4.28
export const pickupX = (spawn: number) => Math.sign(spawn) * 1.29
export const startX = (spawn: number) => pickupX(spawn) - 1.18

export function lessonSounds(age: number, dt: number, biome: number, sound: Parts['sound']) {
  const crossed = (at: number) => age >= at && age - dt < at
  if (biome === 3 && crossed(equip - 0.39)) sound(410, 710, 0.12)
  if (crossed(equip)) sound(530, 1100, 0.22)
  if (crossed(takeoff)) sound(350, 890, 0.19)
  if (crossed(activate)) sound(680, biome === 5 ? 170 : 1420, 0.34)
  if (biome === 4 && crossed(fold)) sound(870, 180, 0.19)
  if (crossed(landing(biome))) sound(280, 115, 0.12)
  if (crossed(5.22)) sound(670, 1320, 0.21)
}

// Only offset the visible rig. The gameplay body stays at spawn, so even
// the dash cannot collect notes, spend a charge or move a checkpoint.
export function demonstrate(player: ReturnType<typeof hero>, age: number, biome: number, spawn: number) {
  const { model, shade, root } = player
  const walk = ease(age, 0.5, 1.46)
  const bend = beat(age, 1.21, equip + 0.08)
  const land = landing(biome)
  const airborne = age >= takeoff && age < land
  const t = MathUtils.clamp((age - takeoff) / (activate - takeoff), 0, 1)
  const u = MathUtils.clamp((age - activate) / (land - activate), 0, 1)
  const runBack = ease(age, 5.5, 6.34)
  const cheer = beat(age, 5.12, 5.58)
  const returning = biome !== 3 || spawn !== 0
  const step = Math.sin(age * 15) * (arc(walk) + (returning ? arc(runBack) : 0))
  // The slight fall after the first apex makes the second kick readable.
  let y = 1.47 * t * (2.7 - 1.7 * t)
  let x = lerp(startX(spawn), pickupX(spawn), walk)
  if (biome === 3) {
    y += u * (4.85 - 6.32 * u)
  } else if (biome === 4) {
    const glide = MathUtils.clamp((age - activate) / (fold - activate), 0, 1)
    const drop = MathUtils.clamp((age - fold) / (land - fold), 0, 1)
    y += 0.5 * t - 0.77 * glide - 1.2 * drop ** 2
    x += 0.21 * t + 1.38 * glide
  } else {
    x += 0.19 * t + 2.04 * ease(age, activate, activate + 0.46)
    y += 0.28 * u - 1.75 * u ** 2
  }
  const turn = ease(age, 0.09, 0.54) * (1 - ease(age, 1.23, 1.58))
  const lean = biome === 5 ? beat(age, activate - 0.12, land) : 0
  const crouch = beat(age, 2.44, takeoff) + beat(age, land - 0.05, land + 0.26)
  const stretch = 1 - 0.16 * crouch - 0.09 * bend + 0.09 * beat(age, takeoff, takeoff + 0.29)
  const happy = airborne || (age >= land + 0.18 && age < 5.58) || (age >= equip && age < 2.45)
  player.pose(age + portalTime, airborne ? 0.72 : step, happy)
  root.rotation.y = 0
  model.visible = shade.visible = true
  model.scale.set(1 / Math.sqrt(stretch), stretch, 1)
  model.position.set((lerp(x, spawn, runBack) - spawn) / root.scale.x,
    (Math.max(0, y) + 0.21 * cheer) / root.scale.y + 0.032 * Math.abs(step), 0)
  model.rotation.set(0.36 * bend + 0.14 * beat(age, 0, 0.66),
    0.89 * turn - Math.sign(x - spawn) * arc(runBack) + 0.47 * lean,
    -0.44 * lean + 0.15 * cheer - 0.12 * bend)
  shade.position.x += model.position.x * root.scale.x
}

// Move in for the fitting, then pull out before take-off. XR keeps its
// usual stationary table and never follows the demonstration camera.
export function lessonCamera(age: number, biome: number, pair: boolean, aspect: number) {
  const wide = ease(age, 2.09, 2.99)
  const travel = biome === 3 ? 0 : biome === 4 ? 1.55 : 2.16
  const focus = ease(age, -0.96, 0.32) * (1 - ease(age, 5.42, lessonTime))
  const centre = -0.56 * (1 - ease(age, 0.58, 1.52)) + travel * ease(age, 3, 4.65) * 0.72
  const width = (pair ? 5.72 : 3.22) + wide * (biome === 4 ? 1.95 : 0.9)
  const height = lerp(2.48, biome === 3 ? 5.32 : 4.38, wide)
  const distance = Math.max(height, width / aspect) / (2 * Math.tan(MathUtils.degToRad(21)))
  return { focus, centre, height, distance }
}
