// Run after building the launcher. Only local, player-selected files are read.
import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  const errors = []
  p.on('pageerror', error => errors.push(error.message))
  await p.goto(server.resolvedUrls.local[0])
  const open = async buffer => {
    const selected = p.waitForEvent('filechooser')
    await p.tap('#rail-route')
    await (await selected).setFiles({ name: 'run.json', mimeType: 'application/json', buffer })
  }
  await p.tap('#other')
  await p.tap('#rail')
  await open(Buffer.from('{"version":59}'))
  await p.getByText('Choose a rail-route 0.1 file.').waitFor()
  await open(await readFile('docs/example.rail.json'))
  await p.getByText('Brook Valley', { exact: true }).waitFor()
  await p.tap('#hero-E')
  await p.waitForSelector('#tool-ride[aria-pressed=true]')
  const status = p.locator('#game-bar')
  const initial = await status.innerText()
  assert.match(initial, /Pine Hill/)
  await p.waitForFunction(value => document.querySelector('#game-bar').innerText !== value, initial)
  await p.tap('#tool-drive')
  await p.tap('#tool-brake')
  await p.waitForSelector('#tool-reverse')
  await p.tap('#tool-reverse')
  await p.tap('#tool-go')
  await p.waitForFunction(() => /[1-9]\d* km\/h.*Meadow/.test(document.querySelector('#game-bar').innerText))
  await p.tap('#games')
  await p.tap('#other')
  await p.tap('#rail')
  assert.equal(await p.getAttribute('#rail-free', 'aria-pressed'), 'true')
  await p.tap('#hero-J')
  await p.waitForSelector('#rail-hud')
  assert.deepEqual(errors, [])
  console.log('Mobile file rejection, import, drive, brake, reverse and ordinary Free Play passed')
} finally {
  await browser.close()
  await server.close()
}
