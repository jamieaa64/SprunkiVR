import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { questControls, questRuntime } from './quest-controls.mjs'
const server = await createServer({ server: { host: '127.0.0.1', port: 5297 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true })
  const errors = []
  page.setDefaultTimeout(8000)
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
  // Verify pixels in the real canvas renderer, including masking and overlapping strokes.
  await page.evaluate(async () => {
    const { icingPad } = await import('/src/arcade/bakery-art.ts')
    const pad = icingPad()
    const ctx = pad.surface.getContext('2d', { willReadFrequently: true })
    const pixel = (x = 0, y = 0) => ctx.getImageData(340 + x, 340 + y, 1, 1).data.join(',')
    const brush = { colour: 3, size: 32, topping: -1 }
    for (const shape of [-1, 0, 1, 2, 3]) {
      pad.reset(shape)
      const bare = pixel()
      if (pad.paint(320, 320, brush) || pad.decorated) throw Error('Outside pastry')
      pad.paint(-80, 0, brush)
      pad.paint(80, 0)
      pad.stop()
      const red = pixel()
      pad.paint(0, 0, { ...brush, colour: 7 })
      pad.stop()
      if (pixel() === red || red === bare) throw Error('Layer colours')
      pad.undo()
      if (pixel() !== red) throw Error('Undo should reveal the previous colour')
      pad.undo()
      if (pixel() !== bare || pad.decorated) throw Error('Undo should restore the pastry')
    }
    pad.reset(-1)
    const edge = pixel(0, 203)
    pad.paint(0, 190, brush)
    if (pixel(0, 203) !== edge) throw Error('Icing on the paper case')
  })
  await page.click('#other')
  await page.click('#city')
  await page.waitForSelector('#tool-auto')
  await page.mouse.dblclick(590, 306)
  await page.waitForSelector('#tool-roomTurn')
  await shot('sign')
  await page.mouse.click(640, 198)
  await shot('start')
  await page.waitForSelector('#tool-roomTurn', { state: 'detached' })
  function xy(x, y) {
    const { width: w, height: h } = page.viewportSize()
    const [cw, ch] = w < h ? [720, 1260] : [1320, 800]
    const top = Math.min(0.19, Math.max(0.08, 70 / h))
    const k = Math.min(((1 - top - 0.025) * h) / ch, (w * 0.978) / cw)
    return [w * 0.5 + (x - cw * 0.5) * k, h * (1 + top) * 0.5 + (y - ch * 0.5) * k]
  }
  const response = (message) =>
    page.waitForFunction((msg) => document.getElementById('score').textContent === msg, message)
  const tap = (x, y) => page.touchscreen.tap(...xy(x, y))
  const stroke = async (pts) => {
    await page.mouse.move(...xy(...pts[0]))
    await page.mouse.down()
    for (const p of pts.slice(1)) await page.mouse.move(...xy(...p))
    await page.mouse.up()
  }
  await tap(1062, 721)
  await response('Add icing!')
  await stroke(
    Array.from({ length: 80 }, (_, n) => [
      566 + n * 2.65 * Math.sin(n * 0.24),
      299 + n * 1.92 * Math.cos(n * 0.24),
    ]),
  )
  await tap(972, 143)
  await tap(503, 718)
  await stroke([
    [391, 307],
    [450, 338],
    [508, 310],
    [559, 352],
    [640, 305],
    [730, 312],
  ])
  await tap(964, 489)
  await stroke([
    [387, 270],
    [705, 248],
  ])
  await tap(1091, 492)
  await tap(566, 291)
  await response('Cherry!')
  await shot('cupcake')
  await tap(1062, 721)
  await shot('sending')
  await response('Sent! ×1')
  await tap(183, 559)
  await response('Heart!')
  await tap(618, 723)
  await tap(1056, 234)
  await stroke([
    [413, 379],
    [453, 385],
    [531, 420],
    [602, 413],
    [720, 310],
  ])
  await tap(1090, 588)
  await tap(539, 303)
  await tap(629, 300)
  await response('A star!')
  await shot('heart')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('phone')
  await tap(567, 993)
  await tap(356, 474)
  await tap(291, 793)
  await shot('undo')
  await tap(397, 1201)
  await response('Sent! ×2')
  await tap(90, 790)
  await page.waitForSelector('#tool-roomTurn')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.waitForTimeout(250)
  await page.click('#vr')
  await page.waitForFunction(() => window.session)
  await page.waitForTimeout(450)
  const { press } = questControls(page)
  await press(0, 3.7, -8.83)
  await page.waitForSelector('#tool-roomTurn', { state: 'detached' })
  const tapBoard = async (x, y) => {
    const dy = ((400 - y) * 1.53) / 1320
    await press(
      (((x - 660) * 1.53) / 1320) * 1.55,
      2.83 + 1.55 * (-0.45 + dy * Math.cos(0.3)),
      0.53 + 1.55 * (-1.41 - dy * Math.sin(0.3)),
    )
  }
  await tapBoard(566, 302)
  await tapBoard(1090, 492)
  await tapBoard(582, 315)
  await response('Cherry!')
  await shot('vr')
  await tapBoard(1100, 728)
  await response('Yummy!')
  await tapBoard(130, 725)
  await page.waitForSelector('#tool-roomTurn')
  await page.evaluate(() => session.end())
  assert.deepEqual(errors, [])
  console.log(
    'Help sign, cupcake drawing, toppings, Send, biscuit, phone resizing, undo, VR pointer and Back passed',
  )
} finally {
  await server.close()
  await browser.close()
}
