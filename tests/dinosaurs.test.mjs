import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { cast } from '../src/characters/catalog.mjs'
import { dinosaurs, soundModes } from '../src/characters/dinosaurs.mjs'
import { renderDinosaur, sampleRate, stemLevels } from '../src/dino-audio.mjs'
import { phrase, home, slots } from '../src/mix.mjs'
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
test('T. rex answers the stomps with a pitched roar in both phrases', () => {
  const [, music] = renderDinosaur(0)
  const beat = (sampleRate * phrase) / 16
  for (const t of [5.5, 26]) {
    const middle = music.slice(t * beat, (t + 0.5) * beat)
    const rms = Math.sqrt(middle.reduce((sum, x) => sum + x * x, 0) / middle.length)
    assert.ok(rms > 0.16)
  }
})

test('no group of up to seven dinosaurs overloads either phrase', () => {
  const bank = dinosaurs.map((_, i) => renderDinosaur(i))
  const values = new Float32Array(bank.length)
  for (const mode of soundModes) {
    const [calls, music] = stemLevels(mode)
    let peak = 0
    for (let j = 0; j < bank[0][0].length; j++) {
      for (let i = 0; i < bank.length; i++) values[i] = bank[i][0][j] * calls + bank[i][1][j] * music
      // Picking the strongest positive and negative voices per sample bounds
      // every possible lineup without enumerating thousands of combinations.
      values.sort()
      let top = 0,
        bottom = 0
      for (let i = 0; i < slots; i++) {
        top += Math.max(0, values[values.length - 1 - i])
        bottom += Math.min(0, values[i])
      }
      peak = Math.max(peak, top, -bottom)
    }
    assert.ok(peak > 0.4 && peak < 0.95, mode + ' peak ' + peak)
  }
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
