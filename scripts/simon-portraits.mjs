// Use the live costumes, decorations and poses for all three game picker covers.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
const server = await createServer({ server: { host: '127.0.0.1', port: 5195 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.route('**/covers.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'covers.html')
  const images = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { puppet } = await import('/src/arcade/simon-actor.ts')
    const { ball, disk, group, bake } = await import('/src/arcade/common.ts')
    const { commands } = await import('/src/arcade/commands.mjs')
    for (const id of ['oren', 'pinki']) {
      const actor = puppet(new T.Group(), id)
      for (const { name } of commands) {
        for (let tick = 0; tick <= 20; tick++) {
          const p = tick / 20
          actor.pose(1 + p, name, p)
          actor.anchor.updateMatrixWorld(true)
          const bounds = new T.Box3()
          actor.anchor.traverseVisible((m) => {
            if (!m.isMesh) return
            if (m.isInstancedMesh) m.computeBoundingBox()
            bounds.expandByObject(m)
          })
          const { min, max } = bounds
          if (!(
            min.x > -0.86 &&
            max.x < 0.86 &&
            min.y > -0.21 &&
            max.y < 1.57 &&
            min.z > -0.83 &&
            max.z < 0.83
          ))
            throw Error([id, name, p, 'off stage', min.toArray(), max.toArray()].join(' '))
          if (tick === 20 && max.y < 0.65) throw Error(name + ' failed to reassemble')
        }
      }
    }
    const renderer = new T.WebGLRenderer({ antialias: true })
    const scene = new T.Scene()
    const camera = new T.OrthographicCamera(-0.62, 0.62, 1.04, -0.2, 0.01, 9)
    camera.position.set(0, 0.36, 3)
    camera.lookAt(0, 0, 0)
    const light = new T.DirectionalLight('#fff7d8', 2.08)
    light.position.set(-3, 6, 4)
    const fill = new T.HemisphereLight('#fff', '#ffebe5', 1.95)
    const result = {}
    for (const id of ['simon', 'oren', 'pinki']) {
      scene.clear()
      scene.add(light, fill)
      const trio = id === 'simon'
      const w = trio ? 0.58 : 0.62
      renderer.setSize(640, trio ? 736 : 640)
      camera.left = -w
      camera.right = w
      camera.top = trio ? 1.11 : 1.04
      camera.bottom = trio ? -0.224 : -0.2
      camera.updateProjectionMatrix()
      scene.background = new T.Color(trio ? '#9a72ff' : id === 'oren' ? '#ffcb69' : '#ffafde')
      const props = group(scene)
      for (let i = 0; i < 42; i++) {
        const a = i * 2.4,
          rad = 0.412 + (i % 7) * 0.047
        ball(
          props,
          ['#fff7b9', '#60f0d4', '#ff6287'][i % 3],
          Math.sin(a) * rad,
          0.48 + Math.cos(a) * rad,
          -0.91,
          i % 2 ? 0.015 : 0.031,
          0.045,
          0.024,
        ).rotation.z = a
      }
      disk(props, '#442f83', 0, -0.12, 0, 0.82, 0.203)
      disk(props, '#fff2d6', 0, -0.02, 0, 0.827, 0.04)
      bake(props)
      const actor = puppet(scene, id)
      actor.pose(0.55, trio ? 'cheer' : 'wave', trio ? 0.52 : 0.43, false, trio ? 0 : -0.22)
      if (trio) {
        actor.anchor.position.set(0, 0.152, -0.29)
        for (const s of [-1, 1]) {
          const friend = puppet(scene, s < 0 ? 'oren' : 'pinki')
          friend.anchor.position.set(s * 0.32, 0, 0.31)
          friend.anchor.scale.setScalar(0.77)
          friend.pose(0.23, '', 0, true, -s * 0.4)
        }
      }
      renderer.render(scene, camera)
      result[id] = renderer.domElement.toDataURL('image/webp', 0.95).split(',')[1]
    }
    renderer.dispose()
    return result
  })
  console.log('Both performers stayed on stage and reassembled after every command')
  if (!process.argv.includes('--check'))
    for (const [id, data] of Object.entries(images))
      await writeFile('public/covers/' + id + '.webp', Buffer.from(data, 'base64'))
} finally {
  await browser.close()
  await server.close()
}
