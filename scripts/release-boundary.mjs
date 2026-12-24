import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

// Check public/ copies as well as emitted chunks. Fail before an uploadable
// build can succeed, even when a local component has been renamed or minified.
export async function checkOutput(directory) {
  for (const name of await readdir(directory, { recursive: true })) {
    const file = name.replaceAll('\\', '/')
    if (
      /(^|\/)(\.local-packs|\.agent|\.playwright-cli)(\/|$)|\.sb3$|(^|\/)[a-f0-9]{32}\.(wav|mp3|svg|png)$/i.test(
        file,
      )
    )
      throw Error('Local review material in release: ' + name)
    if (
      file.startsWith('oc-deluxe/') &&
      !/^oc-deluxe\/(?:[0-9a-f]{16}\.mp3|(?:[1-9]|1\d|2[1-9]|3\d|4[0-5])\.webp)$/.test(file)
    )
      throw Error('Unexpected OC asset: ' + name)
    if (file.toLowerCase().endsWith('.zip')) throw Error('Archive in release: ' + name)
    if (/(^|\/)(__dev|dev|originals|dashboard|emulator)(?:[./-]|$)/i.test(file))
      throw Error('Local file in release: ' + name)
    if (!/\.(?:js|mjs|html|css|map)$/i.test(file)) continue
    const text = await readFile(join(directory, name), 'utf8')
    if (
      /\.local-packs\/|__OC_DELUXE__|@turbowarp\/scaffolding|scratch-stage|__dev\/|__performanceProbe|installRuntime|XRDevice|Run performance tests|npm run zip --|Build ZIP ↓|#dashboard\b/.test(
        text,
      )
    )
      throw Error('Local tooling in release: ' + name)
  }
}

export const releaseBoundary = {
  name: 'exclude-dev-tools',
  apply: 'build',
  async writeBundle({ dir }, bundle) {
    for (const chunk of Object.values(bundle)) {
      if (chunk.type !== 'chunk') continue
      for (const id of chunk.moduleIds) {
        if (
          /\/(node_modules\/@turbowarp\/scaffolding\/|dev\/|src\/emulator\.ts|server\/(dashboard|performance|animation-requests)\.mjs)/.test(
            id.replaceAll('\\', '/').replace(process.cwd(), ''),
          )
        )
          throw Error('Local module bundled: ' + id)
      }
    }
    await checkOutput(dir)
  },
}
