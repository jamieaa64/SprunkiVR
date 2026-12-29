import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { questControls, questRuntime } from './quest-controls.mjs'
// Exercise a fork with unrelated public and preview names on loopback.
const dev = 'branch.preview.example'
const publicSites = ['games.example', 'branch.preview.example.attacker.test']
const outDir = await mkdtemp(join(tmpdir(), 'sprunki-hostnames-'))
const previewOptions = { host: '127.0.0.1', allowedHosts: [dev, ...publicSites] }
const server = await preview({ preview: { ...previewOptions, port: 4193 } })
const port = new URL(server.resolvedUrls.local[0]).port
await build({
  logLevel: 'error',
  build: { outDir, emptyOutDir: true },
  define: {
    'import.meta.env.SPRUNKI_FEATURE_PREVIEW': true,
    'import.meta.env.VITE_PURRNET_PROJECT': '""',
    'import.meta.env.VITE_PURRNET_RELAY_URL': '""',
  },
})
const feature = await preview({ build: { outDir }, preview: { ...previewOptions, port: 4194 } })
const featurePort = new URL(feature.resolvedUrls.local[0]).port
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--enable-unsafe-swiftshader',
    '--no-proxy-server',
    '--host-resolver-rules=MAP * 127.0.0.1',
    '--unsafely-treat-insecure-origin-as-secure=http://' + dev + ':' + featurePort,
  ],
})
try {
  // A fork can ship a keyless site. It must not try a development relay,
  // another installation's project or a direct peer connection.
  const solo = await browser.newPage()
  solo.setDefaultTimeout(10000)
  const connections = []
  solo.on('websocket', socket => connections.push(new URL(socket.url()).origin))
  solo.on('request', request => {
    const url = new URL(request.url())
    if (url.pathname.endsWith('.wasm') || url.hostname.endsWith('.purrservers.com')) connections.push(url.origin)
  })
  await solo.goto('http://games.example:' + featurePort + '/')
  await solo.click('#players')
  await solo.click('#player-controls')
  await solo.waitForSelector('#key-1')
  const [a, b] = (await solo.textContent('#prompt')).match(/\d+/g).map(Number)
  for (const digit of String(a + b)) await solo.click('#key-' + digit)
  await solo.click('#allow-multiplayer')
  await solo.click('#parent-done')
  await solo.waitForSelector('#room-hint')
  assert.match(await solo.textContent('#room-hint'), /needs a relay/)
  assert.equal(await solo.locator('#create, #join').count(), 0)
  assert.deepEqual(connections, [])
  await solo.click('#regular')
  await solo.click('#vanilla')
  await solo.waitForSelector('.name')
  await solo.close()
  console.log('Keyless hosted build explained missing relay and ran solo without a network session')
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(10000)
  await page.addInitScript({ content: questRuntime })
  const visit = async (host, path = '/', target = port) => {
    const response = await page.goto('http://' + host + ':' + target + path)
    assert.equal(response.status(), 200)
  }
  for (const host of [...publicSites, dev]) {
    await visit(host, '/?dev=1&host=' + dev)
    await page.waitForSelector('#vanilla')
    assert.equal(await page.isVisible('#says aside'), false)
    await page.tap('#settings')
    await page.waitForSelector('#settings-dev')
    assert.equal(await page.locator('#dashboard').count(), 0)
    await page.tap('#settings-back')
    assert.equal(await page.isVisible('.studio-link'), false)
  }
  for (const host of ['games.example', dev]) {
    await visit(host, '/', featurePort)
    await page.waitForSelector('#vanilla')
    assert.equal(await page.isVisible('#says aside'), false)
    await page.tap('#settings')
    await page.waitForSelector('#settings-dev')
    assert.equal(await page.locator('#dashboard').count(), 0)
    await page.tap('#settings-back')
    assert.equal(await page.getAttribute('.studio-link', 'aria-expanded'), 'false')
    assert.equal(await page.isVisible('#dev-gallery'), false)
    if (process.env.ARCADE_PREVIEW && host === dev)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/dev-front.png' })
    await page.tap('.studio-link')
    await page.waitForSelector('#dev-gallery')
    if (process.env.ARCADE_PREVIEW && host === dev)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/dev-drawer.png' })
    await page.keyboard.press('Escape')
    assert.equal(await page.isVisible('#dev-gallery'), false)
  }
  await page.tap('.studio-link')
  await page.tap('#dev-gallery')
  await page.waitForSelector('#says aside')
  assert.equal(await page.getAttribute('#says-record-misses', 'aria-pressed'), 'false')
  await page.tap('#says-session')
  assert.equal(await page.getAttribute('#says-record', 'aria-pressed'), 'false')
  await page.tap('#games')
  await page.waitForSelector('#simon')
  assert.equal(await page.getAttribute('.studio-link', 'aria-expanded'), 'false')
  await page.reload()
  await page.waitForSelector('#vanilla')
  assert.equal(await page.isVisible('#says aside'), false)
  await page.setViewportSize({ width: 1280, height: 760 })
  await page.click('#vr')
  await page.waitForFunction(() => window.session)
  const { menuTap } = questControls(page)
  await menuTap(1137, 65)
  assert.equal(await page.getAttribute('#settings-dev', 'aria-pressed'), 'true')
  await menuTap(600, 454)
  assert.match(await page.textContent('#explain'), /multiplayer/)
  await menuTap(204, 793)
  assert.equal(await page.getAttribute('#settings-multi', 'aria-pressed'), 'false')
  await menuTap(900, 65)
  await page.waitForFunction(() => document.body.classList.contains('picking'))
  await menuTap(897, 820)
  await page.waitForFunction(() => !document.body.classList.contains('picking'))
  assert.equal(await page.getAttribute('body', 'data-game'), 'studio')
  assert.deepEqual(errors, [])
  console.log(
    'Independent preview build, code-free phone and Quest re-entry, recording defaults and regular hosts passed',
  )
} finally {
  await browser.close()
  await server.close()
  await feature.close()
  await rm(outDir, { recursive: true, force: true })
}
