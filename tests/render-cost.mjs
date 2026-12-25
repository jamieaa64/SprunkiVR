import { chromium } from 'playwright'
import { preview } from 'vite'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'

// Count submissions and triangles, independent of host GPU speed. The IWER
// stereo view is a workload comparison, not a prediction of headset FPS.
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const server = await preview({ preview: { host: '127.0.0.1', port: 4193, strictPort: true } })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const scripts = []
  page.on('response', (r) => {
    if (r.request().resourceType() === 'script') scripts.push(r.body())
  })
  page.on('pageerror', (e) => console.error(e))
  await page.addInitScript({ content: readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8') })
  await page.addInitScript(() => {
    const quest = new IWER.XRDevice(IWER.metaQuest3)
    quest.stereoEnabled = true
    quest.installRuntime({ forceInstall: true })
    window.lookDown = (angle) => quest.quaternion.set(Math.sin(-angle / 2), 0, 0, Math.cos(-angle / 2))
    lookDown(0.448)
    const request = navigator.xr.requestSession.bind(navigator.xr)
    navigator.xr.requestSession = async (...args) => (window.xrSession = await request(...args))
    const gl = WebGL2RenderingContext.prototype
    window.draws = window.triangles = window.trayDraws = 0
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const draw = gl[name]
      gl[name] = function (...args) {
        if (this.canvas instanceof HTMLCanvasElement) {
          window.draws++
          // Tray bases and rims each draw one instance per tile. Exclude the
          // two gloves, which also use instanced geometry in both eyes.
          if (name.endsWith('Instanced') && args.at(-1) === window.tiles) window.trayDraws++
          if (args[0] === this.TRIANGLES)
            window.triangles +=
              (args[name.includes('Elements') ? 1 : 2] / 3) *
              (name.includes('Instanced') ? args.at(-1) : 1)
        }
        return draw.apply(this, args)
      }
    }
  })
  const click = (id) => page.locator('#' + id).click()
  const run = async (label, down) => {
    if (down) await page.evaluate(() => lookDown(1.42))
    await page.waitForTimeout(480)
    const result = await page.evaluate(async () => {
      const session = window.xrSession
      const frame = () => new Promise((r) => session.requestAnimationFrame(r))
      window.tiles = document.querySelectorAll('#names .name').length
      const counts = []
      await frame()
      for (let i = 0; i < 10; i++) {
        window.draws = window.triangles = window.trayDraws = 0
        await frame()
        counts.push([window.draws, window.triangles, window.trayDraws])
      }
      // Restore the pose before ending XR so the next session starts facing the stage.
      lookDown(0.448)
      await frame()
      await frame()
      return counts.sort((a, b) => a[0] - b[0])[5]
    })
    assert.ok(result[0] > 0, label + ' should submit geometry')
    console.log(label, ...result)
    await page.evaluate(() => xrSession.end())
    await page.waitForFunction(() => !document.querySelector('.name').hidden)
    return result
  }
  const enter = async (label, down = false) => {
    await click('vr')
    await page.waitForFunction(() => document.querySelector('.name').hidden)
    return run(label, down)
  }
  // Look under the picker where parked visitors and tray icons used to render.
  const picker = async () => {
    const [draws, triangles, trayDraws] = await enter('Looking down in the library', true)
    // Only the meadow, hands and menu should be present in either eye.
    assert.equal(trayDraws, 0, 'The character tray must stay off the picker')
    assert.ok(draws < 40, 'Visitors must stay off the picker')
    assert.ok(triangles > 100000, 'The meadow should remain visible')
  }
  await page.goto(server.resolvedUrls.local[0])
  await picker()
  await click('phase')
  const [a, b] = (await page.innerText('#prompt')).match(/\d+/g).map(Number)
  for (const digit of String(a + b)) await click('key-' + digit)
  await click('allow-phase2')
  await click('parent-done')
  await click('vanilla')
  const sizes = await Promise.all(scripts)
  console.log(
    'Startup JS bytes (raw, gzip)',
    sizes.reduce((n, s) => n + s.length, 0),
    sizes.reduce((n, s) => n + gzipSync(s).length, 0),
  )
  console.log('Stereo view • median draw calls, triangles and tray draws over 10 frames')
  const empty = await enter('Empty stage')
  assert.ok(empty[2] > 0, 'Selecting the music stage should restore the tray')
  for (const i of [0, 1, 4, 5, 9, 13, 17]) await page.locator('.name').nth(i).click()
  await enter('Phase 1')
  await page.locator('.name').nth(17).click()
  await page.locator('.name').last().click()
  await enter('Phase 2')
  await click('games')
  await click('dino')
  for (const i of [0, 1, 2, 3, 4, 6, 14]) await page.locator('.name').nth(i).click()
  await enter('Dinosaur Jam')
  await page.locator('.name').nth(14).click()
  await page.locator('.name').last().click()
  const zombie = await enter('Zombie dinosaurs')
  assert.ok(zombie[1] > 420000, 'The moving dinosaur rigs should still be on stage after Meteor arrives')
  await click('games')
  await picker()
  await click('other')
  await click('simon')
  await click('hero-pinki')
  await page.fill('#says-input', 'dance')
  await page.press('#says-input', 'Enter')
  await enter('Simon Says')
  await click('games')
  for (const id of ['blaster', 'hop', 'city']) {
    await click(id)
    if (id !== 'city') await click('hero-E')
    await enter(id)
    if (id === 'city') {
      await page.dblclick('#tool-auto')
      await click('tool-ride')
      await click('tool-rideTrain')
      await page.mouse.click(447, 522)
      await page.waitForSelector('#tool-exit', { state: 'attached' })
      await enter('Train ride')
    }
    await click('games')
  }
} finally {
  await server.close()
  await browser.close()
}
