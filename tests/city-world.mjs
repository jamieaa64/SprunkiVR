import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(11000)
  const shot = async (id) => {
    if (process.env.ARCADE_PREVIEW)
      await p.screenshot({ path: process.env.ARCADE_PREVIEW + '/' + id + '.png' })
  }
  const tool = (id) => p.click('#tool-' + id)
  const enter = async () => {
    await p.click('#other')
    await p.click('#city')
    await p.waitForSelector('#tool-auto')
    await p.evaluate(() => new Promise(requestAnimationFrame))
  }
  const drag = async (x, y, u, v) => {
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(u, v, { steps: 6 })
    await p.mouse.up()
  }
  await p.goto(server.resolvedUrls.local[0])
  await enter()
  // The front carriage starts on the southern straight.
  await p.mouse.click(412, 523)
  assert.equal(await p.locator('#tool-exit').count(), 0, 'releasing early cancels boarding')
  await p.mouse.down()
  await p.waitForFunction(() => document.querySelector('#score').textContent.includes('Hold to drive'))
  await p.waitForSelector('#tool-exit')
  await p.mouse.up()
  assert.match(await p.textContent('#score'), /Train ride/)
  await tool('exit')
  assert.equal(await p.getAttribute('#tool-auto', 'aria-pressed'), 'true')
  const toolbar = () => p.locator('#tools button').evaluateAll((buttons) =>
    buttons.map((b) => b.id.slice('tool-'.length)),
  )
  const main = ['auto', 'zones', 'luxury', 'travel', 'land', 'erase', 'settings']
  assert.deepEqual(await toolbar(), main)
  assert.equal(await p.textContent('#tool-auto span'), 'Click')
  await tool('zones')
  assert.deepEqual(await toolbar(), ['home', 'shop', 'park', 'build'])
  assert.deepEqual(await p.locator('#tools small').allTextContents(), ['$12', '$16', '$10'])
  await tool('home')
  await p.mouse.click(589, 402, { button: 'right' })
  assert.deepEqual(await toolbar(), main)
  assert.equal(await p.getAttribute('#tool-auto', 'aria-pressed'), 'true')
  assert.equal(await p.textContent('#city-ledger span:first-child'), '$135')
  await p.dblclick('#tool-auto')
  assert.deepEqual(await toolbar(), ['move', 'grab', 'use', 'ride', 'build'])
  await tool('move')
  await p.mouse.dblclick(538, 306)
  assert.equal(await p.getAttribute('#tool-move', 'aria-pressed'), 'true', 'Move ignores homes')
  await p.mouse.click(538, 306, { button: 'right' })
  await p.mouse.move(538, 306)
  await shot('hover')
  await p.mouse.down()
  await p.waitForFunction(() => document.querySelector('#score').textContent.includes('Hold to enter'))
  await p.waitForTimeout(175)
  await shot('entering')
  await p.mouse.up()
  await p.waitForTimeout(620)
  assert.equal(await p.locator('#tool-roomTurn').count(), 0, 'short click cancels entry')
  await p.mouse.down()
  await p.waitForSelector('#tool-roomTurn')
  await p.mouse.up()
  await shot('inside')
  const cash = async () => Number((await p.innerText('#score')).match(/\$(\d+)$/)[1])
  const startCash = await cash()
  await p.mouse.move(640, 475)
  await p.mouse.down()
  await p.mouse.move(900, 292, { steps: 5 })
  await p.mouse.move(640, 475, { steps: 5 })
  await p.waitForFunction(() => document.getElementById('score').textContent.includes('Release to tidy'))
  await p.mouse.up()
  await p.waitForFunction(() => document.getElementById('score').textContent.includes('Thank you'))
  const prize = (await cash()) - startCash
  assert.ok([1, 2, 3].includes(prize))
  assert.match(await p.innerText('#score'), new RegExp('\\+\\$' + prize))
  await shot('tidy-cash')
  await p.mouse.move(640, 475)
  await p.mouse.down()
  await p.waitForFunction(
    () =>
      document.querySelector('#score').textContent.includes('throw') &&
      document.querySelector('#score').textContent.startsWith('Release'),
  )
  await p.mouse.move(900, 292, { steps: 5 })
  await p.mouse.up()
  await p.waitForFunction(() => document.querySelector('#score').textContent.includes('Tidying'))
  await p.waitForFunction(() => document.querySelector('#score').textContent.includes('Walk'))
  await p.keyboard.down('w')
  await p.waitForTimeout(260)
  await p.keyboard.up('w')
  await tool('roomTurn')
  await tool('exit')
  await p.dblclick('#tool-auto')
  await tool('use')
  for (const [x, y, place] of [
    [590, 306, 'bakery'],
    [803, 390, 'office'],
    [479, 390, 'pizzeria'],
  ]) {
    await p.waitForTimeout(140)
    await p.mouse.click(x, y)
    await p.waitForSelector('#tool-roomTurn')
    assert.equal(await p.innerText('#tool-exit'), 'Leave ' + place)
    await p.waitForTimeout(350)
    await shot('inside-' + place)
    await tool('exit')
  }
  await tool('build')
  await tool('settings')
  // Pack selection now lives alongside the other mini-games in the album.
  assert.equal(await p.locator('#tool-mixed').count(), 0)
  assert.match(await p.textContent('#city-ledger'), /neighbour/i)
  await tool('info')
  await tool('info')
  assert.match(await p.textContent('#tool-info'), /On/)
  await shot('neighbours')
  await drag(937, 421, 790, 330)
  await p.mouse.wheel(118, 0)
  await p.waitForTimeout(140)
  await shot('rotated')
  await tool('reset')
  await p.reload()
  await enter()
  await tool('settings')
  assert.match(await p.textContent('#city-ledger'), /neighbour/i)
  assert.match(await p.textContent('#tool-info'), /On/)
  await tool('build')
  await tool('luxury')
  await tool('goals')
  await tool('award-pond')
  assert.match(await p.textContent('#score'), /Finish a duck pond/)
  await tool('luxury')
  await tool('pond')
  await p.mouse.click(589, 402)
  await tool('carousel')
  await p.mouse.click(640, 402)
  await p.waitForFunction(
    () => document.querySelector('#tool-goals').textContent.includes('ready'),
    null,
    { timeout: 27000 },
  )
  await tool('goals')
  assert.match(await p.textContent('#tool-award-pond'), /\$20/)
  await shot('city-goals')
  await tool('award-pond')
  assert.match(await p.textContent('#tool-award-pond'), /Won/)
  await p.reload()
  await enter()
  await tool('luxury')
  await tool('goals')
  assert.match(await p.textContent('#tool-award-pond'), /Won/)
  await tool('luxury')
  await shot('city-attractions')
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [768, 1024],
    [1280, 720],
  ]) {
    await p.setViewportSize({ width, height })
    for (const id of ['goals', 'luxury']) {
      await tool(id)
      const clipped = await p.locator('#tools button').evaluateAll((nodes) =>
        nodes
          .filter((node) => {
            const rect = node.getBoundingClientRect()
            return rect.left < 0 || rect.right > innerWidth || rect.bottom > innerHeight || rect.top < 0
          })
          .map((n) => n.id),
      )
      assert.deepEqual(clipped, [])
      if (width === 390) await shot('city-phone-' + id)
    }
  }
  assert.deepEqual(errors, [])
  console.log(
    'Compact dock, zones, right-click, Move, Use, hold to drive, toy cleanup and settings passed',
  )
} finally {
  await browser.close()
  await server.close()
}
