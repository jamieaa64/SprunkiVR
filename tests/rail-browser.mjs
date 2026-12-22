import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { questControls, questRuntime } from './quest-controls.mjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 1100, height: 650 }, hasTouch: true })
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  p.setDefaultTimeout(20000)
  const shot = async name => {
    if (process.env.ARCADE_PREVIEW)
      await p.screenshot({ path: process.env.ARCADE_PREVIEW + '/valley-' + name + '.png' })
  }
  const tool = id => p.tap('#tool-' + id)
  const status = text => p.waitForFunction(t => document.querySelector('#score').textContent.includes(t), text)
  await p.addInitScript({ content: questRuntime + `
    quest.stereoEnabled = true
    window.eyes = new Set()
    const proto = WebGL2RenderingContext.prototype
    const viewport = proto.viewport
    proto.viewport = function(x, y, w, h) {
      if (window.session && w === innerWidth / 2 && h === innerHeight) eyes.add(x)
      return viewport.call(this, x, y, w, h)
    }
  ` })
  await p.goto(server.resolvedUrls.local[0])
  async function openPacks() {
    await p.click('#cards')
    await p.click('#mix-packs')
    await p.click('#packs-rail')
  }
  await openPacks()
  await p.click('#mix-dino')
  await p.reload()
  await openPacks()
  assert.equal(await p.getAttribute('#mix-dino', 'aria-pressed'), 'false')
  await p.click('#mix-dino')
  await p.click('#mix-done')
  await p.click('#album-back')
  await p.click('#other')
  await p.locator('#rail img').evaluate(img => img.decode())
  await shot('picker')
  await p.click('#rail')
  await status('Open doors')
  await p.waitForTimeout(800)
  await shot('station')
  await tool('doors')
  await status('Boarding')
  await tool('doors')
  assert.equal(await p.locator('#tool-go').count(), 0)
  await p.waitForTimeout(1300)
  await shot('boarding')
  await status('4 aboard')
  await tool('view')
  await shot('cab')
  await tool('view')
  await shot('passengers')
  await p.touchscreen.tap(449, 321)
  await status('waves back')
  await tool('doors')
  await status('Ready for')
  await tool('village')
  await tool('go')
  await status('mph')
  await tool('horn')
  await tool('go')
  await tool('brake')
  await status('0 mph')
  for (const name of ['Window', 'Chase', 'Orbit', 'Aerial', 'Trackside', 'Platform']) {
    await tool('view')
    assert.match(await p.innerText('#tool-view'), new RegExp(name))
    await shot(name)
  }
  if (process.env.RAIL_JOURNEY) {
    await tool('go')
    for (const destination of ['Valley Park', 'Sprunki Central']) {
      await p.waitForSelector('#tool-dock', { timeout: 180000 })
      await tool('dock')
      await status(destination + ' · Open doors')
      await tool('doors')
      await status('Getting off')
      await shot('arrival-' + destination)
      await status('Boarding')
      await status('4 aboard')
      if (destination === 'Valley Park') {
        await tool('doors')
        await status('Ready for')
        await tool('tunnel')
        await tool('go')
      }
    }
    console.log('Both branches, docking, alighting and reboarding passed')
  }
  await p.click('#games')
  await p.click('#city')
  await p.waitForSelector('#tool-travel')
  await p.click('#games')
  await p.click('#rail')
  await status('Open doors')
  assert.match(await p.textContent('#score'), /£0/)
  await p.click('#vr')
  await p.waitForFunction(() => window.session?.frameRate === 90 && eyes.size === 2)
  const { press } = questControls(p)
  await press(-0.5 * 2.46 * 350 / 1800 * 1.12, 1.325, -1.427)
  assert.match(await p.textContent('#tool-view'), /Cab/)
  await p.evaluate(() => session.end())
  assert.deepEqual(errors, [])
  console.log('Rail boarding, controls, views, City switch, stereo and emulated Quest controller passed')
} finally {
  await browser.close()
  await server.close()
}
