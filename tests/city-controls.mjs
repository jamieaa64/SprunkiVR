import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { questControls, questRuntime } from './quest-controls.mjs'

const server = await createServer({ server: { host: '127.0.0.1', port: 5220 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(8500)
  await page.addInitScript({ content: questRuntime })
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async () => {
    const { cityMotion } = await import('/src/arcade/city-xr.ts')
    const { cityFeedback } = await import('/src/arcade/city-feedback.ts')
    const T = await import('/node_modules/three/build/three.module.js')
    const check = (pass, msg) => {
      if (!pass) throw Error(msg)
    }
    const pan = new T.Vector3()
    let scale = 1,
      tilt = 0,
      turn = 0
    const motion = cityMotion({
      pan: (v) => pan.add(v),
      magnify: (s) => (scale *= s),
      incline: (a) => (tilt += a),
      rotate: (a) => (turn += a),
    })
    const pose = new T.Matrix4().makeRotationFromEuler(new T.Euler(-1, -Math.PI / 2, 0, 'YXZ'))
    const forward = motion.walk(0, -1, pose)
    check(
      forward.x > 0.999 && Math.abs(forward.z) < 0.001,
      'look right and down, move right at full speed',
    )
    check(motion.walk(0, 1, pose).x < -0.999, 'reverse along gaze')
    check(motion.walk(1, 0, pose).z > 0.999, 'strafe relative to gaze')
    check(motion.walk(0, -1, pose.makeRotationX(-Math.PI / 2)).x > 0.999, 'stable at vertical')
    const steer = (x, y, room = false) => motion.steer(x, y, 1 / 60, room)
    steer(0.3, -1)
    steer(0.8, -0.2)
    check(scale > 1 && turn === 0, 'stick zoom does not rotate')
    steer(0, 0)
    steer(1, 0.4)
    check(turn < 0, 'stick right turns right')
    steer(0, 0)
    check(steer(-1, 0, true) === -Math.PI / 6 && steer(-1, 0, true) === 0, 'one snap per push')

    const table = new T.Group(),
      left = {},
      right = {}
    const point = (x, y = 0, z = 0) => ({ x, y, z })
    const move = (a, b) => motion.grip.move(table, left, a, b && right, b)
    move(point(0))
    move(point(0.1))
    check(pan.x === -0.1, 'drag with one grip')
    move(point(-0.2), point(0.2))
    const before = scale
    move(point(-0.24, 0.005), point(0.24, 0.005))
    check(scale > before && tilt === 0 && pan.x === -0.1, 'two-grip spread without pan or tilt')
    motion.grip.reset()
    move(point(-0.2), point(0.2))
    move(point(-0.2, 0.1), point(0.2, 0.1))
    check(tilt > 0, 'two-grip tilt')
    motion.grip.reset()
    move(point(-0.2), point(0.2))
    move(point(-0.2, 0, -0.05), point(0.2, 0, 0.05))
    check(turn > 0, 'two-grip twist')
    const feedback = cityFeedback(table)
    let pulses = 0
    const source = { handedness: 'left', gamepad: { hapticActuators: [{ pulse: () => pulses++ }] } }
    const { box } = await import('/src/arcade/common.ts')
    const target = box(table, '#ffd45a', 0, 0, 0, 1, 1, 1)
    const count = table.children.length
    feedback.show(source, target)
    feedback.show(source, target)
    check(
      table.children.length === count + 1 && pulses === 1,
      'one outline and one pulse per target',
    )
    feedback.clear()
    check(table.children.length === count, 'outline removed')

    // Press the Metro's rear coach. A following steam train reaches the
    // exact same spot while the finger stays still.
    const { city } = await import('/src/arcade/city.ts')
    const { cityZoom } = await import('/src/arcade/city-zoom.ts')
    const { town, index } = await import('/src/arcade/town.mjs')
    const { resources } = await import('/src/characters/resources.ts')
    const saved = town().save()
    saved.units = [
      { kind: 'track', at: index(2, 9), style: 'steam' },
      { kind: 'track', at: index(5, 9), style: 'metro' },
    ]
    const book = {
      city: () => ({ load: () => saved, save: () => true }),
      current: { cityNames: false },
      collect() {},
    }
    const zoom = cityZoom(
      document.createElement('div'),
      new T.PerspectiveCamera(),
      (_, ray, down) => map.point(ray, down),
      () => map.release(),
    )
    const map = city({ book, pack: resources('sprunki'), sound() {} }, zoom)
    const tick = () => map.update(1 / 60, { x: 0, z: 0 })
    zoom.show(true)
    tick()
    const ray = new T.Ray(new T.Vector3(-3, 4, 4), new T.Vector3(0, -1, 0))
    const touch = (type, pointerId) => zoom.touch(
      new PointerEvent(type, { pointerId, pointerType: 'touch' }),
      ray,
      type === 'pointerdown' ? map.cityInput.touchHold(ray) : undefined,
    )
    touch('pointerdown', 1)
    check(map.status().includes('Hold to drive Metro'), 'lock the coach immediately on touch')
    touch('pointerdown', 2)
    touch('pointercancel', 1)
    touch('pointercancel', 2)
    check(!map.status().includes('Hold to drive'), 'pinching cancels train entry')
    map.point(ray, true)
    map.point(new T.Ray(new T.Vector3(-2, 4, 4), ray.direction), false)
    check(!map.status().includes('Hold to drive'), 'a deliberate drag cancels boarding')
    map.release()
    const coach = map.cityInput.target(ray)
    touch('pointerdown', 3)
    for (let i = 0; i < 49; i++) tick()
    const other = map.cityInput.target(ray)
    check(coach && other && other !== coach, 'another train has reached the original press')
    map.point(ray, false)
    await new Promise((resolve) => setTimeout(resolve, 600))
    tick()
    touch('pointerup', 3)
    check(/Train ride.*Metro/.test(map.status()), 'board the original Metro after it moves')
    map.action('exit')
    map.point(ray, true)
    check(map.status().includes('Hold to drive Steam'), 'a fresh press now selects the steam engine')
    map.release()
    zoom.stop()
    map.close()
  })

  await page.click('#other')
  await page.click('#city')
  await page.waitForSelector('#tool-auto')
  const cd = await page.context().newCDPSession(page)
  const finger = (type, ...touchPoints) =>
    cd.send('Input.dispatchTouchEvent', { type, touchPoints })
  const house = { id: 1, x: 538, y: 306 }
  await finger('touchStart', house)
  await page.waitForFunction(() =>
    document.querySelector('#score').textContent.includes('Hold to enter'),
  )
  await finger('touchStart', house, { id: 2, x: 750, y: 300 })
  await finger('touchCancel')
  await page.waitForTimeout(690)
  assert.equal(await page.locator('#tool-roomTurn').count(), 0, 'second finger cancels entry')
  await finger('touchStart', house)
  await page.waitForFunction(() => document.querySelector('#score').textContent.includes('Hold to enter'))
  // Some phones report a long press as a context menu without a pointer type.
  await page.locator('#scene canvas').evaluate((canvas) => {
    canvas.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
  })
  await page.waitForSelector('#tool-roomTurn')
  await finger('touchEnd')
  await page.click('#tool-exit')
  // Start near the edge of the house on a narrow screen and drift towards
  // the adjacent bakery while the browser generates a long-press event.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(250)
  await finger('touchStart', { id: 1, x: 154, y: 395 })
  await page.waitForFunction(() => document.querySelector('#score').textContent.includes('Hold to enter'))
  await finger('touchMove', { id: 1, x: 161, y: 395 })
  await page.locator('#scene canvas').evaluate((canvas) => {
    canvas.dispatchEvent(new PointerEvent('contextmenu', {
      bubbles: true, cancelable: true, pointerType: 'touch', button: 2,
    }))
  })
  await page.waitForSelector('#tool-roomTurn')
  await finger('touchEnd')
  assert.match(await page.textContent('#tool-exit'), /Leave house/)
  await page.click('#tool-exit')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.click('#vr')
  await page.waitForFunction(() => window.session)
  const { aim } = questControls(page)
  await aim(-0.386, 2.065, -2.8, 'controllers', 'left')
  await page.evaluate(() => quest.controllers.left.updateButtonValue('x-button', 1))
  await page.waitForSelector('#tool-roomTurn', { state: 'attached' })
  await page.evaluate(() => quest.controllers.left.updateButtonValue('x-button', 0))
  assert.match(await page.textContent('#tool-exit'), /Leave house/)
  await page.evaluate(() => session.end())
  assert.deepEqual(errors, [])
  console.log(
    'Head-relative travel, grip gestures, stick locks, hover feedback, touch cancellation and Quest X entry passed',
  )
} finally {
  await browser.close()
  await server.close()
}
