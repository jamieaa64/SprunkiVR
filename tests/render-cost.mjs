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
    quest.installRuntime({ forceInstall: true })
    quest.quaternion.set(Math.sin(-0.224), 0, 0, Math.cos(-0.224))
    const request = navigator.xr.requestSession.bind(navigator.xr)
    navigator.xr.requestSession = async (...args) => (window.xrSession = await request(...args))
    const gl = WebGL2RenderingContext.prototype
    window.draws = window.triangles = 0
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const draw = gl[name]
      gl[name] = function (...args) {
        if (this.canvas instanceof HTMLCanvasElement) {
          window.draws++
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
  const run = async (label) => {
    await page.waitForTimeout(480)
    const result = await page.evaluate(async () => {
      const session = window.xrSession
      const frame = () => new Promise((r) => session.requestAnimationFrame(r))
      const counts = []
      await frame()
      for (let i = 0; i < 10; i++) {
        window.draws = window.triangles = 0
        await frame()
        counts.push([window.draws, window.triangles])
      }
      return counts.sort((a, b) => a[0] - b[0])[5]
    })
    assert.ok(result[0] > 0, label + ' should submit geometry')
    console.log(label, ...result)
    await page.evaluate(() => xrSession.end())
    await page.waitForFunction(() => !document.querySelector('.name').hidden)
    return result
  }
  const enter = async (label) => {
    await click('vr')
    await page.waitForFunction(() => document.querySelector('.name').hidden)
    return run(label)
  }
  await page.goto(server.resolvedUrls.local[0])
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
  console.log('Stereo view • median draw calls and triangles over 10 frames')
  await enter('Empty stage')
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
      await enter('Train ride')
    }
    await click('games')
  }
} finally {
  await server.close()
  await browser.close()
}
