import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { Quaternion, Vector3 } from 'three'
import { questRuntime } from './quest-controls.mjs'
import { town, index } from '../src/arcade/town.mjs'
import { fleet } from '../src/arcade/railway.mjs'

// Same starting position and camera for both workloads. Fill the other eight
// districts with loops, leaving the starter railway and its two stops intact.
function railway(busy) {
  const save = town().save()
  if (!busy) return save
  save.land = 8
  save.people = 19
  save.units.pop()
  for (let dz = -1; dz <= 1; dz++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue
      const at = (x, z) => index(x + dx * 13, z + dz * 11)
      for (let z = 1; z <= 9; z++)
        for (let x = 1; x <= 11; x++) {
          if (x === 1 || x === 11 || z === 1 || z === 9) {
            const rail =
              x === 11 && z >= 3 && z <= 7
                ? 'bridge'
                : x === 1 && z >= 3 && z <= 7
                  ? 'beam'
                  : z === 1 && x >= 4 && x <= 6
                    ? 'tunnel'
                    : undefined
            save.plots[at(x, z)] = { type: 'track', progress: 0, rail }
          }
        }
      for (const [x, z, type] of [
        [4, 4, 'home'],
        [5, 4, 'shop'],
        [6, 4, 'park'],
        [7, 8, 'station'],
      ])
        save.plots[at(x, z)] = { type, progress: 1 }
      save.units.push({
        kind: 'track',
        at: at(2, 9),
        style: fleet[save.units.length % fleet.length][0],
      })
      if (dz === -1) save.units.push({ kind: 'track', at: at(8, 1), style: 'electric' })
    }
  assert.equal(save.units.length, 12)
  return save
}

