import { dinosaurCall, sampleRate } from '../../dino-audio.mjs'
import { roarLength } from './clips.mjs'

// A tiny toy voice for fixed lines made from pulses, breath and three
// vowel resonances. There is no text input or external speech service.
// Time, pitch, three formants, voicing, breath.
const hello = [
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
// Both the tongue and the voice follow these three beats, in clip seconds.
export const nurrs = [
  { at: 0.72, length: 0.5, high: 316, low: 287 },
  { at: 1.36, length: 0.5, high: 263, low: 236 },
  { at: 2, length: 1.16, high: 318, low: 211 },
]

function teasingVoice(pitch: number) {
  return nurrs.flatMap(({ at, length, high, low }) => {
    const t = at - nurrs[0].at
    const start = high * pitch,
      end = low * pitch
    // A nasal hum opens into a sliding vowel. Hold the last one longer.
    return [
      [t, start * 0.88, 300, 1120, 2400, 0, 0],
      [t + 0.036, start * 0.92, 300, 1150, 2380, 0.87, 0],
      [t + 0.134, start, 310, 1200, 2250, 0.86, 0],
      [t + 0.17, start, 586, 1380, 1900, 1, 0.02],
      [t + length * 0.71, (start + end) / 2, 522, 1330, 1720, 0.94, 0],
      [t + length - 0.06, end, 479, 1320, 1790, 0.78, 0],
      [t + length, end, 442, 1310, 1770, 0, 0],
    ]
  })
}

// The second phrase in the Simon Says recording is the standalone "hello".
const helloOnly = hello.slice(6).map(([t, ...rest]) => [t - hello[6][0], ...rest])
// A breathy open vowel that falls in pitch as the performer exhales.
function satisfied(pitch: number) {
  return [
    [0, 268 * pitch, 786, 1210, 2750, 0, 0],
    [0.08, 281 * pitch, 815, 1260, 2800, 0.56, 0.91],
    [0.19, 248 * pitch, 830, 1290, 2870, 0.93, 0.45],
    [0.49, 207 * pitch, 784, 1220, 2810, 0.69, 0.51],
    [0.69, 177 * pitch, 708, 1190, 2720, 0.21, 0.61],
    [0.85, 167 * pitch, 685, 1120, 2640, 0, 0],
  ]
}
export type VoiceLine = 'helloOnly' | 'hello' | 'nurr' | 'roar' | 'aaah'
const voices = new Map<string, AudioBuffer>()
export function toyVoice(ctx: AudioContext, line: VoiceLine, pitch: number) {
  // Tune the pulses instead of playing the taunt faster on Pinki.
  const high = line !== 'hello' && pitch > 1
  const key = high ? line + '-high' : line
  const cached = voices.get(key)
  if (cached) return cached
  if (line === 'roar') {
    const voice = ctx.createBuffer(1, Math.round(sampleRate * roarLength), sampleRate)
    const out = voice.getChannelData(0)
    const roar = dinosaurCall('Roar', high ? 137 : 113, () => Math.random() * 2 - 1)
    for (let i = 0; i < out.length; i++) out[i] = 0.24 * roar(i / sampleRate, i / (out.length - 1))
    voices.set(key, voice)
    return voice
  }
  const syllables =
    line === 'helloOnly'
      ? helloOnly
      : line === 'hello'
        ? hello
        : line === 'aaah'
          ? satisfied(high ? 1.18 : 1)
          : teasingVoice(high ? 1.09 : 1)
  const rate = 22050
  const duration = syllables[syllables.length - 1][0]
  const voice = ctx.createBuffer(1, Math.ceil(rate * duration), rate)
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
  voices.set(key, voice)
  return voice
}
