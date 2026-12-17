import test from 'node:test'
import assert from 'node:assert/strict'
import { lineup } from '../src/characters/lineup.mjs'
import {
  course,
  levelCount,
  bossMotion,
  patrolMotion,
  guardianSlots,
  rescueHistory,
  meadowGuests,
  validHistory,
  validRun,
} from '../src/arcade/hop-course.mjs'
import { rollOrb, runProgress, xpGoal } from '../src/arcade/blaster-xp.mjs'
import { validMessage } from '../src/social/protocol.mjs'

test('each seeded Hop campaign can be repeated, with all nineteen rescues and safe jumps', () => {
  assert.deepEqual(course(17, 2), course(17, 2))
  assert.notDeepEqual(course(17, 1).islands, course(18, 1).islands)
  // This particular second-act shelf once sat above the launch pad.
  const works = course(872068, 14)
  assert.ok(works.high.at(-1)[1] < works.vents.at(-1)[0] - 0.97)
  for (let seed = 1; seed < 1000000; seed += 271) {
    const cast = new Set()
    for (let level = 1; level <= levelCount; level++) {
      const { islands, links, patrols, flags, night, high, rest, kinds, act, guardian, vents } =
        course(seed, level)
      assert.equal(night, level === 3 || level === 4)
      assert.equal(act, level % 2 ? 1 : 2)
      if (act === 1) assert.ok(![...patrols.values()].includes(guardian))
      assert.equal(new Set(kinds).size, 4)
      assert.ok(!patrols.has(rest))
      const riseLimit = level <= 4 || level >= 9 ? 2 : level <= 6 ? 4.2 : 3.8
      assert.ok(high[0][2] - islands[rest][2] < riseLimit)
      for (let i = 1; i < high.length; i++) {
        const [a, b, h] = high[i]
        const [, prev, top] = high[i - 1]
        const flight = (8.55 + Math.sqrt(8.55 ** 2 - 36 * (h - top))) / 18
        assert.ok(b > a && a > prev && a - prev + 0.8 < 4.45 * (level >= 9 ? 1.25 : flight))
      }
      if (level >= 13) {
        assert.ok(high.length >= 2)
        assert.ok(high.at(-1)[1] < vents.at(-1)[0] - 0.97)
      }
      assert.equal(islands.length, 9)
      assert.equal(flags.length, 3)
      assert.equal(patrols.size, 6)
      assert.equal(new Set(patrols.values()).size, 6)
      for (const [i, id] of patrols) {
        assert.ok(id >= 0 && id < 19 && (cast.size === 19 || !cast.has(id)))
        assert.ok(i > 0 && i < 8)
        cast.add(id)
      }
      for (const { x, y } of flags)
        assert.ok(islands.some(([a, b, h]) => y === h && x > a + 0.25 && x < b - 0.3))
      for (let i = 1; i < islands.length; i++) {
        const [a, b, h] = islands[i]
        const [, prev, top] = islands[i - 1]
        const { kind, base, x, end } = links[i - 1]
        assert.ok(b - a >= 2.09)
        assert.equal(x, prev)
        assert.equal(end, a)
        if (level <= 2) assert.ok(['run', 'hill', 'down', 'block', 'retry'].includes(kind))
        if (['run', 'hill', 'down'].includes(kind)) {
          assert.ok(Math.abs(h - top) < (a - prev) * 1.1)
          continue
        }
        if (kind === 'retry') {
          assert.ok(top - base < 1.8 && h - base > 2.04 && base > -2.04)
        }
        if (kind === 'block') assert.ok(base > top && base - top < 1.4)
        if (kind === 'jet') assert.ok(vents.some(([at, y]) => Math.abs(at - x) < 0.54 && y === top))
        if (kind === 'climb') {
          assert.ok(h - base < 3.65 && h - top > 2.04)
          continue
        }
        // Leave room for the patrol on descent, including a glide or jet launch.
        const rise = h - top + (patrols.has(i) ? 0.84 : 0)
        const v = kind === 'jet' ? 12.3 : 8.55
        const flight =
          kind === 'glide' || kind === 'dash' ? 1.45 : (v + Math.sqrt(v * v - 36 * rise)) / 18
        assert.ok(a - prev + 1 < 4.45 * flight, [level, kind, a - prev, rise])
      }
    }
    assert.equal(cast.size, 19)
  }
})

test('the meadow includes only actual rescues from each act, including repeat friends', () => {
  const guardians = [4, 18, 11, 7, 10]
  const old = [2, 42, 4, 3, 8, 0, 4, 0, 66, 0, 65, 32, 64, 0, 0, 0, 0, 0, 0, 1]
  assert.ok(validRun(old))
  assert.ok(!validRun(old.with(2, 12)))
  const history = rescueHistory(old)
  assert.deepEqual(history, [65, 32, 64, ...Array(levelCount - 4).fill(0)])
  const patrol = (level, i) => [...course(42, level, guardians).patrols.values()][i]
  assert.ok(validHistory(history, 4, 4))
  assert.deepEqual(meadowGuests(42, guardians, history, 4, 66), [
    patrol(1, 0),
    4,
    patrol(2, 5),
    18,
    patrol(4, 1),
  ])
  assert.deepEqual(meadowGuests(42, guardians, [64], 2, 64), [4])
  for (let count = 0; count <= 59; count++) {
    const old = [1, 42, 10, 3, 1, 0, count, 0, 64, 0]
    const restored = rescueHistory(old)
    assert.ok(validHistory(restored, 10, count))
    assert.equal(meadowGuests(42, guardians, restored, 10, 64).length, count)
  }
})

