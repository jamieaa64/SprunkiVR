import assert from 'node:assert/strict'
import test from 'node:test'
import { town, index, area, cols, rows, neighbors, col, row } from '../src/arcade/town.mjs'
import { day, prices, districts } from '../src/arcade/districts.mjs'
import { packTown, unpackTown, profiles } from '../src/social/saves.mjs'
import { moving } from '../src/physics.mjs'

test('shop pickup spends saved city cash and refuses a purchase below the price', () => {
  const city = town({ ...town().save(), money: 3 })
  assert.equal(city.buyCupcake(), true)
  assert.equal(city.money, 1)
  const loaded = town(unpackTown(packTown(city.save())))
  assert.equal(loaded.buyCupcake(), false)
  assert.equal(loaded.money, 1)
})
function play(city, seconds) {
  for (let i = 0; i < seconds * 60; i++) city.step(1 / 60)
}
test('player tidy-ups reward city cash with a 5% bonus and respect the save ceiling', () => {
  const city = town()
  const start = city.money
  assert.deepEqual(
    [0, 0.04999, 0.05, 0.44999, 0.45, 0.99999].map((roll) => city.tidyReward(roll)),
    [3, 3, 2, 2, 1, 1],
  )
  assert.equal(town(unpackTown(packTown(city.save()))).money, start + 12)
  const full = town({ ...city.save(), money: 999998 })
  assert.equal(full.tidyReward(0), 1)
  assert.equal(full.tidyReward(0.7), 0)
  assert.equal(full.money, 999999)
})

test('jobs, local fun and beds limit growth and employed residents pay taxes', () => {
  const city = town()
  const start = city.money
  assert.equal(city.stats.income, 9)
  assert.deepEqual(
    new Set(city.stats.roster.map((w) => w.job)),
    new Set([index(5, 4), index(9, 6), index(3, 6)]),
  )
  assert.ok(city.workers.slice(0, 3).every((w) => w.home >= 0 && w.job >= 0 && w.play >= 0))
  play(city, day + 0.1)
  assert.equal(city.money, start + 12)
  play(city, 12)
  assert.equal(city.people, 5)
  assert.equal(city.stats.need, 'Fun near homes')
  for (const w of city.workers.slice(0, 5)) {
    assert.equal(city.cells[w.home].type, 'home')
    assert.ok(['shop', 'pizza'].includes(city.cells[w.job].type))
    assert.equal(city.cells[w.play].type, 'park')
  }
  city.paint(index(5, 4), 'erase')
  city.paint(index(3, 6), 'erase')
  assert.equal(city.stats.income, 9)
  assert.equal(city.workers.filter((w) => w.job >= 0).length, 3)
  city.paint(index(9, 6), 'erase')
  const money = city.money
  play(city, day)
  assert.equal(city.money, money)
  assert.equal(city.stats.income, 0)
})

test('buy the first two districts, improve houses near attractions, reach all residents and save', () => {
  const city = town()
  assert.equal(city.expand(), false)
  assert.equal(city.paint(index(cols, 0), 'shop'), false)
  const before = city.money
  assert.ok(city.paint(index(5, 6), 'fountain'))
  assert.equal(city.money, before - prices.fountain)
  assert.equal(city.stats.upgrades.size, 0)
  play(city, 22)
  assert.ok(city.stats.upgrades.has(index(4, 6)))
  assert.equal(city.stats.beds, 9)
  assert.equal(city.people, 8)
  assert.equal(city.stats.income, 32)
  const price = city.sale.price
  const cash = city.money
  assert.ok(city.expand())
  assert.equal(city.money, cash - price)
  assert.ok(city.owned(index(cols, 0)))
  assert.equal(city.owned(index(0, rows)), false)
  for (const [x, z, type] of [
    [6, 6, 'home'],
    [7, 6, 'shop'],
    [8, 4, 'shop'],
    [7, 4, 'wheel'],
    [6, 3, 'home'],
    [5, 3, 'shop'],
    [7, 3, 'shop'],
    [9, 3, 'shop'],
    [8, 3, 'home'],
    [9, 4, 'home'],
  ]) {
    play(city, 12)
    assert.ok(city.paint(index(x, z), type), city.reason)
  }
  play(city, 45)
  assert.equal(city.people, 19)
  assert.ok(city.expand())
  assert.ok(city.paint(index(0, rows), 'park'))
  const copy = town(unpackTown(packTown(city.save())))
  assert.equal(copy.money, city.money)
  assert.equal(copy.land, 2)
  assert.equal(copy.people, 19)
  assert.equal(copy.stats.income, city.stats.income)
  assert.equal(copy.cells[index(7, 4)].type, 'wheel')
  assert.equal(copy.cells[index(5, 6)].type, 'fountain')
  assert.equal(copy.cells[index(0, rows)].type, 'park')
  assert.equal(copy.payday, city.payday)
})

