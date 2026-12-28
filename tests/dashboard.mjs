import { mkdtempSync, rmSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { createServer, preview } from 'vite'
import { chromium } from 'playwright'
import { targets } from '../src/targets.mjs'
import { packs, packLabels } from '../src/characters/packs.mjs'
import { commands, gallery, groups } from '../src/characters/actions/clips.mjs'

const folder = mkdtempSync(join(tmpdir(), 'sprunki-dashboard-test-'))
process.env.SPRUNKI_RELEASE_DIR = folder
const requestFolder = mkdtempSync(join(tmpdir(), 'sprunki-requests-test-'))
const requests = join(requestFolder, 'pending.json')
process.env.SPRUNKI_ANIMATION_REQUEST_DIR = requestFolder
writeFileSync(requests, '[]\n')
const dev = await createServer({ server: { host: '127.0.0.1', port: 5292 } })
await dev.listen()
const built = await preview({ preview: { host: '127.0.0.1', port: 4292 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const url = dev.resolvedUrls.local[0]
  const release = built.resolvedUrls.local[0]
  for (const path of [
    '__dev/',
    '__dev/state',
    '__dev/animation-requests',
    'dev/animation-requests/pending.json',
    '.local-packs/oc-deluxe/pack.json',
    '__dev/performance',
    'dev/performance.js',
    'dev/dashboard.html',
    'dev/originals/oren.svg',
    'dev/characters.js',
    'dev/scratch.js',
    'dev/scratch-player.html',
    'dev/preview.js',
  ])
    assert.equal((await fetch(release + path)).status, 404)
  for (const file of readdirSync('dist/assets').filter((f) => f.endsWith('.js'))) {
    const source = readFileSync('dist/assets/' + file, 'utf8')
    assert.doesNotMatch(
      source,
      /__dev\/|installRuntime|XRDevice|__performanceProbe|\.local-packs\//,
    )
    for (const { guide } of Object.values(targets))
      assert.ok(!source.includes(guide.intro), 'Game guide in ' + file)
  }
  for (const headers of [{}, { origin: 'https://example.com', 'x-sprunki': 'dashboard' }])
    assert.equal((await fetch(url + '__dev/build', { method: 'POST', headers })).status, 403)
  assert.equal(
    (
      await fetch(url + '__dev/build?target=all&version=1', {
        method: 'POST',
        headers: { origin: new URL(url).origin, 'x-sprunki': 'dashboard' },
      })
    ).status,
    404,
  )
  assert.equal((await fetch(url + '__dev/doc?file=package.json')).status, 404)
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(12000)
  await page.goto(url)
  await page.waitForSelector('#vanilla')
  assert.equal(await page.locator('#dashboard').count(), 0)
  assert.match(await page.innerText('#version'), /Cheat tools/)
  await page.click('#settings')
  await page.waitForSelector('#choices.settings-page #dashboard')
  assert.match(await page.innerText('#settings-dev'), /Cheat tools/)
  await page.click('#settings-dev')
  assert.equal(await page.getAttribute('#settings-dev', 'aria-pressed'), 'false')
  assert.equal(await page.isVisible('#dashboard'), true)
  const opened = page.waitForEvent('popup')
  await page.click('#dashboard')
  const tools = await opened
  tools.on('pageerror', (error) => errors.push(error.message))
  await tools.waitForSelector('#revision:not(:empty)')
  const ids = Object.keys(targets)
  const hashes = ids.map((id) => '#game/' + id)
  const hrefs = (selector) =>
    tools.locator(selector).evaluateAll((links) => links.map((link) => link.hash))
  assert.deepEqual(await hrefs('#shelf a'), hashes)
  assert.deepEqual(await hrefs('#game-links a'), ['#games', ...hashes])
  assert.equal(await tools.getAttribute('#game-links [aria-current]', 'href'), '#games')
  const menu = await tools.locator('#game-links').boundingBox()
  assert.ok(menu.x + menu.width < (await tools.locator('#shelf').boundingBox()).x)
  await tools.click('#shelf a[href="#game/vanilla"]')
  await tools.waitForSelector('#game h1')
  for (const [id, target] of Object.entries(targets)) {
    await tools.click('#game-links a[href="#game/' + id + '"]')
    await tools.waitForSelector('#game-links a[aria-current][href="#game/' + id + '"]')
    assert.equal(await tools.innerText('#game h1'), target.guide.title || target.name)
    assert.equal(await tools.inputValue('#game-switch'), '#game/' + id)
    assert.ok(menu.x + menu.width < (await tools.locator('#game').boundingBox()).x)
    const expected = id === 'all' || target.pack === 'equipped' ? Object.keys(packs) : [target.pack]
    const links = tools
      .locator('.game-info article')
      .filter({ has: tools.getByRole('heading', { name: 'Character packs' }) })
      .locator('a')
    assert.deepEqual(
      await links.allTextContents(),
      expected.map((key) => packLabels[key] + ' →'),
    )
    assert.deepEqual(await tools.locator('.game-info code').allTextContents(), [
      'src/' + target.guide.source,
      'npm run test:' + target.guide.test,
    ])
  }
  await tools.click('#game-links a[href="#games"]')
  await tools.waitForSelector('#shelf')
  await tools.setViewportSize({ width: 390, height: 844 })
  assert.equal(await tools.isVisible('#game-links'), false)
  await tools.selectOption('#game-switch', '#game/city')
  await tools.waitForSelector('#game h1:text-is("Sprunki City")')
  assert.equal(await tools.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await tools.click('#game a[href="#game/bakery"]')
  await tools.waitForSelector('#game a[href="#game/city"]')
  await tools.goBack()
  await tools.waitForSelector('#game h1:text-is("Sprunki City")')
  assert.equal(await tools.inputValue('#game-switch'), '#game/city')
  await tools.selectOption('#game-switch', '#game/simon')
  await tools.waitForSelector('#game h1:text-is("Simon Says")')
  await tools.setViewportSize({ width: 1280, height: 800 })
  await tools.click('#game .primary')
  await tools.waitForSelector('#source:not(:empty)')
  assert.equal(await tools.isChecked('input[value="simon"]'), true)
  assert.equal(await tools.isVisible('#game-menu'), false)
  assert.equal(await tools.locator('#targets input').count(), ids.length)
  assert.equal(await tools.locator('#build').count(), 0)
  await tools.fill('#version', 'bad; echo 1')
  assert.equal(await tools.isEnabled('#copy-command'), false)
  assert.equal(await tools.innerText('#command'), '')
  await tools.check('input[value="bakery"]')
  await tools.fill('#version', '1.0-test')
  assert.equal(
    await tools.innerText('#command'),
    "cd -- '" + process.cwd().replaceAll("'", "'\\''") + "' && npm run zip -- bakery 1.0-test",
  )
  assert.equal(await tools.innerText('#output-folder'), folder)
  await tools.click('#copy-command')
  assert.deepEqual(readdirSync(folder), [])
  await tools.click('nav a[href="#games"]')
  await tools.click('#game-links a[href="#game/bakery"]')
  await tools.waitForSelector('#recent-builds p')
  // Run the known arguments directly. The test never executes text from the page.
  execFileSync('npm', ['run', 'zip', '--', 'bakery', '1.0-test'], {
    env: { ...process.env, NODE_ENV: 'production' },
  })
  await tools.bringToFront()
  await tools.waitForSelector('#recent-builds .record', { timeout: 30000 })
  assert.match(await tools.innerText('#recent-builds'), /1.0-test/)
  await tools.click('nav a[href="#builds"]')
  await tools.waitForSelector('#history a')
  const href = await tools.getAttribute('#history a', 'href')
  assert.equal((await fetch(new URL(href, url))).status, 403)
  const download = tools.waitForEvent('download')
  await tools.click('#history a')
  const path = await (await download).path()
  assert.doesNotMatch(
    execFileSync('unzip', ['-Z1', path], { encoding: 'utf8' }),
    /emulator|dashboard/,
  )
  assert.match(await tools.innerText('#history'), /Bakery · 1.0-test/)
  tools.once('dialog', (dialog) => dialog.accept())
  await tools.click('#history button')
  await tools.waitForSelector('.uploaded')
  await tools.reload()
  await tools.waitForSelector('.uploaded')
  await tools.click('a[href="#animations"]')
  await tools.waitForSelector('#stage canvas')
  assert.equal(await tools.locator('#clips button').count(), commands.length)
  const clipNames = () =>
    tools.locator('#clips button').evaluateAll((buttons) => buttons.map((b) => b.value))
  assert.deepEqual(await clipNames(), gallery.map((c) => c.name))
  assert.deepEqual(
    await tools.locator('#clips h3').evaluateAll((titles) => titles.map((h) => h.firstChild.data)),
    groups,
  )
  await tools.selectOption('#group', 'Food & drink')
  const food = gallery.filter((c) => c.group === 'Food & drink').map((c) => c.name)
  assert.deepEqual(await clipNames(), food)
  assert.equal(await tools.textContent('#clip'), food[0])
  await tools.selectOption('#group', '')
  await tools.fill('#search', 'Weather')
  const weather = await clipNames()
  assert.ok(weather.includes('rain') && weather.includes('rainbow'))
  await tools.fill('#search', 'dance')
  assert.equal(await tools.textContent('#clip'), 'dance')
  assert.ok((await clipNames()).includes('dab'))
  await tools.fill('#search', 'sprint')
  await tools.click('#clips button[value="run"]')
  assert.equal(await tools.innerText('#description button:first-of-type'), 'sprint')
  assert.match(await tools.innerText('#description'), /Travel quickly/)
  assert.match(await tools.innerText('#example'), /sprint then wave/)
  await tools.click('#description button:text-is("go fast")')
  assert.match(await tools.innerText('#example'), /go fast then wave/)
  assert.match(await tools.innerText('#clip-summary'), /A fast dash/)
  await tools.fill('#search', 'wave')
  await tools.click('#clips button[value="wave"]')
  assert.deepEqual(
    await hrefs('#usage a'),
    Object.entries(targets)
      .filter(
        ([, { guide }]) => guide.animations === 'catalogue' || guide.animations?.includes('wave'),
      )
      .map(([id]) => '#game/' + id),
  )
  await tools.selectOption('#actor', 'pinki')
  await tools.click('#pause')
  assert.equal(await tools.innerText('#pause'), 'Play')
  await tools.click('a[href="#new-animations"]')
  const rows = tools.locator('#request-list tr')
  const cell = (index, name) => rows.nth(index).locator('[name=' + name + ']')
  const title = 'Moonwalk  & Glide!'
  await cell(0, 'title').fill(title)
  assert.deepEqual(
    await tools.locator('#request-groups option').evaluateAll((opts) => opts.map((o) => o.value)),
    groups,
  )
  await tools.keyboard.press('Tab')
  assert.ok(await cell(0, 'synonyms').evaluate((node) => node === document.activeElement))
  await tools.keyboard.type('backwards,  sliding,')
  await cell(0, 'group').fill('Space moves')
  await cell(0, 'description').fill('Float over a crater.')
  await tools.keyboard.press('Shift+Enter')
  await tools.keyboard.type('Wave at Earth.')
  await tools.keyboard.press('Enter')
  assert.ok(await cell(1, 'title').evaluate((node) => node === document.activeElement))
  await tools.keyboard.type(title.toLowerCase())
  await tools.click('#save-requests')
  assert.match(await tools.innerText('#request-status'), /duplicate title/)
  await cell(1, 'title').fill('Zip <zoom>')
  await tools.click('#new-request')
  assert.ok(await cell(2, 'title').evaluate((node) => node === document.activeElement))
  await cell(2, 'group').fill('Missing title')
  await tools.click('#save-requests')
  assert.match(await tools.innerText('#request-status'), /needs a title/)
  await cell(2, 'group').fill('')
  assert.deepEqual(JSON.parse(readFileSync(requests)), [])
  await tools.click('#save-requests')
  await tools.getByText('List saved', { exact: true }).waitFor()
  assert.ok(await cell(2, 'title').evaluate((node) => node === document.activeElement))
  await cell(2, 'description').press('Tab')
  assert.equal(await rows.count(), 3)
  assert.ok(await tools.locator('#new-request').evaluate((node) => node === document.activeElement))
  const expected = [
    { title, synonyms: ['backwards', 'sliding'], group: 'Space moves', description: 'Float over a crater.\nWave at Earth.' },
    { title: 'Zip <zoom>', synonyms: [], group: '', description: '' },
  ]
  assert.deepEqual(JSON.parse(readFileSync(requests)), expected)
  await tools.reload()
  await tools.waitForSelector('#request-list tr')
  assert.equal(await rows.count(), 3)
  assert.equal(await cell(0, 'title').inputValue(), title)
  assert.equal(await cell(0, 'description').inputValue(), expected[0].description)
  assert.equal(await cell(1, 'title').inputValue(), expected[1].title)
  await cell(1, 'group').fill('Sound')
  await tools.keyboard.press('Control+s')
  await tools.getByText('List saved', { exact: true }).waitFor()
  expected[1].group = 'Sound'
  assert.deepEqual(JSON.parse(readFileSync(requests)), expected)
  await tools.setViewportSize({ width: 390, height: 844 })
  assert.ok(await tools.evaluate(() => document.body.scrollWidth <= innerWidth))
  await tools.setViewportSize({ width: 1280, height: 720 })
  // A completed request removed by an agent must not come back on a stale save.
  writeFileSync(requests, JSON.stringify(expected.slice(1)))
  await cell(2, 'title').fill('Surf')
  await tools.click('#save-requests')
  await tools.waitForSelector('#request-status.problem')
  assert.deepEqual(JSON.parse(readFileSync(requests)), expected.slice(1))
  tools.once('dialog', (dialog) => dialog.accept())
  await tools.click('#reload-requests')
  await tools.getByText('1 pending', { exact: true }).waitFor()
  const remove = tools.getByRole('button', { name: 'Remove row 1' })
  await remove.click()
  await tools.click('#undo-request')
  assert.equal(await cell(0, 'title').inputValue(), expected[1].title)
  await remove.click()
  await tools.click('#save-requests')
  await tools.getByText('List saved', { exact: true }).waitFor()
  assert.deepEqual(JSON.parse(readFileSync(requests)), [])
  await tools.click('#back-to-clips')
  await tools.waitForSelector('#stage canvas')
  await tools.click('a[href="#packages"]')
  assert.ok((await tools.locator('#modules details').count()) > 2)
  await tools.click('nav a[href="#characters"]')
  await tools.waitForSelector('#model canvas')
  await tools.waitForSelector('#notes p')
  assert.deepEqual(await tools.locator('#banks a').allTextContents(), [
    ...Object.entries(packs).map(([key, cards]) => packLabels[key] + ' · ' + cards.length),
    'OC Deluxe · 45',
  ])
  assert.equal(await tools.locator('#cast a').count(), 20)
  assert.match(await tools.innerText('#story'), /headphones/)
  assert.match(await tools.innerText('#notes'), /Easygoing/)
  await tools.click('#freeze')
  assert.equal(await tools.innerText('#freeze'), 'Play')
  const frame = await tools.locator('#model canvas').boundingBox()
  await tools.mouse.move(frame.x + 65, frame.y + 100)
  await tools.mouse.down()
  await tools.mouse.move(frame.x + 150, frame.y + 100, { steps: 5 })
  await tools.mouse.up()
  await tools.click('#reset-pose')
  await tools.click('#phases a:last-child')
  await tools.waitForSelector('img[src="/phase2/0-0.svg"]')
  assert.match(await tools.innerText('#changes'), /heart pulses/)
  await tools.click('#audition button:first-of-type')
  await tools.waitForSelector('#audition button:has-text("Stop")')
  await tools.click('#cast a[href="#characters/sprunki/black/2"]')
  await tools.waitForSelector('#artwork img[src$="/phase2/19-a.svg"]')
  await tools.click('#phases a:first-child')
  await tools.waitForSelector('#artwork .portrait-tile i[style*="sprunkis.webp"]')
  await tools.click('#banks a[href="#characters/dino"]')
  await tools.waitForSelector('#audition button:has-text("Blend")')
  await tools.click('#audition button:has-text("Calls")')
  await tools.waitForSelector('#audition button:has-text("Stop")')
  await checkScratchPlayer(tools)
  await tools.click('nav a[href="#visitors"]')
  await tools.waitForSelector('#audition small')
  assert.equal(await tools.locator('#cast a').count(), 3)
  assert.equal(await tools.isVisible('#banks'), false)
  assert.equal(await tools.innerText('#cast-heading'), 'Visitors')
  await tools.click('#cast a[href="#visitors/e"]')
  await tools.waitForSelector('#character-name:text-is("E")')
  assert.ok((await hrefs('#story a')).includes('#game/hop'))
  await tools.click('#phases a:last-child')
  await tools.waitForURL('**/#visitors/e/2')
  await tools.click('a[href="#docs/character-packs.md"]')
  await tools.waitForFunction(() =>
    document.querySelector('#contents').textContent.includes('resources('),
  )
  await tools.click('a[href="#docs"]')
  await tools.waitForFunction(() =>
    document.querySelector('#contents').textContent.startsWith('# SprunkiVR'),
  )
  assert.match(await tools.innerText('#contents'), /SprunkiVR/)
  assert.equal(await tools.locator('#documents [data-doc$="AGENTS.md"]').count(), 0)
  for (const name of ['development', 'dashboard', 'adding-a-game', 'hosting'])
    assert.equal(await tools.locator(`#documents [data-doc="docs/${name}.md"]`).count(), 1)
  await tools.close()
  await page.click('#settings-back')
  await page.click('#vr')
  await page.getByText('Use controllers').click()
  await page.waitForSelector('#simulation')
  await page.getByRole('button', { name: 'Use hands' }).click()
  await page.getByText('Exit VR').click()
  await page.waitForSelector('#settings')
  // Exercise the actual development emulator with a mouse. The headset
  // tests position the controllers directly and bypass mouse aiming.
  await page.setViewportSize({ width: 1280, height: 760 })
  await page.goto(url + '?quest=controllers')
  for (const id of ['other', 'simon', 'hero-oren', 'vr']) await page.click('#' + id)
  await page.waitForSelector('#simulation')
  await page.waitForTimeout(600)
  for (const [x, y] of [[767, 547], [740, 506], [791, 590], [877, 505]]) {
    await page.mouse.click(x, y, { delay: 180 })
    await page.waitForTimeout(180)
  }
  assert.equal(await page.inputValue('#says-input'), 'jump')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#simulation', { state: 'hidden' })
  await page.goto(release + '?quest=hands')
  await page.waitForSelector('#vanilla')
  await page.waitForSelector('#oc-deluxe')
  await page.click('#settings')
  await page.waitForSelector('#settings-dev')
  assert.equal(await page.locator('#dashboard, #simulation').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Dashboard, animations, documentation, emulator, origin and production isolation passed',
  )
} finally {
  await browser.close()
  await dev.close()
  await built.close()
  rmSync(folder, { recursive: true, force: true })
  rmSync(requestFolder, { recursive: true, force: true })
}

// Build a tiny self-contained .sb3 in the disposable test directory. The
// question appears only when the green flag actually runs Scratch blocks.
async function checkScratchPlayer(page) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360"></svg>'
  const id = '0123456789abcdef0123456789abcdef'
  const stage = {
    isStage: true, name: 'Stage', variables: {}, lists: {}, broadcasts: {}, comments: {},
    blocks: {
      start: {
        opcode: 'event_whenflagclicked', next: 'ask', parent: null, topLevel: true,
        inputs: {}, fields: {}, shadow: false, x: 10, y: 10,
      },
      ask: {
        opcode: 'sensing_askandwait', next: null, parent: 'start', topLevel: false,
        inputs: { QUESTION: [1, [10, 'Ready to compare?']] }, fields: {}, shadow: false,
      },
    },
    currentCostume: 0, sounds: [], volume: 100, layerOrder: 0, tempo: 60,
    costumes: [{
      name: 'blank', assetId: id, md5ext: id + '.svg', dataFormat: 'svg',
      rotationCenterX: 240, rotationCenterY: 180, bitmapResolution: 1,
    }],
  }
  const project = { targets: [stage], monitors: [], extensions: [], meta: { semver: '3.0.0' } }
  writeFileSync(join(folder, 'project.json'), JSON.stringify(project))
  writeFileSync(join(folder, id + '.svg'), svg)
  const buffer = execFileSync('zip', ['-q', '-', 'project.json', id + '.svg'], { cwd: folder })
  const input = page.locator('#scratch-file')
  const player = page.frameLocator('#scratch-stage iframe')
  const frame = page.locator('#scratch-stage iframe')
  const badRequests = []
  const inspect = (request) => {
    const link = new URL(request.url())
    if (/^https?:$/.test(link.protocol) &&
        (link.origin !== new URL(page.url()).origin || request.method() !== 'GET'))
      badRequests.push(link.pathname)
  }
  page.on('request', inspect)
  const name = 'test.sb3'
  const mimeType = 'application/zip'
  await input.setInputFiles({ name, mimeType, buffer: Buffer.from('broken') })
  await player.getByText(/Could not open/).waitFor()
  await input.setInputFiles({ name, mimeType, buffer })
  await player.locator('#flag:enabled').waitFor()
  assert.equal(await frame.getAttribute('sandbox'), 'allow-scripts')
  assert.equal(await page.isVisible('#artwork'), false)
  const model = await page.locator('#model').boundingBox()
  assert.ok((await frame.boundingBox()).x >= model.x + model.width)
  await player.locator('#flag').click()
  await player.getByText('Ready to compare?').waitFor()
  await player.locator('#mute').click()
  await page.click('#phases a:last-child')
  await player.getByText('Ready to compare?').waitFor()
  assert.equal(await player.locator('#mute').innerText(), 'Unmute')
  await page.setViewportSize({ width: 390, height: 844 })
  const phone = await page.locator('#model').boundingBox()
  const below = await frame.boundingBox()
  assert.ok(below.y >= phone.y + phone.height && below.x + below.width <= 390)
  await player.locator('#stop').click()
  await player.getByText('Ready to compare?').waitFor({ state: 'hidden' })
  await page.click('#scratch-close')
  assert.equal(await frame.count(), 0)
  assert.ok(await page.isVisible('#artwork'))
  await page.setViewportSize({ width: 1280, height: 720 })
  await input.setInputFiles({ name, mimeType, buffer })
  await player.locator('#flag:enabled').waitFor()
  await page.click('nav a[href="#games"]')
  await frame.waitFor({ state: 'detached' })
  page.off('request', inspect)
  assert.deepEqual(badRequests, [])
}
