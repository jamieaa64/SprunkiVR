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
    'src/game/',
    'src/purr.generated.d.ts',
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
    await cp(name, join(cwd, name), { recursive: true, filter: (file) => !excluded.includes(file) && !excluded.includes(file + '/') })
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
  async function build(env) {
    execFileSync('npm', ['run', 'build'], {
      cwd,
      env: {
        ...process.env, VERCEL: '1', VERCEL_ENV: 'production',
        VITE_PURRNET_PROJECT: '', VITE_PURRNET_RELAY_URL: '', SPRUNKI_RELAY_ORIGINS: '', ...env,
      },
    })
    const assets = join(cwd, 'dist/assets')
    const scripts = (await readdir(assets)).filter(name => name.endsWith('.js'))
    assert.ok(scripts.some(name => name.startsWith('session-')), 'Expected a lazy Cheetah session module')
    // The lobby selects the transport before importing the session. Check
    // every browser chunk for both the public settings and server-only origins.
    return (await Promise.all(scripts.map(name => readFile(join(assets, name), 'utf8')))).join('\n')
  }
  const hosted = await build({ VITE_PURRNET_PROJECT: 'pk_pub_example' })
  assert.ok(hosted.includes('pk_pub_example'))
  await checkOutput(join(cwd, 'dist'))
  const files = await readdir(join(cwd, 'dist'), { recursive: true })
  // Two OC takes are already in the built-in bank.
  const effects = (await readdir('public/rail')).filter(f => f.endsWith('.wav')).length
  assert.equal(files.filter((path) => path.endsWith('.mp3')).length, 65 + 129 + effects)
  assert.equal(files.filter(path => path.startsWith('rail/') && path.endsWith('.mp3')).length, effects)
  assert.ok(files.includes('licences/rail.txt'))
  assert.ok(files.includes('licences/cheetah.txt'))
  assert.ok(files.some(name => name.endsWith('.wasm')))
  assert.ok(files.includes('covers/oc-deluxe.webp'))
  const pack = files.filter((path) => path.startsWith('oc-deluxe/'))
  assert.equal(pack.filter((path) => path.endsWith('.webp')).length, 44)
  assert.equal(pack.filter((path) => path.endsWith('.mp3')).length, 129)
  assert.equal(pack.length, 173)
  assert.ok(!files.some((path) => path.includes('.local-packs') || path.endsWith('.sb3')))
  assert.ok(!files.some((path) => path.endsWith('.wav')))
  const custom = await build({
    VITE_PURRNET_RELAY_URL: 'https://directory.games.example.org',
    SPRUNKI_RELAY_ORIGINS: 'https://eu.games.example.org,wss://eu.games.example.org:8000',
  })
  assert.ok(custom.includes('https://directory.games.example.org'))
  assert.ok(!custom.includes('pk_pub_example') && !custom.includes('eu.games.example.org'))
  console.log('Hosted and independent relay builds passed without dashboard sources')
} finally {
  await rm(cwd, { recursive: true, force: true })
}
