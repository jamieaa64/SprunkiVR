import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { questControls, questRuntime } from './quest-controls.mjs'
import { dinosaurs } from '../src/characters/dinosaurs.mjs'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const server = await preview({ preview: { host: '127.0.0.1', port: 4187 } })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true })
  page.setDefaultTimeout(6500)
  const errors = []
  const models = []
  page.on('request', (req) => {
    const match = new URL(req.url()).pathname.match(/\/(deluxe-rig|dinosaur)-.*\.js$/)
    if (match) models.push(match[1])
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript({
    content:
      questRuntime +
      `
 window.starts=[]
 const play=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(when,offset){
   starts.push([this.buffer.sampleRate,this.buffer.numberOfChannels,when,this.context.currentTime])
   return play.call(this,when,offset)
 }`,
  })
  const shot = async (name) => {
    if (process.env.DINO_PREVIEW)
      await page.screenshot({ path: process.env.DINO_PREVIEW + '/' + name + '.png' })
  }
  const tap = (id) => page.tap('#' + id)
  const names = page.locator('.name')
  const lineup = () => page.locator('.name[data-location="stage"]').allTextContents()
  const audio = () => page.textContent('#dino-sound')
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#dino')
  await page.waitForTimeout(600)
  await shot('dino-library')
  await tap('vanilla')
  await names.first().tap()
  await tap('games')
  assert.deepEqual(models, [])
  await tap('dino')
  await page.waitForSelector('#dino-sound')
  assert.deepEqual(models, ['dinosaur'])
  assert.deepEqual(await lineup(), [])
  assert.deepEqual(
    await names.allTextContents(),
    dinosaurs.map((d) => d.name),
  )
  assert.match(await audio(), /Calls/)
  await names.nth(7).hover()
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('paddle tail'))
  await names.first().tap()
  await page.waitForFunction(() => starts.some(([rate]) => rate === 24000))
  await names.nth(1).tap()
  await page.waitForFunction(() => starts.filter(([rate]) => rate === 24000).length === 2)
  const cues = await page.evaluate(() => starts.filter(([rate]) => rate === 24000))
  assert.equal(cues[0][1], 2)
  assert.ok(Math.abs(cues[1][2] - cues[0][2] - 4.8) < 0.05)
  for (const mode of ['Music', 'Blend']) {
    await tap('dino-sound')
    assert.ok((await audio()).includes(mode))
  }
  assert.equal(await page.evaluate(() => starts.filter(([rate]) => rate === 24000).length), 2)
  for (const i of [3, 6, 4, 2, 14]) await names.nth(i).tap()
  await page.waitForFunction(() => !document.querySelector('.name.waiting'), null, { timeout: 9000 })
  await page.waitForTimeout(250)
  await shot('dino-stage')
  assert.equal((await lineup()).length, 7)
  await tap('games')
  await tap('vanilla')
  assert.deepEqual(await lineup(), ['Oren'])
  await page.reload()
  await tap('dino')
  // The saved sound label is already in the hidden footer while the cast loads.
  await page.waitForSelector('body[data-game="dino"]:not(.picking) #dino-sound')
  assert.match(await audio(), /Blend/)
  assert.equal((await lineup()).length, 7)
  await tap('clear')
  await tap('games')
  await tap('vr')
  await page.waitForFunction(() => window.session && document.querySelector('.name').hidden)
  await page.waitForTimeout(500)
  const { menuTap, press } = questControls(page)
  await menuTap(600, 410) // Dinosaur Jam is between Vanilla and OC Deluxe.
  assert.equal(await page.getAttribute('body', 'data-game'), 'dino')
  await press(-1.1025, 1.1, -1.51)
  assert.deepEqual(await lineup(), ['Tyrannosaurus'])
  await press(-2.04, 3.04, -2.67)
  assert.match(await audio(), /Calls/)
  await press(-1.48, 3.04, -2.67)
  assert.equal((await lineup()).length, 7)
  await shot('dino-xr')
  assert.deepEqual(errors, [])
  console.log(
    'Dinosaur Jam passed. Full cast, live audio changes, loop scheduling, independent saves and Quest menu, tiles and shuffle.',
  )
} finally {
  await browser.close()
  await server.close()
}
