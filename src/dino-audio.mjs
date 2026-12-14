import { dinosaurs, meteor } from './characters/dinosaurs.mjs'
import { phrase } from './mix.mjs'

const tau = Math.PI * 2
const { sin, exp, min } = Math
export const sampleRate = 24000

// Gains for the two mono buses. Leave room for seven coincident attacks.
export function stemLevels(mode) {
  if (mode === 'Music') return [0, 0.29]
  if (mode === 'Blend') return [0.093, 0.225]
  return [0.17, 0]
}
// Length in beats, pitch bend, vibrato speed and depth, breath, harmonics.
// These are playful sound designs, not fossil reconstructions.
const voices = {
  Roar: [4.4, -0.42, 29, 0.14, 0.37, 0.66],
  Growl: [3.7, -0.22, 23, 0.17, 0.4, 0.76],
  Snarl: [2.4, 0.39, 38, 0.22, 0.48, 0.8],
  Grunt: [1.2, -0.48, 18, 0.09, 0.27, 0.31],
  Bellow: [3.8, -0.22, 6, 0.037, 0.13, 0.49],
  Rumble: [3.4, -0.19, 15, 0.19, 0.36, 0.38],
  Trumpet: [3.2, 0.16, 5, 0.036, 0.07, 0.62],
  Honk: [1.8, -0.24, 8, 0.05, 0.11, 0.68],
  Trill: [2.1, 0.3, 17, 0.16, 0.06, 0.26],
  Chirp: [0.78, -0.32, 21, 0.09, 0.1, 0.19],
  Hoot: [1.9, -0.22, 8, 0.045, 0.04, 0.15],
  Hum: [5.6, 0.08, 4, 0.029, 0.07, 0.24],
  Warble: [2.9, -0.17, 9, 0.19, 0.09, 0.27],
}

// One voice per note. Simon Says can borrow a single call without rendering
// either of the two full Dinosaur Jam tracks.
export function dinosaurCall(call, hz, noise) {
  const [, bend, rate, flutter, air, edge] = voices[call]
  let phase = 0,
    breath = 0
  return (t, u) => {
    const accent = sin(Math.PI * u)
    const vibrato = sin(tau * rate * t)
    breath += 0.27 * (noise() - breath)
    phase += (tau * hz * (1 + bend * u + 0.32 * accent + flutter * vibrato + 0.07 * breath)) / sampleRate
    const throat =
      sin(phase + 0.7 * sin(phase * 2)) + edge * (0.68 * sin(phase * 3) + 0.43 * sin(phase * 5))
    const rumble = air * (breath * 2.1 + sin(phase * 0.5))
    const trill = call === 'Trill' ? 0.7 + 0.3 * vibrato : 1
    return 0.78 * accent ** 0.64 * trill * Math.tanh(throat + rumble)
  }
}

