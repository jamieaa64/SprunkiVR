import assert from 'node:assert/strict'
import test from 'node:test'
import { lineup, selectedPacks } from '../src/characters/lineup.mjs'
import { readAlbum } from '../src/characters/packs.mjs'
import { profiles } from '../src/social/saves.mjs'
import { isFriend } from '../src/arcade/blaster-rules.mjs'

test('casts are balanced, unique and keep the gated character out of regular slots', () => {
  for (let mask = 1; mask <= 7; mask++) {
    const seen = new Set()
    for (let n = 0; n < 44; n++) {
      const slots = lineup(mask, n)
      assert.equal(slots.pop().index, 19)
      assert.equal(new Set(slots.map((c) => c.pack + c.index)).size, 19)
      const counts = {}
      for (const { pack, index } of slots) {
        assert.notEqual(index, 19)
        counts[pack] = (counts[pack] || 0) + 1
        seen.add(pack + index)
      }
      assert.ok(Math.max(...Object.values(counts)) - Math.min(...Object.values(counts)) <= 1)
    }
    assert.equal(seen.size, (mask & 1 ? 19 : 0) + (mask & 2 ? 19 : 0) + (mask & 4 ? 44 : 0))
  }
  assert.equal(selectedPacks(readAlbum({ pack: 'dino', mix: 999 }), 7), 2)
  assert.equal(selectedPacks(readAlbum({ mix: 6 }), 3), 2)
  assert.equal(selectedPacks(readAlbum({ mix: 4 }), 3), 1)
})

test('local rewards do not alter either album and permissions are independent of profiles', () => {
  const map = new Map()
  const doc = {
    location: { protocol: 'https:' },
    get cookie() {
      return [...map.values()].join('; ')
    },
    set cookie(value) {
      map.set(value.split('=')[0], value.split(';')[0])
    },
  }
  const book = profiles(doc)
  book.savePermissions(false, false, true, true)
  book.setLineup(7, 38)
  book.collect('oc-deluxe', 44, true, 2)
  book.current.gold = 300
  assert.ok(book.befriend('oc-deluxe', 44))
  assert.ok(!book.befriend('oc-deluxe', 44))
  const again = profiles(doc)
  const { album, kit } = again.current
  assert.equal(album.xp, 2)
  assert.equal(album.sprunki | album.dino, 0)
  assert.equal(album.mix, 7)
  assert.equal(album.offset, 38)
  assert.ok(isFriend(kit, 'oc-deluxe', 44))
  assert.ok(!isFriend(kit, 'oc-deluxe', 12))
  again.select(1)
  assert.equal(selectedPacks(again.current.album, 7), 1)
  assert.deepEqual(again.permissions, {
    phase: false,
    multiplayer: false,
    dinoPhase: true,
    ocPhase: true,
  })
})
