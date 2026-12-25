// The arcade covers that feature Sprunkis. Render the shared models with
// the game lights and keep portraits independent of any player's save.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'

const server = await createServer({
  server: { host: '127.0.0.1', port: 5197 },
  plugins: [{
    name: 'cover-page',
    configureServer(server) {
      server.middlewares.use('/arcade-covers.html', (_, res) => {
        res.setHeader('Content-Type', 'text/html')
        res.end('<!doctype html><link rel="icon" href="data:,"><body></body>')
      })
    },
  }],
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await page.goto(server.resolvedUrls.local[0] + 'arcade-covers.html')
  const images = await page.evaluate(async () => {
    await import('/@vite/client')
    const T = await import('/node_modules/three/build/three.module.js')
    const { createSprunki, createHero } = await import('/src/characters/index.ts')
    const { ball, box, pine, note } = await import('/src/arcade/common.ts')
    const { city } = await import('/src/arcade/city.ts')
    const { resources } = await import('/src/characters/resources.ts')
    const { town, index } = await import('/src/arcade/town.mjs')
    const renderer = new T.WebGLRenderer({ antialias: true })
    const { renderCover } = await import('/src/characters/cover.ts')
    const { deluxe, deluxeFigure, prepareDeluxe } = await import('/src/characters/deluxe.ts')
    await prepareDeluxe()
    renderer.setSize(600, 240)
    const bodies = [3, 2, 17, 44, 8].map((i) => {
      const rig = deluxeFigure(deluxe[i], false)
      rig.animate(0.1, 0, true)
      return rig.root
    })
    renderCover(renderer, bodies, '#bd9aff')
    const oc = renderer.domElement.toDataURL('image/webp', 0.82)
    renderer.setSize(540, 800)
    const scene = new T.Scene()
    const cam = new T.OrthographicCamera(-0.54, 0.54, 1.36, -0.24, 0.01, 32)
    cam.position.z = 6
    const sun = new T.DirectionalLight('#fff7d8', 2.1)
    sun.position.set(-3, 6, 4)
    const fill = new T.HemisphereLight('#fffaff', '#ffedd7', 2)
    function friend(id, x, y, size, turn) {
      const actor = createSprunki(id)
      actor.animate(-1, 0, true, { talking: false, kiss: 0, mouth: 'grin' })
      actor.head.rotation.x = 0
      actor.root.position.set(x, y, 0)
      actor.root.rotation.set(0, turn, -turn * 0.29)
      actor.root.scale.setScalar(size)
      scene.add(actor.root)
    }
    function capture() {
      renderer.render(scene, cam)
      return renderer.domElement.toDataURL('image/webp', 0.94)
    }
    scene.background = new T.Color('#66ceff')
    scene.add(sun, fill)
    for (const s of [-1, 1]) {
      ball(scene, s === 1 ? '#43c5a5' : '#74dfa0', s * 0.5, 0.0, -2, 0.82, s === 1 ? 0.51 : 0.64, 0.36)
      pine(scene, s * 0.536, 0, -1, 0.275)
      for (const j of [-1, 0, 1])
        ball(scene, '#fffff3', 0.42 * s + 0.13 * j, 1.12 + s * 0.07, -2, 0.165, j ? 0.06 : 0.106, 0.1)
      box(scene, '#b76849', s * 0.41, -0.22, 0, 0.69, 0.35, 0.64)
      box(scene, '#6cb342', s * 0.41, -0.084, 0, 0.72, 0.092, 0.69)
      box(scene, '#a2e454', s * 0.41, -0.025, 0, 0.73, 0.05, 0.7)
    }
    for (let i = -1; i <= 1; i++) note(scene, '#ffb100', i * 0.25, 1.12 - 0.12 * i * i, -0.52, 0.36)
    const e = createHero('E')
    e.animate(0.57, 1, true, false)
    e.root.position.set(-0.227, 0.154, 0)
    e.root.rotation.set(0.09, 0.43, -0.09)
    scene.add(e.root)
    friend('oren', 0.298, 0.012, 0.7, -0.28)
    const hop = capture()
    scene.clear()
    scene.background = new T.Color('#77d9ff')
    scene.add(sun, fill)
    const saved = town().save()
    for (const [x, y, type] of [
      [6, 4, 'wheel'],
      [7, 4, 'home'],
      [6, 6, 'pond'],
      [5, 6, 'carousel'],
      [7, 6, 'observatory'],
      [5, 3, 'home'],
      [7, 3, 'park'],
      [8, 5, 'road'],
    ])
      saved.plots[index(x, y)] = { type, progress: 1 }
    // Frame the actual engine and both coaches between the park and foreground pair.
    for (let x = 1; x <= 11; x++) saved.plots[index(x, 7)] = { type: 'track', progress: 0 }
    saved.units = [
      { kind: 'track', at: index(7, 7) },
      { kind: 'road', at: index(7, 5) },
    ]
    const book = { city: () => ({ load: () => saved, save: () => true }), current: { cityNames: false } }
    const map = city({ pack: resources('sprunki'), book, sound() {} }, { expand() {} })
    map.update(0.016, { x: 0, z: 0 })
    const townView = new T.Group()
    townView.add(map.world)
    townView.rotation.x = 0.79
    townView.position.set(-0.022, 0.79, -3)
    map.world.rotation.y = -0.16
    townView.scale.setScalar(0.265)
    scene.add(townView)
    friend('oren', -0.226, -0.28, 1.01, 0.2)
    friend('pinki', 0.295, -0.27, 0.815, -0.27)
    const cityCover = capture()
    scene.clear()
    scene.background = new T.Color('#292054')
    scene.add(sun, fill)
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.094
      const h = 0.17 + 0.19 * Math.abs(Math.sin(i * 1.4))
      box(scene, i % 2 ? '#70349f' : '#834cb8', x, 0.43 + h / 2, -1, 0.081, h, 0.09)
      box(scene, i % 2 ? '#51e0ff' : '#ff6baf', x, 0.46 + h, -1, 0.081, 0.051, 0.09)
    }
    friend('pinki', -0.308, 0.586, 0.985, 0.13)
    friend('simon', 0.293, 0.555, 1.085, -0.13)
    const j = createHero('J')
    j.animate(0.56, 0.7, true, false)
    j.root.position.set(-0.016, -0.176, 0.71)
    j.root.rotation.y = -0.12
    j.root.scale.setScalar(1.28)
    scene.add(j.root)
    const blaster = capture()
    scene.clear()
    scene.background = new T.Color('#7fe1ff')
    scene.add(sun, fill)
    const { carriage } = await import('/src/arcade/rail-car.ts')
    const train = new T.Group()
    carriage(train, 0)(0, true, '#147dc5', 'express', true, 'Central')
    train.rotation.y = Math.PI + 0.44
    train.scale.setScalar(0.246)
    train.position.set(0.48, 0.36, 0)
    scene.add(train)
    for (const s of [-1, 1]) {
      ball(scene, '#6bca74', s * 0.46, 0.23, -2, 0.86, 0.76, 0.7)
      pine(scene, s * 0.45, 0.35, -1, 0.57)
      for (let i = -1; i <= 1; i++)
        ball(scene, '#fffee9', 0.38 * s + i * 0.1, 1.21 - 0.04 * s, -3, 0.12, i ? 0.058 : 0.096, 0.1)
    }
    box(scene, '#56836e', 0, 0, -1.65, 1.4, 0.69, 0.5)
    friend('simon', -0.274, -0.22, 1.08, 0.23)
    friend('oren', 0.256, -0.17, 0.93, -0.32)
    const rail = capture()

    scene.clear()
    scene.add(sun, fill)
    scene.background = new T.Color('#9183ed')
    const { crown } = await import('/src/arcade/chess-costumes.ts')
    for (let i = -4; i <= 4; i++) {
      for (let j = 0; j <= 6; j++)
        box(scene, (i+j)%2 ? '#507c99' : '#fff6dc', i*0.26, -0.25 + j*0.15, -1, 0.26, 0.15, 0.1)
    }
    for (const [id,x,y,a] of [['oren', -0.235, 0.13, 0.18], ['pinki', 0.232, -0.068, -0.18]]) {
      friend(id, x, y, 1.32, a)
      const body = scene.children.at(-1)
      crown(body, id === 'oren')
    }
    const chess = capture()
    renderer.dispose()
    return { chess, hop, city: cityCover, blaster, rail, 'oc-deluxe': oc }
  })
  if (errors.length) throw Error(errors.join('\n'))
  for (const [name, image] of Object.entries(images)) {
    if (process.argv.includes('--chess-only') && name !== 'chess') continue
    if (process.argv.includes('--oc-only') && name !== 'oc-deluxe') continue
    if (process.argv.includes('--rail-only') && name !== 'rail') continue
    if (process.argv.includes('--city-only') && name !== 'city') continue
    await writeFile('public/covers/' + name + '.webp', Buffer.from(image.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
  await server.close()
}
