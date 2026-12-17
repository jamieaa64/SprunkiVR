import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { checkOutput, releaseBoundary } from '../scripts/release-boundary.mjs'
import { previewAccess } from '../server/preview-access.mjs'
import config from '../vite.config.mjs'

test('production and preview never register the local dashboard', async () => {
  for (const [command, isPreview, mode] of [
    ['build', false, 'development'],
    ['build', false, 'production'],
    ['serve', true, 'development'],
  ]) {
    const result = await config({ command, isPreview, mode })
    assert.equal(result.define.__LOCAL_DEV__, false)
    assert.equal(result.define.__OC_DELUXE__, 'null')
    assert.ok(!result.plugins.some((p) => p.name === 'review-pack-assets'))
    assert.ok(!result.plugins.some((p) => p.name === 'local-dashboard'))
    assert.ok(result.plugins.includes(releaseBoundary))
  }
  const previous = process.env.VERCEL
  try {
    process.env.VERCEL = '1'
    await assert.rejects(
      config({ command: 'serve', isPreview: false, mode: 'development' }),
      /disabled/,
    )
  } finally {
    if (previous === undefined) delete process.env.VERCEL
    else process.env.VERCEL = previous
  }
})

test('hosted middleware denies tools before staging or production access decisions', async () => {
  for (const host of ['sprunkivr.org', 'staging.sprunkivr.org', 'example.vercel.app'])
    for (const path of [
      '/__dev',
      '/__dev/',
      '/__dev/build',
      '/dev/dashboard.js',
      '/dev/originals/gray.svg',
    ]) {
      const response = await previewAccess(new Request('https://' + host + path), {})
      assert.equal(response.status, 404)
    }
})

test('release guard rejects a copied dashboard, a renamed module and a stray tools link', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'sprunki-boundary-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await writeFile(join(dir, 'index.html'), '<main>SprunkiVR</main>')
  await checkOutput(dir)
  for (const file of ['dev/games.js', 'server/animation-requests.mjs']) {
    await assert.rejects(
      releaseBoundary.writeBundle(
        { dir },
        { chunk: { type: 'chunk', moduleIds: [join(process.cwd(), file)] } },
      ),
      /Local module/,
      file,
    )
  }
  await writeFile(join(dir, 'index.html'), '<a href="/__dev/">Dev tools</a>')
  await assert.rejects(checkOutput(dir), /Local tooling/)
  await writeFile(join(dir, 'index.html'), '')
  await writeFile(join(dir, 'accidental.zip'), '')
  await assert.rejects(checkOutput(dir), /Archive in release/)
  await rm(join(dir, 'accidental.zip'))
  await writeFile(join(dir, 'sample.sb3'), '')
  await assert.rejects(checkOutput(dir), /Local review/)
  await rm(join(dir, 'sample.sb3'))
  await writeFile(join(dir, 'index.html'), '<img src="/.local-packs/sample.svg">')
  await assert.rejects(checkOutput(dir), /Local tooling/)
  await writeFile(join(dir, 'index.html'), '')
  await mkdir(join(dir, 'oc-deluxe'))
  await writeFile(join(dir, 'oc-deluxe', '1.webp'), '')
  await checkOutput(dir)
  await writeFile(join(dir, 'oc-deluxe', 'costume.svg'), '')
  await assert.rejects(checkOutput(dir), /Unexpected OC asset/)
  await rm(join(dir, 'oc-deluxe', 'costume.svg'))
  await mkdir(join(dir, 'dev'))
  await writeFile(join(dir, 'dev', 'renamed.html'), '')
  await assert.rejects(checkOutput(dir), /Local file/)
})
