import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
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

// The website, performance probe and ZIPs all use the same production assets.
// Development still serves the original WAVs directly from public/.
export function gameAssets(target = 'all') {
  let bank
  return {
    name: 'game-assets',
    apply: 'build',
    async config() {
      bank = await musicBank(target)
      return {
        build: { copyPublicDir: false },
        define: { __AUDIO_FILES__: JSON.stringify(bank.urls) },
      }
    },
    async generateBundle() {
      for (const { input, encoded, fileName } of bank.files) {
        let source
        try {
          source = await readFile(encoded)
        } catch (cause) {
          throw Error('Missing MP3 for ' + input + '. Run npm run audio:encode.', { cause })
        }
        this.emitFile({ type: 'asset', fileName, source })
      }
      for (const entry of await readdir('public', { recursive: true, withFileTypes: true })) {
        if (!entry.isFile() || entry.name.endsWith('.wav')) continue
        const path = join(entry.parentPath, entry.name)
        const fileName = path.slice('public/'.length).replaceAll('\\', '/')
        if (!includesAsset(target, fileName)) continue
        this.emitFile({ type: 'asset', fileName, source: await readFile(path) })
      }
    },
  }
}
