import { preview } from 'vite'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
let server
try {
  const standalone = process.argv.includes('--standalone')
  if (standalone) process.env.SCRATCH_DIR = 'dist/no-local-files'
  server = await preview({ preview: { host: '127.0.0.1', port: 4175 } })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (err) => {
    console.error(err)
    errors.push(err)
  })
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) console.warn(msg.text().slice(0, 250))
  })
  const emulator = readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8')
  await page.addInitScript({
    content:
      emulator +
      `
    window.quest = new IWER.XRDevice(IWER.metaQuest3)
    quest.installRuntime({forceInstall:true})
    const request = navigator.xr.requestSession.bind(navigator.xr)
    navigator.xr.requestSession = async (...args) => window.session = await request(...args)
    const start = AudioBufferSourceNode.prototype.start
    window.starts = []
    AudioBufferSourceNode.prototype.start = function(...args) {
      starts.push([args[0], this.buffer.duration, this.buffer.getChannelData(0).some(x=>Math.abs(x)>.01)])
      return start.apply(this,args)
    }
  `,
  })
  const icons = new Set()
  page.on('response', (response) => {
    if (
      response.ok() &&
      response.headers()['content-type'] === 'image/svg+xml' &&
      response.url().includes('/band/')
    )
      icons.add(response.url())
  })
  await page.goto(server.resolvedUrls.local[0])
  const local = await (await page.request.get(new URL('/band/available', page.url()).href)).json()
  if (standalone) assert.equal(local, false)
  await page.waitForSelector('#mix:visible', { timeout: 15000 })
  assert.equal(await page.locator('.name').first().innerText(), local ? 'Oren' : 'Boom')
  await page.waitForLoadState('networkidle')
  if (local) assert.equal(icons.size, 9, 'three Scratch icon states for each performer')
  else assert.equal(icons.size, 0)
  const count = async (n) =>
    assert.match(await page.locator('#hint').innerText(), new RegExp(n ? '^' + n + ' / 7' : '^Drag'))
  const drag = async (x, y, toX, toY) => {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(toX, toY, { steps: 6 })
    await page.mouse.up()
  }
  await drag(406, 417, 100, 460)
  await count(0)
  assert.equal(
    await page.evaluate(() => starts.length),
    0,
    'missing the stage must keep the tile silent',
  )
  await page.mouse.move(406, 417)
  await page.mouse.down()
  await page.mouse.move(220, 280, { steps: 6 })
  const first = page.locator('.name').first()
  assert.equal(await first.getAttribute('aria-pressed'), 'false')
  await page.mouse.up()
  assert.equal(await first.getAttribute('aria-pressed'), 'true')
  await page.waitForFunction(() => starts.length === 3)
  const sounds = await page.evaluate(() => starts)
  assert.ok(sounds.every(([t, d, audible]) => t === sounds[0][0] && d === 9.6 && audible))
  await count(1)
  await page.mouse.click(640, 454)
  await count(2)
  await drag(225, 200, 640, 200)
  await count(2)
  assert.equal(
    await page.evaluate(() => starts.length),
    3,
    'swapping performers must preserve the clock',
  )
  await page.mouse.click(640, 200)
  assert.equal(await first.getAttribute('aria-pressed'), 'false')
  await page.mouse.click(225, 200)
  await count(0)
  await page.click('#mix')
  await count(3)
  await page.click('#sound')
  assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Unmute')
  await page.click('#sound')
  await page.click('#clear')
  await count(0)
  console.log(
    'Icons, missed drop, placement, swap, removal, clear, shuffle, mute and synchronized audio passed',
  )
  await page.click('#vr')
  await page.waitForFunction(() => window.session && document.querySelector('.name').hidden, null, {
    timeout: 7000,
  })
  await page.waitForTimeout(800)
  const aim = async (angle) => {
    await page.evaluate((angle) => {
      const controller = quest.controllers.right
      controller.position.set(0, 1.5, -0.32)
      controller.quaternion.set(Math.sin(angle / 2), 0, 0, Math.cos(angle / 2))
    }, angle)
    await page.waitForTimeout(350)
  }
  const trigger = async (value) => {
    await page.evaluate((value) => quest.controllers.right.updateButtonValue('trigger', value), value)
    await page.waitForTimeout(350)
  }
  if (process.env.XR_PREVIEW) await page.screenshot({ path: process.env.XR_PREVIEW })
  await aim(-0.48)
  await trigger(1)
  await aim(0)
  await trigger(0)
  await count(1)
  await aim(0.13)
  await trigger(1)
  await trigger(0)
  await count(0)
  await page.evaluate(() => session.end())
  await page.waitForSelector('.name:visible')
  assert.deepEqual(errors, [])
  console.log('Emulated Quest 3 session, controller drag, trigger removal and exit passed')
} finally {
  await server?.close()
  await browser.close()
}
