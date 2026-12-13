import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3, Quaternion } from 'three'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const server = await preview({ preview: { host: '127.0.0.1', port: 4181 } })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true })
  const errors = [],
    tracks = new Set()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /Using a synth|pose could not load/.test(msg.text()))
      errors.push(msg.text().slice(0, 210))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    if (r.url().includes('/phase2/')) tracks.add(r.url())
  })
  const shot = async (name) => {
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/' + name + '.png' })
  }
  await page.addInitScript({
    content:
      readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8') +
      `
    window.quest=new IWER.XRDevice(IWER.metaQuest3)
    quest.installRuntime({forceInstall:true})
    const request=navigator.xr.requestSession.bind(navigator.xr)
    navigator.xr.requestSession=async(...args)=>window.session=await request(...args)
    window.starts=[]
    const play=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      window.starts.push(this.buffer.duration)
      return play.apply(this,args)
    }`,
  })
  const click = (id) => page.locator('#' + id).click({ timeout: 4200 })
  const score = () => page.locator('#score').textContent()
  const wait = (ms) => page.waitForTimeout(ms)
  const labels = page.locator('.name')
  const readTown = () => page.evaluate(() => JSON.parse(localStorage.getItem('sprunkivr.city.1')))
  const unlock = async () => {
    const prompt = await page.locator('#prompt').innerText()
    const [a, b] = prompt.match(/\d+/g).map(Number)
    for (const digit of String(a + b)) await click('key-' + digit)
  }
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#phase')
  assert.equal(await labels.count(), 19)
  await shot('vanilla')
  await click('phase')
  await shot('maths')
  await click('key-Back')
  assert.equal(await labels.count(), 19)
  await click('phase')
  await click('key-0')
  await click('key-0')
  assert.match(await page.innerText('#prompt'), /Try again/)
  assert.equal(await labels.count(), 19)
  assert.equal(tracks.size, 0)
  await unlock()
  await click('vanilla')
  assert.equal(await labels.count(), 20)
  assert.equal(await labels.last().innerText(), 'Mr Black')
  await shot('unlocked')
  await click('mix')
  assert.equal(await labels.last().getAttribute('data-location'), 'tile')
  await click('clear')
  await page.evaluate(() => (starts.length = 0))
  await labels.first().click()
  await page.waitForFunction(() => starts.length === 1)
  assert.equal(await page.evaluate(() => starts[0]), 9.6)
  await page.mouse.move(998, 554)
  await page.mouse.down()
  await page.mouse.move(525, 300, { steps: 6 })
  await page.mouse.up()
  await page.waitForFunction(() => starts.length >= 3, null, { timeout: 5500 })
  assert.ok(await page.evaluate(() => starts.slice(-2).every((n) => Math.abs(n - 1920 / 140) < 0.002)))
  await wait(450)
  await shot('phase-2')
  // The stone path replaces the grass without moving the meadow's drop zone.
  await page.mouse.move(843, 553)
  await page.mouse.down()
  await page.mouse.move(907, 180, { steps: 8 })
  await page.mouse.up()
  assert.equal(await labels.nth(17).getAttribute('data-location'), 'meadow')
  await wait(450)
  await shot('phase-2-path')
  assert.equal(await page.evaluate(() => starts.length), 3)
  // All twenty voices must decode without falling back to a synth.
  await click('clear')
  for (let i = 0; i < 20; i += 7) {
    await page.evaluate(
      (i) =>
        Array.from(document.querySelectorAll('.name'))
          .slice(i, i + 7)
          .forEach((b) => b.click()),
      i,
    )
    await page.waitForFunction((n) => starts.length >= n, 3 + Math.min(20, i + 7), { timeout: 6500 })
    await click('clear')
  }
  assert.ok(await page.evaluate(() => starts.slice(1).every((n) => Math.abs(n - 1920 / 140) < 0.002)))
  assert.equal([...tracks].filter((t) => t.endsWith('.wav')).length, 40)
  // The only artwork downloads should be the three states of Mr Black's tile.
  assert.deepEqual(
    [...tracks]
      .filter((t) => t.endsWith('.svg'))
      .map((t) => t.split('/').pop())
      .sort(),
    ['19-a.svg', '19-b.svg', '19-c.svg'],
  )
  await click('games')
  await click('phase')
  await click('vanilla')
  assert.equal(await labels.count(), 19)
  assert.match(await page.getAttribute('#timer', 'aria-label'), /4.8/)
  console.log(
    'Default off, incorrect and correct sums, Mr Black drag, 20 Phase 2 voices and switch off passed',
  )
  await click('games')
  await click('other')
  await wait(250)
  await shot('games')
  await click('blaster')
  await page.waitForSelector('#key-1')
  await unlock()
  await click('hero-J')
  await page.waitForSelector('#tool-auto')
  await shot('blaster')
  await click('tool-auto')
  await page.waitForFunction(() => /[1-9]\d* changed/.test(document.getElementById('score').textContent))
  await shot('transformed')
  await click('tool-start')
  assert.equal(await page.innerText('#tool-start'), 'Resume')
  await click('games')
  await click('blaster')
  await click('hero-E')
  assert.match(await page.innerText('#game-title'), /· E/)
  await click('games')
  await click('hop')
  await wait(250)
  await shot('heroes')
  await click('hero-J')
  await page.waitForSelector('#tool-right')
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(() => /2 \/ 43 m/.test(document.getElementById('score').textContent))
  await page.keyboard.up('ArrowRight')
  await page.tap('#tool-jump')
  await wait(270)
  await shot('hop')
  await click('games')
  await click('city')
  await page.waitForSelector('#tool-home')
  await page.mouse.move(531, 284)
  await page.mouse.down()
  await page.mouse.move(746, 284, { steps: 9 })
  await page.mouse.up()
  const saved = await readTown()
  assert.ok(saved.plots.filter((c) => c.type === 'home').length >= 6)
  await click('tool-track')
  await page.mouse.move(537, 467)
  await page.mouse.down()
  await page.mouse.move(724, 467, { steps: 7 })
  await page.mouse.up()
  await click('tool-train')
  await page.mouse.click(630, 467)
  assert.equal((await readTown()).units.length, 3)
  await shot('city')
  for (const ride of ['Train', 'Car']) {
    await click('tool-ride')
    await click('tool-ride' + ride)
    await page.waitForSelector('#tool-exit')
    assert.match(await score(), new RegExp(ride + ' ride'))
    await wait(900)
    await shot('ride-' + ride)
    await page.tap('#tool-exit')
  }
  await page.reload()
  await click('other')
  await click('city')
  assert.equal(await labels.count(), 19)
  assert.equal((await readTown()).units.length, 3)
  console.log(
    'Blaster transformation, both heroes, platform controls, zoning, adding rail, both rides and reload passed',
  )
  await click('vr')
  await page.waitForFunction(() => window.session && document.querySelector('.name').hidden)
  await wait(500)
  const aim = async (x, y, z, device = 'controllers', side = 'right') => {
    const q = new Quaternion().setFromUnitVectors(
      new Vector3(0, 0, -1),
      new Vector3(x, y - 2.83, z - 0.53).normalize(),
    )
    await page.evaluate(
      ([rot, device, side]) => {
        const source = quest[device][side]
        source.position.copy(quest.position)
        source.quaternion.set(...rot)
      },
      [q.toArray(), device, side],
    )
    await wait(220)
  }
  const press = async (x, y, z) => {
    await aim(x, y, z)
    for (const value of [1, 0]) {
      await page.evaluate((v) => quest.controllers.right.updateButtonValue('trigger', v), value)
      await wait(270)
    }
  }
  // Exercise the world-space controls and game picker with a controller ray.
  // Build a new home one row beyond the road on the right.
  const site = 4 * 13 + 10
  assert.equal((await readTown()).plots[site].type, '')
  await press(0.77, 2, -2.85)
  assert.equal((await readTown()).plots[site].type, 'home')
  await press(0.82, 1.405, -1.16)
  await shot('city-xr')
  assert.ok(await page.locator('#tool-rideTrain').count())
  await press(-0.478, 1.405, -1.16)
  assert.match(await score(), /Train ride/)
  await press(0, 2.12, -1.42)
  await press(-0.92, 3.04, -2.67)
  assert.ok(await page.evaluate(() => document.body.classList.contains('picking')))
  await press(0, 2.01, -1.46)
  await press(-0.53, 1.9, -1.4)
  assert.match(await page.innerText('#game-title'), /Meadow Hop/)
  await page.evaluate(() => (quest.primaryInputMode = 'hand'))
  await wait(400)
  const pinch = async (side, value) => {
    await page.evaluate(([side, value]) => quest.hands[side].updatePinchValue(value), [side, value])
    await wait(250)
  }
  await aim(-0.239, 1.405, -1.16, 'hands', 'left')
  await aim(0.239, 1.405, -1.16, 'hands', 'right')
  await pinch('left', 1)
  const holding = () => page.getAttribute('#tool-right', 'aria-pressed')
  assert.equal(await holding(), 'true')
  await pinch('right', 1)
  await pinch('right', 0)
  assert.equal(await holding(), 'true', 'jumping with the other hand should keep running')
  await pinch('left', 0)
  assert.equal(await holding(), 'false')
  await page.evaluate(() => (quest.primaryInputMode = 'controller'))
  await wait(400)
  await press(-0.92, 3.04, -2.67)
  // Aim at the tilted library in its own 1200 x 900 canvas coordinates.
  const menuTap = (x, y) => {
    const dy = (0.5 - y / 900) * 1.598
    return press((x / 1200 - 0.5) * 2.13, 2.1 + dy * Math.cos(0.32), -1.48 - dy * Math.sin(0.32))
  }
  await menuTap(300, 65)
  await menuTap(600, 820)
  await menuTap(204, 793) // Back
  assert.equal(await page.locator('#phase').getAttribute('aria-pressed'), 'false')
  await menuTap(600, 820)
  const [x, y] = (await page.textContent('#prompt')).match(/\d+/g).map(Number)
  for (const digit of String(x + y)) {
    const i = digit === '0' ? 10 : Number(digit) - 1
    await menuTap(204 + (i % 3) * 396, 340 + Math.floor(i / 3) * 151)
  }
  assert.equal(await labels.count(), 20)
  assert.equal(await page.locator('#phase').getAttribute('aria-pressed'), 'true')
  await menuTap(600, 410)
  await press(1.1025, 0.88, -1.15)
  assert.equal(await labels.last().getAttribute('data-location'), 'stage')
  await press(-1.1025, 1.1, -1.51)
  assert.equal(await labels.first().getAttribute('data-location'), 'stage')
  await wait(700)
  await shot('phase-2-xr')
  await press(1.44, 3.04, -2.67)
  assert.equal(await page.getAttribute('#sound', 'title'), 'Unmute')
  await press(1.44, 3.04, -2.67)
  assert.equal(await page.getAttribute('#sound', 'title'), 'Mute')
  await press(0.92, 3.04, -2.67)
  const occupied = () => page.locator('.name[data-location="stage"]').count()
  assert.equal(await occupied(), 0)
  await press(-1.44, 3.04, -2.67)
  assert.equal(await occupied(), 7)
  await press(-0.92, 3.04, -2.67)
  await menuTap(900, 65)
  await menuTap(204, 500)
  await menuTap(300, 540)
  assert.match(await page.innerText('#game-title'), /Blaster/)
  await press(-0.478, 1.405, -1.16)
  await page.waitForFunction(() => /[1-9]\d* changed/.test(document.querySelector('#score').textContent))
  await press(-0.92, 3.04, -2.67)
  await menuTap(300, 65)
  await menuTap(600, 410)
  await press(-0.92, 3.04, -2.67)
  await menuTap(600, 820)
  assert.equal(await labels.count(), 19)
  await page.evaluate(() => session.end())
  assert.deepEqual(errors, [])
  console.log(
    'Quest emulator zoning, train ride, two-hand Hop, keypad, Phase 2, stage controls and Blaster passed',
  )
} finally {
  await server.close()
  await browser.close()
}
