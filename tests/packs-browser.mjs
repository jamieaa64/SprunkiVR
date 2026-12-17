import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { questControls, questRuntime } from './quest-controls.mjs'
const server = await preview({ preview: { host: '127.0.0.1', port: 4195, strictPort: false } })
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await b.newPage({ viewport: { width: 1360, height: 824 }, hasTouch: true })
  page.setDefaultTimeout(16000)
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.addInitScript({
    content:
      questRuntime +
      `
 window.starts=[]
 const play=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(when,offset){
   const entry={when,offset,duration:this.buffer.duration,rate:this.playbackRate.value,hz:this.buffer.sampleRate}
   this.addEventListener('ended',()=>entry.stopped=true)
   starts.push(entry)
   return play.call(this,when,offset)
 }`,
  })
  const click = async (id) => {
    await page.locator('#' + id).click()
    // A new game may still be loading its module after the click.
    await page.locator('#library[aria-busy]').waitFor({state: 'detached'})
  }
  const wait = (ms) => page.waitForTimeout(ms)
  const shot = async (id) => {
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/' + id + '.png' })
  }
  const names = page.locator('.name')
  const saved = () =>
    page.evaluate(() => {
      const read = (name) => {
        const entry = document.cookie.split('; ').find((e) => e.startsWith(name + '='))
        return entry && JSON.parse(decodeURIComponent(entry.split('=')[1]))
      }
      return { ...read('sprunkivr_p0').album, xp: read('sprunkivr_p0_blaster')?.xp ?? 0 }
    })
  await page.goto(server.resolvedUrls.local[0])
  const credits = page.locator('#credits')
  const panel = page.locator('#credits-panel')
  assert.match(await credits.innerText(), /Based on Sprunki by NyankoBfLol/)
  assert.doesNotMatch(await credits.innerText(), /So Far So Good/)
  await click('credits')
  assert.ok(await panel.isVisible())
  assert.match(await panel.innerText(), /So Far So Good created the music game that inspired Sprunki/)
  assert.match(await panel.innerText(), /independent fan game based on Sprunki by NyankoBfLol/)
  assert.equal(await panel.locator('a[href*="github.com"]').count(), 0)
  assert.match(await panel.innerText(), /CC BY-SA 2.0/)
  assert.match(await panel.innerText(), /GPL v2 or later/)
  for (const [label, notice] of [
    ['GPL v2 or later', 'GNU GENERAL PUBLIC LICENSE'],
    ['Three.js · MIT', 'three.js authors'],
    ['Fredoka · SIL OFL 1.1', 'SIL OPEN FONT LICENSE'],
  ]) {
    const url = await panel.getByRole('link', { name: label }).evaluate((link) => link.href)
    assert.equal(new URL(url).origin, new URL(page.url()).origin)
    const response = await page.request.get(url)
    assert.ok(response.ok() && (await response.text()).includes(notice), label)
  }
  await page.keyboard.press('Escape')
  assert.ok(await panel.isHidden())
  assert.ok(await credits.evaluate((button) => button === document.activeElement))
  await click('cards')
  await wait(650)
  assert.equal(await page.locator('#card-19').count(), 0)
  await shot('cards-start')
  await page.setViewportSize({ width: 390, height: 844 })
  await click('card-17')
  await shot('cards-mobile')
  await page.setViewportSize({ width: 1360, height: 824 })
  await click('album-back')
  await click('vanilla')
  await names.first().click()
  await click('games')
  await click('phase')
  const [x, y] = (await page.innerText('#prompt')).match(/\d+/g).map(Number)
  for (const digit of String(x + y)) await click('key-' + digit)
  await click('allow-phase2')
  await click('allow-dino-phase2')
  await click('parent-done')
  await click('dino')
  assert.equal(await names.last().textContent(), 'Meteor')
  for (const i of [0, 1, 3, 7, 4, 2, 19]) await names.nth(i).click()
  await page.waitForFunction(() => !document.querySelector('.name.waiting'))
  assert.equal(await page.getAttribute('body', 'data-phase'), '2')
  await wait(680)
  await shot('zombie-stage')
  await names.last().click()
  assert.equal(await page.getAttribute('body', 'data-phase'), '2')
  await page.mouse.move(1088, 627)
  await page.mouse.down()
  await page.mouse.move(640, 185, { steps: 6 })
  await page.mouse.up()
  assert.equal(await names.last().getAttribute('data-location'), 'meadow')
  assert.equal(await page.getAttribute('body', 'data-phase'), '1')
  await click('games')
  await click('cards')
  await wait(300)
  await shot('cards')
  await click('pack-dino')
  await click('card-7')
  await click('card-flip')
  await wait(600)
  await shot('cards-dino')
  await click('equip-pack')
  assert.equal((await saved()).pack, 'dino')
  await click('other')
  await click('city')
  assert.match(await page.textContent('#city-ledger'), /dinosaurs/)
  await wait(540)
  await shot('dino-city')
  await click('games')
  await click('hop')
  await click('hero-E')
  await wait(400)
  await shot('dino-hop')
  await click('games')
  await click('blaster')
  await click('hero-J')
  await page.evaluate(() => {
    window.starts = []
    // Exercise the ordinary-hit branch for the dinosaurs, then the zombie branch for Sprunkis.
    window.savedRandom = Math.random
    Math.random = () => 0.35 + window.savedRandom() * 0.65
  })
  await click('tool-auto')
  await page.waitForFunction(() => starts.length > 6)
  await shot('dino-blaster')
  const starts = await page.evaluate(() => window.starts)
  assert(starts.every((s) => s.hz === 24000))
  assert(starts.some((s) => s.when - starts[0].when > 4))
  for (const s of starts)
    assert(
      Math.abs(
        (s.when - s.offset / s.rate - starts[0].when) / 4.8 -
          Math.round((s.when - s.offset / s.rate - starts[0].when) / 4.8),
      ) < 0.001,
    )
  await page.waitForSelector('#tool-tempo', { timeout: 60000 })
  assert.match(await page.textContent('#city-ledger'), /Lv 2/)
  assert.equal(await page.locator('#run-xp').evaluate((el) => el.value), 1)
  await wait(300)
  await shot('blaster-upgrade')
  await click('tool-tempo')
  await click('tool-start')
  await wait(380)
  assert(await page.evaluate(() => starts.every((s) => s.stopped)))
  const xp = (await saved()).xp
  assert(xp >= 5)
  assert.equal((await saved()).dinoFoil, 1 << 19)
  await page.evaluate(() => {
    Math.random = window.savedRandom
  })
  await click('tool-start')
  await wait(400)
  await click('games')
  await wait(200)
  assert(await page.evaluate(() => starts.every((s) => s.stopped)))
  await click('cards')
  await click('pack-sprunki')
  await click('equip-pack')
  await click('album-back')
  await click('blaster')
  await click('hero-E')
  await page.evaluate(() => {
    window.starts = []
    const random = Math.random
    Math.random = () => 0.12 + random() * 0.21
  })
  await click('tool-auto')
  await page.waitForFunction(() => starts.some((s) => s.rate > 1.4))
  await wait(400)
  await shot('blaster-loop')
  const cues = await page.evaluate(() => window.starts)
  assert.equal(cues[0].rate, 1)
  assert(cues.some((s) => s.rate > 1.4 && Math.abs(s.when - cues[0].when - 4.8) < 0.05))
  await page.waitForFunction(
    () =>
      JSON.parse(
        decodeURIComponent(
          document.cookie
            .split('; ')
            .find((e) => e.startsWith('sprunkivr_p0='))
            .split('=')[1],
        ),
      ).album.sprunkiFoil > 0,
  )
  for (let upgrades = 0; upgrades < 9; upgrades++) {
    await page.waitForSelector('[data-kind=boost], #tool-again', { timeout: 60000 })
    if (await page.isVisible('#tool-again')) break
    await page.locator('[data-kind=boost]').first().click()
  }
  await page.waitForSelector('#tool-again', { timeout: 10000 })
  assert.match(await page.textContent('#score'), /All clear!/)
  assert.match(await page.getAttribute('#round-end', 'aria-label'), /You did it! Wave 5 of 5/)
  await wait(360)
  assert.match(await page.textContent('#city-ledger'), /Lv [4-7]/)
  const earned = await saved()
  assert.equal(earned.sprunkiFoil, (1 << 19) - 1)
  await shot('blaster-end')
  await click('tool-again')
  await page.waitForSelector('#tool-start')
  assert.match(await page.textContent('#city-ledger'), /♥ 4/)
  assert.equal((await saved()).xp, earned.xp)
  assert.match(await page.textContent('#city-ledger'), /Lv 1/)
  await click('tool-buy')
  assert.match(await page.textContent('#city-ledger'), /♥ 5/)
  assert.equal(await page.isVisible('#tool-buy'), false)
  await page.reload()
  await click('cards')
  assert.equal((await saved()).xp, earned.xp)
  assert.equal(await page.locator('#card-19').count(), 1)
  await click('album-back')
  await click('vr')
  await page.waitForFunction(() => window.session && document.querySelector('.name').hidden)
  await wait(540)
  const { menuTap } = questControls(page)
  await menuTap(895, 820)
  assert.equal(await page.locator('#card-0').count(), 1)
  await menuTap(810, 204)
  await menuTap(830, 450)
  await shot('cards-xr')
  await menuTap(650, 800)
  assert.equal((await saved()).pack, 'dino')
  assert.deepEqual(errors, [])
  console.log(
    'Cards, Meteor and daylight, dinosaur City, Hop and Blaster, quantised loops, XP, pause, reload and Quest pack selection passed',
  )
} finally {
  await b.close()
  await server.close()
}
