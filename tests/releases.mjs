import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { recordings, targets } from '../src/targets.mjs'
import { packageGame, validTarget } from '../scripts/release.mjs'
import { history, markUploaded } from '../scripts/release-history.mjs'

// Decode each unique take against its source once. A padded or shifted
// opening can put the parts out of time even if the game still launches.
async function checkAudio(page, audio) {
  await page.route('**/all/source/*/*.wav', (route) => {
    const file = new URL(route.request().url()).pathname.slice('/all/source/'.length)
    return route.fulfill({ path: join('public', file), contentType: 'audio/wav' })
  })
  await page.evaluate(async (files) => {
    const context = new OfflineAudioContext(2, 1, 48000)
    const decode = async (file) => context.decodeAudioData(await (await fetch(file)).arrayBuffer())
    for (const file of files) {
      const source = await decode('source/' + file.replace(/\.mp3$/, '.wav'))
      const packed = await decode(file)
      if (
        source.numberOfChannels !== packed.numberOfChannels ||
        Math.abs(source.duration - packed.duration) > 0.002
      )
        throw Error(
          'Changed channels or duration in ' +
            file +
            ' ' +
            source.duration +
            ' vs ' +
            packed.duration,
        )
      for (let channel = 0; channel < packed.numberOfChannels; channel++) {
        const a = source.getChannelData(channel)
        const b = packed.getChannelData(channel)
        let energy = 0,
          error = 0
        for (let i = 0; i < Math.min(a.length, b.length); i += 4) {
          energy += a[i] ** 2
          error += (a[i] - b[i]) ** 2
        }
        if (error > energy * 0.1)
          throw Error('Check timing or encoding in ' + file + ' ' + error / energy)
      }
    }
  }, audio)
}

