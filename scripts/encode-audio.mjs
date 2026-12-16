// Maintainer command. The website and ZIP builders need no native encoder.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, renameSync } from 'node:fs'
import { musicBank } from './game-assets.mjs'

const { files } = await musicBank('all')
mkdirSync('audio', { recursive: true })
let count = 0
for (const { input, encoded } of files) {
  if (existsSync(encoded)) continue
  const temp = encoded + '.' + process.pid + '.tmp'
  execFileSync('ffmpeg', [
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
    '-f',
    'mp3',
    temp,
  ])
  renameSync(temp, encoded)
  count++
}
console.log('Encoded', count, 'new recordings out of', files.length, 'unique takes.')
