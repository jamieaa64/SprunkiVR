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
      window.__performanceProbe = { renderer, band }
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
    window.ready = async (selector, start) => {
      while (!document.querySelector(selector)) {
        if (performance.now() - start > 12000) throw Error('Timed out waiting for ' + selector)
        await frame()
      }
      await frame()
      await frame()
      return Math.round(performance.now() - start)
    }
    window.startup = window.ready('#vanilla', 0)
    window.sampleGame = async () => {
      const { renderer, band } = window.__performanceProbe
      const draws = [],
        triangles = [],
        times = []
      let previous = await frame()
      for (let i = 0; i < 7; i++) {
        const now = await frame()
        times.push(now - previous)
        previous = now
        draws.push(renderer.info.render.calls)
        triangles.push(renderer.info.render.triangles)
      }
      const median = (list) => Math.round(list.sort((a, b) => a - b)[3])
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
        frame: median(times),
        bytes: resources.reduce((n, r) => n + (r.transferSize ? r.encodedBodySize : 0), 0),
        requests: resources.length,
      }
    }
  })
  const samples = []
  let bytes = 0,
    requests = 0,
    cycle = 0
  async function sample(id, ms) {
    if (id === 'launcher') await cdp.send('HeapProfiler.collectGarbage')
    const values = await page.evaluate(() => window.sampleGame())
    const heap = id === 'launcher' ? (await cdp.send('Runtime.getHeapUsage')).usedSize : undefined
    if (errors.length) throw Error(errors.join('\n'))
    const row = {
      id,
      cycle,
      ms,
      ...values,
      heap,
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
      ([id, hero]) => {
        const start = performance.now()
        document.getElementById(id).click()
        if (hero) document.getElementById('hero-' + hero).click()
        return window.ready('body[data-game="' + id + '"]:not(.picking)', start)
      },
      [id, hero],
    )
  const home = () =>
    page.evaluate(() => {
      const start = performance.now()
      document.getElementById('games').click()
      return window.ready('body.picking', start)
    })
  await page.goto(server.resolvedUrls.local[0])
  await sample('launcher', await page.evaluate(() => window.startup))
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
    const start = await page.evaluate(() => performance.now())
    await page.mouse.click(590, 306)
    await page.waitForSelector('#tool-roomTurn')
    await page.mouse.click(640, 198)
    await page.waitForFunction(() => document.querySelector('#score').textContent === 'Hello!')
    await sample('bakery', await page.evaluate((t) => window.ready('#game-bar[hidden]', t), start))
    await page.mouse.click(204, 600)
    await page.waitForSelector('#tool-roomTurn')
    await click('tool-exit')
    await home()
    const blaster = await open('blaster', 'E')
    if (await page.locator('#tools[data-kit]').count()) await click('tool-start')
    await sample('blaster', blaster)
    await home()
    await sample('hop', await open('hop', 'J'))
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
      chrome: browser.version(),
      samples,
    },
  })
} finally {
  await browser?.close()
  await server?.close()
  await rm(root, { recursive: true, force: true })
}
