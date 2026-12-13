import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cast, black } from '../src/characters/catalog.mjs'

// Optional maintainer workflow. Normal builds use the checked-in files.
const source = resolve(process.env.SCRATCH_DIR || '../extracted')
const { targets } = JSON.parse(readFileSync(resolve(source, 'project.json'), 'utf8'))
const costumes = targets.find((target) => target.name === 'Icons').costumes
const destination = resolve('public/band')
mkdirSync(destination, { recursive: true })
function copy(file, key, ext, folder = destination) {
  const asset = file?.md5ext
  if (!/^[0-9a-f]{32}\.(svg|wav)$/.test(asset) || !asset.endsWith('.' + ext)) {
    throw Error('Missing or invalid asset for ' + key)
  }
  copyFileSync(resolve(source, asset), resolve(folder, key + '.' + ext))
}
for (const [index, role] of cast.entries()) {
  const number = String(role.number).padStart(2, '0')
  for (const state of ['a', 'b', 'c']) {
    copy(
      costumes.find((costume) => costume.name === number + '-' + state),
      index + '-' + state,
      'svg',
    )
  }
  const sprite = targets.find((t) => t.name === role.target)
  for (const phrase of [0, 1]) copy(sprite.sounds[phrase], index + '-' + phrase, 'wav')
}
writeFileSync(resolve(destination, 'available'), 'true\n')

// The Phase 2 setting uses the source project's own costumes and 140 BPM
// recordings. Keep this opt-in bank separate from Vanilla's network requests.
const night = resolve('public/phase2')
mkdirSync(night, { recursive: true })
for (const state of ['a', 'b', 'c'])
  copy(
    costumes.find((c) => c.name === '20-' + state),
    '19-' + state,
    'svg',
    night,
  )
for (const [i, role] of [...cast, black].entries()) {
  const sprite = targets.find((t) => t.name === role.target)
  const idle = sprite.costumes.find((c) => c.name === (role === black ? 'idle' : 'idle2'))
  const frames = sprite.costumes.filter((c) => c.name.startsWith('anim???'))
  const poses = [idle, frames[0] ?? idle, frames[Math.floor(frames.length / 2)] ?? idle]
  for (const [j, asset] of [
    ...poses,
    ...sprite.sounds.slice(role === black ? 0 : 2, role === black ? 2 : 4),
  ].entries()) {
    const ext = j < 3 ? 'svg' : 'wav'
    const key = i + '-' + (j % 3)
    copy(asset, key, ext, night)
  }
}
