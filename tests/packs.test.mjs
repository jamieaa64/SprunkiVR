import assert from 'node:assert/strict'
import test from 'node:test'
import { packs, level, bonuses, cardStatus, readAlbum } from '../src/characters/packs.mjs'
import { chorus } from '../src/arcade/chorus.mjs'
import { phrase, schedule, home } from '../src/mix.mjs'
import { renderDinosaur, sampleRate } from '../src/dino-audio.mjs'
import { profiles } from '../src/social/saves.mjs'
import { validBoard } from './board-state.mjs'
import { validMessage } from '../src/social/protocol.mjs'

test('one unique card per slot, one gated visitor per pack and no untrusted source paths', () => {
  assert.equal(packs.sprunki[19].id, 'black')
  assert.equal(packs.dino[19].id, 'meteor')
  for (const cards of Object.values(packs)) {
    assert.equal(cards.length, 20)
    assert.equal(new Set(cards.map((c) => c.id)).size, 20)
    for (const [i, card] of cards.entries()) {
      assert.equal(card.index, i)
      assert.ok(card.story && card.part && card.fact)
      if (card.id !== 'meteor')
        assert.match(card.source, /^https:\/\/(en.wikipedia.org|www.nhm.ac.uk|www.amnh.org)\//)
    }
  }
})

test('Blaster schedules a full phrase for a quick hit and queues the zombie and the next wave together', () => {
  const track = chorus()
  const foe = () => ({ root: { visible: true }, changed: false, life: 0 })
  const foes = [foe(), foe(), foe()]
  foes[2].root.visible = false
  let clock = schedule({ epoch: null, cues: [] }, track(foes, true, 0), 10)
  const first = clock.epoch
  assert.equal(clock.cues[0], clock.cues[1])
  assert.equal(clock.cues[2], null)
  foes[0].changed = true
  foes[1].life = 0.9
  clock = schedule(clock, track(foes, true, 0.4), first + 0.4)
  assert.equal(clock.cues[20], first + phrase)
  assert.equal(clock.cues[1], first)
  foes[0].life = 0.9
  foes[2].root.visible = true
  clock = schedule(clock, track(foes, true, 1.8), first + 1.8)
  assert.equal(clock.cues[2], first + phrase)
  clock = schedule(clock, track(foes, true, phrase + 0.01), first + phrase + 0.01)
  assert.equal(clock.cues[0], null)
  assert.equal(clock.cues[1], null)
  assert.equal(clock.cues[20], first + phrase)
  const next = track(foes, true, 2 * phrase + 0.01)
  assert.equal(next[20], home)
  assert.equal(next[2], 0)
  assert.deepEqual(track(foes, false, 21), [])
  assert.equal(track(foes, true, 0)[2], 0)
})

test('every zombie and Meteor have finite calls and music on the shared clock', () => {
  for (const c of packs.dino) {
    const parts = renderDinosaur(c.index, true)
    for (const stem of parts) {
      assert.equal(stem.length, sampleRate * 2 * phrase)
      assert.ok(stem.every((s) => Math.abs(s) < 1))
      assert.ok(stem.some((s) => s > 0.08))
    }
    if (c.index !== 19) assert.notDeepEqual(parts, renderDinosaur(c.index))
  }
})

test('old profiles get empty albums, cards are permanent and ranks are shared only within each slot', () => {
  const map = new Map()
  const doc = {
    location: { protocol: 'https:' },
    get cookie() {
      return [...map.values()].join('; ')
    },
    set cookie(v) {
      map.set(v.split('=')[0], v.split(';')[0])
    },
  }
  const book = profiles(doc)
  assert.equal(book.current.album.xp, 0)
  book.equip('dino')
  book.collect('dino', 19, true, 2)
  book.collect('dino', 19, false)
  book.collect('sprunki', 0, false, 1)
  book.collect('invalid', 3, true, 1)
  book.collect('sprunki', 20, true, 1)
  book.collect('sprunki', 0, false, 2)
  assert.equal(cardStatus(book.current.album, 'dino', 19), 2)
  assert.equal(cardStatus(book.current.album, 'sprunki', 0), 1)
  assert.equal(book.current.album.xp, 5)
  assert.equal(level(book.current.album.xp), 2)
  book.select(1)
  assert.equal(book.current.album.pack, 'sprunki')
  assert.equal(book.current.album.xp, 0)
  const reload = profiles(doc)
  reload.select(0)
  assert.equal(reload.current.album.pack, 'dino')
  assert.equal(reload.current.album.xp, 5)
  assert.equal(cardStatus(reload.current.album, 'dino', 19), 2)
  assert.deepEqual(
    readAlbum({ sprunki: -1, dino: 2 ** 20, dinoFoil: 5, xp: Infinity, pack: 'invalid' }),
    readAlbum(),
  )
  assert.ok(bonuses(level(5)).delay < bonuses(1).delay)
  assert.ok(bonuses(level(15)).speed > bonuses(1).speed)
  assert.equal(bonuses(level(30)).lives, 4)
  assert.equal(bonuses(level(50)).bounces, 2)
})

test('only hosts select valid arcade packs and bounded transformation states', () => {
  const start = { type: 'play', mode: 'blaster', hero: 'J', enabled: false, pack: 'dino' }
  assert.ok(validMessage(start, 'host'))
  assert.ok(!validMessage(start, 'guest'))
  assert.ok(validMessage({ ...start, pack: 'mixed' }, 'host'))
  assert.ok(!validMessage({ ...start, pack: 'mixed' }, 'guest'))
  assert.ok(!validMessage({ ...start, pack: 'oc-deluxe' }, 'host'))
  assert.ok(!validMessage({ ...start, pack: 'other' }, 'host'))
  assert.ok(!validMessage({ ...start, mode: 'vanilla' }, 'host'))
  assert.ok(validMessage({ type: 'play', mode: 'dino', enabled: true, hero: 'J' }, 'host'))
  const data = Array(299).fill(0)
  data[197] = 1
  data[3] = 1
  data[2] = 4
  data[196] = 4
  assert.ok(!validMessage({ type: 'arcade', kind: 'frame', data }, 'host'))
  assert.ok(validBoard(data))
  data[196] = 3
  assert.ok(!validBoard(data))
  data[196] = 5
  data[64] = 3
  assert.ok(validBoard(data))
  data[64] = 4
  assert.ok(!validBoard(data))
})
