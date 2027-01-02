import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const server = await createServer({ server: { host: '127.0.0.1', port: 5196 } })
await server.listen()
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--autoplay-policy=no-user-gesture-required'],
})
try {
  const page = await browser.newPage()
  const failures = []
  page.on('console', (m) => {
    if (m.text().includes('Using a synth')) failures.push(m.text())
  })
  await page.route('**/simulation.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'simulation.html')
  const result = await page.evaluate(async () => {
    const { Band } = await import('/src/music.ts')
    const { phrase } = await import('/src/mix.mjs')
    const { course, guardianSlots } = await import('/src/arcade/hop-course.mjs')
    const { hop } = await import('/src/arcade/hop.ts')
    const { profiles } = await import('/src/social/saves.mjs')
    const { resources, preparePacks } = await import('/src/characters/resources.ts')
    await preparePacks(2)
    const check = (ok, msg) => {
      if (!ok) throw Error(msg)
    }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const band = new Band()
    await band.prepare()
    check(band.original, 'expected the original recordings')
    band.unlock()
    band.master.disconnect()
    const silent = band.ctx.createGain()
    silent.gain.value = 0
    band.master.connect(silent).connect(band.ctx.destination)
    const ready = async (count = 1) => {
      for (let i = 0; i < 250; i++) {
        if (band.voices.size === count && [...band.voices.values()].every((v) => v.node?.loop))
          return
        await wait(40)
      }
      throw Error('expected ' + count + ' looping sources, found ' + band.voices.size)
    }
    const results = []
    for (const [role, key] of [
      ['host', 'sprunki'],
      ['guest', 'sprunki'],
      ['guest', 'dino'],
    ]) {
      const pack = resources(key)
      const effects = []
      band.dinosaurSound('Calls')
      const game = hop(
        {
          pack,
          book: profiles(),
          band,
          room: { live: true, role },
          sound: (...args) => effects.push(args),
        },
        'E',
      )
      const frame = game.pack()
      const listener = role === 'host' ? 6 : 15
      if (role === 'guest') {
        game.music()
        check(!band.voices.size, 'started the wrong cast before receiving a route')
        game.apply(frame)
      }
      game.music()
      check(band.lineup.every(c => c.pack === 'sprunki'), 'opening should use vanilla audio')
      if (key === 'dino') {
        frame[frame.length - 6] = 5 // Fossil Falls, Act 1
        game.apply(frame)
        game.music()
      }
      check(!band.voices.size, 'patrol sang before rescue')
      frame[frame.length - 6] = key === 'dino' ? 6 : 2
      const id = course(frame.at(-7), frame.at(-6), guardianSlots(pack.cards)).patrols.get(1)
      const move = (distance) => {
        frame[listener] = frame[55] + distance
        frame[listener + 1] = frame[56]
        game.apply(frame)
        game.music()
      }
      frame[0] = 2.4
      move(0)
      check(!band.voices.size, 'a nearby enemy sang')
      const before = effects.length
      frame[53] = 0
      frame[54] = frame[0]
      move(0)
      check(effects.length === before + 1, 'expected a single stomp on rescue')
      await ready()
      await wait(120)
      const start = band.clock.epoch
      const voice = band.voices.get(id)
      const volume = () => voice.gain.gain.value / voice.trim
      const near = volume()
      move(12)
      await wait(120)
      const far = volume()
      check(effects.length === before + 1, 'follower repeated the stomp')
      check(near > 0.7 && Math.abs(near - far) < 0.01, 'rescued voice faded with distance')
      check(voice === band.voices.get(id), 'walking restarted the voice')
      const musicOnly = () => {
        if (key !== 'dino') return
        check(band.lineup[id].pack === 'dino', 'dinosaur music bank not active')
        check(band.stems[0].gain.value < 0.001 && band.stems[1].gain.value > 0.25,
          'expected music without calls')
      }
      musicOnly()
      frame[110] = 2.4
      frame[0] = 6
      move(0)
      await ready()
      musicOnly()
      check(band.voices.has(id + 20) && !band.voices.has(id), 'cage needs the Phase 2 track')
      frame[51] = 0
      frame[52] = frame[0]
      move(0)
      await ready()
      musicOnly()
      check(band.voices.has(id) && start === band.clock.epoch, 'dance lost the beat')
      results.push({ role, key, near, far })
      for (const v of band.voices.values())
        check(
          Math.abs(v.node.buffer.duration / v.node.playbackRate.value - phrase * 2) < 0.002,
          'loop lengths disagree',
        )
      game.action('pause')
      game.music()
      check(!band.voices.size, 'pause')
      game.action('pause')
      game.music()
      await ready()
      check(band.voices.has(id) && !band.voices.has(id + 20), 'missing friend after resume')
      check(Math.abs(band.ctx.currentTime - band.clock.epoch - frame[0]) < 0.35, 'resume offset')
      // No patrols rescued. The three helpers still sing through both phases.
      frame[53] = -1
      frame[51] = 3
      frame[52] = -1
      move(0)
      await ready(3)
      check([20, 33, 37].every(slot => band.voices.has(slot)), 'helpers sing from the cage')
      frame[51] = 0
      frame[52] = frame[0]
      move(0)
      await ready(3)
      check([0, 13, 17].every(slot => band.voices.has(slot)), 'helpers sing after release')
      musicOnly()
      game.music(true)
      band.leaveArcade()
      check(!band.voices.size && !band.running, 'exit')
      check(band.sound === 'Calls', 'Jump changed the saved dinosaur sound mode')
    }
    // Measure both output channels on the real effects path. Keep the
    // test speakers silent, and isolate the horn from the short chimes.
    const { Group } = await import('/node_modules/three/build/three.module.js')
    const { flyingMetro } = await import('/src/arcade/hop-metro.ts')
    const metro = flyingMetro(new Group(), () => {}, band)
    const splitter = band.ctx.createChannelSplitter(2)
    band.effectsOutput.connect(splitter)
    const meters = [0, 1].map(channel => {
      const meter = band.ctx.createAnalyser()
      splitter.connect(meter, channel)
      const data = new Float32Array(meter.fftSize)
      return () => {
        meter.getFloatTimeDomainData(data)
        return Math.max(...data.map(Math.abs))
      }
    })
    const levels = async () => {
      await wait(240)
      return meters.map(read => read())
    }
    // At x = 22 the train arrives from the right at exactly six seconds.
    metro.update(3.7, 22, true)
    await wait(300)
    metro.update(3.94, 22, true)
    check((await levels())[0] > 0.005, 'no Metro warning horn')
    await wait(500)
    metro.update(5.65, 22, true)
    const right = await levels()
    check(right[1] > 0.01 && right[1] > 2 * right[0], 'missing approach from right ' + right)
    metro.update(6.35, 22, true)
    const left = await levels()
    check(left[0] > 0.01 && left[0] > 2 * left[1], 'missing departure to left ' + left)
    metro.quiet()
    check(Math.max(...await levels()) < 0.0001, 'Metro continued through pause')
    metro.update(6.38, 22, true)
    check((await levels())[0] > 0.01, 'silent after unpausing')
    metro.update(7.2, 22, true)
    check(Math.max(...await levels()) < 0.0001, 'Metro continued after crossing')
    band.muted = true
    metro.update(16, 22, true)
    check(Math.max(...await levels()) < 0.0001, 'muted Metro made sound')
    band.muted = false
    metro.close()
    console.log('Metro warning, stereo pass, pause, resume, end and mute passed')
    return results
  })
  assert.deepEqual(failures, [])
  console.log('Recorded loops, rescue, pause, resume and exit passed. Normalised gains', result)
} finally {
  await browser.close()
  await server.close()
}
