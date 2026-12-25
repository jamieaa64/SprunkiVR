// Build a disposable checkout with local tooling physically absent. No CLI
// authentication, deployment, account or hosted project is involved.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cp, mkdtemp, readFile, readdir, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { checkOutput } from '../scripts/release-boundary.mjs'

const cwd = await mkdtemp(join(tmpdir(), 'sprunkivr-hosted-check-'))
try {
  const excluded = (await readFile('.vercelignore', 'utf8')).split('\n')
  for (const name of [
    'dev/',
    '.local-packs/',
    '.agent/',
    '.playwright-cli/',
    '*.sb3',
    'server/dashboard.mjs',
    'server/animation-requests.mjs',
    'server/performance.mjs',
    'scripts/performance.mjs',
    'scripts/encode-oc-deluxe.mjs',
    'scripts/import-oc-deluxe.py',
    'scripts/release.mjs',
    'scripts/release-history.mjs',
  ])
    assert.ok(excluded.includes(name), 'Missing exclusion for ' + name)
  const settings = JSON.parse(await readFile('vercel.json', 'utf8'))
  assert.equal(settings.outputDirectory, 'dist')
  assert.equal(settings.buildCommand, 'npm run build')
  for (const name of [
    'src',
    'public',
    'audio',
    'scripts/game-assets.mjs',
    'server',
    'scripts/release-boundary.mjs',
    'package.json',
    'index.html',
    'LICENSE.txt',
    'tsconfig.json',
    'vite.config.mjs',
    'vercel.json',
  ]) {
    await cp(name, join(cwd, name), { recursive: true, filter: (file) => !excluded.includes(file) })
  }
  for (const name of [
    'dev',
    'server/dashboard.mjs',
    'server/animation-requests.mjs',
    'server/performance.mjs',
  ]) {
    await assert.rejects(readFile(join(cwd, name)), { code: 'ENOENT' })
  }
  await symlink(resolve('node_modules'), join(cwd, 'node_modules'), 'dir')
  execFileSync('npm', ['run', 'build'], {
    cwd,
    env: { ...process.env, VERCEL: '1', VERCEL_ENV: 'production' },
  })
  await checkOutput(join(cwd, 'dist'))
  const files = await readdir(join(cwd, 'dist'), { recursive: true })
  // Two OC takes are already in the built-in bank.
  const effects = (await readdir('public/rail')).filter(f => f.endsWith('.wav')).length
  assert.equal(files.filter((path) => path.endsWith('.mp3')).length, 65 + 129 + effects)
  assert.equal(files.filter(path => path.startsWith('rail/') && path.endsWith('.mp3')).length, effects)
  assert.ok(files.includes('licences/rail.txt'))
  assert.ok(files.includes('covers/oc-deluxe.webp'))
  const pack = files.filter((path) => path.startsWith('oc-deluxe/'))
  assert.equal(pack.filter((path) => path.endsWith('.webp')).length, 44)
  assert.equal(pack.filter((path) => path.endsWith('.mp3')).length, 129)
  assert.equal(pack.length, 173)
  assert.ok(!files.some((path) => path.includes('.local-packs') || path.endsWith('.sb3')))
  assert.ok(!files.some((path) => path.endsWith('.wav')))
  console.log('Local production build passed without any dashboard sources')
} finally {
  await rm(cwd, { recursive: true, force: true })
}
