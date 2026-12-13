export const phrase = (16 * 60) / 200
export const slots = 7
export const home = -1
export const field = -2
export const stageOnly = (positions) => positions.map((p) => (p === field ? home : p))

/** Move, swap, or send the previous occupant to the bench. */
export function place(positions, performer, slot) {
  const previous = positions[performer]
  return positions.map((current, index) => {
    if (index === performer) return slot
    return slot >= 0 && current === slot ? Math.max(home, previous) : current
  })
}

export function toggle(positions, performer) {
  const nearest = [3, 2, 4, 1, 5, 0, 6].find((i) => !positions.includes(i))
  if (positions[performer] === home && nearest === undefined) return positions
  return place(positions, performer, positions[performer] === home ? nearest : home)
}

// Preserve the shared grid even when a WAV has extra decay after the last beat.
export function joinPhrases(first, second, sampleRate) {
  const length = Math.round(phrase * sampleRate)
  const result = new Float32Array(length * 2)
  for (const [i, samples] of [first, second].entries()) {
    result.set(samples.subarray(0, length), length * i)
    const fade = Math.round(0.004 * sampleRate)
    for (let j = 0; j < fade; j++) {
      result[(i + 1) * length - 1 - j] *= j / fade
    }
  }
  return result
}

// A move keeps its original cue. An empty stage resets the transport.
// Times are in AudioContext seconds so rendering delays cannot shift a cue.
export function schedule(previous, positions, now) {
  if (positions.every((slot) => slot === home)) return { epoch: null, cues: [] }
  const epoch = previous.epoch ?? now + 0.025
  const next =
    previous.epoch === null
      ? epoch
      : epoch + Math.max(1, Math.floor((now - epoch) / phrase + 1e-8) + 1) * phrase
  const cues = positions.map((slot, i) => (slot === home ? null : (previous.cues[i] ?? next)))
  return { epoch, cues }
}

export function ticker(seconds) {
  const cycle = Math.floor(seconds / phrase + 1e-8)
  const phase = Math.max(0, seconds - cycle * phrase)
  return {
    loop: (cycle % 2) + 1,
    beat: Math.floor((phase * 16) / phrase + 1e-8),
    left: Math.ceil((phrase - phase) * 10 - 1e-8) / 10,
  }
}
