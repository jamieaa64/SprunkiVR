import { chromium } from 'playwright'
import { preview } from 'vite'
import { index } from '../src/arcade/town.mjs'
import assert from 'node:assert/strict'

const server = await preview({ preview: { host: '127.0.0.1', port: 4195, strictPort: false } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const phone = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  const errors = []
  phone.on('pageerror', (e) => errors.push(e.message))
  const tap = (id) => phone.tap('#' + id)
  const snap = async (name) => {
    if (process.env.ARCADE_PREVIEW)
      await phone.screenshot({ path: process.env.ARCADE_PREVIEW + '/stick-' + name + '.png' })
  }
  const stick = phone.locator('#move-stick')
  const knob = phone.locator('#move-stick span')
  const center = async (selector, id = 1) => {
    const r = await phone.locator(selector).boundingBox()
    assert.ok(r, selector + ' should be on screen')
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, id }
  }
  const cd = await phone.context().newCDPSession(phone)
  const fingers = (type, ...touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints })
  const off = async () => {
    assert.equal(await knob.evaluate((k) => k.style.transform), '')
    assert.equal(await stick.evaluate((k) => k.classList.contains('held')), false)
  }
  await phone.goto(server.resolvedUrls.local[0])
  await tap('vanilla')
  const firstName = phone.locator('.name').first()
  // The stage and its name tray load asynchronously after selection.
  await firstName.waitFor({ state: 'visible' })
  await tap('tray-names')
  assert.equal(await firstName.isVisible(), false)
  await tap('games')
  await tap('dino')
  await phone.locator('#dino-sound').waitFor()
  assert.equal(await firstName.isVisible(), false)
  await tap('tray-names')
  assert.equal(await firstName.isVisible(), true)
  await tap('games')
  await tap('phase')
  const [a, b] = (await phone.textContent('#prompt')).match(/\d+/g).map(Number)
  for (const digit of String(a + b)) await tap('key-' + digit)
  await tap('allow-phase2')
  await tap('parent-done')
  await tap('other')
  await tap('hop')
  await tap('hero-E')
  await phone.locator('#tool-right').waitFor()
  assert.equal(await stick.isVisible(), false)
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [390, 844],
  ]) {
    await phone.setViewportSize({ width, height })
    await phone.waitForTimeout(180)
    const [left, right, jump, pause] = await Promise.all(
      ['left', 'right', 'jump', 'pause'].map((id) => phone.locator('#tool-' + id).boundingBox()),
    )
    for (const b of [left, right, jump, pause]) {
      assert.ok(
        b &&
          b.width >= 44 &&
          b.height >= 44 &&
          b.x >= 0 &&
          b.x + b.width <= width &&
          b.y + b.height <= height,
        JSON.stringify(b),
      )
    }
    assert.ok(left.x < width * 0.1 && left.x + left.width < right.x && right.x + right.width < width / 2)
    assert.ok(pause.x > width / 2 && pause.x + pause.width < jump.x && jump.x + jump.width > width * 0.9)
    assert.equal(await phone.isVisible('#game-title'), false)
    assert.deepEqual(await phone.locator('#jump-hud b').allTextContents(), ['10', '0/7', '0'])
    const nav = await phone.locator('header nav').boundingBox()
    const badges = await phone.locator('#jump-hud span').evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()))
    for (const [i, b] of badges.entries()) {
      assert.ok(b.left >= 0 && b.right <= width && b.top >= 0 && b.bottom < height / 3)
      for (const other of [nav, ...badges.slice(0, i)])
        assert.ok(b.right <= other.x || b.left >= other.x + other.width ||
          b.bottom <= other.y || b.top >= other.y + other.height, JSON.stringify({ b, other }))
    }
    assert.ok(badges[2].left > width / 2)
    await snap('hop-' + width)
  }
  const run = await center('#tool-right')
  const jump = await center('#tool-jump', 2)
  await fingers('touchStart', run)
  await phone.waitForFunction(
    () => /[2-9] \/ 43 m/.test(document.querySelector('#score').textContent),
    null,
    { timeout: 3500 },
  )
  await fingers('touchStart', run, jump)
  await phone.waitForTimeout(190)
  assert.equal(await phone.getAttribute('#tool-right', 'aria-pressed'), 'true')
  await snap('hop')
  await fingers('touchEnd')
  await phone.waitForFunction(() => document.querySelector('#tool-right').ariaPressed === 'false')
  await fingers('touchStart', await center('#tool-left'))
  assert.equal(await phone.getAttribute('#tool-left', 'aria-pressed'), 'true')
  await fingers('touchCancel')
  await phone.waitForFunction(() => document.querySelector('#tool-left').ariaPressed === 'false')
  await fingers('touchStart', await center('#tool-left'))
  await phone.waitForFunction(() => document.querySelector('#tool-left').ariaPressed === 'true')
  // A phone can hide the page before delivering pointercancel or blur.
  await phone.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    try { document.dispatchEvent(new Event('visibilitychange')) }
    finally { delete document.hidden }
  })
  await phone.waitForFunction(() => document.querySelector('#tool-left').ariaPressed === 'false')
  await fingers('touchEnd')
  await tap('tool-pause')
  assert.equal(await phone.getAttribute('#tool-pause', 'aria-label'), 'Resume')
  await tap('tool-pause')
  assert.equal(await phone.getAttribute('#tool-pause', 'aria-label'), 'Pause')
  console.log('Split touch buttons, running jump, release, cancellation and pause passed')
  await tap('games')
  assert.equal(await stick.isVisible(), false)
  await tap('blaster')
  assert.equal(await phone.locator('#jump-hud').count(), 0)
  await tap('hero-J')
  await tap('tool-start')
  await stick.waitFor()
  assert.equal(await stick.getAttribute('data-axis'), 'xz')
  const rest = await center('#move-stick')
  const right = { ...rest, x: rest.x + 55, y: rest.y - 35 }
  await fingers('touchStart', rest)
  await fingers('touchMove', right)
  await phone.waitForFunction(() => document.querySelector('#tool-start').textContent === 'Pause')
  await fingers('touchStart', right, { x: 293, y: 391, id: 2 })
  await phone.waitForTimeout(260)
  await snap('blaster')
  await fingers('touchEnd')
  await off()
  await phone.setViewportSize({ width: 844, height: 390 })
  await phone.waitForTimeout(350)
  await snap('landscape')
  await tap('games')
  await tap('city')
  await phone.locator('#tool-auto').waitFor()
  assert.equal(await stick.isVisible(), false)
  const zoom = phone.locator('#city-zoom')
  const scale = () => phone.textContent('#city-zoom-fit')
  await zoom.waitFor()
  const cameraPad = phone.locator('#city-camera-pad')
  assert.equal(await cameraPad.isVisible(), false)
  await snap('city-landscape')
  await phone.setViewportSize({ width: 390, height: 844 })
  await phone.waitForTimeout(260)
  assert.equal(await phone.evaluate(() => innerWidth), 390, 'Landscape canvas should fit after rotation')
  const namesOn = () => phone.getAttribute('#tool-names', 'aria-pressed')
  await tap('tool-settings')
  assert.equal(await namesOn(), 'false')
  await tap('tool-names')
  assert.equal(await namesOn(), 'true')
  await tap('tool-build')
  assert.equal(await phone.getAttribute('#tool-auto', 'aria-pressed'), 'true')
  await tap('tool-zones')
  await tap('tool-home')
  assert.equal(await phone.getAttribute('#tool-home', 'aria-pressed'), 'true')
  await snap('city-overview')
  await tap('city-zoom-toggle')
  assert.equal(await cameraPad.isVisible(), true)
  assert.equal(await scale(), '1×')
  assert.equal(await phone.isDisabled('#city-zoom-out'), true)
  for (const value of ['1.5×', '2×', '3×', '4×']) {
    await tap('city-zoom-in')
    assert.equal(await scale(), value)
  }
  assert.equal(await phone.isDisabled('#city-zoom-in'), true)
  await tap('city-zoom-out')
  assert.equal(await scale(), '3×')
  await snap('city-close')
  await tap('tool-build')
  await tap('tool-settings')
  await tap('tool-names')
  assert.equal(await namesOn(), 'false')
  assert.equal(await scale(), '3×')
  await tap('tool-names')
  await tap('city-zoom-fit')
  assert.equal(await scale(), '1×')
  await tap('city-zoom-toggle')
  assert.equal(await cameraPad.isVisible(), false)
  await tap('tool-build')
  await tap('tool-zones')
  await tap('tool-home')

  // In the full portrait view plot (8,3) is at (244,383). Spread two
  // fingers around that plot. Zoom should preserve its screen position.
  const city = () => phone.evaluate(() => JSON.parse(localStorage.getItem('sprunkivr.city.1')))
  const pair = (x, half) => [
    { x: x - half, y: 383, id: 1 },
    { x: x + half, y: 383, id: 2 },
  ]
  await fingers('touchStart', pair(244, 34)[0])
  await phone.waitForTimeout(240)
  await fingers('touchStart', ...pair(244, 34))
  await fingers('touchMove', ...pair(244, 102))
  await phone.waitForTimeout(125)
  assert.equal(await scale(), '3×')
  await fingers('touchEnd')
  await phone.waitForTimeout(160)
  assert.equal(await scale(), '3×')
  // The first autosave may still be pending if no edit has been made.
  const beforeTap = await city()
  if (beforeTap) assert.equal(beforeTap.plots.filter((p) => p.type === 'home').length, 3)
  await phone.touchscreen.tap(244, 383)
  const built = await city()
  assert.equal(built.plots[index(8, 3)].type, 'home')
  assert.equal(built.plots.filter((p) => p.type === 'home').length, 4)

  // Orbit and tilt without changing finger spacing or placing more houses.
  await fingers('touchStart', ...pair(244, 102))
  await fingers('touchMove', ...pair(168, 102).map((p) => ({ ...p, y: 509 })))
  await fingers('touchEnd')
  await phone.waitForTimeout(180)
  await snap('city-orbit')
  assert.equal(await scale(), '3×')
  assert.equal((await city()).plots.filter((p) => p.type === 'home').length, 4)
  // Starting a pinch on a house while Erase is selected must not remove it.
  await tap('tool-build')
  await tap('tool-erase')
  await fingers('touchStart', ...pair(235, 40))
  await fingers('touchMove', ...pair(235, 12))
  await phone.waitForTimeout(130)
  await fingers('touchCancel')
  assert.equal(await scale(), '1×')
  assert.equal((await city()).plots[index(8, 3)].type, 'home')
  // The new city camera can pan even at 1×. Return to the starter island
  // before painting the row at fixed screen coordinates.
  await tap('city-zoom-toggle')
  await tap('city-zoom-fit')
  await tap('tool-zones')
  await tap('tool-home')
  await fingers('touchStart', { x: 123, y: 383, id: 1 })
  await fingers('touchMove', { x: 195, y: 383, id: 1 })
  await fingers('touchEnd')
  const painted = await city()
  for (const x of [3, 4, 5, 6]) assert.equal(painted.plots[index(x, 3)].type, 'home')
  await tap('tool-build')
  await tap('tool-travel')
  await tap('tool-track')
  await phone.touchscreen.tap(195, 442)
  await tap('tool-train')
  await phone.touchscreen.tap(195, 442)
  await tap('city-zoom-in')
  await phone.setViewportSize({ width: 844, height: 390 })
  await phone.waitForTimeout(220)
  await tap('tool-build')
  await phone.tap('#tool-auto .city-more')
  await tap('tool-ride')
  await tap('tool-rideTrain')
  await phone.touchscreen.tap(422, 220)
  await stick.waitFor()
  assert.equal(await stick.getAttribute('data-axis'), 'x')
  assert.equal(await zoom.isVisible(), false)
  await snap('ride')
  await tap('tool-exit')
  await stick.waitFor({ state: 'hidden' })
  await zoom.waitFor()
  assert.equal(await cameraPad.isVisible(), false)
  assert.equal(await scale(), '1.5×')
  await tap('tool-settings')
  assert.equal(await namesOn(), 'true')
  await tap('tool-build')
  await tap('games')
  assert.equal(await zoom.isVisible(), false)
  await tap('city')
  await zoom.waitFor()
  assert.equal(await scale(), '1×')
  await tap('tool-settings')
  assert.equal(await namesOn(), 'true')
  console.log('Music and city name toggles work independently with touch')
  console.log(
    'City zoom, centred pinch, two-finger orbit, cancel, single-finger zoning and ride views passed',
  )
  assert.deepEqual(errors, [])
  console.log('Touch movement, second-finger jump and aim, cancellation, rotation and city ride passed')
} finally {
  await browser.close()
  await server.close()
}
