import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'

const server = await createServer({ server: { host: '127.0.0.1', port: 5298, strictPort: false } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.route('**/room.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'room.html')
  const shots = await page.evaluate(async (preview) => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { house } = await import('/src/arcade/city-house.ts')
    const { cottage } = await import('/src/arcade/buildings.ts')
    const { floorPlan } = await import('/src/arcade/city-house-plan.ts')
    const { resources } = await import('/src/characters/resources.ts')
    const pack = resources('sprunki')
    const scene = new T.Scene(),
      sounds = [],
      shots = {}
    const home = house(
      scene,
      (...args) => sounds.push(args),
      () => {},
      () => 1,
      () => {},
    )
    const check = (condition, message) => {
      if (!condition) throw Error(message)
    }
    const start = (variant, beds) =>
      home.start(
        [0, 2, 4].slice(0, beds).map((slot) => {
          const model = pack.figure(slot)
          Object.assign(model.userData, { slot, pack: 'sprunki', card: pack.cards[slot] })
          return model
        }),
        beds,
        'home',
        variant,
      )
    const get = (name) => home.room.getObjectByName(name)
    const v = (x, y, z) => new T.Vector3(x, y, z)
    const eye = () => home.camera(16 / 9, false).eye
    const aim = (at, down = true, from = eye()) =>
      home.point(new T.Ray(from, at.clone().sub(from).normalize()), down)
    let time = 0
    const tick = (n, x = 0, z = 0) => {
      for (let i = 0; i < n; i++) home.update(1 / 60, { x, z }, (time += 1 / 60))
    }
    const sun = new T.DirectionalLight('#fff7dc', 2.03)
    sun.position.set(-4, 9, 5)
    scene.add(sun, new T.HemisphereLight('#fff', '#fee1ee', 1.95))
    const renderer = preview ? new T.WebGLRenderer({ antialias: true }) : null
    renderer?.setSize(800, 450)
    const shot = (name, look, from = eye()) => {
      if (!renderer) return
      const cam = new T.PerspectiveCamera(74, 16 / 9, 0.03, 80)
      cam.position.copy(from)
      cam.lookAt(look)
      renderer.render(scene, cam)
      shots[name] = renderer.domElement.toDataURL('image/png').split(',')[1]
    }
    const facades = [cottage(4, false), cottage(2, false), cottage(4, true)]
    check(facades.map((m) => m.name).join() === 'studio,cottage,villa', 'Exterior variants')
    facades.forEach((g, i) => {
      g.position.x = (i - 1) * 1.12
      scene.add(g)
    })
    shot('facades', v(0, 0.44, 0), v(0.5, 1.68, 1.55))
    scene.remove(...facades)
    start(4, 2)
    check(get('Cooker').position.x > -4, 'Starter studio')
    start(2, 2)
    check(get('Cooker').position.x < -6 && get('Family portrait').position.z > -4, 'Two wings')
    start(4, 3)
    check(get('Family portrait').position.z < -7, 'Extended bedroom')
    const plan = floorPlan('villa')
    tick(1)
    shot('family', v(0, 1.02, -2))
    const tap = get('Kitchen tap')
    aim(tap.position, true, v(-3, 1.6, 3))
    home.release()
    check(!tap.visible, 'Cannot switch on the tap through a wall')
    tick(110, 1)
    check(eye().x < 4, 'Bathroom wall collision')
    tick(24, 0, -1)
    tick(36, 1)
    check(eye().x > 5, 'Bathroom doorway')
    shot('bath', v(6.92, 1.3, 2.2))
    tick(84, 0, -1)
    check(eye().z < -1, 'Toilet doorway')
    const flush = get('Toilet')
    aim(flush.position)
    home.release()
    check(flush.visible, 'Flushing toilet in its own room')
    start(4, 3)
    tick(68, 0, -1)
    tick(114, -1)
    check(eye().x < -4.7, 'Kitchen doorway')
    aim(tap.position)
    home.release()
    check(tap.visible, 'Working tap in the kitchen')
    shot('kitchen', v(-6.93, 1.35, -0.48))
    start(4, 3)
    tick(167, 0, -1)
    check(eye().z < -3.6, 'Bedroom doorway')
    shot('bedroom', v(0, 1.2, -7.4))
    start(4, 3)
    tick(5)
    const shaker = get('Star rattle'),
      books = get('home').children.filter((c) => c.name === 'Book')
    const props = [
      ...books,
      get('Rubber duck'),
      get('Soap'),
      get('Frying pan'),
      get('Fruit bowl'),
      get('Pillow'),
    ]
    const origins = props.map((obj) => obj.position.clone())
    sounds.length = 0
    aim(shaker.position.clone().add(v(0, 0.45, 0)))
    for (const x of [1, -1, 1, -1, 1]) aim(v(x, 1, 1.1), false)
    check(home.status().includes('mess') && sounds.length >= 3, 'Audible rattle and scatter')
    home.release()
    const initial = sounds.length
    tick(152)
    check(sounds.length - initial >= 5 && sounds.length - initial < 80, 'Bounded collision sounds')
    const family = [0, 1, 2].map((i) => get('House resident ' + i))
    let cooked = false
    for (let frame = 0; frame < 60 * 300; frame++) {
      tick(1)
      if (get('Cooker').visible) cooked = true
      for (const person of family) {
        const p = person.position
        check(!plan.solid(p.x, p.z), 'Walker crossed wall at ' + p.x + ',' + p.z)
      }
    }
    check(cooked, 'Kitchen accessible to residents')
    props.forEach((obj, i) =>
      check(obj.position.distanceTo(origins[i]) < 0.01, 'Resident cleanup of ' + obj.name),
    )
    return shots
  }, !!process.env.ARCADE_PREVIEW)
  for (const [id, data] of Object.entries(shots))
    writeFileSync(process.env.ARCADE_PREVIEW + '/homes-' + id + '.png', Buffer.from(data, 'base64'))
  console.log(
    'Home growth, separate kitchens, WC, bathroom, bedroom, walls, clatter and cleanup passed',
  )
} finally {
  await browser.close()
  await server.close()
}
