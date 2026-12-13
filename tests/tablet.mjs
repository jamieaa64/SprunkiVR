import assert from 'node:assert/strict'
import { chromium } from 'playwright'

// Run against a live server, including an insecure HTTP LAN origin without WebXR.
const url = process.argv[2] ?? 'http://127.0.0.1:5173/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err))
  const session = await page.context().newCDPSession(page)
  await page.goto(url)
  await page.tap('#vanilla')
  await page.waitForSelector('#mix:visible', { timeout: 15000 })
  const full = (await page.locator('.name').count()) === 19
  assert.ok(await page.isVisible('#vr'))
  if (new URL(url).port === '4173' && !(await page.evaluate(() => isSecureContext))) {
    await page.tap('#vr')
    assert.equal(
      await page.getAttribute('dialog a', 'href'),
      'https://' + new URL(url).hostname + ':4443/',
    )
    await page.tap('dialog button')
  }
  await page.tap('#fullscreen')
  await page.waitForSelector('#fullscreen[aria-pressed=true]')
  assert.ok(await page.evaluate(() => !!document.fullscreenElement))
  const touch = (type, x, y) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    })
  for (const [width, height] of [
    [1024, 768],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction((w) => innerWidth === w, width)
    await page.waitForTimeout(250)
    const geometry = await page.evaluate(() => {
      const bounds = (selector) => document.querySelector(selector).getBoundingClientRect()
      return {
        timer: bounds('#timer').right,
        tools: bounds('nav').left,
        top: bounds('.name').top,
        center: bounds('.name').x + bounds('.name').width / 2,
      }
    })
    assert.ok(geometry.timer < geometry.tools)
    const x = Math.round(geometry.center)
    const y = Math.round(geometry.top - width * (full ? 0.047 : 0.095))
    await touch('touchStart', x, y)
    await touch('touchMove', width / 2, height / 2 - width * 0.044)
    await touch('touchEnd')
    await page.waitForSelector('.name:first-child[aria-pressed=true]', { timeout: 1800 })
    await page.waitForFunction(() => document.querySelector('#timer').ariaLabel.startsWith('Loop'))
    await page.tap('#clear')
    assert.equal(await page.locator('.name[aria-pressed=true]').count(), 0)
  }
  await page.tap('#fullscreen')
  await page.waitForSelector('#fullscreen[aria-pressed=false]')
  await page.evaluate(() => {
    document.documentElement.requestFullscreen = () => Promise.reject(new Error('Unavailable'))
  })
  await page.tap('#fullscreen')
  await page.waitForSelector('html.compact')
  await page.tap('#fullscreen')
  assert.equal(await page.locator('html.compact').count(), 0)
  assert.deepEqual(errors, [])
  console.log('Tablet touch placement, rotation, clear, native full screen and compact fallback passed')
} finally {
  await browser.close()
}
