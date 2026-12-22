import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { access, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { promisify } from 'node:util'

const run = promisify(execFile)
const git = async (...args) => (await run('git', args)).stdout.trim()
// Keep builds outside Vite and retain the branch history across worktrees.
const data = process.platform === 'darwin' ? 'Library/Application Support' : '.local/share'
export const releases = resolve(
  process.env.SPRUNKI_RELEASE_DIR || join(homedir(), data, 'SprunkiVR', 'releases'),
)
export async function revision() {
  // A downloaded source archive has no revision. Do not accidentally report
  // the commit of an unrelated repository that contains the unpacked folder.
  try {
    await access('.git')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return { branch: 'Source archive', commit: 'no Git', dirty: null }
  }
  const [branch, commit, changes] = await Promise.all([
    git('branch', '--show-current'),
    git('rev-parse', 'HEAD'),
    git('status', '--porcelain'),
  ])
  return { branch: branch || 'detached HEAD', commit, dirty: !!changes }
}

export async function save(record, folder) {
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
