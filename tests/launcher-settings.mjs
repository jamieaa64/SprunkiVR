import { randomInt } from 'node:crypto'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { town } from '../src/arcade/town.mjs'
import { packTown } from '../src/social/saves.mjs'

const pin = String(randomInt(10000, 100000))
process.env.SPRUNKI_PREVIEW_PASSWORD = pin
const server = await preview({ preview: { host: '127.0.0.1', port: 5285 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  page.setDefaultTimeout(9000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error))
  const tap = (id) => page.tap('#' + id)
  const photo = async (name) => {
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/launcher-' + name + '.png' })
  }
  const solve = async () => {
    const [a, b] = (await page.textContent('#prompt')).match(/\d+/g).map(Number)
    for (const digit of String(a + b)) await tap('key-' + digit)
  }
  const pressed = (id) => page.getAttribute('#' + id, 'aria-pressed')
  // An existing web player with a pre-split save should upgrade on first visit.
  const city = packTown({ ...town().save(), land: 8, money: 321 })
  await page.context().addCookies([
    {
      url: server.resolvedUrls.local[0],
      name: 'sprunkivr_p1',
      value: encodeURIComponent(JSON.stringify({ name: 'B', hop: 89, gold: 12, city })),
    },
  ])
  await page.goto(server.resolvedUrls.local[0])
  await tap('other')
  assert.equal(await page.locator('.phase-locked').count(), 2)
  await photo('games')
  await tap('hop')
  assert.match(await page.textContent('#explain'), /gore.*grown-up/)
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [1180, 780],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(250)
    await photo('math-' + width)
    const [warning, sum, last] = await page
      .locator('#explain,#prompt,#key-Clear')
      .evaluateAll((nodes) => nodes.map((e) => e.getBoundingClientRect().toJSON()))
    assert.ok(warning.top >= 0 && warning.bottom <= sum.top && last.bottom <= height)
  }
  await solve()
  await photo('required')
  assert.match(await page.textContent('#allow-phase2.required-setting small'), /Required/)
  const permissions = async () => {
    const cookies = await page.context().cookies()
    const controls = cookies.find((cookie) => cookie.name === 'sprunkivr_controls')
    return JSON.parse(decodeURIComponent(controls.value))
  }
  assert.equal(await page.textContent('#parent-done'), 'Close')
  await tap('allow-phase2')
  assert.deepEqual(await permissions(), { allPhase: true, multiplayer: false })
  await tap('allow-phase2')
  assert.deepEqual(await permissions(), { allPhase: false, multiplayer: false })
  await tap('allow-phase2')
  await tap('parent-done')
  await page.waitForSelector('#hero-J')
  await tap('players')
  await tap('profile-1')
  const progress = async (name) => {
    const cookie = (await page.context().cookies()).find((entry) => entry.name === name)
    return JSON.parse(decodeURIComponent(cookie.value))
  }
  assert.equal((await progress('sprunkivr_p1_hop')).hop, 89)
  assert.equal((await progress('sprunkivr_p1_blaster')).gold, 12)
  assert.equal((await progress('sprunkivr_p1')).hop, undefined)
  assert.equal((await progress('sprunkivr_p1_city')).city, 'local')
  await tap('settings')
  await tap('settings-multi')
  await solve()
  assert.equal(await pressed('allow-phase2'), 'true')
  await tap('allow-multiplayer')
  assert.deepEqual(await permissions(), { allPhase: true, multiplayer: true })
  assert.equal(await page.textContent('#parent-done'), 'Close')
  // Leaving without pressing Close must keep both choices.
  await page.reload()
  await page.waitForSelector('#vanilla')
  assert.equal((await progress('sprunkivr_p1_hop')).hop, 89)
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage.getItem('sprunkivr.save.city.1'))),
    city,
  )
  await page.goto(server.resolvedUrls.local[0] + '?game=vanilla')
  await page.locator('.name:text-is("Mr Black")').click()
  await page.waitForFunction(() => document.body.dataset.phase === '2')
  assert.deepEqual(errors, [])
  await page.goto(server.resolvedUrls.local[0])
  await tap('other')
  assert.equal(await page.locator('.phase-locked').count(), 0)
  await tap('blaster')
  await page.waitForSelector('#hero-E')
  await tap('settings')
  for (const item of ['settings-multi', 'settings-phase']) assert.equal(await pressed(item), 'true')
  await page.setViewportSize({ width: 390, height: 844 })
  await photo('settings')
  await tap('settings-dev')
  await page.keyboard.type('00000')
  await page.waitForFunction(() =>
    document.querySelector('#explain').textContent.includes('Incorrect'),
  )
  for (const digit of pin) await tap('key-' + digit)
  assert.equal(await pressed('settings-dev'), 'true')
  await tap('settings-dev')
  assert.equal(await pressed('settings-dev'), 'false')
  await tap('settings-clear')
  await tap('settings-cancel')
  assert.equal(await pressed('settings-multi'), 'true')
  await page.evaluate(() => {
    localStorage.setItem('sprunkivr.itch.hop.sprunkivr_p1_hop', 'keep')
    localStorage.setItem('other', 'untouched')
    document.cookie = 'other=untouched; Path=/'
  })
  await tap('settings-clear')
  await Promise.all([page.waitForEvent('load'), tap('settings-confirm')])
  await tap('settings')
  for (const item of ['settings-multi', 'settings-phase', 'settings-dev'])
    assert.equal(await pressed(item), 'false')
  assert.deepEqual(
    await page.evaluate(() => [
      localStorage.getItem('sprunkivr.save.city.1'),
      localStorage.getItem('sprunkivr.itch.hop.sprunkivr_p1_hop'),
      document.cookie.includes('sprunkivr_p1'),
      localStorage.getItem('other'),
      document.cookie.includes('other=untouched'),
      document.cookie.includes('sprunkivr_controls='),
    ]),
    [null, 'keep', false, 'untouched', true, false],
  )
  assert.deepEqual(errors, [])
  console.log('Launcher locks, adult check, saved permissions, Dev code and scoped reset passed')
} finally {
  await browser.close()
  await server.close()
}
