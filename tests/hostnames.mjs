import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { questControls, questRuntime } from './quest-controls.mjs'
import vercel from '../vercel.json' with { type: 'json' }

// Exercise the built game under the real hostnames without contacting public DNS.
const dev = 'staging.sprunkivr.org'
const publicSites = ['sprunkivr.org', 'dev.sprunkivr.org.example']
const server = await preview({
  preview: {
    host: '127.0.0.1',
    port: 4193,
    allowedHosts: [dev, ...publicSites, 'local.sprunkivr.org.example'],
  },
})
const port = new URL(server.resolvedUrls.local[0]).port
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--enable-unsafe-swiftshader',
    '--no-proxy-server',
    '--host-resolver-rules=MAP * 127.0.0.1',
    '--unsafely-treat-insecure-origin-as-secure=http://' + dev + ':' + port,
  ],
})
try {
  const robots = vercel.headers.filter((rule) =>
    rule.headers.some((h) => h.key === 'X-Robots-Tag' && h.value.includes('noindex')),
  )
  assert.equal(robots.length, 2)
  assert.equal(robots[1].has[0].value, 'dev.sprunkivr.org')
  assert.deepEqual(robots[0].has, [{ type: 'host', value: dev }])
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(10000)
  await page.addInitScript({ content: questRuntime })
  const visit = async (host, path = '/') => {
    const response = await page.goto('http://' + host + ':' + port + path)
    assert.equal(response.status(), 200)
  }
  for (const host of [...publicSites, 'local.sprunkivr.org.example']) {
    await visit(host, '/?dev=1&host=' + dev)
    await page.waitForSelector('#vanilla')
    assert.equal(await page.isVisible('#says aside'), false)
    await page.tap('#settings')
    await page.waitForSelector('#settings-dev')
    assert.equal(await page.locator('#dashboard').count(), 0)
    await page.tap('#settings-back')
    assert.equal(await page.isVisible('.studio-link'), false)
  }
  assert.deepEqual(vercel.redirects, [
    {
      source: '/:path*',
      has: [{ type: 'host', value: 'local.sprunkivr.org' }],
      destination: 'https://192.168.0.250:4443/:path*',
      permanent: false,
    },
  ])
  for (const host of ['local.sprunkivr.org', dev]) {
    await visit(host)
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
    'Staging hostname, code-free phone and Quest re-entry, recording defaults and regular hosts passed',
  )
} finally {
  await browser.close()
  await server.close()
}
