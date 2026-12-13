// Bake the same cel-shaded 3D characters into the picker, including the
// inactive tiles. This keeps 19 extra rigs out of the headset's startup path.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
const server = await createServer({ server: { host: '127.0.0.1', port: 5194 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.route('**/portraits.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'portraits.html')
  const images = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { dinosaur } = await import('/src/characters/dinosaur.ts')
    const { dinosaurs } = await import('/src/characters/dinosaurs.mjs')
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const scene = new T.Scene()
    const camera = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.01, 10)
    camera.position.z = 3
    const rigs = dinosaurs.map((_, i) => dinosaur(i, true))
    function portrait(i, x, y, size, angle, energy) {
      scene.clear()
      const rig = rigs[i]
      rig.animate(0.26, energy, true)
      rig.root.rotation.y = angle
      scene.add(rig.root)
      const bounds = new T.Box3().setFromObject(rig.root, true)
      const width = bounds.max.x - bounds.min.x,
        height = bounds.max.y - bounds.min.y
      const radius = (i === 2 ? 0.59 : 0.52) * Math.max(width, height)
      const cx = (bounds.max.x + bounds.min.x) / 2,
        cy = (bounds.max.y + bounds.min.y) / 2
      Object.assign(camera, {
        left: cx - radius,
        right: cx + radius,
        bottom: cy - radius,
        top: cy + radius,
      })
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
      ctx.drawImage(renderer.domElement, x, y, size, size)
    }
    renderer.setSize(640, 640)
    canvas.width = 1280
    canvas.height = 1024
    for (let i = 0; i < dinosaurs.length; i++)
      portrait(i, (i % 5) * 256, Math.floor(i / 5) * 256, 256, i % 2 ? -0.34 : 0.34, 0.48)
    const sheet = canvas.toDataURL('image/webp', 0.95)
    canvas.width = 1080
    canvas.height = 700
    const sky = ctx.createLinearGradient(0, 0, 0, 700)
    sky.addColorStop(0, '#22cad1')
    sky.addColorStop(0.68, '#fff290')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 1080, 700)
    function oval(x, y, w, h, r, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.ellipse(x, y, w, h, r, 0, 2 * Math.PI)
      ctx.fill()
    }
    oval(790, 180, 130, 130, 0, '#fffaaf')
    for (const x of [0, 1080]) {
      oval(x, 510, 450, 210, 0, '#50bea0')
      for (let i = 0; i < 9; i++) oval(x, 70, 240, 43, (x ? -1 : 1) * (i * 0.34), '#159475')
      for (let i = 0; i < 6; i++) oval(x, 76, 186, 27, (x ? -1 : 1) * (i * 0.36), '#5bd66d')
    }
    oval(540, 757, 1050, 320, 0, '#a7e665')
    for (const x of [218, 535, 878]) oval(x, x === 535 ? 637 : 569, 165, 24, 0, '#69bf59')
    portrait(1, -46, 105, 498, 0.46, 0.35)
    portrait(6, 608, 53, 533, 0.12, 0.4)
    portrait(0, 211, 47, 633, -0.28, 0.73)
    for (const x of [0, 1080])
      for (let i = 0; i < 8; i++)
        oval(x, 723, 225, 53, (x ? -1 : 1) * (-1.4 + i * 0.3), i % 2 ? '#168570' : '#1aa668')
    return [sheet, canvas.toDataURL('image/webp', 0.94)]
  })
  for (const [i, path] of ['public/dinosaurs.webp', 'public/covers/dino.webp'].entries())
    await writeFile(path, Buffer.from(images[i].split(',')[1], 'base64'))
} finally {
  await browser.close()
  await server.close()
}
