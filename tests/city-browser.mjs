import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { index } from '../src/arcade/town.mjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 4194, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(48000)
  const tool = (id) => p.locator('#tool-' + id).click()
  const shot = async (name) => {
    if (process.env.ARCADE_PREVIEW)
      await p.screenshot({ path: process.env.ARCADE_PREVIEW + '/' + name + '.png' })
  }
  const town = () => p.evaluate(() => JSON.parse(localStorage.getItem('sprunkivr.city.1')))
  const ready = () => p.waitForSelector('#city-ledger:visible')
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#other')
  await p.click('#city')
  await ready()
  assert.equal(await p.textContent('#city-ledger span:first-child'), '$135')
  await tool('luxury')
  await tool('fountain')
  await p.mouse.move(589, 402)
  await shot('city-range')
  await p.mouse.click(589, 402)
  const start = await town()
  assert.equal(start.plots[index(5, 6)].type, 'fountain')
  assert.equal(start.money, 81)
  await tool('build')
  await tool('land')
  await tool('buy')
  assert.equal((await town()).land, 0)
  await tool('build')
  // The third starting workplace lets the town grow past six residents.
  await p.waitForFunction(() =>
    /[6-9] neighbours/.test(document.querySelector('#city-ledger').textContent),
  )
  await p.waitForFunction(
    () => Number(document.querySelector('#city-ledger span').textContent.slice(1)) >= 100,
  )
  const grown = await town()
  assert.equal(grown.plots[index(5, 6)].progress, 1)
  assert.ok(grown.people >= 6 && grown.people <= 9)
  assert.match(await p.textContent('#city-ledger'), /9 beds/)
  await tool('land')
  await shot('city-land')
  await tool('buy')
  assert.equal((await town()).land, 1)
  await tool('settings')
  await tool('names')
  assert.equal(await p.getAttribute('#tool-names', 'aria-pressed'), 'true')
  await tool('build')
  await p.dblclick('#tool-auto')
  await tool('grab')
  assert.equal(await p.getAttribute('#tool-grab', 'aria-pressed'), 'true')
  let grabbed = false
  // Look for any of the moving neighbours in the central streets.
  search: for (const y of [365, 404, 316, 383, 344, 300, 430]) {
    for (let x = 521; x <= 822; x += 22) {
      await p.mouse.move(x, y)
      await p.mouse.down()
      await p.evaluate(() => new Promise(requestAnimationFrame))
      if ((await p.textContent('#score')).includes(' · Likes ')) {
        grabbed = true
        break search
      }
      await p.mouse.up()
    }
  }
  assert.ok(grabbed)
  await p.mouse.move(790, 250, { steps: 6 })
  await shot('city-grab')
  await p.mouse.move(890, 270, { steps: 3 })
  await p.mouse.up()
  await p.waitForFunction(
    () => !document.querySelector('#score').textContent.includes(' · Likes '),
  )
  // Games destroys the old scene. A fresh town should restore this profile.
  await p.click('#games')
  await p.click('#city')
  await ready()
  await tool('settings')
  assert.equal(await p.getAttribute('#tool-names', 'aria-pressed'), 'true')
  await tool('build')
  assert.match(await p.textContent('#city-ledger'), /9 beds/)
  assert.equal((await town()).land, 1)
  await p.reload()
  await p.click('#other')
  await p.click('#city')
  await ready()
  await tool('settings')
  assert.equal(await p.getAttribute('#tool-names', 'aria-pressed'), 'true')
  await tool('build')
  assert.match(await p.textContent('#city-ledger'), /9 beds/)
  await tool('land')
  assert.match(await p.textContent('#score'), /12 neighbours/)
  await tool('build')
  await shot('city-grown')
  await tool('travel')
  await tool('station')
  assert.equal(await p.getAttribute('#tool-station', 'aria-pressed'), 'true')
  assert.match(await p.textContent('#score'), /beside a rail/)
  await shot('city-station')
  await tool('build')
  for (const [width, height] of [
    [1024, 768],
    [768, 1024],
    [844, 390],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(200)
    const bounds = await p.evaluate(() => {
      const a = document.querySelector('#game-bar').getBoundingClientRect()
      const b = document.querySelector('#games').getBoundingClientRect()
      const tools = document.querySelector('#tools').getBoundingClientRect()
      const buttons = Array.from(document.querySelectorAll('#tools button'), (el) => el.getBoundingClientRect())
      const row = Math.max(...buttons.map((r) => r.top)) - Math.min(...buttons.map((r) => r.top))
      return { hud: a.right, nav: b.left, top: tools.top, bottom: a.bottom, row }
    })
    assert.ok(
      bounds.hud <= bounds.nav && bounds.bottom < bounds.top && bounds.row < 10,
      JSON.stringify({ width, height, bounds }),
    )
    if (width === 390) await shot('city-mobile')
  }
  assert.deepEqual(errors, [])
  console.log(
    'City budgets, construction, neighbours, expansion, grabs, reload and small screens passed',
  )
} finally {
  await browser.close()
  await server.close()
}
