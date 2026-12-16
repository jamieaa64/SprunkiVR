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
    const { town } = await import('/src/arcade/town.mjs')
    const { city } = await import('/src/arcade/city.ts')
    const { resources } = await import('/src/characters/resources.ts')
    const renderer = new T.WebGLRenderer()
    renderer.setSize(480, 300)
    const camera = new T.PerspectiveCamera(34, 1.6, 0.35, 140)
    camera.position.set(0, 58, 43)
    camera.lookAt(0, 0, 0)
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
