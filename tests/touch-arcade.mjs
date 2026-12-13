import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const server = await preview({ preview: { host: '127.0.0.1', port: 4195, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const phone = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  const errors = []
  phone.on('pageerror', (e) => errors.push(e.message))
  const tap = (id) => phone.tap('#' + id)
  const snap = async (name) => {
    if (process.env.ARCADE_PREVIEW)
      await phone.screenshot({ path: process.env.ARCADE_PREVIEW + '/stick-' + name + '.png' })
  }
  const stick = phone.locator('#move-stick')
  const knob = phone.locator('#move-stick span')
  const center = async (selector, id = 1) => {
    const r = await phone.locator(selector).boundingBox()
    assert.ok(r, selector + ' should be on screen')
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, id }
  }
  const cd = await phone.context().newCDPSession(phone)
  const fingers = (type, ...touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints })
  const off = async () => {
    assert.equal(await knob.evaluate((k) => k.style.transform), '')
    assert.equal(await stick.evaluate((k) => k.classList.contains('held')), false)
  }
  await phone.goto(server.resolvedUrls.local[0])
  await tap('phase')
  const [a, b] = (await phone.textContent('#prompt')).match(/\d+/g).map(Number)
  for (const digit of String(a + b)) await tap('key-' + digit)
  await tap('allow-phase2')
  await tap('parent-done')
  await tap('other')
  await tap('hop')
  await tap('hero-E')
  await stick.waitFor()
  assert.equal(await stick.getAttribute('data-axis'), 'x')
  assert.equal(await phone.isVisible('#tool-right'), false)
  const rest = await center('#move-stick')
  const right = { ...rest, x: rest.x + 55, y: rest.y - 35 }
  const jump = await center('#tool-jump', 2)
  await fingers('touchStart', rest)
  await fingers('touchMove', right)
  await phone.waitForFunction(
    () => /[2-9] \/ 43 m/.test(document.querySelector('#score').textContent),
    null,
    { timeout: 3500 },
  )
  await fingers('touchStart', right, jump)
  await phone.waitForTimeout(160)
  assert.equal(await stick.evaluate((k) => k.classList.contains('held')), true)
  await snap('hop')
  await fingers('touchEnd')
  await off()
  await fingers('touchStart', rest)
  await fingers('touchMove', right)
  await fingers('touchCancel')
  await off()
  await tap('games')
  assert.equal(await stick.isVisible(), false)
  await tap('blaster')
  await tap('hero-J')
  await stick.waitFor()
  assert.equal(await stick.getAttribute('data-axis'), 'xz')
  await fingers('touchStart', rest)
  await fingers('touchMove', right)
  await phone.waitForFunction(() => document.querySelector('#tool-start').textContent === 'Pause')
  await fingers('touchStart', right, { x: 293, y: 391, id: 2 })
  await phone.waitForTimeout(260)
  await snap('blaster')
  await fingers('touchEnd')
  await off()
  await phone.setViewportSize({ width: 844, height: 390 })
  await phone.waitForTimeout(350)
  await snap('landscape')
  await tap('games')
  await tap('city')
  await phone.locator('#tool-ride').waitFor()
  assert.equal(await stick.isVisible(), false)
  await tap('tool-ride')
  await tap('tool-rideTrain')
  await stick.waitFor()
  assert.equal(await stick.getAttribute('data-axis'), 'x')
  await snap('ride')
  await tap('tool-exit')
  await stick.waitFor({ state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('Touch movement, second-finger jump and aim, cancellation, rotation and city ride passed')
} finally {
  await browser.close()
  await server.close()
}
