import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { questControls, questRuntime } from './quest-controls.mjs'
import { fleet } from '../src/arcade/railway.mjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.addInitScript({ content: questRuntime })
  p.setDefaultTimeout(8000)
  const tool = (id) => p.tap('#tool-' + id)
  const score = () => p.textContent('#score')
  const shot = async (name) => {
    if (process.env.ARCADE_PREVIEW)
      await p.screenshot({ path: process.env.ARCADE_PREVIEW + '/rail-' + name + '.png' })
  }
  const open = async () => {
    await p.goto(server.resolvedUrls.local[0])
    await p.click('#other')
    await p.click('#city')
    await tool('travel')
  }
  await open()
  await shot('start')
  await tool('railWorks')
  await tool('beam')
  await p.touchscreen.tap(589, 402)
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('sprunkivr.city.1')))
  assert.equal((await saved()).plots[6 * 13 + 5].rail, 'beam')
  await tool('travel')
  await tool('rideTrain')
  await tool('brake')
  await shot('cab')
  await tool('view')
  await tool('view')
  await shot('steam')
  if (process.env.ARCADE_PREVIEW) {
    await tool('forward')
    await p.waitForFunction(() => document.querySelector('#score').textContent.includes('Boarding'), null, { timeout: 25000 })
    await p.waitForTimeout(1050)
    await shot('station')
    await p.waitForFunction(() => document.querySelector('#score').textContent.includes('Forward'))
    await tool('brake')
  }
  await tool('horn')
  await tool('cabTools')
  await tool('doors')
  assert.match(await score(), /Close doors/)
  await tool('lights')
  assert.equal(await p.getAttribute('#tool-lights', 'aria-pressed'), 'false')
  await tool('fleet')
  for (const [id, name] of fleet) {
    await tool('stock-' + id)
    assert.ok((await score()).includes(name))
    assert.equal(await p.getAttribute('#tool-stock-' + id, 'aria-pressed'), 'true')
    await shot(id + '-fleet')
  }
  await tool('stock-tube')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(250)
  await shot('phone')
  await tool('drive')
  await tool('forward')
  assert.match(await score(), /Close doors/)
  await tool('cabTools')
  await tool('doors')
  await tool('slow')
  await tool('fps')
  await tool('drive')
  await tool('reverse')
  assert.match(await score(), /Reverse.*fps/)
  await tool('junction')
  await tool('leftRail')
  assert.match(await score(), /Next left/)
  await shot('phone-drive')
  await tool('exit')
  await p.setViewportSize({ width: 1280, height: 720 })
  await open()
  await tool('rideTrain')
  assert.match(await score(), /Tube/)
  await tool('exit')
  await p.evaluate(() => {
    quest.stereoEnabled = true
  })
  await p.click('#vr')
  await p.waitForFunction(() => window.session)
  await p.evaluate(() => session.updateTargetFrameRate(72))
  const { press } = questControls(p)
  async function xrTool(id, riding) {
    const ids = await p.locator('#tools button').evaluateAll((buttons) => buttons.map((b) => b.id))
    const i = ids.indexOf('tool-' + id)
    assert.ok(i >= 0, id)
    const pitch = (2.46 * Math.min(350, 1800 / ids.length)) / 1800
    const x = (i - (ids.length - 1) / 2) * pitch
    if (riding) await press(x * 1.12, 1.325, -1.427)
    else await press(x, 1.405, -1.16)
  }
  await xrTool('travel', false)
  await xrTool('rideTrain', false)
  assert.equal(await p.evaluate(() => session.frameRate), 90)
  await xrTool('brake', true)
  assert.match(await score(), /Stopped/)
  await xrTool('cabTools', true)
  assert.equal(await p.getAttribute('#tool-comfort', 'aria-pressed'), 'true')
  assert.equal(await p.getAttribute('#tool-slow', 'aria-pressed'), 'true')
  await xrTool('fps', true)
  await xrTool('drive', true)
  await xrTool('forward', true)
  await p.waitForFunction(() => /\d+ fps/.test(document.querySelector('#score').textContent))
  await xrTool('view', true)
  await xrTool('exit', true)
  await p.waitForSelector('#tool-auto', { state: 'attached' })
  assert.equal(await p.evaluate(() => session.frameRate), 72)
  await p.evaluate(() => session.end())
  assert.deepEqual(errors, [])
  console.log(
    'Train views, fleet, door lock, direction, reload, phone and emulated Quest controls passed',
  )
} finally {
  await browser.close()
  await server.close()
}
