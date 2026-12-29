import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import commands from '../src/characters/actions/catalog.json' with { type: 'json' }
import playlist from '../src/characters/oc-bank.json' with { type: 'json' }
import { includesAsset, recordings } from '../src/targets.mjs'

// Key encoded files by the source WAV hash so an edited take cannot reuse
// an old recording. Identical takes share one download.
export async function musicBank(target) {
  const files = new Map()
  const urls = {}
  for (const path of recordings(target)) {
    const input = join('public', path)
    const hash = createHash('sha256')
      .update(await readFile(input))
      .digest('hex')
    if (!files.has(hash)) {
      files.set(hash, {
        input,
        encoded: join('audio', hash + '.mp3'),
        fileName: path.replace(/\.wav$/, '.mp3'),
      })
    }
    urls['./' + path] = './' + files.get(hash).fileName
  }
  return { files: [...files.values()], urls }
}

// Only the website includes OC Deluxe. Resolve the reviewed playlist to
// playable URLs without putting source filenames or costume data in the app.
// Reuse existing MP3s when an OC and a built-in performer share a recording.
export function ocBank(files) {
  if (playlist.length !== 45) throw Error('Incomplete OC Deluxe bank')
  const bySource = new Map(files?.map((f) => [f.encoded, f.fileName]))
  function audio(hash) {
    if (!/^[0-9a-f]{64}$/.test(hash)) throw Error('Invalid OC audio key')
    if (!files) return '/audio/' + hash + '.mp3'
    const encoded = join('audio', hash + '.mp3')
    if (!bySource.has(encoded)) {
      const fileName = 'oc-deluxe/' + hash.slice(0, 16) + '.mp3'
      bySource.set(encoded, fileName)
      files.push({ encoded, fileName, input: 'OC Deluxe ' + hash.slice(0, 16) })
    }
    return './' + bySource.get(encoded)
  }
  return playlist.map(({ number, name, color, part, tracks }, index) => {
    if (
      number !== index + 1 ||
      tracks.length !== (number === 20 ? 1 : 2) ||
      tracks.some((phase) => phase.length < 1 || phase.length > 2)
    )
      throw Error('Invalid OC slot or takes at ' + (index + 1))
    return {
      number,
      name,
      color,
      part,
      icon: number === 20 ? null : (files ? './' : '/') + 'oc-deluxe/' + number + '.webp',
      tracks: tracks.map((phase) => phase.map(audio)),
    }
  })
}

// The website and performance probe include OC Deluxe. The ZIP builder
// opts out so its target-specific file lists and download budgets stay intact.
export function gameAssets(target = 'all', includeOC = target === 'all') {
  let bank
  return {
    name: 'game-assets',
    apply: 'build',
    async config() {
      bank = await musicBank(target)
      const oc = includeOC ? ocBank(bank.files) : null
      return {
        build: { copyPublicDir: false },
        define: {
          __OC_BANK__: JSON.stringify(oc),
          __AUDIO_FILES__: JSON.stringify(bank.urls),
          __SIMON_COMMAND_COUNT__: JSON.stringify(commands.length),
        },
      }
    },
    async generateBundle() {
      const icons = new Set(
        includeOC
          ? playlist.filter((c) => c.number !== 20).map((c) => 'oc-deluxe/' + c.number + '.webp')
          : [],
      )
      for (const { input, encoded, fileName } of bank.files) {
        let source
        try {
          source = await readFile(encoded)
        } catch (cause) {
          const command = fileName.startsWith('oc-deluxe/') ? 'oc:encode' : 'audio:encode'
          throw Error('Missing MP3 for ' + input + '. Run npm run ' + command + '.', { cause })
        }
        this.emitFile({ type: 'asset', fileName, source })
      }
      for (const entry of await readdir('public', { recursive: true, withFileTypes: true })) {
        if (!entry.isFile() || entry.name.endsWith('.wav')) continue
        const path = join(entry.parentPath, entry.name)
        const fileName = path.slice('public/'.length).replaceAll('\\', '/')
        if (!includesAsset(target, fileName)) continue
        if (!includeOC && (fileName === 'covers/oc-deluxe.webp' || fileName === 'licences/cheetah.txt')) continue
        if (fileName.startsWith('oc-deluxe/') && !icons.delete(fileName)) continue
        this.emitFile({ type: 'asset', fileName, source: await readFile(path) })
      }
      if (icons.size) throw Error('Missing OC icons: ' + [...icons].join(', '))
    },
  }
}
