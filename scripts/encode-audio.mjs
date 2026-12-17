// Maintainer command. The website and ZIP builders need no native encoder.
import { mkdirSync } from 'node:fs'
import { encodeTrack } from './encode-track.mjs'
import { musicBank } from './game-assets.mjs'

const { files } = await musicBank('all')
mkdirSync('audio', { recursive: true })
let count = 0
for (const { input, encoded } of files) {
  if (encodeTrack(input, encoded)) count++
}
console.log('Encoded', count, 'new recordings out of', files.length, 'unique takes.')
