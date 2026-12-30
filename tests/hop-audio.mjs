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
    const ready = async (count = 7) => {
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
      const id = course(frame.at(-7), frame.at(-6), guardianSlots(pack.cards)).patrols.get(1)
      await ready()
      await wait(120)
      if (key === 'dino') {
        check(band.lineup[id].pack === 'dino', 'dinosaur music bank not active')
        check(band.stems[0].gain.value < 0.001 && band.stems[1].gain.value > 0.25,
          'expected music without calls')
      }
      const first = band.voices.get(20 + id)
      const opening = first.gain.gain.value / first.trim
      check(opening < 0.01, 'audible at spawn ' + opening)
      frame[0] = 2.4
      const move = (distance) => {
        frame[listener] = frame[55] + distance
        frame[listener + 1] = frame[56]
        game.apply(frame)
        game.music()
      }
      move(4.8)
      await wait(120)
      const start = band.clock.epoch
      const voice = band.voices.get(20 + id)
      const volume = () => voice.gain.gain.value / voice.trim
      const far = volume()
      move(2.625)
      await wait(120)
      const mid = volume()
      move(0.5)
      await wait(120)
      const near = volume()
      move(4.71)
      await wait(120)
      const away = volume()
      results.push({ role, key, opening, far, mid, near, away })
      check(
        far < 0.01 && mid > 0.46 && mid < 0.54 && near > 0.97 && away < 0.01,
        'distance gain ' + JSON.stringify(results),
      )
      check(voice === band.voices.get(20 + id), 'approach restarted the voice')
      move(0)
      await wait(120)
      const before = effects.length
      frame[53] = 0
      frame[54] = frame[0]
      move(0)
      check(effects.length === before + 1, 'expected a single stomp on rescue')
      move(0)
      check(effects.length === before + 1, 'follower repeated the stomp')
      await ready(6)
      await wait(100)
      check(volume() < 0.01, 'rescued voice still audible')
      check(
        !band.voices.has(id + 20) && !band.voices.has(id) && start === band.clock.epoch,
        'rescue lost the beat',
      )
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
      await ready(6)
      check(!band.voices.has(id) && !band.voices.has(id + 20), 'follower audible after resume')
      check(Math.abs(band.ctx.currentTime - band.clock.epoch - frame[0]) < 0.35, 'resume offset')
      game.music(true)
      band.leaveArcade()
      check(!band.voices.size && !band.running, 'exit')
      check(band.sound === 'Calls', 'Jump changed the saved dinosaur sound mode')
    }
    return results
  })
  assert.deepEqual(failures, [])
  console.log('Recorded loops, rescue, pause, resume and exit passed. Normalised gains', result)
} finally {
  await browser.close()
  await server.close()
}
