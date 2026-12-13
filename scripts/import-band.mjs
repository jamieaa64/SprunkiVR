import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cast } from '../src/cast.mjs'

// Optional maintainer workflow. Normal builds use the checked-in files.
const source = resolve(process.env.SCRATCH_DIR || '../extracted')
const { targets } = JSON.parse(readFileSync(resolve(source, 'project.json'), 'utf8'))
const costumes = targets.find((target) => target.name === 'Icons').costumes
const destination = resolve('public/band')
mkdirSync(destination, { recursive: true })
function copy(file, key, ext) {
  const asset = file?.md5ext
  if (!/^[0-9a-f]{32}\.(svg|wav)$/.test(asset) || !asset.endsWith('.' + ext)) {
    throw Error('Missing or invalid asset for ' + key)
  }
  copyFileSync(resolve(source, asset), resolve(destination, key + '.' + ext))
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
