// Inspect the actual Three camera transform, independent of the animated town.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1', port: 5219 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  await page.route('**/camera.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'camera.html')
  const result = await page.evaluate(async () => {
    const { cityZoom } = await import('/src/arcade/city-zoom.ts')
    const { board } = await import('/src/arcade/common.ts')
    const { PerspectiveCamera, Ray } = await import('/node_modules/three/build/three.module.js')
    const cam = new PerspectiveCamera(34, 390 / 844, 0.35, 100)
    const ray = new Ray()
    let paints = 0
    const view = cityZoom(
      document.body.appendChild(document.createElement('div')),
      cam,
      () => paints++,
      () => {},
    )
    view.show(true)
    const frame = () => {
      const { eye, look } = board(390 / 844, 7.27, 7.14, 0.935, 34)
      view.frame(eye, look)
      cam.position.copy(eye)
      cam.lookAt(look)
      cam.updateMatrixWorld()
      const v = eye.sub(look)
      return {
        center: look.toArray(),
        yaw: Math.atan2(v.x, v.z),
        pitch: Math.asin(v.y / v.length()),
        distance: v.length(),
      }
    }
    function pair(type, x = 0, y = 0) {
      for (const i of [1, 2])
        view.touch(
          new PointerEvent(type, {
            pointerId: i,
            pointerType: 'touch',
            clientX: x + i * 100,
            clientY: 340 + y,
          }),
          ray,
          false,
        )
    }
    const before = frame()
    pair('pointerdown')
    pair('pointermove', 75)
    const horizontal = frame()
    pair('pointermove', 75, 100)
    const locked = frame()
    pair('pointerup', 75, 100)
    pair('pointerdown')
    pair('pointermove', 4, 100)
    const vertical = frame()
    pair('pointerup', 4, 100)
    view.reset()
    pair('pointerdown')
    for (const i of [1, 2]) {
      view.touch(new PointerEvent('pointermove', {
        pointerId: i, pointerType: 'touch', clientX: i === 1 ? 110 : 190,
        clientY: i === 1 ? 311 : 371,
      }), ray, false)
    }
    const twist = frame()
    pair('pointerup')
    view.reset()
    const after = frame()
    pair('pointerdown')
    pair('pointerup')
    const tapped = frame()
    const canvas = document.body.appendChild(document.createElement('canvas'))
    canvas.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: 90 }))
    const scrolled = frame()
    const button = (id) => document.getElementById('city-zoom-' + id).click()
    button('toggle')
    button('east')
    const east = frame()
    button('west')
    button('higher')
    button('left')
    const angled = frame()
    button('fit')
    const fit = frame()
    return { before, horizontal, locked, twist, vertical, after, tapped, scrolled, east, angled, fit, paints }
  })
  const { before, horizontal, vertical, after, tapped, paints } = result
  assert.ok(Math.abs(horizontal.yaw - before.yaw) > 0.45)
  assert.deepEqual(result.locked, horizontal, 'turn ignores subsequent vertical movement')
  assert.equal(vertical.yaw, horizontal.yaw, 'tilt ignores horizontal drift')
  assert.ok(Math.abs(result.twist.yaw - Math.atan2(60,80)) < 1e-6)
  assert.ok(Math.abs(result.twist.pitch - before.pitch) < 1e-6)
  assert.ok(Math.abs(vertical.pitch - horizontal.pitch) > 0.15)
  assert.ok(Math.abs(tapped.yaw - Math.PI / 4) < 1e-6)
  for (const move of [horizontal, vertical, tapped, result.twist]) {
    assert.deepEqual(move.center, before.center)
    assert.ok(Math.abs(move.distance - before.distance) < 1e-6)
  }
  assert.ok(result.scrolled.pitch > before.pitch && Math.abs(result.scrolled.yaw - tapped.yaw) < 1e-6)
  assert.deepEqual(result.scrolled.center, before.center)
  // The right arrow pans relative to the rotated view, along both world axes.
  const [x, , z] = result.east.center
  assert.ok(x > 0 && Math.abs(x + z) < 1e-6)
  assert.deepEqual(result.angled.center, before.center)
  assert.ok(result.angled.pitch > result.scrolled.pitch && result.angled.yaw < result.scrolled.yaw)
  assert.deepEqual(result.fit, before)
  assert.equal(paints, 0)
  assert.deepEqual(before, after)
  console.log('Two-finger turn, tilt, tap, view-relative camera pad, fixed orbit centre and reset passed')
} finally {
  await browser.close()
  await server.close()
}
