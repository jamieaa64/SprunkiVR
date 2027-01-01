import { toyVoice, type VoiceLine } from './characters/actions/greeting'
import { soundURL, band, black } from './characters/catalog.mjs'
import { slots, phrase, nightPhrase, joinPhrases, schedule } from './mix.mjs'

import type { CastPack } from './characters/resources'
import { deluxe } from './characters/deluxe'
import { sampleRate, stemLevels } from './dino-audio.mjs'

// A portable original sound bank for a checkout without the local project.
function synth(ctx: AudioContext, part: number) {
  const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * phrase * 2), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  const notes = [0, 3, 7, 10, 7, 3, 5, 7]
  for (let i = 0; i < data.length; i++) {
    const sec = i / ctx.sampleRate
    const step = Math.floor(sec / 0.3)
    const t = sec - step * 0.3
    const root = [55, 65.406, 49, 73.416][Math.floor(step / 8)]
    const note = root * (part === 2 ? 8 * 2 ** (notes[step % 8] / 12) : 1)
    const wave = 2 * Math.PI * t * note
    if (part === 0) {
      if (step % 2 === 0 || step % 8 === 5)
        data[i] =
          0.82 * Math.sin(2 * Math.PI * (48 * t + 3 * (1 - Math.exp(-50 * t)))) * Math.exp(-18 * t)
    } else {
      const env = Math.min(1, t * 200, (0.3 - t) * 80)
      data[i] =
        env *
        0.48 *
        (Math.sin(wave) + 0.22 * Math.sin(wave * 2)) *
        Math.exp(-(part === 1 ? 6 : 14) * t)
    }
  }
  return buffer
}

export async function loadPart(ctx: AudioContext, index: number, night: boolean, oc = false) {
  const duration = night ? nightPhrase : phrase
  const url = (take: number) => {
    const path = soundURL(band[index].id, take, night)
    if (typeof __AUDIO_FILES__ === 'undefined') return path
    const asset = __AUDIO_FILES__[path]
    if (!asset) throw Error('Unpackaged track ' + path)
    return asset
  }
  const decode = async (path: string) => {
    const response = await fetch(path)
    if (!response.ok) throw Error('Missing track')
    return ctx.decodeAudioData(await response.arrayBuffer())
  }
  const [first, second] = oc
    ? deluxe![index].tracks[Number(night && index !== 19)]
    : [url(0), url(1)]
  const pending = decode(first)
  const [one, two] = await Promise.all([
    pending,
    !second ? undefined : first === second ? pending : decode(second),
  ])
  // OWAKCX changes from stereo to mono between Phase 2 takes. Duplicate the mono channel.
  const buffer = ctx.createBuffer(
    Math.max(one.numberOfChannels, two?.numberOfChannels ?? 0),
    2 * Math.round(ctx.sampleRate * duration),
    ctx.sampleRate,
  )
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    if (!two) {
      // An OC double-length take has no cut or fade at the middle beat.
      const dest = buffer.getChannelData(i)
      dest.set(one.getChannelData(i).subarray(0, dest.length))
      const fade = Math.round(ctx.sampleRate * 0.004)
      for (let j = 0; j < fade; j++) dest[dest.length - 1 - j] *= j / fade
      continue
    }
    buffer
      .getChannelData(i)
      .set(
        joinPhrases(
          one.getChannelData(i % one.numberOfChannels),
          two.getChannelData(i % two.numberOfChannels),
          ctx.sampleRate,
          duration,
        ),
      )
  }
  return buffer
}

type Track = { audio: AudioBuffer; energy: Float32Array; music?: Float32Array }
type Voice = {
  trim: number
  proximity?: number
  node?: AudioBufferSourceNode
  start?: number
  gain: GainNode
  track?: Track
}

// A short amplitude envelope lets percussion, vocals and effects react to their
// own recorded accents without a live analyser or frame-rate dependent clock.
export function envelope(buffer: AudioBuffer, channel = 0) {
  const pcm = buffer.getChannelData(channel)
  const levels = new Float32Array(Math.round(buffer.duration * 50))
  const stride = Math.round(buffer.sampleRate / 50)
  let peak = 0.001
  for (let i = 0; i < levels.length; i++) {
    let power = 0
    for (let j = i * stride; j < (i + 1) * stride && j < pcm.length; j += 4)
      power += pcm[j] * pcm[j]
    levels[i] = Math.sqrt(power)
    peak = Math.max(peak, levels[i])
  }
  return levels.map((x) => Math.min(1, (x / peak) * 1.6))
}

