import catalog from '../src/characters/actions/catalog.json' with { type: 'json' }
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'

const server = await preview({ preview: { host: '127.0.0.1', port: 4288 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const samples = []
  for (let i = 0; i < 5; i++) {
    const page = await browser.newPage()
    const session = await page.context().newCDPSession(page)
    await session.send('Network.enable')
    await session.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 50,
      downloadThroughput: 1_250_000,
      uploadThroughput: 500_000,
    })
    const paths = []
    page.on('request', (req) => paths.push(new URL(req.url()).pathname))
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        if (!document.querySelector('#vanilla')?.offsetWidth) return
        observer.disconnect()
        requestAnimationFrame(() =>
          requestAnimationFrame(() => (window.readyAt = performance.now())),
        )
      })
      observer.observe(document, { subtree: true, childList: true, attributes: true })
    })
    await page.goto(server.resolvedUrls.local[0])
    await page.waitForFunction(() => window.readyAt)
    samples.push(Math.round(await page.evaluate(() => window.readyAt)))
    await page.waitForLoadState('networkidle')
    assert.ok(!paths.some(p => p.endsWith('.wasm') || p.includes('/session-')), 'Defer multiplayer')
    const js = paths.filter((p) => p.endsWith('.js')).map((p) => readFileSync('dist' + p))
    const bytes = js.reduce((n, b) => n + b.length, 0)
    const gzip = js.reduce((n, b) => n + gzipSync(b).length, 0)
    const sprites = paths.filter((p) => p.endsWith('.svg')).length
    if (!i) console.log({ bytes, gzip, sprites, requests: paths.length })
    if (!process.env.BASELINE) {
      assert.equal(sprites, 0)
      assert.ok(!js.some((b) => b.includes(catalog[0].action)), 'Defer Simon Says catalogue')
      const packModels = () =>
        paths.flatMap((p) => p.match(/\/(deluxe-rig|dinosaur)-.*\.js$/)?.[1] ?? []).sort()
      assert.deepEqual(packModels(), [])
      // Review the measured startup cost before proposing new limits. See docs/releases.md.
      assert.ok(bytes < 950000)
      assert.ok(gzip < 315000)
      assert.ok(!paths.some((p) => /\.(wav|mp3)$/.test(p)))
      await page.click('#other')
      await page.click('#city')
      await page.waitForSelector('#city-ledger')
      // A fresh profile uses all three packs in City.
      assert.deepEqual(packModels(), ['deluxe-rig', 'dinosaur'])
      assert.ok(paths.some((p) => p.includes('/city-') && p.endsWith('.js')))
      // City shops and Rail share counter art and eating animations. Only
      // the actual activities must stay unloaded until the player starts one.
      const shared = /\/bakery-(board|eating)-.*\.js$/
      const deferred = /\/(simon|blaster|chess|hop|duo|rail|bakery|pizza|nightscape|moonlight)-.*\.js$/
      assert.deepEqual(paths.filter(p => deferred.test(p) && !shared.test(p)), [])
    }
    await page.close()
  }
  console.log(
    'Picker in ms (cold, 10 Mbps, 50 ms)',
    samples,
    'median',
    [...samples].sort((a, b) => a - b)[2],
  )
} finally {
  await browser.close()
  await server.close()
}
