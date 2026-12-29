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
  assert.equal((await fetch(url + 'performance', { method: 'POST', headers })).status, 409)
  await page.reload()
  await page.waitForSelector('#test-status.running')
  await page.waitForSelector('#test-status.running', { state: 'detached', timeout: 250000 })
  const { reports, error } = await (await fetch(url + 'performance')).json()
  assert.equal(error, '')
  assert.equal(reports.length, 1)
  const { samples, cycles, interval, transitions } = reports[0]
  assert.ok(interval > 0)
  assert.equal(cycles, 10)
  const returns = samples.filter((s) => s.id === 'launcher')
  assert.equal(returns.length, 11)
  assert.ok(returns[0].bytes > 0)
  assert.ok(returns[1].geometries < samples.find((row) => row.id === 'bakery').geometries)
  for (const row of returns) {
    assert.ok(row.heap > 0 && row.backing > 0 && row.listeners > 0)
    assert.ok(row.listeners <= returns[1].listeners + 5, 'Detached controls retained')
    assert.equal(row.pcm + row.tracks + row.voices, 0)
    // Allow a few late-loading textures, but catch growth on every visit.
    assert.ok(row.geometries <= returns[1].geometries + 5)
    assert.ok(row.textures <= returns[1].textures + 5)
  }
  for (let n = 1; n <= cycles; n++) {
    const games = samples.filter((row) => row.cycle === n)
    assert.deepEqual(
      games.map((row) => row.id),
      ['simon', 'city', 'bakery', 'blaster', 'hop', 'rail', 'chess', 'vanilla', 'dino', 'launcher'],
    )
    for (const row of games) {
      assert.ok(row.worst >= row.frame && row.entryWorst > 0)
      assert.ok([row.missed, row.entryMissed].every(n => Number.isInteger(n) && n >= 0))
    }
    assert.ok(games.every((row) => row.draws > 0 && row.triangles > 0 && row.ms > 0))
    assert.ok(games.find((row) => row.id === 'dino').pcm > 0)
  }
  assert.equal(transitions.length, 12)
  for (const pass of [1, 2]) {
    const rows = transitions.filter(row => row.pass === pass)
    assert.deepEqual(rows.map(row => row.id),
      ['underground', 'metro', 'skyrail', 'valley', 'reunion', 'next-act'])
    for (const row of rows) {
      assert.ok(row.frames >= 3 && row.worst >= row.handoff && row.handoff > 0)
      assert.ok(Number.isInteger(row.missed) && row.missed >= 0)
    }
  }
  await page.reload()
  await page.waitForSelector('#results')
  await page.waitForSelector('#transitions')
  assert.equal(await page.locator('#transition-gaps tr').count(), 7)
  for (const [index, first] of transitions.filter(row => row.pass === 1).entries()) {
    const repeat = transitions.find(row => row.id === first.id && row.pass === 2)
    const cells = page.locator('#transition-gaps tr').nth(index + 1)
    assert.deepEqual(await cells.locator('td').allTextContents(), [
      first.worst + ' ms', first.handoff + ' ms', repeat.worst + ' ms', repeat.handoff + ' ms',
      String(first.missed + repeat.missed),
    ])
  }
  console.table(transitions)
  assert.equal(await page.locator('#breakdown tr').count(), 10)
  assert.equal(await page.locator('#frame-gaps tr').count(), 10)
  assert.ok(!(await page.innerText('#frame-gaps')).includes('—'))
  assert.match(await page.innerText('#frame-note'), /Estimated missed refreshes/)
  assert.equal(await page.locator('#heap-chart div').count(), 11)
  await page.setViewportSize({ width: 375, height: 800 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  // Earlier reports have medians but no peak intervals or buffer data.
  const legacy = structuredClone(reports[0])
  delete legacy.interval
  delete legacy.transitions
  for (const row of legacy.samples) {
    for (const key of ['worst', 'missed', 'entryWorst', 'entryMissed', 'backing', 'listeners'])
      delete row[key]
  }
  await page.route(url + 'performance', route =>
    route.fulfill({ json: { progress: '', error: '', reports: [legacy] } }),
  )
  await page.reload()
  await page.waitForSelector('#frame-gaps td')
  assert.ok(await page.isHidden('#transitions'))
  assert.match(await page.innerText('#frame-gaps'), /—/)
  assert.match(await page.innerText('#frame-note'), /earlier report/)
  assert.doesNotMatch(await page.innerText('#results'), /undefined|NaN/)
  assert.deepEqual(errors, [])
  console.log(
    'Ten rounds, resource budgets, exclusive test access and saved performance history passed',
  )
} finally {
  await browser.close()
  await server.close()
  await rm(folder, { recursive: true, force: true })
}
