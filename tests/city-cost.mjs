import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

// Compare submissions with the same camera, cast and frame. No timing threshold
// depends on the test computer or a simulated headset's frame rate.
const server = await createServer({ server: { host: '127.0.0.1', port: 5195, strictPort: true } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.route('**/cost.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'cost.html')
  const result = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { town, index } = await import('/src/arcade/town.mjs')
    const { city } = await import('/src/arcade/city.ts')
    const { resources } = await import('/src/characters/resources.ts')
    const renderer = new T.WebGLRenderer()
    renderer.setSize(480, 300)
    const camera = new T.PerspectiveCamera(34, 1.6, 0.35, 140)
    camera.position.set(0, 58, 43)
    camera.lookAt(0, 0, 0)
    // Keep dormant slots in the save but construct just the residents.
    const savedTown = town().save()
    savedTown.plots[index(3, 3)] = { type: 'home', progress: 1 }
    savedTown.arrival = 4.99
    const slots = []
    const pack = resources('sprunki')
    const counted = { ...pack, figure(i) { slots.push(i); return pack.figure(i) } }
    const book = {
      city: () => ({ load: () => savedTown, save: () => true }),
      current: { cityNames: true }, collect() {},
    }
    const growing = city({ pack: counted, book, sound() {} }, { expand() {} })
    if (slots.join() !== '0,1,2') throw Error('Built absent residents')
    growing.update(0.02, { x: 0, z: 0 })
    growing.update(0.02, { x: 0, z: 0 })
    if (slots.join() !== '0,1,2,3') throw Error('New arrival needs one body')
    growing.close()
    function measure(roads) {
      const saved = town().save()
      saved.land = 8
      if (roads) for (const c of saved.plots) if (!c.type) c.type = 'road'
      const book = {
        city: () => ({ load: () => saved, save: () => true }),
        current: { cityNames: false },
      }
      const map = city({ pack: resources('sprunki'), book, sound() {} }, { expand() {} })
      map.update(1 / 60, { x: 0, z: 0 })
      const scene = new T.Scene()
      scene.add(map.world)
      renderer.render(scene, camera)
      const { calls, triangles } = renderer.info.render
      return { calls, triangles }
    }
    const empty = measure(false),
      full = measure(true)
    // A simulated turn should only darken the periphery. Sample both
    // asymmetric eye projections against a white background.
    const { trainDriver } = await import('/src/arcade/city-driver.ts')
    const scene = new T.Scene()
    scene.background = new T.Color('white')
    const driver = trainDriver(scene)
    const engine = new T.Group()
    const dt = 1 / 90
    for (let n = 0; n < 30; n++) {
      engine.rotation.y += 0.02
      driver.camera(engine, 0, true, dt)
    }
    const gl = renderer.getContext()
    const pixel = new Uint8Array(4)
    const red = (x) => {
      gl.readPixels(x, 150, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      return pixel[0]
    }
    const eye = new T.PerspectiveCamera(93, 1, 0.1, 10)
    for (const offset of [-0.09, 0.09]) {
      eye.projectionMatrix.elements[8] = offset
      renderer.render(scene, eye)
      if (red(240) < 250 || red(5) > 100 || red(475) > 100) throw Error('turn vignette')
    }
    for (let n = 0; n < 100; n++) driver.camera(engine, 0, true, dt)
    renderer.render(scene, eye)
    if (red(5) < 250 || red(475) < 250) throw Error('vignette failed to clear')
    driver.reset()
    renderer.dispose()
    return { empty, full }
  })
  console.log('Nine districts, starting town vs all spare tiles paved', result)
  assert.ok(result.full.calls - result.empty.calls <= 16, 'roads should batch by connection pattern')
  assert.ok(result.empty.calls > 0 && result.full.triangles > result.empty.triangles)
} finally {
  await browser.close()
  await server.close()
}
