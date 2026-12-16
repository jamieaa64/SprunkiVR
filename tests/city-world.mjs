import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const server = await preview({ preview: { host: '127.0.0.1', port: 4188, strictPort: true } })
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
  assert.equal(await p.getAttribute('#tool-auto', 'aria-pressed'), 'true')
  await p.mouse.dblclick(538, 306)
  await p.waitForSelector('#tool-roomTurn')
  await shot('inside')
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
  await tool('mixed')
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
  assert.equal(await p.getAttribute('#tool-mixed', 'aria-pressed'), 'true')
  assert.match(await p.textContent('#tool-info'), /On/)
  // The front carriage starts on the southern straight.
  await p.mouse.dblclick(412, 523)
  await p.waitForSelector('#tool-exit')
  assert.match(await p.textContent('#score'), /Train ride/)
  await tool('exit')
  assert.deepEqual(errors, [])
  console.log(
    'Contextual house and train entry, toy throw and cleanup, mixed neighbours, info, pan, spin and reset passed',
  )
} finally {
  await browser.close()
  await server.close()
}
