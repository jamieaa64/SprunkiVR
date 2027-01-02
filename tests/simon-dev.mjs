import { randomInt } from 'node:crypto'
import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { commands, gallery, groups } from '../src/arcade/commands.mjs'

const testPin = String(randomInt(10000, 100000))
process.env.SPRUNKI_PREVIEW_PASSWORD = testPin
const server = await preview({ preview: { host: '127.0.0.1', port: 4198 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (new URL(r.url()).pathname === '/api/dev-tools') {
      assert.deepEqual(r.postDataJSON(), { pin: testPin })
      return
    }
    if (r.method() !== 'GET' || /skateboard|jummp|sprunkidev/i.test(r.url())) errors.push(r.url())
  })
  const tap = (id) => page.tap('#' + id)
  const shot = async (name) => {
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/dev-' + name + '.png' })
  }
  const profile = async () => {
    await tap('players')
    const name = await page.textContent('#profile-0')
    await tap('rename')
    return name
  }
  const unlock = async () => {
    for (const key of 'sprunkidev') await tap('letter-' + (key.charCodeAt(0) - 97))
    await page.keyboard.type(testPin)
    await page.waitForSelector('#says aside')
  }
  const play = async () => {
    await tap('other')
    await tap('simon')
    await tap('hero-oren')
    await page.waitForSelector('#says-input')
  }
  const type = async (text) => {
    await page.locator('#says-input').blur()
    await page.keyboard.type(text)
    assert.equal(await page.inputValue('#says-input'), text)
    await page.keyboard.press('Enter')
    return page.textContent('#says output')
  }
  await page.goto(server.resolvedUrls.local[0])
  const before = await profile()
  await unlock()
  await shot('phone')
  assert.equal(await page.getAttribute('#says-record-misses', 'aria-pressed'), 'false')
  await tap('says-aliases')
  const aliases = await page.locator('.says-catalogue section span:visible').allTextContents()
  assert.deepEqual(
    aliases,
    gallery.map((c) => c.aliases.join(', ')),
  )
  await shot('synonyms')
  await tap('says-aliases')
  await page.selectOption('#says-jump', { label: groups.at(-1) })
  assert.ok(await page.locator('.says-catalogue').evaluate((el) => el.scrollTop > 0))
  await tap('says-record-misses')
  assert.equal(await page.getAttribute('#says-record-misses', 'aria-pressed'), 'true')
  assert.equal(await page.locator('.says-catalogue button').count(), commands.length)
  await page.fill('#says-search', 'Food & drink')
  assert.deepEqual(
    await page.locator('.says-catalogue button:visible').allTextContents(),
    gallery.filter((c) => c.group === 'Food & drink').map((c) => c.name),
  )
  await page.fill('#says-search', 'dance')
  assert.equal(await page.textContent('.says-catalogue button[aria-pressed=true]'), 'dance')
  await page.fill('#says-search', 'tyrannosaurus')
  assert.deepEqual(await page.locator('.says-catalogue button:visible').allTextContents(), ['t-rex'])
  assert.match(await page.textContent('.says-details'), /tyrannosaurus rex/)
  await page.fill('#says-search', 'jummp')
  assert.deepEqual(await page.locator('.says-catalogue button:visible').allTextContents(), ['jump'])
  assert.match(await page.textContent('.says-catalogue [role=status]'), /Closest match/)
  await tap('says-session')
  assert.equal(await page.getAttribute('#says-record', 'aria-pressed'), 'false')
  await tap('says-record')
  await tap('says-assist')
  await shot('session')
  await tap('games')
  await play()
  assert.ok(await page.isVisible('#says-stop'))
  assert.equal(await page.isVisible('#says-gallery'), false)
  assert.equal(await page.getAttribute('#says-dev', 'aria-expanded'), 'false')
  await tap('says-dev')
  assert.equal(await page.isVisible('#says-gallery'), true)
  assert.equal(await page.getAttribute('#says-dev', 'aria-expanded'), 'true')
  assert.equal(await page.getAttribute('#says-loop', 'aria-pressed'), 'true')
  await tap('says-loop')
  await tap('says-play')
  await tap('says-dev')
  assert.equal(await page.getAttribute('#says-loop', 'aria-pressed'), 'true')
  await tap('says-play')
  assert.equal(await page.isVisible('#says-input'), true)
  assert.equal(await type('jummp'), 'Closest match · jump')
  assert.equal(await type('doze off'), 'Closest match · sleep')
  assert.match(await type('skateboard'), /Try again/)
  await tap('says-clear')
  await shot('record')
  await tap('says-stop')
  assert.match(await type('skateboard'), /Try again/)
  await tap('says-clear')
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForSelector('.says-thumbs button')
  assert.equal(await page.getAttribute('#says-input', 'inputmode'), 'none')
  const letter = (name) => page.locator('.says-thumbs').getByRole('button', { name, exact: true }).tap()
  for (const key of ['R', 'U', 'X', 'Delete', 'N', 'Space', 'J', 'U', 'M', 'P']) await letter(key)
  await shot('landscape')
  assert.equal(await page.inputValue('#says-input'), 'run jump')
  await tap('says-go')
  assert.equal(await page.textContent('#says output'), 'run  →  jump')
  for (const [width, height] of [
    [320, 480],
    [320, 568],
    [390, 844],
    [480, 320],
    [650, 580],
    [720, 720],
    [768, 1024],
    [1024, 768],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(250)
    await shot('tablet-' + width)
    const rects = await page
      .locator('.says-line,.says-thumbs > div')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))
    const [form, left, right] = rects
    assert.ok(left.bottom <= height && right.right <= width)
    assert.ok(left.right < right.left && left.left >= 0 && form.top >= 0)
    assert.equal(await page.getAttribute('#says-input', 'inputmode'), 'none')
    assert.equal(await page.locator('.says-thumbs button:visible').count(), 29)
    const centres = await page.locator('.says-thumbs button').evaluateAll((keys) =>
      Object.fromEntries(keys.map((key) => {
        const { x, width } = key.getBoundingClientRect()
        return [key.textContent, x + width / 2]
      })),
    )
    assert.ok(centres.Enter > centres.M && centres.Enter > centres.P - width / 20)
    for (const [lower, a, b] of ['AQW', 'ZAS', 'HYU', 'NHJ']) {
      assert.ok(Math.abs(centres[lower] - (centres[a] + centres[b]) / 2) < 1, lower)
    }
    assert.ok(
      form.bottom <= left.top || (form.left >= left.right && form.right <= right.left),
      JSON.stringify(rects),
    )
  }
  await page.setViewportSize({ width: 768, height: 1024 })
  await tap('games')
  assert.equal(await profile(), before)
  await page.keyboard.type('SpRunKideV')
  await page.waitForSelector('#says aside')
  await shot('dev-tablet')
  await page.setViewportSize({ width: 844, height: 390 })
  await shot('dev-landscape')
  await tap('says-session')
  const rows = page.locator('.says-history li')
  assert.deepEqual(await rows.allTextContents(), ['skateboardMiss', 'doze off≈ sleep', 'jummp≈ jump'])
  await shot('session-landscape')
  await tap('says-tab-attempts')
  assert.deepEqual(await rows.allTextContents(), ['skateboard'])
  await page.reload()
  await play()
  assert.ok(!(await page.isVisible('#says-stop')))
  assert.equal(await page.isVisible('#says-dev'), false)
  assert.match(await type('jummp'), /Try again/)
  await tap('games')
  await profile()
  await unlock()
  await tap('says-session')
  assert.equal(await rows.count(), 0)
  await tap('says-tab-attempts')
  assert.deepEqual(await rows.allTextContents(), ['skateboard'])
  assert.deepEqual(errors, [])
  console.log(
    'Phone and hardware unlock, catalogue search, session controls, privacy, split keys and local miss history passed',
  )
} finally {
  await browser.close()
  await server.close()
}
