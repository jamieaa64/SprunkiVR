import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { questControls, questRuntime } from './quest-controls.mjs'
const server = await createServer({ server: { host: '127.0.0.1', port: 5297, hmr: false } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true })
  const errors = []
  page.setDefaultTimeout(8000)
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('Shader Error')) errors.push(m.text())
  })
  page.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  await page.addInitScript({ content: questRuntime })
  const shot = async (name) => {
    await page.waitForTimeout(275)
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/bakery-' + name + '.png' })
  }
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { toyVoice } = await import('/src/characters/actions/greeting.ts')
    const ctx = new OfflineAudioContext(1, 44100, 22050)
    const voice = toyVoice(ctx, 'helloOnly', 1)
    if (
      voice.duration > 1.1 ||
      voice.duration < 1 ||
      !voice.getChannelData(0).some((v) => v > 0.05)
    )
      throw Error('Single hello greeting')
    const { pastry } = await import('/src/arcade/bakery-icing.ts')
    const { candy, sweets } = await import('/src/arcade/bakery-art.ts')
    const cake = pastry(
      new T.Group(),
      sweets.map((_, i) => candy(i)),
    )
    const surface = cake.root.getObjectByName('Piped icing')
    const { position, color } = surface.geometry.attributes
    const mid = (color.count - 1) / 2
    function check(ok, message) {
      if (!ok) throw Error(message)
    }
    const red = { colour: 3, radius: 0.13, topping: -1 }
    for (const shape of [-1, 0, 1, 2, 3]) {
      cake.reset(shape)
      const y = cake.height(0, 0)
      check(!cake.paint(0.93, 0.95, red) && !cake.decorated, 'cutout mask')
      check(shape !== 1 || cake.height(0, -0.79) < 0, 'heart notch')
      for (let i = 0; i < color.count; i++)
        check(color.getX(i) > 0.57, 'golden crumb colour must not wrap')
      cake.paint(-0.42, 0, red)
      cake.paint(0.42, 0, red)
      cake.stop()
      cake.flush()
      const first = cake.height(0, 0)
      check(
        first > y && position.getY(mid) > y && color.getX(mid) > color.getZ(mid),
        'first icing layer',
      )
      for (let i = -18; i <= 18; i++)
        check(position.getY(mid + i) > y + 0.04, 'continuous piping between sparse points')
      cake.paint(0, -0.31, { ...red, colour: 7 })
      cake.paint(0, 0.31, { ...red, colour: 7 })
      cake.stop()
      cake.flush()
      check(
        position.getY(mid) > first && color.getZ(mid) > color.getX(mid),
        'second colour sits on top',
      )
      const down = new T.Ray(new T.Vector3(0, 2, 0), new T.Vector3(0, -1, 0))
      check(Math.abs(cake.hit(down).y - position.getY(mid)) < 0.002, 'ray hits raised icing')
      cake.paint(0, 0, { ...red, topping: 1 })
      cake.stop()
      const topping = cake.root.getObjectByName('Toppings').children[0]
      check(
        topping.children[0].isMesh && Math.abs(topping.position.y - position.getY(mid)) < 0.001,
        'topping sits on surface',
      )
      {
        const special = pastry(
          new T.Group(),
          sweets.map((_, i) => candy(i)),
        )
        const saved = cake.recipe()
        check(special.restore(saved) && special.recipe() === saved, 'round trip decorated treat')
        check(special.shape === shape, 'restore the original cutter shape')
        for (const invalid of [null, -2, 2.5, 4]) {
          check(!special.restore(JSON.stringify([JSON.parse(saved)[0], [], invalid])), 'bad shape')
          check(special.recipe() === saved, 'invalid recipe leaves previous design intact')
        }
        check(!special.restore('invalid') && !special.restore('[null,[]]'), 'invalid local recipe')
        check(
          !special.restore(JSON.stringify([JSON.parse(saved)[0], [[99, 0, 0, 0]]])),
          'unknown topping',
        )
      }
      cake.revert()
      check(!topping.parent, 'undo removes just the topping')
      cake.revert()
      check(cake.height(0, 0) === first && color.getX(mid) > color.getZ(mid), 'undo uncovers red')
      cake.revert()
      check(!cake.decorated && cake.height(0, 0) === y, 'undo uncovers bare pastry')
    }
    const tray = cake.root.getObjectByName('Toppings')
    cake.reset(-1)
    const bare = cake.height(0, 0)
    cake.paint(0, -0.83, red)
    cake.paint(0, 0, red)
    cake.stop()
    cake.paint(0, 0, { ...red, colour: 7 })
    cake.stop()
    const thickness = cake.height(0, 0) - bare
    const blue = color.getZ(mid)
    // The first cherry is in the notch of the heart, the second on the crossing.
    cake.paint(0, -0.83, { ...red, topping: 1 })
    cake.paint(0, 0, { ...red, topping: 1 })
    cake.stop()
    const original = cake.recipe()
    const kept = tray.children[1]
    cake.reshape(1)
    check(tray.children.length === 1 && tray.children[0] === kept, 'cut only the outside cherry')
    check(kept.position.y === cake.height(0, 0), 'retained cherry follows the icing down')
    check(Math.abs(kept.position.y - 0.31 - thickness) < 1e-6, 'cut keeps both icing layers')
    check(color.getZ(mid) === blue && blue > color.getX(mid), 'cut keeps the top colour')
    cake.reshape(0)
    check(cake.height(0, -0.83) === cake.height(0.6, 0), 'removed icing stays gone')
    check(tray.children.length === 1, 'recutting cannot resurrect decorations')
    cake.revert()
    check(cake.shape === 1 && cake.height(0, -0.83) < 0, 'undo restores the heart')
    cake.revert()
    check(cake.shape === -1 && cake.recipe() === original, 'undo restores exact decorated cupcake')
    cake.revert()
    check(!tray.children.length, 'undo history before the cut still works')
    cake.reset(0)
    cake.paint(0, -0.83, { ...red, radius: 0.065 })
    cake.stop()
    cake.reshape(1)
    check(!cake.decorated, 'a cut that removes all icing leaves a plain biscuit')

    const { displayCase } = await import('/src/arcade/bakery-display.ts')
    const recipes = [1, 2, 3, 4, 5].map((topping) => {
      cake.reset(topping === 3 ? 1 : topping === 5 ? 2 : -1)
      cake.paint(0, 0, { ...red, colour: topping })
      cake.stop()
      cake.paint(0, 0, { ...red, topping })
      return cake.recipe()
    })
    const lineup = (shelf) =>
      shelf.stock
        .map((item) => item.getObjectByName('Toppings')?.children[0].userData.sweet ?? 0)
        .join(',')
    localStorage.setItem('sprunkivr.bakery.1.1', recipes[0])
    const shelf = displayCase(new T.Group(), 1)
    check(lineup(shelf) === '1,0,0', 'previous special carries forward with two house flavours')
    shelf.display(recipes[1])
    check(lineup(shelf) === '2,1,0', 'fill the counter newest first')
    for (const data of recipes.slice(2)) shelf.display(data)
    shelf.display('invalid')
    check(lineup(shelf) === '5,4,3', 'newest treat replaces just the oldest')
    const shapes = (shelf) => shelf.stock.map((item) => item.userData.shape).join(',')
    check(shapes(shelf) === '2,-1,1', 'star biscuit, cupcake and heart biscuit')
    check(
      localStorage.getItem('sprunkivr.bakery.2.1') === JSON.stringify(recipes.slice(-3).reverse()),
      'exact recipes persist',
    )
    const reloaded = displayCase(new T.Group(), 1)
    check(lineup(reloaded) === '5,4,3' && shapes(reloaded) === '2,-1,1', 'reload in the same order')
    check(lineup(displayCase(new T.Group(), 2)) === '0,0,0', 'separate shelf per profile')
  })
  await page.click('#other')
  await page.click('#city')
  await page.waitForSelector('#tool-auto')
  const enterShop = async () => {
    await page.mouse.move(590, 306)
    await page.mouse.down()
    await page.waitForSelector('#tool-roomTurn')
    await page.mouse.up()
  }
  await enterShop()
  await shot('sign')
  await page.mouse.click(640, 198)
  await shot('start')
  await page.waitForSelector('#tool-roomTurn', { state: 'detached' })
  const response = async (expected) => {
    try {
      await page.waitForFunction(
        (msg) => document.querySelector('#score').textContent === msg,
        expected,
      )
    } catch (e) {
      console.log('Expected', expected, 'got', await page.locator('#score').textContent())
      await shot('fail')
      throw e
    }
  }
  await response('Hello!')
  // Project known 3D landmarks independently of the game's picking code.
  function xy(x, y, z) {
    const { width: w, height: h } = page.viewportSize(),
      a = w / h,
      small = a < 1.14
    const half = small ? Math.max(0.446, 0.252 / a) : Math.max(0.356, 0.625 / a)
    const pitch = small ? 1.012 : 0.69,
      s = Math.sin(pitch),
      c = Math.cos(pitch)
    const dy = y - (small ? 0.24 : 0.411),
      dz = z - (small ? 0.62 : 0)
    const k = (h * 0.5) / half / ((small ? 7.4 : 5.2) - dy * s - dz * c)
    return [w / 2 + x * k, h / 2 - (dy * c - dz * s) * k]
  }
  const tap = (...p) => page.touchscreen.tap(...xy(...p))
  async function stroke(pts) {
    await page.mouse.move(...xy(...pts[0]))
    await page.mouse.down()
    for (const p of pts.slice(1)) await page.mouse.move(...xy(...p))
    await page.mouse.up()
  }
  const top = (x, z) => [x, 0.84 - 0.152 * (x * x + z * z), z]
  await tap(1.916, 0.13, 1.42)
  await response('Add icing!')
  await stroke(
    Array.from({ length: 85 }, (_, n) =>
      top(0.009 * n * Math.sin(n * 0.222), 0.009 * n * Math.cos(n * 0.222)),
    ),
  )
  await response('Ooh!')
  await tap(-2.342, 0.24, -1.028)
  await tap(-2.21, 0.2, 0.888)
  await stroke(
    Array.from({ length: 60 }, (_, n) =>
      top(-0.74 + n * 0.025, 0.18 + 0.115 * Math.cos(n * 0.272)),
    ),
  )
  await tap(1.9, 0.22, -1)
  await tap(0, 0.96, 0.01)
  await response('Cherry!')
  await tap(1.458, 0.22, -1)
  await tap(-0.455, 0.852, -0.23)
  await tap(0.455, 0.852, -0.23)
  await page.mouse.move(60, 111)
  await shot('cupcake')
  await stroke([
    [2.22, 0.182, 0.236],
    [0, 0.84, 0],
  ])
  await response('Heart!')
  await page.waitForTimeout(420)
  await shot('cut-cupcake')
  await tap(0.461, 0.127, 1.42)
  await response('Your turn!')
  await page.mouse.move(...xy(1.916, 0.13, 1.42))
  await shot('send-hover')
  await tap(1.916, 0.13, 1.42)
  await response('Yummy!')
  await shot('sending')
  await page.waitForTimeout(845)
  await shot('chomp')
  await response('Sent! ×1')
  await tap(-0.319, 0.127, 1.42)
  await response('Pick a cutter!')
  await shot('biscuit')
  await stroke([
    [2.22, 0.182, 0.236],
    [1.6, 0.3, 0.3],
    [0.6, 0.34, 0.3],
    [0, 0.31, 0],
  ])
  await response('Heart!')
  await page.waitForTimeout(420)
  await tap(-1.9, 0.24, -0.568)
  await tap(-1.6, 0.2, 0.888)
  await stroke([
    [-0.59, 0.31, -0.09],
    [-0.27, 0.31, 0.23],
    [0.11, 0.31, 0.24],
    [0.37, 0.31, 0.08],
    [0.61, 0.31, -0.16],
  ])
  await tap(1.9, 0.22, -0.546)
  await tap(-0.32, 0.31, -0.26)
  await tap(0.32, 0.31, -0.26)
  await response('A star!')
  await shot('heart')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('phone')
  await tap(-0.29, 0.127, 2.9)
  await response('Your turn!')
  await tap(0.729, 0.182, -1.89)
  await response('Press here!')
  await tap(0, 0.31, 0)
  await response('Star!')
  await page.waitForTimeout(420)
  await tap(-0.22, 0.24, 2.376)
  await tap(0, 0.31, 0)
  await response('Ooh!')
  await shot('star')
  await tap(1.078, 0.13, 2.9)
  await response('Sent! ×2')
  await tap(-0.94, 0.13, 2.9)
  await page.waitForSelector('#tool-roomTurn')
  await shot('shop-phone')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.waitForTimeout(240)
  await shot('shop')
  const waitForStatus = async (prefix) => {
    try {
      await page.waitForFunction(
        (value) => document.querySelector('#score').textContent.startsWith(value),
        prefix,
      )
    } catch (e) {
      console.log('Expected', prefix, 'got', await page.locator('#score').textContent())
      await shot('checkout-fail')
      throw e
    }
  }
  const cash = async () => Number((await page.locator('#score').textContent()).split('$').at(-1))
  const startCash = await cash()
  const saved = await page.evaluate(() => localStorage.getItem('sprunkivr.bakery.2.0'))
  assert.ok(saved?.length > 200000)
  assert.deepEqual(JSON.parse(saved).map((recipe) => JSON.parse(recipe)[2] ?? -1), [2, -1])
  await page.mouse.move(790, 315)
  await page.mouse.down()
  await waitForStatus('Drag down')
  assert.equal(await cash(), startCash - 2)
  await page.waitForTimeout(510)
  // The initial bakery has one assigned worker, who comes to the centre.
  await page.mouse.move(640, 307, { steps: 6 })
  await waitForStatus('Release to share')
  await page.mouse.up()
  await waitForStatus('Munch!')
  await page.waitForTimeout(1030)
  await shot('share')
  await waitForStatus('Thank you!')
  assert.equal(await cash(), startCash - 2)
  await page.mouse.move(864, 315)
  await page.mouse.down()
  await page.mouse.move(631, 675, { steps: 6 })
  await waitForStatus('Release to eat')
  await page.mouse.up()
  await waitForStatus('Munch!')
  await page.waitForTimeout(1140)
  await shot('eat')
  await waitForStatus('Yum!')
  assert.equal(await cash(), startCash - 4)
  await page.reload()
  await page.click('#other')
  await page.click('#city')
  await page.waitForSelector('#tool-auto')
  await enterShop()
  assert.equal(await cash(), startCash - 4)
  await shot('restocked')
  await page.click('#vr')
  await page.waitForFunction(() => window.session)
  await page.waitForTimeout(500)
  const { press, aim } = questControls(page)
  await press(0, 3.7, -8.83)
  await page.waitForSelector('#tool-roomTurn', { state: 'detached' })
  const scale = 0.277 * 1.55
  const target = (x, y, z) => [x * scale, 2.83 + (y - 2.32) * scale, 0.53 + (z - 3.45) * scale]
  const select = (...p) => press(...target(...p))
  await page.evaluate(() => quest.quaternion.set(-Math.sin(0.24), 0, 0, Math.cos(0.24)))
  await select(-1.458, 0.24, -0.108)
  await response('Swirl it!')
  const trigger = (value) =>
    page.evaluate((value) => quest.controllers.right.updateButtonValue('trigger', value), value)
  const move = (...p) => aim(...target(...p))
  await move(...top(-0.54, 0.1))
  await trigger(1)
  await page.waitForTimeout(230)
  await move(...top(0, 0.26))
  await move(...top(0.54, 0.1))
  await trigger(0)
  await response('Ooh!')
  await select(1.9, 0.22, -1)
  await select(0, 0.84, -0.18)
  await response('Cherry!')
  await shot('vr')
  await select(-0.319, 0.127, 1.42)
  await response('Pick a cutter!')
  await move(2.22, 0.182, 0.83)
  await trigger(1)
  await response('Press here!')
  await move(0, 0.31, 0)
  await trigger(0)
  await response('Flower!')
  await page.waitForTimeout(420)
  // Send immediately. Switching to dough and stamping must both retain the work.
  await shot('vr-biscuit')
  await select(1.916, 0.127, 1.42)
  await response('Yummy!')
  const vrShelf = await page.evaluate(() => localStorage.getItem('sprunkivr.bakery.2.0'))
  assert.deepEqual(JSON.parse(vrShelf).map((recipe) => JSON.parse(recipe)[2] ?? -1), [3, 2, -1])
  await select(-2.025, 0.127, 1.42)
  await page.waitForSelector('#tool-roomTurn')
  await page.evaluate(() => quest.quaternion.set(0, 0, 0, 1))
  const shopTarget = (x, y, z) => [x * 1.55, 2.83 + (y - 1.48) * 1.55, 0.53 + (z - 3.15) * 1.55]
  // Pull a cake with A and verify that pointing down alone cannot eat it.
  const button = (value) =>
    page.evaluate((v) => quest.controllers.right.updateButtonValue('a-button', v), value)
  await aim(...shopTarget(1.25, 0.89, -0.66))
  await page.evaluate(() => {
    const hand = quest.controllers.right
    hand.position.z -= 0.48
    hand.position.y -= 0.074
    hand.position.x += 0.157
  })
  await button(1)
  await waitForStatus('Bring your hand')
  await page.evaluate(() => {
    quest.controllers.right.quaternion.set(-Math.SQRT1_2, 0, 0, Math.SQRT1_2)
  })
  await page.waitForTimeout(300)
  assert.match(await page.innerText('#score'), /Bring your hand/)
  await page.evaluate(() => {
    const hand = quest.controllers.right
    hand.position.copy(quest.position)
    hand.position.y -= 0.12
    hand.position.z -= 0.18
  })
  await waitForStatus('Munch!')
  await button(0)
  await page.waitForTimeout(1060)
  await shot('vr-eat')
  await waitForStatus('Yum!')
  assert.equal(await cash(), startCash - 6)
  await page.evaluate(() => session.end())
  await page.waitForTimeout(420)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(250)
  await page.touchscreen.tap(280, 397)
  await waitForStatus('Drag down')
  await page.touchscreen.tap(195, 682)
  await waitForStatus('Munch!')
  await waitForStatus('Yum!')
  assert.equal(await cash(), startCash - 8)
  assert.deepEqual(errors, [])
  console.log(
    '3D bakery, hello, icing and cutter tools, saved shop special, checkout, sharing and eating on desktop, touch and Quest passed',
  )
} finally {
  await server.close()
  await browser.close()
}
