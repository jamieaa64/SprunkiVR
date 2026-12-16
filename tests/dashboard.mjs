import { mkdtempSync, rmSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { createServer, preview } from 'vite'
import { chromium } from 'playwright'
import { commands } from '../src/characters/actions/clips.mjs'

const folder = mkdtempSync(join(tmpdir(), 'sprunki-dashboard-test-'))
process.env.SPRUNKI_RELEASE_DIR = folder
const dev = await createServer({ server: { host: '127.0.0.1', port: 5292 } })
await dev.listen()
const built = await preview({ preview: { host: '127.0.0.1', port: 4292 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const url = dev.resolvedUrls.local[0]
  const release = built.resolvedUrls.local[0]
  for (const path of [
    '__dev/',
    '__dev/state',
    '__dev/performance',
    'dev/performance.js',
    'dev/dashboard.html',
    'dev/preview.js',
  ])
    assert.equal((await fetch(release + path)).status, 404)
  for (const file of readdirSync('dist/assets').filter((f) => f.endsWith('.js'))) {
    assert.doesNotMatch(
      readFileSync('dist/assets/' + file, 'utf8'),
      /__dev\/|installRuntime|XRDevice|__performanceProbe/,
    )
  }
  for (const headers of [{}, { origin: 'https://example.com', 'x-sprunki': 'dashboard' }])
    assert.equal((await fetch(url + '__dev/build', { method: 'POST', headers })).status, 403)
  assert.equal(
    (
      await fetch(url + '__dev/build?target=invalid&version=1', {
        method: 'POST',
        headers: { origin: new URL(url).origin, 'x-sprunki': 'dashboard' },
      })
    ).status,
    400,
  )
  assert.equal((await fetch(url + '__dev/doc?file=package.json')).status, 404)
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(12000)
  await page.goto(url)
  await page.waitForSelector('#dashboard')
  assert.match(await page.innerText('#version'), /Cheat tools/)
  const opened = page.waitForEvent('popup')
  await page.click('#dashboard')
  const tools = await opened
  tools.on('pageerror', (error) => errors.push(error.message))
  await tools.waitForSelector('#source:not(:empty)')
  assert.equal(await tools.locator('#targets input').count(), 8)
  assert.equal(await tools.isEnabled('#build'), true)
  await tools.check('input[value="bakery"]')
  await tools.fill('#version', '1.0-test')
  await tools.click('#build')
  await tools.waitForSelector('#history a', { timeout: 30000 })
  const download = tools.waitForEvent('download')
  await tools.click('#history a')
  const path = await (await download).path()
  assert.doesNotMatch(
    execFileSync('unzip', ['-Z1', path], { encoding: 'utf8' }),
    /emulator|dashboard/,
  )
  assert.match(await tools.innerText('#history'), /Bakery · 1.0-test/)
  tools.once('dialog', (dialog) => dialog.accept())
  await tools.click('#history button')
  await tools.waitForSelector('.uploaded')
  await tools.reload()
  await tools.waitForSelector('.uploaded')
  await tools.click('a[href="#animations"]')
  await tools.waitForSelector('#stage canvas')
  assert.equal(await tools.locator('#clips button').count(), commands.length)
  await tools.fill('#search', 'sprint')
  await tools.click('#clips button[value="run"]')
  await tools.selectOption('#actor', 'pinki')
  await tools.click('#pause')
  assert.equal(await tools.innerText('#pause'), 'Play')
  await tools.click('a[href="#packages"]')
  assert.equal(await tools.locator('#packs article').count(), 2)
  await tools.click('a[href="#docs"]')
  await tools.waitForSelector('#contents:not(:empty)')
  assert.match(await tools.innerText('#contents'), /SprunkiVR/)
  await tools.close()
  await page.click('#vr')
  await page.getByText('Use controllers').click()
  await page.waitForSelector('#simulation')
  await page.getByRole('button', { name: 'Use hands' }).click()
  await page.getByText('Exit VR').click()
  await page.waitForSelector('#dashboard')
  await page.goto(release + '?quest=hands')
  await page.waitForSelector('#vanilla')
  assert.equal(await page.locator('#dashboard, #simulation').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Dashboard, animations, documentation, emulator, origin and production isolation passed',
  )
} finally {
  await browser.close()
  await dev.close()
  await built.close()
  rmSync(folder, { recursive: true, force: true })
}