// Capture the submitted work in each viewport. Sample the game's own XR
// frame callbacks, independent of the requested display refresh rate.
function observe() {
  // IWER defaults to a zero-width right viewport even when both eyes submit draws.
  quest.stereoEnabled = true
  quest.controllers.left.position.set(-0.32, quest.position.y - 0.47, -0.25)
  quest.controllers.right.position.set(0.32, quest.position.y - 0.47, -0.25)
  const gl = WebGL2RenderingContext.prototype
  let eye = -1
  const viewport = gl.viewport
  gl.viewport = function (x, y, w, h) {
    eye = w === innerWidth / 2 && h === innerHeight ? Number(x > 0) : -1
    return viewport.call(this, x, y, w, h)
  }
  let calls = [0, 0],
    triangles = 0,
    mask = 0
  const location = gl.getUniformLocation,
    amounts = new WeakSet()
  gl.getUniformLocation = function (program, name) {
    const loc = location.call(this, program, name)
    if (loc && name === 'amount') amounts.add(loc)
    return loc
  }
  const uniform = gl.uniform1f
  gl.uniform1f = function (loc, value) {
    if (amounts.has(loc)) mask = value
    return uniform.call(this, loc, value)
  }
  for (const name of [
    'drawElements',
    'drawArrays',
    'drawElementsInstanced',
    'drawArraysInstanced',
  ]) {
    const draw = gl[name]
    gl[name] = function (...args) {
      if (eye >= 0) {
        calls[eye]++
        if (args[0] === this.TRIANGLES)
          triangles +=
            (args[name.includes('Elements') ? 1 : 2] / 3) *
            (name.endsWith('Instanced') ? args.at(-1) : 1)
      }
      return draw.apply(this, args)
    }
  }
  window.xrSamples = async (n, seconds = 0) => {
    const result = []
    let last,
      elapsed = 0
    for (let i = 0; i <= n || elapsed < seconds; i++) {
      const ms = await new Promise((resolve) => session.requestAnimationFrame(resolve))
      if (i) elapsed += Math.min(0.05, (ms - last) / 1000)
      last = ms
      if (i)
        result.push({
          ms,
          calls,
          triangles,
          mask,
          status: document.querySelector('#score').textContent,
        })
      calls = [0, 0]
      triangles = 0
    }
    return result
  }
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
async function ride(busy) {
  const label = busy ? 'busy' : 'starter'
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } })
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript({ content: questRuntime + ';\n(' + observe.toString() + ')()' })
  await page.addInitScript(
    (save) => localStorage.setItem('sprunkivr.city.1', JSON.stringify(save)),
    railway(busy),
  )
  await page.goto(server.resolvedUrls.local[0])
  const click = (id) => page.click('#' + id)
  const state = (id) => page.getAttribute('#tool-' + id, 'aria-pressed')
  const frames = (n, seconds) =>
    page.evaluate(([n, seconds]) => window.xrSamples(n, seconds), [n, seconds])
  const shot = async (name) => {
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({
        path: process.env.ARCADE_PREVIEW + '/quest-' + label + '-' + name + '.png',
      })
  }
  await click('other')
  await click('city')
  await click('tool-travel')
  await click('tool-rideTrain')
  assert.equal(await state('rideTrain'), 'true')
  await page.mouse.click(441, 465)
  await click('tool-brake')
  await click('vr')
  await page.waitForFunction(() => window.session && session.renderState.baseLayer)
  await frames(4)
  console.log(
    label,
    await page.evaluate(() => {
      const gl = session.renderState.baseLayer.context
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return [session.frameRate, ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)]
    }),
  )
  assert.equal(await page.evaluate(() => session.frameRate), 90)
  const tool = async (id, hand = false) => {
    const ids = await page
      .locator('#tools button')
      .evaluateAll((elements) => elements.map((el) => el.id))
    const i = ids.indexOf('tool-' + id)
    assert.ok(i >= 0, id + ' absent from ' + ids)
    const x = ((i - (ids.length - 1) / 2) * 2.46 * 1.12) / ids.length
    const rot = new Quaternion().setFromUnitVectors(
      new Vector3(0, 0, -1),
      new Vector3(x - 0.21, -1.275, -1.707).normalize(),
    )
    await page.evaluate(
      async ([rot, hand]) => {
        quest.primaryInputMode = hand ? 'hand' : 'controller'
        const source = (hand ? quest.hands : quest.controllers).right
        source.position.set(0.21, quest.position.y - 0.23, -0.25)
        source.quaternion.set(...rot)
        await window.xrSamples(2)
        for (const value of [1, 0]) {
          if (hand) source.updatePinchValue(value)
          else source.updateButtonValue('trigger', value)
          await window.xrSamples(2)
        }
      },
      [rot.toArray(), hand],
    )
  }
  const sample = async (name, count, seconds = 0) => {
    const data = await frames(count, seconds)
    const n = data.length
    assert.ok(
      data.every((f) => f.calls.every((c) => c > 0)),
      'Both eye viewports must render every frame',
    )
    const elapsed = data.at(-1).ms - data[0].ms
    const mid = (values) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]
    console.log(label, name, {
      frames: n,
      fps: Math.round(((n - 1) * 1000) / elapsed),
      drawsPerEye: [0, 1].map((i) => mid(data.map((f) => f.calls[i]))),
      triangles: mid(data.map((f) => f.triangles)),
      mask: Math.max(...data.map((f) => f.mask)),
      status: data.at(-1).status,
    })
    return data
  }
  await shot('cab')
  await tool('cabTools')
  assert.equal(await state('slow'), 'true', 'start slowly even when entering VR during a ride')
  await tool('fps')
  await tool('drive')
  await sample('cab', 40)
  if (!busy) {
    const turn = (value) =>
      page.evaluate((v) => quest.controllers.left.updateAxis('thumbstick', 'x-axis', v), value)
    await turn(1)
    assert.ok((await frames(1, 0.35)).at(-1).mask > 0.5, 'Thumbstick turn shades the edges')
    await shot('turn')
    await turn(0)
    assert.ok((await frames(1, 0.8)).at(-1).mask < 0.05, 'Edges clear when turning stops')
    await tool('cabTools')
    await tool('comfort')
    await turn(-1)
    assert.ok(
      (await frames(1, 0.35)).every((f) => f.mask < 0.05),
      'Comfort off keeps the view clear',
    )
    await turn(0)
    await tool('comfort')
    await tool('drive')
    await tool('horn')
    await tool('junction')
    await tool('rightRail')
    assert.match(await page.textContent('#score'), /Next right/)
    await tool('junction')
    await tool('automatic')
  }
  await tool('view')
  await shot('chase')
  await sample('chase', 30)
  await tool('view')
  await shot('side')
  await sample('side', 30)
  await tool('view')
  await tool('cabTools')
  await tool('slow')
  await tool('drive')
  await tool('forward')
  // A full 36-tile starter loop, including both two-second platform stops.
  const lap = await sample('moving lap', 1, 33.5)
  let turns = 0,
    boarding = 0,
    shaded = false,
    stopped = false
  for (const { mask, status } of lap) {
    if (mask > 0.5 && !shaded) turns++
    if (mask > 0.5) shaded = true
    if (mask < 0.05) shaded = false
    if (status.includes('Boarding') && !stopped) boarding++
    stopped = status.includes('Boarding')
  }
  console.log({ turns, boarding })
  assert.equal(turns, 4)
  assert.equal(boarding, 2)
  await tool('brake')
  if (!busy) {
    await tool('cabTools', true)
    await tool('doors', true)
    assert.equal(await state('doors'), 'true')
    await tool('lights', true)
    assert.equal(await state('lights'), 'false')
    await tool('fleet', true)
    for (const [id] of fleet) {
      await tool('stock-' + id, true)
      assert.equal(await state('stock-' + id), 'true')
    }
    await tool('drive', true)
    await tool('reverse', true)
    assert.match(await page.textContent('#score'), /Close doors/)
    await tool('cabTools', true)
    await tool('doors', true)
    await tool('drive', true)
    await tool('reverse', true)
    assert.equal(await state('reverse'), 'true')
    console.log('Pinch controls passed')
  }
  await tool('exit')
  await page.waitForSelector('#tool-auto', { state: 'attached' })
  await page.evaluate(() => session.end())
  assert.deepEqual(errors, [])
  await page.close()
}
try {
  await ride(false)
  await ride(true)
} finally {
  await browser.close()
  await server.close()
}
