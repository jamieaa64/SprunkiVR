export const phrase = (16 * 60) / 200
export const slots = 7
export const home = -1

/** Move, swap, or send the previous occupant to the bench. */
export function place(positions, performer, slot) {
  const previous = positions[performer]
  return positions.map((current, index) => {
    if (index === performer) return slot
    return slot !== home && current === slot ? previous : current
  })
}

export function toggle(positions, performer) {
  const nearest = [3, 2, 4, 1, 5, 0, 6].find((i) => !positions.includes(i))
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
