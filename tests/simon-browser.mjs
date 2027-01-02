import { randomInt } from 'node:crypto'
import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { commands, galleryPages, sequence } from '../src/arcade/commands.mjs'
import { questControls, questRuntime } from './quest-controls.mjs'

const testPin = String(randomInt(10000, 100000))
process.env.SPRUNKI_PREVIEW_PASSWORD = testPin
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, hasTouch: true })
  const errors = []
  const sent = []
  page.on('request', (r) => {
    if (new URL(r.url()).pathname === '/api/dev-tools') {
      assert.deepEqual(r.postDataJSON(), { pin: testPin })
      return
    }
    if (r.method() !== 'GET' || r.url().includes('skateboard')) sent.push(r.url())
  })
  page.setDefaultTimeout(9000)
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.addInitScript({ content: questRuntime })
  const wait = (ms) => page.waitForTimeout(ms)
  const click = (id) => page.locator('#' + id).click()
  const shot = async (id) => {
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/says-' + id + '.png' })
  }
  const enter = async (text) => {
    await page.fill('#says-input', text)
    await page.press('#says-input', 'Enter')
    return page.textContent('#says output')
  }
  const hear = (text) =>
    page.waitForFunction(
      (expected) => document.querySelector('#says-live').textContent === expected,
      text,
    )
  const checkShows = async (actor) => {
    for (const cmd of ['Watch TV', 'go to the cinema', 'Christmas TV']) {
      assert.equal(await enter(cmd.toLowerCase()), cmd)
      await hear(actor + ' ' + cmd)
      await wait(1400)
    }
  }
  const checkNewMoves = async (actor) => {
    for (const name of ['moonwalk', 'jumping jacks', 'play', 'play chess', 'Macarena']) {
      assert.equal(await enter(name), name)
      await hear(actor + ' ' + name)
      await wait(name === 'Macarena' ? 2980 : 660)
    }
    assert.equal(await enter('unicorn'), 'unicorn')
    await hear(actor + ' unicorn')
    await wait(actor === 'Oren' ? 2100 : 4200)
    await shot('unicorn-' + actor)
  }
  const game = () => page.getAttribute('body', 'data-game')
  await page.goto(server.resolvedUrls.local[0])
  await click('other')
  await wait(500)
  await shot('menu')
  await click('simon')
  await wait(430)
  await shot('pick')
  await click('hero-oren')
  await wait(660)
  await shot('ready')
  assert.deepEqual(await page.locator('#says form button:visible').allTextContents(), ['Clear', 'Go!'])
  assert.equal(await game(), 'simon')
  assert.equal(await page.textContent('#says label'), 'Simon says')
  assert.equal(await page.getAttribute('#says-input', 'placeholder'),
    'Type a word to tell Oren what to do, like Jump, doctor, pizza, bunny or wrap presents')
  await click('says-examples')
  const samples = page.locator('#says-ideas button')
  assert.deepEqual(await samples.allTextContents(), ['Jump', 'Bunny', 'Pizza', 'Doctor', 'Wrap Presents'])
  for (const sample of await samples.all()) {
    await sample.click()
    assert.equal((await page.textContent('#says output')).toLowerCase(), (await sample.textContent()).toLowerCase())
  }
  await click('says-examples')
  assert.equal(await samples.first().isVisible(), false)
  await checkShows('Oren')
  await checkNewMoves('Oren')
  assert.equal(await enter('play golf'), 'play golf')
  await hear('Oren play golf')
  await wait(2350)
  await shot('golf-flight')
  await page.locator('#says-input').pressSequentially('Simon says run and then jump twice! ')
  await page.keyboard.press('Enter')
  assert.match(await page.textContent('#says output'), /run.*jump.*jump/)
  await wait(510)
  await shot('run')
  await page.evaluate(() => {
    const start = AudioBufferSourceNode.prototype.start
    window.sighs = 0
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.sampleRate === 22050 && Math.abs(this.buffer.duration - 0.85) < 0.001)
        window.sighs++
      return start.apply(this, args)
    }
  })
  assert.equal(await enter('eat ramen then drink milk'), 'Ramen  →  Milk')
  await hear('Oren Ramen')
  await hear('Oren Milk')
  assert.equal(await page.evaluate(() => window.sighs), 1)
  assert.equal(await enter('take the underground'), 'Tube')
  await hear('Oren Tube')
  assert.equal(await enter('earthquake then ride the steam train'), 'Earthquake  →  Steam engine')
  await hear('Oren Earthquake')
  await hear('Oren Steam engine')
  assert.match(await enter('pop'), /^pop$/)
  await wait(2770)
  await shot('swell')
  await wait(1350)
  await shot('pop')
  await hear('')
  await shot('back')
  assert.equal(await enter('Ask then answer'), 'ask  →  answer')
  await hear('Oren ask')
  await hear('Oren answer')
  assert.equal(await enter('Fight'), 'fight')
  await hear('Oren fight')
  if (process.env.ARCADE_PREVIEW) {
    await wait(1190)
    await shot('fight')
  }
  assert.equal(await enter('Punch then headbutt'), 'punch  →  headbutt')
  await hear('Oren punch')
  if (process.env.ARCADE_PREVIEW) {
    await wait(1510)
    await shot('punch')
  }
  await hear('Oren headbutt')
  if (process.env.ARCADE_PREVIEW) {
    await wait(1810)
    await shot('headbutt')
  }
  assert.equal(await enter('Butt then tongue'), 'butt  →  tongue')
  await hear('Oren butt')
  if (process.env.ARCADE_PREVIEW) {
    await wait(1710)
    await shot('butt')
  }
  await hear('Oren tongue')
  if (process.env.ARCADE_PREVIEW) {
    await wait(2550)
    await shot('tongue')
  }
  assert.equal(await enter('Throw then give a present'), 'throw  →  give')
  await hear('Oren throw')
  if (process.env.ARCADE_PREVIEW) {
    await wait(2040)
    await shot('throw')
  }
  await hear('Oren give')
  if (process.env.ARCADE_PREVIEW) {
    await wait(3040)
    await shot('give')
  }
  assert.equal(await enter('T-rex'), 't-rex')
  await hear('Oren t-rex')
  if (process.env.ARCADE_PREVIEW) {
    await wait(2610)
    await shot('rex-hello')
    await wait(1510)
    await shot('rex-roar')
    await wait(1040)
    await shot('rex-run')
  }
  assert.equal(await enter('Energetic then love'), 'energetic  →  love')
  await hear('Oren energetic')
  if (process.env.ARCADE_PREVIEW) {
    await wait(1360)
    await shot('laps')
    await wait(3150)
    await shot('dizzy')
    await wait(1580)
    await shot('flop')
  }
  await hear('Oren love')
  assert.equal(await enter('Pick nose'), 'pick nose')
  await hear('Oren pick nose')
  if (process.env.ARCADE_PREVIEW) {
    await wait(1810)
    await shot('nose')
    await wait(1690)
    await shot('tissue')
    await wait(2200)
    await shot('nose-wash')
  }
  assert.equal(await enter('decorate then wrap presents'), 'decorate  →  wrap presents')
  await hear('Oren decorate')
  assert.equal(await enter('boo'), 'boo')
  await hear('Oren boo')
  await wait(2980)
  await shot('hide')
  assert.equal(await enter('angry sad happy scared'), 'angry  →  sad  →  happy  →  scared')
  await hear('Oren angry')
  await enter('stop')
  await hear('Oren stop')
  await hear('')
  assert.match(await enter('<script>qwerty</script>'), /Try/)
  for (const word of ['random', 'surprise me', 'jumpp']) {
    assert.match(await enter(word), /Try again/)
    assert.equal(await page.inputValue('#says-input'), word)
    assert.equal(await page.textContent('#says-live'), '')
  }
  await page.press('#says-input', 'Backspace')
  await page.press('#says-input', 'Enter')
  assert.equal(await page.textContent('#says output'), 'jump')
  assert.equal(await enter('poo then wave'), 'poo  →  wave')
  await hear('Oren poo')
  await wait(2950)
  await shot('flush')
  await wait(2960)
  await shot('wash')
  await hear('Oren wave')
  await click('games')
  await click('simon')
  await click('hero-pinki')
  await page.setViewportSize({ width: 390, height: 844 })
  assert.equal(await page.textContent('#says label'), 'Simon says')
  assert.match(await page.getAttribute('#says-input', 'placeholder'), /tell Pinki what to do/)
  await enter('test@example.com')
  await enter('Simon says SKATEBOARD!')
  await enter('skateboard')
  await enter('strum guitar')
  assert.match(await enter('loook'), /Try again/)
  await page.tap('#says-clear')
  assert.equal(await page.inputValue('#says-input'), '')
  assert.equal(await page.textContent('#says output'), '')
  assert.equal(await page.textContent('#says-live'), '')
  await page.fill('#says-input', 'pick your nose then fight')
  await page.tap('#says-go')
  assert.equal(await page.textContent('#says output'), 'pick nose  →  fight')
  await hear('Pinki pick nose')
  await page.fill('#says-input', 'head butt then punch')
  await page.tap('#says-go')
  assert.equal(await page.textContent('#says output'), 'headbutt  →  punch')
  await hear('Pinki headbutt')
  await page.fill('#says-input', 'stick your tongue out then wiggle your bum')
  await page.tap('#says-go')
  assert.equal(await page.textContent('#says output'), 'tongue  →  butt')
  await hear('Pinki tongue')
  await page.fill('#says-input', 'do subscribe then ride a star')
  await page.tap('#says-go')
  assert.equal(await page.textContent('#says output'), 'subscribe  →  star')
  await hear('Pinki subscribe')
  if (process.env.ARCADE_PREVIEW) {
    await wait(4750)
    await shot('subscribe')
  }
  await hear('Pinki star')
  if (process.env.ARCADE_PREVIEW) {
    await wait(2290)
    await shot('star')
  }
  await page.fill('#says-input', 'trex')
  await page.tap('#says-go')
  await hear('Pinki t-rex')
  if (process.env.ARCADE_PREVIEW) {
    await wait(2650)
    await shot('rex-phone')
  }
  await page.fill('#says-input', 'love')
  await page.tap('#says-go')
  await hear('Pinki love')
  if (process.env.ARCADE_PREVIEW) {
    await wait(4490)
    await shot('love-phone')
  }
  await checkShows('Pinki')
  await checkNewMoves('Pinki')
  assert.equal(await enter('golf'), 'play golf')
  await hear('Pinki play golf')
  await wait(5100)
  await shot('golf-green')
  assert.equal(await enter('look'), 'look')
  await hear('Pinki look')
  await wait(1440)
  await shot('look')
  assert.equal(await enter('speak'), 'speak')
  await hear('Pinki speak')
  await wait(920)
  await shot('speak')
  assert.equal(await enter('die'), 'die')
  await hear('Pinki die')
  await wait(1750)
  await shot('tumble')
  await wait(1610)
  await shot('angel')
  await page.fill('#says-input', 'dance')
  await page.tap('#says-go')
  assert.equal(await page.textContent('#says output'), 'dance')
  await wait(635)
  await shot('phone')
  assert.deepEqual(await page.locator('#says form button:visible').allTextContents(), ['Clear', 'Go!'])
  assert.equal(await page.locator('.says-thumbs button:visible').count(), 29)
  assert.equal(await page.getAttribute('#says-input', 'inputmode'), 'none')
  await page.tap('#says-input')
  assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('#says-input')), false)
  const thumb = (key) => page.locator('.says-thumbs').getByRole('button', { name: key, exact: true }).tap()
  for (const letter of ['J', 'U', 'M', 'O', 'Delete', 'P']) await thumb(letter)
  assert.equal(await page.inputValue('#says-input'), 'jump')
  await page.tap('#says-keyboard')
  assert.equal(await page.isVisible('.says-thumbs'), false)
  await page.evaluate(() => document.dispatchEvent(new Event('padchange')))
  assert.equal(await page.isVisible('.says-thumbs'), false)
  await page.tap('#says-keyboard')
  await thumb('Enter')
  await hear('Pinki jump')
  await click('games')
  await click('regular')
  assert.deepEqual(sent, [])
  for (const key of [...sequence.slice(0, -1), 'x']) await page.keyboard.press(key)
  assert.ok(await page.locator('#vanilla').isVisible())
  for (const key of sequence) await page.keyboard.press(key)
  await page.keyboard.type(testPin)
  await page.waitForSelector('#says aside')
  assert.equal(await game(), 'studio')
  await wait(353)
  await shot('studio-phone')
  const missed = page.locator('.says-history li')
  await click('says-missed')
  assert.equal(await missed.count(), 0)
  await click('says-back')
  await click('says-record-misses')
  await click('says-play')
  await enter('test@example.com')
  await enter('Simon says SKATEBOARD!')
  await enter('skateboard')
  await enter('strum guitar')
  assert.equal(await enter('play music'), 'play music')
  await enter('look')
  await click('says-dev')
  await click('says-missed')
  assert.equal(await missed.first().textContent(), 'skateboard×2')
  assert.ok((await missed.allTextContents()).includes('strum guitar×1'))
  assert.ok(
    !(await missed.allTextContents()).some((text) => text.startsWith('look×') || text.startsWith('play music×') || text.includes('@')),
  )
  await shot('missed-phone')
  await click('says-erase')
  await click('says-back') // Cancel
  assert.equal(await missed.first().textContent(), 'skateboard×2')
  await click('says-back')
  await page.setViewportSize({ width: 1280, height: 760 })
  await click('says-pinki')
  assert.equal(await page.locator('.says-catalogue button').count(), commands.length)
  await click('says-cmd-24')
  await wait(680)
  await shot('gallery')
  await click('says-loop')
  await click('says-replay')
  assert.equal(await page.getAttribute('#says-loop', 'aria-pressed'), 'false')
  for (const c of commands) {
    await click('says-cmd-' + c.id)
    assert.equal(await page.getAttribute('#says-cmd-' + c.id, 'aria-pressed'), 'true')
    assert.ok((await page.textContent('#says strong')).includes('Pinki  •  ' + c.name))
  }
  console.log(
    'Oren, Pinki, command parsing, touch, Konami, gallery and all ' +
      commands.length +
      ' previews passed',
  )
  await click('games')
  await click('regular')
  await click('version')
  assert.ok(await page.locator('#dev-gallery').isVisible())
  assert.equal(await page.locator('#says aside').isVisible(), false)
  await page.reload()
  await click('other')
  await click('simon')
  await click('hero-oren')
  await enter('skateboard')
  await click('games')
  assert.deepEqual(sent, [])
  await click('regular')
  await click('version')
  for (const key of sequence) await page.locator('#secret-pad [aria-label="' + key + '"]').tap()
  await page.keyboard.type(testPin)
  await page.waitForSelector('#says aside')
  assert.equal(await game(), 'studio')
  await click('says-missed')
  assert.equal(await missed.first().textContent(), 'skateboard×2')
  await shot('missed')
  await click('says-back')
  await click('games')
  await click('other')
  await click('vr')
  await page.waitForFunction(() => window.session && document.querySelector('.name').hidden)
  const { menuTap, press, arcadeCard } = questControls(page)
  await wait(450)
  await arcadeCard('simon')
  await menuTap(912, 480)
  assert.equal(await game(), 'simon')
  // Glance down towards the hands, as the board sits below the stage.
  await page.evaluate(async () => {
    // Measure the hands in the original local frame, before tilting the viewer.
    window.space = await session.requestReferenceSpace('local')
    quest.quaternion.set(Math.sin(-0.19), 0, 0, Math.cos(0.19))
  })
  await wait(590)
  await shot('xr')
  // Coordinates in the compact board's local frame, relative to the viewer.
  const metres = 0.44 / 1440
  function keyPosition(x, y, gap = 0) {
    const delta = (312 - y) * metres
    return [
      (x - 720) * metres,
      -0.33 + delta * Math.cos(0.72) + gap * Math.sin(0.72),
      -0.32 - delta * Math.sin(0.72) + gap * Math.cos(0.72),
    ]
  }
  const tap = (x, y) => {
    const [dx, dy, dz] = keyPosition(x, y)
    return press(dx, 2.83 + dy, 0.53 + dz)
  }
  await tap(355, 174) // E
  await tap(156, 297) // A between Q and W
  await tap(226, 416) // Z between A and S
  assert.equal(await page.inputValue('#says-input'), 'eaz')
  await tap(130, 540) // Clear
  assert.equal(await page.inputValue('#says-input'), '')
  assert.equal(await page.textContent('#says output'), '')
  await tap(1353, 174)
  await tap(1213, 174)
  await tap(1353, 174)
  await tap(1210, 540)
  assert.equal(await page.textContent('#says output'), 'pop')
  await tap(224, 174) // W
  await tap(366, 174) // E
  await tap(366, 174) // E
  await tap(1210, 540)
  await hear('Pinki wee')
  // Use the simulated joint poses, without a select or pointer event.
  await page.evaluate(() => (quest.primaryInputMode = 'hand'))
  await wait(400)
  async function fingertip(side, x, y, gap) {
    await page.evaluate(
      ([side, x, y, z]) =>
        new Promise((resolve, reject) => {
          session.requestAnimationFrame((_, frame) => {
            const source = [...session.inputSources].find((s) => s.handedness === side && s.hand)
            if (!source) return reject(new Error('Missing hand'))
            const head = frame.getViewerPose(space).transform.position
            const tip = frame.getJointPose(source.hand.get('index-finger-tip'), space).transform.position
            const hand = quest.hands[side].position
            hand.set(
              hand.x + x + head.x - tip.x,
              hand.y + y + head.y - tip.y,
              hand.z + z + head.z - tip.z,
            )
            resolve()
          })
        }),
      [side, ...keyPosition(x, y, gap)],
    )
    await wait(150)
  }
  await fingertip('left', 355, 174, 0.04)
  await fingertip('left', 355, 174, 0.003)
  await fingertip('left', 496, 174, 0.004)
  assert.equal(await page.inputValue('#says-input'), 'e', 'Holding and sliding should not repeat a tap')
  await fingertip('right', 1353, 174, 0.04)
  // Cross the entire face in one frame, as with a fast physical tap.
  await fingertip('right', 1353, 174, -0.052)
  await fingertip('left', 355, 174, 0.04)
  await fingertip('left', 355, 174, 0.004)
  assert.equal(await page.inputValue('#says-input'), 'epe')
  await shot('fingers')
  // Pinch the handle, move the keyboard right by two key widths and release.
  // The old T position should now type E.
  await fingertip('right', 1240, 64, 0.11)
  await page.evaluate(() => quest.hands.right.updatePinchValue(1))
  await wait(350)
  await fingertip('right', 1240, 64, 0.02)
  await fingertip('right', 1240 + 282, 64, 0.02)
  await page.evaluate(() => quest.hands.right.updatePinchValue(0))
  await wait(350)
  await fingertip('left', 355 + 282, 174, 0.04)
  await fingertip('left', 355 + 282, 174, 0.004)
  assert.equal(await page.inputValue('#says-input'), 'epee', 'Keys should follow the handle')
  await page.evaluate(() => {
    quest.primaryInputMode = 'controller'
  })
  await wait(400)
  await tap(130 + 282, 540)
  assert.equal(await page.inputValue('#says-input'), '')
  // A grip on a letter moves the board without typing. Move it back to centre.
  const [dx, dy, dz] = keyPosition(355 + 282, 174)
  await questControls(page).aim(dx, 2.83 + dy, 0.53 + dz)
  await page.evaluate(() => quest.controllers.right.updateButtonValue('squeeze', 1))
  await wait(240)
  await page.evaluate((shift) => { quest.controllers.right.position.x -= shift }, 282 * metres)
  await wait(240)
  await page.evaluate(() => quest.controllers.right.updateButtonValue('squeeze', 0))
  await wait(240)
  assert.equal(await page.inputValue('#says-input'), '')
  await tap(355, 174)
  assert.equal(await page.inputValue('#says-input'), 'e', 'grip moves the keys with the controller')
  await press(-0.92, 3.04, -2.67)
  assert.ok(await page.evaluate(() => document.body.classList.contains('picking')))
  assert.deepEqual(errors, [])
  for (const key of sequence) {
    for (const value of [1, 0]) {
      await page.evaluate(
        ([key, value]) => {
          const { left, right } = quest.controllers
          if (key.length === 1) right.updateButtonValue(key + '-button', value)
          else
            left.updateAxes(
              'thumbstick',
              key === 'ArrowLeft' ? -value : key === 'ArrowRight' ? value : 0,
              key === 'ArrowUp' ? -value : key === 'ArrowDown' ? value : 0,
            )
        },
        [key, value],
      )
      await wait(180)
    }
  }
  assert.equal(await game(), 'studio')
  await tap(1004, 75)
  await tap(217, 201)
  const secondPage = galleryPages[1].entries[0]
  assert.equal(await page.getAttribute('#says-cmd-' + secondPage.id, 'aria-pressed'), 'true')
  await shot('xr-gallery')
  await tap(143, 530) // Synonyms
  await tap(720, 550) // Animations
  // Return to the first page, then wrap backwards through every topic and page.
  await tap(92, 75)
  for (const { entries } of [...galleryPages].reverse()) {
    await tap(92, 75)
    for (const [slot, cmd] of entries.entries()) {
      await tap(217 + (slot % 3) * 471, 201 + Math.floor(slot / 3) * 151)
      assert.equal(await page.getAttribute('#says-cmd-' + cmd.id, 'aria-pressed'), 'true')
    }
  }
  await tap(552, 530) // Missed words
  assert.equal(await missed.first().textContent(), 'skateboard×2')
  await shot('xr-missed')
  await tap(222, 160)
  assert.equal(await page.getAttribute('#says-record-misses', 'aria-pressed'), 'true')
  await tap(222, 160)
  await tap(950, 530) // Clear list
  await tap(950, 530) // Yes, clear
  assert.equal(await missed.count(), 0)
  await tap(870, 65) // Session
  await tap(222, 160) // Start recording
  assert.equal(await page.getAttribute('#says-record', 'aria-pressed'), 'true')
  await tap(222, 160)
  assert.equal(await page.getAttribute('#says-record', 'aria-pressed'), 'false')
  assert.equal(await page.evaluate(() => localStorage.getItem('sprunkivr.simon.missed.1')), null)
  assert.deepEqual(sent, [])
  assert.deepEqual(errors, [])
  console.log(
    'Touch code, Quest picker, in-world keyboard, animation, controller code and gallery passed',
  )
} finally {
  await browser.close()
  await server.close()
}
