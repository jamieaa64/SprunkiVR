import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const server = await createServer({ server: { watch: null, host: '127.0.0.1', port: 5378 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(5500)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  const shot = async (name) => {
    await page.waitForTimeout(400)
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/shop-' + name + '.png' })
  }
  const click = (x, y) => page.mouse.click(x, y)
  await page.goto(server.resolvedUrls.local[0])
  await page.click('#other')
  await page.click('#city')
  await page.waitForSelector('#tool-auto')
  await shot('city')
  await page.mouse.move(478, 390)
  await page.mouse.down()
  await page.waitForSelector('#tool-roomTurn')
  await page.mouse.up()
  await shot('interior')
  await click(640, 198)
  await shot('prep')
  await page.waitForSelector('#tool-roomTurn', { state: 'detached' })
  const response = async (msg) => {
    try {
      await page.waitForFunction(
        (m) => document.querySelector('#score').textContent.includes(m),
        msg,
        { timeout: 16000 },
      )
    } catch (e) {
      console.log('Wanted', msg, 'saw', await page.locator('#score').textContent())
      await shot('fail')
      throw e
    }
  }
  await click(271, 278)
  await response('Tomato')
  await click(331, 340)
  await response('Mozzarella')
  await click(230, 399)
  await click(640, 370)
  await click(688, 332)
  await click(608, 428)
  await click(946, 568)
  await response('Grab the cutter')
  await shot('cutter')
  await click(940, 459)
  await response('32 slices')
  await click(331, 353)
  await click(621, 372)
  await response('Serve 32')
  await click(956, 566)
  await page.waitForSelector('#tool-roomTurn')
  await shot('served')
  await click(886, 352)
  await response('Munch')
  await response('Yum')
  await shot('bite')
  await page.mouse.move(817, 340)
  await page.mouse.down()
  // The resident may have walked towards the oven during the bite animation.
  // Follow the visible sharing prompt before releasing the second slice.
  for (const x of [640, 695, 750, 800, 850, 590, 535, 480]) {
    await page.mouse.move(x, 337, { steps: 3 })
    await page.evaluate(() => new Promise(requestAnimationFrame))
    if ((await page.textContent('#score')).includes('Release to share')) break
  }
  await response('Release to share')
  await page.mouse.up()
  await response('Thank you')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
