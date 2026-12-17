import { execFileSync } from 'node:child_process'
import { existsSync, renameSync } from 'node:fs'

export function encodeTrack(input, encoded) {
  if (existsSync(encoded)) return false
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
  return true
}
