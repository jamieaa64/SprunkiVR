// A small invented phonetic alphabet. Each stop keeps its own two-part
// cadence across lines. No text, speech service or microphone is involved.
const vowels = [[740, 1260, 2700], [420, 1960, 2640], [365, 830, 2350], [515, 1050, 2490], [345, 2190, 3010]]
const rate = 24000
const tau = Math.PI * 2
export function platformCall(line, stop, arriving = false) {
  const id = stop ? 1 + line * 5 + stop - 1 : 0
  const notes = [
    [arriving ? 2 : 0, 1, 0.144, 218, 289],
    [arriving ? 0 : 1, 3, 0.191, 275, 214],
    [id % 5, (id + 2) % 5, 0.219, 228, 268 + (id % 4) * 12],
    [Math.floor(id / 5) % vowels.length, (id + 3) % 5, 0.191, 274, 242],
    [(id + 3) % 5, (id + 1) % 5, 0.256, 232, arriving ? 175 : 206],
  ]
  const data = new Float32Array(rate * 2)
  let cursor = Math.round(0.44 * rate)
  let seed = 1109 + id
  for (const [i, [vowel, end, seconds, startHz, endHz]] of notes.entries()) {
    let phase = 0
    const n = Math.floor(seconds * rate)
    const attack = (id + i) % 3
    for (let j = 0; j < n; j++) {
      const t = j / n
      const hz = startHz + (endHz - startHz) * t + 16 * Math.sin(t * Math.PI)
      phase += tau * hz / rate
      const blend = Math.max(0, (t - 0.42) / 0.58)
      const env = Math.min(1, t * 13, (1 - t) * 6)
      // A voiced source through three moving vowel resonances.
      let voice = 0.14 * Math.sin(phase)
      for (let f = 0; f < 3; f++) {
        const centre = vowels[vowel][f] * (1 - blend) + vowels[end][f] * blend
        const harmonic = centre / hz
        const base = Math.floor(harmonic)
        const frac = harmonic - base
        voice += (f === 0 ? 0.27 : f === 1 ? 0.119 : 0.051) *
          ((1 - frac) * Math.sin(base * phase) + frac * Math.sin((base + 1) * phase))
      }
      const onset = Math.max(0, 1 - t * 5)
      seed = seed * 16807 % 2147483647
      const consonant = attack === 0 ? (seed / 2147483647 - 0.5) * 0.29 :
        attack === 1 ? Math.sin(phase * 0.55) * 0.23 : 0
      data[cursor + j] = env * (voice * (1 - onset) + onset * consonant)
    }
    cursor += n + Math.round(rate * (i === 1 ? 0.132 : i === 3 ? 0.015 : 0.042))
  }
  for (const [offset, hz] of [[0, 740], [0.135, 988]]) {
    for (let j = 0; j < rate * 0.34; j++) {
      const t = j / rate
      data[Math.round(rate * offset) + j] += 0.125 * Math.sin(tau * hz * t) * Math.min(1, 90 * t) * Math.exp(-15 * t)
    }
  }
  // Two quiet reflections from the platform canopy.
  for (let i = data.length - 1; i > 3400; i--)
    data[i] += 0.16 * data[i - 1470] + 0.085 * data[i - 3350]
  return { data, rate }
}
