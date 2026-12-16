import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { includesAsset, targets } from '../src/targets.mjs'
import { clips } from '../src/characters/actions/clips.mjs'
import { packLabels, packs } from '../src/characters/packs.mjs'
import { visitors } from '../src/characters/catalog.mjs'

const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'))

test('every character pack has a display name', () => {
  assert.deepEqual(Object.keys(packLabels).sort(), Object.keys(packs).sort())
})

for (const [id, target] of Object.entries(targets)) {
  test(id + ' has a working game guide and release assets', () => {
    assert.match(id, /^[a-z][a-z0-9-]*$/)
    const { guide, pack } = target
    assert.ok(target.name && guide.kind && guide.intro && guide.detail)
    assert.ok(existsSync('src/' + guide.source), guide.source)
    assert.ok(scripts['test:' + guide.test], guide.test)
    for (const name of target.covers) {
      const file = 'covers/' + name + '.webp'
      assert.ok(existsSync('public/' + file), file)
      assert.ok(includesAsset(id, file) && includesAsset('all', file))
    }
    if (id === 'all') return
    assert.ok(pack === 'equipped' || Object.hasOwn(packs, pack), pack)
    for (const player of target.players || []) {
      const cast = pack === 'equipped' ? visitors : [...visitors, ...packs[pack]]
      assert.ok(
        cast.some((person) => person.id === player.toLowerCase()),
        player,
      )
    }
    if (guide.parent) {
      assert.notEqual(guide.parent, id)
      assert.ok(Object.hasOwn(targets, guide.parent), guide.parent)
    }
    if (guide.animations && guide.animations !== 'catalogue')
      for (const name of guide.animations) assert.ok(clips.has(name), name)
  })
}
