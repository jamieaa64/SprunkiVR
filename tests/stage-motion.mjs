import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Render a close crop at the actual stage distance. The 16-bit target is a
// precision stress test, not a claim about the device's actual depth format.
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const server = await createServer({ server: { host: '127.0.0.1', port: 4196, strictPort: true } })
try {
  await server.listen()
  const page = await browser.newPage({ viewport: { width: 1000, height: 360 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 800))
  })
  await page.route('**/motion.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<body></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'motion.html')
  const { scores, pics } = await page.evaluate(async (preview) => {
    const { runtime } = await import('/src/runtime.ts')
    const { createSprunki, band, cast } = await import('/src/characters/index.ts')
    const T = await import('/node_modules/three/build/three.module.js')
    const { renderer, scene, camera } = runtime(document.body)
    scene.background = new T.Color('#73cdef')
    const key = new T.DirectionalLight('#fff1da', 2.05)
    key.position.set(-4, 8, 5)
    scene.add(key, new T.HemisphereLight('#fffaff', '#ffe9e1', 1.64))
    const w = 1000,
      h = 360
    camera.fov = 16
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const gl = renderer.getContext()
    const targets = [T.UnsignedIntType, T.UnsignedShortType].map((type) => {
      const rt = new T.WebGLRenderTarget(w, h, {
        depthTexture: new T.DepthTexture(w, h, type),
        colorSpace: T.SRGBColorSpace,
      })
      const pixels = new Uint8Array(w * h * 4)
      let checked = false
      return () => {
        renderer.setRenderTarget(rt)
        if (!checked) {
          const expected = type === T.UnsignedShortType ? 16 : 24
          if (gl.getParameter(gl.DEPTH_BITS) !== expected)
            throw Error('Expected ' + expected + '-bit depth')
          checked = true
        }
        renderer.render(scene, camera)
        renderer.readRenderTargetPixels(rt, 0, 0, w, h, pixels)
        return pixels
      }
    })
    const scores = [],
      pics = []
    for (const phase of [1, 2]) {
      const roster = phase === 1 ? cast : band
      for (let start = 0; start < roster.length; start += 4) {
        const lineup = roster.slice(start, start + 4).map(({ id }, i) => {
          const performer = createSprunki(id, phase)
          performer.animate(-1, 0, true)
          const bounds = new T.Box3().setFromObject(performer.root, true)
          const size = bounds.getSize(new T.Vector3())
          if (!(
            size.x > 0.23 &&
            size.x < 0.68 &&
            size.y > 0.42 &&
            size.y < 1.06 &&
            size.z > 0.16 &&
            size.z < 0.75 &&
            bounds.min.y >= -0.12
          ))
            throw Error(id + ' Phase ' + phase + ' costume out of scale ' + size.toArray())
          performer.root.position.set((i - 1.5) * 0.565, 1.441, -2.45)
          performer.root.scale.setScalar(0.93)
          scene.add(performer.root)
          return performer
        })
        let total = 0,
          worst = 0
        for (let j = 0; j < 6; j++) {
          lineup.forEach((a) => a.animate(j * 0.313, 0.5 + 0.5 * Math.cos(2 * j), true))
          for (const offset of [-0.032, 0.032]) {
            camera.position.set(
              (j - 2) * 0.09 + offset,
              2.83 + 0.07 * Math.sin(j),
              0.53 + 0.09 * Math.cos(j),
            )
            camera.lookAt(0, 1.79, -2.45)
            const [reference, low] = targets.map((draw) => draw())
            let bad = 0,
              painted = 0
            for (let i = 0; i < low.length; i += 4) {
              if (
                reference[i] !== reference[0] ||
                reference[i + 1] !== reference[1] ||
                reference[i + 2] !== reference[2]
              )
                painted++
              if (
                Math.max(
                  Math.abs(reference[i] - low[i]),
                  Math.abs(reference[i + 1] - low[i + 1]),
                  Math.abs(reference[i + 2] - low[i + 2]),
                ) > 50
              )
                bad++
            }
            if (painted < 20000) throw Error('Missing performers in the frame')
            total += bad
            worst = Math.max(bad, worst)
            if (preview && j === 1 && offset < 0) {
              const c = document.createElement('canvas')
              c.width = w
              c.height = h * 2
              const ctx = c.getContext('2d')
              for (const [k, img] of [reference, low].entries()) {
                const frame = ctx.createImageData(w, h)
                for (let y = 0; y < h; y++)
                  frame.data.set(img.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4)
                ctx.putImageData(frame, 0, h * k)
              }
              pics.push([phase + '-' + start, c.toDataURL()])
            }
          }
        }
        scores.push({ phase, start, total, worst })
        lineup.forEach((a) => scene.remove(a.root))
      }
    }
    // Compare the idle costume landmarks in the rendered image, including the
    // air above Oren's forehead and the CRT face before the first lyric.
    const oren = createSprunki('oren')
    const computer = createSprunki('computer')
    oren.root.position.x = -0.32
    computer.root.position.x = 0.32
    for (const rig of [oren, computer]) {
      rig.animate(-1, 0, true)
      rig.head.rotation.x = 0
      scene.add(rig.root)
    }
    camera.position.set(0, 0.4, 3)
    camera.lookAt(0, 0.4, 0)
    let pixels = targets[0]()
    function colour(rig, x, y, z) {
      const pt = rig.head.localToWorld(new T.Vector3(x, y, z)).project(camera)
      const offset = 4 * (Math.floor(((pt.x + 1) * w) / 2) + w * Math.floor(((pt.y + 1) * h) / 2))
      return pixels.slice(offset, offset + 3)
    }
    for (const side of [-1, 1]) {
      const [r, g, b] = colour(oren, side * 0.201, 0, 0.087)
      if (!(r > g && g > b && g > 110)) throw Error('Missing peach headphone pad')
      if (colour(computer, side * 0.048, 0.025, 0.089).some((v) => v < 235))
        throw Error('Missing white computer eye')
    }
    const [red, green] = colour(oren, 0, 0.272, 0.034)
    if (red < 190 || green < 116 || colour(oren, 0, 0.23, 0)[2] < 235)
      throw Error('Missing raised peach headband')
    if (colour(computer, 0, -0.043, 0.089).some((v) => v < 235)) throw Error('Missing computer smile')
    // Check the live command puppet as well as the music-stage rig.
    scene.remove(oren.root, computer.root)
    const { createPerformer } = await import('/src/characters/actions/index.ts')
    const puppet = createPerformer(scene, 'oren')
    const head = puppet.anchor.getObjectByName('oren-head')
    for (const action of ['', 'speak']) {
      puppet.sample(action, 0.7, 0.7, -0.106)
      pixels = targets[0]()
      for (const x of [-0.201, 0, 0.201]) {
        const [r, g, b] = x === 0 ? colour({ head }, 0, 0.272, 0.034) : colour({ head }, x, 0, 0.087)
        if (!(r > g && g > b && g > 110))
          throw Error('Missing light orange headphones in Simon Says ' + action)
      }
    }
    renderer.setRenderTarget(null)
    renderer.dispose()
    return { scores, pics }
  }, !!process.env.ARCADE_PREVIEW)
  assert.deepEqual(errors, [])
  assert.equal(scores.length, 10)
  console.table(scores)
  // Allow small changes at genuine intersections, not bands across a face.
  // Previously the worst Phase 1 view had over 5,000 high-contrast changes.
  for (const score of scores)
    assert.ok(score.worst < 550, 'Unstable surface in ' + JSON.stringify(score))
  for (const phase of [1, 2]) {
    const changes = scores.filter((s) => s.phase === phase).reduce((sum, s) => sum + s.total, 0)
    assert.ok(changes < 20000, 'Depth precision changed ' + changes + ' pixels in phase ' + phase)
  }
  for (const [name, data] of pics)
    writeFileSync(
      process.env.ARCADE_PREVIEW + '/sweep-' + name + '.png',
      Buffer.from(data.split(',')[1], 'base64'),
    )
} finally {
  await browser.close()
  await server.close()
}
