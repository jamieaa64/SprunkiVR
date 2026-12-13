import { home, phrase, joinPhrases } from './mix.mjs'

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
        env * 0.48 * (Math.sin(wave) + 0.22 * Math.sin(wave * 2)) * Math.exp(-(part === 1 ? 6 : 14) * t)
    }
  }
  return buffer
}

async function loadPart(ctx: AudioContext, index: number) {
  const [one, two] = await Promise.all(
    [0, 1].map(async (i) => {
      const response = await fetch('./band/' + index + '-' + i + '.wav')
      if (!response.ok) throw Error('Missing track')
      return ctx.decodeAudioData(await response.arrayBuffer())
    }),
  )
  const buffer = ctx.createBuffer(
    one.numberOfChannels,
    2 * Math.round(ctx.sampleRate * phrase),
    ctx.sampleRate,
  )
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    buffer
      .getChannelData(i)
      .set(joinPhrases(one.getChannelData(i), two.getChannelData(i), ctx.sampleRate))
  }
  return buffer
}

export class Band {
  private ctx?: AudioContext
  private tracks: AudioBuffer[] = []
  private sources: AudioBufferSourceNode[] = []
  private gains: GainNode[] = []
  private start = 0
  private positions = [home, home, home]
  muted = false
  original = false

  async prepare() {
    try {
      this.original = (await (await fetch('./band/available')).json()) === true
    } catch {
      /* Static hosting has no local asset route. */
    }
  }

  // Called directly from a pointer or VR entry gesture.
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      void this.load(this.ctx)
    }
    if (this.ctx.state !== 'running') void this.ctx.resume()
  }

  private async load(ctx: AudioContext) {
    if (this.original) {
      try {
        this.tracks = await Promise.all([0, 1, 2].map((i) => loadPart(ctx, i)))
      } catch (error) {
        console.warn('Local audio unavailable, using synths', error)
        this.original = false
      }
    }
    if (!this.original) this.tracks = [0, 1, 2].map((i) => synth(ctx, i))
    this.gains = this.tracks.map(() => ctx.createGain())
    this.gains.forEach((g) => {
      g.gain.value = 0
      g.connect(ctx.destination)
    })
    this.sync(this.positions)
  }

  sync(positions: number[]) {
    this.positions = positions
    const ctx = this.ctx
    if (!ctx || !this.tracks.length) return
    const now = ctx.currentTime
    if (positions.some((slot) => slot !== home)) {
      if (!this.sources.length) {
        this.start = now + 0.03
        this.sources = this.tracks.map((track, i) => {
          const source = ctx.createBufferSource()
          source.buffer = track
          source.loop = true
          source.connect(this.gains[i])
          source.start(this.start)
          return source
        })
      }
    } else {
      this.sources.forEach((s) => s.stop(now + 0.025))
      this.sources = []
    }
    this.gains.forEach(({ gain }, i) => {
      gain.cancelScheduledValues(now)
      gain.setTargetAtTime(this.muted || positions[i] === home ? 0 : [0.46, 0.4, 0.28][i], now, 0.005)
    })
  }

  get beat() {
    return this.ctx && this.sources.length
      ? (Math.max(0, this.ctx.currentTime - this.start) * 16) / phrase
      : 0
  }
}
