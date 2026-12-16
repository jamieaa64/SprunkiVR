import test from 'node:test'
import assert from 'node:assert/strict'
import { town, index } from '../src/arcade/town.mjs'
import { packTown, unpackTown } from '../src/social/saves.mjs'
import { arrivalGesture, nextStop } from '../src/arcade/resident-life.mjs'
import { cityPreferences } from '../src/characters/city-preferences.mjs'
import { packs } from '../src/characters/packs.mjs'

test('tastes are keyed to characters and never added to town cookies', () => {
  for (const pack of ['sprunki', 'dino']) {
    const city = town(undefined, pack)
    city.workers.forEach((w, i) => {
      const expected = cityPreferences[packs[pack][i].id]
      assert.equal(w.favoriteFun, expected.favoriteFun)
      assert.equal(w.favoriteJob, expected.favoriteJob)
      assert.equal(packs[pack][w.friend].id, expected.pal)
    })
    const save = city.save()
    const data = packTown(save)
    assert.equal(data[4].length, 4)
    assert.ok(!('residents' in save))
    city.toggleMixed()
    assert.equal(city.workers[1].favoriteFun, cityPreferences.triceratops.favoriteFun)
    city.toggleMixed()
    const copy = town(unpackTown(data), pack)
    for (const key of [
      'home',
      'job',
      'favoriteJob',
      'favoriteFun',
      'happiness',
      'friend',
      'routine',
    ])
      assert.equal(copy.workers[0][key], city.workers[0][key], key)
  }
})

test('Oren visits Pinki and Simon visits Oren during their rounds', () => {
  const city = town({ ...town().save(), people: 19 })
  const [oren, simon, pinki] = [0, 13, 17].map((i) => city.workers[i])
  // Give late arrivals addresses for the route choice in this small starter town.
  pinki.home = index(4, 6)
  for (const [w, pal] of [
    [oren, pinki],
    [simon, oren],
  ]) {
    const stops = Array.from({ length: 6 }, () => [nextStop(w, city.workers), w.activity])
    assert.ok(stops.some(([id, activity]) => id === pal.home && activity === 'Visiting a friend'))
  }
})

test('a local wheel and a lost job affect Oren immediately and survive rebuilding the town', () => {
  const city = town()
  const w = city.workers[0]
  const wheel = index(5, 6)
  assert.equal(w.happiness, 1)
  assert.ok(city.paint(wheel, 'wheel'))
  assert.equal(w.happiness, 1)
  for (let i = 0; i < 1200 && city.cells[wheel].progress < 1; i++) city.step(1 / 30)
  assert.equal(w.play, wheel)
  assert.equal(w.happiness, 2)
  assert.equal(town(unpackTown(packTown(city.save()))).workers[0].happiness, 2)
  const react = () => Array.from({ length: 5 }, () => arrivalGesture(w, 0))
  w.activity = 'Going out'
  assert.ok(react().includes('jump'))
  assert.ok(city.paint(wheel, 'erase'))
  assert.equal(w.happiness, 1)
  assert.ok(city.paint(index(3, 6), 'erase'))
  assert.ok(w.happiness < 0)
  assert.ok(react().includes('sad'))
  assert.equal(town(unpackTown(packTown(city.save()))).workers[0].happiness, w.happiness)
})

test('station and pizzeria progress stay in two characters at all construction stages', () => {
  const save = town().save()
  for (let n = 0; n <= 100; n++) {
    for (const type of ['pizza', 'station']) {
      save.plots[index(3, 6)] = { type, progress: n / 100 }
      const data = packTown(save)
      assert.deepEqual(unpackTown(data).plots[index(3, 6)], save.plots[index(3, 6)])
    }
  }
  const data = packTown(save)
  for (const code of ['Cz', 'BA', 'D0']) {
    data[1] = code + data[1].slice(2)
    assert.equal(unpackTown(data), undefined)
  }
})
