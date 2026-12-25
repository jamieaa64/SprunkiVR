import { platformCall } from './rail-voice.mjs'
import { callingAt, clamp01, schedule, throughService } from './rail-timetable.mjs'
import type { service } from './valley.mjs'

export function ambience(output: GainNode) {
  const ctx = output.context
  const bus = ctx.createGain()
  bus.connect(output)
  const station = ctx.createGain()
  station.gain.value = 0
  station.connect(bus)
  const sources = new Set<AudioScheduledSourceNode>()
  function play(node: AudioScheduledSourceNode, start: number, duration?: number) {
    sources.add(node)
    node.onended = () => { sources.delete(node); node.disconnect() }
    node.start(start)
    if (duration) node.stop(start + duration)
  }
  const calls = new Map<number, AudioBuffer>()
  let voice: AudioBufferSourceNode | undefined
  function silence() {
    voice?.stop()
    voice = undefined
  }
  function announce(line: number, stop: number, arriving: boolean) {
    if (voice && sources.has(voice)) return
    const key = line * 12 + stop * 2 + Number(arriving)
    if (!calls.has(key)) {
      const { data, rate } = platformCall(line, stop, arriving)
      const clip = ctx.createBuffer(1, data.length, rate)
      clip.getChannelData(0).set(data)
      calls.set(key, clip)
    }
    voice = ctx.createBufferSource()
    voice.buffer = calls.get(key)!
    const gain = ctx.createGain()
    gain.gain.value = 0.29
    voice.connect(gain).connect(bus)
    play(voice, ctx.currentTime)
  }
  function note(hz: number, end: number, time: number, level: number, length: number) {
    const osc = ctx.createOscillator(), gain = ctx.createGain()
    osc.frequency.setValueAtTime(hz, time)
    osc.frequency.exponentialRampToValueAtTime(end, time + length)
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(level, time + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length)
    osc.connect(gain).connect(station)
    play(osc, time, length)
  }
  const rumble = ctx.createOscillator(), traction = ctx.createGain()
  rumble.type = 'triangle'
  traction.gain.value = 0
  rumble.connect(traction).connect(bus)
  play(rumble, ctx.currentTime)
  let previous = -1, location = -1, silent = false
  function update(trip: ReturnType<typeof service>, time: number, nearest: number, outside: boolean, muted: boolean, spoken: boolean) {
    if (muted !== silent) {
      silent = muted
      bus.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.04)
      if (muted) silence()
    }
    if (muted) return
    const now = ctx.currentTime
    const { station: id, z, opposite } = callingAt(trip)
    const local = schedule(trip.line, time)
    const { index, phase, speed, remaining, stopped } = local
    const fast = throughService(trip.line, time, local)
    const distance = Math.abs(z)
    const level = outside ? 1 : trip.door ? 0.67 : 0.31
    station.gain.setTargetAtTime(level * clamp01(1 - distance / 32), now, 0.13)
    rumble.frequency.setTargetAtTime(49 + speed * 7, now, 0.09)
    traction.gain.setTargetAtTime(0.046 * clamp01(1 - nearest / 49) * clamp01(speed / 6), now, 0.1)
    const second = Math.floor(time)
    if (previous === second && location === index * 10 + id) return
    previous = second
    location = index * 10 + id
    if (distance > 30) return
    if (fast.at - second === 5 && outside) {
      note(622, 622, now, 0.072, 0.27)
      note(466, 466, now + 0.25, 0.064, 0.36)
    }
    if (spoken && distance < 14 && (remaining === 16 || (stopped && remaining === 7)))
      announce(index, remaining === 16 ? id : opposite, remaining === 16)
    if (remaining === 2) {
      note(792, 792, now, 0.055, 0.29)
      note(792, 792, now + 0.24, 0.055, 0.29)
    }
    if (stopped && phase > 1 && phase < 10) {
      for (const t of [0, 0.34, 0.71]) note(164 + 32 * t, 52, now + t, 0.059, 0.13)
    }
    if (second % 6 === 1) {
      if (index === 0) {
        note(1420, 2330, now, 0.032, 0.21)
        note(1720, 1340, now + 0.19, 0.026, 0.18)
      } else if (index === 1) {
        note(630, 1270, now, 0.036, 0.17)
        note(630, 1270, now + 0.13, 0.012, 0.23)
      } else {
        note(269, 258, now, 0.034, 0.49)
        note(342, 325, now + 0.12, 0.024, 0.48)
      }
    }
  }
  return { announce, silence, update, close() {
    for (const node of sources) node.stop()
    calls.clear()
    bus.disconnect()
  } }
}
