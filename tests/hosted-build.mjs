// Build a disposable checkout with local tooling physically absent. No CLI
// authentication, deployment, account or hosted project is involved.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cp, mkdtemp, readFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { checkOutput } from '../scripts/release-boundary.mjs'

const cwd = await mkdtemp(join(tmpdir(), 'sprunkivr-hosted-check-'))
try {
  const excluded = (await readFile('.vercelignore', 'utf8')).split('\n')
  for (const name of [
    'dev/',
    'server/dashboard.mjs',
    'server/performance.mjs',
    'scripts/performance.mjs',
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
  for (const name of ['dev', 'server/dashboard.mjs', 'server/performance.mjs']) {
    await assert.rejects(readFile(join(cwd, name)), { code: 'ENOENT' })
  }
  await symlink(resolve('node_modules'), join(cwd, 'node_modules'), 'dir')
  execFileSync('npm', ['run', 'build'], {
    cwd,
    env: { ...process.env, VERCEL: '1', VERCEL_ENV: 'production' },
  })
  await checkOutput(join(cwd, 'dist'))
  console.log('Local production build passed without any dashboard sources')
} finally {
  await rm(cwd, { recursive: true, force: true })
}
