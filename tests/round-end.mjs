import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { questControls, questRuntime } from './quest-controls.mjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 4199, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript({ content: questRuntime })
  const tap = (id) => page.tap('#' + id)
  const shot = async (name) => {
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/round-' + name + '.png' })
  }
  const card = page.locator('#round-end')
  async function lost(summary) {
    await card.waitFor({ timeout: 50000 })
    assert.match(await card.getAttribute('aria-label'), summary)
    assert.equal(await page.isVisible('#move-stick'), false)
    assert.equal(await page.isVisible('#game-bar'), false)
    assert.equal(await page.locator('#tools button').count(), 0)
    await page.waitForTimeout(410)
  }
  await page.goto(server.resolvedUrls.local[0])
  await tap('phase')
  const [a, b] = (await page.textContent('#prompt')).match(/\d+/g).map(Number)
  for (const digit of String(a + b)) await tap('key-' + digit)
  await tap('allow-phase2')
  await tap('parent-done')
  await tap('other')
  await tap('blaster')
  await tap('hero-J')
  await tap('tool-start')
  await lost(/Game over! Wave 1 of 5.*0 tagged/)
  await shot('blaster')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#tool-start')
  assert.equal(await card.count(), 0)
  assert.match(await page.textContent('#city-ledger'), /♥ 3/)
  assert.equal(await page.textContent('#tool-start'), 'Start wave')
  console.log('Blaster loss and keyboard replay passed')

  await tap('games')
  await tap('hop')
  await tap('hero-E')
  // Wait until the lazy chunk has installed the new round before sending input.
  await page.waitForSelector('#tool-jump')
  await page.keyboard.down('ArrowRight')
  // Act 1 now starts with a solid crate. Jump early on each life to
  // land on the crate, then walk into the patrol instead of bouncing on it.
  for (let hearts = 10; hearts > 0; hearts--) {
    // The winged return also passes through 1 m, while input is suspended.
    if (hearts < 10) await page.waitForFunction(() =>
      document.querySelector('#score').textContent.includes(' 0 / 43 m'), undefined, { timeout: 5000 })
    await page.waitForFunction(
      (lives) => {
        const score = document.querySelector('#score').textContent
        return score.includes('♥ ' + lives + ' ') && score.includes(' 1 / 43 m')
      },
      hearts,
      { timeout: 5000 },
    )
    await page.keyboard.press('Space', { delay: 80 })
  }
  await lost(/Game over! .*rescued.*note/)
  await page.keyboard.up('ArrowRight')
  await shot('hop')
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(250)
    const button = await page.locator('#tool-again').boundingBox()
    assert.ok(button.height >= 40 && button.y + button.height < height)
    await shot('phone-' + width)
  }
  await tap('round-games')
  await tap('hop')
  await tap('hero-E')
  await page.waitForSelector('#tool-jump')
  assert.match(await page.textContent('#score'), /♥ 10/)
  assert.equal(await card.count(), 0)
  console.log('Sprunki Jump loss, mobile controls and fresh round from Games passed')

  await page.setViewportSize({ width: 1280, height: 720 })
  await tap('games')
  await tap('blaster')
  await tap('hero-J')
  await tap('tool-start')
  await tap('vr')
  await page.waitForFunction(() => window.session && document.querySelector('.name').hidden)
  await page.waitForFunction(
    () => document.querySelector('#score').textContent.includes('Try again'),
    null,
    { timeout: 40000 },
  )
  assert.equal(await card.count(), 0)
  const { press } = questControls(page)
  // Tapping the illustration must not restart the round.
  await press(0, 2.2, -1.48)
  assert.equal(await page.locator('#tool-start').count(), 0)
  await shot('quest')
  await press(-0.29, 1.79, -1.37)
  await page.waitForSelector('#tool-start', { timeout: 3000 })
  assert.match(await page.textContent('#city-ledger'), /♥ 3/)
  assert.deepEqual(errors, [])
  console.log('Quest controller replay and clicks outside the button passed')
} finally {
  await browser.close()
  await server.close()
}
