import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const server = await createServer({ server: { host: '127.0.0.1', port: 5296 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.route('**/room.html', (r) =>
    // Vite normally injects this client (including target flags) into index.html.
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><script type="module" src="/@vite/client"></script><body></body>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'room.html')
  const { shots, summary } = await page.evaluate(async (preview) => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { house } = await import('/src/arcade/city-house.ts')
    const { town } = await import('/src/arcade/town.mjs')
    const model = town()
    const startingMoney = model.money
    const rolls = [0.01, 0.6, 0.25]
    const { resources } = await import('/src/characters/resources.ts')
    const scene = new T.Scene()
    const sun = new T.DirectionalLight('#fff7dc', 2.03)
    sun.position.set(-4, 9, 5)
    scene.add(sun, new T.HemisphereLight('#fff', '#fee1ee', 1.95))
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setSize(1120, 630)
    const sounds = [],
      shots = {}
    let left = false,
      bakeryVisits = 0
    const home = house(
      scene,
      (...args) => sounds.push(args),
      () => {
        left = true
      },
      () => model.tidyReward(rolls.shift()),
      () => bakeryVisits++,
      { slot: 0, buy: model.buyCupcake, sell: model.sellCupcake, crunch() {} },
    )
    const start = (n = 2, kind = 'home') =>
      home.start(
        [0, 2, 4].slice(0, n).map((i) => {
          const pack = resources('sprunki')
          const body = pack.figure(i)
          Object.assign(body.userData, { card: pack.cards[i], pack: 'sprunki', address: 1 })
          return body
        }),
        n,
        kind,
      )
    const get = (name) => home.room.getObjectByName(name)
    const tick = (count = 1) => {
      for (let i = 0; i < count; i++) home.update(1 / 60, { x: 0, z: 0 }, (time += 1 / 60))
    }
    let time = 0
    const check = (pass, msg) => {
      if (!pass) throw Error(msg + ' ' + home.status())
    }
    const aim = (at, down = true, origin = home.camera(16 / 9, false).eye) =>
      home.point(new T.Ray(origin, at.clone().sub(origin).normalize()), down)
    const vec = (x, y, z) => new T.Vector3(x, y, z)
    function shot(id, eye, look) {
      const view = home.camera(16 / 9, false)
      const camera = new T.PerspectiveCamera(view.fov, 16 / 9, 0.03, 80)
      camera.position.copy(eye || view.eye)
      camera.lookAt(look || view.look)
      renderer.render(scene, camera)
      if (!preview) return
      shots[id] = renderer.domElement.toDataURL('image/png').split(',')[1]
    }
    start()
    home.camera(16 / 9, false)
    tick()
    if (preview) await new Promise((r) => setTimeout(r, 360))
    check(get('Family portrait'), 'home portrait')
    check(!get('Shake me!') && get('Star rattle').position.x > 2, 'clear play mat')
    const belongings = () =>
      get('home')
        .children.filter((g) => g.visible)
        .map((g) => g.name)
    check(
      belongings().includes('Stereo') && belongings().includes('Wind-up robot'),
      'personal belongings',
    )
    shot('home')
    shot('kitchen', vec(0.4, 1.63, 0.45), vec(-3.45, 1.3, 0.4))
    shot('bath', vec(-0.12, 1.62, 0.33), vec(2.79, 1.07, 2.75))
    shot('living', vec(0, 1.52, 0.27), vec(-2.29, 1.02, 2.77))
    const ball = get('home').children.find((g) => g.name === 'Ball' && g.position.x === 0)
    const homePos = ball.position.clone()
    aim(homePos.clone().add(vec(0, 0.25, 0)))
    check(home.status().startsWith('Release to throw'), 'ball pickup')
    aim(vec(1.32, 1.05, 1.1), false)
    const before = ball.position.clone()
    tick(40)
    check(ball.position.distanceTo(before) < 0.001, 'stationary cursor drift')
    home.release()
    tick(560)
    check(ball.position.distanceTo(homePos) < 0.001, 'residents should put a thrown toy back')
    check(model.money === startingMoney, 'automatic clean-up should not pay')
    const books = get('home').children.filter((g) => g.name === 'Book')
    check(books.length === 12, 'book count')
    start(3)
    const book = books[3],
      shelf = book.position.clone()
    const from = vec(1.7, 1.62, 0)
    home.camera(1.55, true)
    aim(shelf.clone().add(vec(0, 0.23, 0)), true, from)
    check(book.position.equals(shelf), 'pickup begins on the shelf')
    tick(4)
    check(book.position.distanceTo(shelf) > 0.03 && book.position.distanceTo(from) > 0.25, 'book in flight')
    tick(12)
    check(book.position.distanceTo(from) < 0.22 && book.scale.x < 1, 'book fits the tracked hand')
    // Move the controller over clear floor, away from the toys underneath the shelf.
    aim(vec(0.61, 1.2, -1.36), false, vec(0.7, 1.45, -0.54))
    home.release()
    tick(105)
    aim(book.position.clone().add(vec(0, 0.24, 0)), true, from)
    const ghost = get('Tidy outline')
    check(
      ghost.visible && ghost.position.distanceTo(shelf) < 0.001,
      'ghost on shelf ' +
        ghost.position.toArray() +
        ' book ' +
        book.position.toArray() +
        ' shelf ' +
        shelf.toArray(),
    )
    const arrow = get('Tidy arrow')
    const sight = vec(0, 1.55, 0)
    shot('arrow', sight, vec(0, 1.55, -1))
    check(
      arrow.material.opacity === 1 && Math.cos(arrow.material.rotation) > 0.95,
      'point right to shelf',
    )
    shot('behind', sight, vec(-1, 1.55, 0))
    check(
      arrow.material.opacity === 1 && Math.abs(Math.cos(arrow.material.rotation)) > 0.99,
      'turn around',
    )
    shot('outline', vec(0.66, 1.68, 0.1), vec(3.6, 1.46, 0.1))
    check(arrow.material.opacity === 0, 'hide guide when the outline is in view')
    aim(shelf.clone().add(vec(0, 0.23, 0)), false, from)
    check(book.position.distanceTo(shelf) < 0.001 && book.scale.x === 1, 'book snapped to shelf')
    aim(shelf.clone().add(vec(0, 0.23, 0.25)), false, from)
    check(book.position.equals(shelf), 'small aim wobble keeps the book snapped')
    const notesBefore = sounds.length
    home.release()
    home.release()
    tick(14)
    check(model.money === startingMoney + 3 && home.status().includes('+$3'), 'one bonus on release')
    check(
      !arrow.visible && !ghost.visible && get('Tidy stars').visible && sounds.length > 0,
      'tidy celebration',
    )
    const family = [0, 1, 2].map((i) => get('House resident ' + i))
    check(
      family.every((g) => g.position.y > 0.3 && g.children.some((m) => m.isSprite && m.visible)),
      'family jumps and says thanks',
    )
    shot('thanks', vec(-0.14, 1.52, 2.53), vec(1.1, 1.21, -0.56))
    tick(100)
    check(sounds.length - notesBefore === 5, 'bonus fanfare')
    start(3)
    const people = family.map((g) => g.position.clone())
    tick(318)
    check(
      family.every((g, i) => g.position.distanceTo(people[i]) > 0.5),
      'daily routines',
    )
    start()
    const shaker = get('Star rattle')
    const toy = shaker.children[0]
    const handle = shaker.position.clone().add(vec(0, 0.17, 0))
    const close = vec(1.49, 0.89, 1.71)
    const center = shaker.position.clone().add(vec(0, 0.35, 0))
    shot('rattle', close, center)
    aim(handle, false)
    tick(16)
    const tilt = toy.rotation.z
    shot('shake', close, center)
    tick(11)
    check(tilt * toy.rotation.z < 0 && books.every((b) => b.position.x > 3.67), 'safe shake preview')
    aim(vec(0, 1, 0), false)
    check(toy.rotation.z === 0 && !get('Tidy outline').visible, 'leaving rattle ends preview')
    const controller = home.camera(1, true).eye.add(vec(0.22, -0.35, -0.37))
    for (let i = 0; i < 82; i++) {
      aim(handle, false, controller)
      tick()
      if (i === 14) check(Math.abs(toy.rotation.z) > 0.04, 'controller hover shakes rattle')
    }
    check(Math.abs(toy.rotation.z) < 0.001, 'parked pointer stops shaking')
    aim(shaker.position.clone().add(vec(0, 0.46, 0)))
    check(home.status().startsWith('Shake'), 'rattle picked')
    for (const x of [1, -1, 1, -1, 1]) aim(vec(x, 1, 1.1), false)
    home.release()
    tick(28)
    check(
      books.every((g) => g.position.x < 3.18),
      'books scattered ' + books.map((b) => b.position.x),
    )
    shot('mess')
    tick(125)
    shot('scattered')
    tick(60 * 180)
    check(
      books.every((g) => g.position.x > 3.67),
      'residents clean after shaking',
    )
    start()
    const shower = get('Shower')
    aim(shower.position, true, vec(1.96, 1.52, 1.64))
    home.pan(0.16, 0)
    home.release()
    check(!shower.visible, 'dragging past shower')
    aim(shower.position, true, vec(1.96, 1.52, 1.64))
    home.release()
    check(shower.visible, 'tapping shower')
    tick(320)
    check(!shower.visible, 'shower turns off')
    const houseRoom = get('home')
    for (const kind of ['shop', 'office']) {
      start(2, kind)
      tick(12)
      check(!get('home') && get(kind) && home.room.children.length === 1, 'single active room')
      check(get('Team portrait'), 'workplace portrait')
      if (preview) await new Promise((r) => setTimeout(r, 360))
      shot(kind)
      const sign = get('Help wanted sign')
      check(!!sign === (kind === 'shop'), 'only the bakery offers a decorating job')
      if (sign) {
        for (const aspect of [390 / 844, 16 / 9]) {
          const before = home.camera(aspect, false)
          aim(sign.position, true, before.eye)
          // A slow swipe made of tiny deltas must not tap the sign.
          for (let i = 0; i < 20; i++) home.pan(0.005, 0, 0.5 + i * 0.005, 0.5)
          check(home.camera(aspect, false).look.x < before.look.x, 'drag right turns left')
          home.pan(-0.1, 0, 0.6, 0.5)
          home.release()
          check(home.camera(aspect, false).look.distanceTo(before.look) < 1e-6, 'drag back restores direction')
          check(bakeryVisits === 0, 'drag past the sign without starting work')
        }
        aim(sign.position)
        home.release()
        check(bakeryVisits === 1, 'tapping the bakery sign')
      }
      const device = kind === 'shop' ? 'Oven' : 'Computer'
      tick(214)
      check(get(device).visible, 'staff using ' + device)
      shot(kind + '-at-work')
      const object = get(kind === 'shop' ? 'Jam' : 'Folder')
      const origin = object.position.clone()
      const from = vec(-1.72, 1.38, origin.z)
      const center = object.children[0].geometry.boundingBox.getCenter(vec()).add(origin)
      aim(center, true, from)
      aim(vec(-1, 1.12, 1.9), false, from)
      check(get('Tidy outline').visible && object.position.distanceTo(origin) > 0.3, kind + ' pickup')
      aim(center, false, from)
      const beforePayment = model.money
      const beforeNotes = sounds.length
      home.release()
      tick(14)
      check(model.money === beforePayment + (kind === 'shop' ? 1 : 2), 'workplace payout')
      check(sounds.length - beforeNotes === 2, 'regular chime')
      check(object.position.distanceTo(origin) < 0.001 && get('Tidy stars').visible, kind + ' tidy')
      tick(80)
      const at = get('Star rattle').position.clone()
      aim(at.clone().add(vec(0, 0.54, 0)))
      check(home.status().startsWith('Shake'), kind + ' rattle')
      for (const x of [1, -1, 1, -1, 1]) aim(vec(x, 1, 1.1), false)
      check(home.status().includes('mess'), kind + ' scatter')
      home.release()
      tick(30)
      shot(kind + '-mess')
    }
    start(2, 'shop')
    tick(2)
    const beforeShop = model.money
    const drawer = get('Cash drawer')
    check(get('Shop cupcake 2') && !get('Shop cupcake 3'), 'three plates')
    aim(vec(0.64, 0.95, -0.66))
    home.release()
    tick(24)
    check(drawer.position.z > 0.37 && home.status() === 'Ding!', 'till rings and slides out')
    shot('drawer')
    tick(210)
    check(drawer.position.z < 0.01 && model.money === beforeShop, 'worker closes drawer without charging')
    // Start a fresh visit so the drawer test's elapsed time cannot bring a
    // randomly timed customer sale into the floor cleanup balance checks.
    start(2, 'shop')
    tick(2)
    // Give the release sampler a known flick, independent of renderer speed.
    const clock = performance.now()
    try {
      performance.now = () => clock
      aim(vec(1.25, 0.89, -0.66))
      performance.now = () => clock + 7
      aim(vec(-0.9, 1.52, 0.45), false)
      home.release()
    } finally {
      delete performance.now
    }
    const cake = get('Loose cupcake')
    check(cake.visible && model.money === beforeShop - 2, 'cupcake leaves the counter')
    const { x, y: height } = cake.position
    tick(8)
    check(cake.position.x < x - 0.1 && cake.position.y > height, 'flick sends the cake through the air')
    tick(100)
    check(cake.position.y < height && cake.position.y < 0.1, 'cupcake bounces onto the floor')
    shot('loose')
    aim(cake.position.clone().add(vec(0, 0.18, 0)))
    check(home.status().startsWith('Drag down'), 'grab the dropped cake')
    aim(vec(-2, 1, 2), false)
    home.release()
    check(model.money === beforeShop - 2 && cake.children.length === 1, 'no double charge or duplicate')
    let nearBin = false
    for (let i = 0; i < 540 && cake.visible; i++) {
      tick()
      const p = cake.position
      if (!nearBin && Math.hypot(p.x + 1.95, p.z + 1.5) < 0.35 && p.y > 0.72) {
        nearBin = true
        shot('bin')
      }
    }
    check(nearBin && !cake.visible, 'worker picks up fallen cupcake and drops it into bin')
    start(2, 'shop')
    tick(60 * 15)
    check(get('Bakery customer').visible && get('Customer cupcake').visible, 'visitor leaves with a cake')
    check(model.money === beforeShop, 'one customer paid the cupcake price')
    shot('customer')
    tick(60 * 5)
    check(!get('Bakery customer').visible && drawer.position.z < 0.01, 'customer exits and till closes')
    start()
    aim(vec(0, 1.33, 3.72))
    home.release()
    check(left, 'tap the front door to leave')
    check(town(model.save()).money === startingMoney + 6, 'saved all three earnings')
    check(get('home') === houseRoom && !get('office') && !get('shop'), 'reused home')
    return {
      shots,
      summary:
        'House routines, book pickup, snapping, joy, rattle, automatic cleanup, taps and workplace visits passed',
    }
  }, !!process.env.ARCADE_PREVIEW)
  for (const [id, data] of Object.entries(shots))
    writeFileSync(process.env.ARCADE_PREVIEW + '/house-' + id + '.png', Buffer.from(data, 'base64'))
  console.log(summary)
} finally {
  await browser.close()
  await server.close()
}
