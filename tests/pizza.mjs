import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const server = await createServer({ server: { host: '127.0.0.1', port: 5321, strictPort: false } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/pizza.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0"></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'pizza.html')
  await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { buildBakery } = await import('/src/arcade/bakery.ts')
    const { prepare } = await import('/src/arcade/idle-work.ts')
    const { buildPizza, pizzaSlices } = await import('/src/arcade/pizza.ts')
    const { resources, preparePacks } = await import('/src/characters/resources.ts')
    await preparePacks(2)
    const scene = new T.Scene()
    scene.background = new T.Color('#65c7ff')
    const sun = new T.DirectionalLight('#fff7dc', 2.03)
    sun.position.set(-4, 9, 5)
    scene.add(sun, new T.HemisphereLight('#fff', '#fee1ee', 1.95))
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    document.body.append(renderer.domElement)
    const room = new T.Group()
    let recipe, eye, loaded, pack
    for (const build of [buildBakery, buildPizza]) {
      const parent = new T.Group()
      const unexpected = () => { throw Error('Shop activity before launch') }
      const steps = build(parent, unexpected, unexpected, unexpected, unexpected)
      let checks = 0
      const cancelled = await prepare(steps, () => ++checks < 6)
      if (cancelled || parent.children.length) throw Error('Unfinished counter attached')
    }
    const station = await prepare(buildPizza(
      scene,
      () => {},
      () => {},
      (r) => (recipe = r),
    ), () => true)
    const root = scene.getObjectByName('Pizza counter')
    window.openStation = (key = 'sprunki') => {
      recipe = undefined
      pack = resources(key)
      room.visible = true
      station.start(pack, 0, room)
      if (room.visible || !station.active) throw Error('enter')
    }
    window.frame = (xr = false) => {
      const w = innerWidth,
        h = innerHeight
      const view = station.camera(w / h, xr)
      const camera = new T.PerspectiveCamera(view.fov, w / h, 0.02, 60)
      eye = view.eye
      camera.position.copy(eye)
      camera.lookAt(view.look)
      renderer.setSize(w, h)
      renderer.render(scene, camera)
      if (!xr) {
        root.traverseVisible((node) => {
          if (
            !/^(back|clear|undo|oven|sauce\d|cheese\d|topping\d+|slices\d+|wheel|serve)$/.test(
              node.name,
            )
          )
            return
          const p = node.localToWorld(new T.Vector3(0, 0.139, 0)).project(camera)
          if (Math.abs(p.x) > 0.99 || Math.abs(p.y) > 0.99)
            throw Error(node.name + ' offscreen ' + JSON.stringify(p))
        })
      }
    }
    window.step = (n = 1) => {
      for (let i = 0; i < n; i++) station.update(1 / 60)
      return station.status
    }
    window.hit = (position, down = true, release = true) => {
      const target =
        typeof position === 'string'
          ? root
              .getObjectByName(position)
              .localToWorld(new T.Vector3(0, position === 'wheel' ? 0.244 : 0.141, 0))
          : root.localToWorld(new T.Vector3(position[0], 0.241, position[1]))
      const ray = new T.Ray(eye, target.clone().sub(eye).normalize())
      if (!(station.distance(ray) > 0)) throw Error('No ray distance')
      station.point(ray, down)
      if (release) station.release()
      return station.status
    }
    window.servePizza = (slices) => {
      if (!room.visible || station.active || !recipe || recipe.slices !== slices)
        throw Error('bad serving')
      const wedges = pizzaSlices(recipe, 0.52)
      if (wedges.length !== slices) throw Error('slice count')
      for (const piece of wedges) {
        const geo = piece.children[0].geometry
        const attr = geo.attributes.position
        if (!attr.array.every(Number.isFinite)) throw Error('nonfinite cut')
        for (let i = 0; i < attr.count; i++) {
          if (Math.hypot(attr.getX(i) + piece.position.x, attr.getZ(i) + piece.position.z) > 0.54)
            throw Error('wrong radius')
        }
      }
      return recipe
    }
  })
  async function shot(name) {
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/pizza-' + name + '.png' })
  }
  for (const [width, height, xr, slices] of [
    [1280, 720, false, 32],
    [390, 844, false, 8],
    [1100, 850, true, 4],
    [844, 390, false, 16],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(
      ({ xr }) => {
        openStation(xr ? 'dino' : 'sprunki')
        frame(xr)
        hit('sauce1')
        hit('sauce0')
        hit('cheese1')
        hit('clear')
        hit('undo')
        for (let i = 0; i < 18; i++) {
          const a = 2.39996 * i,
            r = i === 1 ? 0.229 : 0.73 * Math.sqrt(i / 17)
          hit('topping' + i, true, false)
          hit([r * Math.cos(a), r * Math.sin(a)], false)
        }
        step(15)
        frame(xr)
      },
      { xr },
    )
    await shot('prep-' + width)
    await page.evaluate((xr) => {
      hit('oven')
      step(92)
      frame(xr)
    }, xr)
    await shot('baking-' + width)
    await page.evaluate(
      ({ xr, slices }) => {
        step(132)
        hit('slices' + slices)
        frame(xr)
      },
      { xr, slices },
    )
    await shot('ready-' + width)
    await page.evaluate((xr) => {
      hit('wheel', true, false)
      hit([-0.62, 0.2], false)
      step(164)
      frame(xr)
    }, xr)
    await shot('cut-' + width)
    const recipe = await page.evaluate((n) => {
      hit('serve')
      return servePizza(n)
    }, slices)
    assert.equal(recipe.sauce, 0)
    assert.equal(recipe.cheese, 1)
    assert.deepEqual(
      recipe.toppings.map((t) => t[0]),
      Array.from({ length: 18 }, (_, i) => i),
    )
  }
  assert.deepEqual(errors, [])
  console.log(
    'Pizza station passed with 18 toppings, oven, cutter and 4 / 8 / 16 / 32 grabbable slices across desktop, portrait, landscape and XR camera rays',
  )
} finally {
  await browser.close()
  await server.close()
}
