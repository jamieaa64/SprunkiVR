import assert from 'node:assert/strict'

export async function walkingControls(browser, url) {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const cd = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints })
  const focus = key => page.waitForSelector('#rail-highlight[data-target="' + key + '"]')
  const hud = page.locator('#rail-hud')
  const stick = page.locator('#move-stick')
  const highlight = page.locator('#rail-highlight')
  try {
    await page.goto(url)
    for (const id of ['other', 'rail', 'hero-J']) await page.tap('#' + id)
    await focus('threshold')
    const door = await highlight.boundingBox()
    await page.tap('#tool-turn')
    await page.waitForSelector('#rail-highlight[data-target="threshold"]', { state: 'hidden' })
    await page.keyboard.press('z')
    await focus('threshold')
    assert.deepEqual(await highlight.boundingBox(), door)
    const base = await stick.boundingBox()
    const rest = { x: base.x + base.width / 2, y: base.y + base.height / 2, id: 1 }
    const look = { x: 422, y: 190, id: 2 }
    // Start on the door and turn towards the switch while holding the stick.
    await touch('touchStart', rest)
    await touch('touchStart', rest, look)
    await touch('touchMove', rest, { ...look, x: look.x + 28 })
    await focus('doors')
    assert.deepEqual(await stick.boundingBox(), base)
    await touch('touchMove', rest, look)
    await focus('threshold')
    await touch('touchEnd')
    assert.equal(await hud.getAttribute('data-stage'), 'waiting')
    assert.deepEqual(await highlight.boundingBox(), door)

    // Keep walking while looking up. Cancelling fingers must stop movement
    // without turning the original touch on the doorway into an action.
    const forward = { ...rest, y: rest.y - 32 }
    await touch('touchStart', rest)
    await touch('touchMove', forward)
    await touch('touchStart', forward, look)
    await touch('touchMove', forward, { ...look, y: look.y - 22 })
    await page.waitForFunction(({ width, y }) => {
      const rect = document.querySelector('#rail-highlight').getBoundingClientRect()
      return rect.width > width + 4 && rect.y > y + 4
    }, door, { timeout: 2400 })
    await touch('touchCancel')
    await page.waitForSelector('#move-stick:not(.held)')
    assert.equal(await hud.getAttribute('data-stage'), 'waiting')

    await page.setViewportSize({ width: 390, height: 844 })
    await page.reload()
    for (const id of ['other', 'rail', 'hero-J']) await page.tap('#' + id)
    await focus('threshold')
    await page.tap('#tool-line')
    await highlight.waitFor({ state: 'hidden' })
    await stick.waitFor({ state: 'hidden' })
    await page.tap('#tool-back')
    await focus('threshold')
    const finger = { id: 1, x: 195, y: 422 }
    await touch('touchStart', finger)
    await touch('touchMove', { ...finger, x: 198, y: 424 })
    await touch('touchEnd')
    await page.waitForSelector('#rail-hud[data-stage=boarding]')
    await page.touchscreen.tap(195, 422)
    await focus('pilot')
    await touch('touchStart', finger)
    await touch('touchMove', { ...finger, x: 260 })
    await touch('touchMove', finger)
    await touch('touchEnd')
    assert.equal(await hud.getAttribute('data-pilot'), 'false')
    // Tilt down to the left seat. Swiping over it must leave us standing.
    await touch('touchStart', finger)
    await touch('touchMove', { ...finger, x: 150, y: 474 })
    await touch('touchEnd')
    await focus('seat0')
    await touch('touchStart', finger)
    await touch('touchMove', { ...finger, x: 310 })
    await touch('touchMove', finger)
    await touch('touchEnd')
    assert.equal(await hud.getAttribute('data-mode'), 'walk')
    await page.touchscreen.tap(195, 422)
    await page.waitForSelector('#rail-hud[data-mode=seat]')
    assert.equal(await highlight.isVisible(), false)
    assert.equal(await stick.isVisible(), false)
    await page.tap('#tool-stand[aria-label="Leave seat"]')
    await page.waitForSelector('#rail-hud[data-mode=walk]')
    await page.waitForSelector('#tool-turn')
    assert.deepEqual(errors, [])
  } finally {
    await cd.detach()
    await page.close()
  }
}
