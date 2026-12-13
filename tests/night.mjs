import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

// Exercise the actual renderer in an isolated page without adding a debug API
// to the production game. Both eyes must see an opaque face over the scenery.
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const server = await createServer({ server: { host: '127.0.0.1', port: 4195, strictPort: true } })
try {
  await server.listen()
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  await page.route('**/test-stage.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'test-stage.html')
  const result = await page.evaluate(async () => {
    const { runtime } = await import('/src/runtime.ts')
    const { nightscape } = await import('/src/nightscape.ts')
    const { joint, visitorLight } = await import('/src/cel.ts')
    const { createHero, createSprunki, band } = await import('/src/characters/index.ts')
    const { scene, camera, renderer } = runtime(document.body)
    const row = joint(scene, 0, 1.41, -2.45),
      bank = joint(scene, 0, 1.62, -4.65)
    const night = nightscape(scene, row, bank)
    const scenery = []
    scene.traverse((m) => {
      if (m.isMesh) scenery.push(m)
    })
    const pixels = () => {
      renderer.render(scene, camera)
      return renderer.domElement.toDataURL()
    }
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    camera.position.set(0, 2.83, 0.53)
    camera.lookAt(0, 1.85, -2.45)
    night.step(0.1, true)
    const still = pixels()
    night.step(7.2, true)
    const steady = pixels() === still

    // Sample an interior patch at the head joint, away from antialiased
    // silhouette edges. Repeat across the whole cast at two animation poses.
    const gl = renderer.getContext()
    const failures = []
    let patches = 0
    for (let i = 0; i < band.length; i += 7) {
      const lineup = band.slice(i, i + 7).map(({ id }, j) => {
        const rig = createSprunki(id, 2)
        rig.root.position.set((j - 3) * 0.55, 0.03, 0)
        row.add(rig.root)
        return rig
      })
      function readFaces(visible) {
        for (const mesh of scenery) mesh.visible = visible
        renderer.render(scene, camera)
        return lineup.map(({ root }) => {
          const point = root.children[0].children[0]
            .getWorldPosition(root.position.clone())
            .project(camera)
          const x = Math.round(((point.x + 1) * gl.drawingBufferWidth) / 2)
          const y = Math.round(((point.y + 1) * gl.drawingBufferHeight) / 2)
          if (x < 4 || y < 4 || x + 4 >= gl.drawingBufferWidth || y + 4 >= gl.drawingBufferHeight)
            throw Error('Face outside camera view')
          const samples = new Uint8Array(9 * 9 * 4)
          gl.readPixels(x - 4, y - 4, 9, 9, gl.RGBA, gl.UNSIGNED_BYTE, samples)
          return samples
        })
      }
      for (const time of [0.24, 1.32]) {
        for (const actor of lineup) actor.animate(time, 0.9, true)
        for (const eye of [-0.032, 0.032]) {
          camera.position.x = eye
          const off = readFaces(false),
            on = readFaces(true)
          off.forEach((image, j) => {
            patches++
            if (
              !image.some((v, i) => i % 4 !== 3 && v > 0) ||
              image.some((v, i) => Math.abs(v - on[j][i]) > 1)
            )
              failures.push(band[i + j].id)
          })
        }
      }
      for (const actor of lineup) row.remove(actor.root)
    }

    // Keep the same rigs and verify a round trip through the worried frames.
    const heroes = ['E', 'J'].map((id, i) => {
      const hero = createHero(id)
      hero.root.position.set((i - 0.5) * 0.55, 1.62, -4.45)
      scene.add(hero.root)
      return hero
    })
    camera.position.set(0, 2.19, -3.29)
    camera.lookAt(0, 2.015, -4.45)
    visitorLight(true)
    function portraits(worried) {
      for (const hero of heroes) hero.animate(1, 0, false, false, worried)
      return pixels()
    }
    const happy = portraits(false)
    const worried = portraits(true)
    const restored = portraits(false) === happy
    const independent = heroes.every((hero) => {
      let face
      hero.root.traverse((m) => {
        if (m.material?.uniforms?.portrait?.value) face = m.material.uniforms.portrait
      })
      const day = face.value
      hero.animate(1, 0, false, false, true)
      const night = face.value
      hero.animate(1, 0, false, false, false)
      return day === face.value && night !== day
    })
    renderer.dispose()
    return { steady, patches, failures, restored, independent, worried }
  })
  if (process.env.ARCADE_PREVIEW)
    writeFileSync(
      process.env.ARCADE_PREVIEW + '/phase-2-friends.png',
      Buffer.from(result.worried.split(',')[1], 'base64'),
    )
  assert.ok(result.steady, 'headset scenery must not pulse or move')
  assert.equal(result.patches, 80)
  assert.deepEqual(result.failures, [])
  assert.ok(result.independent, 'each hero should use different faces in the two phases')
  assert.ok(result.restored, 'both visitors should regain their original expressions')
  console.log(
    'Static VR backdrop, 80 face patches across 20 performers and both heroes’ expression changes passed',
  )
} finally {
  await server.close()
  await browser.close()
}
