// Verify travel through the actual camera in the compiled game. No test
// hooks in the controls, and no reliance on the direction the camera faces.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  for (const profile of ['xbox', 'wasd']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.setDefaultTimeout(8500)
    await page.addInitScript(profile => {
      localStorage.setItem('sprunkivr.deck', profile)
      window.scenes = []
      window.__THREE_DEVTOOLS__ = new EventTarget()
      __THREE_DEVTOOLS__.addEventListener('observe', e => {
        if (e.detail.isScene) scenes.push(e.detail)
      })
    }, profile)
    const key = page.keyboard
    const click = id => page.click('#' + id)
    for (const mode of ['rail', 'city']) {
      await page.goto(server.resolvedUrls.local[0])
      await click('other')
      await click(mode)
      if (mode === 'rail') {
        await click('hero-J')
        await page.waitForSelector('#rail-hud[data-mode=walk]')
      } else {
        await page.waitForSelector('#tool-auto')
        await page.mouse.move(538, 306)
        await page.mouse.down()
        await page.waitForSelector('#tool-roomTurn')
        await page.mouse.up()
      }
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await page.evaluate(() => {
        const camera = scenes.map(s => s.getObjectByProperty('isPerspectiveCamera', true)).find(Boolean)
        const origin = camera.position.clone()
        const forward = camera.getWorldDirection(origin.clone())
        forward.y = 0
        forward.normalize()
        const right = forward.clone().cross(camera.up)
        window.offset = axis => camera.position.clone().sub(origin).dot(axis === 'x' ? right : forward)
      })
      for (const [first, second, axis, sign] of [
        ['a', 'd', 'x', -1], ['w', 's', 'z', 1],
        ['ArrowRight', 'ArrowLeft', 'x', 1], ['ArrowUp', 'ArrowDown', 'z', 1],
      ]) {
        const travel = async (direction, distance) => {
          const start = await page.evaluate(axis => offset(axis), axis)
          await page.waitForFunction(([axis, start, direction, distance]) =>
            (offset(axis) - start) * direction > distance,
            [axis, start, direction, distance], { timeout: 2500 })
        }
        await key.down(first)
        await travel(sign, 0.1)
        if (mode === 'rail' && first === 'a') await key.press('j')
        await key.down(second)
        await key.down(first) // OS repeat must not reclaim priority.
        await travel(-sign, 0.21)
        await key.up(second)
        await travel(sign, 0.1)
        await key.up(first)
        console.log(profile, mode, first, second, 'override and release passed')
      }
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
