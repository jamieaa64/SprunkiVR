import { trainAcoustics } from './rail-acoustics'
import { railRecordings, type SoundRoute } from './rail-recordings'
import { pacific, steamPowered } from './rail-engines.mjs'
import type { service } from './valley.mjs'

// Motor fundamental, gearing, running noise resonance, rail joint spacing,
// door actuator frequency and closing bell. A zero interval means rubber tyres.
const voices: Record<string, number[]> = {
  pacific: [42, 2, 145, 8.8, 134, 0],
  swift: [49, 3, 195, 9.2, 142, 0],
  coast: [72, 13, 303, 8.2, 267, 988],
  gotham: [85, 17, 334, 6.1, 280, 1046],
  rivet: [52, 11, 271, 5.4, 178, 831],
  local: [56, 10, 268, 5.2, 175, 0],
  electric: [68, 16, 318, 6.8, 246, 932],
  express: [53, 13, 235, 8, 296, 880],
  steam: [37, 2, 164, 6, 112, 0],
  wood: [56, 3, 328, 4.6, 178, 0],
  brick: [83, 7, 486, 3.5, 390, 660],
  mono: [102, 21, 620, 0, 492, 1175],
  tube: [62, 18, 380, 5.4, 212, 988],
  heritage: [43, 10, 195, 4, 137, 523],
  metro: [74, 15, 304, 9, 358, 784],
}

