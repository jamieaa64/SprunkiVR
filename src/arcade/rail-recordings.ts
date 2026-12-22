import { cavernLine, type service } from './valley.mjs'

const names = ['open', 'close', 'pull', 'brake', 'roll'] as const
type Sound = typeof names[number]
type Playing = { node: AudioBufferSourceNode; gain: GainNode }

// Short mechanical excerpts only. The service owns timing, including
// door reversals, coasting and stops shorter than a recording.
export function railRecordings(bus: GainNode) {
  const ctx = bus.context
  const controller = new AbortController()
  const clips = new Map<Sound, AudioBuffer>()
  const playing = new Map<Sound, Playing>()
  const output = ctx.createGain()
  output.connect(bus)
  const tunnel = ctx.createGain()
  tunnel.gain.value = 0
  const wall = ctx.createBiquadFilter()
  wall.frequency.value = 1700
  output.connect(wall).connect(tunnel)
  for (const time of [0.048, 0.113]) {
    const delay = ctx.createDelay(0.2)
    delay.delayTime.value = time
    tunnel.connect(delay).connect(bus)
  }

  async function load(name: Sound) {
    const path = './rail/' + name + '.wav'
    const url = typeof __AUDIO_FILES__ === 'undefined' ? path : __AUDIO_FILES__[path]
    try {
      const response = await fetch(url, { signal: controller.signal })
      if (!response.ok) return
      const clip = await ctx.decodeAudioData(await response.arrayBuffer())
      if (!controller.signal.aborted) clips.set(name, clip)
    } catch {
      // The synthesized layers continue on offline or interrupted loads.
    }
  }
  for (const name of names) void load(name)

  function start(name: Sound, level: number, rate: number, offset = 0) {
    const clip = clips.get(name)
    if (!clip || offset >= clip.duration) return
    stop(name)
    const node = ctx.createBufferSource()
    const gain = ctx.createGain()
    node.buffer = clip
    node.loop = name === 'roll'
    node.playbackRate.value = rate
    gain.gain.value = 0
    gain.gain.setTargetAtTime(level, ctx.currentTime, offset ? 0.066 : 0.009)
    node.connect(gain).connect(output)
    node.onended = () => {
      if (playing.get(name)?.node === node) playing.delete(name)
      node.disconnect()
      gain.disconnect()
    }
    playing.set(name, { node, gain })
    node.start(0, offset)
  }
  function stop(name: Sound) {
    const voice = playing.get(name)
    if (!voice) return
    playing.delete(name)
    voice.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.038)
    voice.node.stop(ctx.currentTime + 0.2)
  }

  let previous = '', power = false, slowing = false
  return {
    update(id: string, trip: ReturnType<typeof service>, audible: boolean) {
      const active = audible && (id === 'tube' || id === 'heritage')
      const train = active ? id : ''
      if (train !== previous) {
        for (const name of names) stop(name)
        power = slowing = false
        previous = train
      }
      if (!active) return false
      const { speed, effort } = trip
      const rate = id === 'heritage' ? 0.81 : 1
      const now = ctx.currentTime
      tunnel.gain.setTargetAtTime(trip.line === cavernLine ? 0.19 : 0, now, 0.15)
      if (speed <= 0.04) stop('roll')
      else if (!playing.has('roll')) start('roll', 0, 1)
      const wheels = playing.get('roll')
      if (wheels) {
        wheels.node.playbackRate.setTargetAtTime(0.48 + speed * 0.056, now, 0.1)
        wheels.gain.gain.setTargetAtTime(0.185 * Math.min(1, speed / 9), now, 0.08)
      }
      const pulling = effort > 0.18 && speed > 0
      if (pulling && !power && speed < 8)
        start('pull', 0.29, rate * (0.65 + 0.39 * effort), speed / 1.85)
      if (!pulling) stop('pull')
      power = pulling
      const braking = effort < -0.12 && speed > 0.05
      if (braking && !slowing && speed > 0.6)
        start('brake', 0.34, rate, Math.max(0, 5.85 - speed / (2.5 * -effort)))
      if (!braking) stop('brake')
      slowing = braking
      return clips.has('pull')
    },
    doors(shut: boolean, id: string) {
      const name = shut ? 'close' : 'open'
      if ((id !== 'tube' && id !== 'heritage') || !clips.has(name)) return false
      stop(shut ? 'open' : 'close')
      start(name, shut ? 0.48 : 0.42, id === 'heritage' ? 0.93 : 1)
      return true
    },
    close() {
      controller.abort()
      for (const voice of playing.values()) voice.node.stop()
      playing.clear()
      clips.clear()
      output.disconnect()
      tunnel.disconnect()
    },
  }
}
