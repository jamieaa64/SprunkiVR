import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  characters,
  band,
  cast,
  black,
  character,
  relationships,
  iconURL,
  soundURL,
} from '../src/characters/catalog.mjs'

const guide = (file) => readFileSync(new URL('../docs/characters/' + file, import.meta.url), 'utf8')
const asset = (path) => readFileSync(new URL('../public/' + path, import.meta.url))
test('every character has a unique ID and a linked, readable profile', () => {
  const index = guide('README.md')
  assert.equal(new Set(characters.map((c) => c.id)).size, 23)
  for (const { id, name } of characters) {
    const md = guide(id + '.md')
    assert.ok(index.includes('[' + name + '](' + id + '.md)'))
    assert.ok(md.startsWith('# ' + name + '\n'))
    for (const section of ['Personality', 'History and relationships', 'Sources'])
      assert.ok(md.includes('## ' + section))
    for (const [, link] of md.matchAll(/\]\(([\w-]+\.md)\)/g)) assert.ok(guide(link).length)
    if (band.includes(character(id)))
      assert.match(md, /https:\/\/incredibox-sprunki\.fandom\.com\/wiki\//)
  }
  for (const { from, to } of relationships) assert.notEqual(character(from), character(to))
  assert.deepEqual(
    relationships.filter((r) => r.type === 'partner'),
    [{ from: 'oren', type: 'partner', to: 'pinki' }],
  )
})

test('phase notes are indexed by character ID', () => {
  const ids = guide('phases.md')
    .split(/^## /m)
    .slice(1)
    .map((entry) => entry.split('\n')[0])
  assert.equal(new Set(ids).size, ids.length)
  for (const id of [...band.map((card) => card.id), 'meteor', 'little-rex'])
    assert.ok(ids.includes(id), id)
})

test('the supplied icons and audio resolve by ID and phase, including the gated slot', () => {
  assert.equal(cast.length, 19)
  for (const { id } of band) {
    for (const state of ['a', 'b', 'c']) {
      const svg = asset(iconURL(id, state)).toString()
      assert.match(svg, /<svg\b/)
      assert.doesNotMatch(
        svg,
        /<(?:script|foreignObject)\b|\bon\w+\s*=|\bhref\s*=\s*["'](?!#|data:image\/png;base64,)/i,
      )
    }
    for (const night of id === black.id ? [true] : [true, false]) {
      for (const take of [0, 1])
        assert.equal(asset(soundURL(id, take, night)).toString('ascii', 0, 4), 'RIFF')
    }
  }
  for (const bad of [
    () => iconURL('j'),
    () => iconURL('../'),
    () => iconURL('oren', '../'),
    () => soundURL('black', 0),
    () => soundURL('oren', 2),
  ])
    assert.throws(bad, RangeError)
})
