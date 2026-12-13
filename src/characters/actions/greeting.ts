// A tiny toy voice for "Hi! Hello!" made from pulses, breath and three
// vowel resonances. There is no text input or external speech service.
// Time, pitch, three formants, voicing, breath.
const syllables = [
  [0, 204, 800, 1400, 3000, 0, 0],
  [0.075, 214, 810, 1400, 3000, 0, 0.72],
  [0.13, 227, 820, 1380, 2950, 0.98, 0.14],
  [0.26, 276, 740, 1610, 2930, 1, 0],
  [0.44, 318, 327, 2350, 3020, 0.81, 0],
  [0.56, 315, 307, 2400, 3030, 0, 0],
  [1.19, 218, 600, 1740, 2940, 0, 0],
  [1.275, 208, 594, 1740, 2920, 0, 0.81],
  [1.345, 215, 623, 1750, 2940, 0.84, 0.095],
  [1.49, 222, 589, 1790, 2910, 0.91, 0],
  [1.555, 216, 375, 1195, 3190, 0.55, 0],
  [1.641, 224, 364, 1275, 3190, 0.43, 0],
  [1.733, 261, 584, 1020, 2670, 1, 0],
  [1.87, 320, 514, 955, 2670, 1, 0],
  [2.026, 274, 393, 828, 2760, 0.87, 0],
  [2.18, 207, 337, 877, 2810, 0.4, 0],
  [2.26, 194, 337, 877, 2810, 0, 0],
]
let voice: AudioBuffer | undefined
export function greeting(ctx: AudioContext) {
  if (voice) return voice
  const rate = 22050
  voice = ctx.createBuffer(1, Math.ceil(rate * 2.26), rate)
  const out = voice.getChannelData(0)
  const recent = [0, 0, 0],
    previous = [0, 0, 0],
    decay = [0.989, 0.983, 0.975],
    volume = [1, 0.55, 0.22]
  let phase = 0,
    peak = 0,
    frame = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    if (t > syllables[frame + 1][0]) frame++
    const a = syllables[frame],
      b = syllables[frame + 1]
    const ratio = (t - a[0]) / (b[0] - a[0])
    const value = (n: number) => a[n] + ratio * (b[n] - a[n])
    phase += value(1) / rate
    const pulse = phase >= 1 ? value(5) : 0
    if (phase >= 1) phase--
    const source = pulse + value(6) * 0.143 * (Math.random() * 2 - 1)
    for (let j = 0; j < 3; j++) {
      const angle = (2 * Math.PI * value(2 + j)) / rate
      const r = decay[j]
      const sample = source * Math.sin(angle) + 2 * r * Math.cos(angle) * recent[j] - r * r * previous[j]
      previous[j] = recent[j]
      recent[j] = sample
      out[i] += volume[j] * sample
    }
    peak = Math.max(peak, Math.abs(out[i]))
  }
  for (let i = 0; i < out.length; i++) out[i] *= 0.295 / peak
  return voice
}
