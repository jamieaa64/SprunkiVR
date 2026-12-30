// Chrome sees two HTTPS origins, with every request handled by the local adapter.
import { chromium } from 'playwright'
import { randomBytes, randomInt } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createServer } from 'node:https'
import { siteAccess } from '../server/site-access.mjs'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { hosted } from '../server/hosted.mjs'

const pin = String(randomInt(10000, 100000))
const env = {
  SPRUNKI_PUBLIC_HOSTS: 'games.test',
  SPRUNKI_FIRST_SPIKE_HOST: 'railway.games.test',
  SPRUNKI_PARTY_HOST: 'party.games.test',
  SPRUNKI_PICKER_HOST: 'dev.games.test',
  SPRUNKI_PREVIEW_REPO: 'demo/repo',
  SPRUNKI_PREVIEW_TEMPLATE: '{branch}.preview.test',
  SPRUNKI_BRANCH: 'codex/city-rail',
  SPRUNKI_REVISION: 'a'.repeat(40),
  SPRUNKI_PREVIEW_SIGNING_KEY: randomBytes(32).toString('hex'),
  SPRUNKI_PREVIEW_PASSWORD: pin,
}
const hub = 'https://dev.games.test'
const game = 'https://codex-city-rail.preview.test'
const realFetch = globalThis.fetch
const cache = new Map()
const db = {
  set: (k, v) => cache.set(k, v),
  get: (k) => cache.get(k),
  getDel(k) {
    const v = cache.get(k)
    cache.delete(k)
    return v
  },
  multi() {
    return this
  },
  incr() {
    return this
  },
  expire() {
    return this
  },
  exec: async () => [1],
}
const tmp = mkdtempSync(tmpdir() + '/sprunki-test-')
const server = (() => {
  try {
    execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-days',
        '1',
        '-subj',
        '/CN=localhost',
        '-keyout',
        'key',
        '-out',
        'cert',
      ],
      { cwd: tmp, stdio: 'ignore' },
    )
    return createServer(
      { key: readFileSync(tmp + '/key'), cert: readFileSync(tmp + '/cert') },
      hosted(env, async () => db).listeners('request')[0],
    )
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})()
server.listen(0, '127.0.0.1')
await once(server, 'listening')
let browser
try {
  browser = await chromium.launch({
    channel: 'chrome',
    args: [
      '--enable-unsafe-swiftshader',
      '--no-proxy-server',
      '--host-resolver-rules=MAP *.test 127.0.0.1:' + server.address().port,
    ],
  })
  globalThis.fetch = async (url, opts) => {
    if (url.startsWith('https://api.github.com/'))
      return Response.json([{ name: env.SPRUNKI_BRANCH, commit: { sha: env.SPRUNKI_REVISION } }])
    assert.equal(url, game + '/preview-unlock')
    return siteAccess(new Request(url, opts), env, '192.0.2.1', async () => db)
  }
  const page = await browser.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 375, height: 740 },
    hasTouch: true,
  })
  page.setDefaultTimeout(10000)
  for (const host of [game, hub]) {
    await page.goto(host)
    await page.getByLabel('Enter the 5-digit PIN').waitFor()
    assert.equal(await page.locator('button[name=branch], nav a').count(), 0)
  }
  await page.locator('input').fill(pin)
  const play = page.getByRole('button', { name: /City Rail/ })
  await play.waitFor()
  assert.ok(await play.isEnabled())
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (process.env.ARCADE_PREVIEW)
    await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/preview-picker.png' })
  const games = page.getByRole('navigation', { name: 'Other games' })
  assert.deepEqual(await games.getByRole('link').evaluateAll(links => links.map(a => a.href)), [
    'https://railway.games.test/', 'https://party.games.test/', 'https://party.games.test/play',
  ])
  await page.context().route(/^https:\/\/(railway|party)\.games\.test\//, route =>
    route.fulfill({ contentType: 'text/html', body: '<title>Game</title>' }))
  for (const link of await games.getByRole('link').all()) {
    const opened = page.waitForEvent('popup')
    await link.tap()
    const tab = await opened
    await tab.waitForLoadState()
    assert.equal(await tab.evaluate(() => window.opener === null && !document.referrer), true)
    assert.equal(tab.url(), await link.getAttribute('href'))
    await tab.close()
  }
  await play.tap()
  await page.locator('#vanilla').waitFor()
  assert.equal(page.url(), game + '/')
  await page.reload()
  await page.locator('#vanilla').waitFor()
  await page.goto(hub)
  await page.getByText('Sign out').tap()
  await page.locator('input[type=password]').waitFor()
  console.log('Two-host PIN, mobile picker, ticket handoff, reload and sign out passed')
} finally {
  globalThis.fetch = realFetch
  await browser?.close()
  server.close()
}