test('XP rolls, overflow and one upgrade point per level match a fresh run', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(xpGoal), [100, 150, 225, 337, 506])
  assert.deepEqual(
    [0.7, 0.2, 0.03].map((x) => rollOrb(false, x)),
    [1, 2, 3],
  )
  assert.equal(rollOrb(true, 0.08), 3)
  const run = runProgress()
  assert.equal(run.spend('heart'), false)
  run.collect(2)
  run.collect(3)
  assert.equal(run.level, 2)
  assert.equal(run.xp, 25)
  assert.equal(run.spend('chord'), true)
  assert.equal(run.spend('tempo'), false)
  run.collect(3)
  run.collect(2)
  assert.equal(run.spend('tempo'), true)
  assert.equal(run.goal, 225)
  assert.equal(run.xp, 0)
  const peer = runProgress()
  peer.apply(run.pack(), 0)
  assert.deepEqual(peer.pack(), run.pack())
  assert.deepEqual(runProgress().pack(), [1, 0, 0, 0, 0, 0, 0])
})

test('co-op only accepts valid XP, drops, upgrade budgets and known choices', () => {
  const data = Array(299).fill(0)
  Object.assign(data, { 1: 1, 2: 3, 3: 1, 4: 5, 196: 1, 197: 2, 202: 1 })
  const valid = () => validMessage({ type: 'arcade', kind: 'frame', data }, 'host')
  assert.ok(valid())
  for (const [index, bad] of [
    [197, 10],
    [198, 150],
    [199, 2],
    [200, -1],
    [202, 2],
    [203, 4],
    [204, 4],
    [206, 10],
    [260, 4],
    [261, 7],
    [262, 5],
  ]) {
    const previous = data[index]
    data[index] = bad
    assert.equal(valid(), false)
    data[index] = previous
  }
  data[4] = 1
  data[201] = 1
  data[2] = 4
  assert.ok(valid())
  // The last two drops of a clear can arrive after the last opponent leaves.
  const final = [...data]
  Object.assign(final, { 1: 50, 3: 5, 4: 2, 197: 4, 198: 25, 202: 50 })
  assert.ok(validMessage({ type: 'arcade', kind: 'frame', data: final }, 'host'))
  final[3] = 4
  assert.equal(validMessage({ type: 'arcade', kind: 'frame', data: final }, 'host'), false)
  for (const key of ['heart', 'tempo', 'chord', 'buy', 'anything']) {
    assert.equal(
      validMessage({ type: 'arcade', kind: 'action', data: key }, 'guest'),
      ['heart', 'tempo', 'chord'].includes(key),
    )
  }
})

test('Blaster lineups respect friendship, kit caps and the last unlock', async () => {
  const { fullRoster, lineup, readKit, gear, offers, vitality, waveSize, totalTags } =
    await import('../src/arcade/blaster-rules.mjs')
  assert.deepEqual(readKit({ sprunki: -1, dino: '8', gear: 27, progression: 1 }), readKit())
  assert.deepEqual(lineup(fullRoster ^ fullRoster), [])
  assert.deepEqual(lineup(fullRoster ^ (fullRoster - 1)), [0])
  assert.equal(new Set(lineup(fullRoster)).size, 19)
  assert.deepEqual(
    gear.map((g) => g.cost),
    [0, 1, 1, 2],
  )
  assert.equal(
    [1, 2, 3, 4, 5].reduce((n, w) => n + waveSize(w), 0),
    totalTags,
  )
  for (let w = 1; w <= 5; w++) {
    const hps = Array.from({ length: waveSize(w) }, (_, i) => vitality(w, i))
    assert(hps.includes(6) && hps.includes(2))
    assert.equal(new Set(offers(w + 1)).size, 2)
  }
  for (const data of ['voice0', 'lineup', 'buy', 'progression', 'open', 'all', 'friends'])
    assert.equal(validMessage({ type: 'arcade', kind: 'action', data }, 'guest'), false)
  for (const data of ['boots', ...gear.map((g) => g.id)])
    assert.ok(validMessage({ type: 'arcade', kind: 'action', data }, 'guest'))
})

test('patrol types and both bosses in every world have distinct movement patterns', () => {
  const signature = (fn) => JSON.stringify(Array.from({ length: 50 }, (_, i) => fn(i / 10)))
  const patrols = ['walk', 'rush', 'float', 'spring']
  assert.equal(new Set(patrols.map((k) => signature((t) => patrolMotion(k, t)))).size, 4)
  const fights = new Set()
  for (let biome = 0; biome < levelCount / 2; biome++)
    for (const act of [1, 2]) fights.add(signature((t) => bossMotion(biome, act, t)))
  assert.equal(fights.size, levelCount)
})

test('guardians use equipped Phase 2 slots and prefer Triceratops in Fossil Falls', () => {
  for (let mask = 1; mask <= 7; mask++)
    for (let offset = 0; offset < 44; offset++) {
      const cards = lineup(mask, offset)
      const guardians = guardianSlots(cards)
      assert.equal(new Set(guardians).size, levelCount / 2)
      assert.ok(guardians.every((i) => i >= 0 && i < 19))
      const tri = cards.findIndex((c) => c.pack === 'dino' && c.index === 1)
      if (tri >= 0) assert.equal(guardians[2], tri)
      for (let level = 1; level <= levelCount; level += 2) {
        const route = course(200 + offset, level, guardians)
        assert.ok(![...route.patrols.values()].includes(route.guardian))
      }
    }
})
