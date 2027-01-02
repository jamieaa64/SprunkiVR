import { frameStats } from '../dev/frame-stats.mjs'
import { levelCount, rescueLimit } from '../src/arcade/hop-course.mjs'
import { gameAssets } from './game-assets.mjs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { revision } from './release-history.mjs'

// Instrument a disposable production build only. Neither the website nor the
// ZIP builder imports this plugin. Keep minification and lazy chunks enabled.
const instrument = {
  name: 'performance-sample',
  enforce: 'pre',
  transform(code, file) {
    if (!file.endsWith('/src/main.ts')) return
    const marker = '  world.run('
    if (!code.includes(marker)) throw Error('Could not locate the game render loop')
    return code.replace(
      marker,
      `
      window.__performanceProbe = { renderer, band, book }
      ` + marker,
    )
  },
}

const emit = (data) => console.log(JSON.stringify(data))
const root = await mkdtemp(join(tmpdir(), 'sprunkivr-performance-'))
const cycles = 10
const source = await revision()
const started = Date.now()
let server, browser
try {
  emit({ progress: 'Building a private test copy' })
  const outDir = join(root, 'site')
  await build({
    configFile: false,
    plugins: [instrument, gameAssets()],
    define: { __GAME__: JSON.stringify('all'), __ITCH__: false, __LOCAL_DEV__: false },
    build: { outDir, emptyOutDir: false, target: 'es2022' },
    logLevel: 'error',
  })
  server = await preview({
    configFile: false,
    root,
    build: { outDir },
    preview: { host: '127.0.0.1', port: 0 },
    logLevel: 'error',
  })
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 0.5,
  })
  const cdp = await page.context().newCDPSession(page)
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure()?.errorText))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  await page.addInitScript(() => {
    performance.setResourceTimingBufferSize(4000)
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    // Start on a frame boundary, before the click. Include the transition
    // through the second rendered frame, but exclude forced GC and test setup.
    let entry = [], capture = 0
    window.begin = async () => {
      let previous = await frame()
      entry = []
      function record(now) {
        entry.push(now - previous)
        previous = now
        capture = requestAnimationFrame(record)
      }
      capture = requestAnimationFrame(record)
      return performance.now()
    }
    window.ready = async (selector, start) => {
      while (!document.querySelector(selector)) {
        if (performance.now() - start > 12000) throw Error('Timed out waiting for ' + selector)
        await frame()
      }
      await frame()
      await frame()
      cancelAnimationFrame(capture)
      return Math.round(performance.now() - start)
    }
    window.startup = window.ready('#vanilla', 0)
    // Observe the actual destination in the render loop. Include the next
    // two intervals so work in the first draw is visible in the timings.
    window.transition = async ({ line, destination, start }) => {
      for (;;) {
        await frame()
        const score = document.getElementById('score').textContent
        if (score.includes(destination) &&
            (!line || document.getElementById('rail-hud').dataset.line === line)) break
        if (performance.now() - start > 20000)
          throw Error('Waiting for ' + destination + ', saw ' + score)
      }
      await frame()
      await frame()
      cancelAnimationFrame(capture)
      return entry
    }
    const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]
    window.cadence = async () => {
      const gaps = []
      let previous = await frame()
      for (let i = 0; i < 21; i++) {
        const now = await frame()
        gaps.push(now - previous)
        previous = now
      }
      return median(gaps)
    }
    window.sampleGame = async () => {
      const { renderer, band } = window.__performanceProbe
      const draws = [],
        triangles = [],
        times = []
      let previous = await frame()
      for (let i = 0; i < 30; i++) {
        const now = await frame()
        times.push(now - previous)
        previous = now
        draws.push(renderer.info.render.calls)
        triangles.push(renderer.info.render.triangles)
      }
      const audio = new Set()
      for (const track of await Promise.all(band.tracks.values())) audio.add(track.audio)
      for (const voice of band.voices.values()) if (voice.track) audio.add(voice.track.audio)
      const pcm = [...audio].reduce((n, b) => n + b.length * b.numberOfChannels * 4, 0)
      const resources = [
        ...performance.getEntriesByType('navigation'),
        ...performance.getEntriesByType('resource'),
      ]
      return {
        ...renderer.info.memory,
        pcm,
        tracks: audio.size,
        voices: band.voices.size,
        draws: median(draws),
        triangles: median(triangles),
        frame: +median(times).toFixed(1),
        entry,
        times,
        bytes: resources.reduce((n, r) => n + (r.transferSize ? r.encodedBodySize : 0), 0),
        requests: resources.length,
      }
    }
  })
  let interval
  const samples = []
  let bytes = 0,
    requests = 0,
    cycle = 0
  async function sample(id, ms) {
    if (id === 'launcher') await cdp.send('HeapProfiler.collectGarbage')
    const { entry, times, ...values } = await page.evaluate(() => window.sampleGame())
    const stats = frameStats(times, interval)
    const opening = frameStats(entry, interval)
    let memory
    if (id === 'launcher') {
      const { usedSize, backingStorageSize } = await cdp.send('Runtime.getHeapUsage')
      const { jsEventListeners } = await cdp.send('Memory.getDOMCounters')
      memory = { heap: usedSize, backing: backingStorageSize, listeners: jsEventListeners }
    }
    if (errors.length) throw Error(errors.join('\n'))
    const row = {
      id,
      cycle,
      ms,
      ...values,
      ...memory,
      worst: stats.worst,
      missed: stats.missed,
      entryWorst: opening.worst,
      entryMissed: opening.missed,
      bytes: values.bytes - bytes,
      requests: values.requests - requests,
    }
    bytes = values.bytes
    requests = values.requests
    samples.push(row)
    emit({
      cycle,
      step: id,
      progress: cycle ? 'Round ' + cycle + ' of ' + cycles + ' · ' + id : 'Picker ready',
      row,
    })
  }
  const click = (...ids) =>
    page.evaluate((ids) => {
      for (const id of ids) document.getElementById(id).click()
    }, ids)
  const open = (id, hero) =>
    page.evaluate(
      async ([id, hero]) => {
        const start = await window.begin()
        document.getElementById(id).click()
        if (hero) document.getElementById('hero-' + hero).click()
        return window.ready('body[data-game="' + id + '"]:not(.picking)', start)
      },
      [id, hero],
    )
  const home = () =>
    page.evaluate(async () => {
      const start = await window.begin()
      document.getElementById('games').click()
      return window.ready('body.picking', start)
    })
  await page.goto(server.resolvedUrls.local[0])
  const startup = await page.evaluate(() => window.startup)
  interval = await page.evaluate(() => window.cadence())
  await sample('launcher', startup)
  // Use the normal controls in an isolated browser profile.
  await page.click('#phase')
  const [a, b] = (await page.innerText('#prompt')).match(/\d+/g).map(Number)
  await click(...[...String(a + b)].map((d) => 'key-' + d), 'allow-phase2', 'parent-done')
  for (cycle = 1; cycle <= cycles; cycle++) {
    await click('other')
    const simon = await open('simon', 'oren')
    await page.fill('#says-input', 'dance')
    await page.press('#says-input', 'Enter')
    await sample('simon', simon)
    await home()
    await sample('city', await open('city'))
    // Use the one-click entry tool so the deliberate hold time does
    // not count towards the bakery's loading time.
    await page.dblclick('#tool-auto')
    await page.click('#tool-use')
    const start = await page.evaluate(() => window.begin())
    await page.mouse.click(590, 306)
    await page.locator('#tool-roomTurn').waitFor()
    await page.mouse.click(640, 198)
    await page.waitForFunction(() => document.querySelector('#score').textContent === 'Hello!')
    await sample('bakery', await page.evaluate((t) => window.ready('#game-bar[hidden]', t), start))
    await page.mouse.click(204, 600)
    await page.locator('#tool-roomTurn').waitFor()
    await click('tool-exit')
    await home()
    const blaster = await open('blaster', 'E')
    if (await page.locator('#tools[data-kit]').count()) await click('tool-start')
    await sample('blaster', blaster)
    await home()
    await sample('hop', await open('hop', 'J'))
    await home()
    await sample('rail', await open('rail', 'J'))
    await home()
    await sample('chess', await open('chess', 'E'))
    await home()
    await click('regular')
    for (const id of ['vanilla', 'dino']) {
      const ms = await open(id)
      await click('clear')
      await page.locator('.name').first().click()
      await page.waitForFunction(() => window.__performanceProbe.band.running)
      await sample(id, ms)
      const back = await home()
      if (id === 'dino') await sample('launcher', back)
    }
  }
  // Keep transition requests, checkpoint writes and extra visits out of
  // the ten-round resource and entry samples above.
  const transitions = []
  async function measure(pass, id, destination, line, button) {
    emit({ progress: 'Transition ' + pass + ' of 2 · ' + id })
    const start = await page.evaluate(async button => {
      const start = await window.begin()
      if (button) document.getElementById(button).click()
      return start
    }, button)
    if (!button) await page.keyboard.down('ArrowRight')
    const times = await page.evaluate(options => window.transition(options), { line, destination, start })
    if (!button) await page.keyboard.up('ArrowRight')
    const row = {
      id, pass, frames: times.length, ...frameStats(times, interval),
      handoff: frameStats(times.slice(-4), interval).worst,
    }
    transitions.push(row)
    emit({ transition: row })
  }
  await click('other')
  await open('rail', 'J')
  for (const pass of [1, 2]) {
    for (const [id, line, stop, destination] of [
      ['underground', 'Underground · Cavern Line', 1, 'Museum'],
      ['metro', 'City Metro', 2, 'Rainbow Towers'],
      ['skyrail', 'Skyrail', 4, 'Cloud Tower'],
      ['valley', 'Valley Line', 0, 'Sprunki Central'],
    ]) {
      const type = id === 'valley' ? 'trains' : id
      for (const key of ['line', 'stations', 'type-' + type, 'tab-' + id])
        await page.click('#tool-' + key)
      await page.waitForSelector('#tool-' + id + stop)
      await measure(pass, id, destination, line, 'tool-' + id + stop)
    }
  }
  await home()
  // Last Act 2 with another world to visit. Restore an open portal at
  // flag three, then let the real parade, idle work and saves run normally.
  const level = 12
  const history = Array.from({ length: levelCount - 1 }, (_, i) =>
    i >= level - 1 ? 0 : i % 2 ? 63 : 127)
  const run = [2, 27, level, 3, 10, 0, rescueLimit(level - 1), 0, 127, 0, ...history, 0]
  for (const pass of [1, 2]) {
    if (!await page.evaluate(run => window.__performanceProbe.book.saveHop(run), run))
      throw Error('Invalid Hop checkpoint')
    await open('hop', 'J')
    await page.click('#tool-continue')
    await measure(pass, 'reunion', rescueLimit(level) + ' rescued')
    await measure(pass, 'next-act', 'Robot Works · Act 1')
    await home()
  }
  if (errors.length) throw Error(errors.join('\n'))
  const after = await revision()
  if (source.commit !== after.commit || source.branch !== after.branch)
    throw Error('Branch changed during run')
  source.dirty ||= after.dirty
  emit({
    result: {
      source,
      started,
      elapsed: Date.now() - started,
      cycles,
      interval,
      chrome: browser.version(),
      samples,
      transitions,
    },
  })
} finally {
  await browser?.close()
  await server?.close()
  await rm(root, { recursive: true, force: true })
}