test('a distant attraction does not upgrade a home and removing one ends the bonus', () => {
  const city = town()
  const far = index(10, 3),
    near = index(3, 4),
    home = index(4, 4)
  city.paint(far, 'fountain')
  play(city, 13)
  assert.equal(city.stats.upgrades.has(home), false)
  city.paint(near, 'fountain')
  play(city, 13)
  assert.ok(city.stats.upgrades.has(home))
  city.paint(near, 'erase')
  assert.equal(city.stats.upgrades.has(home), false)
})
test('demolition cannot strand a town with no funds and no jobs', () => {
  const data = town().save()
  data.money = 0
  for (const c of data.plots) if (['home', 'shop', 'pizza'].includes(c.type)) c.type = ''
  const city = town(data)
  assert.equal(city.paint(index(5, 4), 'train'), false)
  assert.equal(city.paint(index(5, 4), 'shop'), false)
  play(city, day + 0.1)
  assert.equal(city.money, prices.home + prices.shop)
  assert.ok(city.paint(index(5, 4), 'shop'))
  assert.ok(city.paint(index(4, 4), 'home'))
  assert.equal(city.money, 0)
  play(city, 20)
  assert.ok(city.stats.income > 0 && city.money > 0)
})
test('neighbours react to visits, arrivals and completed work without saving animation state', () => {
  const city = town()
  city.paint(index(5, 6), 'home')
  const seen = new Set()
  let greeted = false
  for (let i = 0; i < 1800; i++) {
    const before = city.people
    const done = city.step(1 / 60)
    if (city.people > before && city.workers[before].gesture === 'wave') greeted = true
    for (const w of city.workers) {
      assert.ok(w.progress >= 0 && w.progress <= 1)
      if (w.gesture === 'cheer' && done.length) seen.add('cheer')
      if (w.goal < 0 || w.walking) continue
      if (w.goal === w.play && w.gesture === 'dance') seen.add('dance')
      if (w.goal === w.job && w.gesture === 'clap') seen.add('clap')
      if (w.goal === w.home && w.gesture === 'wave') seen.add('wave')
    }
  }
  assert.ok(greeted)
  assert.deepEqual(seen, new Set(['wave', 'clap', 'dance', 'cheer']))
  for (let t = 0; t < 600 && !city.workers.some((w) => w.gesture); t++) city.step(1 / 60)
  const i = city.workers.findIndex((w) => w.gesture)
  assert.ok(town(city.save()).workers.every((w) => !w.gesture))
  assert.ok(i >= 0 && city.pick(i))
  assert.equal(city.workers[i].gesture, '')
})
test('a builder can be grabbed, thrown and land safely while the site is reassigned', () => {
  const city = town()
  const site = index(5, 6)
  city.paint(site, 'home')
  play(city, 2)
  const i = city.workers.findIndex((w) => w.goal === site && w.work)
  assert.ok(i >= 0)
  assert.ok(city.pick(i))
  const w = city.workers[i]
  city.hold(i, 10, 3, 1.5)
  play(city, 1)
  assert.equal(w.x, 10)
  assert.equal(w.motion.height, 1.5)
  assert.ok(city.workers.some((other) => other !== w && other.goal === site && other.work))
  city.drop(i, { vx: 6, vy: 4, vz: 0 })
  play(city, 0.25)
  assert.ok(w.x > 10 && w.motion.height > 1.5)
  play(city, 12)
  assert.equal(moving(w.motion), false)
  assert.equal(city.cells[site].progress, 1)
  assert.ok(w.goal >= 0 && !w.held && !w.work)
})
test('the centre island preserves plot and vehicle IDs from both old save formats', () => {
  const save = town().save()
  const plots = save.plots.slice(0, area)
  const city = town({ version: 1, plots, people: 6, units: save.units })
  assert.equal(city.land, 0)
  assert.ok(city.owned(index(0, 0)))
  assert.ok(city.owned(index(cols - 1, rows - 1)))
  assert.equal(city.owned(index(-1, 0)), false)
  const old = packTown(save).slice(0, 3)
  const legacy = unpackTown(old)
  assert.equal(legacy.land, 0)
  assert.deepEqual(legacy.plots.slice(0, area), plots)
  const second = unpackTown([...old, [377, 2, 5100, 1200]])
  assert.deepEqual(second.units, save.units)
  assert.deepEqual(second.plots.slice(0, area), plots)
  assert.deepEqual([second.money, second.land, second.clock, second.arrival], [377, 2, 5.1, 1.2])
})

