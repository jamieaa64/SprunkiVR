import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { promisify } from 'node:util'
import { releases } from '../scripts/release-history.mjs'

const folder = join(releases, 'performance')
const run = promisify(execFile)

export async function saveReport(result) {
  const file = join(folder, result.started + '-' + randomUUID() + '.json')
  await mkdir(folder, { recursive: true })
  await writeFile(file + '.tmp', JSON.stringify(result))
  await rename(file + '.tmp', file)
}

async function recent() {
  let files
  try {
    files = await readdir(folder)
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
  const latest = files
    .filter((name) => name.endsWith('.json'))
    .sort()
    .reverse()
    .slice(0, 20)
  return Promise.all(
    latest.map(async (name) => JSON.parse(await readFile(join(folder, name), 'utf8'))),
  )
}

export function benchmark() {
  let progress = '',
    error = ''
  return {
    get running() {
      return !!progress
    },
    async status() {
      return { progress, error, reports: progress ? undefined : await recent() }
    },
    async start() {
      progress = 'Starting Chrome'
      error = ''
      try {
        const job = run(process.execPath, ['scripts/performance.mjs'], {
          timeout: 240000,
          env: { ...process.env, NODE_ENV: 'production' },
        })
        const lines = createInterface({ input: job.child.stdout })
        lines.on('line', (line) => {
          if (!line.startsWith('{')) return
          try {
            const event = JSON.parse(line)
            if (event.progress) progress = event.progress
          } catch {
            // Ignore unrelated build logs. The final report is parsed below.
          }
        })
        const { stdout } = await job
        const { result } = JSON.parse(stdout.trim().split('\n').at(-1))
        await saveReport(result)
      } catch (e) {
        error = (e.stderr || e.message).slice(0, 1200)
      } finally {
        progress = ''
      }
    },
  }
}