assert.ok(!validTarget('constructor', '1.0'))
assert.ok(!validTarget('all', '../1'))
const dir = await mkdtemp(join(tmpdir(), 'sprunki-test-'))
const root = join(dir, 'site')
await mkdir(root)
const server = await preview({
  configFile: false,
  root: dir,
  build: { outDir: root },
  preview: { host: '127.0.0.1', port: 4289 },
})
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  for (const id of Object.keys(targets)) {
    const row = await packageGame(id, '1.0-test', dir)
    const path = join(root, id)
    const zip = join(dir, row.file)
    execFileSync('unzip', ['-q', zip, '-d', path])
    const files = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' }).trim().split('\n')
    assert.ok(files.includes('index.html'))
    for (const licence of ['three', 'fredoka'])
      assert.ok(files.includes('licences/' + licence + '.txt'))
    assert.ok(!files.some((f) => /emulator|dashboard|__dev|\.map$/.test(f)))
    assert.ok(!files.some(file => file.startsWith('oc-deluxe/')))
    assert.ok(!files.includes('covers/oc-deluxe.webp'))
    assert.ok(!files.some((file) => /\/deluxe-rig-.*\.js$/.test(file)))
    assert.ok(!files.some(file => file.endsWith('.wasm') || file.includes('licences/cheetah.txt')))
    assert.equal(files.includes('licences/rail.txt'), id === 'rail' || id === 'all' || id === 'hop')
    for (const name of ['chess', 'js-chess-engine'])
      assert.equal(files.includes('licences/' + name + '.txt'), id === 'chess' || id === 'all')
    const audio = files.filter((f) => /\.(mp3|wav)$/.test(f))
    const unique = new Map()
    for (const source of recordings(id).sort()) {
      const hash = createHash('sha256')
        .update(await readFile(join('public', source)))
        .digest('hex')
      if (!unique.has(hash)) unique.set(hash, source)
    }
    const expected = [...unique.values()].map((f) => f.replace(/\.wav$/, '.mp3'))
    assert.deepEqual(audio.sort(), expected.sort(), id + ' packaged recordings')
    assert.ok(row.bytes < 12_000_000, id + ' compressed ZIP budget')
    const scripts = files.filter((f) => f.endsWith('.js'))
    for (const f of scripts) {
      const source = await readFile(join(path, f), 'utf8')
      assert.doesNotMatch(source, /__dev\/|installRuntime|XRDevice|\/api\/(room|relay)/)
      for (const { guide } of Object.values(targets))
        assert.ok(!source.includes(guide.intro), 'Game guide in ' + f)
    }
    for (const mode of ['hop', 'blaster', 'city', 'rail', 'chess', 'simon', 'bakery', 'pizza', 'nightscape', 'moonlight']) {
      assert.equal(
        scripts.some((f) => f.startsWith('assets/' + mode + '-')),
        id === 'all' ||
          id === mode ||
          ((id === 'city' || id === 'rail') && (mode === 'bakery' || mode === 'pizza')) ||
          (id === 'vanilla' && mode === 'nightscape') ||
          (id === 'dino' && mode === 'moonlight'),
        mode + ' in ' + id,
      )
    }
    const page = await browser.newPage({ viewport: { width: 1080, height: 740 } })
    const errors = []
    const music = []
    page.on('console', (m) => {
      if (m.text().includes('Using a synth')) errors.push(m.text())
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (/\.(wav|mp3)$/.test(r.url())) music.push(r.url())
      if (r.status() >= 400) errors.push(r.url())
    })
    page.on('request', (r) => {
      if (!new URL(r.url()).pathname.startsWith('/' + id + '/')) errors.push(r.url())
    })
    page.setDefaultTimeout(9000)
    await page.goto(server.resolvedUrls.local[0] + id + '/index.html?game=vanilla')
    if (id === 'all') await page.click('#games')
    const game = id === 'all' ? 'vanilla' : id
    await page.waitForSelector('#' + game)
    if (id !== 'all') assert.equal(await page.isVisible('#other'), false)
    await page.click('#settings')
    await page.waitForSelector('#settings-phase')
    assert.equal(await page.locator('#dashboard,#settings-dev,#settings-multi').count(), 0)
    await page.click('#settings-back')
    await page.click('#' + game)
    if (['hop', 'blaster'].includes(game)) {
      const [a, b] = (await page.innerText('#prompt')).match(/\d+/g).map(Number)
      for (const digit of String(a + b)) await page.click('#key-' + digit)
      assert.equal(await page.isVisible('#allow-multiplayer'), false)
      await page.click('#allow-phase2')
      await page.click('#parent-done')
    }
    if (game === 'simon') await page.click('#hero-oren')
    if (['hop', 'blaster', 'rail', 'chess'].includes(game)) await page.click('#hero-E')
    await page.waitForSelector('body[data-game="' + game + '"]:not(.picking)')
    if (['vanilla', 'dino'].includes(game)) await page.locator('.name').first().click()
    if (game === 'chess') {
      await page.keyboard.press('Space')
      await page.keyboard.press('ArrowUp')
      await page.keyboard.press('Space')
      await page.waitForFunction(() => document.querySelector('#score').textContent.includes('Thinking'))
      await page.waitForFunction(() => document.querySelector('#score').textContent.includes('Your turn'))
    }
    if (game === 'rail') {
      await page.click('#tool-line')
      await page.click('#tool-market')
      await page.waitForSelector('#rail-hud[data-menu=market]')
      assert.equal(await page.locator('#tool-bakery,#tool-pizza').count(), 0)
      await page.click('#tool-back')
    }
    if (game === 'blaster') await page.click('#tool-auto')
    // Jump starts in silence. Resume a rescued friend to hear the daytime mix.
    if (game === 'hop') {
      assert.equal(music.length, 0)
      await page.evaluate(() => {
        const run = [1, 7, 1, 1, 8, 0, 0, 0, 1, 0]
        localStorage.setItem('sprunkivr.itch.hop.sprunkivr_p0_hop', JSON.stringify({ hop: 15, run }))
      })
      await page.reload()
      await page.click('#hop')
      await page.click('#hero-E')
      await page.click('#tool-continue')
    }
    if (audio.length) {
      await page.waitForFunction(() =>
        performance.getEntriesByType('resource').some((entry) => /\.(wav|mp3)$/.test(entry.name)),
      )
    }
    await page.waitForTimeout(450)
    assert.equal(music.length > 0, audio.length > 0, id + ' music request')
    if (game === 'hop') assert.ok(music.every((url) => url.includes('/band/')))
    await page.click('#games')
    await page.waitForSelector('#' + game)
    if (id === 'all') await checkAudio(page, audio)
    assert.deepEqual(errors, [])
    await page.close()
    console.log(
      id,
      row.bytes,
      'bytes,',
      audio.length,
      'recordings, nested build, game start and return passed',
    )
    assert.equal(row.uploaded, null)
    await markUploaded(row.id, dir)
    assert.ok((await history(dir)).find((r) => r.id === row.id).uploaded)
  }
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
