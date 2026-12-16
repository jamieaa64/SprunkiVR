import { execFile } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { build } from 'vite'
import { targets, includesAsset } from '../src/targets.mjs'

const run = promisify(execFile)
const git = async (...args) => (await run('git', args)).stdout.trim()
// Keep builds outside Vite and retain the branch history across worktrees.
const data = process.platform === 'darwin' ? 'Library/Application Support' : '.local/share'
export const releases = resolve(
  process.env.SPRUNKI_RELEASE_DIR || join(homedir(), data, 'SprunkiVR', 'releases'),
)
export async function revision() {
  const [branch, commit, changes] = await Promise.all([
    git('branch', '--show-current'),
    git('rev-parse', 'HEAD'),
    git('status', '--porcelain'),
  ])
  return { branch: branch || 'detached HEAD', commit, dirty: !!changes }
}

export function validTarget(target, version) {
  return (
    typeof target === 'string' &&
    Object.hasOwn(targets, target) &&
    typeof version === 'string' &&
    /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,39}$/.test(version)
  )
}

async function files(dir) {
  return (await readdir(dir, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(dir.length + 1))
}

export async function packageGame(target, version, folder = releases) {
  if (!validTarget(target, version)) throw Error('Unknown game or invalid version')
  const source = await revision()
  const id = randomUUID()
  const file = 'sprunkivr-' + target + '-' + version + '-' + id.slice(0, 8) + '.zip'
  const dir = await mkdtemp(join(tmpdir(), 'sprunki-build-'))
  try {
    await build({
      configFile: false,
      base: './',
      publicDir: false,
      logLevel: 'error',
      define: { __GAME__: JSON.stringify(target), __ITCH__: true, __LOCAL_DEV__: false },
      build: { outDir: dir, target: 'es2022', emptyOutDir: false },
    })
    for (const asset of await files('public')) {
      if (!includesAsset(target, asset)) continue
      await mkdir(dirname(join(dir, asset)), { recursive: true })
      await copyFile(join('public', asset), join(dir, asset))
    }
    const list = await files(dir)
    if (!list.includes('index.html') || !list.includes('band/available') || list.length > 1000)
      throw Error('Invalid itch.io package contents')
    let expanded = 0
    for (const name of list) {
      if (name.endsWith('.js')) {
        const source = await readFile(join(dir, name), 'utf8')
        if (/__dev\/|installRuntime|XRDevice|\/api\/(room|relay)/.test(source))
          throw Error('Local tools or network code detected in ' + name)
      }
      const { size } = await stat(join(dir, name))
      expanded += size
      if (name.length > 240 || size > 200_000_000 || expanded > 500_000_000)
        throw Error('Exceeded itch.io size limit at ' + name)
    }
    await mkdir(folder, { recursive: true, mode: 0o700 })
    const archive = join(folder, file)
    await run('zip', ['-q', '-X', archive, ...list], { cwd: dir })
    await run('unzip', ['-tq', archive])
    const sha256 = createHash('sha256')
      .update(await readFile(archive))
      .digest('hex')
    const after = await revision()
    if (source.commit !== after.commit || source.branch !== after.branch)
      throw Error('The branch changed during packaging. Build again.')
    const record = {
      id,
      target,
      version,
      file,
      ...source,
      dirty: source.dirty || after.dirty,
      sha256,
      built: new Date().toISOString(),
      bytes: (await stat(archive)).size,
      expanded,
      count: list.length,
      uploaded: null,
    }
    await save(record, folder)
    return record
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

async function save(record, folder) {
  const tmp = join(folder, randomUUID() + '.tmp')
  await writeFile(tmp, JSON.stringify(record, null, 2), { flag: 'wx' })
  await rename(tmp, join(folder, record.id + '.json'))
}

export async function history(folder = releases) {
  const names = await readdir(folder).catch((error) => {
    if (error.code === 'ENOENT') return []
    throw error
  })
  const entries = []
  for (const name of names.filter((n) => /^[0-9a-f-]{36}\.json$/.test(n))) {
    const row = JSON.parse(await readFile(join(folder, name), 'utf8'))
    if (row.id + '.json' === name && /^[\w.-]+\.zip$/.test(row.file)) entries.push(row)
  }
  return entries.sort((a, b) => b.built.localeCompare(a.built))
}

export async function markUploaded(id, folder = releases) {
  const row = (await history(folder)).find((entry) => entry.id === id)
  if (!row || row.uploaded) throw Error('Unknown or already recorded release')
  row.uploaded = new Date().toISOString()
  await save(row, folder)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [target, version] = process.argv.slice(2)
  if (!validTarget(target, version)) throw Error('Choose a game and a version')
  await run(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit']).catch((error) => {
    throw Error(error.stdout || error.message)
  })
  console.log((await packageGame(target, version)).file)
}