type ArcadeCards = { pack: CastPack; index: number }[]

export class Band {
  private ctx?: AudioContext
  private master?: GainNode
  private outputPlayer?: HTMLAudioElement
  private starting?: Promise<void>
  private tracks = new Map<number, Promise<Track>>()
  private voices = new Map<number, Voice>()
  private clock: { epoch: number | null; cues: (number | null)[] } = { epoch: null, cues: [] }
  muted = false
  original = false

  private oc = false
  switchDeluxe(on: boolean) {
    if (this.oc === on) return
    this.sync([])
    this.tracks.clear()
    this.oc = on
  }

  private dino = false
  private sound = 'Calls'
  private worker?: Worker
  private jobs = new Map<number, { resolve: (track: Track) => void; pending: Promise<Track> }>()
  private stems?: GainNode[]

  switchDinosaurs(on: boolean, sound: string) {
    if (this.dino !== on) {
      this.sync([])
      this.tracks.clear()
      this.dino = on
    }
    this.dinosaurSound(sound)
  }

  dinosaurSound(sound: string) {
    this.sound = sound
    const levels = stemLevels(sound)
    this.stems?.forEach((stem, i) => {
      stem.gain.setTargetAtTime(levels[i], this.ctx!.currentTime, 0.018)
    })
  }

  private dinosaurTrack(i: number) {
    const job = this.jobs.get(i)
    if (job) return job.pending
    const ctx = this.ctx!
    if (!this.worker) {
      this.worker = new Worker(new URL('./dino-worker.mjs', import.meta.url), { type: 'module' })
      this.worker.onmessage = ({ data: { index, stems } }) => {
        const audio = ctx.createBuffer(2, stems[0].length, sampleRate)
        audio.copyToChannel(stems[0], 0)
        audio.copyToChannel(stems[1], 1)
        this.jobs.get(index)!.resolve({ audio, energy: envelope(audio), music: envelope(audio, 1) })
        this.jobs.delete(index)
        this.releaseIdleWorker()
      }
      this.worker.onerror = () => {
        for (const [index, job] of this.jobs) {
          const audio = synth(ctx, index % 3)
          job.resolve({ audio, energy: envelope(audio) })
        }
        this.jobs.clear()
        this.worker?.terminate()
        this.worker = undefined
      }
    }
    let done!: (t: Track) => void
    const pending = new Promise<Track>((resolve) => (done = resolve))
    this.jobs.set(i, { resolve: done, pending })
    this.worker.postMessage(i)
    return pending
  }
  private night = false
  private battle = false
  private restoreBank?: { dino: boolean; night: boolean; sound: string }
  private lineup?: ArcadeCards
  arcadeMode(cards: ArcadeCards, sound: string) {
    if (this.battle) return
    this.restoreBank = { dino: this.dino, night: this.night, sound: this.sound }
    this.sync([])
    this.switchPhase(false)
    this.tracks.clear()
    this.lineup = cards
    this.switchDinosaurs(
      cards.every((c) => c.pack === 'dino'),
      sound,
    )
    this.battle = true
  }
  private releaseIdleWorker() {
    if (this.jobs.size || this.tracks.size) return
    this.worker?.terminate()
    this.worker = undefined
  }
  releaseTracks() {
    this.sync([])
    this.tracks.clear()
    this.releaseIdleWorker()
  }
  leaveArcade() {
    const back = this.restoreBank
    if (!back) return
    this.sync([])
    this.lineup = undefined
    this.tracks.clear()
    this.battle = false
    this.switchDinosaurs(back.dino, back.sound)
    this.switchPhase(back.night)
    this.restoreBank = undefined
  }
  volume() {
    if (!this.ctx) return
    const count = this.voices.size
    const gain = this.battle ? Math.min(0.56, 3.4 / Math.max(1, count)) : 1
    this.master!.gain.setTargetAtTime(this.muted ? 0 : gain, this.ctx.currentTime, 0.006)
  }
  get duration() {
    return this.night && !this.dino ? nightPhrase : phrase
  }
  switchPhase(night: boolean) {
    if (this.night === night) return
    this.sync([])
    this.tracks.clear()
    this.night = night
  }

