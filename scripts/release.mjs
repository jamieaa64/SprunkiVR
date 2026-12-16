import { releases, revision, save } from './release-history.mjs'
import { checkOutput, releaseBoundary } from './release-boundary.mjs'
import { execFile } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { build } from 'vite'
import { targets, includesAsset, recordings } from '../src/targets.mjs'

const run = promisify(execFile)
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

// Only the local ZIP builder converts audio. Keep original files untouched
// and resolve duplicate takes to one relative URL in the compiled game.
async function packageAudio(target, dir) {
  const urls = {}
  const hashes = new Map()
  const tracks = recordings(target)
  if (!tracks.length) return urls
  const mp3 = await run('ffmpeg', ['-hide_banner', '-encoders']).then(
    ({ stdout }) => /\blibmp3lame\b/.test(stdout),
    (error) => {
      if (error.code === 'ENOENT') return false
      throw error
    },
  )
  if (!mp3) console.warn('FFmpeg with libmp3lame unavailable. Packaging larger lossless WAVs.')
  for (const path of tracks) {
    const input = join('public', path)
    const hash = createHash('sha256')
      .update(await readFile(input))
      .digest('hex')
    if (!hashes.has(hash)) {
      const output = mp3 ? path.replace(/\.wav$/, '.mp3') : path
      const file = join(dir, output)
      await mkdir(dirname(file), { recursive: true })
      if (mp3) {
        await run('ffmpeg', [
          '-nostdin',
          '-loglevel',
          'error',
          '-i',
          input,
          '-map_metadata',
          '-1',
          '-c:a',
          'libmp3lame',
          '-q:a',
          '2',
          file,
        ])
      } else await copyFile(input, file)
      hashes.set(hash, './' + output)
    }
    urls['./' + path] = hashes.get(hash)
  }
  return urls
}

export async function packageGame(target, version, folder = releases) {
  if (!validTarget(target, version)) throw Error('Unknown game or invalid version')
  const source = await revision()
  const id = randomUUID()
  const file = 'sprunkivr-' + target + '-' + version + '-' + id.slice(0, 8) + '.zip'
  const dir = await mkdtemp(join(tmpdir(), 'sprunki-build-'))
  try {
    const audio = await packageAudio(target, dir)
    await build({
      configFile: false,
      plugins: [releaseBoundary],
      base: './',
      publicDir: false,
      logLevel: 'error',
      define: {
        __GAME__: JSON.stringify(target),
        __ITCH__: true,
        __ITCH_AUDIO__: JSON.stringify(audio),
        __LOCAL_DEV__: false,
      },
      build: { outDir: dir, target: 'es2022', emptyOutDir: false },
    })
    for (const asset of await files('public')) {
      if (asset.endsWith('.wav') || !includesAsset(target, asset)) continue
      await mkdir(dirname(join(dir, asset)), { recursive: true })
      await copyFile(join('public', asset), join(dir, asset))
    }
    await checkOutput(dir)
    const list = await files(dir)
    if (!list.includes('index.html') || !list.includes('band/available') || list.length > 1000)
      throw Error('Invalid itch.io package contents')
    let expanded = 0
    for (const name of list) {
      if (name.endsWith('.js')) {
        const source = await readFile(join(dir, name), 'utf8')
        if (/\/api\/(room|relay)/.test(source))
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.env.VERCEL || process.env.VERCEL_ENV) throw Error('Run ZIP packaging locally')
  const [target, version] = process.argv.slice(2)
  if (!validTarget(target, version)) throw Error('Choose a game and a version')
  await run(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit']).catch((error) => {
    throw Error(error.stdout || error.message)
  })
  const record = await packageGame(target, version)
  console.log('ZIP ready for manual upload')
  console.log(join(releases, record.file))
  console.log(record.branch, record.commit, record.dirty ? '(uncommitted edits)' : '')
}
