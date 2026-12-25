import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const server = await createServer({ server: { host: '127.0.0.1', port: 5211 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.route('**/visitors.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'visitors.html')
  const results = await page.evaluate(async () => {
    const { Vector3, Ray, PerspectiveCamera } = await import('/node_modules/three/build/three.module.js')
    const { city } = await import('/src/arcade/city.ts')
    const { town } = await import('/src/arcade/town.mjs')
    const { resources } = await import('/src/characters/resources.ts')
    const { cityZoom } = await import('/src/arcade/city-zoom.ts')
    const saved = town().save()
    saved.land = 2
    const book = {
      city: () => ({ load: () => saved, save: () => true }),
      current: { cityNames: false },
      collect() {},
    }
    const tools = document.body.appendChild(document.createElement('div'))
    const zoom = cityZoom(
      tools,
      new PerspectiveCamera(),
      (_, r, down) => map.point(r, down),
      () => map.release(),
    )
    const start = () => city({ pack: resources('sprunki'), book, sound() {} }, zoom)
    let map = start()
    zoom.show(true)
    const touch = (type, clientX, ray) =>
      zoom.touch(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX }), ray, 'grab')
    const step = (n) => {
      for (let i = 0; i < n; i++) map.update(1 / 60, { x: 0, z: 0 })
    }
    const find = (name) => map.world.getObjectByName('City ' + name).position
    const screen = (target) => {
      const { eye } = map.camera(16 / 9, false)
      return new Ray(eye, target.clone().sub(eye).normalize())
    }
    const hand = (x, z, height = 6) => new Ray(new Vector3(x, height, z), new Vector3(0, -1, 0))
    step(1)
    // Use the ordinary pointer on the engine and a tracked ray on a coach.
    const badge = (name) => map.world.getObjectByName('Passenger ' + name)
    const board = (name, ray) => {
      const from = find(name)
      map.point(screen(from.clone().add(new Vector3(0, 0.45, 0))), true)
      map.point(ray, false)
      if (!map.status().includes(name + ' · Release to board')) throw Error(map.status())
      map.release()
      step(1)
    }
    board('E', screen(new Vector3(-4, 0.4, 4)))
    board('J', hand(-5, 4))
    step(30)
    const together = badge('E').visible && badge('J').visible &&
      find('E').x > -3.5 && Math.abs(find('E').x - find('J').x - 1) < 0.01
    const letter = screen(badge('E').position)
    if (map.cityInput.target(letter) !== badge('E')) throw Error('E badge is not selectable')
    const pinch = (type, pointerId) => zoom.touch(
      new PointerEvent(type, { pointerId, pointerType: 'touch', clientX: pointerId * 80 }),
      letter,
      type === 'pointerdown' ? map.cityInput.touchHold(letter) : undefined,
    )
    pinch('pointerdown', 1)
    pinch('pointerdown', 2)
    pinch('pointercancel', 1)
    pinch('pointercancel', 2)
    step(1)
    const pinchKeptSeat = badge('E').visible && badge('J').visible
    map.point(letter, true)
    const liftedOut = map.status().startsWith('E · Release')
    map.point(hand(2, 2), false)
    map.release()
    step(3)
    const separate = !badge('E').visible && badge('J').visible && find('E').x === 2
    board('E', hand(find('J').x + 1, 4))
    map.action('grab')
    map.point(hand(find('J').x, 4), true)
    const grabbedCoach = map.status().startsWith('J · Release')
    map.point(hand(1, 2), false)
    map.release()
    step(2)
    board('J', hand(find('E').x - 1, 4))
    step(205)
    const platform = ['J', 'E'].every((id) => !badge(id).visible &&
      find(id).distanceTo(new Vector3(0, 0.08, 3.24)) < 0.35)
    step(130)
    const exploring = ['J', 'E'].every((id) => find(id).z < 3)
    map.close()
    map = start()
    step(1)
    const e = find('E'),
      j = find('J'),
      pet = find("E's T-rex")
    // Contextual Move with a fixed camera, including a drag into an expansion.
    map.point(screen(e.clone().add(new Vector3(0, 0.53, 0))), true)
    const heldE = map.status()
    map.point(screen(new Vector3(10, 1.18, 1)), false)
    step(45)
    const lifted = e.distanceTo(new Vector3(10, 1.18, 1)) < 0.001
    map.point(screen(new Vector3(10, 1.18, 11)), false)
    const stayed = e.z < 2
    map.release()
    step(300)
    const eLanded = e.y < 0.1 && e.x > 6.5
    const follow = pet.distanceTo(e) < 1
    // Grab from above, lift with the tracked hand, then flick to throw.
    map.action('grab')
    map.point(hand(j.x, j.z), true)
    const heldJ = map.status()
    // Fix the sample interval so slow CI machines still simulate a flick.
    let now = 1000
    performance.now = () => now
    map.point(hand(1, 3, 6.5), false)
    step(2)
    const tracked = Math.abs(j.y - 1.68) < 0.001
    now += 35
    map.point(hand(1.4, 3, 6.5), false)
    map.release()
    delete performance.now
    step(8)
    const tossed = j.x > 1.6 && j.y > 1.68
    step(200)
    const landed = j.y < 0.1
    // E can be picked again with Grab and the pet navigates a locked corner.
    const target = screen(new Vector3(3, 1.18, 10))
    touch('pointerdown', 85, screen(e.clone().add(new Vector3(0, 0.45, 0))))
    touch('pointermove', 180, target)
    const repeat = map.status()
    touch('pointerup', 180, target)
    step(360)
    return {
      together,
      pinchKeptSeat,
      liftedOut,
      separate,
      grabbedCoach,
      platform,
      exploring,
      heldE,
      heldJ,
      repeat,
      lifted,
      stayed,
      eLanded,
      follow,
      tracked,
      tossed,
      landed,
      corner: pet.distanceTo(e) < 1 && e.z > 5.5,
    }
  })
  console.log(results)
  for (const [key, result] of Object.entries(results)) {
    if (typeof result === 'boolean') assert.ok(result, key)
    else assert.equal(result, (key === 'heldJ' ? 'J' : 'E') + ' · Release to drop')
  }
} finally {
  await browser.close()
  await server.close()
}
