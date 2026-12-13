import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { cast } from '../src/characters/catalog.mjs'
import { dinosaurs, soundModes } from '../src/characters/dinosaurs.mjs'
import { renderDinosaur, sampleRate } from '../src/dino-audio.mjs'
import { phrase, home } from '../src/mix.mjs'
import { profiles } from '../src/social/saves.mjs'

test('every dinosaur has two distinct, finite stems on the Vanilla loop grid', () => {
  assert.equal(dinosaurs.length, cast.length)
  assert.equal(new Set(dinosaurs.map((d) => d.name)).size, 19)
  const hashes = new Set()
  for (const [i, d] of dinosaurs.entries()) {
    assert.equal(d.motif.length, 16)
    const parts = renderDinosaur(i)
    assert.equal(parts.length, 2)
    for (const samples of parts) {
      assert.equal(samples.length, sampleRate * phrase * 2)
      assert.ok(samples.every((x) => Math.abs(x) < 1))
      assert.ok(samples.subarray(0, sampleRate).some((x) => Math.abs(x) > 0.01))
      assert.ok(samples.subarray(-sampleRate * phrase).some((x) => Math.abs(x) > 0.01))
      assert.ok(Math.abs(samples[0]) + Math.abs(samples.at(-1)) < 0.001)
      hashes.add(createHash('sha256').update(samples).digest('hex'))
    }
  }
  assert.equal(hashes.size, 38)
})
test('older profiles keep Vanilla, validate dinosaur settings and save independent mixes', () => {
  const jar = new Map()
  const doc = {
    location: { protocol: 'https:' },
    get cookie() {
      return [...jar].map(([k, v]) => k + '=' + v).join('; ')
    },
    set cookie(raw) {
      const [k, v] = raw.split(';')[0].split('=')
      jar.set(k, v)
    },
  }
  const mix = cast.map((_, i) => (i === 4 ? 3 : home))
  doc.cookie =
    'sprunkivr_p0=' + encodeURIComponent(JSON.stringify({ mix, dinoMix: [4, 4], sound: 'bad' }))
  const book = profiles(doc)
  assert.equal(book.current.sound, 'Calls')
  assert.ok(book.current.dinoMix.every((n) => n === home))
  const dino = mix.slice().reverse()
  book.mix(dino, true)
  book.sound('Blend')
  book.select(1)
  assert.equal(book.current.sound, soundModes[0])
  assert.notDeepEqual(book.current.dinoMix, dino)
  book.select(0)
  const saved = profiles(doc).current
  assert.deepEqual(saved.mix, mix)
  assert.deepEqual(saved.dinoMix, dino)
  assert.equal(saved.sound, 'Blend')
})