  get effectsOutput() { return this.master }

  // Short, local arcade effects share the music stage's audio context and mute button.
  chime(hz: number, end = hz * 1.5, length = 0.12) {
    const ctx = this.ctx
    if (!ctx || this.muted) return
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(hz, now)
    osc.frequency.exponentialRampToValueAtTime(end, now + length)
    gain.gain.setValueAtTime(0.11, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
    osc.connect(gain).connect(this.master!)
    osc.start()
    osc.stop(now + length)
  }

  // A sustained two-note horn through the same mute and output as the band.
  horn(hz: number, whistle: boolean, output: AudioNode = this.master!) {
    const ctx = this.ctx
    if (!ctx || this.muted) return
    const now = ctx.currentTime
    const voices = [1, whistle ? 1.49 : 1.19].map((ratio) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain()
      osc.type = whistle ? 'sine' : 'triangle'
      osc.frequency.setValueAtTime(hz * ratio * 0.92, now)
      osc.frequency.linearRampToValueAtTime(hz * ratio, now + 0.06)
      osc.frequency.linearRampToValueAtTime(hz * ratio * 0.965, now + 0.57)
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(0.065, now + 0.043)
      gain.gain.setValueAtTime(0.052, now + 0.36)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.63)
      osc.connect(gain).connect(output)
      osc.start()
      osc.stop(now + 0.64)
      return osc
    })
    return () => voices.forEach((voice) => voice.stop())
  }

  crunch() {
    const ctx = this.ctx
    if (!ctx || this.muted) return
    const source = ctx.createBufferSource()
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.18), ctx.sampleRate)
    const samples = buffer.getChannelData(0)
    let smooth = 0
    for (let i = 0; i < samples.length; i++) {
      const t = i / ctx.sampleRate
      smooth = 0.63 * smooth + 0.37 * (2 * Math.random() - 1)
      samples[i] = smooth * 0.28 * Math.exp(-21 * t) * (0.58 + 0.42 * Math.cos(306 * t))
    }
    source.buffer = buffer
    source.connect(this.master!)
    source.start()
    this.chime(260, 96, 0.16)
  }

  say(line: VoiceLine, pitch: number) {
    const ctx = this.ctx
    if (!ctx || this.muted) return
    const source = ctx.createBufferSource()
    source.buffer = toyVoice(ctx, line, pitch)
    if (line === 'hello') source.playbackRate.value = 1 + (pitch - 1) * 0.5
    source.connect(this.master!)
    source.start()
    return () => source.stop()
  }

  // Filter noise into a short rushing flush or the lighter hiss of a tap.
  water(flush: boolean) {
    const ctx = this.ctx
    if (!ctx || this.muted) return
    const now = ctx.currentTime,
      length = flush ? 1.08 : 1.45
    const noise = ctx.createBufferSource()
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    noise.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.77
    filter.frequency.setValueAtTime(flush ? 1750 : 3650, now)
    filter.frequency.exponentialRampToValueAtTime(flush ? 210 : 2900, now + length)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(flush ? 0.32 : 0.086, now + 0.13)
    gain.gain.linearRampToValueAtTime(flush ? 0.13 : 0.08, now + length - 0.21)
    gain.gain.linearRampToValueAtTime(0, now + length)
    noise.connect(filter).connect(gain).connect(this.master!)
    noise.start()
    return () => {
      gain.gain.cancelScheduledValues(ctx.currentTime)
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.006)
      noise.stop(ctx.currentTime + 0.04)
    }
  }

  async prepare() {
    try {
      this.original = (await (await fetch('./band/available')).json()) === true
    } catch {
      /* A missing asset bank selects the portable synths. */
    }
  }

  unlock(index?: number) {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.master = this.ctx.createGain()
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state !== 'running') void this.ctx.resume()
    if (index !== undefined && (band[index] !== black || this.night)) void this.load(index)
  }

  // Keep the original graph and clock running when changing the output.
  async setOutput(id: string) {
    this.unlock()
    const ctx = this.ctx! as AudioContext & { setSinkId?: (id: string) => Promise<void> }
    if (ctx.setSinkId) {
      await ctx.setSinkId(id)
      return
    }

    // Firefox offers output selection on media elements only. Bridge the game
    // mix once, keeping the working route until the replacement can play.
    if (this.outputPlayer) return this.outputPlayer.setSinkId(id)
    if (!id) return
    const player = new Audio()
    await player.setSinkId(id)
    const bridge = ctx.createMediaStreamDestination()
    player.srcObject = bridge.stream
    try {
      await player.play()
    } catch (error) {
      bridge.stream.getTracks().forEach((track) => track.stop())
      throw error
    }
    this.master!.disconnect(ctx.destination)
    this.master!.connect(bridge)
    this.outputPlayer = player
  }

  private load(i: number) {
    const existing = this.tracks.get(i)
    if (existing) {
      this.tracks.delete(i)
      this.tracks.set(i, existing)
      return existing
    }
    // Decoded stereo loops are several MB each. Keep the seven reserved
    // voices and a few recent previews, evicting idle tracks first.
    if (this.tracks.size >= slots + 3)
      for (const key of this.tracks.keys()) {
        if (this.clock.cues[key] != null) continue
        this.tracks.delete(key)
        break
      }
    const ctx = this.ctx!
    const pending = (async () => {
      const night = this.night || (!this.oc && i >= 20)
      const card = this.lineup?.[i % 20]
      const index = card?.index ?? (this.oc ? i : i % 20)
      if (this.dino || card?.pack === 'dino') return this.dinosaurTrack(index + (night ? 20 : 0))
      let audio: AudioBuffer
      try {
        audio = this.original
          ? await loadPart(ctx, index, night, this.oc || card?.pack === 'oc-deluxe')
          : synth(ctx, i % 3)
      } catch (error) {
        console.warn('Using a synth for unavailable track', i, error)
        audio = synth(ctx, i % 3)
      }
      return { audio, energy: envelope(audio) }
    })()
    this.tracks.set(i, pending)
    return pending
  }

  // Hop's cast is already on the course. Start each loop at its current
  // musical position, then ride the gain without restarting the source.
  nearby(levels: number[], elapsed: number) {
    if (!this.ctx) return
    if (!levels.length) {
      if (this.voices.size) this.sync([])
      return
    }
    let count = 0,
      changed = false
    for (let i = 0; i < levels.length; i++)
      if (levels[i] >= 0) {
        count++
        if (!this.voices.has(i)) changed = true
      }
    if (changed || count !== this.voices.size)
      this.sync(
        levels.map((value) => (value < 0 ? -1 : 0)),
        elapsed,
        true,
      )
    const now = this.ctx.currentTime
    for (const [i, v] of this.voices) {
      const level = levels[i]
      if (
        v.proximity !== undefined &&
        (v.proximity === level || (level > 0 && Math.abs(v.proximity - level) < 0.005))
      )
        continue
      v.proximity = level
      v.gain.gain.setTargetAtTime(v.trim * level, now, 0.015)
    }
  }

  sync(positions: number[], hostSeconds = 0, aligned = false) {
    const ctx = this.ctx
    if (!ctx) return
    const now = ctx.currentTime
    const empty = this.clock.epoch === null
    this.clock = schedule(this.clock, positions, now, this.duration)
    if (this.clock.epoch === null) this.starting = undefined
    else if (aligned) {
      // Anchor the first sample to simulation time, including on resume or
      // a guest's first frame. A rescue leaves the other parts on the same beat.
      if (empty) this.clock.epoch = now - hostSeconds
      this.clock.cues = this.clock.cues.map((cue) => (cue === null ? null : Math.min(cue, now)))
    } else if (empty && hostSeconds > 0) {
      // Joining a running mix starts at the host's phrase offset.
      this.clock.epoch = now - hostSeconds
      this.clock.cues = this.clock.cues.map((cue) => (cue === null ? null : now))
    } else if (empty) {
      // On a cold Wi-Fi load, wait for the first drop (or entire shuffle)
      // to decode. Otherwise starting partway through could lose the first kick.
      const first = this.clock.cues.flatMap((cue, i) => (cue === null ? [] : [this.load(i)]))
      const ready = Promise.all(first).then(() => {
        if (this.starting !== ready) return
        const epoch = this.clock.epoch!
        const shift = Math.max(0, ctx.currentTime + 0.012 - epoch)
        this.clock = {
          epoch: epoch + shift,
          cues: this.clock.cues.map((cue) => (cue === null ? null : cue + shift)),
        }
        this.starting = undefined
      })
      this.starting = ready
    }
    this.clock.cues.forEach((cue, i) => {
      if (cue === null || this.voices.has(i)) return
      const gain = ctx.createGain()
      const card = this.lineup?.[i % 20]
      const dino = this.dino || card?.pack === 'dino'
      gain.gain.value = dino
        ? 1
        : this.original
          ? [
              0.4, 0.32, 0.24, 0.29, 0.24, 0.35, 0.29, 0.25, 0.22, 0.28, 0.26, 0.25, 0.24, 0.24,
              0.26, 0.3, 0.25, 0.25, 0.25, 0.23,
            ][(card?.index ?? i) % 20]
          : [0.46, 0.4, 0.28][i % 3]
      const voice: Voice = { gain, trim: gain.gain.value }
      if (aligned) gain.gain.value = 0
      this.voices.set(i, voice)
      void Promise.all([this.load(i), this.starting]).then(([track]) => {
        const { audio } = track
        if (this.voices.get(i) !== voice) return
        const node = ctx.createBufferSource()
        voice.node = node
        voice.track = track
        if (track.music) {
          if (!this.stems) {
            this.stems = stemLevels(this.sound).map((level) => {
              const bus = ctx.createGain()
              bus.gain.value = level
              bus.connect(this.master!)
              return bus
            })
          }
          // The two buffer channels are independent mono stems, never left and right ears.
          const splitter = ctx.createChannelSplitter(2)
          gain.connect(splitter)
          this.stems.forEach((bus, i) => splitter.connect(bus, i))
        } else {
          if (dino) {
            voice.trim = 0.3
            gain.gain.cancelScheduledValues(ctx.currentTime)
            gain.gain.value = voice.trim * (voice.proximity ?? 1)
          }
          gain.connect(this.master!)
        }
        node.buffer = audio
        node.loop = true
        // Each recorded pair covers two phrases. Bring the slower Phase 2
        // recordings onto the same grid as the daytime crowd in Blaster and Hop.
        const rate = this.battle ? audio.duration / (2 * phrase) : 1
        node.playbackRate.value = rate
        node.connect(gain)
        const when = Math.max(this.clock.cues[i]!, ctx.currentTime)
        voice.start = when
        node.start(when, ((when - this.clock.epoch!) * rate) % audio.duration)
      })
    })
    for (const [i, voice] of this.voices) {
      if (this.clock.cues[i] != null) continue
      this.voices.delete(i)
      const pending = (voice.start ?? Infinity) > now
      voice.gain.gain.cancelScheduledValues(now)
      if (pending) voice.gain.gain.setValueAtTime(0, now)
      else voice.gain.gain.setTargetAtTime(0, now, 0.004)
      if (voice.node) {
        voice.node.onended = () => voice.gain.disconnect()
        voice.node.stop(pending ? now : now + 0.02)
      } else voice.gain.disconnect()
    }
    this.volume()
  }

  get running() {
    return this.clock.epoch !== null && !this.starting
  }
  get seconds() {
    return this.running ? Math.max(0, this.ctx!.currentTime - this.clock.epoch!) : 0
  }
  waiting(index: number) {
    const cue = this.clock.cues[index]
    return cue != null && (this.ctx!.currentTime < cue || !this.voices.get(index)?.node)
  }
  energy(index: number, seconds: number) {
    const track = this.voices.get(index)?.track
    if (!track) return 0
    const speed = this.battle ? track.audio.duration / (2 * phrase) : 1
    const i = Math.floor(seconds * speed * 50) % track.energy.length
    if (!track.music || this.sound === 'Calls') return track.energy[i]
    return this.sound === 'Music' ? track.music[i] : Math.max(track.energy[i], track.music[i])
  }
}