test('eight purchases each add a district and plots connect across all district seams', () => {
  const city = town({ ...town().save(), people: 19, money: 999999 })
  assert.equal(area, 13 * 11)
  assert.equal(districts.length, 9)
  const count = () => city.cells.filter((_, i) => city.owned(i)).length
  assert.equal(count(), area)
  for (const [k, [dx, dz]] of districts.entries()) {
    const first = index(dx * cols, dz * rows)
    if (k) {
      assert.equal(city.paint(first, 'park'), false)
      const balance = city.money - city.sale.price
      assert.ok(city.expand())
      assert.equal(city.money, balance)
    }
    assert.equal(count(), (k + 1) * area)
    assert.ok(city.paint(first, 'park'))
    assert.equal(town(unpackTown(packTown(city.save()))).cells[first].type, 'park')
  }
  assert.equal(city.expand(), false)
  assert.equal(city.sale, undefined)
  for (let x = -cols; x < cols * 2; x++) {
    for (let z = -rows; z < rows * 2; z++) {
      const i = index(x, z)
      assert.deepEqual([col(i), row(i)], [x, z])
      for (const j of neighbors(i)) {
        if (j >= 0) assert.ok(neighbors(j).includes(i))
      }
    }
  }
  assert.equal(index(-cols - 1, 0), -1)
  assert.equal(index(cols * 2, 0), -1)
  assert.equal(index(0, -rows - 1), -1)
  assert.equal(index(0, rows * 2), -1)

  const edge = index(cols - 1, 3)
  assert.ok(city.paint(edge, 'track'))
  assert.ok(city.paint(index(cols, 3), 'track'))
  assert.ok(city.paint(edge, 'train'))
  const train = city.units.at(-1)
  play(city, 0.9)
  assert.equal(train.at, index(cols, 3))
})

test('moving residents reserves beds through replanning and reload, then frees them on demolition', () => {
  const city = town()
  const destination = index(8, 6)
  for (const id of [0, 1]) {
    assert.ok(city.pick(id))
    assert.ok(city.settle(id, destination))
    assert.equal(city.workers[id].held, false)
    assert.equal(city.workers[id].home, destination)
  }
  assert.ok(city.pick(2))
  assert.equal(city.settle(2, destination), false)
  assert.match(city.reason, /spare beds/)
  city.drop(2)
  play(city, 12)
  const copy = town(unpackTown(packTown(city.save())))
  assert.equal(copy.workers[0].home, destination)
  assert.equal(copy.workers[1].home, destination)
  assert.notEqual(copy.workers[2].home, destination)
  assert.ok(copy.paint(destination, 'erase'))
  assert.ok(copy.workers.every((w) => w.home !== destination))
  assert.ok(copy.save().homes.every((id) => id !== destination))
})

test('cars and trains carry one driver, who can be grabbed again or leave automatically', () => {
  const city = town()
  for (const vehicle of city.units.slice()) {
    assert.ok(city.pick(0))
    assert.ok(city.settle(0, -1, vehicle))
    assert.ok(city.pick(1))
    assert.equal(city.settle(1, -1, vehicle), false)
    city.drop(1)
    play(city, 1.5)
    const rider = city.workers[0]
    const where = city.travel(vehicle)
    assert.deepEqual([rider.x, rider.z], [where.x, where.z])
    assert.equal(rider.ride, vehicle)
    assert.ok(city.pick(0))
    assert.equal(rider.ride, null)
    assert.ok(city.settle(0, -1, vehicle))
    play(city, 13)
    assert.equal(rider.ride, null)
    assert.ok(city.pick(0))
    assert.ok(city.settle(0, -1, vehicle))
    assert.ok(city.paint(vehicle.at, 'erase'))
    assert.equal(rider.ride, null)
  }
})

test('a full city with twelve vehicles fits in its own cookie when local storage is blocked', () => {
  const jar = new Map()
  const doc = {
    location: { protocol: 'https:' },
    get cookie() {
      return [...jar.values()].join('; ')
    },
    set cookie(value) {
      assert.ok(value.length < 4096, 'Cookie uses ' + value.length + ' bytes including attributes')
      jar.set(value.split('=')[0], value.split(';')[0])
    },
  }
  const book = profiles(doc)
  const mask = (1 << 20) - 1
  Object.assign(book.current.album, {
    xp: 999999,
    sprunki: mask,
    dino: mask,
    sprunkiFoil: mask,
    dinoFoil: mask,
  })
  Object.assign(book.current, { hop: 86, blaster: 30, gold: 999999 })
  const save = town().save()
  Object.assign(save, {
    people: 19,
    money: 999999,
    land: 8,
    clock: 7.999,
    arrival: 4.999,
    mixed: true,
  })
  save.plots = save.plots.map(() => ({ type: 'track', progress: 0 }))
  save.units = Array.from({ length: 12 }, (_, i) => ({
    kind: 'track',
    at: save.plots.length - i - 1,
  }))
  save.homes = save.homes.map((_, i) => {
    const home = 1200 + i
    save.plots[home] = { type: 'home', progress: 1 }
    return home
  })
  book.rename('T')
  book.playProgression(true)
  book.best('hop', 87)
  assert.ok(book.city().save(save))
  assert.ok(jar.has('sprunkivr_p0_city'))
  assert.ok(jar.get('sprunkivr_p0').length < 300)
  const copy = profiles(doc)
  assert.deepEqual(copy.city().load(), save)
  assert.deepEqual(copy.current, book.current)
})
