import assert from 'node:assert/strict'
import { chromium, firefox } from 'playwright'
import { preview } from 'vite'

const useFirefox = process.argv.includes('--firefox')
const browser = useFirefox
  ? await firefox.launch()
  : await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const server = await preview({ preview: { host: '127.0.0.1', port: 4196 } })
try {
  const errors = []
  for (const picking of [false, true]) {
    const page = await browser.newPage()
    page.setDefaultTimeout(10000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.addInitScript((picking) => {
      const devices = navigator.mediaDevices
      const headphones = { kind: 'audiooutput', deviceId: 'phones', label: 'Headphones' }
      window.sinks = []
      window.tones = 0
      window.mic = 0
      devices.getUserMedia = () => window.mic++
      // Count test notes without making noise or routing to physical headphones.
      OscillatorNode.prototype.start = () => window.tones++
      OscillatorNode.prototype.stop = () => {}
      devices.enumerateDevices = async () => [{ kind: 'audiooutput', deviceId: '' }]
      if (picking) {
        // Model a browser that grants one output and requires a media element.
        delete AudioContext.prototype.setSinkId
        devices.selectAudioOutput = async () => headphones
        const set = HTMLMediaElement.prototype.setSinkId
        HTMLMediaElement.prototype.setSinkId = function (id) {
          window.sinks.push(id)
          window.player = this
          return set.call(this, '')
        }
      } else {
        devices.selectAudioOutput = undefined
        AudioContext.prototype.setSinkId = async (id) => window.sinks.push(id)
      }
    }, picking)
    const response = await page.goto(server.resolvedUrls.local[0])
    assert.match(response.headers()['permissions-policy'], /microphone=\(\)/)
    await page.click('#output')
    const list = page.locator('#audio-device')
    assert.equal(await list.inputValue(), '')
    if (picking) {
      await page.click('#audio-find')
      await page.waitForFunction(() => window.player?.currentTime > 0)
      await page.evaluate(() => {
        navigator.mediaDevices.selectAudioOutput = async () => {
          throw new DOMException('Cancelled', 'NotAllowedError')
        }
      })
      await page.click('#audio-find')
      assert.match(await page.textContent('#audio-status'), /unchanged/)
    } else {
      assert.equal(await page.isVisible('#audio-find'), false)
      assert.match(await page.textContent('#audio-note'), /system output/)
      await page.evaluate(() => {
        navigator.mediaDevices.enumerateDevices = async () => [
          { kind: 'audioinput', deviceId: 'input' },
          { kind: 'audiooutput', deviceId: 'phones', label: 'Headphones' },
        ]
        navigator.mediaDevices.dispatchEvent(new Event('devicechange'))
      })
      await list.selectOption('phones')
      assert.equal(await list.locator('option').count(), 2)
    }
    assert.equal(await list.inputValue(), 'phones')
    await page.click('#audio-test')
    assert.equal(await page.evaluate(() => window.tones), 1)
    await page.keyboard.press('Escape')
    await page.click('#vanilla')
    await page.click('#sound')
    await page.click('#output')
    assert.equal(await list.inputValue(), 'phones')
    await page.click('#audio-test')
    assert.match(await page.textContent('#audio-status'), /muted/)
    assert.equal(await page.evaluate(() => window.tones), 1)
    await list.selectOption('')
    await page.waitForFunction(() => !document.querySelector('#output').hasAttribute('data-custom'))
    assert.deepEqual(await page.evaluate(() => window.sinks), ['phones', ''])
    assert.equal(await page.evaluate(() => window.mic), 0)
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('System fallback, direct and bridged outputs, cancellation, mute and microphone privacy passed')
} finally {
  await browser.close()
  await server.close()
}
