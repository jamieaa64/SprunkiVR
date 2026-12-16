import catalog from './catalog.json' with { type: 'json' }

// IDs are array positions on the wire. Only append to the catalogue.
// Typed phrases, aliases and descriptions stay on this device.
export const commands = catalog.map((c) => ({ ...c, aliases: c.synonyms }))
export const groups = [...new Set(commands.map((c) => c.group))]
export const clips = new Map(commands.map((c) => [c.name, c]))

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

// Alternating mallets and matching pitches on the six xylophone bars.
export const melody = [0, 3, 1, 4, 2, 5, 1, 3].map((bar, i) => ({ bar, at: 0.16 + i * 0.09 }))
