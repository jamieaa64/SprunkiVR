import { preview } from 'vite'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
let server
try {
  const standalone = process.argv.includes('--standalone')
  server = await preview({
    preview: { host: '127.0.0.1', port: 4175 },
    plugins: standalone
      ? [
          {
            name: 'simulate-missing-bank',
            configurePreviewServer(server) {
              server.middlewares.use('/band/available', (_, res) => res.end('false'))
            },
          },
        ]
      : [],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (err) => {
    console.error(err)
    errors.push(err)
  })
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) console.warn(msg.text().slice(0, 250))
  })
  const failedTracks = []
  page.on('console', (msg) => {
    if (msg.text().includes('Using a synth for unavailable track')) failedTracks.push(msg.text())
  })
  const emulator = readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8')
  await page.addInitScript({
    content:
      emulator +
      `
    window.quest = new IWER.XRDevice(IWER.metaQuest3)
    quest.installRuntime({forceInstall:true})
    const request = navigator.xr.requestSession.bind(navigator.xr)
    navigator.xr.requestSession = async (...args) => window.session = await request(...args)
    const start = AudioBufferSourceNode.prototype.start
    window.starts = []
    AudioBufferSourceNode.prototype.start = function(...args) {
      starts.push([args[0], this.buffer.duration, this.buffer.getChannelData(0).some(x=>Math.abs(x)>.01),args[1],this.context.currentTime])
      return start.apply(this,args)
    }
  `,
  })
  const icons = new Set()
  const tracks = new Set()
  page.on('response', (response) => {
    if (response.ok() && response.url().includes('/band/') && response.url().endsWith('.mp3'))
      tracks.add(response.url())
    if (
      response.ok() &&
      response.headers()['content-type'] === 'image/svg+xml' &&
      response.url().includes('/band/')
    )
      icons.add(response.url())
  })
  await page.addInitScript(() => {
    window.policyViolations = []
    document.addEventListener('securitypolicyviolation', (e) =>
      window.policyViolations.push(e.violatedDirective),
    )
  })
  const pageResponse = await page.goto(server.resolvedUrls.local[0])
  const headers = pageResponse.headers()
  assert.match(headers['permissions-policy'], /xr-spatial-tracking=\(self\)/)
  assert.match(headers['content-security-policy'], /script-src 'self' 'wasm-unsafe-eval';/)
  assert.equal(headers['x-content-type-options'], 'nosniff')
  const local = await (await page.request.get(new URL('/band/available', page.url()).href)).json()
  assert.equal(local, !standalone)
  await page.waitForSelector('#vanilla:visible')
  await page.click('#other')
  for (const name of ['blaster', 'hop', 'city']) assert.ok(await page.isVisible('#' + name))
  await page.click('#regular')
  await page.click('#vanilla')
  await page.waitForSelector('#mix:visible', { timeout: 15000 })
  assert.equal(await page.locator('.name').first().innerText(), local ? 'Oren' : 'Boom')
  await page.waitForLoadState('networkidle')
  const total = local ? 19 : 3
  assert.equal(await page.locator('.name').count(), total)
  assert.equal(icons.size, local ? 57 : 0)
  for (const file of ['19-a.svg', '19-0.mp3', '0-0.wav', 'project.json']) {
    assert.equal((await page.request.get(new URL('/band/' + file, page.url()).href)).status(), 404)
  }
  await page.click('#fullscreen')
  await page.waitForFunction(
    () => !!document.fullscreenElement && document.querySelector('#fullscreen').ariaPressed === 'true',
  )
  assert.equal(await page.getAttribute('#fullscreen', 'aria-label'), 'Exit full screen')
  await page.click('#fullscreen')
  await page.waitForFunction(
    () => !document.fullscreenElement && document.querySelector('#fullscreen').ariaPressed === 'false',
  )
  assert.match(await page.getAttribute('#timer', 'aria-label'), /^Ready/)

  // A short hover name and a longer instruction used to push both buttons
  // sideways, including in narrow Mac windows and on phones.
  for (const [width, height] of [[1280, 720], [690, 520], [568, 320], [390, 844], [320, 580]]) {
    await page.setViewportSize({ width, height })
    const positions = await page.evaluate(() => {
      const hint = document.getElementById('hint')
      const original = hint.textContent
      const result = ['Oren', 'Drag to a + for music or the meadow to roam',
        'Release on a spot to move · Drop outside to remove'].map(label => {
        hint.textContent = label
        return ['tray-names', 'mix'].map(id => {
          const rect = document.getElementById(id).getBoundingClientRect()
          return [rect.x, rect.y]
        })
      })
      hint.textContent = original
      return result
    })
    assert.deepEqual(positions[0], positions[1], 'mix hint at ' + width)
    assert.deepEqual(positions[0], positions[2], 'drag hint at ' + width)
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  const buttonX = async () => (await page.locator('#tray-names').boundingBox()).x
  const initialX = await buttonX()
  const count = async (n) =>
    assert.match(await page.locator('#hint').innerText(), new RegExp(n ? '^' + n + ' / 7' : '^Drag'))
  const drag = async (x, y, toX, toY) => {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(toX, toY, { steps: 6 })
    await page.mouse.up()
  }
  // Locate the roaming friends in the same canvas hit test a player uses.
  for (const name of ['J', 'E', 'T-rex']) {
    const find = () =>
      page.evaluate((name) => {
        const canvas = document.querySelector('#scene canvas')
        const hits = (clientX, clientY) => {
          canvas.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY }))
          return canvas.title === name
        }
        // Aim inside the moving silhouette. A pixel on the first visible edge
        // can be empty by the time the browser delivers the real pointerdown.
        for (let y = 100; y < 215; y += 12)
          for (let x = 132; x < 1150; x += 16) {
            if (hits(x, y) && hits(x - 12, y) && hits(x + 12, y) && hits(x, y - 12) && hits(x, y + 12))
              return [x, y]
          }
      }, name)
    let point
    for (let i = 0; i < 10 && !point; i++) {
      point = await find()
      if (!point) await page.waitForTimeout(130)
    }
    assert.ok(point, name + ' can be found on the ridge')
    await page.mouse.move(...point)
    await page.mouse.down()
    assert.equal(await buttonX(), initialX, 'Stage controls moved when the hint changed')
    assert.match(await page.locator('#hint').innerText(), new RegExp('set ' + name + ' back'))
    await page.mouse.move(name === 'J' ? 1000 : name === 'E' ? 420 : 260, 90, { steps: 4 })
    await page.mouse.up()
    await count(0)
  }
  assert.equal(await page.evaluate(() => starts.length), 0)
  const iconX = local ? 310 : 454
  const iconY = local ? 441 : 497
  await drag(iconX, iconY, 590, 179)
  assert.equal(await page.getAttribute('.name', 'data-location'), 'meadow')
  await count(0)
  assert.equal(await page.evaluate(() => starts.length), 0)
  await page.click('#games')
  await page.click('#vanilla')
  assert.equal(await page.getAttribute('.name', 'data-location'), 'meadow')
  await page.click('#clear')

  await drag(iconX, iconY, 100, 460)
  await count(0)
  assert.equal(
    await page.evaluate(() => starts.length),
    0,
    'missing the stage must keep the tile silent',
  )
  await page.mouse.move(iconX, iconY)
  await page.mouse.down()
  await page.mouse.move(310, 315, { steps: 6 })
  const first = page.locator('.name').first()
  assert.equal(await first.getAttribute('aria-pressed'), 'false')
  await page.mouse.up()
  assert.equal(await first.getAttribute('aria-pressed'), 'true')
  await page.waitForFunction(() => starts.length === 1)
  const [start] = await page.evaluate(() => starts)
  assert.equal(start[3], 0, 'first beat is intact')
  assert.ok(start[0] - start[4] < 0.05)
  await count(1)
  await page.mouse.click(local ? 673 : 640, local ? 443 : 495)
  await count(2)
  await page.waitForFunction(() => starts.length === 2 && document.querySelector('.name.waiting'))
  const second = await page.evaluate(() => starts[1])
  assert.ok(Math.abs(second[0] - start[0] - 4.8) < 1e-5)
  assert.ok(Math.abs(second[3] - 4.8) < 1e-5)
  assert.ok(second[4] < second[0])
  await page.waitForFunction(
    () =>
      !document.querySelector('.name.waiting') &&
      document.querySelector('#timer').ariaLabel.startsWith('Loop 2'),
    null,
    { timeout: 7500 },
  )
  await drag(310, 270, 640, 270)
  await count(2)
  assert.equal(
    await page.evaluate(() => starts.length),
    2,
    'swapping performers must preserve the clock',
  )
  await page.mouse.click(640, 270)
  assert.equal(await first.getAttribute('aria-pressed'), 'false')
  await page.mouse.click(310, 270)
  await count(0)
  // Decode both phrases for every character, including those beyond the seven pads.
  for (let i = 0; i < total; i += 7) {
    const end = Math.min(total, i + 7)
    await page.evaluate(
      ([i, end]) => {
        for (const label of Array.from(document.querySelectorAll('.name')).slice(i, end)) label.click()
      },
      [i, end],
    )
    await count(end - i)
    await page.waitForFunction((n) => starts.length === n, 2 + end, { timeout: 5500 })
    await page.click('#clear')
  }
  assert.deepEqual(failedTracks, [])
  assert.equal(tracks.size, local ? 31 : 0)
  const sounds = await page.evaluate(() => starts)
  assert.ok(sounds.every(([, d, audible]) => d === 9.6 && audible))
  await page.click('#mix')
  await count(Math.min(7, total))
  await page.click('#sound')
  assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Unmute')
  await page.click('#sound')
  await page.click('#clear')
  await count(0)
  console.log(
    'Icons, missed drop, placement, swap, removal, clear, shuffle, mute and synchronized audio passed',
  )
  await page.click('#vr')
  await page.waitForFunction(() => window.session && document.querySelector('.name').hidden, null, {
    timeout: 7000,
  })
  await page.waitForTimeout(800)
  const aim = async (angle) => {
    await page.evaluate((angle) => {
      const controller = quest.controllers.right
      controller.position.set(0, 1.5, -0.32)
      controller.quaternion.set(Math.sin(angle / 2), 0, 0, Math.cos(angle / 2))
    }, angle)
    await page.waitForTimeout(350)
  }
  const trigger = async (value) => {
    await page.evaluate((value) => quest.controllers.right.updateButtonValue('trigger', value), value)
    await page.waitForTimeout(350)
  }
  // Offset the viewpoint far enough that a centre ray misses the centre tile.
  await page.evaluate(() => quest.controllers.left.updateAxis('thumbstick', 'x-axis', 1))
  await page.waitForTimeout(1150)
  await page.evaluate(() => quest.controllers.left.updateAxis('thumbstick', 'x-axis', 0))
  await aim(local ? -0.94 : -0.88)
  await trigger(1)
  await trigger(0)
  assert.equal(
    await page
      .locator('.name')
      .nth(local ? 14 : 1)
      .getAttribute('aria-pressed'),
    'false',
  )
  await page.evaluate(() => {
    document.querySelector('#clear').click()
    quest.controllers.left.updateButtonValue('thumbstick', 1)
  })
  await page.waitForTimeout(380)
  await page.evaluate(() => quest.controllers.left.updateButtonValue('thumbstick', 0))
  if (process.env.XR_PREVIEW) await page.screenshot({ path: process.env.XR_PREVIEW })
  await aim(local ? -0.94 : -0.88)
  await trigger(1)
  await aim(-0.43)
  await trigger(0)
  await count(1)
  assert.equal(
    await page
      .locator('.name')
      .nth(local ? 14 : 1)
      .getAttribute('aria-pressed'),
    'true',
  )
  await aim(-0.345)
  await trigger(1)
  await aim(-0.288) // small trigger wobble should still remove the performer
  await trigger(0)
  await count(0)
  // Move a tile past the stage and sweep it sideways before letting go.
  // A meadow toss must never start a voice, even after it lands.
  const startsBeforeThrow = await page.evaluate(() => starts.length)
  await aim(local ? -0.94 : -0.88)
  await trigger(1)
  await aim(-0.18)
  await page.evaluate(async () => {
    const hand = quest.controllers.right
    for (const yaw of [0.03, 0.07, 0.12, 0.18]) {
      await new Promise((resolve) => session.requestAnimationFrame(resolve))
      hand.quaternion
        .set(Math.sin(-0.09), Math.sin(yaw / 2), 0, Math.cos(yaw / 2) * Math.cos(-0.09))
        .normalize()
    }
  })
  await trigger(0)
  const tossed = page.locator('.name').nth(local ? 14 : 1)
  assert.equal(await tossed.getAttribute('data-location'), 'meadow')
  await page.waitForTimeout(450)
  assert.equal(await page.evaluate(() => starts.length), startsBeforeThrow)
  await page.evaluate(() => document.querySelector('#clear').click())
  await page.evaluate(() => (quest.primaryInputMode = 'hand'))
  await page.waitForTimeout(500)
  const pinch = async (angle, value) => {
    await page.evaluate(
      ([angle, value]) => {
        const hand = quest.hands.right
        hand.position.set(0, 1.5, -0.32)
        hand.quaternion.set(Math.sin(angle / 2), 0, 0, Math.cos(angle / 2))
        hand.updatePinchValue(value)
      },
      [angle, value],
    )
    await page.waitForTimeout(350)
  }
  await pinch(local ? -0.94 : -0.88, 1)
  await pinch(-0.43, 1)
  await pinch(-0.43, 0)
  await count(1)
  await page.evaluate(() => session.end())
  await page.waitForSelector('.name:visible')
  assert.deepEqual(await page.evaluate(() => window.policyViolations), [])
  assert.deepEqual(errors, [])
  console.log(
    'Emulated Quest 3 session, controller drag, trigger removal, silent meadow toss, hand pinch and exit passed',
  )
} finally {
  await server?.close()
  await browser.close()
}
