import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { targets } from '../src/targets.mjs'
import { packageGame, validTarget } from '../scripts/release.mjs'
import { history, markUploaded } from '../scripts/release-history.mjs'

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
    const scripts = files.filter((f) => f.endsWith('.js'))
    for (const f of scripts) {
      const source = await readFile(join(path, f), 'utf8')
      assert.doesNotMatch(source, /__dev\/|installRuntime|XRDevice|\/api\/(room|relay)/)
      for (const { guide } of Object.values(targets))
        assert.ok(!source.includes(guide.intro), 'Game guide in ' + f)
    }
    for (const mode of ['hop', 'blaster', 'city', 'simon', 'bakery', 'nightscape', 'moonlight']) {
      assert.equal(
        scripts.some((f) => f.startsWith('assets/' + mode + '-')),
        id === 'all' ||
          id === mode ||
          (id === 'city' && mode === 'bakery') ||
          (id === 'vanilla' && mode === 'nightscape') ||
          (id === 'dino' && mode === 'moonlight'),
        mode + ' in ' + id,
      )
    }
    const page = await browser.newPage({ viewport: { width: 1080, height: 740 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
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
    if (['hop', 'blaster'].includes(game)) await page.click('#hero-E')
    await page.waitForSelector('body[data-game="' + game + '"]:not(.picking)')
    if (['vanilla', 'dino'].includes(game)) await page.locator('.name').first().click()
    await page.waitForTimeout(450)
    await page.click('#games')
    await page.waitForSelector('#' + game)
    assert.deepEqual(errors, [])
    await page.close()
    console.log(id, row.bytes, 'bytes, nested build, game start and return passed')
    assert.equal(row.uploaded, null)
    await markUploaded(row.id, dir)
    assert.ok((await history(dir)).find((r) => r.id === row.id).uploaded)
  }
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