export function runningSound(output: GainNode) {
  const ctx = output.context
  const bus = ctx.createGain()
  bus.connect(output)
  const mix = trainAcoustics(bus)
  const recordings = railRecordings(mix, output)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const sources = new Set<AudioScheduledSourceNode>()
  function layer(kind: 'noise' | 'sine' | 'triangle', q = 1, destination: AudioNode = mix.track) {
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.connect(destination)
    let source: AudioScheduledSourceNode, pitch: AudioParam
    if (kind === 'noise') {
      const hiss = ctx.createBufferSource()
      hiss.buffer = noise
      hiss.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = q
      hiss.connect(filter).connect(gain)
      source = hiss
      pitch = filter.frequency
    } else {
      const osc = ctx.createOscillator()
      osc.type = kind
      osc.connect(gain)
      source = osc
      pitch = osc.frequency
    }
    sources.add(source)
    source.onended = () => { sources.delete(source); gain.disconnect() }
    return { source, pitch, volume: gain.gain }
  }
  function continuous(kind: Parameters<typeof layer>[0], q = 1, destination: AudioNode = mix.track) {
    const { source, pitch, volume } = layer(kind, q, destination)
    source.start()
    return (hz: number, level: number) => {
      pitch.setTargetAtTime(hz, ctx.currentTime, 0.045)
      volume.setTargetAtTime(level, ctx.currentTime, 0.055)
    }
  }
  function hit(kind: Parameters<typeof layer>[0], hz: number, end: number, level: number, duration: number, delay = 0, destination = mix.track) {
    const { source, pitch, volume } = layer(kind, 0.8, destination)
    const t = ctx.currentTime + delay
    pitch.setValueAtTime(hz, t)
    pitch.exponentialRampToValueAtTime(end, t + duration)
    volume.setValueAtTime(0, t)
    volume.linearRampToValueAtTime(level, t + Math.min(0.028, duration * 0.1))
    volume.exponentialRampToValueAtTime(0.0001, t + duration)
    source.start(t)
    source.stop(t + duration)
  }
  // At line speed the Pacific has nearly 40 exhaust beats per second.
  // Modulate one continuous column of steam on the audio clock instead
  // of restarting a recording and a short hiss on each rendered frame.
  function fastExhaust() {
    const pulse = ctx.createOscillator(), depth = ctx.createGain(), flow = ctx.createGain()
    pulse.connect(depth).connect(flow.gain)
    flow.connect(mix.engine)
    sources.add(pulse)
    pulse.start()
    const rumble = continuous('noise', 1.45, flow)
    const steam = continuous('noise', .72, flow)
    return (hz: number, load: number, blend: number) => {
      pulse.frequency.setTargetAtTime(hz, ctx.currentTime, .04)
      depth.gain.setTargetAtTime(.65 - .39 * blend, ctx.currentTime, .06)
      const pressure = blend * (.29 + .71 * load)
      rumble(156 + hz * 2.2, .36 * pressure)
      steam(530 + hz * 6, .135 * pressure)
    }
  }
  let roar: ReturnType<typeof fastExhaust> | undefined
  const roll = continuous('noise', 1.35), axleTone = continuous('sine')
  const motor = continuous('triangle', 1, mix.engine), gear = continuous('sine', 1, mix.engine), brake = continuous('noise', 14)
  const draught = continuous('noise', 0.7, mix.fire)
  let aperture = 0, tension = 0
  let stage = '', axle = 0, exhaust = 0, door = false, previous = -1
  return {
    listen: mix.listen, horn: recordings.horn, hornOutput: mix.engine,
    fire(events: string[]) {
      const volume = 0.36
      for (const event of events) {
        if (event === 'scoop') hit('noise', 1600, 260, volume, 0.36, 0, mix.fire)
        else if (event === 'throw') {
          for (let i = 0; i < 7; i++) hit('noise', 740 + i * 140, 123, volume / 3, 0.17, i * 0.024, mix.fire)
        } else {
          hit('triangle', 455, 150, volume * 0.38, 0.21, 0, mix.fire)
          hit('noise', 1730, 326, volume * 0.48, 0.14, 0, mix.fire)
        }
      }
    },
    prepare: recordings.prepare, preview: recordings.preview, stopPreview: recordings.stopPreview,
    update(id: string, trip: SoundRoute & Pick<ReturnType<typeof service>, 'stage' | 'door' | 'speed' | 'effort' | 'travel'>, level: number, cabOpen: boolean,
      motion: Pick<ReturnType<typeof service>, 'speed' | 'effort' | 'travel'> = trip) {
      const [base, ratio, resonance, interval, slide, bell] = voices[id]
      const { speed, effort, travel } = motion
      const sampled = recordings.update(id, trip, level > 0, motion)
      const synth = sampled ? 0.29 : 1
      const glide = id === 'mono'
      const steam = steamPowered(id), moving = Math.min(1, speed / 12)
      const pull = Math.max(0, effort), pitch = base + ratio * speed
      const joint = interval ? Math.floor(travel / interval) : 0
      const beats = pacific(id) ? 6 : 4
      const radius = id === 'pacific' ? 1.016 * 0.665 : pacific(id) ? 0.61 : 0.38
      const cadence = speed * beats / (2 * Math.PI * radius)
      const blend = id === 'pacific' ? Math.min(1, Math.max(0, (cadence - 6) / 10)) : 0
      if (blend || roar) (roar ??= fastExhaust())(cadence, pull, blend)
      const stroke = Math.floor(travel * beats / (2 * Math.PI * radius))
      draught(310 + pull * 390, id === 'pacific' ? 0.078 + 0.04 * pull + 0.017 * (1 - blend) * Math.cos(travel * beats / radius) : 0)
      if (level !== previous) bus.gain.setTargetAtTime(level, ctx.currentTime, 0.07)
      if (level || previous > 0) {
        // Keep load and gearing audible after the recorded acceleration
        // ends. Rolling sound stays low, even at full line speed.
        const load = Math.min(1, speed) * (0.16 + 0.84 * pull)
        const regen = Math.max(0, -effort) * moving
        roll(resonance * 0.5 + speed * 4, synth * moving * (interval ? 0.16 : 0.04))
        axleTone(pitch * 0.502, steam ? 0 : moving * 0.014 + load * 0.009)
        motor(pitch, steam ? 0 : moving * 0.013 + load * (sampled ? 0.019 : 0.05))
        gear(pitch * (id === 'tube' ? 3.01 : 2.015), steam ? 0 :
          0.004 * moving + load * (glide ? 0.018 : 0.009) + regen * (glide ? 0.027 : 0.01))
        brake(900 + resonance + speed * 12, glide ? 0 : synth * Math.max(0, -effort) * Math.min(speed, 1) * 0.095)
      }
      if (level > 0 && previous >= 0) {
        if (interval && axle !== joint && speed > 0 && !recordings.joint(speed, blend)) {
          hit('noise', resonance * 2, 80, 0.24 * (1 - .6 * blend), 0.14)
          hit('triangle', base * 2, base, 0.076 * (1 - .6 * blend), 0.12, Math.min(0.18, 0.78 / speed))
        }
        const load = effort > 0.15 ? 1 : effort < -0.15 ? -1 : 0
        if (pacific(id) && load && tension !== load && speed > 0) {
          // Slack travels down the consist as the buffers compress or draw hooks take load.
          for (let n = 0; n < 4; n++) {
            hit('noise', 690, 95, 0.32 / (n + 1), 0.16, n * 0.094)
            hit('sine', 169, 71, 0.11 / (n + 1), 0.21, n * 0.094)
          }
        }
        if (load || !speed) tension = load
        if (steam && blend < 1 && stroke !== exhaust && speed > 0) {
          const recorded = recordings.stroke(stroke, speed, pull, beats, 1 - blend)
          const pressure = (stroke % 2 ? 0.29 : 0.4) * (0.45 + pull) * (1 - blend)
          if (recorded) hit('noise', 2150, 515, pressure * 0.45, Math.min(0.47, 1.17 / speed), 0, mix.engine)
          else hit('noise', resonance * 4, 145, pressure, Math.min(0.45, 1.6 / speed), 0, mix.engine)
        }
        const sliding = trip.stage === 'running' && (aperture === 0 || aperture === 1) && trip.door !== aperture
        if (sliding || (stage !== trip.stage && ['opening', 'reopening', 'closing'].includes(trip.stage))) {
          const shut = sliding ? aperture === 1 : trip.stage === 'closing'
          if (bell && shut) {
            hit('sine', bell, bell, 0.09, 0.39)
            hit('sine', bell * 0.75, bell * 0.75, 0.079, 0.38, 0.19)
          }
          if (!recordings.doors(shut)) {
            hit('noise', slide * 8, slide * 2, 0.19, 0.91)
            hit('triangle', slide * (shut ? 1.45 : 0.73), slide, 0.059, 0.82)
            hit('noise', slide * 1.7, 84, shut ? 0.39 : 0.21, 0.23, 0.68)
            hit('triangle', slide, 65, 0.12, 0.18, 0.7)
          }
        }
        if (door !== cabOpen) {
          hit('noise', 1300, 350, 0.08, 0.54)
          hit('triangle', 280, 100, 0.048, 0.13, 0.34)
        }
      }
      previous = level
      aperture = trip.door
      stage = trip.stage
      door = cabOpen
      axle = joint
      exhaust = stroke
    },
    close() {
      recordings.close()
      for (const source of sources) source.stop()
      bus.disconnect()
    },
  }
}