// Each mono stem has the same two-phrase length. Start both on a single
// sample clock so the player can blend them even halfway through a roar.
export function renderDinosaur(index, moonlit = false) {
  const { pitch, call, motif, instrument } = index === dinosaurs.length ? meteor : dinosaurs[index]
  const calls = new Float32Array(sampleRate * phrase * 2)
  const music = new Float32Array(calls.length)
  const [length] = voices[call]
  let seed = 1337 + index
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  const beat = phrase / 16
  const event = (data, start, duration, sample) => {
    const offset = Math.round(start * sampleRate)
    const count = min(data.length - offset, Math.round(duration * sampleRate))
    for (let j = 0; j < count; j++) {
      const t = j / sampleRate
      data[offset + j] += sample(t, j / count) * min(1, t * 150, (count - j - 1) / 180)
    }
  }
  const offsets = [0, 2, 5, 7, 9, 11]
  for (let bar = 0; bar < 2; bar++) {
    const onsets = [0, offsets[index % 6] + 3, 10 + (index % 4)]
    for (let n = 0; n < 3; n++) {
      // A short pickup on the first beat, then a call and a pitched reply.
      const start = n === 0 ? 0 : onsets[n] + (bar === 1 ? 1 : 0)
      if (n === 1 && start + length > onsets[2]) continue
      const duration = beat * min(16 - start, length * (n === 0 ? 0.53 : n === 1 ? 0.8 : 1))
      const hz = pitch * (moonlit ? 0.78 : 1) * (n === 1 ? 1.27 : 1) * (bar ? 0.9 : 1)
      event(calls, bar * phrase + start * beat, duration, dinosaurCall(call, hz, noise))
    }
    // Keep the kick clear. A growl rises into the tonic between stomps,
    // then answers a fourth higher with the second phrase.
    if (instrument === 'Stomp') {
      const root = 55 * 2 ** ((bar ? 5 : 0) / 12)
      let phase = 0,
        rasp = 0
      event(music, bar * phrase + (bar ? 8.5 : 4.5) * beat, beat * (bar ? 3.45 : 2.45), (t, u) => {
        rasp += 0.17 * (noise() - rasp)
        const mouth = sin(Math.PI * u)
        const pitch = 1 - 0.43 * exp(-19 * t) - 0.36 * u ** 4 + 0.055 * sin(tau * 27 * t) + 0.09 * rasp
        phase += (tau * root * pitch) / sampleRate
        const growl = sin(phase) + 0.72 * sin(2 * phase + mouth * sin(phase * 3))
        const snarl = sin(5 * phase + 2 * mouth * sin(phase)) + 0.48 * sin(9 * phase)
        return 0.49 * mouth ** 0.62 * Math.tanh(growl + mouth * (0.64 * snarl + 1.5 * rasp))
      })
    }
    // A pentatonic ensemble. Each dinosaur plays its own rhythm, including
    // an answering variation in bar two.
    for (let k = 0; k < 16; k++) {
      const note = motif[k]
      if (note === '-') continue
      const degree = Number(note)
      const semitones = [0, 3, 5, 7, 10][degree] + (bar ? 5 : 0)
      const hz = (moonlit ? 55 : 110) * 2 ** (semitones / 12)
      let last = 0
      const duration = instrument === 'Strings' ? 2.38 : instrument === 'Shaker' ? 0.14 : 0.72
      event(music, bar * phrase + k * beat, duration, (t, u) => {
        const a = t * tau * hz
        const grain = noise()
        const hiss = grain - last
        last = grain
        const rise = min(1, t * 22) * (1 - u) ** 1.6
        const pluck = exp(-6 * t)
        switch (instrument) {
          case 'Stomp':
            return 0.86 * sin(tau * (54 * t + 2.9 * (1 - exp(-48 * t)))) * exp(-10 * t)
          case 'Drum':
            return (0.42 * grain + 0.51 * sin(tau * 178 * t)) * exp(-18 * t)
          case 'Shaker':
            return 0.17 * hiss * exp(-25 * t)
          case 'Claves':
            return 0.48 * sin(a * 6) * exp(-51 * t)
          case 'Wood block':
            return 0.62 * sin(a * 2 + 0.72 * sin(a * 3)) * exp(-27 * t)
          case 'Tom':
            return 0.71 * sin(a * 0.8 + 5 * (1 - exp(-33 * t))) * exp(-10 * t)
          case 'Bass':
            return 0.61 * sin(a * 0.5 + 0.25 * sin(a)) * rise
          case 'Plucked bass':
            return 0.72 * sin(a * 0.5 + 0.39 * sin(a * 1.5)) * pluck
          case 'Marimba':
            return 0.62 * (sin(a * 2) + 0.21 * sin(a * 8.02)) * exp(-9 * t)
          case 'Kalimba':
            return 0.51 * (sin(a * 2) + 0.22 * sin(a * 5)) * pluck
          case 'Star bells':
            return (
              (0.36 * sin(a * 4 + sin(a * 2)) + 0.16 * sin(a * 8.03) + 0.14 * sin(a * 12)) * exp(-3 * t)
            )
          case 'Bells':
            return 0.33 * (sin(a * 4) + 0.45 * sin(a * 8.12)) * exp(-3 * t)
          case 'Chimes':
            return 0.34 * sin(a * 4 + 0.5 * sin(a * 6.1)) * pluck
          case 'Harp':
            return 0.43 * (sin(a * 2) + 0.24 * sin(a * 4)) * exp(-4 * t)
          case 'Strings':
            return 0.25 * (sin(a) + sin(a * 1.004) + 0.57 * sin(a * 1.5)) * sin(Math.PI * u)
          case 'Reed':
            return 0.5 * sin(a * 2 + 0.48 * sin(a * 4)) * rise
          case 'Brass':
            return 0.49 * (sin(a) + 0.4 * sin(a * 3)) * rise
          case 'Horn':
            return 0.53 * sin(a + 0.7 * sin(a)) * rise
          case 'Flute':
            return 0.46 * (sin(a * 2 + 0.15 * sin(t * 33)) + 0.06 * grain) * rise
          case 'Whistle':
            return 0.4 * sin(a * 4 + 0.46 * sin(t * 32)) * rise
          default:
            throw Error('Unknown instrument ' + instrument)
        }
      })
    }
  }
  if (moonlit) {
    // A quiet reply one and a half beats later, wrapped inside the loop.
    const delay = Math.round(sampleRate * beat * 1.5)
    for (const stem of [calls, music]) {
      const original = stem.slice()
      for (let k = 0; k < stem.length; k++)
        stem[k] = 0.81 * original[k] + 0.15 * original[(k + stem.length - delay) % stem.length]
    }
  }
  return [calls, music]
}
