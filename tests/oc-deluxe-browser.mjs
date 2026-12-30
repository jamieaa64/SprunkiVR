import assert from 'node:assert/strict'
import { questControls, questRuntime } from './quest-controls.mjs'
import { chromium } from 'playwright'
import { createServer, preview } from 'vite'
import { musicBank, ocBank } from '../scripts/game-assets.mjs'
import { existsSync, readFileSync } from 'node:fs'

const cards = ocBank((await musicBank('all')).files)
const reference = '.local-packs/oc-deluxe/pack.json'
const originals = existsSync(reference) ? JSON.parse(readFileSync(reference, 'utf8')) : null
assert.equal(cards.length, 45)
const server = await preview({ preview: { host: '127.0.0.1', port: 5291 } })
const dashboard = await createServer({ server: { host: '127.0.0.1', port: 5192 } })
await dashboard.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 824 } })
  const errors = []
  const models = []
  page.on('request', (req) => {
    const match = new URL(req.url()).pathname.match(/\/(deluxe-rig|dinosaur)-.*\.js$/)
    if (match) models.push(match[1])
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('Using a synth')) errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
    if (
      r.url().startsWith(server.resolvedUrls.local[0]) &&
      /\.local-packs|\.wav|\.sb3/.test(r.url())
    )
      errors.push(r.url())
  })
  await page.addInitScript({ content: questRuntime })
  await page.addInitScript(() => {
    window.started = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      const b = this.buffer
      const data = b.getChannelData(0)
      window.started.push([
        b.duration,
        data.subarray(data.length / 2).some((x) => Math.abs(x) > 0.0001),
        this.loop,
        args[1],
      ])
      return start.apply(this, args)
    }
  })
  const click = (id) => page.locator('#' + id).click()
  const name = (text) => page.getByRole('button', { name: text, exact: true })
  const shot = async (n) => {
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/' + n + '.png' })
  }
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#oc-deluxe')
  await page.waitForTimeout(400)
  await shot('shelf')
  assert.ok(await page.locator('#oc-deluxe img').evaluate((img) => img.naturalWidth > 0))
  assert.equal(
    await page.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => r.name.includes('/oc-deluxe/')),
    ),
    false,
  )
  // Switch shelves during the first stage build. Resuming the same setup
  // must not attach a second cast or play music over the picker.
  await page.evaluate(async () => {
    const pause = scheduler.yield
    let called = false
    scheduler.yield = async function () {
      called = true
      document.getElementById('other').click()
      return pause.call(this)
    }
    try {
      document.getElementById('vanilla').click()
      await new Promise(resolve => requestAnimationFrame(resolve))
      if (!called || !document.body.classList.contains('picking') || window.started.length)
        throw Error('Music stage launched after cancellation')
    } finally {
      scheduler.yield = pause
    }
  })
  await click('regular')
  await click('vanilla')
  await name('Oren').waitFor()
  assert.equal(await page.locator('.name').count(), 19)
  await name('Oren').click()
  await click('games')
  assert.deepEqual(models, [])
  await click('oc-deluxe')
  await page.waitForSelector('body[data-deluxe]', { state: 'attached' })
  assert.deepEqual(models, ['deluxe-rig'])
  assert.equal(await page.locator('.name').count(), 44)
  assert.equal(await name('Black?').count(), 0)
  assert.equal(await name('Real').count(), 1)
  assert.equal(await page.locator('.name[aria-pressed=true]').count(), 0)
  const sizes = [
    [390, 844],
    [844, 390],
    [1360, 824],
  ]
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(250)
    const overlaps = await page.locator('.name').evaluateAll((ns) => {
      const boxes = ns.map((n) => n.getBoundingClientRect())
      return ns
        .filter((n, i) =>
          boxes.some(
            (b, j) =>
              i < j &&
              b.top < boxes[i].bottom &&
              b.bottom > boxes[i].top &&
              b.left < boxes[i].right &&
              b.right > boxes[i].left,
          ),
        )
        .map((n) => n.textContent)
    })
    assert.deepEqual(overlaps, [], String(width) + ' overlapping labels ' + overlaps)
  }
  await page.evaluate(() => (window.started = []))
  await name('leafen').click()
  await page.waitForFunction(() => window.started.length)
  const [duration, tail] = await page.evaluate(() => window.started[0])
  assert(Math.abs(duration - 9.6) < 0.001 && tail)
  for (const c of ['rose', 'moch', 'bluey', 'Zane', 'casi', 'berry']) await name(c).click()
  await page.waitForFunction(() => window.started.length === 7)
  await page.waitForTimeout(600)
  await shot('deluxe-stage')
  await click('games')
  await click('vanilla')
  await name('Oren').waitFor()
  assert.equal(await name('Oren').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('.name[aria-pressed=true]').count(), 1)
  await click('games')
  await click('phase')
  const [x, y] = (await page.innerText('#prompt')).match(/\d+/g).map(Number)
  for (const digit of String(x + y)) await click('key-' + digit)
  await click('allow-phase2')
  await click('parent-done')
  await click('oc-deluxe')
  await page.waitForSelector('body[data-deluxe]', { state: 'attached' })
  assert.equal(await page.locator('.name').count(), 45)
  assert.equal(await page.locator('.name[aria-pressed=true]').count(), 7)
  await click('clear')
  await name('Zane').click()
  await name('Black?').click()
  await page.waitForFunction(
    () =>
      document.body.dataset.phase === '2' &&
      window.started.some(([t]) => Math.abs(t - 96 / 7) < 0.001),
  )
  await page.mouse.move(555, 320)
  await page.mouse.down()
  await page.mouse.move(640, 180, { steps: 6 })
  await page.mouse.up()
  assert.equal(await name('Black?').getAttribute('data-location'), 'meadow')
  assert.equal(await name('Zane').getAttribute('data-location'), 'stage')
  assert.equal(await page.getAttribute('body', 'data-phase'), '1')
  await page.waitForTimeout(600)
  await shot('deluxe-black-daylight')
  await click('games')
  await click('dino')
  await page.waitForSelector('body[data-game="dino"]:not(.picking)')
  assert.equal(await page.locator('.name').count(), 20)
  assert.equal(await name('Meteor').count(), 1)
  await click('games')
  await click('oc-deluxe')
  await page.waitForSelector('body[data-deluxe]', { state: 'attached' })
  assert.equal(await page.locator('body').getAttribute('data-phase'), '1')
  await click('clear')
  await click('mix')
  assert.equal(await page.locator('.name[aria-pressed=true]').count(), 7)
  const validated = await page.evaluate(async (cards) => {
    const audio = new AudioContext()
    const files = new Set(cards.flatMap((c) => [c.icon, ...c.tracks.flat()]).filter(Boolean))
    for (const path of files) {
      if (path.endsWith('.mp3')) {
        const buf = await audio.decodeAudioData(await (await fetch(path)).arrayBuffer())
        if (!buf.duration) throw Error(path)
      } else {
        const img = new Image()
        img.src = path
        await img.decode()
        if (img.naturalWidth !== 256 || img.naturalHeight !== 256) throw Error(path)
      }
    }
    await audio.close()
    return files.size
  }, cards)
  assert.equal(validated, 175)
  await page.goto(dashboard.resolvedUrls.local[0] + '__dev/#characters/oc-deluxe/oc-22')
  await page.waitForSelector('#banks a[aria-current][href="#characters/oc-deluxe"]')
  assert.equal(await page.locator('#cast a').count(), 45)
  assert.equal(await page.innerText('#character-name'), 'moch')
  await page.evaluate(async () => {
    const { Group } = await import('/node_modules/three/build/three.module.js')
    const { makeTile } = await import('/src/tile.ts')
    const { deluxe } = await import('/src/characters/deluxe.ts')
    const root = new Group(), bench = new Group()
    const tile = makeTile(root, bench, 0, true, deluxe[0].color, deluxe[0])
    const icon = group => group.children[0].children.find(m => Array.isArray(m.material)).material[1].map
    if (icon(root) || icon(bench)) throw Error('Tile allocated before the stage opened')
    const show = (active, held) => tile.update(active, held, false, 1, false, false)
    show(false, false)
    const ready = icon(root)
    show(false, true)
    if (!ready || icon(root) !== ready || icon(bench)) throw Error('Duplicate Deluxe picture')
    show(true, false)
    const used = icon(bench)
    show(false, false)
    show(true, false)
    if (!used || ready === used || icon(bench) !== used) throw Error('Missing or rebuilt grey tile')
  })
  // Sample the actual rig through both phrases. Ignore the mouth toggle:
  // every performer should have another way to express their part.
  const performances = await page.evaluate(async () => {
    const { resources } = await import('/src/characters/resources.ts')
    const { phrase, nightPhrase } = await import('/src/mix.mjs')
    const bank = resources('oc-deluxe')
    let count = 0
    for (const night of [false, true]) {
      const duration = night ? nightPhrase : phrase
      for (const card of bank.cards) {
        if (card.index === bank.bossIndex && !night) continue // shared meadow visitor
        const { root, animate } = bank.performer(card.index, night)
        const label = card.name + (night ? ' night' : ' day')
        const sample = (time, energy = 0.8) => {
          animate(time, energy, true)
          root.updateMatrixWorld(true)
          const values = []
          root.traverse((obj) => {
            if (obj.isGroup) values.push(...obj.matrix.elements)
            if (obj.isMesh) values.push(obj.material.color.getHex(), obj.material.emissive?.getHex() ?? 0)
          })
          if (!values.every(Number.isFinite)) throw Error('Invalid pose: ' + label)
          return values.map((v) => Math.round(v * 1e6)).join(',')
        }
        const idle = sample(-1, 0)
        const first = sample(0.24)
        for (const start of [0, duration]) {
          const poses = new Set()
          for (let i = 0; i < 32; i++) poses.add(sample(start + duration * (i + 0.37) / 32))
          if (poses.size < 2) throw Error('No movement: ' + label)
        }
        if (sample(0.24) !== first) throw Error('Seek changed pose: ' + label)
        if (sample(-1, 0) !== idle) throw Error('Did not reset: ' + label)
        if (card.id === 'oc-27' && !night) {
          const trim = (t) => {
            animate(t, 1, true)
            const colours = []
            root.traverse((obj) => {
              if (obj.isMesh && obj.material.vertexColors) colours.push(obj.material.color.getHex())
            })
            return colours.join(',')
          }
          if (trim(1.93) === trim(phrase + 1.93)) throw Error('Neon repeated the first take')
          if (trim(0.25) !== trim(phrase + 0.25)) throw Error('Neon missed the yellow cue')
        }
        if (card.id === 'oc-16') {
          animate(duration / 10, 1, true)
          const [kiki, bodua] = root.children.map((child) => child.getObjectByName('oc-16-head'))
          if (Math.abs(kiki.position.y - bodua.position.y) < 15) throw Error('Lost duet response')
        }
        count++
      }
    }
    return count
  })
  assert.equal(performances, 89)
  // Semi Hemi nods through each phrase, then swaps the singing mouth.
  await page.evaluate(async () => {
    const { resources } = await import('/src/characters/resources.ts')
    const bank = resources('oc-deluxe')
    const slot = bank.cards.findIndex((card) => card.name === 'semi hemi')
    const rig = bank.performer(slot, false)
    const head = rig.root.getObjectByName('oc-31-head')
    const near = (value, expected, context) => {
      if (!(Math.abs(value - expected) < 1e-6)) throw Error(context + ': ' + value)
    }
    const { phrase } = await import('/src/mix.mjs')
    const pink = head.getObjectByName('pink-smile')
    const cyan = head.getObjectByName('cyan-smile')
    const singer = head.getObjectByName('singing-mouth')
    for (const xr of [false, true]) {
      rig.animate(-1, 0, xr)
      const y = head.position.y
      const pitch = head.rotation.x
      for (const beat of [0, 1, 2.5, 14, 16, 18, 29, 32, 1]) {
        rig.animate(beat * phrase / 16, 1, xr)
        const inverted = beat >= 16 && beat < 32
        near(Math.cos(head.rotation.z), inverted ? -1 : 1, 'held half-turn')
        near(head.parent.rotation.z, 0, 'upright body')
        if (beat === 1 && head.rotation.x >= pitch) throw Error('Missing nod')
        if (beat === 2.5 && head.position.y <= y) throw Error('Missing lift')
        if (pink.visible !== inverted || cyan.visible === inverted || !singer.children[0].visible)
          throw Error('Wrong singing mouth at beat ' + beat)
        near(Math.cos(head.rotation.z + singer.rotation.z), 1, 'lower mouth sings')
      }
      // Check each recording against its first and last audible spin clicks.
      for (const [offset, first, last, start] of [
        [0, 4.226, 4.674, 0],
        [phrase, 4.262, 4.710, -Math.PI],
      ]) {
        rig.animate(offset + first - 0.01, 1, xr)
        near(head.rotation.z, start, 'hold before first click')
        rig.animate(offset + first + 0.09, 1, xr)
        if (head.rotation.z > start - 0.2) throw Error('Spin lagged behind the sound')
        rig.animate(offset + (first + last) / 2, 1, xr)
        near(head.rotation.z, start - Math.PI / 2, 'clockwise handoff')
        if (!pink.visible || !cyan.visible || singer.children[0].visible)
          throw Error('Both mouths should close for the turn')
        rig.animate(offset + last, 0, xr)
        near(head.rotation.z, start - Math.PI, 'land on last click')
      }
      rig.animate(phrase * 1.5, 0, xr)
      near(head.rotation.z, -Math.PI, 'hold through silence')
      if (!pink.visible || !cyan.visible || singer.children[0].visible) throw Error('Resting mouths')
      rig.animate(-1, 0, xr)
      near(head.rotation.z, 0, 'waiting')
      rig.animate(0.3, 0, xr, { talking: true, kiss: 0 })
      near(head.rotation.z, 0, 'visitor')
    }
    // A side-on freeze would leave the six locks pointing up and down.
    const { Box3 } = await import('/node_modules/three/build/three.module.js')
    const bounds = new Box3().setFromObject(bank.figure(slot), true)
    if (bounds.max.x - bounds.min.x < 0.8 * (bounds.max.y - bounds.min.y))
      throw Error('Static Semi Hemi froze mid-turn')
    const night = bank.performer(slot, true)
    night.animate(0.6, 1, true)
    if (Math.abs(night.root.getObjectByName('oc-31-head').rotation.z) > 0.1)
      throw Error('Phase 2 should not spin')
  })
  assert.match(await page.innerText('#story'), /Mard and Sky/)
  assert.equal(
    await page.getAttribute('#story a', 'href'),
    'https://sprunki-fanon.fandom.com/wiki/Moch',
  )
  await page.locator('#find-character').fill('Parker')
  assert.equal(await page.innerText('#cast a'), 'bailey')
  await page.locator('#find-character').fill('')
  await page.waitForSelector('#artwork figure')
  await page.locator('#model').press('ArrowRight')
  await click('freeze')
  await shot('deluxe-dashboard')
  await click('reset-pose')
  if (originals) {
    await click('compare-costume')
    assert.equal(await page.innerText('#freeze'), 'Play with sound')
    assert(await page.locator('#artwork figure:last-child').isHidden())
    await shot('deluxe-compare')
    await page.click('#phases a:last-child')
    await page.locator('#cast a[href="#characters/oc-deluxe/oc-5/2"]').click()
    await page.waitForSelector('#character-name:text-is("lily")')
    assert.equal(await page.innerText('#freeze'), 'Play with sound')
    assert.equal(await page.getAttribute('#compare-costume', 'aria-pressed'), 'true')
    assert.match(await page.innerText('#changes'), /keypad/)
    await shot('lily-compare')
    await page.locator('#cast a[href="#characters/oc-deluxe/oc-22/2"]').click()
    await page.click('#phases a:first-child')
    await page.waitForSelector('#cast a[aria-current][href="#characters/oc-deluxe/oc-22"]')
    await click('compare-costume')
    assert.equal(await page.locator('#artwork figure:last-child').isVisible(), !originals[21].motion)
  } else {
    assert.ok(await page.locator('#compare-costume').isHidden())
    assert.equal(await page.locator('#artwork .portrait-tile').count(), 1)
  }
  // Scrub across the phrase boundary, then start the real loop from that
  // position. The Scratch drawing and the 3D rig share this playhead.
  const seek = (seconds) => page.locator('#song-position').evaluate((input, t) => {
    input.value = t
    input.dispatchEvent(new Event('input'))
  }, seconds)
  if (originals?.[21].motion) {
    assert.equal(await page.locator('#cast [data-motion]').count(), 5)
    const canvas = page.locator('#artwork canvas')
    await canvas.waitFor()
    await seek(1.9)
    const frame = await canvas.getAttribute('data-frame')
    const pixels = await canvas.evaluate((c) => c.toDataURL())
    await seek(6.7)
    assert.notEqual(await canvas.getAttribute('data-frame'), frame)
    assert.notEqual(await canvas.evaluate((c) => c.toDataURL()), pixels)
    await click('freeze')
    await page.waitForSelector('#loop-sound:has-text("Mute")')
    await page.waitForFunction(() => document.querySelector('#song-position').valueAsNumber > 6.8)
    const [length, audible, looped, offset] = await page.evaluate(() => window.started.at(-1))
    assert.ok(looped && audible && Math.abs(length - 9.6) < 0.001)
    assert.equal(offset, 6.7)
    await click('freeze')
    const held = await page.inputValue('#song-position')
    await page.waitForTimeout(150)
    assert.equal(await page.inputValue('#song-position'), held)
    await page.locator('#cast a[href$="/oc-31"]').click()
    await page.waitForSelector('#reference-note:has-text("still only")')
    assert.equal(await canvas.count(), 0)
    await click('loop-sound')
    await page.waitForSelector('#loop-sound:has-text("Mute")')
    await page.waitForFunction(() => document.querySelector('#song-position').valueAsNumber > 0.1)
    await page.locator('#cast a[href$="/oc-22"]').click()
    await page.waitForSelector('#loop-sound:has-text("Play with sound")')
    await click('compare-costume')
  }
  await page.evaluate(() => (window.started = []))
  await page.locator('#audition button').first().click()
  await page.waitForSelector('#audition button:has-text("Stop")')
  await page.waitForFunction(() => window.started.length === 1)
  assert.equal(await page.innerText('#freeze'), 'Pause')
  await page.click('#phases a:last-child')
  await page.waitForSelector('#changes:has-text("140 BPM")')
  if (originals?.[21].motion) assert.equal(await page.locator('#cast [data-motion]').count(), 4)
  await page.evaluate(() => (window.started = []))
  await page.locator('#audition button').first().click()
  await page.waitForSelector('#audition button:has-text("Stop")')
  await page.waitForFunction(() => window.started.length === 1)
  await page.locator('#find-character').fill('leafen')
  assert.equal(await page.locator('#cast a').count(), 1)
  await page.locator('#find-character').fill('')
  for (const card of cards)
    for (const night of [false, true]) {
      const hash = '#characters/oc-deluxe/oc-' + card.number + (night ? '/2' : '')
      await page.evaluate((hash) => {
        location.hash = hash
      }, hash)
      await page.waitForSelector('#cast a[aria-current][href="' + hash + '"]')
      assert.equal(await page.innerText('#character-name'), card.name)
      assert.equal(
        await page.locator('#audition button').count(),
        card.number === 20 && !night ? 0 : card.tracks[Number(night && card.number !== 20)].length,
      )
      if (originals)
        assert.equal(
          await page.locator('#artwork img').first().getAttribute('src'),
          '/.local-packs/oc-deluxe/' + originals[card.number - 1].poses[Number(night)],
        )
      if (card.number === 20 && !night) {
        assert.match(await page.innerText('#changes'), /Sprunki Jump/)
        assert.match(
          await page
            .locator('#artwork .portrait-tile i')
            .evaluate((el) => el.style.backgroundImage),
          /sprunkis\.webp/,
        )
      }
      assert.doesNotMatch(await page.innerText('#profile'), /undefined|NaN/)
    }
  // Jump offers the two original packs. Only Blaster gets the OC-only selection.
  await page.goto(server.resolvedUrls.local[0])
  await click('other')
  await click('cards')
  await click('mix-packs')
  for (const game of ['hop', 'city', 'blaster']) {
    await click('packs-' + game)
    for (const key of ['sprunki', 'dino'])
      assert.equal(await page.getAttribute('#mix-' + key, 'aria-pressed'), 'true')
    if (game === 'hop') assert.equal(await page.locator('#mix-oc-deluxe').count(), 0)
    else assert.equal(await page.getAttribute('#mix-oc-deluxe', 'aria-pressed'), 'true')
  }
  await click('mix-sprunki')
  await click('mix-dino')
  await click('mix-oc-deluxe')
  assert.equal(await page.getAttribute('#mix-oc-deluxe', 'aria-pressed'), 'true')
  await click('packs-hop')
  assert.equal(await page.getAttribute('#mix-sprunki', 'aria-pressed'), 'true')
  await shot('packs-three')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('packs-phone')
  await click('mix-done')
  await click('album-back')
  await page.setViewportSize({ width: 1360, height: 824 })
  await click('city')
  await page.waitForSelector('#city-ledger')
  await page.waitForTimeout(450)
  await shot('city-mixed')
  await click('games')
  await click('blaster')
  await click('hero-E')
  await page.waitForSelector('#tool-voice0')
  assert.ok((await page.textContent('#tool-voice0')).startsWith(cards[0].name))
  assert.ok((await page.textContent('#tool-voice1')).startsWith(cards[1].name))
  await click('games')
  await page.reload()
  await click('phase')
  const [a, b] = (await page.innerText('#prompt')).match(/\d+/g).map(Number)
  for (const digit of String(a + b)) await click('key-' + digit)
  assert.equal(await page.getAttribute('#allow-phase2', 'aria-pressed'), 'true')
  assert.equal(await page.locator('#allow-dino-phase2,#allow-oc-phase2').count(), 0)
  await shot('parents-all')
  await click('parent-done')
  await click('cards')
  await click('mix-packs')
  await click('packs-blaster')
  assert.equal(await page.getAttribute('#mix-sprunki', 'aria-pressed'), 'false')
  await click('mix-sprunki')
  await click('mix-dino')
  await click('mix-done')
  await click('album-back')
  await click('other')
  await click('blaster')
  await click('hero-E')
  await page.waitForSelector('#tool-voice2')
  assert.match(await page.textContent('#tool-voice0'), /Oren/)
  assert.ok((await page.textContent('#tool-voice2')).startsWith(cards[0].name))
  assert.ok((await page.textContent('#tool-voice5')).startsWith(cards[1].name))
  await page.waitForTimeout(300)
  await shot('blaster-mixed')
  await click('tool-start')
  await page.waitForTimeout(1100)
  await click('games')
  await click('cards')
  await click('mix-packs')
  await click('packs-blaster')
  await click('mix-sprunki')
  await click('mix-dino')
  await click('next-cast')
  await click('next-cast')
  await click('mix-done')
  await click('album-back')
  await click('blaster')
  await click('hero-E')
  await page.waitForSelector('#tool-voice0')
  assert.ok((await page.textContent('#tool-voice5')).startsWith(cards[44].name))
  await click('games')
  await click('hop')
  await click('hero-J')
  await page.waitForSelector('#tool-right')
  await page.waitForTimeout(600)
  await shot('hop-oc')
  await page.goto(server.resolvedUrls.local[0])
  await click('vr')
  await page.waitForFunction(() => window.session && document.querySelector('.name').hidden)
  await page.waitForTimeout(550)
  const { menuTap, press, aim } = questControls(page)
  await menuTap(990, 425)
  await page.waitForSelector('body[data-deluxe]', { state: 'attached' })
  await press(0, 1.05, -1.58)
  await page.waitForFunction(() => document.querySelector('.name[aria-pressed=true]'), null, {
    timeout: 5000,
  })
  assert.equal(await page.locator('.name[aria-pressed=true]').textContent(), 'beep')
  await press(-0.501, 0.9, -1.35)
  await page.waitForFunction(() => document.body.dataset.phase === '2', null, { timeout: 4500 })
  await aim(-0.565, 1.79, -2.44)
  await page.evaluate(() => quest.controllers.right.updateButtonValue('trigger', 1))
  await page.waitForTimeout(250)
  await aim(1.25, 1.76, -4.65)
  await page.evaluate(() => quest.controllers.right.updateButtonValue('trigger', 0))
  await page.waitForFunction(() => document.body.dataset.phase === '1', null, { timeout: 4500 })
  assert.equal(
    await page.locator('.name:text-is("Black?")').getAttribute('data-location'),
    'meadow',
  )
  assert.equal(await page.locator('.name:text-is("beep")').getAttribute('data-location'), 'stage')
  assert.deepEqual(errors, [])
  console.log(
    validated,
    'production files decoded. All 89 OC performances, dashboard, both phases, roster, audio, layouts, mix isolation and simulated Quest selection passed.',
  )
} finally {
  await browser.close()
  await dashboard.close()
  await server.close()
}
