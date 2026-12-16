import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const folder = await mkdtemp(join(tmpdir(), 'sprunkivr-performance-test-'))
process.env.SPRUNKI_RELEASE_DIR = folder
const server = await createServer({ server: { host: '127.0.0.1', port: 5294 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const url = server.resolvedUrls.local[0] + '__dev/'
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(url + '#performance')
  await page.click('#run-tests')
  await page.waitForSelector('#test-status.running')
  const headers = { origin: new URL(url).origin, 'x-sprunki': 'dashboard' }
  for (const path of ['performance', 'build?target=all&version=1'])
    assert.equal((await fetch(url + path, { method: 'POST', headers })).status, 409)
  await page.reload()
  await page.waitForSelector('#test-status.running')
  await page.waitForSelector('#test-status.running', { state: 'detached', timeout: 250000 })
  const { reports, error } = await (await fetch(url + 'performance')).json()
  assert.equal(error, '')
  assert.equal(reports.length, 1)
  const { samples, cycles } = reports[0]
  assert.equal(cycles, 10)
  const returns = samples.filter((s) => s.id === 'launcher')
  assert.equal(returns.length, 11)
  assert.ok(returns[0].bytes > 0)
  assert.ok(returns[1].geometries < samples.find((row) => row.id === 'bakery').geometries)
  for (const row of returns) {
    assert.ok(row.heap > 0)
    assert.equal(row.pcm + row.tracks + row.voices, 0)
    // Allow a few late-loading textures, but catch growth on every visit.
    assert.ok(row.geometries <= returns[1].geometries + 5)
    assert.ok(row.textures <= returns[1].textures + 5)
  }
  for (let n = 1; n <= cycles; n++) {
    const games = samples.filter((row) => row.cycle === n)
    assert.deepEqual(
      games.map((row) => row.id),
      ['simon', 'city', 'bakery', 'blaster', 'hop', 'vanilla', 'dino', 'launcher'],
    )
    assert.ok(games.every((row) => row.draws > 0 && row.triangles > 0 && row.ms > 0))
    assert.ok(games.find((row) => row.id === 'dino').pcm > 0)
  }
  await page.reload()
  await page.waitForSelector('#results')
  assert.equal(await page.locator('#breakdown tr').count(), 8)
  assert.equal(await page.locator('#heap-chart div').count(), 11)
  await page.setViewportSize({ width: 375, height: 800 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
  console.log(
    'Ten rounds, resource budgets, exclusive build access and saved performance history passed',
  )
} finally {
  await browser.close()
  await server.close()
  await rm(folder, { recursive: true, force: true })
}
