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

// The same clock drives the footsteps, double heartbeats and character poses.
export const lapTimes = [0.46, 1.95, 3.17, 4.16]
export const heartbeats = [0.74, 1.9, 2.94, 4]
export const roarAt = 3.75
export const roarLength = 1.15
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
