import catalog from './catalog.json' with { type: 'json' }

// IDs are array positions on the wire. Only append to the catalogue.
// Typed phrases, aliases and descriptions stay on this device.
export const commands = catalog.map((c) => ({ ...c, aliases: c.synonyms }))
export const clips = new Map(commands.map((c) => [c.name, c]))

// Sort only the display copy. The parser and multiplayer still index commands by ID.
export const gallery = [...commands].sort(
  (a, b) => a.group.localeCompare(b.group, 'en') || a.name.localeCompare(b.name, 'en'),
)
export const groups = [...new Set(gallery.map((c) => c.group))]

export const toiletDuration = clips.get('poo').duration
export const washDuration = clips.get('wash hands').duration
export const washStart = toiletDuration - washDuration
export const tongueDuration = clips.get('tongue').duration
export const energeticDuration = clips.get('energetic').duration
export const loveDuration = clips.get('love').duration
export const rexDuration = clips.get('t-rex').duration

export const unicornVisit = { spin: 1.12, land: 3.28, pats: [3.87, 4.72], turn: 5.38, fly: 6.12, gone: 7.62 }

// Each crunch coincides with the popcorn reaching the mouth.
export const popcornBites = [2.15, 3.92, 5.98]
export const rocketLaunch = 4.6

// The same clock drives the footsteps, double heartbeats and character poses.
export const lapTimes = [0.46, 1.95, 3.17, 4.16]
export const heartbeats = [0.74, 1.9, 2.94, 4]
export { roarAt, roarLength } from './roar.mjs'
// Fraction of the ramen performance when the last noodle disappears.
export const sighAt = 0.68

// Seconds on the same clock as the meter, ground motion and rumble cues.
export const quakeSteps = [0, 1, 1.82, 2.55, 3.22, 3.84, 4.43, 5, 5.6]
export const quakeFall = 5.93
export const quakeLeap = 6.61
export function quakeLevel(seconds) {
  return quakeSteps.findLastIndex((start) => seconds >= start) + 1
}

// Alternating mallets and matching pitches on the six xylophone bars.
export const melody = [0, 3, 1, 4, 2, 5, 1, 3].map((bar, i) => ({ bar, at: 0.16 + i * 0.09 }))

// Stage coordinates shared by the club, flight trail and Simon Says camera.
export const golf = { hit: 2, land: 4.25, bounce: 4.68, rim: 5.32, drop: 5.72, jump: 6.68 }
export function golfBall(t) {
  const progress = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)))
  const flight = progress(golf.hit, golf.land)
  const hop = progress(golf.land, golf.bounce)
  const roll = progress(golf.bounce, golf.rim)
  const sink = progress(golf.rim, golf.drop)
  return {
    x: 0.07 + 0.32 * flight + 0.07 * hop + 0.09 * roll * (2 - roll) + 0.04 * sink,
    y: 0.09 + 0.06 * flight + 4.6 * flight * (1 - flight) + 0.44 * hop * (1 - hop) - 0.13 * sink ** 3,
    z: 0.27 - 0.6 * flight - 0.08 * hop,
  }
}

// The weight-bearing toe stays still for each glide. The flat shoe
// travels twice as far as the hips, then takes over on the next count.
export const glide = { start: 0.94, step: 0.68, count: 6 }
export const jacks = { start: 0.58, step: 0.96, count: 5 }
export const party = { start: 0.42, beat: 0.354, transform: 6.35, treat: 6.98 }
export const chess = { pick: 2.48, place: 4.18, topple: 4.81 }
export function moonFeet(t) {
  const progress = Math.max(0, Math.min(glide.count, (t - glide.start) / glide.step))
  const step = Math.min(glide.count - 1, Math.floor(progress))
  const u = progress - step
  const side = step % 2 ? -1 : 1
  const shift = Math.min(1, u / 0.81)
  const swap = Math.max(0, (u - 0.81) / 0.19)
  return {
    distance: (step + shift) * 0.124,
    slide: side * (shift - 0.5) * 0.124,
    heel: side * Math.cos(Math.PI * swap),
  }
}
