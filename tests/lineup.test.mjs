import assert from 'node:assert/strict'
import test from 'node:test'
import { lineup, selectedPacks } from '../src/characters/lineup.mjs'
import { readAlbum } from '../src/characters/packs.mjs'
import { profiles } from '../src/social/saves.mjs'
import { ocBank, musicBank } from '../scripts/game-assets.mjs'
import { includesAsset } from '../src/targets.mjs'
import { isFriend } from '../src/arcade/blaster-rules.mjs'

test('web casts share recordings and expose only gameplay images and audio', async () => {
  const { files } = await musicBank('all')
  const cards = ocBank(files)
  const audio = new Set(files.map((file) => './' + file.fileName))
  assert.equal(audio.size, files.length)
  assert.equal(cards.length, 45)
  assert.equal(cards.filter((c) => c.icon).length, 44)
  for (const card of cards) {
    assert.ok(!('poses' in card) && !('takes' in card))
    if (card.number === 20) assert.equal(card.icon, null)
    else assert.ok(includesAsset('all', card.icon.slice(2)))
    for (const file of card.tracks.flat()) assert.ok(audio.has(file))
  }
  assert.ok(!includesAsset('all', 'oc-deluxe/20.webp'))
  assert.ok(!includesAsset('all', 'oc-deluxe/1.svg'))
  assert.ok(!includesAsset('dino', 'oc-deluxe/1.webp'))
})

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
  assert.equal(selectedPacks(book.current.album, 7, 'hop'), 3)
  assert.equal(selectedPacks({ mix: 4 }, 7, 'hop'), 1)
  assert.equal(selectedPacks({ mix: 4 }, 7, 'blaster'), 4)
  assert.equal(selectedPacks(book.current.album, 3, 'city'), 3)
  doc.cookie =
    'sprunkivr_controls=' + encodeURIComponent(JSON.stringify({ phase: true, dinoPhase: true }))
  assert.equal(book.permissions.phase, false)
  book.savePermissions(true, false)
  book.setLineup(7, 38)
  book.setLineup(6, 2, 'hop')
  book.setLineup(1, 0, 'city')
  book.setLineup(0, 9, 'city')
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
  assert.equal(selectedPacks(album, 7, 'city'), 1)
  assert.equal(selectedPacks(album, 7, 'blaster'), 7)
  assert.equal(selectedPacks(album, 7, 'hop'), 2)
  assert.equal(selectedPacks(album, 3, 'hop'), 2)
  assert.equal(album.games.hop.offset, 2)
  assert.ok(isFriend(kit, 'oc-deluxe', 44))
  assert.ok(!isFriend(kit, 'oc-deluxe', 12))
  again.select(1)
  assert.equal(selectedPacks(again.current.album, 7), 7)
  assert.deepEqual(again.permissions, {
    phase: true,
    multiplayer: false,
  })
})
