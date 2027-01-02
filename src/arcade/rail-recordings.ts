import { handling, steamPowered } from './rail-engines.mjs'
import { samplesFor, timbres } from './rail-timbres.mjs'
import { cavernLine, newYorkLine, type service } from './valley.mjs'

export type SoundRoute = Partial<Pick<ReturnType<typeof service>, 'career'>> & { line: { name: string } }

type Playing = { node: AudioBufferSourceNode; gain: GainNode }

// Keep one decoded copy per clip for this game. Switching trains silences
// the previous vehicle even when its recordings are still loading.
export function railRecordings(mix: { engine: AudioNode; fire: AudioNode; track: AudioNode }, effects: GainNode) {
  const ctx = effects.context
  const controller = new AbortController()
  const requested = new Set<string>()
  const clips = new Map<string, AudioBuffer>()
  const playing = new Map<string, Playing>()
  const output = ctx.createGain()
  output.connect(mix.track)
  // The wheel recording has a bright wash above the tread rumble.
  // Keep the rail joints, door mechanisms and traction clips unfiltered.
  const tread = ctx.createBiquadFilter()
  tread.type = 'lowpass'
  tread.frequency.value = 720
  tread.connect(output)
  const tunnel = ctx.createGain()
  tunnel.gain.value = 0
  const wall = ctx.createBiquadFilter()
  wall.frequency.value = 1700
  output.connect(wall).connect(tunnel)
  for (const time of [0.048, 0.113]) {
    const delay = ctx.createDelay(0.2)
    delay.delayTime.value = time
    tunnel.connect(delay).connect(mix.track)
  }

  async function load(name: string) {
    if (requested.has(name)) return
    requested.add(name)
    const path = './rail/' + name + '.wav'
    const url = typeof __AUDIO_FILES__ === 'undefined' ? path : __AUDIO_FILES__[path]
    try {
      const response = await fetch(url, { signal: controller.signal })
      if (!response.ok) throw Error('Recording unavailable')
      const clip = await ctx.decodeAudioData(await response.arrayBuffer())
      if (!controller.signal.aborted) clips.set(name, clip)
    } catch {
      // Keep the synth live. A later train selection can retry the load.
      requested.delete(name)
    }
  }

  function start(name: string, level: number, rate: number, offset = 0, loop = false) {
    const clip = clips.get(name)
    if (!clip || offset >= clip.duration) return false
    stop(name)
    const node = ctx.createBufferSource()
    const gain = ctx.createGain()
    node.buffer = clip
    node.loop = loop
    node.playbackRate.value = rate
    gain.gain.value = 0
    gain.gain.setTargetAtTime(level, ctx.currentTime, offset || loop ? 0.066 : 0.009)
    const powered = name === voice.horn || name === voice.drive || name === voice.idle || name === 'gear'
    node.connect(gain).connect(name === 'roll' ? tread : name === 'boiler' ? mix.fire : powered ? mix.engine : output)
    node.onended = () => {
      if (playing.get(name)?.node === node) playing.delete(name)
      node.disconnect()
      gain.disconnect()
    }
    playing.set(name, { node, gain })
    node.start(0, offset)
    return true
  }

  function stop(name: string, fade = 0.032) {
    const voice = playing.get(name)
    if (!voice) return
    playing.delete(name)
    voice.gain.gain.setTargetAtTime(0, ctx.currentTime, fade)
    voice.node.stop(ctx.currentTime + 5 * fade)
  }

  function loop(name: string, level: number, rate: number) {
    if (level <= 0) return stop(name)
    const voice = playing.get(name)
    if (!voice) return start(name, level, rate, 0, true)
    voice.node.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.1)
    voice.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.08)
  }

  // Depot previews share decoded clips and the effects volume, while
  // the running train and tunnel remain silent behind the workshop.
  let preview: Playing | undefined
  function stopPreview() {
    if (!preview) return
    preview.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.012)
    preview.node.stop(ctx.currentTime + 0.06)
    preview = undefined
  }
  function prepare(id: string, horn: boolean) {
    const v = timbres[id as keyof typeof timbres]
    const name = horn ? v.horn : v.drive
    void load(name)
    return { name, rate: horn ? v.hornRate : v.rate }
  }
  let previous = '', powered = false, slowing = false, moving = false
  let voice: typeof timbres[keyof typeof timbres] = timbres.express
  return {
    prepare, stopPreview,
    preview(clip: ReturnType<typeof prepare>, pitch?: number) {
      const { name, rate } = clip
      const buffer = clips.get(name)
      if (!buffer) return false
      stopPreview()
      const node = ctx.createBufferSource(), gain = ctx.createGain()
      node.buffer = buffer
      const now = ctx.currentTime
      const duration = Math.min(buffer.duration / (rate * (pitch ?? 1.3)), pitch ? 1.3 : 0.92)
      node.playbackRate.setValueAtTime(rate * (pitch ?? 0.68), now)
      if (!pitch) node.playbackRate.linearRampToValueAtTime(rate * 1.3, now + duration)
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(pitch ? 0.37 : 0.31, now + 0.024)
      gain.gain.setTargetAtTime(0, now + duration * 0.76, duration * 0.045)
      node.connect(gain).connect(effects)
      node.onended = () => {
        if (preview?.node === node) preview = undefined
        node.disconnect()
        gain.disconnect()
      }
      preview = { node, gain }
      node.start(now, pitch ? 0 : Math.min(1.5, buffer.duration * 0.16))
      node.stop(now + duration)
      return true
    },
    update(id: string, trip: SoundRoute, audible: boolean,
      motion: Pick<ReturnType<typeof service>, 'speed' | 'effort'>) {
      const train = audible ? id : ''
      if (train !== previous) {
        for (const name of playing.keys()) stop(name)
        powered = slowing = moving = false
        previous = train
        if (audible) {
          voice = timbres[id as keyof typeof timbres]
          for (const name of samplesFor(voice)) void load(name)
        }
      }
      if (!audible) return false
      const { speed, effort } = motion
      const { drive, rate, idle, brake, brakeRate } = voice
      const engine = trip.career?.engine ?? handling(id)
      const pace = Math.min(1, speed / 10)
      const steam = steamPowered(id)
      tunnel.gain.setTargetAtTime(trip.line === cavernLine || trip.line === newYorkLine ? 0.19 : 0, ctx.currentTime, 0.15)
      if (idle !== 'gear' || !speed)
        loop(idle, (idle === 'pump' ? 0.125 : steam ? 0.067 : 0.021) * (1 - 0.94 * pace), rate * (0.9 + pace * 0.17))
      if (voice.joints) loop('roll', 0.143 * pace, (0.53 + speed * 0.042) * (steam ? 0.86 : 1))

      // Cutting power leaves the running gear audible. Reapplying power
      // partway through a run skips the stationary part of the motor ramp.
      const pulling = effort > 0.18 && speed > 0
      if (drive === 'gear') {
        loop(drive, pace * (pulling ? 0.23 : 0.069), 0.48 + speed * 0.104)
      } else if (!steam) {
        // Crossfade the starting clip into a continuously geared motor,
        // including coasting and reapplying traction at line speed.
        const load = 0.031 + Math.max(0, effort) * (id === 'mono' ? 0.047 : 0.085)
        const rpm = rate * (0.46 + speed * 0.066)
        if (idle !== 'gear' || speed > 0) loop('gear', pace * load, rpm)
        if (!pulling) stop(drive, 0.105)
        if (pulling && !powered && clips.has(drive)) {
          const startRate = rate * (0.59 + 0.41 * effort)
          start(drive, (id === 'mono' ? 0.16 : 0.29) * Math.sqrt(effort), startRate, speed * rate / engine.pull)
          powered = true
        }
        if (!pulling) powered = false
      }

      // Place the final squeal near the actual stop even with a light
      // brake setting. Release the air valve once, never on every idle frame.
      if (brake && effort < -0.12 && speed > 0.05) {
        const remaining = speed / (-effort * engine.brake)
        const clip = clips.get(brake)
        if (!slowing && clip && remaining > 0.17 && remaining * brakeRate <= clip.duration + 0.2) {
          const level = brake === 'regen' ? 0.22 : 0.19 + 0.14 * -effort
          slowing = start(brake, level, brakeRate, Math.max(0, clip.duration - remaining * brakeRate))
        }
      } else {
        if (brake) stop(brake)
        slowing = false
      }
      if (speed > 0.65) moving = true
      if (moving && speed <= 0.04) {
        if (id === 'brick') start('latch', 0.26, 1.73)
        start('vent', steam ? 0.24 : !brake || id === 'mono' ? 0.07 : 0.16, rate)
        moving = false
      }
      return clips.has(drive)
    },
    joint(speed: number, blend: number) {
      const level = .235 * voice.joints * Math.min(1, speed / 4) * (1 - .62 * blend)
      return !!voice.joints && start('joint', level, .75 + speed * .052 * (1 - .72 * blend))
    },
    stroke(stroke: number, speed: number, pull: number, beats: number, level: number) {
      const beat = stroke % beats
      const stress = beat === 0 ? 1 : beat === 2 ? 0.88 : 0.72
      const rate = voice.rate * (1 + speed * 0.052 + beat * 0.022 + 0.033 * Math.sin(stroke * 2.12))
      return start(voice.drive, level * stress * (0.075 + 0.39 * pull) / Math.sqrt(1 + speed * 0.14), rate)
    },
    doors(shut: boolean) {
      const [open, close] = voice.doors
      stop(shut ? open : close)
      const name = shut ? close : open
      const level = name === 'shut' ? 0.65 : name === 'seal' ? 0.31 : 0.45
      return start(name, level, voice.doorRate)
    },
    horn(pitch = 1) {
      const { horn, hornRate } = voice
      if (start(horn, horn === 'reed' ? 0.34 : 0.48, hornRate * pitch)) return () => stop(horn)
    },
    close() {
      stopPreview()
      controller.abort()
      for (const voice of playing.values()) voice.node.stop()
      playing.clear()
      clips.clear()
      tread.disconnect()
      output.disconnect()
      tunnel.disconnect()
    },
  }
}
